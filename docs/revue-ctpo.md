# Élan · Revue de l’expérience

## Ce qui guide le parcours

La première action doit rester évidente même avec une seule main libre. L’accueil privilégie le départ de la séance et permet de répéter un geste avant le chrono. Le suivi présente d’abord le travail accompli et la prochaine action utile. La couleur signale une décision ou une donnée. Le rouge identifie les muscles sollicités.

## Décisions visuelles

- **Identité.** Le mot-symbole incliné garde son accent bleu glacier. Sur la connexion, la marque quitte les visages pour entrer dans la zone sombre du portrait. Inter Tight, chargée localement, sert les titres et la lecture. Les petits repères de temps et de calendrier utilisent une police à chasse fixe du système. Les icônes de navigation gardent leur libellé et aucun emoji ne sert de commande.
- **Navigation.** Le verre dépoli est limité aux commandes de navigation et de filtrage. Les cibles sont élargies et le focus reste visible sur les deux fonds. La barre mobile réserve plus de place à « Mouvements ». Un fond opaque prend le relais quand la transparence est réduite.
- **Mouvements.** Les captures initiales sur petit écran coupaient la recherche et les dernières catégories. Un sélecteur natif permet désormais de croiser une catégorie avec « Mon programme ». Les 32 gestes ont leur propre vignette. Le filtre « Animés » devenait redondant. Le premier toucher sur une ligne lance le geste, sauf en mode de mouvement réduit ou sans WebGL. Les dix exercices au sol utilisent la largeur de la scène. À 393 px de large, la silhouette de la pompe passe de 128 à environ 285 px sans augmenter la hauteur de la scène.
- **Programme et suivi.** La couleur du graphique sur le papier passe du cyan au bleu pétrole. Son contraste passe de 1,34 à 4,27 pour 1. Les quantités et les dates restent lisibles indépendamment des couleurs. Les photographies monochromes du programme distinguent les jours des étapes techniques.
- **Nutrition et personnalisation.** Les photos couleur distinguent les repas des séances. Les dates de fin et l’aperçu du premier entraînement donnent un résultat concret dès le questionnaire. La saisie des dates dépend de la langue du système. Conserver des dates écrites en français à proximité des champs facilite la vérification.

## Vérification et limites

Relecture du code et des captures `qa/demo-*`. Inspections complémentaires sur une copie locale avec journal fictif, horloge fixe et sortie sonore neutralisée. Chromium et WebKit ont parcouru l’accueil, les filtres croisés, l’ouverture du geste et la connexion à 320, 393 et 1 280 px. Chromium a aussi parcouru les 32 aperçus et le repli sans WebGL. Le repli garde la fiche et les vues de face et de dos. Les contrôles automatisés axe à 393 px n’ont relevé aucune violation WCAG A ou AA sur les écrans testés de connexion, accueil, programme, mouvements et suivi.

À 320 px, les huit semaines du programme ont chacune 38 px de largeur et les sept colonnes du suivi 43 px. Leurs hauteurs sont respectivement de 72 et 99 px. Le confort de ces deux sélections, l’usage avec VoiceOver et la fluidité de la 3D pendant une séance complète restent à évaluer sur téléphone physique. Nutrition et calendrier ont fait l’objet d’une revue visuelle au cours de ce passage.
