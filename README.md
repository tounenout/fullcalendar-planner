# FullCalendar Planner v0.3.0

Cette version conserve l'affichage annuel, la taille des cases et le défilement existants.

## Nouveautés
- Création de blocs avec type (Congés, RTT, Vacances personnelles, Autre) et choix de couleur individuel.
- Fond des samedis/dimanches, jours fériés français de droit commun, vacances scolaires zone B.
- Paramètres de couleurs accessibles depuis l'interface avec enregistrement dans **localStorage** du navigateur.
- Hiérarchie des fonds : fériés > vacances scolaires > week-ends.

## Limitations importantes
- Les blocs sont **uniquement en mémoire** et disparaissent à chaque rechargement. Aucune sauvegarde SQLite dans cette version.
- Les réglages ne sont partagés ni entre navigateurs ni entre appareils, et peuvent être perdus en supprimant les données du site.
- Les périodes scolaires embarquées sont limitées aux dates **2026-2028 dont les bornes sont publiées**. Pour les années ou périodes manquantes, aucun fond scolaire n'est affiché (sans inventer de dates). Par exemple les grandes vacances 2028 ne sont pas intégrées sans la rentrée suivante.
- Les fonds de couleurs ne sont pas des événements ; ils ne se déplacent pas.
- Les types de blocs sont encore fixes ; leur ajout/modification/suppression viendra avec la future persistance SQLite.
- Les nouvelles couleurs par défaut s'appliquent aux prochains blocs ; un bloc existant choisi manuellement conserve sa couleur.

## Déploiement
1. Mettre à jour les fichiers du dépôt (le dossier `.github` peut être conservé s'il existe déjà).
2. Commit sur `main`, puis publier release/tag `v0.3.0` en ciblant `main`.
3. Vérifier que GitHub Actions publie `ghcr.io/tounenout/fullcalendar-planner:v0.3.0`.
4. Dans **l'application TrueNAS existante**, remplacer seulement le tag de l'image par `v0.3.0` ; conserver `31000:80`.
5. Ouvrir l'application sur le port 31000 et tester la sélection, la fenêtre Paramètres et les fonds de couleur.

## Sources
- https://www.service-public.gouv.fr/particuliers/vosdroits/F31952
- https://www.service-public.gouv.fr/particuliers/actualites/A19019
- https://fullcalendar.io/docs/day-cell-render-hooks
