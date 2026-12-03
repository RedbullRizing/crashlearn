# Campagne d'essais driver3 du 18/11/2026 (CRA-99)

Évaluation : `make evaluer`, 12 courses de validation (Oschersleben, Zandvoort, MexicoCity ; 4 par circuit, sec/pluie en alternance), déterministe, mêmes courses pour tous.
Les runs sont dans `runs/` (brouillon local, non versionné). Les sorties brutes sont dans `evaluations_brutes_*.txt` à côté de ce fichier.

## Variantes driver3 (changement par rapport à reference.yaml, l'ancien driver3.yaml), modèle final

| Variante | Pas | Courses finies /12 (g1, g2, g3) | Moy. | Chocs/course (moy.) | Tour Osche / Zandv (moy.) |
|---|---|---|---|---|---|
| référence driver3 | 300k | 4, 9, 3 | 5,3 | 81 | 36,7 / 49,0 |
| prudent (pénalité de choc 5) | 300k | 7, 7, 8 | 7,3 | 38 | 39,0 / 56,7 |
| cout02 (coût du temps 0,02) | 300k | 6, 8, 7 | 7,0 | 38 | 38,6 / 56,2 |
| lr1e4 (taux d'apprentissage 0,0001) | 600k | 6, 0, 0 | 2,0 | 68 | 42 / 62 (rares) |
| lots512 (n_steps 512, batch_size 128) | 500k | 7, 8, 10 | 8,3 | 44 | 35,7 / 51,8 |
| lots512, graines 4 à 6 | 500k | 9, 7, 5 | 7,0 | 62 | 36,3 / 52,4 |

lots512 sur 6 graines : 7,7 courses finies en moyenne, minimum 5.

## Runs (graine -> dossier dans `runs/`)

- prudent : g1 driver3-20261118-144100-ppo, g2 -144347, g3 -144743
- cout02 : g1 driver3-20261118-145146-ppo, g2 -145609, g3 -150007
- lr1e4 : g1 driver3-20261118-150413-ppo, g2 -151251, g3 -152237
- lots512 : g1 driver3-20261118-153216-ppo, g2 -153925, g3 -154351, g4 -160347, g5 -160943, g6 -161539
- modèle exporté le 18/11 (remplacé depuis, voir plus bas) : driver3-20261118-112519-ppo (référence, graine 2, 300k), 9/12, tours 34,4 / 48,9 / 45,8

## Lectures

- Les réglages de récompense déplacent le compromis vitesse / prudence (coût du temps élevé : rapide et risqué ; pénalité de choc élevée : propre et plus lent).
- Le taux d'apprentissage 0,0001 ne converge pas en 600k pas.
- Les lots plus gros (lots512) ne dégradent pas le modèle après 300k pas comme la référence.
- Le bruit entre graines est grand (une même configuration va de 3 à 10 courses finies) : peu de conclusions fermes avec 3 graines.
- Les dossiers `runs/*-c200k`, `-c300k`, `-c400k`, `-c500k` sont des copies de checkpoints faites pour l'évaluation ; ils n'ont pas de meta.json.


# Campagnes longues driver3 des 01 et 02/12/2026 (CRA-99)

46 runs, sans échec. Évaluation : `make evaluer`, 12 courses de validation, sauvegardes à 300k, 500k, 1M, 1,5M, 2M et 2,5M pas (quand elles existent) et modèle final.
Données : `evaluations_brutes_campagnes.txt` (sorties brutes) et `runs_campagnes.csv` (runs, graines, durées). Chaque réglage a son YAML dans ce dossier ; `reference` est `reference.yaml`, l'ancien `driver3.yaml`. Les campagnes sont lancées par `campagne_7h.ps1`.

| Étape | Runs | Pas par run | Durée réelle |
|---|---|---|---|
| Campagne 1, 01/12 | 15 | 2500k | 3,76 h |
| Campagne 2, 01/12 | 15 | 2000k | 2,97 h |
| Campagne 3, 02/12 | 12 | 1500k | 1,68 h |
| Confirmation, 02/12 | 4 | 2000k | 0,66 h |

## Critère fixé avant lancement : « régularité d'abord »

À nombre de pas égal sur la validation : moyenne des courses finies entre graines, puis pire graine, puis chocs, puis temps au tour.
Pour ne pas dépendre d'un seul point, le classement porte sur le palier 500k, 1M et 1,5M pas, commun à toutes les configurations (9 évaluations, 108 courses).

| Rang | Réglage | Campagne | Finies /12 (palier) | Pire graine | Chocs / course | Meilleur tour médian Osche / Zandv / Mexic (s) | Modèle final, graines 1, 2, 3 |
|---|---|---|---|---|---|---|---|
| 1 | `lots1024_gamma995` | 3 | 9,8 | 9,3 | 10,6 | 37,5 / 54,7 / 51,2 | 10, 12, 11 (1500k) |
| 2 | `lots1024_lr6e4` | 3 | 9,7 | 9,0 | 5,5 | 32,6 / 46,9 / 43,9 | 9, 9, 11 (1500k) |
| 3 | `prudent_lots1024_gamma995` | 3 | 9,3 | 8,0 | 4,2 | 36,2 / 52,6 / 48,8 | 9, 8, 10 (1500k) |
| 4 | `lots512` | 1 | 8,7 | 8,0 | 30,9 | 33,7 / 48,5 / 44,2 | 9, 2, 5 (2500k) |
| 5 | `lots2048` | 3 | 7,8 | 6,7 | 49,3 | 36,2 / 52,5 / 48,3 | 10, 9, 9 (1500k) |
| 6 | `lots512_gamma995` | 2 | 7,7 | 7,0 | 21,4 | 35,7 / 52,1 / 47,9 | 7, 4, 3 (2000k) |
| 7 | `prudent_lots1024` | 2 | 7,7 | 5,3 | 23,4 | 34,0 / 49,3 / 46,1 | 8, 10, 5 (2000k) |
| 8 | `lots1024` | 2 | 7,2 | 5,3 | 27,4 | 34,0 / 49,5 / 44,9 | 9, 3, 7 (2000k) |
| 9 | `prudent_lots512` | 1 | 6,2 | 5,7 | 21,7 | 31,8 / 45,4 / 42,7 | 10, 6, 9 (2500k) |
| 10 | `prudent` | 1 | 4,6 | 3,3 | 36,0 | 34,0 / 45,5 / 46,8 | 6, 4, 3 (2500k) |
| 11 | `cout02` | 1 | 4,4 | 3,7 | 66,7 | 32,5 / 43,3 / 42,2 | 3, 3, 8 (2500k) |
| 12 | `prudent_lots512_lr1e4` | 2 | 4,1 | 3,7 | 87,4 | 40,0 / 59,6 / 57,2 | 1, 7, 1 (2000k) |
| 13 | `reference` | 1 | 3,4 | 1,7 | 54,4 | 33,4 / 43,6 / 42,2 | 0, 7, 6 (2500k) |
| 14 | `lots512_lr1e4` | 2 | 1,9 | 0,0 | 115,1 | 38,5 / 58,0 / – | 0, 3, 7 (2000k) |

## Confirmation sur deux graines neuves (2M pas)

| Réglage | Palier, graines 4 et 5 | Moyenne | Chocs / course | Finies à 2M | Modèle final |
|---|---|---|---|---|---|
| `lots1024_gamma995` | 10,3, 11,0 | 10,7 | 5,9 | 10, 10 | 10, 10 |
| `lots1024_lr6e4` | 9,0, 9,7 | 9,3 | 3,7 | 9, 4 | 9, 3 |

## Lectures

- Les lots plus gros combinés à `gamma` 0,995 ou à `learning_rate` 0,0006 passent devant tout le reste. Les écarts entre ces trois premiers réglages sont trop faibles pour les départager.
- `lots1024_gamma995` confirme sur les graines 4 et 5 et tient jusqu'à 2M pas ; `lots1024_lr6e4` s'effondre sur la graine 5 après 1,5M pas.
- `learning_rate` 0,0001 est nettement moins bon à ce budget : les deux réglages sont en queue de classement.
- Aller au-delà de 1,5M pas n'a pas apporté de gain net : plusieurs réglages se dégradent, et les quelques remontées sur le modèle final ne dépassent pas l'écart décrit ci-dessous.
- La régularité de `gamma` 0,995 se paie en vitesse : ses tours sont plus lents que ceux de `lots1024_lr6e4`.
- Écart entre la dernière sauvegarde et le modèle final, à une ou deux mises à jour près : le nombre de courses finies change en moyenne de 1,1 sur 12, jusqu'à 5. Le score est donc sensible à de petits changements de la politique. Ce n'est pas un bruit de mesure : avec ses graines fixes, l'évaluation d'un même modèle redonne le même résultat.

## Modèle livré

`driver3-20261202-013812-ppo` : `lots1024_gamma995`, graine 2, 1,5M pas, configuration reprise dans `training/configs/driver3.yaml`.

- Validation avec `model.zip` : **12/12**, 4,2 chocs par course, meilleurs tours 37,0 / 53,9 / 50,8 s.
- Validation avec l'ONNX de `submission/driver3` : **11/12**, 1 choc par course. Les courses diffèrent légèrement d'un format à l'autre ; une course sous la pluie à Zandvoort, déjà limite, bascule.
- `make verify DRIVER=driver3` : Submission VALID.

Limite : le modèle est choisi parmi de nombreux runs sur les mêmes 12 courses ; son score de validation est donc un peu optimiste.
