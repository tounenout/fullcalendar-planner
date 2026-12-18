# FullCalendar Planner v0.5.0 : SQLite

## Ce qui change

Le serveur Python sert les fichiers Vite **et** l'API sur le même port. Le module Python `sqlite3` gère la base `planner.db` : aucune installation SQLite dans le conteneur n'est nécessaire. Les événements et les paramètres sont conservés, y compris après un redémarrage du conteneur, **si `/data` reste monté sur un stockage persistant**.

- `GET /api/health` : état de l'API
- `GET/POST /api/events` : lire / créer les blocs
- `PUT/DELETE /api/events/{uuid}` : modifier / supprimer
- `GET/PUT /api/settings` : lire / sauvegarder les préférences
- Fin des événements **exclusive** en base, exactement comme dans FullCalendar.
- Une erreur de sauvegarde dans SQLite est affichée dans l'interface. Le glisser-déposer est annulé automatiquement si l'API échoue.

## TrueNAS : opération indispensable, ajouter un volume

**ATTENTION : avant de mettre à jour l'application existante, adapter son YAML.** Il ne suffit plus de changer l'image : il faut aussi le volume `planner-data:/data`. Le stockage dans le conteneur seul serait effacé lors d'une mise à jour.

Exemple complet fourni dans `compose.truenas.yaml` utilisant un volume Docker nommé (persistant lors du remplacement des conteneurs, tant que le volume n'est pas supprimé).

Pour faciliter snapshots et sauvegardes TrueNAS, remplacer le montage par un *chemin d'un dataset existant dédié*, par exemple si ton pool s'appelle `tank` : `/mnt/tank/apps/fullcalendar-planner:/data`. **Ne pas recopier ce chemin sans remplacer le nom du pool**. Créer le dataset avant de déployer et s'assurer que le conteneur peut écrire dedans.

**Conserver le port `31000:80`**, le reverse proxy et l'authentification existants. L'API n'a pas encore de compte utilisateur natif : **ne pas l'exposer publiquement sans le contrôle d'accès Authentik**.

## Déploiement GitHub

1. Extraire le ZIP et importer tous les fichiers dans le dépôt du projet. Conserver `.github/workflows/docker.yml` si l'import de fichiers cachés ne marche pas.
2. Commit `main`, puis tag/release `v0.5.0` pointant dessus.
3. Vérifier que GHCR a construit `ghcr.io/tounenout/fullcalendar-planner:v0.5.0` et que l'action est verte.
4. Dans TrueNAS, éditer le YAML existant : mettre la nouvelle image **et ajouter le volume**. Ne pas supprimer l'application ou les volumes de la version précédente sans sauvegarde.
5. Valider `http://IP_DU_NAS:31000/api/health` (réponse `ok:true`).

## Tests de persistance

1. Créer un bloc test sur deux mois.
2. Faire F5 ; le bloc doit rester.
3. Déplacer/redimensionner le bloc ; faire F5 et vérifier la nouvelle position.
4. Modifier la couleur du thème dans Paramètres ; ouvrir depuis un deuxième navigateur, la préférence doit y apparaître.
5. Redémarrer l'application depuis TrueNAS, vérifier que tout est conservé.
6. Supprimer le bloc et recharger.

## Anciennes versions

Les anciennes versions n'enregistraient **pas les blocs** : il n'existe donc pas de données historiques à importer. Les couleurs du `localStorage` de **ton navigateur courant** sont importées automatiquement au premier démarrage SQLite (si la base de paramètres est vide). Les paramètres sont ensuite centralisés sur le NAS.

## Sauvegarde

- Pour sauvegarder toutes les données : sauvegarder le fichier `/data/planner.db` (de préférence application arrêtée ou via une sauvegarde SQLite cohérente).
- Conserver le volume / dataset lors des mises à jour. Ne pas le supprimer avec `docker compose down -v`.
- Retour arrière possible en image `v0.4.6`, mais cette ancienne version ne lit **pas** la base SQLite.

## Limites

- Pas encore de comptes multiples ou historique des modifications.
- Pas de synchronisation instantanée entre onglets ouverts : recharger pour voir les changements d'un autre appareil.
- La compilation Vite/Docker sera à confirmer via GitHub Actions ; les tests backend automatiques et la syntaxe source sont inclus.
