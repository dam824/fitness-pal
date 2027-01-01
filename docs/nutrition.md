# Nutrition

## À l’usage

- Le calendrier a une date de départ libre et une durée de 1 à 8 semaines. Dans **Nutrition**, touche la date pour modifier la période ou aller à un jour précis. Dès qu’un repas est enregistré, Élan préserve la date de départ et interdit de raccourcir la période au-delà de cette saisie.
- Lorsque les calendriers diffèrent, le menu s’ouvre sur le jour réel, ramené à la période des menus. Le dîner de l’accueil ouvre directement la date correspondante. Les pesées sont associées par date civile. Le bilan ne calcule la moyenne du journal que sur les journées entièrement renseignées.

- Dans le profil, renseigne l’âge, la taille, le poids de départ, l’objectif sportif et l’activité habituelle. Le choix de la formule féminine ou masculine reste facultatif. Sans ce choix, l’écran affiche les deux estimations d’énergie sous forme de plage et n’applique aucun ajustement automatique.
- Dans **Mon assiette**, compare le menu prévu et la proposition par personne. **Ajuster le menu et les courses** modifie uniquement le jour affiché. **Ajuster plusieurs jours** te laisse choisir les dates de la semaine puis ouvre les courses. Si une journée ne permet pas de proposition, essaie de changer un plat. Les jours avec un repas déjà enregistré sont protégés. Tu peux rétablir les quantités de base depuis la fiche de la journée avant de commencer son journal.
- L’ajustement change le poids et le volume des ingrédients d’une assiette. Les œufs et les fruits vendus à la pièce restent entiers. Une portion de plus multiplie les achats et la quantité à préparer. Les besoins par personne restent les mêmes. Les favoris et les recettes ne changent pas. Après un remplacement de plat, la taille de l’assiette est conservée. Rouvre **Mon assiette** pour vérifier la nouvelle proposition.
- Sur le menu, touche la photo du dîner pour lire la recette. Le bouton **Remplacer** propose uniquement les plats adaptés au repas. La recherche porte aussi sur les ingrédients, avec ou sans accents.
- Les portions d’une fiche ouverte depuis le menu modifient immédiatement les achats. Dans **Recettes**, elles restent une simulation tant que tu ne choisis pas de créneau. Tu peux préparer jusqu’à douze portions. Les temps de préparation sont indicatifs pour une portion. Ajuste la taille du récipient et vérifie la cuisson à cœur.
- **Préparer aussi le déjeuner de demain** regroupe les quantités du soir et du lendemain. Vérifie le plat remplacé, puis confirme. Le dîner et le déjeuner restent chacun comptés à leur date, y compris si le lendemain ouvre une nouvelle semaine. Le dernier jour du cycle ne propose pas cette option.
- Dans **Courses**, les quantités sont cumulées sur les sept jours, collations prévues incluses. Une coche concerne une semaine, un ingrédient et une quantité. Modifier un repas laisse les autres achats intacts. Le filtre permet de masquer les achats effectués. Les poids indiqués sont ceux de la partie utilisée. Vérifie notamment le poids égoutté et le poids net des conserves.
- **J’ai mangé** ouvre le journal du repas. Une portion consommée est proposée même si plusieurs étaient prévues. Choisis au besoin une autre recette, le nombre de portions et la taille de l’assiette. Le journal reste distinct des futures modifications du menu. Une entrée peut être modifiée ou supprimée. Le tiret indique qu’aucune consommation n’a été renseignée.
- Les menus initiaux comprennent 11 plats principaux sans viande ni poisson, 2 poissons et 1 volaille par semaine. Les permutations varient sur huit semaines. Le filtre « Végé » inclut les œufs et les laitages. Vérifie la présure des fromages, les allergènes et les étiquettes selon tes besoins. Le filtre « À emporter » signale des recettes faciles à transporter en boîte, avec maintien au froid si nécessaire.
- La migration reprend les choix de repas V2. Dans les semaines comportant des courses cochées, elle conserve le menu de cette version pour faire correspondre les anciens indices alphabétiques aux bons ingrédients. Les autres semaines suivent la rotation V3 en conservant les remplacements.

## Personnalisation des menus

Les [calculs de personnalisation](../src/foodPersonal.ts) utilisent la dernière pesée disponible à la date du menu, y compris dans un cycle précédent. À défaut, Élan retient le poids de départ. Le poids souhaité ne sert jamais de poids actuel. La modification du profil ne réécrit ni le journal ni les tailles d’assiette précédemment validées.

L’énergie quotidienne de maintien est une estimation à partir de l’âge en années, de la taille en centimètres, du poids en kilogrammes et de l’activité habituelle, sport inclus. Les trois niveaux d’Élan reprennent les équations adultes « inactif », « peu actif » et « actif » de [Santé Canada, 19 novembre 2025](https://www.canada.ca/fr/sante-canada/services/aliments-nutrition/saine-alimentation/apports-nutritionnels-reference/tableaux/equations-servant-estimer-besoin-energetique.html). Il n’y a pas de majoration séparée pour les séances. Les chiffres sont arrondis aux 50 kcal les plus proches.

Pour les protéines, Élan choisit les sous-plages ci-dessous dans le repère sportif de 1,2 à 2 g/kg/j présenté par le [NIH, Office of Dietary Supplements](https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/). Ces sous-plages sont des hypothèses de conception pour des adultes actifs en bonne santé. Elles ne constituent pas une prescription.

| Objectif | Protéines en g/kg/j | Énergie |
|---|---:|---|
| Équilibre | 1,2 à 1,6 | Maintien |
| Endurance | 1,2 à 1,7 | Maintien |
| Force | 1,5 à 1,9 | Maintien |
| Perte de masse grasse | 1,4 à 1,8 | Maintien ou réduction modérée |

Le périmètre retenu va de 19 à 64 ans, avec une taille entre 135 et 220 cm et un IMC de 18,5 inclus à 35 exclu. Élan n’envisage une réduction que pour l’objectif de perte, un IMC actuel d’au moins 25 et un poids souhaité inférieur au poids actuel qui ne conduirait pas à un IMC sous 18,5. Elle est plafonnée au plus petit de 150 kcal ou 5 % du maintien avant arrondi, sans échéance. Ces limites sont des choix de prudence d’Élan. L’[Assurance Maladie](https://www.ameli.fr/assure/sante/themes/surpoids-obesite-adulte/modifier-quotidien) recommande des changements progressifs. L’IMC seul ne rend pas compte de la composition corporelle. L’app ne détecte pas les contre-indications. En cas de grossesse, d’allaitement, de maladie ou de troubles alimentaires, demande un avis professionnel avant d’envisager un ajustement.

Pour chaque journée, Élan compare les combinaisons de tailles d’assiette de 75 à 150 % par pas de cinq points. Les quantités en g et ml sont arrondies à l’unité par assiette avant multiplication par le nombre de convives. Les repas absents le restent. Pour retenir une proposition, Élan vérifie simultanément trois conditions.

- L’énergie reste à moins de 5 % du repère arrondi, avec un écart maximal de 150 kcal.
- La proposition n’est jamais inférieure de plus de 150 kcal au maintien estimé arrondi.
- Les protéines demeurent dans la plage sportive générale, avec arrondi du seuil bas au gramme et du seuil haut au gramme inférieur.

Le classement met en balance l’écart d’énergie, la distance à la sous-plage de protéines et les déviations par rapport aux quantités initiales. Une proposition peut sortir de la sous-plage privilégiée pour l’objectif. Le détail de la journée le précise. Le calcul ne vérifie pas les micronutriments, les allergies ou la couverture des besoins d’un entraînement très intensif.

## Calcul des recettes

Les [25 recettes et 53 références d’ingrédients](../src/foodRecipes.ts) reprennent les quantités de base de la V2. Élan estime les protéines et l’énergie des ingrédients. Les alternatives proposées dans les fiches ne changent ni les calculs ni les courses.

La référence est la [table Anses-Ciqual 2020](https://www.data.gouv.fr/fr/datasets/table-de-composition-nutritionnelle-des-aliments-ciqual/) sous [Licence Ouverte](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Cette édition est antérieure à la [mise à jour de 2025](https://doi.org/10.57745/RDMHWY), dont le dépôt était en maintenance lors de l’extraction. Le classeur de 2020 provient d’une [copie d’archive](https://github.com/OlivierFitter/ciqual_2025_complete/blob/main/Table%20Ciqual%202020_xls.xls). Seuls les codes alimentaires et les valeurs nécessaires sont intégrés. Le skyr est renseigné séparément d’après [l’étiquette du skyr nature Yoplait](https://yoplait.fr/nos-marques/skyr/yoplait-skyr-100gx4/) à 9,3 g de protéines pour 100 g.

Pour chaque ingrédient, le champ `code` est l’identifiant Ciqual et `per100` la colonne protéines N × 6,25 en grammes pour 100 g. Le champ `grams` convertit une unité en poids comestible approximatif. Hypothèses domestiques pour une pièce, en grammes nets, sans peau non comestible, trognon ni coquille.

| Œuf | Banane | Orange | Pomme | Poire |
|---:|---:|---:|---:|---:|
| 50 | 120 | 130 | 150 | 150 |

Le champ `kcal` donne l’énergie pour 100 g. Pour 38 références, la valeur provient de la colonne Ciqual calculée selon le règlement UE 1169/2011. Le skyr apporte 56 kcal d’après son étiquette. L’huile d’olive compte pour 0,91 g par ml d’après une [étiquette indiquant 91 g de lipides pour 100 ml](https://www.carrefour.fr/p/huile-d-olive-vierge-extra-carrefour-extra-3270190008262).

Lorsque cette colonne d’énergie manque, l’estimation reprend les coefficients de l’[annexe XIV du règlement 1169/2011](https://eur-lex.europa.eu/eli/reg/2011/1169/oj/fra/pdf#page=45). Pour 100 g, elle additionne 4 × (protéines + glucides − polyols), 9 × lipides, 2 × fibres, 2,4 × polyols et 3 × acides organiques. Les valeurs sont arrondies au dixième. Les traces et valeurs manquantes ne sont pas incluses, ce qui peut sous-estimer l’énergie. Les codes concernés sont 13037, 15005, 15202, 20059, 13039, 15000, 2007, 20057, 20532, 20535, 23801, 20524, 20084 et 20515.

Un millilitre de lait, de lait de coco ou de jus de citron est assimilé à un gramme. L’huile d’olive est sous le seuil de quantification indiqué par la table (< 0,5 g pour 100 g). Elle est exclue de la somme des protéines et reste comptée dans les courses. Pour les produits variables, on utilise des références proches, notamment le lieu noir cru pour le colin, le riz blanc pour le riz à risotto, les nouilles blé-œuf, les tortillas de blé, la semoule de blé dur, le fromage blanc à 3 %, le cumin en graines et le chocolat noir à 70 % minimum.

Le [calcul](../src/food.ts) additionne quantité × poids unitaire × teneur pour 100 g ÷ 100. Il arrondit une seule fois au gramme par portion. Le total est la somme des protéines par portion multipliées par les portions choisies. Par exemple, le bol de skyr, poire et noix fournit environ 31 g, soit 200 × 9,3 / 100 + 60 × 14,2 / 100 + 150 × 0,49 / 100 + 20 × 15,7 / 100. Deux bols affichent environ 62 g. Les marques, les pertes de préparation et le poids réel des fruits font varier ces résultats.

## Repères et sécurité

Le texte sur l’hydratation, la collation en cas de faim et l’association de glucides et de protéines après l’effort suit les [repères de Mayo Clinic du 21 décembre 2023](https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/exercise/art-20045506). La whey et la créatine restent facultatives, sans prescription individuelle. Les effets et limites de la créatine et la nature de la whey sont décrits dans la [fiche NIH du 22 mars 2021](https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-Consumer/). Les précautions sur les prises simultanées et l’avis d’un professionnel suivent l’[alerte de l’Anses du 17 juillet 2024](https://www.anses.fr/fr/actualite/complements-alimentaires-aliments-enrichis-sportifs-consommations-risque).

Pour la préparation groupée, fractionne rapidement les grandes quantités et réfrigère sans attendre. Respecte les consignes de conservation de chaque produit. [Anses, hygiène domestique, 2017](https://www.anses.fr/system/files/ANSES-Ft-HygieneDomestique.pdf).

## Illustrations et contrôles

Les [25 images culinaires](../qa/food.jpg) ont été générées pour Élan par ImageGen intégré. Les [instructions de génération](food-prompts.md) et les WebP locaux dans `public/food/` accompagnent le projet. Les photos illustrent le dressage, les quantités de référence figurent dans les fiches. Aucun service d’images ni calcul distant n’est nécessaire.

Les tests unitaires des [menus](../tests/food.test.ts) et de la [personnalisation](../tests/food-personal.test.ts) se lancent avec `node --import tsx --test tests/food*.test.ts`. Ils couvrent notamment les profils, les pesées, les huit semaines, les limites de calcul, les journées protégées et les courses. Le [parcours Playwright](../tests/food-ui.js) vérifie la substitution, les portions, les coches, l’enregistrement d’un repas, le rechargement, les favoris et la préparation groupée sur Chromium et WebKit.
