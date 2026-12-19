# FullCalendar Planner v0.8.0 - module multizone (patch de test)

Ce ZIP est un patch **à appliquer au dépôt existant v0.7.2**, pas un dépôt complet.

## Fichiers à ajouter
- `src/school-multizone.js`
- `src/school-multizone.css`

## Une ligne à ajouter dans index.html
Juste après la balise qui charge `school-display.js`, ajouter :

    <script type="module" src="/src/school-multizone.js"></script>

Le CSS est déjà importé dans le nouveau JS. Conserver `school-ui.js`, `school-display.js` et les autres fichiers existants. Ne rien modifier dans le Dockerfile ni dans SQLite.

## Fonctions
- Cases A, B, C activables séparément ou simultanément.
- Une couleur de base, palette dérivée automatiquement : trois variantes et une couleur foncée pour les superpositions.
- Légende des zones sélectionnées et des superpositions.
- Exclusion **à l'affichage** des entrées dont le libellé contient prérentrée / enseignants / professeurs.
- Utilise l'API `/api/school/periods?zone=A|B|C` déjà disponible.
- Les zones absentes sont synchronisées à la première sélection.

## Limitations importantes
- Le filtrage des événements enseignants est **visuel uniquement**. Le backend v0.7.x peut encore stocker ces lignes dans SQLite. Une consolidation ultérieure de `backend/school.py` devra les exclure à l'import.
- La sélection multizone et la couleur de base sont enregistrées dans le `localStorage` du navigateur, pas dans SQLite.
- Le sélecteur historique « Zone affichée » reste dans les paramètres et continue à piloter la zone utilisée pour les ajouts manuels.
- Le rendu simultané dépend de la compatibilité avec les modules v0.7.x et **n'a pas été testé dans Edge / TrueNAS**.

## Déploiement
1. Ajouter les deux fichiers et la balise script dans `index.html`.
2. Commit et tag `v0.8.0` (ou une étiquette de préversion).
3. Vérifier la compilation GitHub Actions, puis l'image TrueNAS.
4. Tester A seule, B seule, C seule, A+B, A+B+C, désactivation, thèmes clair/sombre, et les périodes prérentrée.

Conserver la v0.7.2 comme version de repli. Aucun changement SQLite.
