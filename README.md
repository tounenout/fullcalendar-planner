# FullCalendar Planner v0.4.3

## Ajustements visuels

- On conserve **2 blocs affichés par journée** puis le lien `+N` : réglage `dayMaxEvents: 2` (sous réserve de prise en charge exacte par la vue multiMonthYear).
- Hauteur minimale des cellules réduite de **112 px à 80 px**.
- Les en-têtes des jours (L, M, M, J, V, S, D) ont un fond gris bleuté contrasté.
- Le fond autour de la grille est gris perle `#F3F5F9`.
- Les jours ordinaires restent blancs ; week-ends, fériés et vacances scolaires conservent leurs couleurs.
- Le thème sombre est volontairement **reporté à la V0.4.4**.

## Tout le reste est conservé

- Grille annuelle 3 × 4 et défilement existant.
- Sélection à la souris, dates début/fin modifiables entre mois.
- Déplacement, redimensionnement, édition, suppression de blocs.
- Paramètres des couleurs, sélection du jour actuel.
- Les bloc restent temporaires, pas de SQLite pour l'instant.
- Port TrueNAS **31000:80**.

## Déploiement

1. Extraire ce ZIP et importer tous les fichiers à la racine du dépôt `tounenout/fullcalendar-planner` sur GitHub. Conserver `.github/workflows/docker.yml` existant si le dépôt refuse le dossier caché.
2. Commit sur `main`.
3. Créer la release/tag **v0.4.3** sur ce commit.
4. Confirmer le workflow GitHub Actions et l'image `ghcr.io/tounenout/fullcalendar-planner:v0.4.3`.
5. Modifier **l'application TrueNAS existante** pour utiliser ce tag, en conservant le port `31000:80`.
6. Tester deux blocs et le `+N`, la hauteur et les fonds contrastés ; contrôler que le déplacement reste fonctionnel.

Retour arrière : image `v0.4.2` sur TrueNAS.

## Sources

- https://fullcalendar.io/docs/dayMaxEvents
- https://fullcalendar.io/docs/day-header-render-hooks
- https://github.com/fullcalendar/fullcalendar/issues/7270
