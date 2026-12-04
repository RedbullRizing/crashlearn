"""Pilote driver4 — politique PPO exportée en ONNX, autonome.

Ce dossier se suffit à lui-même : `agent.py` porte son propre prétraitement et
son garde-fou, `model.onnx` embarque tous les poids. Il vient d'un pipeline
d'entraînement antérieur à celui de `training/` : `make export DRIVER=driver4`
l'écraserait, ne pas le lancer sur ce pilote.

Imports limités par le tournoi : onnxruntime, numpy, os.

Observation (106) : 100 LiDAR | vitesse | braquage | action précédente (2) |
temps à l'arrêt | friction (info["friction_current"]).
"""
import os

import numpy as np
import onnxruntime as ort

LIDAR_MAX = 15.0
VEL_MIN, VEL_MAX = -2.0, 10.0
STEER_MAX = 0.4189
SPEED_MIN, SPEED_MAX = -2.0, 10.0
FRICTION_MIN, FRICTION_MAX = 0.7, 1.0
ARRET_VITESSE = 0.5
ARRET_MAX_PAS = 40


class Degagement:
    """Garde-fou codé (« shield ») : prendre le volant quand le réseau est bloqué.

    Méthode F1TENTH « follow-the-gap », déclenchée quand la vitesse moyenne reste
    sous V_DECLENCHE (m/s) pendant FENETRE pas (1 s à 20 Hz), ce qui attrape aussi
    le bot qui hésite par à-coups. Ensuite :
      - si l'avant est à moins de AVANT_MIN (m), ou si la voiture reste calée en
        avançant : marche arrière pendant RECUL_PAS pas (arrêtée si l'arrière est
        à moins de ARRIERE_MIN), roues braquées pour que le nez pivote vers le côté
        dégagé ; en arrière, braquer à droite tourne le nez à gauche ;
      - sinon : avance à V_LENTE vers le rayon le plus dégagé dans ±90° autour de
        l'avant (rayon 49,5), jamais derrière ; un flanc à moins de FLANC_MIN
        impose de braquer à l'opposé.
    Il rend la main dès que la voiture roule au-dessus de V_SORTIE avec plus de
    LIBRE_SORTIE mètres devant, ou au bout de MAX_PAS pas (5 s), puis ne se
    redéclenche pas pendant REPOS pas.
    """

    FENETRE = 20
    V_DECLENCHE = 1.0
    V_LENTE = 2.0
    V_SORTIE = 1.8
    LIBRE_SORTIE = 2.0
    AVANT_MIN = 0.45
    ARRIERE_MIN = 0.3
    FLANC_MIN = 0.4
    RECUL_PAS = 12
    MAX_PAS = 100
    REPOS = 20

    def __init__(self):
        self.reset()

    def reset(self):
        """Rend la main au réseau ; `actif` compte les pas sous contrôle (0 = réseau)."""
        self.vitesses = []
        self.actif = 0
        self.recul = 0
        self.avance = 0
        self.braquage_recul = 0.0
        self.repos = 0

    @staticmethod
    def _vers_action(vitesse: float, braquage: float) -> np.ndarray:
        a0 = (vitesse - SPEED_MIN) / (SPEED_MAX - SPEED_MIN) * 2.0 - 1.0
        return np.array([a0, np.clip(braquage, -1.0, 1.0)], dtype=np.float32)

    def action(self, lidar_m: np.ndarray, vitesse: float):
        """Renvoie une action [-1, 1]^2 qui remplace celle du réseau, ou None.

        Secteurs LiDAR : avant = rayons 47-52, arrière = 0-2 et 97-99,
        droite = 10-44, gauche = 55-89.
        """
        lidar_m = np.asarray(lidar_m, dtype=np.float32)
        self.vitesses.append(abs(float(vitesse)))
        if len(self.vitesses) > self.FENETRE:
            self.vitesses.pop(0)
        if self.repos:
            self.repos -= 1

        if not self.actif:
            if (self.repos or len(self.vitesses) < self.FENETRE
                    or float(np.mean(self.vitesses)) >= self.V_DECLENCHE):
                return None
            self.actif, self.recul, self.avance = 1, 0, 0

        self.actif += 1
        devant = float(lidar_m[47:53].min())
        arriere = float(min(lidar_m[:3].min(), lidar_m[-3:].min()))
        gauche = float(lidar_m[55:90].min())
        droite = float(lidar_m[10:45].min())
        lisse = np.convolve(lidar_m, np.ones(5) / 5.0, mode="same")
        i = int(np.argmax(lisse[25:75])) + 25
        braquage = (i - 49.5) * (2 * np.pi / 100) / STEER_MAX
        if min(gauche, droite) < self.FLANC_MIN:
            braquage = -1.0 if gauche < droite else 1.0
        braquage = float(np.clip(braquage, -1.0, 1.0))

        if self.actif > self.MAX_PAS or (self.recul == 0 and vitesse > self.V_SORTIE
                                         and devant > self.LIBRE_SORTIE):
            self.actif, self.repos, self.vitesses = 0, self.REPOS, []
            return None

        self.avance = self.avance + 1 if self.recul == 0 else 0
        cale = self.avance >= 15 and float(np.mean(self.vitesses[-10:])) < 0.4
        if self.recul == 0 and (devant < self.AVANT_MIN or cale):
            self.recul, self.braquage_recul, self.avance = self.RECUL_PAS, -np.sign(braquage) or 1.0, 0
        if self.recul > 0:
            self.recul -= 1
            if arriere < self.ARRIERE_MIN:
                self.recul = 0
            else:
                return self._vers_action(SPEED_MIN, self.braquage_recul)
        return self._vers_action(self.V_LENTE, braquage)


class Agent:
    def __init__(self):
        chemin = os.path.join(os.path.dirname(os.path.abspath(__file__)), "model.onnx")
        self.session = ort.InferenceSession(chemin, providers=["CPUExecutionProvider"])
        self.entree = self.session.get_inputs()[0].name
        self.degagement = Degagement()
        self._reset_memoire()

    def _reset_memoire(self):
        self.action = np.zeros(2, dtype=np.float32)
        self.pas_arret = 0
        self.dernier_pas = -1
        self.degagement.reset()

    def _observation(self, obs: dict, info: dict) -> np.ndarray:
        """Observation normalisée (1, 106) ; la mémoire repart à zéro quand
        `step_count` du simulateur revient en arrière (nouvelle course)."""
        pas = info.get("step_count") if isinstance(info, dict) else None
        if pas is not None:
            pas = int(pas)
            if pas <= self.dernier_pas:
                self._reset_memoire()
            self.dernier_pas = pas

        v = float(np.asarray(obs["velocity"]).reshape(-1)[0])
        s = float(np.asarray(obs["steering"]).reshape(-1)[0])
        self.pas_arret = self.pas_arret + 1 if abs(v) < ARRET_VITESSE else 0
        self._lidar_m, self._v = np.asarray(obs["lidar"], dtype=np.float32), v

        friction = FRICTION_MAX
        if isinstance(info, dict) and info.get("friction_current") is not None:
            friction = float(np.asarray(info["friction_current"]).reshape(-1)[0])

        lidar = np.clip(np.asarray(obs["lidar"], dtype=np.float32) / LIDAR_MAX, 0.0, 1.0)
        velocity = np.clip((v - VEL_MIN) / (VEL_MAX - VEL_MIN), 0.0, 1.0)
        steering = np.clip(s / STEER_MAX, -1.0, 1.0)
        f = np.clip((friction - FRICTION_MIN) / (FRICTION_MAX - FRICTION_MIN), 0.0, 1.0)
        memoire = [self.action[0], self.action[1], min(self.pas_arret / ARRET_MAX_PAS, 1.0)]
        return np.concatenate([lidar, [velocity, steering], memoire, [f]]).astype(np.float32)[None, :]

    def predict(self, obs: dict, info: dict) -> tuple[float, float]:
        """Action du réseau, remplacée par celle du garde-fou s'il a pris le volant."""
        action = self.session.run(None, {self.entree: self._observation(obs, info)})[0][0]
        a = np.clip(action, -1.0, 1.0).astype(np.float32)
        impose = self.degagement.action(self._lidar_m, self._v)
        if impose is not None:
            a = impose
        self.action = a
        target_speed = float((a[0] + 1.0) / 2.0 * (SPEED_MAX - SPEED_MIN) + SPEED_MIN)
        steering = float(a[1] * STEER_MAX)
        return target_speed, steering
