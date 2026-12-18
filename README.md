# FullCalendar Planner V0.6.0 : types d'événements personnalisables

## Nouveautés

- Créer, renommer, recolorer et supprimer des types depuis **Paramètres > Types d’événements**.
- Les nouveaux types apparaissent immédiatement dans le sélecteur de création/modification de bloc.
- Les types et leurs couleurs sont enregistrés dans SQLite (`event_categories`).
- Les types historiques (Congés, RTT, Vacances personnelles, Autre) sont migrés automatiquement.
- Les blocs existants conservent leur catégorie, leur couleur personnalisée et leurs dates.
- La suppression d'un type utilisé par des blocs est refusée : modifier ces blocs d'abord.
- Une modification de la couleur d'un type s'applique aux futurs blocs de ce type, **pas aux blocs déjà posés**.

## Déploiement depuis le dépôt existant

**Ce ZIP est une mise à jour de fichiers complets, pas un dépôt autonome.** Remplacer uniquement :

- `backend/server.py`
- `src/main.js`
- `src/style.css`
- `index.html`
- `package.json`

Ne supprimer **aucun** autre fichier (`Dockerfile`, `src/contrast.js`, `src/holidays.js`, `src/school-zone-b.js`, workflow GitHub, etc.).

1. **Sauvegarder `planner.db` avec l'application arrêtée ou via une sauvegarde SQLite cohérente avant cette première migration.**
2. Mettre à jour ces fichiers dans le dépôt, commit sur `main`.
3. Créer le tag / release `v0.6.0`, vérifier le build GitHub Actions.
4. Dans TrueNAS, changer **uniquement** l'image vers `ghcr.io/tounenout/fullcalendar-planner:v0.6.0`.
5. Conserver `31000:80` et `/mnt/pool1/FullCalendar/data:/data`.

La base SQLite est migrée automatiquement au premier démarrage. Ne pas supprimer ni réinitialiser le dataset.

## Tests conseillés

1. Vérifier la présence des blocs existants après mise à jour.
2. Créer un type « Formation » avec une couleur personnalisée.
3. Créer un bloc de type « Formation » ; F5 ; vérifier qu'il reste.
4. Renommer « Formation » ; vérifier que le bloc existe toujours.
5. Modifier la couleur du type : vérifier qu'elle est proposée pour un **nouveau** bloc.
6. Tenter de supprimer le type utilisé : le bouton doit être désactivé.
7. Réaffecter/supprimer le bloc, puis supprimer le type.
8. Redémarrer TrueNAS et vérifier types, paramètres et blocs.
9. Vérifier les thèmes clair/sombre, en particulier les contours des mois.

## Limites

- Pas de réorganisation manuelle des types par glisser-déposer.
- Pas de recoloration rétroactive des blocs.
- Les modifications de types sont enregistrées immédiatement via leurs propres boutons ; le bouton global Enregistrer reste dédié aux paramètres généraux.
- API non authentifiée en interne : conserver les protections d'accès habituelles.

Vérifications locales : syntaxe JavaScript/Python, tests de migration SQLite et API. La compilation Docker et le rendu réel sont à confirmer sur TrueNAS.
