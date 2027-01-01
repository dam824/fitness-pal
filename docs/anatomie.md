# Atlas musculaire d’Élan

Les 32 fiches s’ouvrent sur **Muscles 3D**. Le bouton **Cibles** affiche ou masque la coloration. La loupe rapproche la caméra de la région choisie. La légende distingue les zones principales en rouge et les régions complémentaires en corail. Le nom de chaque groupe permet de l’isoler. Un second appui rétablit la carte complète. Les flèches font tourner la silhouette de 45°. La rotation libre suit le glissement horizontal tandis que le défilement vertical reste disponible.

Chaque ligne de la bibliothèque ouvre le geste animé. La rotation, le ralenti, la pause, le curseur et la sélection musculaire restent utilisables ensemble. Si la réduction des animations est active, la lecture est en pause au départ. La flèche circulaire rétablit la carte debout. **Voir le geste** relance la démonstration. Les 94 positions de **Technique** sont des rendus du même modèle articulé.

Les fentes, directs, marches et transferts d’appui alternent les côtés. Le rowing et le soulevé de terre décalé illustrent un côté à la fois. Les mains suivent la poignée de la kettlebell. Le banc et le mur rendent les appuis visibles. La respiration montre une légère expansion thoracique et une indication du souffle. Pour le dos rond, deux segments du tronc représentent la flexion de façon simplifiée.

Les régions de surface sont schématiques. Un groupe peut être mis en tension lors d’un étirement ou contribuer à stabiliser un appui. Les couleurs servent à repérer les zones de travail. Elles ne quantifient ni l’intensité ni l’activation musculaire individuelle. Les groupes profonds sont projetés sur la surface. Les cartes des exercices unilatéraux indiquent les deux côtés à entraîner successivement. Aucune capture de mouvement ni validation clinique n’a été réalisée.

Les indications reprennent les fiches locales de `src/moves.ts`. Pour vérifier l’alignement tête-bassin, la position des mains et le mouvement de hanche, voir les fiches de l’American Council on Exercise sur [les pompes](https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/) et [la charnière de hanches](https://www.acefitness.org/resources/everyone/exercise-library/33/hip-hinge/).

## Fonctionnement sur le NAS et le téléphone

Le NAS sert les fichiers précompilés. Il n’exécute aucun calcul 3D et n’a besoin ni de Blender ni d’un GPU. Toute l’interaction s’effectue sur l’appareil, sans requête vers un service externe.

- `src/anatomy.ts` associe 16 régions aux 32 gestes. L’ordre des noms correspond aux masques de surface dans `src/anatomyShade.ts`.
- `src/Anatomy.vue` charge le module Three.js au premier aperçu si WebGL 2 est disponible. La PWA peut mettre les ressources en cache dès l’installation. Le rendu statique se met à jour sur interaction ou redimensionnement. La lecture limite les poses à 30 par seconde et passe en pause quand la page est masquée.
- `src/motion.ts` regroupe les cycles à plusieurs phases et les cadrages. `src/motionLoaded.ts`, `src/motionFloor.ts` et `src/motionMobility.ts` pilotent les chaînes gauche et droite. `src/equipment.ts` place les accessoires.
- `src/skeleton.ts` dessine une ossature schématique avec des arcs et des sections variables, dans le repère du corps. Le processeur graphique applique aux os les transformations des segments. Le rendu bleu translucide est une illustration pédagogique et ne provient d’aucune imagerie médicale.
- `src/anatomyRenderer.ts` déforme les 13 380 sommets de `public/anatomy/atlas.bin` avec dix groupes de pondération. La rotation des pieds est calculée autour de l’avant-pied pour les élévations des talons. Pour les pompes, les poignets sont fixes et les coudes suivent une chaîne articulée à deux segments. La descente dure trois secondes avec une seconde de maintien.
- Sans WebGL 2 ou si le contexte est perdu, deux vues locales de face et de dos remplacent la rotation libre. Les légendes et l’onglet **Technique** restent accessibles. La rotation interactive et la lecture 3D nécessitent WebGL 2.

## Origine et reproduction des ressources

La base humaine, les deux morphologies combinées et les poids d’articulation proviennent des données libres de [MPFB](https://github.com/makehumancommunity/mpfb2/tree/113dd36d0fc07068651ce4a9b12e9afd437e0f8e/src/mpfb/data), sous CC0 selon la [section C de la licence](https://github.com/makehumancommunity/mpfb2/blob/113dd36d0fc07068651ce4a9b12e9afd437e0f8e/LICENSE.md#c-the-license-for-the-bundled-assets). Une copie se trouve dans `art/anatomy/MPFB-LICENSE.md`. L’exporteur d’Élan utilise uniquement ces données. Il repositionne les bras, adoucit le relief, calcule l’occlusion ambiante par projection de rayons et compacte les sommets, poids et triangles. Les couleurs, le vêtement et les masques sont générés par les shaders d’Élan.

Cette procédure facultative sert à modifier le modèle. Les fichiers de production sont déjà inclus. Depuis la racine du projet, en environnement de développement avec Blender et les dépendances npm du projet, placer à plat dans `/tmp/elan-muscles` ou le dossier indiqué par `ELAN_MH` les cinq fichiers suivants de la révision MPFB liée ci-dessus.

```text
3dobjs/base.obj
rigs/standard/rig.game_engine.json
rigs/standard/weights.game_engine.json
targets/macrodetails/caucasian-male-young.target.gz
targets/macrodetails/universal-male-young-maxmuscle-averageweight.target.gz
```

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python art/anatomy/export.py
npm run dev -- --host 127.0.0.1 --port 5187 --strictPort
```

Une fois le serveur Vite lancé, les commandes suivantes s’exécutent dans un autre terminal. Les scripts de rendu génèrent 32 diptyques, 94 positions techniques et 64 vignettes. Les planches de contrôle se trouvent dans `/tmp/elan-muscles` et `art/anatomy`. Les autres contrôlent les fichiers, les vues mobiles dans Chromium et WebKit, le repli sans WebGL et les appuis à différentes étapes de la pompe. Les tests de navigateur utilisent le mode silencieux de l’application et déposent leurs captures dans `/tmp/elan-muscles`.

```sh
export ELAN_PREVIEW=http://127.0.0.1:5187
node art/anatomy/posters.mjs
node art/anatomy/portraits.mjs
node art/anatomy/portraits-floortest.mjs
node --import tsx --test art/anatomy/assets.test.ts
node art/anatomy/test.mjs strict air hinge reach bridge hollow pike frontRaise calfRaise curl wallPush overhead crunch halfSquat row goblet hinge1 thruster split march step climber tap beast cat lizard boxer shift wall rotate side breath
WK=1 node art/anatomy/test.mjs
STATIC=1 node art/anatomy/test.mjs
node art/anatomy/review.mjs
```

La page de contrôle locale [Pompes tempo](http://127.0.0.1:5187/art/anatomy/check.html?strict) accepte un identifiant de mouvement après le point d’interrogation. Elle reste hors du paquet public.
