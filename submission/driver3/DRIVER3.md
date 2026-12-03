# driver3

Pilote de Julien, le pilote « pressé » de l'équipe, entraîné seul sur la piste par apprentissage par renforcement.

| | |
|---|---|
| **Modèle livré** | run `driver3-20261202-013812-ppo`, livré le 03/12 |
| **Algorithme** | PPO (Stable-Baselines3) |
| **Entraînement** | 1 500 000 décisions, 8 courses en parallèle, 15 min (deux entraînements en même temps sur la machine) |
| **Résultat** | **11 courses finies sur 12** avec le modèle livré (sec 6/6, pluie 5/6), sur des circuits jamais vus à l'entraînement |
| **Meilleur tour** | **37,1 s** (Oschersleben) |
| **Vérification** | `make verify DRIVER=driver3` : VALID |

Le modèle d'entraînement (`model.zip`) finit 12 courses sur 12. Voir la section 6 pour le niveau à en attendre.

---

## 1. Comment il apprend

**PPO** : le pilote essaie, reçoit une note à chaque décision, et ajuste petit à petit sa conduite pour avoir de meilleures notes. Il n'imite personne.

- **Pourquoi PPO.** La vitesse et le braquage sont continus, ce qui écarte DQN. PPO limite la taille de chaque correction, ce qui évite qu'une seule mise à jour transforme le pilote.
- **Le réseau de neurones.** Deux réseaux de 2 × 64 neurones, environ 13 500 paramètres. Le premier conduit, c'est lui qui est livré dans `model.onnx`. Le second juge si la situation est bonne et ne sert qu'à l'entraînement. Cette taille est la valeur par défaut, elle n'a pas été comparée à d'autres.

### Ce qu'il voit (38 valeurs)

| Entrée | Nombre | Rôle |
|---|---|---|
| Distances aux murs (LiDAR) | 18 | regroupées en 18 secteurs devant la voiture |
| Vitesse, braquage | 2 | son propre état |
| Pluie | 1 | 0 au sec, 1 sous forte pluie |
| Commande précédente | 2 | se souvenir de ce qu'il vient de faire |
| 3 voitures les plus proches | 15 | vides en solo |

### Ce qu'il fait

- **Vitesse** : de −2 m/s (marche arrière) à 10 m/s.
- **Braquage** : de −0,42 à +0,42 rad.

### Sa note, à chaque décision

| Élément | Valeur | But |
|---|---|---|
| Mètres avancés sur la piste | +1 par mètre | avancer |
| Temps qui passe | **−0,03** | se dépêcher, trois fois plus fort que la référence de l'équipe |
| À-coups de volant | −0,05 × changement | conduire fluide |
| Choc contre un mur | −2 | éviter les murs |
| Contact avec une voiture | −1 | ne pas percuter |
| Abandon | −10 | ne jamais rester bloqué |

Une course d'entraînement s'arrête après 3 tours, au premier choc contre un mur, sur un abandon, ou après 150 s.

---

## 2. Réglages

Fichier `training/configs/driver3.yaml`.

| Réglage | Valeur | En clair |
|---|---|---|
| `pas` | 1 500 000 | décisions jouées au total |
| `envs` | 8 | courses en parallèle |
| `n_steps` | **1 024** | décisions par course avant chaque correction (8 192 au total) |
| `batch_size` | **256** | taille des paquets étudiés d'un coup |
| `learning_rate` | 0,0003 | taille de chaque correction |
| `gamma` | **0,995** | il anticipe environ 10 s devant lui |
| `graine` | 2 | départ du hasard |
| `fin_sur_choc` | oui | un choc contre un mur termine la course d'entraînement |
| `meteo` | oui | pluie aléatoire pendant l'entraînement |
| `adversaires` | aucun | entraîné seul sur la piste |

En gras : ce qui a changé par rapport au premier modèle livré (`n_steps` 256, `batch_size` 64, `gamma` 0,99, 300 000 pas). Cette ancienne configuration est conservée dans `training/configs/essais/reference.yaml`.

---

## 3. Circuits

| Groupe | Circuits | Rôle |
|---|---|---|
| **Entraînement (17)** | Austin, BrandsHatch, Catalunya, Hockenheim, IMS, Melbourne, Montreal, Monza, MoscowRaceway, Nuerburgring, Sakhir, SaoPaulo, Sepang, Shanghai, Silverstone, Spielberg, YasMarina | il apprend dessus |
| **Validation (3)** | Oschersleben, Zandvoort, MexicoCity | jamais vus à l'entraînement ; on mesure et on choisit dessus |
| **Test (3)** | Spa, Budapest, Sochi | ni pour l'entraînement ni pour choisir ; aucun résultat dans ce document |

---

## 4. Météo

Le simulateur d'Epitech reste toujours au sec. La pluie est ajoutée par `training/env.py`.

- Toutes les 20 s, un nouveau temps est tiré : **sec 30 % du temps**, sinon une pluie d'intensité variable, le plus souvent légère.
- **La piste glisse** : l'adhérence des pneus passe de 1,0 au sec à 0,5 sous forte pluie.
- **Le capteur se trompe** : ±0,1 % au sec, jusqu'à ±10 % sous forte pluie, avec des rayons qui décrochent.
- **Le pilote lit la pluie** dans ses entrées.

---

## 5. Progrès pendant l'entraînement du modèle livré

| Avancement | Tient avant la fin de la course | Note moyenne | Hésitation |
|---|---|---|---|
| début | 2,0 s | −1 | 0,98 |
| 25 % | 26,6 s | 133 | 0,59 |
| 50 % | 34,6 s | 200 | 0,41 |
| 75 % | 84,4 s | 456 | 0,33 |
| fin | **91,0 s** | **557** | **0,27** |

« Tient » est la durée moyenne d'une course d'entraînement, qui s'arrête au premier choc. « Hésitation » est la part de hasard dans ses commandes : plus elle baisse, plus ses gestes sont sûrs.

---

## 6. Entraînements, l'un après l'autre

Toutes les mesures ci-dessous viennent de `make evaluer` : **12 courses sur les circuits de validation** (4 par circuit, sec et pluie en alternance), les mêmes pour tous les modèles. Détail dans `training/configs/essais/RESULTATS.md`.

### Essais courts du 18/11 (modèle final, moyenne entre graines)

| Réglage | Ce qui change | Pas | Graines | Courses finies /12 |
|---|---|---|---|---|
| référence | rien | 300k | 3 | 5,3 |
| `prudent` | choc contre un mur : −5 | 300k | 3 | 7,3 |
| `cout02` | temps : −0,02 | 300k | 3 | 7,0 |
| `lr1e4` | `learning_rate` 0,0001 | 600k | 3 | 2,0 |
| `lots512` | `n_steps` 512, `batch_size` 128 | 500k | 6 | 7,7 |

Le premier modèle livré (référence, graine 2) finissait 9 courses sur 12.

### Campagnes longues du 01 et 02/12 (46 runs, 14 réglages)

Critère fixé avant de lancer, « régularité d'abord » : moyenne des courses finies entre graines, puis pire graine, puis chocs, puis temps au tour. La mesure retenue est la moyenne des sauvegardes à 500k, 1M et 1,5M pas, sur 3 graines.

| Rang | Réglage | Courses finies /12 | Pire graine | Chocs / course |
|---|---|---|---|---|
| 1 | **`lots1024_gamma995`** (livré) | **9,8** | 9,3 | 10,6 |
| 2 | `lots1024_lr6e4` | 9,7 | 9,0 | 5,5 |
| 3 | `prudent_lots1024_gamma995` | 9,3 | 8,0 | 4,2 |
| 4 | `lots512` | 8,7 | 8,0 | 30,9 |
| 13 | référence | 3,4 | 1,7 | 54,4 |
| 14 | `lots512_lr1e4` | 1,9 | 0,0 | 115,1 |

Les deux premiers ont été relancés sur deux graines neuves : `lots1024_gamma995` obtient 10,7 et tient jusqu'à 2M pas ; `lots1024_lr6e4` obtient 9,3 mais s'effondre sur une graine après 1,5M pas.

**Ce qu'on en retient**

- **Des lots plus gros stabilisent l'apprentissage**, surtout associés à `gamma` 0,995 ou à `learning_rate` 0,0006. Les écarts entre les trois premiers réglages sont trop faibles pour les départager.
- **Plus long n'est pas mieux.** Au-delà de 1,5M pas, il n'y a pas de gain net.
- **Apprendre trop doucement ne marche pas** à ce budget (`learning_rate` 0,0001).
- **Pénaliser davantage les chocs les réduit**, sans faire finir plus de courses.
- **Un score isolé est fragile.** Entre la dernière sauvegarde et le modèle final, à une mise à jour près, le nombre de courses finies sur 12 change en moyenne d'une course, parfois de cinq.

### Mesure du modèle livré

| Format | Fini | Sec | Pluie | Chocs / course | Oschersleben | Zandvoort | MexicoCity |
|---|---|---|---|---|---|---|---|
| ONNX de `submission/driver3` (livré) | **11/12** | 6/6 | 5/6 | 1,0 | 37,1 s | 54,0 s | 51,0 s |
| `model.zip` | 12/12 | 6/6 | 6/6 | 4,2 | 37,0 s | 53,9 s | 50,8 s |

Les deux formats donnent les mêmes actions à environ 6 × 10⁻⁷ près, mais les courses divergent légèrement ; une course sous la pluie à Zandvoort, déjà limite, bascule.

Les autres graines du même réglage finissent 10 et 11 courses sur 12 à 1,5M pas, et 10 et 10 à 2M pas.

**Niveau à attendre.** Ce modèle est choisi parmi de nombreux runs sur les mêmes 12 courses, et sa sauvegarde à 1,5M pas, à une mise à jour près, n'en finit que 9. Son score comporte une part de chance : le niveau du réglage, environ 10 courses sur 12, est une meilleure estimation.

---

## 7. Ce sur quoi il a du mal

1. **Se dégager d'un mur.** Sur les 46 modèles des campagnes, 98 % des abandons par stagnation comportent au moins un choc. L'explication probable : à l'entraînement, le premier choc arrête la course, donc le pilote n'apprend jamais à repartir. Elle n'est pas encore testée.
2. **La pluie.** Avec ce réglage, 5,7 courses sur 6 sont finies au sec contre 4,1 sous la pluie, en moyenne entre graines.
3. **La vitesse, pour un pilote « pressé ».** Ses tours sont 8 à 11 % plus lents que ceux du premier modèle livré (34,4 / 48,9 / 45,8 s), qui finissait moins de courses (9/12) avec beaucoup plus de chocs. La variante `lots1024_lr6e4` est elle aussi plus rapide.
4. **Les résultats varient d'un entraînement à l'autre**, même avec les mêmes réglages et une autre graine.

---

## 8. Prochaines étapes

- **Apprendre à se dégager** : repartir du modèle livré (clé `depuis`) avec `fin_sur_choc: false`.
- **Gagner en vitesse** sans perdre en régularité : `gamma` 0,995 avec un `learning_rate` entre 0,0003 et 0,0006.
- **Entraîner plus de graines** du réglage retenu.
- **Essayer `lots2048` plus longtemps**, qui progressait encore à 1,5M pas.
- **Avec l'équipe** : un `learning_rate` qui décroît (`train.py`), davantage de pluie (`env.py`), une évaluation sur plus de courses (`evaluer.py`).

---

## Reproduire

```
make train DRIVER=driver3                                 # même configuration et même graine
make export RUN=<run créé juste avant> DRIVER=driver3     # livrer ce run
make verify DRIVER=driver3                                # vérifier la livraison
make evaluer RUN="<run1> <run2>"                          # comparer sur 12 courses
```

`make train` nomme chaque run avec sa date : reprendre le nom qu'il affiche, ou le retrouver avec `make runs`. Le run livré, `driver3-20261202-013812-ppo`, n'est que dans le `runs/` du poste qui l'a entraîné ; ses courbes et sa configuration sont dans `archives/`.

L'identité exacte des poids après un nouvel entraînement n'a pas été vérifiée. Tant que la correction de l'export (CRA-103) n'est pas fusionnée, supprimer `submission/driver3/model.onnx.data` avant `make export`.

## Pour aller plus loin

- `docs/driver3-essais-yaml.ipynb` : les essais courts de réglages.
- `docs/driver3-entrainements-longs.ipynb` : les campagnes longues, courbes et analyse des abandons.
- `training/configs/essais/` : les configurations, `RESULTATS.md` et les sorties brutes.
- `archives/driver3-20261202-*` : les courbes du modèle livré, de la variante rapide et des autres graines.
