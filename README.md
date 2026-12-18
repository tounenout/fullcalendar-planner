# FullCalendar Planner v0.2.0

## Nouveauté : création de blocs
- Clique sur une date pour créer un bloc d'un jour.
- Sélectionne plusieurs dates à la souris dans un mois pour créer un bloc couvrant une période.
- Donne un nom et choisis une catégorie (Congés, RTT, Vacances, Autre).
- Clique sur **Créer le bloc**.

### Limites assumées
- Les événements sont **temporaires (mémoire de la page)** : ils disparaissent au rechargement ou au redémarrage. Ne pas enregistrer de vraies vacances dans cette version.
- Pas encore de déplacer/redimensionner/supprimer un bloc, ni de base SQLite.
- La sélection par glisser-déposer entre deux mois distincts n'est pas garantie ; cette V0.2 cible d'abord la sélection dans le même mois.
- L'affichage annuel, la taille des cases et le défilement interne restent inchangés.

## Publication
1. Copier le contenu de cette archive dans le dépôt GitHub en conservant `.github/workflows/docker.yml`.
2. Commit sur `main`.
3. Créer une nouvelle release/tag **v0.2.0** pointant sur ce commit.
4. Confirmer le succès du workflow GitHub Actions et la présence de l'image `ghcr.io/tounenout/fullcalendar-planner:v0.2.0`.
5. Dans TrueNAS, **éditer** l'application existante (ne pas en créer une deuxième sur le même port) et remplacer son image par `:v0.2.0`, ou utiliser `compose.truenas.yaml`.

## Environnement
Version du paquet officiel FullCalendar : **7.1.5**, `temporal-polyfill` : **1.0.8**.
Node.js 22 est utilisé uniquement à la construction ; Nginx sert ensuite les fichiers statiques.

## Docs
- https://fullcalendar.io/docs/date-clicking-selecting
- https://fullcalendar.io/docs/select-callback
- https://fullcalendar.io/docs/Calendar-addEvent
