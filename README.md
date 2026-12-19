# FullCalendar Planner v0.7.2 : patch d'affichage

Cette archive est un **ajout**, pas une version autonome. Elle contient deux fichiers à ajouter au dossier `src/` de ton dépôt v0.7.1 :
- `src/school-display.js`
- `src/school-display.css`

Dans `index.html`, ajouter **après** la balise qui charge `/src/school-ui.js` :

    <script type="module" src="/src/school-display.js"></script>

Dans `src/school-display.js`, ajouter au tout début :

    import './school-display.css';

Ou, plus simplement, utiliser la variante de `school-display.js` déjà fournie : elle inclut cet import.

## Fonctions
- Légende « Vacances scolaires · Zone B » (A/B/C selon la zone choisie).
- Interrupteur « Afficher les vacances scolaires » dans les paramètres.
- Désactiver l'affichage ne supprime ni les données ni la synchronisation.
- Thèmes clair et sombre inchangés.

## Limite importante
L'état afficher/masquer est enregistré dans **localStorage du navigateur**, pas dans SQLite. Il est donc propre à chaque navigateur. Une prochaine consolidation du backend pourra le rendre partagé entre appareils.

L'affichage multizone est réservé à la V0.8.0 : une couleur de base choisie par l'utilisateur, trois nuances A/B/C et une couleur plus foncée pour les chevauchements, avec légende adaptée.

Le rendu réel doit être validé sur TrueNAS. Conserver la version précédente comme repli.
