# Élan · Décisions produit

## Une application, plusieurs journaux privés

Vue 3, TypeScript et Vite gardent le chrono et les gestes déjà disponibles dans la PWA. Laravel sert les comptes et la synchronisation sous la même origine. Le prochain client pourra réutiliser les règles de calcul TypeScript et le format du journal. Un client natif nécessiterait de vérifier le stockage local, l’authentification et le comportement du chrono en arrière-plan.

La fiche et l’accueil affichent directement le modèle anatomique. Le chrono anime chaque exercice individuel. Pour les enchaînements, les vignettes ouvrent chacune leur geste en 3D. Une pause rend la main aux commandes et aux vignettes. Le mode de réduction des animations affiche une pose fixe au départ. L’autonomie et la fluidité sur téléphone physique restent à mesurer.

## Un départ adapté

L’objectif, la fréquence sportive, les pompes, l’aisance à la marche et la présence d’une kettlebell orientent les séances. Le questionnaire reprend les réponses du cycle précédent. Modifier un plan déjà entamé propose un nouvel archivage explicite. Les anciennes prescriptions restent liées à leur évaluation. Les deux calendriers peuvent démarrer n’importe quel jour et durer chacun entre une et huit semaines. Les semaines sont comptées depuis le premier jour choisi.

## Un repère par semaine

Le tableau de bord se recalcule avec l’objectif actuellement choisi, y compris quand on consulte une semaine passée. Les séances et les scores saisis restent inchangés.

| Objectif | Ce que compte la jauge |
| --- | --- |
| Équilibre | Les séances de force, box et mobilité prévues, hors créneau facultatif |
| Force | Les créneaux de force ou de box prévus, hors créneau facultatif |
| Endurance | Les minutes de marche ou de vélo déclarées, avec possibilité de fractionner |
| Perte de masse grasse | Les jours comportant une marche ou du vélo, sans promesse de perte de poids |

Le créneau C reste facultatif en semaines 1 et 4, même s’il est remplacé par un cours en box. Il contribue au total de séances validées. Les minutes actives additionnent les temps saisis de séance et de sortie. Il faut éviter de déclarer deux fois le même effort.

Le repère de sorties est de deux jours si l’activité habituelle est faible, trois sinon. En endurance, on multiplie par la durée proposée dans le cycle, soit 15, 15, 20, 20, 20, 25, 25 puis 30 minutes. Ces paliers sont des choix de produit pour favoriser la régularité. Le journal ne mesure ni toute l’activité quotidienne ni son intensité. La jauge ne permet donc pas de vérifier les [recommandations de l’OMS](https://www.who.int/europe/news-room/fact-sheets/item/physical-activity). Pouvoir parler facilement sert de repère simple pour garder une sortie confortable. [CDC, test de la parole](https://www.cdc.gov/physical-activity-basics/measuring/).

## Donner un conseil exploitable

Les conseils suivent le niveau choisi, les doses de la séance et les retours du journal. L’approche privilégie la régularité et l’adaptation à chacun. [ACSM, recommandations sur le renforcement](https://acsm.org/resistance-training-guidelines-update-2026/).

- Une gêne positive ou une raideur inhabituelle notée sur la journée consultée ou les trois jours précédents déclenche un rappel prioritaire. En cas de douleur, interrompre le geste. Demander un avis médical si elle persiste. [Assurance Maladie, pratiquer en sécurité](https://www.ameli.fr/assure/sante/themes/activite-physique-sante/l-activite-physique-selon-ses-aptitudes-et-en-securite).
- Avant une séance, la fatigue signalée, un effort d’au moins 9/10 ou un ressenti de 1 à 2/5 sur la journée ou les deux jours précédents font passer la récupération en premier. Ces fenêtres de rappel sont des choix d’interface. Leur expiration ne constitue jamais une autorisation médicale de reprendre.
- Pour régler l’allure, l’accueil compare les durées du premier et du dernier tour uniquement si tous les tours sont renseignés sur un essai du même protocole, à la charge prévue de 8 kg et sans variante.
- Le suivi compare chaque record au premier résultat chiffré de même version, protocole, niveau, charge et variante. Un premier parcours terminé après un essai incomplet vaut une étape franchie. Le gain en secondes exige deux temps de fin.

Les règles sont vérifiables dans `src/coach.ts`. Exécuter `node --import tsx --test tests/coach.test.ts` pour contrôler les calculs, les priorités du conseil et les changements de protocole.
