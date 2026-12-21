# FullCalendar Planner

**Version candidate : v0.9.8 (consolidation, non publiée)**  
Base déployée avant consolidation : v0.9.7.10.

Planificateur annuel personnel auto-hébergé sur TrueNAS.

## Fonctionnalités
- Calendrier annuel : événements, types personnalisables et couleurs.
- Thèmes clair et sombre, week-ends et jours fériés.
- Vacances scolaires zones A, B, C, synchronisation et périodes manuelles.
- Paramètres et événements enregistrés en SQLite.
- Sauvegardes automatiques de la base, avec paramètres de conservation.

## Organisation
- `src/` : interface, styles et fonctions calendaires.
- `backend/` : serveur HTTP, SQLite, vacances scolaires et sauvegardes.
- `tests/` : tests de préférences et contrôles statiques.
- `.github/workflows/` : vérification Python et publication GHCR sur tag.

## Développement et validation
- `python -m unittest discover -s tests -p 'test_*.py' -v`
- `npm install` puis `npm run build` (dépendances requises).
- Tester les thèmes, événements, types, zones scolaires, paramètres et sauvegardes sur une instance de test.
- Le workflow de publication GHCR est déclenché par les tags `v*`.

## Déploiement TrueNAS
- Port hôte habituel : `31000:80`.
- Préserver les montages `/data` et `/backups`.
- `compose.truenas.yaml` reste volontairement sur l'image v0.9.7.10 tant que v0.9.8 n'est pas publiée.
- Sauvegarder la base SQLite avant toute mise à jour et conserver une image de repli.

## V0.9.8 : consolidation
- Fermeture HTML manquante corrigée dans les paramètres.
- Suppression de variables et d'imports inutilisés, d'une règle CSS dupliquée.
- Exclusions Git/Docker renforcées pour données SQLite et fichiers temporaires.
- Workflow de tests : checkout de la révision testée au lieu de forcer `main`.
- Pas de migration SQLite ni de changement fonctionnel volontaire.

## Limites des vérifications
Les tests unitaires existants couvrent surtout les préférences scolaires ; ils ne prouvent pas le fonctionnement de toute l'application ni des sauvegardes. La construction npm et le rendu navigateur doivent encore être validés avant publication.

## Suite envisagée
- Compléter les tests API, sauvegardes et interface.
- V1.0 stable après recette.
- V2 : compteurs RH SNCF, règles à définir.
- Intégration Apple Calendar éventuellement ultérieure.
