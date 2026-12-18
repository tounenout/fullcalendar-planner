# FullCalendar Planner v0.4.2

## Mission : atteindre trois blocs visibles par jour

Cette version **expérimente** deux réglages complémentaires :

1. `dayMaxEvents: 3` demande à FullCalendar d'afficher jusqu'à trois événements avant le lien `+N`.
2. Une hauteur minimale de **112 px** est réservée aux cellules via `planner-day-cell` et sa zone interne.

**Attention, résultat non garanti** : la vue multimois `multiMonthYear` a une limitation connue concernant `dayMaxEvents` et `dayMaxEventRows`. La hauteur supplémentaire pourrait être prise en compte sans que la limite de trois événements le soit. Cette version doit être évaluée sur TrueNAS avant de la considérer validée.

## Test demandé

Dans un mois visible :

- Créer quatre blocs d'une journée à la même date, avec quatre couleurs distinctes.
- Vérifier si trois blocs sont visibles et si le quatrième apparaît sous `+1`.
- Ajouter un cinquième bloc et contrôler le `+2`.
- Vérifier qu'on peut toujours déplacer, redimensionner et modifier les blocs.
- Vérifier que les cellules ne sont pas devenues trop hautes.

Si le résultat est incorrect, revenir au tag `v0.4.1` dans TrueNAS. Les couleurs enregistrées dans le navigateur sont conservées.

## Ce qui reste inchangé

- Grille annuelle 3 × 4 et défilement existant.
- Création à la souris ; champs de début/fin inclusifs pour franchir les mois.
- Glisser-déposer, redimensionnement, édition, suppression.
- Couleurs configurées, week-ends, fériés et vacances zone B.
- Port TrueNAS **31000:80**.
- Pas encore de SQLite : les blocs disparaissent au rechargement.

## Installation

1. Extraire l'archive et copier les fichiers à la racine du dépôt `tounenout/fullcalendar-planner` sur GitHub.
2. Conserver le workflow `.github/workflows/docker.yml` existant si le dossier caché ne peut pas être importé depuis le navigateur.
3. Faire un commit sur `main`, puis publier une release/tag **v0.4.2** sur ce commit.
4. Confirmer la réussite de GitHub Actions et l'image `ghcr.io/tounenout/fullcalendar-planner:v0.4.2`.
5. Modifier l'application TrueNAS existante pour utiliser ce tag, sans changer le port `31000:80`.

## Sources

- https://fullcalendar.io/docs/dayMaxEvents
- https://fullcalendar.io/docs/dayMaxEventRows
- https://github.com/fullcalendar/fullcalendar/issues/7270
