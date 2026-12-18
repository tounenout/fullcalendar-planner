# FullCalendar Planner v0.4.4

## Nouveauté : thèmes

Le bouton **⚙ Paramètres** contient une section **Apparence** :

- ☀️ Clair (par défaut, conserve l'expérience des versions précédentes).
- 🌙 Sombre (fond ardoise, cases ordinaires foncées, texte clair).
- 💻 Automatique (suit le thème clair/sombre du système d'exploitation).

Le choix est enregistré dans le `localStorage` existant, à côté des réglages des couleurs et du cadre d'aujourd'hui. En mode Automatique, l'interface suit les changements du système sans rechargement.

## Autre correction

- Le gris perle apparaît maintenant **derrière le calendrier et entre les mois**, et pas uniquement autour de la carte.
- Deux blocs visibles avant `+N` : réglage `dayMaxEvents: 2` conservé.
- Hauteur minimale : **80 px**.
- Grille annuelle 3 × 4, en-têtes hebdomadaires contrastés et défilement conservés.
- Aucun changement de logique des blocs, du glisser-déposer ou des jours fériés et scolaires.

## Limitations

- Les fonds de jours fériés, vacances scolaires et week-ends conservent leurs couleurs choisies, y compris en mode sombre. Si tu as choisi une couleur très foncée, vérifie le contraste avec le numéro de date.
- Les événements sont toujours **temporaires**, perdus au rechargement ; SQLite viendra ensuite.
- Les préférences sont conservées uniquement dans le navigateur actuel.
- La compilation Docker et le rendu réel de FullCalendar restent à valider sur TrueNAS.

## Installation

1. Extraire le ZIP et remplacer les fichiers à la racine du dépôt GitHub.
2. Commit sur `main`.
3. Créer le tag/release **v0.4.4** sur ce commit.
4. Confirmer Github Actions au vert et l'image `ghcr.io/tounenout/fullcalendar-planner:v0.4.4`.
5. Dans **l'application TrueNAS existante**, changer uniquement le tag de l'image par `v0.4.4`.
6. Conserver le port **31000:80**.
7. Tester Clair, Sombre et Automatique depuis Paramètres, puis la création et le déplacement des blocs.

Retour arrière : rétablir l'image `v0.4.3`.

## Références

- https://fullcalendar.io/docs/custom-themes
- https://fullcalendar.io/docs/day-cell-render-hooks
