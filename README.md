# FullCalendar Planner

Prototype V0.1.0 d'un calendrier annuel auto-hébergé, bâti avec le paquet **officiel FullCalendar 7.1.5** (Vanilla JS) et Vite.

## Ce que fait cette version
- Vue annuelle `multiMonthYear`, 12 mois, jusqu'à 3 colonnes selon l'espace disponible.
- Interface française, navigation année précédente / suivante / aujourd'hui.
- Image Docker statique, servie par Nginx.

**Pas encore d'événements, de glisser-déposer, de SQLite ou de gestion utilisateurs.** Ces fonctions viendront plus tard. Ne pas utiliser cette V0.1 pour saisir des congés.

## Développement local
Prérequis : Node.js et npm.

```sh
npm install
npm run dev
```

Pour vérifier une compilation :

```sh
npm run build
```

Pour rendre les installations strictement reproductibles, générer et committer ensuite le `package-lock.json` avec `npm install`, puis passer le Dockerfile de `npm install` à `npm ci`.

## Construction et publication GHCR
1. Extraire le ZIP et envoyer **son contenu** à la racine du dépôt `tounenout/fullcalendar-planner` (conserver `.github/workflows/docker.yml`).
2. Vérifier que le workflow apparaît dans l'onglet Actions.
3. Créer un tag Git **`v0.1.0`** ciblant le commit de cette V0.1.0 (ou une Release associée à ce tag).
4. Le workflow construit l'image et la publie sous `ghcr.io/tounenout/fullcalendar-planner:v0.1.0`.
5. Vérifier le succès du workflow, puis mettre le package GHCR en **Public** si nécessaire.

Le workflow ne construit **pas** l'image sur un simple commit de `main` : il réagit aux tags `v*`.

## TrueNAS
- Apps → Installer via YAML personnalisé.
- Copier le contenu de `compose.truenas.yaml` dans l'éditeur.
- Choisir le nom `fullcalendar-planner`.
- Vérifier que le port `18080` est libre puis déployer.
- Ouvrir l'adresse IP locale de TrueNAS, port `18080`, en HTTP.

Aucun volume n'est nécessaire : V0.1.0 ne stocke aucune donnée. Le futur backend SQLite demandera un dataset persistant et des sauvegardes.

## Versionnage
- Application : `v0.1.0` (tag Git et image Docker).
- FullCalendar : `7.1.5` fixé dans `package.json`.
- Vite : `6.3.5` fixé dans `package.json`.
- Éviter `latest`, tester chaque nouvelle version avant le changement de tag dans TrueNAS.

## Sources
- https://github.com/fullcalendar/fullcalendar
- https://fullcalendar.io/docs/multimonth-grid
- https://docs.github.com/actions/publishing-packages/publishing-docker-images
