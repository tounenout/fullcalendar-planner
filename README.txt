Correctif ciblé v0.5.2 (SANS Python ni transformation automatique).

Le fichier src/month-header-fix.css est prêt.

Pour éviter de toucher à ton main.js et à SQLite :
- Ouvrir ton fichier src/style.css déjà présent sur GitHub.
- Copier et ajouter à la fin le contenu entier de src/month-header-fix.css.
- Sauvegarder / Commit / Tag v0.5.2 puis construire comme d'habitude.

OU importer month-header-fix.css dans src et ajouter tout en bas de main.js :
import './month-header-fix.css';

La seconde méthode nécessite l'ajout de cette ligne d'import dans main.js.
L'archive est un correctif, pas un projet complet.
Aucun changement de Dockerfile, backend, volume, ou SQLite.
