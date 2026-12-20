# FullCalendar Planner

**Version documentée : v0.9.1**  
**Base fonctionnelle validée : v0.8.4**

Calendrier annuel personnel, hébergé sur TrueNAS, pour planifier congés et autres événements. Cette version vise uniquement la documentation et la cohérence des versions : aucune nouvelle fonctionnalité.

## Fonctionnalités

- Calendrier annuel avec création, modification et déplacement de blocs.
- Types d'événements personnalisables et couleurs associées.
- Thèmes clair et sombre, affichage des week-ends et jours fériés.
- Vacances scolaires françaises A, B et C, affichables seules, ensemble ou masquées.
- Une couleur de base pour les vacances scolaires, variantes par zone et couleur de superposition.
- Synchronisation des vacances scolaires depuis les calendriers officiels, cache SQLite et périodes manuelles.
- Événements, paramètres et préférences scolaires conservés dans SQLite.

## Structure du dépôt

- `src/main.js` : calendrier, événements, paramètres généraux.
- `src/school-ui.js` et `src/school-ui.css` : interface des vacances scolaires.
- `src/holidays.js`, `src/contrast.js`, `src/style.css` : fonctions et styles complémentaires.
- `backend/server.py` : serveur HTTP et API SQLite.
- `backend/school.py` : synchronisation et périodes scolaires.
- `backend/school_preferences.py` : préférences multizones persistantes.
- `Dockerfile` : construction de l'interface puis image Python d'exécution.
- `.github/workflows/docker.yml` : publication de l'image selon les déclencheurs configurés.
- `compose.truenas.yaml` : exemple de déploiement TrueNAS.

## Déploiement TrueNAS

L'exemple `compose.truenas.yaml` utilise :

- Image : `ghcr.io/tounenout/fullcalendar-planner:v0.9.1` (après publication effective de ce tag et de l'image).
- Port hôte : `31000:80`.
- Dataset : `/mnt/pool1/FullCalendar/data:/data`.
- Variable : `DATA_DIR=/data`.

Adapter le chemin du dataset et les ports à chaque installation. Le fichier Compose du dépôt ne modifie pas automatiquement une application déjà installée sur TrueNAS.

**Avant toute mise à jour : sauvegarder la base SQLite `planner.db`.** Conserver l'image v0.8.4 comme solution de repli. Vérifier que GitHub Actions a bien publié l'image avant de modifier TrueNAS.

## Publication d'une version

1. Mettre à jour les fichiers dans le dépôt, puis commit et push via GitHub Desktop.
2. Sur GitHub, créer le tag et la release correspondante sur la branche cible.
3. Vérifier le résultat du workflow de construction et la disponibilité de l'image GHCR.
4. Mettre à jour l'image de l'application TrueNAS, sans modifier le montage `/data`.
5. Vérifier l'ouverture du calendrier, les paramètres, la persistance et la synchronisation scolaire.

## Feuille de route

- **v0.9.x** : stabilisation progressive, nettoyage et tests de non-régression.
- **v1.0** : première version stable officielle visée.
- **v2.0** : projet de compteurs RH SNCF (RQ, RTT, congés, CET), règles à définir.
- **v3.0** : intégration Apple envisagée.

Les versions futures sont indicatives. Les priorités de coloration des jours (fériés, week-ends, vacances scolaires) pourront être rendues configurables ultérieurement.

## Note de version v0.9.1

- Documentation actualisée pour l'architecture scolaire consolidée.
- Badge d'interface et exemple Compose harmonisés en v0.9.1.
- Aucun changement prévu aux algorithmes, à SQLite, au CSS ou aux API.

**Note :** les numéros de version internes d'autres fichiers (`package.json`, réponse `/api/health`) ne sont pas modifiés par ce patch, faute de disposer ici de leur dernière version exacte. Ils restent à harmoniser dans un correctif documentaire distinct, sans remplacer des fichiers par des copies anciennes.
