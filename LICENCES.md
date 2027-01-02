# Ressources et licences

Élan est conçu pour un usage personnel et un hébergement privé. Le dépôt ne concède pas de licence générale de redistribution.

- Les exercices et recettes de départ, le principe du cycle et les structures de sauvegarde viennent du fichier V2 fourni par l’utilisateur. Le HTML et ses médias ne sont pas servis par Élan V4.
- L’identité, les tracés de l’athlète et les compositions de poses ont été créés pour Élan. Les [sources de dessin](art/gestes/README.md) permettent de régénérer les SVG. Les doigts et contours sont simplifiés pour l’affichage mobile.
- Le portrait du portail, les sept couvertures monochromes et les 25 photos de plats ont été produites pour ce projet avec ImageGen. Les WebP locaux et les instructions de création sont fournis, sans photo d’athlète empruntée à une marque. [Direction des couvertures](docs/couvertures.md) · [Planches de recettes](docs/food-prompts.md)
- Les valeurs alimentaires sont des estimations issues principalement de la table Anses-Ciqual 2020 sous Licence Ouverte. L’étiquette du skyr complète la table. [Références et transformations](docs/nutrition.md)
- Les icônes de l’interface utilisent les [Material Symbols Rounded de Google](https://github.com/google/material-design-icons) sous [licence Apache 2.0](public/licences/material-symbols.txt). Les tracés SVG proviennent de `@iconify-json/material-symbols` 1.2.103.
- Vue 3 est utilisé sous [licence MIT](public/licences/vue.txt). Les caractères [Inter Tight](public/licences/inter-tight.txt), [Manrope](public/licences/manrope.txt) et [Barlow Condensed](public/licences/barlow.txt) sont sous SIL Open Font License 1.1. Les textes des licences sont aussi servis dans `/licences/`.
- La silhouette articule les données MPFB CC0 avec des masques, des textures procédurales et un squelette créés pour le projet. [Traçabilité du modèle et de ses transformations](docs/anatomie.md). [Licence MIT de Three.js](public/licences/three.txt).
- Le serveur utilise [Laravel sous licence MIT](public/licences/laravel.txt). Les autres dépendances du serveur sont référencées dans `backend/composer.lock`. Le moteur de données utilise l’image officielle de [PostgreSQL](https://www.postgresql.org/about/licence/).
- Le conteneur utilise l’image tierce [NGINX Unprivileged](https://github.com/nginx/docker-nginx-unprivileged), téléchargée directement par Docker. Aucun binaire Docker ni navigateur n’est redistribué. Les versions et licences des outils de développement sont référencées dans `package-lock.json`.

Aucune image, animation, musique ou vidéo des applications étudiées n’est intégrée. Les signaux courts du chrono sont synthétisés localement par Web Audio.
