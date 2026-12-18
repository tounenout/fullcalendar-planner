# Correctif FullCalendar Planner v0.6.1

Ce patch contient **trois fichiers complets** à remplacer dans ton dépôt v0.6.0 :
- `src/main.js`
- `index.html`
- `package.json`

Il n'est **pas** autonome : garder tous les autres fichiers et le backend v0.6.0.

## Correctif
- À chaque ouverture des Paramètres : lecture de `/api/categories` donc recalcul des `usage_count` depuis SQLite, puis rafraîchissement du bouton Supprimer.
- Après création, modification ou suppression d'un bloc : actualisation des compteurs de types.
- Un type utilisé garde Supprimer désactivé ; un type sans bloc peut être supprimé.
- Le serveur continue à interdire la suppression lorsqu'un type est utilisé.

## Installation
1. Appliquer les trois fichiers, commit sur `main`.
2. Tag `v0.6.1`, vérifier GitHub Actions puis l'image GHCR.
3. Dans TrueNAS, changer uniquement l'image en `ghcr.io/tounenout/fullcalendar-planner:v0.6.1`.
4. Conserver le montage `/mnt/pool1/FullCalendar/data:/data` et le port `31000:80`.

## Test
1. Créer un type non utilisé : Supprimer est disponible.
2. Créer un événement de ce type puis ouvrir Paramètres : Supprimer est grisé.
3. Supprimer ou réaffecter cet événement, puis rouvrir Paramètres **sans F5** : Supprimer est actif.
4. Refaire le test après redémarrage pour confirmer la persistance SQLite.

Le schéma SQL ne change pas en V0.6.1. Rendu navigateur et compilation Docker non testés localement.
