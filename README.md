# FullCalendar Planner V0.7.0 : vacances scolaires A/B/C

**Archive de mise à jour partielle** pour le dépôt existant V0.6.1. Ne pas supprimer les fichiers non inclus. Le calendrier, les types, les styles et le stockage SQLite existants sont conservés.

## Remplacer / ajouter
- Remplacer `backend/server.py`, `index.html`, `package.json`.
- Ajouter `backend/school.py`, `src/school-ui.js`, `src/school-ui.css`.
- Conserver **sans modification** `src/main.js`, `src/style.css`, `src/contrast.js`, `src/holidays.js`, `src/school-zone-b.js`, `Dockerfile` et le workflow GitHub.

L'interface des vacances scolaires est injectée dans les paramètres par `school-ui.js`, chargé depuis le nouvel `index.html`.

## Fonctions
- Zone A, B ou C, B par défaut.
- Import HTTPS de l'ICS officiel propre à chaque zone.
- Cache SQLite par zone, avec date de dernière synchronisation.
- Synchronisation automatique à l'ouverture de l'application si les données sont absentes ou âgées de plus de 7 jours ; bouton manuel à tout moment.
- Mode hors ligne : dernières périodes conservées si le téléchargement échoue.
- Ajout, modification, suppression de périodes manuelles, jamais effacées par une synchronisation.
- Les dates de fin sont **exclusives** dans SQLite et dans le flux ICS. Le formulaire manuel demande une date de fin incluse.

## Précautions
- **Sauvegarder `planner.db` avant cette migration.**
- Conserver `/mnt/pool1/FullCalendar/data:/data` et `31000:80`.
- L'application doit pouvoir accéder en HTTPS à `fr.ftp.opendatasoft.com`.
- Source officielle : https://data.education.gouv.fr/explore/assets/fr-en-calendrier-scolaire/
- Le fichier historique `school-zone-b.js` reste dans le dépôt pour compatibilité, mais le module V0.7.0 applique la zone sélectionnée aux cellules affichées. Une refonte future pourra supprimer cette ancienne dépendance.
- Le rendu des jours fériés reste prioritaire sur celui des vacances scolaires.
- L'API de l'application n'intègre pas d'authentification : conserver ton proxy et tes restrictions d'accès.

## Installation
1. Appliquer les six fichiers ci-dessus au dépôt actuel et commiter.
2. Créer le tag `v0.7.0` sur le commit, vérifier le build GHCR.
3. Changer seulement l'image TrueNAS en `ghcr.io/tounenout/fullcalendar-planner:v0.7.0`.
4. Dans Paramètres, choisir une zone puis cliquer « Synchroniser maintenant ».
5. Tester la bascule A/B/C, le mode hors ligne, les périodes manuelles et les deux thèmes.

## Tests
Tests locaux de syntaxe et du stockage SQLite effectués ; **le téléchargement réel des ICS, le build Docker et le rendu sur TrueNAS ne sont pas validés**. Conserver V0.6.1 comme version de repli.
