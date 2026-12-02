# Série 6 de driver2 : abandons sous la pluie à Montréal et Monza (CRA-108)

**Question.** Le pilote livré au lancement de la série, nsteps1024 graine 21, modèle final (`driver2-20261124-233935-ppo`, série 5), finit 44,50/46 en moyenne sous l'adhérence 0,7 sur 4 graines de course, en 190,1 s de temps moyen sur les 17 circuits. Mais il abandonne la moitié de ses courses sous la pluie à Montréal et Monza : 4 arrivées sur 8. B (`n_steps` 512 graine 2, `driver2-20261123-194118-ppo`) les finit toutes, mais en 211,3 s. Peut-on finir Montréal et Monza sous la pluie sans perdre la vitesse de `233935` ?

Les configurations sont à côté de ce fichier. Les 14 runs entraînés pendant la série sont dans `archives/driver2-20261201-*` et `archives/driver2-20261202-*` : courbes, `meta.json`, CSV des courses du modèle final et une note qui donne les chiffres de chaque modèle mesuré. Le réentraînement de contrôle du modèle retenu, `driver2-20261202-200227-ppo`, est archivé sur la branche de CRA-100.

## Diagnostic de départ (25/11)

Avant la série, les abandons de `233935` ont été rejoués pas à pas : 16 courses, toutes identiques à leurs CSV (résultat, chocs, temps au tour). Ce sont ses 6 abandons sous la pluie sous 0,7, plus Montréal avec la graine 20000, qu'il finit ; B sur les mêmes 7 courses ; et ses sauvegardes 600k et 700k à Montréal (graine 20000).

- **La pluie n'est pas forte au moment des abandons** : l'adhérence au contact va de 0,72 à 0,93.
- **Il entre plus vite que B dans le virage, puis ne sait pas se dégager.** Au même endroit et à adhérence égale, il arrive 0,4 à 1,6 m/s plus vite que B à 2 m du point de contact : c'est le prix de sa vitesse. Mais un contact ne suffit pas à abandonner : B touche aussi le mur à Montréal, et `233935` lui-même avec la graine 20000, et tous deux repartent. C'est la suite qui fait l'abandon.
- **Trois façons d'abandonner :**
  1. Montréal : plaqué contre le mur extérieur du virage, il pousse vers l'avant pendant 10 s, braquage en butée, sans presque jamais reculer (marche arrière 1 à 3 % du temps) : 117 à 150 chocs, puis la règle de stagnation l'élimine.
  2. Monza : il pivote à l'entrée de la chicane, s'arrête en travers, le mur derrière lui, puis fait des va-et-vient sans se remettre dans l'axe.
  3. MoscowRaceway et Shanghai : il fait demi-tour après un virage serré et roule à contresens, presque sans choc, jusqu'à la stagnation.
- **La marche arrière est disponible, mais pas apprise pour se dégager.** La sortie du réseau va jusqu'à −2 m/s. La sauvegarde 600k recule 97 % du temps à Montréal, mais jusqu'à sortir de la piste ; le modèle final ne recule presque jamais. Le pilote ne voit pas derrière lui (LiDAR de −95° à +95°), n'a pas de mémoire, et sa politique de course est déterministe : la même vue donne la même commande, d'où une boucle de 10 s.
- **Les pénalités suffisent déjà.** Pousser 100 pas contre un mur coûte 608 à 762 en récompense, 50 à 75 fois plus qu'un abandon (−10). Ce qui manque n'est pas une pénalité, c'est un comportement appris pour en sortir.

Le diagnostic classait deux leviers de `driver2.yaml` en tête. Ce sont les deux configurations de la série : chercher de nouvelles graines en écartant tout modèle qui abandonne Montréal ou Monza sous la pluie, et réduire le hasard en fin d'entraînement (`ent_coef` 0,003), pour qu'il apprenne une sortie déterministe.

## Méthode

- **Deux configurations**, toutes deux égales à celle de `233935` (`driver2-s5-nsteps1024.yaml` : `n_steps` 1024, 800k pas, arrêt à 802 816 pas) à une différence près :
  - **nsteps1024** : `driver2-s5-nsteps1024.yaml` tel quel, sur 8 nouvelles graines : 3, 4, 6, 7, 8, 9, 10 et 11 (les graines 2, 13, 21, 42, 1 et 5 ont été mesurées dans la série 5) ;
  - **ent003** : `driver2-s6-nsteps1024-ent003.yaml`, avec `ent_coef: 0.003` au lieu de 0,005, sur les 6 graines de la série 5 : 2, 13, 21, 42, 1 et 5.

  Les 14 runs sont tous au commit `08a3eab`, dépôt non modifié.
- **Calendrier.** La série a été préparée le 25/11 (configurations au commit `08a3eab` à 23:23, script `local/serie6.py` le même soir) mais la commande de lancement n'a pas été tapée ce soir-là ; elle n'a été lancée que le 01/12, puis découpée en 4 parties, en alternant les deux configurations :

  | Partie | Début | Fin | Durée | Runs |
  |---|---|---|---|---|
  | 1 | 01/12 14:39 | 01/12 16:48 | 2 h 09 | ent003 g21, nsteps1024 g3, ent003 g2, nsteps1024 g4 |
  | 2 | 02/12 09:39 | 02/12 12:01 | 2 h 22 | ent003 g13, nsteps1024 g6, ent003 g42, nsteps1024 g7 |
  | 3 | 02/12 17:20 | 02/12 18:52 | 1 h 32 | ent003 g1, nsteps1024 g8, ent003 g5 |
  | 4 | 02/12 19:37 | 02/12 20:42 | 1 h 05 | nsteps1024 g9, g10, g11 |

- **Modèles mesurés** : les sauvegardes 600k et 700k et le modèle final de chaque run, soit 42 modèles.
- **Double évaluation**, comme dans les séries 4 et 5 : `runs/courses_detail.py`, sur les mêmes courses, sous l'adhérence minimale 0,7 (la **condition de décision**) et sous 0,5. Total sur 46 = 12 courses de validation + 34 sur les 17 circuits d'entraînement, avec la graine de course 20000.
  - La validation est mesurée dans les deux conditions pour tous les modèles.
  - Les 17 circuits sont mesurés, dans les deux conditions, pour tout modèle à 11/12 ou plus dans au moins une condition.
  - Un modèle à 42/46 ou plus repasse les 46 courses avec la graine de course 30000, dans cette condition.
- **Filtre de Montréal et Monza**, sous 0,7 : un modèle qui fait au moins 44/46 avec les graines 20000 et 30000, et au plus 200,0 s en temps moyen sur les 17 circuits (courses finies, deux graines réunies), rejoue d'abord Montréal et Monza sous la pluie avec les graines 40000 et 50000, avec l'outil de rejeu du diagnostic. À 7 arrivées sur 8 ou plus, il rejoue les 46 courses avec ces deux graines.
- **Règle de CRA-108, fixée avant la série** : sur les 4 graines de course, sous 0,7, une moyenne d'au moins 44,50/46 et un minimum d'au moins 44, au moins 7 arrivées sur 8 à Montréal et Monza sous la pluie, et un temps moyen d'au plus 200,0 s sur les 17 circuits (courses finies, 4 graines réunies). Les chocs sont relevés, mais ne décident pas.
- **Règle de départage, fixée en cours de série.** Elle a été fixée le 02/12, après la partie 3 et avant la partie 4, alors qu'un premier modèle (`164854`) remplissait déjà la règle : la meilleure moyenne d'arrivées sous 0,7 sur les 4 graines de course, puis, à moins d'une demi-course d'écart, le temps moyen sur les 17 circuits. Elle n'a pas servi : aucun autre modèle n'a rempli la règle.
- **`233935` et B n'ont pas été rejoués** : leurs chiffres sont relus dans leurs CSV des séries 4 et 5 (graines de course 20000 à 50000 sous 0,7, 20000 et 30000 sous 0,5).
- **Médianes par configuration**, sous 0,7, avec les règles des séries 4 et 5 :
  - une graine compte son total /46 dès que ses 46 courses sont mesurées ;
  - elle compte 0 seulement si ses 17 circuits n'ont pas été mesurés, c'est-à-dire à moins de 11/12 dans les deux conditions ;
  - « meilleur modèle » prend le meilleur des 3 modèles de chaque graine ; « final seul » prend le modèle final ;
  - le nombre de graines à moins de 11/12 en validation sous 0,7 est un indicateur séparé, hors médianes.

## Résultats par graine

Meilleur modèle de chaque graine sous 0,7. Le total sous 0,5 est celui du même modèle. Entre parenthèses, le total avec la graine de course 30000. Tours : meilleurs tours à Oschersleben / Zandvoort / MexicoCity sous 0,7, graine 20000, en secondes. Temps moyen : courses finies sur les 17 circuits, graine de course 20000, sous 0,7. Montréal et Monza : arrivées sous la pluie sous 0,7, sur les graines de course jouées (2 courses par graine).

| Graine | Config | Meilleur modèle | Validation 0,7 | **Total 0,7** | Total 0,5 | Tours O / Z / M (s) | Temps moyen 17c (s) | Montréal et Monza, pluie |
|---|---|---|---|---|---|---|---|---|
| 21 | ent003 | 700k | 11/12 | **43** (42) | 42 (43) | 47,1 / 69,0 / 61,6 | 211,9 | 2/4 |
| 2 | ent003 | final | 4/12 | — | 4/12 | 85,2 / 123,5 / — | — | — |
| 13 | ent003 | final | 8/12 | — | 8/12 | 64,2 / 93,3 / — | — | — |
| 42 | ent003 | 600k | 12/12 | **45** (45) | 44 (45) | 55,4 / 80,5 / 73,2 | 246,3 | 4/4 |
| 1 | ent003 | final | 12/12 | **34** | 33 | 61,7 / 89,7 / 79,3 | 250,4 | 1/2 |
| 5 | ent003 | final | 12/12 | **34** | 33 | 50,2 / 72,2 / 65,2 | 224,1 | 1/2 |
| 3 | nsteps1024 | 700k | 12/12 | **44** (44) | 43 (43) | 54,7 / 78,8 / 69,9 | 239,7 | 4/4 |
| 4 | nsteps1024 | final | 12/12 | **34** | 34 | 60,8 / 88,8 / 80,2 | 250,8 | 1/2 |
| 6 | nsteps1024 | final | 12/12 | **46** (44) | 46 (45) | 48,8 / 70,0 / 62,6 | 215,9 | 4/4 |
| 7 | nsteps1024 | final | 4/12 | — | 4/12 | 92,5 / 136,1 / 119,9 | — | — |
| 8 | nsteps1024 | final, **pilote livré** | 12/12 | **46** (46) | 45 (46) | 43,8 / 63,4 / 57,2 | 196,5 | 4/4 (8/8 sur 4 graines) |
| 9 | nsteps1024 | final | 10/12 | — | 9/12 | 66,7 / 97,8 / 89,5 | — | — |
| 10 | nsteps1024 | 700k | 12/12 | **42** (43) | 40 | 54,1 / 78,8 / 71,5 | 244,4 | 4/4 |
| 11 | nsteps1024 | final | 11/12 | **28** | 26 | 61,6 / 90,0 / 82,0 | 241,5 | 1/2 |

**Par configuration**, sous 0,7. Temps moyen et tours : moyenne des graines dont les 46 courses sont mesurées, meilleur modèle, graine de course 20000. Montréal et Monza : arrivées sous la pluie des mêmes modèles, sur les graines de course jouées (les 4 graines pour `164854`). Pour comparer, nsteps1024 dans la série 5, sur les mêmes graines qu'ent003, et sur les 14 graines des deux séries.

| Config | Graines | Graines à moins de 11/12 (meilleur modèle) | **Médiane, meilleur modèle** | Min – max | **Médiane, final seul** | Finals à moins de 11/12 | Temps moyen 17c (s) | Tours moyens O / Z / M (s) | Montréal et Monza, pluie |
|---|---|---|---|---|---|---|---|---|---|
| ent003 | 6 | 2 (2, 13) | 34,0 | 0 – 45 | 34,0 | 2 | 233,2 | 53,6 / 77,8 / 69,8 | 8/12 |
| **nsteps1024, nouvelles graines** | 8 | 2 (7, 9) | **38,0** | 0 – 46 | **35,5** | 2 | 231,5 | 54,0 / 78,3 / 70,6 | 22/24 |
| nsteps1024, série 5 (graines 2, 13, 21, 42, 1 et 5) | 6 | 1 (1) | 42,5 | 0 – 44 | 41,5 | 1 | 231,9 | 53,3 / 76,8 / 69,3 | — |
| nsteps1024, séries 5 et 6 | 14 | 3 | 42,0 | 0 – 46 | 38,5 | 3 | 231,7 | 53,7 / 77,6 / 70,0 | — |

**Modèles immobiles** (0/12 sous 0,7 et sous 0,5, aucun tour bouclé) : 5 sur 42. Aucun n'est le meilleur modèle de sa graine, car le modèle final de chacune de ces graines roule, sans finir plus de 8 courses de validation sur 12.
- ent003 graine 2 : sauvegardes 600k et 700k (final : 4/12) ;
- ent003 graine 13 : sauvegarde 600k (700k : 4/12, final : 8/12) ;
- nsteps1024 graine 7 : sauvegardes 600k et 700k (final : 4/12).

**ent003 graine 21 et `233935`**, même graine d'entraînement, mêmes courses (graines de course 20000 et 30000, sous 0,7) : ent003 fait 43 et 42/46 avec chacune de ses sauvegardes 600k et 700k, et 40/46 avec son modèle final (graine 20000 seulement) ; `233935` fait 44 et 45/46.

Runs (préfixe `driver2-`) :

| Config | Graine 21 | Graine 2 | Graine 13 | Graine 42 | Graine 1 | Graine 5 |
|---|---|---|---|---|---|---|
| ent003 | `20261201-133913` | `20261201-150032` | `20261202-083905` | `20261202-095250` | `20261202-162012` | `20261202-173014` |

| Config | Graine 3 | Graine 4 | Graine 6 | Graine 7 | Graine 8 | Graine 9 | Graine 10 | Graine 11 |
|---|---|---|---|---|---|---|---|---|
| nsteps1024 | `20261201-142021` | `20261201-152045` | `20261202-090239` | `20261202-103836` | `20261202-164854` | `20261202-183701` | `20261202-185417` | `20261202-192127` |

## Filtre et confirmation sur quatre graines de course

Sept modèles ont fait au moins 44/46 avec les graines de course 20000 et 30000. Un seul passait aussi le seuil de temps : nsteps1024 graine 8, modèle final (`164854`), 46 et 46/46 en 196,3 s (17 circuits, deux graines réunies). Il a rejoué Montréal et Monza sous la pluie avec les graines 40000 et 50000 : 4 arrivées sur 4 (Montréal : 1 choc avec chaque graine ; Monza : 0), soit 8/8. Il a ensuite rejoué les 46 courses avec ces deux graines ; les temps au tour de Montréal et Monza y sont identiques à ceux du rejeu.

Les six autres, trop lents (temps moyen sur les 17 circuits, graines 20000 et 30000 réunies ; `233935` fait 189,8 s et B 211,3 s sur les mêmes courses) :

- nsteps1024 graine 8, 700k : 45 et 46/46, 214,1 s ;
- nsteps1024 graine 6, final : 46 et 44/46, 215,5 s ;
- nsteps1024 graine 6, 700k : 44 et 44/46, 227,8 s ;
- nsteps1024 graine 3, 700k : 44 et 44/46, 239,4 s ;
- nsteps1024 graine 6, 600k : 44 et 44/46, 242,3 s ;
- ent003 graine 42, 600k : 45 et 45/46, 245,9 s.

Sous 0,7, sur les 4 graines de course :
- Tours : meilleur tour sur les validations des 4 graines.
- Temps moyen : courses finies sur les 17 circuits, 4 graines réunies.
- Chocs : moyenne par course, toutes courses comprises (184 courses).

| Modèle | 20000 | 30000 | 40000 | 50000 | **Moyenne /46** | **Min** | **Montréal et Monza, pluie** | Tours O / Z / M (s) | **Temps moyen 17c (s)** | Chocs/course | Abandons | Règle de CRA-108 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `233935` : nsteps1024 graine 21, final (série 5) | 44 | 45 | 45 | 44 | **44,50** | **44** | **4/8** | 42,2 / 61,0 / 55,6 | **190,1** | 2,94 | 6 stagnations | non : Montréal et Monza 4/8 < 7/8 |
| B : nsteps512 graine 2, final (`194118`, série 4) | 44 | 44 | 45 | 46 | **44,75** | **44** | **8/8** | 47,0 / 67,8 / 62,4 | **211,3** | 0,33 | 5 stagnations | non : temps 211,3 s > 200,0 s |
| **nsteps1024 graine 8, final (`164854`)** | 46 | 46 | 45 | 44 | **45,25** | **44** | **8/8** | 43,8 / 63,4 / 56,9 | **195,9** | 0,08 | 3 stagnations | **oui** |

Par graine de course, `164854` finit les 34 courses des 17 circuits avec chacune des 4 graines ; il perd 0, 0, 1 et 2 courses de validation. Sous 0,5, il fait 45 et 46/46 avec les graines 20000 et 30000 (`233935` : 45 et 43 ; B : 43 et 44).

Abandons, tous sous la pluie et tous par stagnation (nombre de chocs entre parenthèses) :

| Graine de course | `233935` | B (`194118`) | `164854` |
|---|---|---|---|
| 20000 | MoscowRaceway (2), Shanghai (0) | BrandsHatch (1), Shanghai (0) | aucun |
| 30000 | Monza (39) | MexicoCity, validation (0), Austin (0) | aucun |
| 40000 | Montréal (137) | MexicoCity, validation (1) | Zandvoort, validation (0) |
| 50000 | Montréal (156), Monza (116) | aucun | Zandvoort, validation (1), Zandvoort, validation (0) |

- **Les abandons de `164854` sont tous à Zandvoort sous la pluie**, un circuit de validation : avant la fin du premier tour avec la graine 40000, après 1 et 2 tours avec la 50000. Il ne reste pas plaqué contre un mur (0 ou 1 choc), à la différence de `233935` à Montréal et Monza. Sous 0,5, il finit Zandvoort sous la pluie avec les deux graines mesurées ; son seul abandon y est Shanghai sous la pluie, avec la graine 20000 (2 chocs).
- **Aucun abandon en commun** entre `164854` et les deux autres.
- **Aucune de ces courses n'a été coupée par la limite de 300 s.**

## Conclusions

- **Un seul modèle remplit la règle : nsteps1024 graine 8, modèle final (`driver2-20261202-164854-ppo`), devenu le pilote driver2 le 02/12.**
  - **Il finit plus de courses que `233935` et B** : 45,25 de moyenne contre 44,50 et 44,75, avec le même minimum (44). Face à `233935`, c'est 0,75 course de plus en moyenne, au-dessus de la demi-course de la règle de départage.
  - **Il finit Montréal et Monza sous la pluie avec les 4 graines de course** (8/8, contre 4/8 pour `233935`), avec 0 à 2 chocs par course.
  - **Il est 3 % plus lent que `233935`** : 195,9 s contre 190,1 s en temps moyen sur les 17 circuits, et des tours de 43,8 / 63,4 / 56,9 s contre 42,2 / 61,0 / 55,6 s. Il reste 7 % plus rapide que B (211,3 s).
  - **Il ne touche presque plus les murs** : 0,08 choc par course, contre 2,94 pour `233935` et 0,33 pour B.
  - **Il est reproductible avec `make train`** : c'est le modèle final d'un run complet. Réentraîné sur la branche de CRA-100 (`driver2-20261202-200227-ppo`), il redonne les mêmes poids, pour le modèle final comme pour toutes les sauvegardes (commits `17c8aea`, `161a5c6` et `9c47abb`).
  - **Son point faible : Zandvoort sous la pluie**, 3 abandons sur 8 courses (voir plus haut).
- **ent003 est à écarter.** Sa médiane est de 34,0 sous 0,7, contre 42,5 pour nsteps1024 sur les mêmes 6 graines (série 5), et 34,0 aussi sur le modèle final seul. Deux graines sur six ont leur meilleur modèle à moins de 11/12 (2 et 13), deux autres plafonnent à 34/46 (1 et 5), et 3 de ses 18 modèles sont immobiles. Réduire le hasard ne lui a pas appris à se dégager : ses seuls modèles à 4/4 à Montréal et Monza sous la pluie sont des sauvegardes 600k, lentes (233,2 et 245,9 s, graines 20000 et 30000 réunies).
- **nsteps1024 est dispersée, et `164854` est un tirage favorable.** Sur les 8 nouvelles graines, la médiane tombe à 38,0 (35,5 sur le modèle final seul), contre 42,5 dans la série 5. Deux graines sont ratées (7 et 9), deux sont lentes (4 et 11 : 34 et 28/46, avec 11 et 15 abandons pour temps écoulé). La graine 8 est la seule à remplir la règle.
- **Les modèles qui finissent Montréal et Monza sous la pluie sont presque tous lents.** Onze modèles font 4/4 avec les graines 20000 et 30000 sous 0,7 (neuf de nsteps1024 sur les graines 3, 6, 8 et 10, deux d'ent003). Temps moyen sur les 17 circuits, ces deux graines réunies, contre 189,8 s pour `233935` sur les mêmes courses :

  | Modèle | Totaux (20000, 30000) | Temps moyen 17c (s) |
  |---|---|---|
  | nsteps1024 graine 8, final (`164854`) | 46, 46 | **196,3** |
  | nsteps1024 graine 8, 600k | 43, 43 | 211,8 |
  | nsteps1024 graine 3, final | 44, 41 | 213,5 |
  | nsteps1024 graine 8, 700k | 45, 46 | 214,1 |
  | nsteps1024 graine 6, final | 46, 44 | 215,5 |
  | nsteps1024 graine 6, 700k | 44, 44 | 227,8 |
  | ent003 graine 21, 600k | 43, 42 | 233,2 |
  | nsteps1024 graine 3, 700k | 44, 44 | 239,4 |
  | nsteps1024 graine 6, 600k | 44, 44 | 242,3 |
  | nsteps1024 graine 10, 700k | 42, 43 | 244,7 |
  | ent003 graine 42, 600k | 45, 45 | 245,9 |

  Un seul passe sous 200 s. Le dilemme entre vitesse et pluie reste la règle ; `164854` en est l'exception.
- **Le piège de l'immobilité revient, avec les deux configurations** : 5 modèles immobiles sur 42 (3 avec `ent_coef` 0,003, 2 avec 0,005 sur la graine 7). `ent_coef` 0,005 le réduit sans le supprimer, et 0,003 ne fait pas mieux : 3 modèles immobiles sur 18, contre 2 sur 18 pour nsteps1024 sur les mêmes graines dans la série 5 (graine 1).
- **Un modèle peut chuter avec une autre graine de course** : ent003 graine 42, modèle final, fait 44/46 avec la graine 20000 et 33/46 avec la graine 30000 (11 abandons sous la pluie sur les 17 circuits).
- **Une partie des abandons vient de notre limite de 300 s.** Sur les 1 998 courses jouées sous 0,7 pendant la série avec les graines de course 20000 et 30000, il y a 367 abandons : 227 stagnations, 140 « temps écoulé » et aucune sortie de piste. Les 92 courses de la confirmation (graines 40000 et 50000) ajoutent 3 stagnations, celles de `164854` à Zandvoort. Les « temps écoulé » touchent les modèles lents : nsteps1024 graine 4, 700k (17) et final (11) ; graine 10, 600k (15) ; graine 11, final (15) ; ent003 graine 1, final (12) et 700k (10). Leurs totaux bas mesurent donc surtout leur lenteur.

Règles de course du simulateur (3 tours, stagnation, sortie de piste, absence de limite de temps) : voir `RESULTATS-s4.md`.
