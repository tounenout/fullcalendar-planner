# Patch de mise à jour v0.5.1 (sur le dépôt v0.5.0 existant)

Ce ZIP ne contient **que les quatre fichiers modifiés**, pas la totalité du dépôt.
Dans ton dépôt GitHub déjà en v0.5.0, remplacer :
- `src/style.css` : correction des fonds entre les mois / titres sombres.
- `index.html` : badge 0.5.1 ; aucun changement aux identifiants HTML utilisés par le JS.
- `package.json` : numéro de version 0.5.1.
- `compose.truenas.yaml` : image 0.5.1 et **montage bind vers ton dataset actuel**.

**Ne pas supprimer** `src/main.js`, `backend/server.py`, `Dockerfile`, ni les autres fichiers de la v0.5.0. Ils restent nécessaires pour SQLite.

Conserver le dataset `/mnt/pool1/FullCalendar/data` et sa base `planner.db`. Installer comme d'habitude : commit, tag `v0.5.1`, workflow GHCR, puis modifier l'image de l'app TrueNAS. Conserver le montage existant `/mnt/pool1/FullCalendar/data:/data` et `31000:80`. Lancement sans accès externe direct : l'API n'a pas encore de contrôle d'accès propre.

Vérifier dans le navigateur l'absence du blanc entre les mois, les noms des mois en blanc dans le mode sombre, la persistance SQLite après redémarrage. La compilation GitHub et le rendu n'ont pas été reproduits dans cet environnement.
