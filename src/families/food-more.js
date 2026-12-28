// The second twelve plants that are food (see food.js): their bodies are src/parts/food-3.js and food-4.js.
import { food } from './food.js'
import { aspicMould, butterLily, chocolateBark, honeyTap, marshMoss, pretzelRoot } from '../parts/food-3.js'
import { caviarGrape, meringuePeak, sherbetGeyser, sodaBulb, taffyRope, waffleComb } from '../parts/food-4.js'

food('marshmoss', 'Marshmallow moss', marshMoss, ['cushions', 'toasted', 'ropes', 'cairns'], { what: 'tuber', inside: 'pillow', noun: 'Marshmallow', group: 'cuttings' }, {
  poster: 113, echo: 'marsh mallow and cushion moss', height: [0.4, 1.6], nouns: ['mallow', 'pillow', 'tuft', 'puff', 'cushion'], flesh: { wood: 'comb', heart: 'well' },
  about: 'A moss of dry places. It keeps its water whipped into sugar foam, where the sun cannot find it, one pillow to a leaf. Where the ground is warm it bends down and turns them until they brown.',
  pantry: { kind: 'leaf', taste: { sweet: 1, echo: 0.3 }, texture: 'foamy', scent: 'vanilla and campfires', heat: 0.1, poison: 0, colours: { skin: '#fff3ee', flesh: '#ffd9e6', juice: '#ffb6d0' }, cooking: 'It blisters, browns and forgets its shape.' },
  genes: { gauze: [0.95, 1], arms: [4, 9, 6, 'Mounds', 'shape'], spread: [0.1, 1], tipSize: [0.85, 1.2], run: [0.2, 0.5], signal: [0.1, 0.35], breath: [0.05, 0.3], restless: [0.1, 0.4], shy: [0.4, 1.2] },
})
food('butterlily', 'Butter lilies', butterLily, ['lily', 'pads', 'churn', 'dish'], { what: 'head', inside: 'churned', noun: 'Butter', group: 'cuttings' }, {
  poster: 114, echo: 'water lilies and buttercups', height: [0.5, 2], nouns: ['butter', 'pat', 'curl', 'churn', 'ghee'], flesh: { wood: 'rings', heart: 'lotus' },
  about: 'It turns sunlight into fat and stores it in the open, as petals. Bees slide off them and take the pollen along by accident. On a hot noon it runs a little, and the leaves underneath are shaped to catch it.',
  pantry: { kind: 'flower', taste: { sweet: 0.35, salt: 0.6, umami: 0.6 }, texture: 'creamy', scent: 'cream and cut grass', heat: 0, poison: 0, colours: { skin: '#ffd84f', flesh: '#fff2b0', juice: '#f0a21e' }, cooking: 'It foams, goes quiet, and smells of nuts.' },
  genes: { goo: [0.6, 0.75], arms: [4, 9, 6, 'Leaves', 'shape'], spread: [0.1, 1], run: [0.3, 0.7], signal: [0.1, 0.3], restless: [0.1, 0.3], shy: [0.2, 0.8], shut: [0.1, 0.4] },
})
food('honeytap', 'Honey taps', honeyTap, ['trunk', 'dippers', 'skep', 'jars'], { what: 'capsule', inside: 'comb', noun: 'Honey', group: 'fruit' }, {
  poster: 115, echo: 'sugar maples and a straw hive', height: [0.6, 3], nouns: ['tap', 'dipper', 'skep', 'spile', 'mead'], flesh: { wood: 'comb', heart: 'pool' },
  about: 'It makes more sweetness than it has room for, and lets the rest out by the spoon. The cups are its own leaves. Whoever comes to drink leaves with pollen on its chin, which was the price.',
  pantry: { kind: 'sap', taste: { sweet: 1, hum: 0.3 }, texture: 'gooey', scent: 'honey left in the sun', heat: 0.15, poison: 0, colours: { skin: '#b8560a', flesh: '#ffae1a', juice: '#ffc64a' }, cooking: 'It runs, bubbles and sets like glass.' },
  genes: { honey: [0.6, 0.8], arms: [4, 8, 6, 'Taps', 'shape'], spread: [0.1, 1], run: [0.4, 0.9], signal: [0.15, 0.4], restless: [0, 0.3], shy: [0.1, 0.6] },
})
food('chocolatebark', 'Chocolate bark', chocolateBark, ['tree', 'slabs', 'shavings', 'fountain'], { what: 'pod', inside: 'truffle', noun: 'Chocolate', group: 'nut' }, {
  poster: 116, echo: 'cacao and plane trees', height: [0.6, 3], nouns: ['cacao', 'square', 'slab', 'praline', 'ganache'], flesh: { wood: 'maze', heart: 'pool' },
  about: 'It sheds its bark in squares, and hopes they will be eaten: the seeds are the nuts in it. In the shade it snaps. In the sun it gives up being a tree and becomes a waterfall.',
  pantry: { kind: 'nut', taste: { sweet: 0.8, bitter: 0.7 }, texture: 'brittle', scent: 'a shut drawer with chocolate in it', heat: 0, poison: 0, colours: { skin: '#3b190c', flesh: '#7a3f1d', juice: '#f29a1f' }, cutting: 'It snaps, and caramel comes to see who did it.', cooking: 'It melts. Do not hurry it.' },
  genes: { goo: [0.6, 0.7], arms: [4, 9, 6, 'Pieces', 'shape'], spread: [0.1, 1], run: [0.1, 0.5], signal: [0.1, 0.3], restless: [0, 0.2], shy: [0, 0.4] },
})
food('aspicmould', 'Jelly moulds', aspicMould, ['castle', 'ring', 'herd', 'layers'], { what: 'head', inside: 'planets', noun: 'Jelly', group: 'fruit' }, {
  poster: 117, echo: 'jelly fungi and copper moulds', height: [0.5, 1.8], nouns: ['mould', 'wobble', 'aspic', 'flute', 'blancmange'], flesh: { wood: 'agate', heart: 'geode' },
  about: 'It sets round whatever falls in, and keeps it fresh for the winter. The flutes make it stand; the wobble makes it noticed. Small beasts that cannot leave it alone are how it travels.',
  pantry: { kind: 'fruit', taste: { sweet: 0.9, sour: 0.4, glint: 0.3 }, texture: 'jelly', scent: 'a birthday next door', heat: -0.35, poison: 0, colours: { skin: '#ff4f6d', flesh: '#ff8aa0', juice: '#ffb52e' }, cooking: 'It lets go of everything it was holding.' },
  genes: { jelly: [0.6, 0.8], arms: [4, 8, 6, 'Moulds', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.15, 0.4], throb: [0, 0.3], restless: [0.3, 0.8], shy: [0.4, 1.3] },
})
food('pretzelroot', 'Pretzel roots', pretzelRoot, ['knot', 'peg', 'plait', 'sticks'], { what: 'root', inside: 'crumb', noun: 'Pretzel', group: 'vegetable' }, {
  poster: 118, echo: 'mangrove roots and strangler figs', height: [0.5, 2.2], nouns: ['pretzel', 'knot', 'twist', 'plait', 'crust'], flesh: { wood: 'maze', heart: 'coil' },
  about: 'A root that ties itself in knots, so that no wind can pull it up. The sun bakes whatever shows, and salt climbs out of the ground to sit on it. Animals come for the salt.',
  pantry: { kind: 'root', taste: { salt: 0.9, umami: 0.5, bitter: 0.2 }, texture: 'crumbly', scent: 'a crust just out of the oven', heat: 0.25, poison: 0, colours: { skin: '#8f4a17', flesh: '#f3dcae', juice: '#d9953f' }, cooking: 'It goes back to being bread.' },
  genes: { arms: [4, 9, 6, 'Roots', 'shape'], spread: [0.1, 1], run: [0.1, 0.5], signal: [0.1, 0.3], restless: [0, 0.25], shy: [0, 0.5] },
})
food('sherbetgeyser', 'Sherbet geysers', sherbetGeyser, ['vent', 'terraces', 'straws', 'drift'], { what: 'spores', inside: 'strata', noun: 'Sherbet', group: 'spores' }, {
  poster: 119, echo: 'puffballs and hot springs', height: [0.6, 2.4], nouns: ['sherbet', 'fizz', 'jet', 'dabble', 'plume'], flesh: { wood: 'agate', heart: 'well' },
  about: 'Acid on one side of a thin wall and soda on the other. When it rains the wall gives, and up go the spores, in every flavour it has been saving. What falls back builds the vent a little higher.',
  pantry: { kind: 'spice', taste: { sour: 1, sweet: 0.8, glint: 0.4 }, texture: 'popping', scent: 'lemon and struck matches', heat: -0.1, poison: 0, colours: { skin: '#ff9ac0', flesh: '#ffe873', juice: '#a4efcf' }, cooking: 'It goes off at once. Stand back.' },
  genes: { gauze: [0.95, 1], arms: [4, 9, 6, 'Vents', 'shape'], spread: [0.1, 1], spark: [0.6, 1], run: [0.4, 0.9], signal: [0.3, 0.7], throb: [0.1, 0.4], restless: [0.3, 0.8], shy: [0.2, 0.8] },
})
food('caviargrape', 'Caviar grapes', caviarGrape, ['vine', 'shell', 'cascade', 'column'], { what: 'eggs', inside: 'roe', noun: 'Berries', group: 'eggs' }, {
  poster: 120, echo: 'sea grapes and finger limes', height: [0.6, 2.6], nouns: ['pearl', 'roe', 'grape', 'beluga', 'bead'], flesh: { wood: 'citrus', heart: 'geode' },
  about: 'Every berry is an eye that watches for whoever will carry it off, and it salts itself to be worth the trip. They burst between the teeth, all but the one it hoped you would swallow.',
  pantry: { kind: 'egg', taste: { salt: 1, umami: 0.8, glint: 0.4 }, texture: 'popping', scent: 'low tide and cucumber', heat: -0.3, poison: 0, colours: { skin: '#ff7a2a', flesh: '#ffb37a', juice: '#a8200c' }, cutting: 'They pop, one after another.', cooking: 'Never. Serve it cold.' },
  genes: { goo: [0.6, 0.75], arms: [4, 9, 6, 'Bunches', 'shape'], spread: [0.1, 1], run: [0.3, 0.8], signal: [0.2, 0.5], restless: [0.2, 0.6], shy: [0.3, 1] },
})
food('taffyrope', 'Taffy ropes', taffyRope, ['pull', 'canes', 'wrapped', 'whirl'], { what: 'stalk', inside: 'rock', noun: 'Taffy', group: 'cuttings' }, {
  poster: 121, echo: 'lianas and fern crooks', height: [0.6, 2.8], nouns: ['taffy', 'cane', 'twist', 'bonbon', 'humbug'], flesh: { wood: 'nautilus', heart: 'star' },
  about: 'Its sap never quite sets. The wind pulls it and folds it and pulls it again, until it is full of air and shines. Pieces that break off stick to fur, and that is all it needs.',
  pantry: { kind: 'sap', taste: { sweet: 1, glint: 0.4 }, texture: 'elastic', scent: 'peppermint and warm sugar', heat: 0, poison: 0, colours: { skin: '#ff8fc0', flesh: '#fff4ea', juice: '#86d9e8' }, cooking: 'It relaxes completely.' },
  genes: { goo: [0.65, 0.8], arms: [4, 9, 6, 'Ropes', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.35], restless: [0.3, 0.9], shy: [0.2, 0.8] },
})
food('wafflecomb', 'Waffle combs', waffleComb, ['pages', 'stack', 'cones', 'fan'], { what: 'tuber', inside: 'crumb', noun: 'Waffle', group: 'grain' }, {
  poster: 122, echo: 'honeycomb and wasp paper', height: [0.5, 1.9], nouns: ['waffle', 'wafer', 'cell', 'griddle', 'gaufre'], flesh: { wood: 'comb', heart: 'pool' },
  about: 'Built like comb, one cell at a time, and baked by the sun as it goes. The cells hold syrup against the winter. It has worked out that a square keeps more of it than anyone expects.',
  pantry: { kind: 'grain', taste: { sweet: 0.8, umami: 0.35, bitter: 0.15 }, texture: 'crisp', scent: 'batter on hot iron', heat: 0.35, poison: 0, colours: { skin: '#c46f24', flesh: '#f7e2b4', juice: '#b04c08' }, cooking: 'It crisps, and the syrup goes looking for the edge.' },
  genes: { goo: [0.6, 0.75], arms: [4, 8, 6, 'Waffles', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.3], restless: [0, 0.25], shy: [0.1, 0.5] },
})
food('meringuepeak', 'Meringue peaks', meringuePeak, ['peak', 'nest', 'range', 'kisses'], { what: 'head', inside: 'meringue', noun: 'Meringue', group: 'cuttings' }, {
  poster: 123, echo: 'snow fungus and edelweiss', height: [0.4, 1.8], nouns: ['peak', 'kiss', 'pavlova', 'swirl', 'alp'], flesh: { wood: 'nautilus', heart: 'star' },
  about: 'It whips dew and sugar until they stand, one twist a morning. The tips toast at noon. It is mostly air, so the first strong wind of autumn carries off the pieces with the berries in them.',
  pantry: { kind: 'flower', taste: { sweet: 1, sour: 0.35 }, texture: 'brittle', scent: 'toasted sugar and snow', heat: 0, poison: 0, colours: { skin: '#fffaf2', flesh: '#fff1e6', juice: '#d3203f' }, cooking: 'The tips catch. That is the best part.' },
  genes: { toast: [0.3, 1, 0.65, 'Toasted', 'tips'], arms: [4, 9, 6, 'Peaks', 'shape'], spread: [0.1, 1], run: [0.1, 0.4], signal: [0.1, 0.3], restless: [0, 0.25], shy: [0.2, 0.8] },
})
food('sodabulb', 'Soda bulbs', sodaBulb, ['bulbs', 'bottles', 'float', 'chain'], { what: 'capsule', inside: 'bubbling', noun: 'Soda', group: 'fruit' }, {
  poster: 124, echo: 'bladderwrack and pitcher plants', height: [0.6, 2.2], nouns: ['soda', 'fizz', 'bottle', 'bubble', 'seltzer'], flesh: { wood: 'citrus', heart: 'pool' },
  about: 'It holds its breath, dissolved. Shake it and it all comes out at once, seeds first. The glass is its own, blown from sand it drank, and it is always a little surprised by the bang.',
  pantry: { kind: 'fruit', taste: { sweet: 0.9, sour: 0.5, glint: 0.7 }, texture: 'popping', scent: 'orange peel and cold tin', heat: -0.4, poison: 0, colours: { skin: '#59d8c9', flesh: '#ffb21e', juice: '#ff5a4a' }, cutting: 'It hisses, and wets everyone.', cooking: 'It goes flat, and is sorry.' },
  genes: { jelly: [0.6, 0.75], arms: [4, 8, 6, 'Bulbs', 'shape'], spread: [0.1, 1], run: [0.4, 0.9], signal: [0.2, 0.5], throb: [0.05, 0.3], restless: [0.1, 0.5], shy: [0.3, 1] },
})
