# FullCalendar Planner 0.5.6 : rework ciblé, sans migration de données

## Les fichiers fournis sont complets

Cette archive est une **mise à jour à appliquer au dépôt Git existant v0.5.5**. Elle **ne contient pas** tout le dépôt : les fichiers absents ne doivent surtout pas être supprimés.

Remplacer directement :
- `src/main.js` : consolidation des hooks officiels des titres de mois, logique de planning conservée ;
- `src/style.css` : feuille principale complète consolidée sans sélecteur `fc-classic-1Po` ;
- `index.html` : badge 0.5.6 ;
- `package.json` : version 0.5.6.

Supprimer **si présents** `src/month-header-fix.css` et **son import** (le nouveau `main.js` ne l'importe plus).

Ne pas supprimer ni modifier : `backend/server.py`, `src/contrast.js`, `src/holidays.js`, `src/school-zone-b.js`, `Dockerfile`, `.github/workflows/docker.yml`, la configuration TrueNAS, ou le dataset SQLite.

## Déploiement

1. Appliquer ces quatre fichiers à ton dépôt actuel sur `main` et commiter.
2. Créer le tag / release **v0.5.6** sur ce commit.
3. Attendre que GitHub Actions confirme la compilation de `ghcr.io/tounenout/fullcalendar-planner:v0.5.6`.
4. Dans TrueNAS, modifier uniquement **le tag de l'image**.
5. Vérifier la grille, les titres des mois (noirs en clair / blancs en sombre), et la présence des données après redémarrage.

**Conserver** l'existant : `/mnt/pool1/FullCalendar/data:/data` et `31000:80`.

## Démarche

Les titres des mois sont désormais ciblés avec `singleMonthHeaderClass` et `singleMonthHeaderInnerClass`, mécanismes publics de FullCalendar v7. L'ancien sélecteur généré `fc-classic-1Po.fc-classic-DIS` a été éliminé.

La syntaxe JavaScript et l'intégrité du ZIP ont été contrôlées ; le build Docker et le rendu final sont à confirmer sur ton infrastructure.

Documentation : https://fullcalendar.io/docs/single-month-header-render-hooks
