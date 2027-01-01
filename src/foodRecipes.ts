// Recettes Élan V2. Sources et hypothèses détaillées dans docs/nutrition.md.
export const aisles = [
  'Fruits et légumes',
  'Crèmerie et frais',
  'Poisson et volaille',
  'Surgelés',
  'Pain, pâtes et riz',
  'Légumes secs et conserves',
  'Épicerie sucrée et vrac',
  'Huiles et condiments',
]
export const ingredients: Record<
  string,
  { code: number | null; per100: number | null; kcal: number; aisle: number; grams: number }
> = {
  'Skyr nature': { code: null, kcal: 56, per100: 9.3, aisle: 1, grams: 1 },
  'Flocons d’avoine': { code: 9311, kcal: 367, per100: 14.2, aisle: 6, grams: 1 },
  Poire: { code: 13037, kcal: 50.8, per100: 0.49, aisle: 0, grams: 150 },
  'Cerneaux de noix non salés': { code: 15005, kcal: 709.4, per100: 15.7, aisle: 6, grams: 1 },
  Œuf: { code: 22000, kcal: 140, per100: 12.7, aisle: 1, grams: 50 },
  'Champignons de Paris frais': { code: 20056, kcal: 28, per100: 2.62, aisle: 0, grams: 1 },
  'Pain complet': { code: 7110, kcal: 244, per100: 9.19, aisle: 4, grams: 1 },
  'Huile d’olive': { code: 17270, kcal: 900, per100: null, aisle: 7, grams: 0.91 },
  Orange: { code: 13034, kcal: 45.5, per100: 0.75, aisle: 0, grams: 130 },
  Banane: { code: 13005, kcal: 90.5, per100: 1.06, aisle: 0, grams: 120 },
  'Fromage blanc nature': { code: 19646, kcal: 76.9, per100: 7.86, aisle: 1, grams: 1 },
  'Lait demi-écrémé': { code: 19041, kcal: 47, per100: 3.31, aisle: 1, grams: 1 },
  'Cacao non sucré': { code: 18100, kcal: 387, per100: 22.4, aisle: 6, grams: 1 },
  'Purée de cacahuète': { code: 15202, kcal: 648.5, per100: 25.4, aisle: 6, grams: 1 },
  'Farine de pois chiches': { code: 9580, kcal: 359, per100: 22.4, aisle: 6, grams: 1 },
  'Épinards frais': { code: 20059, kcal: 28.7, per100: 2.62, aisle: 0, grams: 1 },
  Pomme: { code: 13039, kcal: 53.8, per100: 0.25, aisle: 0, grams: 150 },
  'Amandes non salées': { code: 15000, kcal: 615.1, per100: 22.6, aisle: 6, grams: 1 },
  'Lentilles vertes cuites égouttées': { code: 20587, kcal: 127, per100: 10.1, aisle: 5, grams: 1 },
  'Quinoa cru': { code: 9340, kcal: 358, per100: 14.1, aisle: 5, grams: 1 },
  'Carottes crues': { code: 20009, kcal: 40.2, per100: 0.63, aisle: 0, grams: 1 },
  Mâche: { code: 20099, kcal: 16.8, per100: 2, aisle: 0, grams: 1 },
  Feta: { code: 12066, kcal: 285, per100: 14.8, aisle: 1, grams: 1 },
  Moutarde: { code: 11013, kcal: 152, per100: 6.92, aisle: 7, grams: 1 },
  'Jus de citron': { code: 2007, kcal: 28.8, per100: 0.49, aisle: 0, grams: 1 },
  'Tofu ferme nature égoutté': { code: 20904, kcal: 148, per100: 14.7, aisle: 1, grams: 1 },
  'Nouilles de blé sèches': { code: 9863, kcal: 371, per100: 13, aisle: 4, grams: 1 },
  'Brocoli cru': { code: 20057, kcal: 36, per100: 3.95, aisle: 0, grams: 1 },
  'Tortillas de blé complet': { code: 7815, kcal: 327, per100: 9.15, aisle: 4, grams: 1 },
  'Pois chiches cuits égouttés': { code: 20532, kcal: 122, per100: 6.74, aisle: 5, grams: 1 },
  'Cumin moulu': { code: 11042, kcal: 427, per100: 17.8, aisle: 7, grams: 1 },
  'Lentilles corail sèches': { code: 20535, kcal: 328.4, per100: 27.7, aisle: 5, grams: 1 },
  'Riz basmati cru': { code: 9119, kcal: 353, per100: 8.06, aisle: 4, grams: 1 },
  'Lait de coco': { code: 18041, kcal: 188, per100: 1.77, aisle: 5, grams: 1 },
  'Curry en poudre': { code: 11005, kcal: 301, per100: 14.5, aisle: 7, grams: 1 },
  'Filet de colin cru': { code: 26134, kcal: 82.5, per100: 18.8, aisle: 2, grams: 1 },
  'Semoule complète sèche': { code: 9610, kcal: 352, per100: 12, aisle: 4, grams: 1 },
  'Poireaux crus': { code: 20039, kcal: 32.3, per100: 1.49, aisle: 0, grams: 1 },
  'Galettes de sarrasin cuites': { code: 23801, kcal: 164, per100: 5.95, aisle: 1, grams: 1 },
  'Emmental râpé': { code: 12118, kcal: 367, per100: 27.5, aisle: 1, grams: 1 },
  'Filet de saumon cru': { code: 26036, kcal: 194, per100: 20.5, aisle: 2, grams: 1 },
  'Pommes de terre crues': { code: 4008, kcal: 80.5, per100: 2.16, aisle: 0, grams: 1 },
  'Haricots rouges cuits égouttés': { code: 20524, kcal: 108, per100: 8.31, aisle: 5, grams: 1 },
  'Maïs cuit égoutté': { code: 20066, kcal: 106, per100: 2.82, aisle: 5, grams: 1 },
  'Tomates concassées en boîte': { code: 20169, kcal: 26.1, per100: 1.2, aisle: 5, grams: 1 },
  'Chair d’avocat': { code: 13004, kcal: 205, per100: 1.56, aisle: 0, grams: 1 },
  'Blanc de poulet cru': { code: 36017, kcal: 110, per100: 23.4, aisle: 2, grams: 1 },
  'Haricots verts surgelés': { code: 20070, kcal: 34, per100: 1.97, aisle: 3, grams: 1 },
  'Spaghettis complets secs': { code: 9870, kcal: 353, per100: 12.6, aisle: 4, grams: 1 },
  'Riz à risotto cru': { code: 9100, kcal: 352, per100: 7.4, aisle: 4, grams: 1 },
  'Petits pois surgelés': { code: 20084, kcal: 75.4, per100: 5.86, aisle: 3, grams: 1 },
  'Pois cassés secs': { code: 20515, kcal: 343.8, per100: 22.8, aisle: 5, grams: 1 },
  'Chocolat noir': { code: 31074, kcal: 591, per100: 10.4, aisle: 6, grams: 1 },
}

export type Ingredient = [string, number, string]
export const recipes: { name: string; time: number; items: Ingredient[]; steps: string }[] = [
  {
    name: 'Skyr, poire et noix grillées',
    time: 5,
    items: [
      ['Skyr nature', 200, 'g'],
      ['Flocons d’avoine', 60, 'g'],
      ['Poire', 1, 'pièce'],
      ['Cerneaux de noix non salés', 20, 'g'],
    ],
    steps:
      'Fais dorer les noix et les flocons 2 min à sec dans une poêle en remuant. Coupe la poire en dés. Sers le tout sur le skyr, avec un peu d’eau si tu préfères une texture plus souple.',
  },
  {
    name: 'Œufs brouillés aux champignons',
    time: 12,
    items: [
      ['Œuf', 2, 'pièce'],
      ['Champignons de Paris frais', 120, 'g'],
      ['Pain complet', 110, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Orange', 1, 'pièce'],
    ],
    steps:
      'Émince les champignons et fais-les dorer dans l’huile. Baisse le feu, ajoute les œufs battus et remue jusqu’à ce qu’ils soient cuits. Dépose-les sur le pain grillé. Termine par l’orange entière ou en quartiers.',
  },
  {
    name: 'Pancakes banane et avoine',
    time: 15,
    items: [
      ['Banane', 1, 'pièce'],
      ['Œuf', 1, 'pièce'],
      ['Flocons d’avoine', 60, 'g'],
      ['Skyr nature', 150, 'g'],
      ['Huile d’olive', 5, 'ml'],
    ],
    steps:
      'Écrase la banane. Mixe avec l’œuf, les flocons et une cuillère de skyr. Dans une poêle légèrement huilée, cuis de petits pancakes à feu moyen environ 2 min par face, jusqu’à cuisson à cœur. Ajoute le reste de skyr à table.',
  },
  {
    name: 'Tartines de poire aux noix',
    time: 6,
    items: [
      ['Pain complet', 100, 'g'],
      ['Fromage blanc nature', 200, 'g'],
      ['Poire', 1, 'pièce'],
      ['Cerneaux de noix non salés', 20, 'g'],
    ],
    steps:
      'Fais griller le pain. Étale un peu de fromage blanc sur chaque tranche. Ajoute la poire en lamelles et les noix concassées. Sers le reste du fromage blanc à côté.',
  },
  {
    name: 'Porridge cacao et cacahuète',
    time: 8,
    items: [
      ['Flocons d’avoine', 60, 'g'],
      ['Lait demi-écrémé', 250, 'ml'],
      ['Cacao non sucré', 5, 'g'],
      ['Purée de cacahuète', 20, 'g'],
      ['Banane', 1, 'pièce'],
      ['Skyr nature', 80, 'g'],
    ],
    steps:
      'Fais épaissir l’avoine dans le lait 4 à 5 min à feu doux en remuant. Hors du feu, incorpore le cacao et le skyr. Ajoute la banane en rondelles et la purée de cacahuète.',
  },
  {
    name: 'Crêpe de pois chiches aux épinards',
    time: 15,
    items: [
      ['Farine de pois chiches', 60, 'g'],
      ['Champignons de Paris frais', 150, 'g'],
      ['Épinards frais', 70, 'g'],
      ['Skyr nature', 100, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Orange', 1, 'pièce'],
    ],
    steps:
      'Fouette la farine avec 120 ml d’eau. Fais revenir les champignons émincés et les épinards dans la moitié de l’huile puis réserve. Huile à nouveau la poêle et cuis deux petites crêpes fines sur les deux faces jusqu’à cuisson complète. Garnis de légumes et de skyr. Mange l’orange à côté.',
  },
  {
    name: 'Muesli pomme et amandes',
    time: 5,
    items: [
      ['Fromage blanc nature', 200, 'g'],
      ['Flocons d’avoine', 60, 'g'],
      ['Pomme', 1, 'pièce'],
      ['Amandes non salées', 20, 'g'],
    ],
    steps:
      'Râpe la moitié de la pomme dans le fromage blanc. Mélange avec l’avoine. Coupe le reste en fines lamelles et ajoute les amandes concassées au dernier moment.',
  },
  {
    name: 'Lentilles tièdes, carottes et feta',
    time: 22,
    items: [
      ['Lentilles vertes cuites égouttées', 160, 'g'],
      ['Quinoa cru', 50, 'g'],
      ['Carottes crues', 150, 'g'],
      ['Mâche', 50, 'g'],
      ['Feta', 40, 'g'],
      ['Huile d’olive', 15, 'ml'],
      ['Moutarde', 5, 'g'],
      ['Jus de citron', 15, 'ml'],
    ],
    steps:
      'Rince le quinoa et cuis-le selon le paquet. Pendant ce temps, coupe les carottes en rondelles fines, fais-les dorer dans la moitié de l’huile puis couvre 8 min avec un fond d’eau. Réchauffe les lentilles avec les carottes. Mélange avec le quinoa, la mâche et la feta. Assaisonne avec la moutarde, le citron et le reste d’huile.',
  },
  {
    name: 'Nouilles au tofu et sauce cacahuète',
    time: 20,
    items: [
      ['Tofu ferme nature égoutté', 120, 'g'],
      ['Nouilles de blé sèches', 80, 'g'],
      ['Brocoli cru', 150, 'g'],
      ['Carottes crues', 100, 'g'],
      ['Purée de cacahuète', 20, 'g'],
      ['Jus de citron', 15, 'ml'],
      ['Huile d’olive', 10, 'ml'],
    ],
    steps:
      'Coupe le tofu en dés et fais-le dorer dans l’huile. Ajoute le brocoli en petits bouquets, la carotte en rubans et un fond d’eau. Couvre 6 à 8 min. Cuis les nouilles selon le paquet. Délaye la purée de cacahuète avec le citron et un peu d’eau chaude. Mélange le tout dans la poêle.',
  },
  {
    name: 'Wraps de pois chiches au citron',
    time: 12,
    items: [
      ['Tortillas de blé complet', 120, 'g'],
      ['Pois chiches cuits égouttés', 150, 'g'],
      ['Carottes crues', 100, 'g'],
      ['Épinards frais', 50, 'g'],
      ['Skyr nature', 70, 'g'],
      ['Jus de citron', 15, 'ml'],
      ['Huile d’olive', 10, 'ml'],
      ['Cumin moulu', 1, 'g'],
    ],
    steps:
      'Rince les pois chiches. Écrase-les avec le skyr, le jus de citron, l’huile et le cumin. Réchauffe les tortillas selon le paquet. Garnis de crème de pois chiches, de carotte râpée et d’épinards. Rabats les bords puis roule bien serré.',
  },
  {
    name: 'Dahl de lentilles corail au lait de coco',
    time: 25,
    items: [
      ['Lentilles corail sèches', 80, 'g'],
      ['Riz basmati cru', 65, 'g'],
      ['Épinards frais', 120, 'g'],
      ['Carottes crues', 100, 'g'],
      ['Lait de coco', 80, 'ml'],
      ['Curry en poudre', 3, 'g'],
      ['Huile d’olive', 5, 'ml'],
    ],
    steps:
      'Lance la cuisson du riz selon le paquet. Fais revenir la carotte râpée et le curry dans l’huile. Ajoute les lentilles rincées, 250 ml d’eau et le lait de coco. Laisse frémir 15 à 20 min en remuant. Ajoute de l’eau si besoin, puis les épinards pour les 3 dernières minutes. Sers sur le riz.',
  },
  {
    name: 'Colin citronné, quinoa et brocoli',
    time: 25,
    items: [
      ['Filet de colin cru', 140, 'g'],
      ['Quinoa cru', 80, 'g'],
      ['Brocoli cru', 200, 'g'],
      ['Huile d’olive', 20, 'ml'],
      ['Jus de citron', 20, 'ml'],
      ['Moutarde', 5, 'g'],
    ],
    steps:
      'Rince le quinoa et cuis-le selon le paquet. Fais cuire le brocoli en bouquets à la vapeur 8 à 10 min. Poêle le colin dans la moitié de l’huile jusqu’à ce que la chair soit opaque à cœur et se détache facilement. Verse le citron fouetté avec la moutarde et le reste de l’huile sur le quinoa et les légumes.',
  },
  {
    name: 'Couscous aux amandes et pois chiches',
    time: 20,
    items: [
      ['Semoule complète sèche', 80, 'g'],
      ['Pois chiches cuits égouttés', 160, 'g'],
      ['Carottes crues', 150, 'g'],
      ['Poireaux crus', 100, 'g'],
      ['Amandes non salées', 20, 'g'],
      ['Cumin moulu', 2, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Jus de citron', 10, 'ml'],
    ],
    steps:
      'Fais revenir les carottes et le poireau finement émincés dans l’huile avec le cumin. Ajoute 100 ml d’eau et couvre 10 min. Ajoute les pois chiches rincés et chauffe encore 3 min. Fais gonfler la semoule selon le paquet. Égraine à la fourchette, ajoute les légumes, le citron et les amandes.',
  },
  {
    name: 'Galettes de sarrasin aux œufs',
    time: 15,
    items: [
      ['Galettes de sarrasin cuites', 140, 'g'],
      ['Œuf', 2, 'pièce'],
      ['Épinards frais', 150, 'g'],
      ['Emmental râpé', 30, 'g'],
      ['Mâche', 60, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Jus de citron', 10, 'ml'],
    ],
    steps:
      'Fais tomber les épinards 2 min à la poêle avec la moitié de l’huile. Réserve. Réchauffe une galette, casse un œuf dessus, répartis la moitié des épinards et de l’emmental. Replie et couvre jusqu’à cuisson de l’œuf. Recommence avec la seconde galette. Assaisonne la mâche avec l’huile restante et le citron.',
  },
  {
    name: 'Saumon rôti et fondue de poireaux',
    time: 30,
    items: [
      ['Filet de saumon cru', 140, 'g'],
      ['Pommes de terre crues', 300, 'g'],
      ['Poireaux crus', 250, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Jus de citron', 15, 'ml'],
    ],
    steps:
      'Préchauffe le four à 190 °C. Coupe les pommes de terre en cubes et cuis-les à l’eau jusqu’à ce qu’elles soient tendres. Fais fondre les poireaux émincés dans l’huile à couvert avec un fond d’eau, 15 min à feu doux. En parallèle, cuis le saumon au four environ 12 à 18 min selon son épaisseur, jusqu’à cuisson à cœur. Arrose de citron.',
  },
  {
    name: 'Chili doux et crème d’avocat',
    time: 25,
    items: [
      ['Haricots rouges cuits égouttés', 180, 'g'],
      ['Maïs cuit égoutté', 80, 'g'],
      ['Tomates concassées en boîte', 200, 'g'],
      ['Riz basmati cru', 60, 'g'],
      ['Chair d’avocat', 70, 'g'],
      ['Skyr nature', 70, 'g'],
      ['Cumin moulu', 2, 'g'],
      ['Jus de citron', 15, 'ml'],
      ['Huile d’olive', 5, 'ml'],
    ],
    steps:
      'Cuis le riz selon le paquet. Chauffe le cumin dans l’huile puis ajoute les tomates, les haricots rincés et le maïs. Laisse mijoter 12 à 15 min. Écrase l’avocat avec le skyr et le citron. Sers le chili sur le riz avec la crème froide.',
  },
  {
    name: 'Poulet à la moutarde et haricots verts',
    time: 30,
    items: [
      ['Blanc de poulet cru', 130, 'g'],
      ['Pommes de terre crues', 300, 'g'],
      ['Haricots verts surgelés', 180, 'g'],
      ['Champignons de Paris frais', 150, 'g'],
      ['Moutarde', 15, 'g'],
      ['Huile d’olive', 15, 'ml'],
    ],
    steps:
      'Cuis les pommes de terre en dés à l’eau et les haricots selon le paquet. Coupe le poulet en lanières et fais-le dorer dans l’huile. Ajoute les champignons émincés, la moutarde et 50 ml d’eau. Laisse mijoter jusqu’à cuisson complète du poulet à cœur. Sers avec les légumes.',
  },
  {
    name: 'Omelette aux poireaux et pommes de terre',
    time: 25,
    items: [
      ['Œuf', 2, 'pièce'],
      ['Pommes de terre crues', 250, 'g'],
      ['Poireaux crus', 200, 'g'],
      ['Emmental râpé', 40, 'g'],
      ['Mâche', 60, 'g'],
      ['Huile d’olive', 15, 'ml'],
      ['Jus de citron', 10, 'ml'],
    ],
    steps:
      'Fais cuire les pommes de terre en petits dés à l’eau jusqu’à tendreté. Pendant ce temps, fais fondre les poireaux émincés dans 10 ml d’huile à couvert. Ajoute les dés égouttés, puis les œufs battus avec l’emmental. Couvre à feu doux jusqu’à cuisson des œufs. Sers avec la mâche, le citron et le reste d’huile.',
  },
  {
    name: 'Spaghettis aux lentilles mijotées',
    time: 20,
    items: [
      ['Spaghettis complets secs', 90, 'g'],
      ['Lentilles vertes cuites égouttées', 150, 'g'],
      ['Tomates concassées en boîte', 200, 'g'],
      ['Carottes crues', 100, 'g'],
      ['Emmental râpé', 15, 'g'],
      ['Huile d’olive', 10, 'ml'],
    ],
    steps:
      'Fais revenir la carotte râpée dans l’huile. Ajoute les tomates et les lentilles, écrase légèrement et laisse mijoter 12 min. En parallèle, cuis les spaghettis selon le paquet. Détends la sauce avec un peu d’eau de cuisson des pâtes, mélange et parsème d’emmental.',
  },
  {
    name: 'Risotto aux petits pois et champignons',
    time: 30,
    items: [
      ['Riz à risotto cru', 80, 'g'],
      ['Champignons de Paris frais', 200, 'g'],
      ['Petits pois surgelés', 150, 'g'],
      ['Emmental râpé', 40, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Jus de citron', 10, 'ml'],
    ],
    steps:
      'Fais dorer les champignons émincés dans l’huile. Réserve. Remue le riz dans la même poêle 1 min. Ajoute progressivement environ 400 ml d’eau chaude en remuant pendant 18 à 20 min. Incorpore les petits pois assez tôt pour respecter leur temps de cuisson. Hors du feu, ajoute les champignons, l’emmental et le citron.',
  },
  {
    name: 'Velouté de pois cassés et croûtons',
    time: 60,
    items: [
      ['Pois cassés secs', 80, 'g'],
      ['Poireaux crus', 100, 'g'],
      ['Carottes crues', 100, 'g'],
      ['Pain complet', 90, 'g'],
      ['Cerneaux de noix non salés', 15, 'g'],
      ['Huile d’olive', 10, 'ml'],
      ['Cumin moulu', 1, 'g'],
    ],
    steps:
      'Choisis des pois cassés sans trempage. Rince-les et fais-les cuire avec les légumes émincés et le cumin dans 500 ml d’eau, 45 à 55 min ou selon le paquet. Ajoute de l’eau si besoin. Quand les pois sont tendres, mixe. Fais griller le pain en cubes à la poêle avec l’huile. Ajoute les croûtons et les noix sur la soupe.',
  },
  {
    name: 'Fromage blanc, pomme et amandes',
    time: 3,
    items: [
      ['Fromage blanc nature', 150, 'g'],
      ['Pomme', 1, 'pièce'],
      ['Amandes non salées', 15, 'g'],
    ],
    steps: 'Coupe la pomme en dés et verse-les sur le fromage blanc avec les amandes.',
  },
  {
    name: 'Skyr chocolat et banane',
    time: 3,
    items: [
      ['Skyr nature', 150, 'g'],
      ['Cacao non sucré', 5, 'g'],
      ['Banane', 1, 'pièce'],
      ['Cerneaux de noix non salés', 15, 'g'],
    ],
    steps:
      'Écrase la moitié de la banane avec le cacao et le skyr. Ajoute le reste de la banane en rondelles et les noix concassées.',
  },
  {
    name: 'Orange, amandes et verre de lait',
    time: 2,
    items: [
      ['Orange', 1, 'pièce'],
      ['Amandes non salées', 25, 'g'],
      ['Lait demi-écrémé', 250, 'ml'],
    ],
    steps:
      'Pèle l’orange et sépare les quartiers. Accompagne-les d’une poignée d’amandes et d’un verre de lait, froid ou chaud.',
  },
  {
    name: 'Skyr à l’orange et au chocolat noir',
    time: 4,
    items: [
      ['Skyr nature', 150, 'g'],
      ['Orange', 1, 'pièce'],
      ['Chocolat noir', 20, 'g'],
    ],
    steps:
      'Coupe l’orange en morceaux au-dessus du bol pour en garder le jus. Ajoute le skyr puis râpe le chocolat noir dessus.',
  },
]
