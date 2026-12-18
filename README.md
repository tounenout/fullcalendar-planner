# FullCalendar Planner v0.5.10 : ajustement du quadrillage sombre

Mise à jour partielle à appliquer **par-dessus ton dépôt existant**, sans supprimer les autres fichiers.

Remplacer uniquement : `src/style.css`, `package.json`, `index.html`.

- Grille du thème sombre : `#45494F` (verticales, horizontales, cases avec/sans date).
- Fond des cases sans date : `#111827`.
- Thème clair et logique SQLite inchangés.
- Conserver `src/main.js`, `backend/server.py`, `Dockerfile` et tous les autres fichiers.
- Sur TrueNAS, conserver `/mnt/pool1/FullCalendar/data:/data` et `31000:80`.
- Après commit, tag `v0.5.10`, vérification GitHub Actions, puis mise à jour de l'image.

La syntaxe des fichiers et l'archive ont été vérifiées. L'aspect réel des traits dépend du rendu FullCalendar dans ton navigateur : **test visuel nécessaire**.
