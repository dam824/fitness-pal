# Vérification d’Élan V4.2

Les tests navigateur utilisent un projet Docker de test dédié sur 127.0.0.1:8793, des personnes fictives et une sortie audio simulée. La base du port 8792 reste réservée à l’usage personnel. Les scripts utilisant des comptes vérifient le port et le nom du cookie de test avant d’écrire. Ne configure jamais ce cookie sur une installation réelle.

| Parcours | Contrôle |
|---|---|
| Code | Compilation TypeScript et Vite en production. 74 tests Node, contrôle des 32 cartes, 32 boucles et 94 rendus techniques. Les 73 positions SVG historiques sont vérifiées séparément. Le module Three.js est importé dynamiquement. Il dépasse le seuil d’avertissement de 500 ko du compilateur avant compression. |
| Serveur | 3 scénarios Laravel, 37 assertions en base de test SQLite. Premier compte protégé par code, invitation à usage unique, accès privé, changement de mot de passe, révision obsolète, données non valides et quotas d’invitation indépendants des écritures du journal. |
| Comptes dans Chromium | Inscription et invitation réelles avec PostgreSQL, cookies personnel et partagé, reprise V3 à l’inscription, changement d’appareil, séjour hors ligne, conflit de révision, choix du serveur et suppression de l’accès local à la déconnexion. |
| Interface | Chromium et WebKit mobile. Navigation, chrono, bilans et corrections, restauration, nouveau cycle, export et archivage. Les essais horloge accélérée couvrent AMRAP, EMOM, For Time et les deux séances de mobilité. |
| Nutrition | Substitution, quantité, achats, saisie du repas, rechargement, favoris et préparation groupée. Personnalisation de sept journées et confirmation du calcul des courses sur un compte invité. |
| Anatomie | Intégrité des 32 cartes et du maillage, 360 échantillons par animation, vérification des prises, des rotations et de la continuité. [32 fiches ouvertes depuis la bibliothèque](lecteur-3d.png) avec comparaison des pixels après déplacement du curseur et rotation. Repli sans WebGL testé séparément. [Méthode](../docs/anatomie.md) |
| Accessibilité | Douze vues analysées sous Chromium avec axe-core pour WCAG 2.0 et 2.1 A/AA. Aucune violation détectée par cet outil. Le contrôle automatisé ne suffit pas à certifier l’accessibilité. |
| Sauvegarde | Restauration d’un dump de démonstration vers un projet Docker vierge. Même nombre de journaux, même somme de révisions et de longueurs, aucune ancienne session restaurée. |

Le NAS physique et un véritable iPhone restent à vérifier, notamment le certificat HTTPS, la mise en veille, le mode avion, les performances GPU et l’audio réel. Les essais ne constituent ni un audit de sécurité ni une validation clinique.

## Reproduire sur le Mac

Depuis les sources, avec Node 22 récent, PHP 8.4, Composer, SQLite pour les tests PHP, Docker Compose et OpenSSL disponibles, lancer les commandes suivantes.

```sh
npm ci
npx playwright install chromium webkit
npm test
npm run build
(cd backend && composer install && php artisan test)
sh init.sh --qa
docker compose --env-file .env.qa -p elan-qa4 up -d --wait --build
npm run test:ui
docker compose --env-file .env.qa -p elan-qa4 stop
```

Le script de test crée ou réutilise le compte propriétaire fictif et réinitialise son journal pour chaque parcours. La rotation et les animations peuvent aussi être vérifiées séparément avec les scripts de l’atlas.

## Captures

[Les 32 gestes](lecteur-3d.png) · [Rowing](row-pose.png) · [Squat thrust](step-pose.png) · [Thruster](thruster-pose.png) · [Directs](boxer-pose.png) · [Respiration](breath-pose.png) · [94 positions techniques](positions.png)

[Questionnaire](evaluation.png) · [Calendriers](calendrier.png) · [Démo](demo-accueil.png) · [Muscles](demo-anatomie.png) · [Zoom](demo-radio.png) · [Studio](demo-atlas-large.png)

[Connexion ordinateur](connexion.png) · [Connexion mobile](portail.png) · [Profil](inscription.png) · [Accueil](accueil-393.png) · [Suivi](suivi-exemple.png) · [Assiette](assiette.png) · [Semaine](semaine-repas.png) · [Atlas](anatomie.png) · [Pompe](strict-pose.png) · [Squat](air-pose.png) · [32 planches de secours](regions.png)
