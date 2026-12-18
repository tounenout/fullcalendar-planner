# FullCalendar Planner v0.4.6

## Réorganisation de Paramètres

**Choix UX : une seule fenêtre avec trois sections séparées**, plutôt que trois onglets. Toutes les commandes sont immédiatement visibles par défilement et un seul bouton Enregistrer sauvegarde tout.

- **Système** : thème clair, sombre ou automatique ; couleur et épaisseur du cadre du jour actuel.
- **Calendrier** : week-ends, jours fériés et vacances scolaires de zone B.
- **Événements** : couleurs par défaut des types de blocs Congés, RTT, Vacances personnelles et Autre.

Même clé localStorage que la v0.4.5 : `fullcalendar-planner-colors-v1`. La migration des préférences ne nécessite aucune manipulation.

## Comportements conservés

- Grille annuelle 3 × 4, cases d'au moins 80px, tentative de 2 blocs avant +N.
- Thèmes clair, sombre et automatique, contraste WCAG, titres des mois blancs en thème sombre.
- Sélection à la souris, modification de dates (fin incluse), déplacement et redimensionnement.
- Création, édition, changement de couleurs et suppression avec confirmation.
- Port TrueNAS **31000:80**.
- Les blocs restent temporaires, pas encore persistés après rechargement. **SQLite sera la prochaine grande étape.**

## Installation

1. Extraire ce ZIP et ajouter/remplacer les fichiers à la racine du dépôt GitHub.
2. Commit sur `main`.
3. Publier le tag/release **v0.4.6** sur ce commit.
4. Confirmer Github Actions au vert et l'image `ghcr.io/tounenout/fullcalendar-planner:v0.4.6`.
5. Dans **l'application TrueNAS existante**, changer uniquement le tag d'image vers `v0.4.6`. Port inchangé : `31000:80`.
6. Ouvrir Paramètres, vérifier les trois groupes puis modifier une couleur et le thème ; enregistrer et recharger pour vérifier la conservation des réglages.

Retour arrière : image `v0.4.5`.

## Limites de validation

Syntaxe source et intégrité ZIP testées localement. La compilation Vite/Docker et le rendu final sont à confirmer via GitHub Actions et le navigateur TrueNAS.
