# FullCalendar Planner v0.4.1

## Nouvelles fonctions

- La sélection à la souris de plusieurs jours **reste disponible** dans un même mois.
- Les dates de **début** et **fin incluse** sont maintenant modifiables dans le formulaire de création et d'édition.
- La période peut traverser plusieurs mois (exemple : du 28 juillet au 15 août).
- Le sélecteur de couleur récupère `event.color` (API FullCalendar v7), plutôt qu'une propriété obsolète.
- Déplacement, redimensionnement, modification du titre/type/couleur et suppression conservés.
- Décoration des week-ends, jours fériés, vacances scolaires et cadre du jour actuel conservée.
- Le port TrueNAS reste **31000:80**.

## Comportement des dates

FullCalendar utilise une fin **exclusive** en interne. Le formulaire présente une date de fin **incluse**, plus intuitive pour planifier des congés. L'application convertit automatiquement entre les deux.

## Limitations

- La sélection à la souris entre deux mois distincts reste une limitation de la vue `multiMonthYear`. Utiliser les champs de dates pour créer ces périodes.
- Les blocs restent **temporaires** et disparaissent au rechargement. Seuls les paramètres de couleur sont conservés, localement dans le navigateur.
- Les tests d'intégration de FullCalendar dans le vrai navigateur et la compilation Docker restent à valider par GitHub Actions et TrueNAS.

## Procédure de publication

1. Extraire ce ZIP et importer les fichiers à la racine du dépôt GitHub ; conserver `.github/workflows/docker.yml` déjà présent si le navigateur refuse les fichiers cachés.
2. Commit sur `main`.
3. Créer une release/tag **v0.4.1** pointant sur ce commit.
4. Confirmer le rond vert GitHub Actions et la présence de l'image `ghcr.io/tounenout/fullcalendar-planner:v0.4.1`.
5. Dans TrueNAS, éditer l'application **existante** et remplacer uniquement son tag d'image par `v0.4.1`. Conserver le port `31000:80`.
6. Vérifier que la saisie d'une date finale d'un autre mois fonctionne, et que le sélecteur de couleur retrouve la couleur du bloc.

Retour arrière possible : `v0.4.0`.

## Documentation

- https://fullcalendar.io/docs/Event-setDates
- https://fullcalendar.io/docs/event-object
- https://github.com/fullcalendar/fullcalendar/issues/7183
