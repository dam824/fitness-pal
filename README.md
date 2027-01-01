# Élan · V4.2

PWA privée en français, pour plusieurs adultes. Le premier compte gère les invitations. Chaque personne a ses propres identifiants, séances, bilans, repas et courses. On peut prévoir plusieurs convives dans un menu. Les journaux de deux comptes restent indépendants.

Les 32 exercices sont animés en 3D. [Aperçu du lecteur](qa/lecteur-3d.png) · [Interface](docs/revue-ctpo.md) · [Vérifications](qa/README.md)

<img src="qa/demo-studio.png" width="260" alt="Bibliothèque des mouvements"> <img src="qa/row-pose.png" width="260" alt="Rowing un bras avec une kettlebell"> <img src="qa/demo-suivi.png" width="260" alt="Suivi de la semaine">

## Installer sur le NAS

Prévois Docker avec Compose v2 récent, un terminal, OpenSSL et un accès réseau pour télécharger les images et dépendances. Docker construit la PWA avec Node, puis la sert avec Nginx. Le navigateur du téléphone calcule la 3D. Le NAS n’a besoin ni de Blender, ni de carte graphique, ni d’environnement Node ou PHP sur l’hôte.

1. Depuis le répertoire où tu places tes projets Docker, clone le dépôt avec une clé autorisée sur GitHub. Le dépôt public est également accessible par HTTPS avec `git clone https://github.com/dam824/fitness-pal.git`. Si tu as déjà récupéré le projet via l’interface du NAS ou décompressé **Elan-V4.2-NAS.zip**, ouvre directement le dossier contenant `compose.yaml` et passe à l’étape 2.

```sh
git clone git@github.com:dam824/fitness-pal.git
cd fitness-pal
```

2. Exécute les commandes ci-dessous. Le script crée un fichier caché `.env` privé et conserve tout fichier existant. Ne copie pas `.env.example` à sa place. Note le code d’installation affiché par la dernière commande dans un endroit privé.

```sh
sh init.sh
docker compose -p elan-v4 config --quiet
docker compose -p elan-v4 up -d --build --wait
docker compose -p elan-v4 ps
curl -fsS http://127.0.0.1:8792/api/health
grep '^ELAN_SETUP=' .env
```

3. Vérifie que les trois services sont sains et que la réponse contient `"ready":true`. En cas de problème, regarde `docker compose -p elan-v4 logs --tail=40`. Si le port est occupé, remplace `ELAN_PORT` dans `.env` et adapte l’adresse de destination du proxy. Le port local de PostgreSQL reste interne au projet.
4. Configure une **adresse HTTPS privée dédiée** pour les deux téléphones. Le serveur écoute sur 127.0.0.1 par défaut. Garde `ELAN_HTTPS=true` pour les cookies sécurisés et utilise la racine du site. Évite la publication Internet et les redirections de port sur la box. [Publication de ports Docker](https://docs.docker.com/engine/network/port-publishing/)

### Avec Tailscale sur l’hôte

Le NAS et les deux téléphones doivent pouvoir communiquer dans le réseau privé. Vérifie les droits de chacun et les routes existantes avec `tailscale serve status`. Si le port HTTPS 8443 est libre et si Tailscale fonctionne sur l’hôte du NAS, exécute les commandes suivantes. Un Tailscale en conteneur séparé peut avoir une autre adresse de boucle locale.

```sh
tailscale serve --bg --https=8443 http://127.0.0.1:8792
tailscale serve status
```

Ouvre l’adresse HTTPS affichée avec son port. Autorise HTTPS si Tailscale te le demande. Utilise Serve et laisse Funnel désactivé. Un reverse proxy privé déjà en place avec un certificat reconnu peut également pointer vers le serveur local. [Guide Serve](https://tailscale.com/kb/1312/serve) · [Commande](https://tailscale.com/kb/1242/tailscale-serve)

## Comptes et reprise du journal

- Dans **Créer mon compte**, saisis ton prénom, ton e-mail, un mot de passe de 12 à 128 caractères et, sur le NAS, la valeur de `ELAN_SETUP`. Le premier compte devient propriétaire. Le code d’installation ne fonctionne plus ensuite. Conserve le fichier de configuration hors du dépôt.
- Pour reprendre la V3, ouvre l’ancienne installation **sur l’appareil qui contient tes bilans**, par exemple [la V3 locale](http://127.0.0.1:8791/). Dans le profil, choisis **Exporter en JSON**. Dans la V4, à l’étape **Mon profil**, touche **Reprendre une sauvegarde Élan**, vérifie l’adresse du compte et le nombre de cycles avant de confirmer. L’ancienne application reste intacte. Renseigne ensuite tes objectifs dans le profil.
- Si le compte contient déjà un journal, utilise **Profil et réglages → Importer une sauvegarde V2 ou V3**. Le format JSON V4 conserve la version 3 pour la compatibilité. Une restauration remplace les données de ce compte, après confirmation. La copie de secours locale disparaît à la déconnexion. Après un import V2, vérifie les mesures du profil.
- Ouvre **Profil et réglages → Inviter une personne**. Transmets le code en privé. Sur son appareil, la personne invitée ouvre la même adresse, choisit **J’ai une invitation**, entre le code et crée son compte avec son propre e-mail. Chaque code vaut 48 h et une seule inscription. Élan n’envoie pas d’e-mail et ne vérifie pas la boîte de réception.
- Les appareils utilisant la même installation se synchronisent. Le Mac et le NAS ont chacun leur base si tu démarres les deux. Pour passer de l’un à l’autre, chaque membre peut exporter puis importer son journal. La restauration PostgreSQL transfère l’ensemble des comptes vers une nouvelle installation.
- Le mot de passe se change dans le profil. S’il est oublié, l’administrateur du NAS peut le réinitialiser dans le terminal avec la commande ci-dessous. Le nouveau mot de passe se saisit sans l’afficher. Les sessions serveur du compte sont fermées. Une copie déjà téléchargée sur un appareil hors ligne reste accessible localement.

```sh
docker compose -p elan-v4 exec api php artisan elan:password adresse@exemple.fr
```

## Sur le téléphone

Sur iPhone, ouvre l’adresse HTTPS dans Safari, touche **Partager → Sur l’écran d’accueil**, puis **Ouvrir comme app web** si proposé. Lance Élan depuis son icône. [Guide Apple](https://support.apple.com/fr-fr/guide/iphone/iphea86e5236/ios)

Sur ton propre téléphone verrouillé, coche **Appareil personnel** à la connexion. Cette option conserve une copie du journal dans le navigateur. Attends que **Profil et réglages → Hors connexion** signale la disponibilité du programme. Ouvre une fiche et vérifie le mode avion avant une séance. Les photos de recettes se chargent à la demande. Le cache local peut être effacé par le système. Sur un appareil partagé, laisse la case vide et déconnecte-toi explicitement après usage.

Le chrono et les brouillons restent sur l’appareil utilisé. Les bilans enregistrés, le profil et les repas rejoignent le serveur dès que la connexion le permet. Laisse la page ouverte jusqu’à la mention **Synchronisé**. Si deux appareils ont modifié le même journal, choisis la version complète à conserver. L’autre reste consultable dans les réglages jusqu’à la déconnexion ou la prochaine restauration. Évite d’éditer dans plusieurs onglets à la fois.

## S’entraîner et préparer les repas

À l’inscription, choisis ton objectif et renseigne ta fréquence sportive, les pompes que tu fais habituellement, ta durée de marche et ton matériel. Les réponses déterminent le choix des exercices et la dose de départ. Le niveau reste ajustable avant la séance. Un ancien journal conserve son programme jusqu’à l’ouverture du questionnaire dans **Profil et réglages → Personnaliser mon programme**.

Choisis de 1 à 8 semaines pour le sport, en commençant le jour de ton choix. Désactive **Suivre les dates de l’entraînement** pour donner aux menus leur propre départ et leur durée, également de 1 à 8 semaines. Dans **Nutrition**, touche la date pour accéder au calendrier. Le départ des repas se verrouille après la première consommation enregistrée. Un nouveau programme archive le cycle précédent lorsqu’il contient déjà des bilans ou des repas.

Les liens `/#depart`, `/#mouvements`, `/#mouvements/strict`, `/#nutrition` et `/#suivi` ouvrent ces vues après connexion. Ils laissent la priorité à une saisie ou à une séance en cours. Après une mise à jour, ferme les fenêtres Élan une fois les changements synchronisés et rouvre l’application. La PWA attend la fermeture des anciennes fenêtres avant d’activer une nouvelle version.

- Depuis **Aujourd’hui**, touche **Lancer la séance**, puis **En forme**. Si tu es fatigué, le choix d’alléger reste réversible. En cas de douleur, interromps le geste. Consulte aussi les [précautions de reprise](docs/programmation.md).
- Une pression sur le geste suspend le chrono. Ferme la fiche pour retrouver la même étape. La lecture fait défiler les positions clés, avec ralenti et pas à pas. En cas de verrouillage ou d’interruption prolongée, le chrono reste en pause jusqu’à ta reprise. Si le maintien d’écran ne fonctionne pas, garde l’écran éveillé manuellement. Les transitions restent visibles sans son. La touche son est en haut à droite.
- Dans l’AMRAP et le For Time, valide chaque tour entier. La flèche de retour corrige le dernier. En EMOM, valide seulement une minute dont les quotas ont été réalisés dans les 45 s. Les 15 s suivantes permettent encore de corriger cette minute. Au bilan, indique les répétitions partielles, y compris 0 si tu t’es arrêté exactement à la fin du tour. Une donnée absente ne vaut pas zéro.
- Le questionnaire propose des séances au poids du corps ou avec une kettlebell de 8 kg. Consigne la charge réelle pour comparer les scores. Une variante ou une charge différente crée une comparaison séparée. Les records sont recalculés après modification. Un graphique couvre le cycle en cours, le journal garde les précédents.
- Dans **Programme**, ouvre les trois points pour échanger deux jours libres de bilan dans la même semaine ou remplacer un créneau par la box. Les jours manqués ne sont jamais doublés. Les deux séances de mobilité durent 12 minutes. Un jour peut contenir un bilan et un cumul de marche ou de vélo.
- Dans **Nutrition**, touche le dîner pour ajuster ses portions. Le menu et les courses évoluent ensemble. **J’ai mangé** enregistre ce que tu as réellement consommé. [Recettes et calcul des protéines](docs/nutrition.md)
- **Mouvements** donne accès aux 32 cartes musculaires. Dans une fiche, **Cibles** masque ou rétablit les muscles sollicités. La loupe agrandit la zone. Chaque ligne ouvre la démonstration 3D avec pause, ralenti et curseur. **Mon programme** et les catégories affinent la recherche. Les 94 positions de l’onglet **Technique** proviennent du même modèle et restent disponibles sans WebGL. [Fonctionnement et limites de l’atlas](docs/anatomie.md)
- **Nutrition → Mon assiette** affiche les repères liés à tes objectifs, puis propose des ajustements pour un ou plusieurs jours. Choisis une formule énergétique dans le profil pour ajuster les quantités. Les jours avec repas enregistrés sont protégés. Les résultats restent des estimations. [Périmètre et méthode](docs/nutrition.md) · [Suivi et progression](docs/produit.md)

## Sauvegarder et mettre à jour

Dans le dossier du projet, exécute `sh scripts/backup.sh`. Le fichier daté dans `sauvegardes/` contient les comptes, les journaux et les invitations, sans les données de session et de cache. Garde des copies chiffrées hors du NAS, avec le fichier `.env` stocké séparément. Le mot de passe de la base et la clé Laravel y figurent. Le dump et les exports JSON contiennent des données personnelles en clair. [Sauvegardes PostgreSQL](https://www.postgresql.org/docs/17/app-pgdump.html)

Pour vérifier une restauration, utilise un nouveau dossier et un nom de projet distinct, par exemple `elan-reprise`. Dans le nouveau clone ou dossier décompressé, exécute `sh init.sh`, puis choisis un port local libre dans `.env`. Le script refuse une base contenant déjà des tables et restaure le dump dans une transaction. [Référence pg_restore](https://www.postgresql.org/docs/17/app-pgrestore.html) Démarre l’API après la restauration et garde ce même nom de projet pour les opérations suivantes.

```sh
ELAN_PROJECT=elan-reprise sh scripts/restore.sh /chemin/elan-date.dump
docker compose -p elan-reprise up -d --build --wait
ELAN_PROJECT=elan-reprise sh scripts/backup.sh
```

Pour une mise à jour depuis Git, conserve le dossier, le nom du projet et le fichier `.env`. Lance les commandes suivantes depuis le clone, en vérifiant le succès de chaque opération.

```sh
sh scripts/backup.sh
git pull --ff-only
docker compose -p elan-v4 up -d --build --wait
curl -fsS http://127.0.0.1:8792/api/health
```

Avec une archive, remplace l’étape Git par la copie des fichiers de la nouvelle version. Les migrations sont exécutées au démarrage. Ferme toutes les fenêtres d’Élan puis rouvre l’application en ligne. Pour arrêter le projet utilise `docker compose -p elan-v4 stop`. La suppression du volume `journals` détruit la base.

## Architecture et développement

Vue 3, TypeScript et Vite conservent le moteur de séances, les calculs et les données de la PWA existante. Three.js est chargé à la demande sur les appareils WebGL 2, dès le premier aperçu anatomique. La silhouette préparée dans Blender et le squelette paramétrique partagent les mêmes articulations. Nginx dessert la PWA et transmet `/api/` à Laravel 13 sur PHP 8.4. PostgreSQL 17 conserve les comptes et un document versionné par personne. Le stockage actuel privilégie l’usage privé et la compatibilité avec les exports. La limite du document est de 2 Mo. Pour un service public, prévoir une gestion des comptes plus complète, une revue de sécurité, des tests de charge et un découpage du journal avant de permettre l’édition collaborative.

Les mots de passe utilisent Argon2id. Les requêtes d’écriture présentent le jeton CSRF de la session. Le serveur détermine le journal par l’identité authentifiée et vérifie aussi l’identifiant du compte actif sur l’appareil. Les cookies de session partagée expirent à la fermeture du navigateur, sous réserve de restauration automatique de session. La durée d’inactivité serveur est de sept jours. Le propriétaire ne peut pas consulter les autres journaux par l’application. Un administrateur ayant accès à PostgreSQL peut les lire. [Sessions Laravel](https://laravel.com/docs/13.x/authentication) · [CSRF](https://laravel.com/docs/13.x/csrf) · [Hachage](https://laravel.com/docs/13.x/hashing)

Le dépôt et **Elan-V4.2-Sources.zip** comprennent le code, les ressources et les tests. Voir [le protocole de test](qa/README.md) pour reproduire les contrôles avec une base isolée. `npm run dev` utilise le serveur local sur 8792 pour les requêtes API. `npm run build` reconstruit `dist-v4/` et son service worker. `python3 scripts/archives.py` produit les deux archives.
