// The alien periodic table: 96 elements in 16 columns and 6 rows. Plain numbers; the words are in lore.js.
//
// It has its own logic, so a neighbour can be guessed:
//   The COLUMN says how a matter bonds and shines. Its name ends the way its family's names end (every -ix is a spark).
//   The ROW says how strange it is: Plain, Lively, Lit, Wilful, Dreaming, Impossible. Light, reach and oddity grow downwards.
//   Weight rises to the third row, falls after it, and the last row falls upwards.
//   Left columns give light away, right columns take it. Columns that add up to seventeen (1 and 16, 8 and 9) lock together.
export const ROWS = ['Plain', 'Lively', 'Lit', 'Wilful', 'Dreaming', 'Impossible']
// hue: where the column sits on the colour wheel. melt K, weight (water = 1), hard 0..10: the first row's, before the row changes them.
// surface: gloss, metal (mirror), clarity (see-through), pearl (film), soft (light passes in). light: how its light moves. part: what it
// grows on a plant (src/parts/element-motifs.js). spread: where in a plant it goes first.
export const COLUMNS = [
  { id: 'ember', name: 'Emberites', end: 'ar', hue: 45, melt: 900, weight: 3.1, hard: 5, surface: [0.25, 0, 0, 0, 0.1], light: { run: 0.7, spark: 0.2, signal: 0.22, train: 2 }, spread: 'cracks', part: 'coals', say: 'They burn without being used up.' },
  { id: 'spark', name: 'Sparks', end: 'ix', hue: 285, melt: 260, weight: 0.9, hard: 2, surface: [0.8, 0.2, 0.2, 0.1, 0.3], light: { spark: 1, run: 0.4, signal: 0.8, train: 4 }, spread: 'veins', part: 'bolts', say: 'They never sit still, and bite.' },
  { id: 'lumen', name: 'Lumens', end: 'el', hue: 92, melt: 640, weight: 0.7, hard: 3, surface: [0.6, 0, 0.35, 0, 0.8], light: { run: 0.3, signal: 0.12, train: 1.2 }, spread: 'sap', part: 'lamps', say: 'Light that has settled down and become a thing.' },
  { id: 'auric', name: 'Aurics', end: 'une', hue: 80, melt: 1300, weight: 15, hard: 3, surface: [0.92, 0.85, 0, 0, 0], light: { run: 0.4, signal: 0.15, train: 1.4 }, spread: 'rims', part: 'leaf', say: 'Warm metals that like to be looked at.' },
  { id: 'ferric', name: 'Ferrics', end: 'urn', hue: 235, melt: 1800, weight: 7.8, hard: 7, surface: [0.8, 0.7, 0, 0, 0], light: { run: 0.6, signal: 0.35, train: 2.4 }, spread: 'bark', part: 'spines', say: 'Living metals. They flex, heal and remember blows.' },
  { id: 'blood', name: 'Bloods', end: 'ine', hue: 18, melt: 300, weight: 1.1, hard: 1, surface: [0.95, 0, 0.3, 0, 0.7], light: { run: 0.8, signal: 0.4, train: 1.6 }, spread: 'veins', part: 'beads', say: 'Matter with a pulse.' },
  { id: 'memory', name: 'Memories', end: 'ory', hue: 345, melt: 420, weight: 0.6, hard: 2, surface: [0.5, 0, 0.4, 0.3, 0.6], light: { ring: 0.5, run: 0.3, signal: -0.25, train: 1.5 }, spread: 'layers', part: 'ghosts', say: 'They keep what happened near them, and show it.' },
  { id: 'glim', name: 'Glims', end: 'yx', hue: 160, melt: 2100, weight: 2.7, hard: 9, surface: [1, 0, 0.8, 0.1, 0.5], light: { spark: 0.5, run: 0.3, signal: 0.2, train: 1.5 }, spread: 'tips', part: 'gems', say: 'Crystals. Order that can be held in a hand.' },
  { id: 'song', name: 'Songs', end: 'ola', hue: 190, melt: 1100, weight: 4.2, hard: 6, surface: [0.85, 0.35, 0.1, 0.2, 0.2], light: { ring: 1, run: 0.5, signal: 0.6, train: 5 }, spread: 'rings', part: 'chimes', say: 'They are never silent, and each has one note.' },
  { id: 'tide', name: 'Tides', end: 'ave', hue: 225, melt: 210, weight: 1, hard: 0, surface: [1, 0, 0.7, 0, 0.7], light: { run: 0.9, signal: 0.25, train: 1.1 }, spread: 'sap', part: 'drops', say: 'Liquids that move by themselves, on a clock.' },
  { id: 'frost', name: 'Frosts', end: 'isp', hue: 215, melt: 90, weight: 0.9, hard: 4, surface: [0.7, 0, 0.6, 0.15, 0.6], light: { spark: 0.6, signal: 0.1, train: 1 }, spread: 'edges', part: 'ice', say: 'Cold that has a body.' },
  { id: 'knot', name: 'Knots', end: 'wist', hue: 310, melt: 1500, weight: 2, hard: 6, surface: [0.95, 0.4, 0.1, 0.35, 0.2], light: { run: 1, signal: 0.5, train: 3 }, spread: 'rings', part: 'loops', say: 'They are tied in a direction we cannot point to.' },
  { id: 'grav', name: 'Gravs', end: 'um', hue: 60, melt: 2600, weight: 22, hard: 8, surface: [0.6, 0.5, 0, 0, 0], light: { ring: 0.4, signal: -0.15, train: 1 }, spread: 'joints', part: 'moons', say: 'They pull. Things near them lean in.' },
  { id: 'noctal', name: 'Noctals', end: 'oth', hue: 290, melt: 700, weight: 0.3, hard: 3, surface: [0.35, 0, 0, 0.2, 0.05], light: { ring: 0.3, signal: -0.2, train: 1.2 }, spread: 'shade', part: 'shards', say: 'Dark matter that let itself be caught.' },
  { id: 'void', name: 'Voids', end: 'ull', hue: 260, melt: 0, weight: 0, hard: 10, surface: [0.1, 0, 0, 0, 0], light: { ring: 0.8, signal: -0.3, train: 1 }, spread: 'holes', part: 'hoops', say: 'What is left when the matter is taken out and the shape stays.' },
  { id: 'veil', name: 'Veils', end: 'een', hue: 330, melt: 14, weight: 0.05, hard: 0, surface: [0.4, 0, 0.9, 0.4, 0.95], light: { run: 0.5, signal: 0.1, train: 0.8 }, spread: 'air', part: 'mist', say: 'Gases that keep a shape because they feel like it.' },
]
// [symbol, name, natural form, structure, body, second, accent, glow, how bright, { exceptions }]. Colours are OKLCH: 'lightness chroma hue'.
const T = [
  // Emberites
  ['Ci', 'Cindar', 'solid', 'cells', '.2 .03 40', '.32 .06 35', '.5 .1 45', '.7 .2 42', 0.55, {}],
  ['Sl', 'Smoltar', 'goo', 'cells', '.3 .09 28', '.66 .21 45', '.85 .15 85', '.72 .21 40', 0.75, {}],
  ['Bz', 'Brazar', 'plasma', 'flow', '.6 .2 48', '.86 .17 95', '.5 .2 25', '.78 .18 65', 0.9, { soft: 0.8 }],
  ['Kl', 'Kilnar', 'solid', 'bands', '.44 .11 38', '.62 .15 58', '.25 .05 30', '.88 .15 90', 0.8, { hard: 8 }],
  ['Py', 'Pyrrhar', 'plasma', 'flow', '.62 .22 15', '.8 .17 80', '.45 .2 350', '.72 .22 20', 0.85, { soft: 0.7, pearl: 0.3 }],
  ['Ev', 'Evernar', 'plasma', 'cells', '.17 .06 320', '.9 .13 100', '.6 .24 5', '.93 .12 98', 1, {}],
  // Sparks
  ['Fz', 'Fizzix', 'dust', 'grain', '.85 .13 110', '.7 .17 320', '.95 .05 110', '.93 .16 112', 0.7, {}],
  ['Ck', 'Crackix', 'solid', 'dendrites', '.38 .15 285', '.84 .1 280', '.95 .03 285', '.78 .16 285', 0.85, {}],
  ['Jt', 'Joltrix', 'crystal', 'lamellae', '.86 .18 100', '.6 .17 60', '.98 .06 105', '.94 .17 103', 0.9, { clarity: 0.5 }],
  ['Aq', 'Arquix', 'plasma', 'dendrites', '.45 .1 50', '.75 .13 230', '.8 .11 65', '.82 .13 225', 0.95, { metal: 0.8 }],
  ['Bx', 'Bristix', 'solid', 'needles', '.32 .12 335', '.72 .22 345', '.92 .09 340', '.8 .22 345', 0.8, {}],
  ['Td', 'Thundrix', 'plasma', 'dendrites', '.27 .1 265', '.62 .2 275', '.9 .08 200', '.86 .13 205', 1, { metal: 0.6 }],
  // Lumens
  ['Tw', 'Tallowel', 'solid', 'flow', '.93 .05 92', '.82 .11 78', '.98 .02 95', '.9 .13 88', 0.6, { clarity: 0.1 }],
  ['Wk', 'Wickel', 'field', 'plain', '.78 .1 200', '.9 .05 200', '.6 .09 60', '.84 .17 70', 0.9, { clarity: 0.85 }],
  ['Lp', 'Lampriel', 'solid', 'zoning', '.8 .15 35', '.92 .1 80', '.65 .19 10', '.88 .14 75', 0.75, {}],
  ['Dw', 'Dawnel', 'field', 'zoning', '.75 .16 20', '.88 .13 85', '.62 .15 330', '.84 .15 45', 0.9, {}],
  ['Hl', 'Halorel', 'field', 'plain', '.95 .03 200', '.86 .12 160', '.8 .13 300', '.95 .08 170', 0.85, { clarity: 0.5 }],
  ['Nn', 'Noonstel', 'plasma', 'star', '.97 .06 100', '.9 .15 95', '.99 .01 95', '.98 .09 100', 1, {}],
  // Aurics
  ['Gl', 'Gildune', 'metal', 'inclusions', '.76 .15 82', '.55 .13 65', '.94 .1 98', '.86 .14 85', 0.12, {}],
  ['Ml', 'Mellune', 'metal', 'cells', '.72 .16 68', '.84 .16 85', '.52 .13 50', '.85 .16 75', 0.45, { clarity: 0.2 }],
  ['Dd', 'Diadune', 'metal', 'lamellae', '.83 .12 95', '.62 .19 15', '.96 .05 95', '.9 .1 90', 0.4, {}],
  ['Lc', 'Lacune', 'metal', 'plain', '.78 .11 55', '.6 .1 40', '.93 .06 65', '.84 .13 50', 0.25, {}],
  ['Tr', 'Tressune', 'metal', 'needles', '.8 .14 80', '.62 .13 60', '.94 .08 95', '.88 .12 80', 0.3, {}],
  ['Rl', 'Regalune', 'metal', 'star', '.8 .16 88', '.56 .2 28', '.96 .08 98', '.88 .17 70', 0.75, {}],
  // Ferrics
  ['Av', 'Anvurn', 'metal', 'lamellae', '.34 .02 250', '.55 .02 245', '.72 .03 240', '.72 .2 40', 0.4, {}],
  ['Rv', 'Rivurn', 'metal', 'plain', '.5 .06 195', '.36 .05 200', '.78 .07 185', '.82 .13 180', 0.4, {}],
  ['Cb', 'Cablurn', 'metal', 'needles', '.62 .05 240', '.42 .07 250', '.86 .03 235', '.75 .14 245', 0.35, {}],
  ['Hk', 'Hacklurn', 'metal', 'flow', '.24 .03 280', '.5 .1 300', '.75 .1 310', '.78 .19 320', 0.6, {}],
  ['Gt', 'Gristurn', 'metal', 'bands', '.52 .09 45', '.38 .07 35', '.8 .07 65', '.83 .17 130', 0.5, {}],
  ['Wa', 'Wakurn', 'metal', 'zoning', '.68 .02 220', '.4 .03 230', '.92 .01 220', '.9 .19 125', 0.8, {}],
  // Bloods
  ['Rr', 'Rubrine', 'liquid', 'plain', '.42 .19 22', '.62 .23 25', '.85 .1 20', '.6 .23 24', 0.45, {}],
  ['Ct', 'Clottine', 'goo', 'zoning', '.5 .2 15', '.3 .12 10', '.72 .18 20', '.62 .22 18', 0.35, { clarity: 0 }],
  ['Pl', 'Pulsine', 'goo', 'dendrites', '.55 .17 0', '.32 .15 355', '.8 .12 10', '.68 .24 10', 0.75, { clarity: 0 }],
  ['Vn', 'Ventrine', 'goo', 'bands', '.38 .15 340', '.65 .2 5', '.82 .1 350', '.7 .22 355', 0.65, { clarity: 0 }],
  ['Vv', 'Vividine', 'goo', 'flow', '.62 .22 8', '.85 .11 25', '.4 .18 355', '.75 .2 15', 0.5, { clarity: 0 }],
  ['Uy', 'Undyine', 'liquid', 'flow', '.35 .17 30', '.7 .21 40', '.93 .06 60', '.72 .23 32', 0.8, {}],
  // Memories
  ['Fd', 'Fadory', 'crystal', 'zoning', '.84 .07 345', '.66 .1 330', '.95 .02 345', '.86 .1 345', 0.4, {}],
  ['Eh', 'Echory', 'solid', 'bands', '.76 .08 310', '.9 .05 340', '.58 .12 300', '.84 .13 320', 0.5, { clarity: 0.1 }],
  ['Sv', 'Souvory', 'solid', 'zoning', '.68 .07 70', '.48 .08 50', '.88 .06 340', '.84 .12 350', 0.45, { clarity: 0, pearl: 0.5 }],
  ['Ry', 'Revory', 'dust', 'grain', '.8 .09 65', '.6 .12 340', '.93 .04 80', '.86 .12 40', 0.55, {}],
  ['Dj', 'Dejory', 'crystal', 'lamellae', '.7 .12 255', '.72 .14 345', '.96 .01 300', '.85 .11 300', 0.6, { clarity: 0.7 }],
  ['To', 'Tomory', 'field', 'grain', '.93 .03 20', '.8 .1 350', '.7 .1 200', '.92 .09 350', 0.75, { clarity: 0.6 }],
  // Glims
  ['Cy', 'Clearyx', 'crystal', 'inclusions', '.84 .06 170', '.95 .02 170', '.98 .01 170', '.87 .13 165', 0.4, {}],
  ['Px', 'Prismyx', 'crystal', 'plain', '.93 .02 250', '.8 .06 250', '1 0 0', '.95 .03 250', 0.7, {}],
  ['Fx', 'Facetyx', 'crystal', 'zoning', '.6 .17 155', '.4 .13 160', '.95 .06 150', '.82 .19 155', 0.35, {}],
  ['Tx', 'Thornyx', 'crystal', 'zoning', '.45 .18 305', '.75 .13 330', '.92 .06 320', '.76 .19 310', 0.55, {}],
  ['Sx', 'Starryx', 'crystal', 'star', '.42 .18 262', '.28 .13 268', '.95 .03 240', '.88 .08 240', 0.7, { clarity: 0.4 }],
  ['Dx', 'Dreamyx', 'crystal', 'opal', '.88 .04 200', '.75 .16 340', '.8 .15 150', '.85 .15 190', 0.75, { pearl: 0.6 }],
  // Songs
  ['Hm', 'Hummola', 'metal', 'bands', '.66 .09 195', '.45 .08 205', '.88 .06 185', '.86 .13 185', 0.45, {}],
  ['Ch', 'Chimola', 'metal', 'zoning', '.78 .09 165', '.58 .12 175', '.94 .04 150', '.9 .12 150', 0.5, {}],
  ['Dr', 'Droneola', 'dust', 'star', '.3 .05 215', '.88 .09 85', '.6 .08 205', '.88 .12 90', 0.6, {}],
  ['Hp', 'Harpola', 'crystal', 'bands', '.6 .14 185', '.84 .1 120', '.95 .05 160', '.88 .15 170', 0.65, { clarity: 0.4 }],
  ['Hn', 'Hornola', 'solid', 'bands', '.55 .12 215', '.8 .1 60', '.92 .05 70', '.85 .14 55', 0.6, { pearl: 0.55 }],
  ['Hh', 'Hushola', 'field', 'zoning', '.92 .02 190', '.35 .07 210', '.75 .1 190', '.93 .07 185', 0.8, {}],
  // Tides
  ['Rp', 'Ripplave', 'liquid', 'flow', '.55 .13 235', '.8 .09 215', '.95 .02 215', '.82 .12 215', 0.35, {}],
  ['Bn', 'Brinave', 'crystal', 'inclusions', '.9 .03 200', '.62 .12 205', '.97 .01 60', '.83 .12 200', 0.4, {}],
  ['Cv', 'Crestave', 'liquid', 'flow', '.4 .13 250', '.72 .13 220', '.98 .01 220', '.8 .13 230', 0.45, {}],
  ['Uv', 'Undave', 'liquid', 'bands', '.6 .13 180', '.45 .15 265', '.93 .05 190', '.85 .14 185', 0.6, {}],
  ['Ma', 'Maelave', 'liquid', 'swirl', '.3 .09 220', '.7 .14 195', '.94 .04 190', '.84 .15 190', 0.7, {}],
  ['Mv', 'Moonave', 'liquid', 'zoning', '.9 .03 270', '.42 .14 265', '.98 .01 90', '.92 .06 265', 0.8, { pearl: 0.5 }],
  // Frosts
  ['Rm', 'Rimisp', 'crystal', 'frostedge', '.92 .03 225', '.78 .08 235', '1 0 0', '.9 .07 225', 0.35, {}],
  ['Hr', 'Hoarisp', 'crystal', 'dendrites', '.88 .04 200', '.7 .1 195', '.99 .01 200', '.88 .1 195', 0.4, {}],
  ['St', 'Sleetisp', 'solid', 'zoning', '.86 .02 250', '.66 .06 250', '.98 0 0', '.82 .08 255', 0.25, {}],
  ['Gp', 'Glacisp', 'crystal', 'cells', '.55 .14 235', '.8 .09 220', '.97 .02 215', '.8 .14 230', 0.5, {}],
  ['Ic', 'Icisp', 'crystal', 'flow', '.74 .1 210', '.93 .04 200', '.58 .13 285', '.88 .11 205', 0.6, {}],
  ['Zs', 'Zerisp', 'field', 'frostedge', '.96 .015 220', '.68 .12 280', '1 0 0', '.94 .06 260', 0.85, {}],
  // Knots
  ['Lw', 'Loopwist', 'metal', 'bands', '.55 .18 325', '.72 .15 300', '.92 .07 330', '.8 .18 325', 0.4, {}],
  ['Pw', 'Plaitwist', 'metal', 'needles', '.6 .16 280', '.62 .15 185', '.88 .08 285', '.82 .14 190', 0.5, {}],
  ['Lk', 'Linkwist', 'metal', 'plain', '.72 .15 40', '.45 .15 300', '.92 .07 60', '.8 .17 45', 0.45, {}],
  ['Iw', 'Innerwist', 'solid', 'zoning', '.75 .15 355', '.55 .17 265', '.95 .04 340', '.82 .16 300', 0.55, { metal: 0 }],
  ['Kw', 'Klenwist', 'crystal', 'swirl', '.78 .12 300', '.72 .14 190', '.97 .02 300', '.84 .15 290', 0.55, { clarity: 0.85 }],
  ['Tt', 'Tesswist', 'field', 'plain', '.5 .2 290', '.8 .14 200', '.96 .04 290', '.8 .2 300', 1, { clarity: 0.5 }],
  // Gravs
  ['Hu', 'Heftum', 'metal', 'plain', '.36 .04 65', '.52 .05 60', '.74 .06 75', '.8 .13 70', 0.25, {}],
  ['An', 'Anchum', 'solid', 'bands', '.5 .06 50', '.7 .06 75', '.35 .05 40', '.8 .14 60', 0.3, { metal: 0 }],
  ['De', 'Dentum', 'metal', 'zoning', '.46 .08 160', '.3 .05 170', '.75 .07 140', '.85 .15 140', 0.5, {}],
  ['Ob', 'Orbum', 'solid', 'bands', '.6 .12 55', '.82 .08 80', '.42 .12 25', '.86 .11 75', 0.4, { metal: 0 }],
  ['Wl', 'Wellum', 'field', 'zoning', '.3 .1 275', '.6 .16 40', '.9 .08 70', '.84 .16 60', 0.8, {}],
  ['Up', 'Upsum', 'metal', 'lamellae', '.82 .04 110', '.6 .05 120', '.97 .03 110', '.92 .17 125', 0.8, {}],
  // Noctals
  ['Dk', 'Duskoth', 'crystal', 'zoning', '.16 .05 290', '.3 .11 295', '.62 .15 300', '.68 .2 300', 0.45, { gloss: 1 }],
  ['Ik', 'Inkoth', 'liquid', 'swirl', '.12 .03 270', '.24 .08 265', '.45 .12 255', '.6 .19 262', 0.35, { gloss: 0.9 }],
  ['Um', 'Umbroth', 'field', 'plain', '.05 .01 290', '.1 .02 290', '.3 .06 300', '.7 .17 330', 0.7, { gloss: 0 }],
  ['Ve', 'Velloth', 'solid', 'zoning', '.2 .08 320', '.4 .14 340', '.7 .12 60', '.78 .15 55', 0.55, { gloss: 0.1 }],
  ['Ro', 'Ravoth', 'solid', 'flow', '.15 .03 250', '.35 .1 200', '.55 .12 285', '.7 .15 195', 0.45, { pearl: 0.55, gloss: 0.8 }],
  ['Ec', 'Eclipsoth', 'plasma', 'star', '.06 .01 60', '.2 .05 40', '.9 .1 80', '.95 .09 85', 1, { gloss: 0.2 }],
  // Voids
  ['Kv', 'Kavull', 'solid', 'zoning', '.93 .01 260', '.7 .03 260', '.99 0 0', '.75 .15 265', 0.6, {}],
  ['Ri', 'Rimmull', 'field', 'plain', '.9 .05 170', '.75 .12 165', '.98 .01 170', '.92 .16 165', 1, {}],
  ['Gu', 'Gapull', 'solid', 'plain', '.88 .03 40', '.68 .14 30', '.97 .01 50', '.78 .18 28', 0.7, {}],
  ['Su', 'Sievull', 'solid', 'bands', '.3 .04 260', '.55 .06 250', '.8 .04 255', '.86 .14 210', 0.75, { gloss: 0.5 }],
  ['Nw', 'Nowhull', 'field', 'plain', '.04 .01 280', '.1 .03 280', '.6 .15 50', '.88 .14 65', 1, {}],
  ['Uu', 'Unmull', 'dust', 'grain', '.8 .1 300', '.9 .04 200', '.99 0 0', '.9 .11 300', 0.9, {}],
  // Veils
  ['Wi', 'Wispeen', 'gas', 'swirl', '.85 .08 170', '.94 .04 200', '.98 .01 180', '.88 .13 165', 0.5, {}],
  ['Bl', 'Blusheen', 'gas', 'grain', '.82 .11 5', '.93 .05 20', '.7 .15 0', '.85 .13 5', 0.45, {}],
  ['Hz', 'Hazeen', 'gas', 'zoning', '.8 .08 290', '.88 .09 80', '.95 .03 290', '.85 .11 300', 0.5, {}],
  ['Ae', 'Auroreen', 'gas', 'flow', '.8 .18 155', '.65 .2 310', '.95 .06 150', '.87 .2 155', 0.95, {}],
  ['Gh', 'Ghosteen', 'gas', 'plain', '.94 .015 240', '.78 .05 250', '1 0 0', '.9 .06 230', 0.55, {}],
  ['Fi', 'Firsteen', 'gas', 'opal', '.9 .06 330', '.86 .1 200', '.96 .04 100', '.93 .1 340', 0.95, { pearl: 0.9 }],
]
const FALL = [1, 1.7, 1.9, 1.15, 0.3, -0.9], SURFACE = ['gloss', 'metal', 'clarity', 'pearl', 'soft'], lch = s => s.split(' ').map(Number)
/** Every element, in order: number 1..96 reads along the rows, as in any table. */
export const ELEMENTS = Array.from({ length: 96 }, (_, k) => {
  const row = Math.floor(k / 16), col = k % 16, C = COLUMNS[col], [symbol, name, state, structure, body, second, accent, glow, lit, over] = T[col * 6 + row], own = {}; SURFACE.forEach((s, i) => { own[s] = over[s] ?? C.surface[i] })
  const weight = +(C.weight * FALL[row] - (C.id === 'void' ? row * 0.1 : row === 5 ? 0.4 : 0)).toFixed(2), melts = Math.round(C.melt * [1, 0.82, 1.25, 1.6, 0.7, 2.3][row])
  return { number: k + 1, symbol, name, stem: name.slice(0, -C.end.length), column: C.id, family: C.name, col: col + 1, row: row + 1, state, structure, body: lch(body), second: lch(second), accent: lch(accent), glow: lch(glow), lit, surface: own,
    melts, boils: Math.round(melts * [1.8, 2.1, 1.5, 2.6, 1.2, 4][row]), weight, hard: over.hard ?? Math.min(10, +(C.hard * [1, 0.9, 1.1, 1.25, 0.8, 1.3][row]).toFixed(1)), rarity: row, mirror: 17 - (col + 1) }
})
const BY = new Map(); for (const e of ELEMENTS) for (const k of [e.symbol, e.name, e.name.toLowerCase()]) BY.set(k, e)
/** elementOf('Cindar' | 'Ci' | 1..96 | element) -> the element, or null. */
export const elementOf = q => typeof q === 'number' ? ELEMENTS[Math.round(q) - 1] ?? null : typeof q === 'string' ? BY.get(q) ?? BY.get(q.toLowerCase()) ?? null : q?.symbol ? BY.get(q.symbol) ?? null : null
/** The one that sits in a column ('ember' or 1..16) and row (1..6). */
export const elementAt = (column, row) => ELEMENTS[(row - 1) * 16 + (typeof column === 'number' ? column - 1 : COLUMNS.findIndex(c => c.id === column))] ?? null
export const columnOf = e => COLUMNS[elementOf(e).col - 1]
