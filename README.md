# FullCalendar Planner v0.3.2

## Correctif "Aujourd'hui"
- Aucun fond coloré supplémentaire pour aujourd'hui.
- Le numéro du jour actuel est en gras.
- Le cadre intérieur du jour actuel est configurable : couleur et épaisseur fine 1 px, normale 2 px ou épaisse 3 px.
- Quand aujourd'hui tombe un week-end, jour férié ou vacances scolaires, le cadre se superpose à **la couleur de fond déjà prévue**, sans nouvelle couleur de fond.
- Les couleurs V0.3.x sont reprises depuis le `localStorage` existant.

## Déploiement
1. Extraire l'archive et importer à la racine du dépôt GitHub en écrasant les anciens fichiers ; conserver le workflow existant sous `.github/workflows/docker.yml` si GitHub refuse les dossiers cachés.
2. Commit sur `main`, puis nouvelle release `v0.3.2` sur `main`.
3. Vérifier la réussite de GitHub Actions et la présence de l'image `ghcr.io/tounenout/fullcalendar-planner:v0.3.2`.
4. Dans TrueNAS, modifier **l'application existante** en changeant seulement le tag d'image en `v0.3.2` et laisser le port `31000:80`.
5. Actualiser le navigateur et vérifier le cadre du jour actuel, les réglages et les autres fonds.

## Évolutions à venir
- SQLite pour conserver blocs et paramètres entre appareils.
- Gestion des types de blocs dans l'interface : création, modification et suppression.

## Limitations
- Les blocs sont temporaires dans cette version, seul le paramétrage des couleurs persiste dans le navigateur.
- Vacances scolaires zone B : périodes officielles saisies pour 2026 à 2028 ; ne pas extrapoler des périodes indisponibles.
- La compilation Vite/Docker sera validée par GitHub Actions.

## Références
- https://fullcalendar.io/docs/day-cell-render-hooks
- https://www.service-public.gouv.fr/particuliers/vosdroits/F31952
