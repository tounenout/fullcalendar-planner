# FullCalendar Planner v0.4.5

## Correctifs visuels

- Thème sombre : fond extérieur `#0B1120`, fond entre les mois `#111827`.
- Titres des mois blancs en thème sombre.
- Contraste automatique noir / blanc pour les chiffres des week-ends, jours fériés et vacances zone B.
- Calcul sRGB fondé sur la luminance WCAG dans `src/contrast.js`.
- Modification des couleurs dans Paramètres : recalcul immédiat du contraste des chiffres.
- Le texte des nouveaux blocs est aussi contrasté automatiquement ; l'affichage final dépend du thème FullCalendar et reste à valider.

## Tout le reste conservé

- Thèmes Clair / Sombre / Automatique ; choix mémorisé dans le navigateur.
- Deux blocs avant `+N`, hauteur minimale `80px`.
- Grille annuelle 3 × 4, sélection à la souris, drag & drop, redimensionnement et édition.
- Préférences couleurs conservées dans le navigateur ; blocs temporaires jusqu'à SQLite.
- Port TrueNAS `31000:80`.

## Publication

1. Extraire le ZIP et remplacer les fichiers à la racine du dépôt GitHub.
2. Commit sur `main`, puis publier release/tag `v0.4.5` ciblant ce commit.
3. Vérifier le rond vert GitHub Actions et l'image `ghcr.io/tounenout/fullcalendar-planner:v0.4.5`.
4. Dans TrueNAS, éditer **l'application existante** et remplacer le tag par `v0.4.5`, sans changer `31000:80`.
5. Tester en mode sombre les titres, les nouveaux fonds et les chiffres sur plusieurs couleurs claires et foncées.

Retour arrière possible : `v0.4.4`.

## Sources

- https://www.w3.org/WAI/WCAG21/Understanding/relative-luminance.html
- https://fullcalendar.io/docs/custom-themes
