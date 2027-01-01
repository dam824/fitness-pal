# Atelier d’illustration d’Élan

Cette première série est conservée dans les sources. Depuis la version 4.2, les fiches et le chrono utilisent le [modèle 3D](../../docs/anatomie.md) et ses rendus.

Les [25 gestes sans leur titre](../../qa/gestes-25.png) permettent de tester la reconnaissance des mouvements. La [planche détaillée](../../qa/gestes.png) reprend le même ordre de lecture, de gauche à droite puis de haut en bas. Elle montre les 73 positions légendées.

## Choix de représentation

L’athlète et ses accessoires sont dessinés en SVG. Chaque geste se lit à caméra fixe, de profil pour observer les appuis et les flexions, de face pour les transferts latéraux et les élévations. Le bleu signale la trajectoire à suivre ou, pour le hollow hold, la zone de contact lombaire. La couleur plus sombre du membre éloigné permet de suivre le changement de côté.

Les poses sont construites autour des épaules, hanches, coudes, poignets, genoux et chevilles, puis habillées de contours et d’ombres. Pour les gestes alternés, les légendes précisent le changement de côté même si la planche détaille un seul côté. La lecture en boucle fait défiler des positions clés. Les intervalles entre deux images n’ont pas été interpolés. Les images agrandissent légèrement les mains et simplifient les doigts pour les rendre lisibles sur téléphone. Les longueurs apparentes tiennent compte de la perspective. Ces repères pédagogiques n’ont pas fait l’objet d’une validation clinique.

## Sources et droits

L’illustration, ses tracés, ses accessoires et sa palette ont été créés pour Élan. Aucune photo, police incorporée, ressource 3D ou silhouette tierce n’est utilisée dans les SVG. Les sources et les planches sont fournies au propriétaire de l’application pour utilisation, adaptation et hébergement avec Élan. Aucune licence tierce supplémentaire ne s’applique aux illustrations. La V2 du projet sert de référence pour le choix des 25 mouvements, leurs noms et le comptage.

Les contrôles techniques du hollow hold et de la poussée au-dessus de la tête s’appuient aussi sur le [guide de gymnastique de CrossFit, p. 15](https://assets.crossfit.com/pdfs/seminars/SMERefs/Gymnastics/GymnasticsCourse_SeminarGuide.pdf#page=15) et la [description du thruster](https://www.crossfit.com/essentials/the-thruster). La version d’Élan utilise une kettlebell tenue à deux mains. Les illustrations ne reprennent aucune image de ces publications.

## Reproduire et vérifier

Après installation des dépendances du projet, depuis sa racine, lancer les commandes suivantes.

```sh
node art/gestes/build.mjs
node art/gestes/check.mjs
```

- `athlete.mjs` contient les tracés, la projection des segments et les accessoires.
- `pilots.mjs` définit la pompe, le rowing et le squat thrust. Les trois autres fichiers de poses regroupent les gestes de profil debout, au sol et de face.
- [Les fiches de mouvements](../../src/moves.ts) contiennent les consignes, les légendes et l’image choisie pour chaque vignette. `library.mjs` relie ces données aux dessins.
- `build.mjs` écrit les SVG dans `public/moves` et les deux planches PNG dans `qa`. Seuls les SVG sont servis par l’application.
- `check.mjs` vérifie la correspondance des sources et des fichiers livrés, le cadrage constant, les limites de l’image, la présence de matière dessinée, la position du point le plus bas et la cohérence des champs. Ces contrôles ne détectent pas toutes les erreurs de posture.

Après toute modification, examiner la planche détaillée. Vérifier en particulier l’aplomb coude-poignet en bas de la pompe, la main en appui et la charge du rowing, les pas successifs du squat thrust, l’espace sous les genoux des bear taps, l’appui lombaire du hollow hold et la garde au-dessus de la tête du thruster. Les six captures `qa/pilote-*` permettent de juger les trois premiers mouvements en contexte.
