# FullCalendar Planner v0.4.0

## Nouvelles fonctionnalités

- Glisser-déposer de blocs de congés.
- Redimensionnement des blocs par leurs bords lorsque la vue l'autorise.
- Clic sur un bloc pour modifier son intitulé, son type et sa couleur.
- Suppression avec confirmation.
- Aucun changement volontaire des dimensions de cases, du défilement ou de la grille annuelle 3 × 4.
- Réglages de couleurs existants toujours conservés dans le navigateur.

## Limitations

- **Les blocs sont temporaires.** Tout sera perdu au rechargement. SQLite est prévu ensuite.
- Les fonds de week-end, jours fériés et vacances zone B sont statiques et non déplaçables.
- Le glisser-déposer et le redimensionnement entre mois doivent être validés dans la vue `multiMonthYear`. Ne pas présumer de la prise en charge de tous les cas avant les tests utilisateur.
- Dates scolaires intégrées uniquement pour les périodes officielles disponibles ; leur actualisation nécessitera une autre version.

## Publication et déploiement

1. Extraire le ZIP et envoyer le contenu à la racine de `tounenout/fullcalendar-planner`.
2. Conserver le workflow `.github/workflows/docker.yml` existant si le navigateur refuse l'import du dossier caché.
3. Faire un commit sur `main`.
4. Publier un nouveau tag/release `v0.4.0` ciblant **ce commit**.
5. Vérifier le rond vert GitHub Actions et l'image GHCR `ghcr.io/tounenout/fullcalendar-planner:v0.4.0`.
6. Sur TrueNAS, **modifier l'application existante** pour utiliser cette image ; conserver `31000:80`.
7. Tester un déplacement, un redimensionnement, une édition et une suppression.

Pour un retour arrière, remettre le tag d'image précédent `v0.3.4` dans TrueNAS.

## Sources

- https://fullcalendar.io/docs/event-dragging-resizing
- https://fullcalendar.io/docs/eventClick
- https://fullcalendar.io/docs/Event-setProp
- https://fullcalendar.io/docs/event-object
