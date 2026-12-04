# driver4

Pilote de Mathias, entraîné par apprentissage par renforcement (PPO) et livré en autonomie dans `submission/driver4/`.

| | |
|---|---|
| **Livrable** | `agent.py` + `model.onnx` (46 Ko, poids intégrés, ONNX IR 8 / opset 17) |
| **Algorithme** | PPO, exporté en ONNX |
| **Entrées / sorties** | `obs` : `[batch, 106]` → `action` : `[batch, 2]` |
| **Garde-fou** | `Degagement` (follow-the-gap F1TENTH intégré dans `agent.py`) |
| **Grand Prix (12 courses)** | **12/12 arrivées**, 0 abandon, **12 victoires** (rang moyen 1,00, 12 chocs mur) |
| **Vérification** | `make verify DRIVER=driver4` : VALID |

---

## 1. Architecture du livrable

Ce dossier est **autonome** et ne dépend pas de `training/features.py` ni de `training/agent.py` :

- `model.onnx` embarque directement tous les poids (pas de `model.onnx.data`).
- `agent.py` contient le prétraitement des observations, la remise à zéro de la mémoire entre deux courses (`step_count`) et le garde-fou `Degagement`.
- Imports limités à `os`, `numpy` et `onnxruntime`, conformes à `verify_submission.py`.

> **Attention** : ce pilote provient d'un pipeline d'entraînement antérieur à celui de `training/` sur `main`. Ne pas lancer `make export DRIVER=driver4`, qui écraserait `agent.py` avec le contrat MDP v2 (38 entrées) de `training/`.

---

## 2. Observation et actions

### Ce qu'il voit (106 valeurs)

| Entrée | Nombre | Normalisation |
|---|---|---|
| Rayons LiDAR bruts | 100 | `clip(lidar / 15.0, 0, 1)` |
| Vitesse | 1 | `clip((v - (-2.0)) / (10.0 - (-2.0)), 0, 1)` |
| Braquage courant | 1 | `clip(steering / 0.4189, -1, 1)` |
| Action précédente | 2 | `[a0, a1]` dans `[-1, 1]` |
| Temps à l'arrêt | 1 | `min(pas_arret / 40, 1)` (incrémenté quand `|v| < 0,5 m/s`) |
| Adhérence courante | 1 | `clip((friction_current - 0,7) / 0,3, 0, 1)` (1,0 par défaut) |

La mémoire interne (`action`, `pas_arret`, `degagement`) est réinitialisée dès que `info["step_count"]` revient en arrière (nouvelle course).

### Ce qu'il fait

- **Vitesse cible** : de −2,0 m/s (marche arrière) à 10,0 m/s.
- **Braquage** : de −0,4189 à +0,4189 rad.

---

## 3. Garde-fou `Degagement`

Un garde-fou déterministe (méthode F1TENTH *follow-the-gap*) prend temporairement le volant si la voiture reste bloquée ou hésite par à-coups :

- **Déclenchement** : vitesse moyenne `< 1,0 m/s` sur les 20 derniers pas (1 s à 20 Hz), hors période de repos (`20` pas après la sortie précédente).
- **Marche arrière** : si l'avant est à moins de `0,45 m` ou si la voiture reste calée (`≥ 15` pas en avant avec vitesse moyenne `< 0,4 m/s`), recul à `−2,0 m/s` pendant `12` pas (interrompu si l'arrière passe sous `0,3 m`), roues braquées à l'opposé pour faire pivoter le nez vers l'espace libre.
- **Marche avant** : avance à `2,0 m/s` vers le rayon lissé le plus dégagé dans `±90°` devant la voiture ; si un flanc passe sous `0,4 m`, braquage forcé à l'opposé.
- **Retour au réseau** : dès que la vitesse dépasse `1,8 m/s` avec plus de `2,0 m` devant, ou après au maximum `100` pas (5 s).

---

## 4. Résultats et vérifications

### Grand Prix (12 courses : 6 circuits × 2)

Mesuré avec `make grand-prix` contre `driver1` (version antérieure à la PR #29) et `driver2` :

| Pilote | Arrivées | Abandons | Victoires | Rang moyen | Chocs mur |
|---|---|---|---|---|---|
| **driver4** | **12** | **0** | **12** | **1,00** | **12** |
| driver1 | 9 | 3 | 0 | 2,25 | 202 |
| driver2 | 12 | 0 | 0 | 2,75 | 0 |

### Vérifications

- `make verify DRIVER=driver4` : **Submission VALID** (imports autorisés, opset ≤ 17, chargement de l'agent, sorties scalaires `(float, float)`).
- `make verify-gp` : `driver4` OK.

---

## 5. Limites et provenance

- Le code d'entraînement et les courbes TensorBoard de ce modèle proviennent d'un pipeline antérieur à celui de `main` et ne sont pas archivés dans `archives/` ni reproduits par `training/configs/driver4.yaml`.
- Ticket Linear associé : `CRA-110`.
