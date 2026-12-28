// The second twelve plants that are food (see food.js): their bodies are src/parts/food-3.js and food-4.js.
import { food } from './food.js'
import { aspicMould, butterLily, chocolateBark, honeyTap, marshMoss, pretzelRoot } from '../parts/food-3.js'
import { caviarGrape, meringuePeak, sherbetGeyser, sodaBulb, taffyRope, waffleComb } from '../parts/food-4.js'

food('marshmoss', 'Marshmallow moss', marshMoss, ['pod', 'toasting', 'anemone', 'lattice'], { own: false, what: 'tuber', inside: 'pillow', noun: 'Marshmallow', group: 'cuttings' }, {
  poster: 103, echo: 'anemones and cushion moss', height: [0.4, 1.6], nouns: ['mallow', 'pillow', 'tuft', 'puff', 'cushion'], flesh: { wood: 'comb', heart: 'well' },
  about: 'It keeps its water whipped into sugar foam, where the sun cannot find it, and swells until the pod splits. For each pillow that is bitten off it grows a fresh one. Over warm ground it turns them until they brown.',
  pantry: { kind: 'leaf', taste: { sweet: 1, echo: 0.3 }, texture: 'foamy', scent: 'vanilla and campfires', heat: 0.1, poison: 0, colours: { skin: '#fff3ee', flesh: '#ffd9e6', juice: '#ffb6d0' }, cooking: 'It blisters, browns and forgets its shape.' },
  genes: { gauze: [0.95, 1], arms: [4, 9, 6, 'Mounds', 'shape'], spread: [0.1, 1], tipSize: [0.85, 1.2], run: [0.2, 0.5], signal: [0.1, 0.35], breath: [0.05, 0.3], restless: [0.1, 0.4], shy: [0.4, 1.2] },
})
food('butterlily', 'Butter lilies', butterLily, ['lily', 'umbel', 'augers', 'scrolls'], { what: 'head', inside: 'churned', noun: 'Butter', group: 'cuttings' }, {
  poster: 101, echo: 'weeping trees and buttercups', height: [0.5, 2], nouns: ['butter', 'pat', 'curl', 'churn', 'ghee'], flesh: { wood: 'rings', heart: 'lotus' },
  about: 'It turns sunlight into fat and keeps it in the open: in hanging sacs, in screws, in long scrolls it shaves off itself. What comes to lick goes away with pollen on its tongue. The kind with a throat does not always let it go away.',
  pantry: { kind: 'flower', taste: { sweet: 0.35, salt: 0.6, umami: 0.6 }, texture: 'creamy', scent: 'cream and cut grass', heat: 0, poison: 0, colours: { skin: '#ffd84f', flesh: '#fff2b0', juice: '#f0a21e' }, cooking: 'It foams, goes quiet, and smells of nuts.' },
  genes: { goo: [0.6, 0.75], arms: [4, 9, 6, 'Leaves', 'shape'], spread: [0.1, 1], run: [0.3, 0.7], signal: [0.1, 0.3], restless: [0.1, 0.3], shy: [0.2, 0.8], shut: [0.1, 0.4] },
})
food('honeytap', 'Honey taps', honeyTap, ['pumps', 'sundew', 'skep', 'heart'], { own: false, what: 'capsule', inside: 'honeyed', noun: 'Honey', group: 'fruit' }, {
  poster: 101, echo: 'bottle trees and sundews', height: [0.6, 3], nouns: ['tap', 'dipper', 'skep', 'spile', 'mead'], flesh: { wood: 'comb', heart: 'pool' },
  about: 'It makes more sweetness than it has room for, and swells. Some pump it up from bulb to bulb, some hold it out on sticky lamps, and in one kind it is simply the sap of a beating heart. Whoever drinks leaves with pollen on its chin.',
  pantry: { kind: 'sap', taste: { sweet: 1, hum: 0.3 }, texture: 'gooey', scent: 'honey left in the sun', heat: 0.15, poison: 0, colours: { skin: '#b8560a', flesh: '#ffae1a', juice: '#ffc64a' }, cooking: 'It runs, bubbles and sets like glass.' },
  genes: { honey: [0.6, 0.8], arms: [4, 8, 6, 'Taps', 'shape'], spread: [0.1, 1], run: [0.4, 0.9], signal: [0.15, 0.4], restless: [0, 0.3], shy: [0.1, 0.6] },
})
food('chocolatebark', 'Chocolate bark', chocolateBark, ['cone', 'husk', 'plume', 'spout'], { own: false, what: 'nut', inside: 'truffle', noun: 'Chocolate', group: 'nut' }, {
  poster: 101, echo: 'pine cones, sea pens and cacao', height: [0.6, 3], nouns: ['cacao', 'square', 'slab', 'praline', 'ganache'], flesh: { wood: 'maze', heart: 'pool' },
  about: 'Its bark comes off in squares, laid like the scales of a cone. When it has grown too rich for its husk the husk splits, and what rises out of it has not set yet. In the shade it snaps; in the sun it gives up and runs.',
  pantry: { kind: 'nut', taste: { sweet: 0.8, bitter: 0.7 }, texture: 'brittle', scent: 'a shut drawer with chocolate in it', heat: 0, poison: 0, colours: { skin: '#3b190c', flesh: '#7a3f1d', juice: '#f29a1f' }, cutting: 'It snaps, and caramel comes to see who did it.', cooking: 'It melts. Do not hurry it.' },
  genes: { goo: [0.6, 0.7], arms: [4, 9, 6, 'Pieces', 'shape'], spread: [0.1, 1], run: [0.1, 0.5], signal: [0.1, 0.3], restless: [0, 0.2], shy: [0, 0.4] },
})
food('aspicmould', 'Jelly moulds', aspicMould, ['bell', 'hoop', 'limpets', 'gut'], { what: 'head', inside: 'planets', noun: 'Jelly', group: 'fruit' }, {
  poster: 101, echo: 'jelly fungi and copper moulds', height: [0.5, 1.8], nouns: ['mould', 'wobble', 'aspic', 'flute', 'blancmange'], flesh: { wood: 'agate', heart: 'geode' },
  about: 'A clear body that sets round whatever falls in and keeps it fresh for the winter, with a kernel of light in the middle to see by. The wobble makes it noticed, and small beasts that cannot leave it alone are how it travels.',
  pantry: { kind: 'fruit', taste: { sweet: 0.9, sour: 0.4, glint: 0.3 }, texture: 'jelly', scent: 'a birthday next door', heat: -0.35, poison: 0, colours: { skin: '#ff4f6d', flesh: '#ff8aa0', juice: '#ffb52e' }, cooking: 'It lets go of everything it was holding.' },
  genes: { jelly: [0.6, 0.8], arms: [4, 8, 6, 'Moulds', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.15, 0.4], throb: [0, 0.3], restless: [0.3, 0.8], shy: [0.4, 1.3] },
})
food('pretzelroot', 'Pretzel roots', pretzelRoot, ['knot', 'basket', 'grasp', 'rosette'], { own: false, what: 'pod', inside: 'crumb', noun: 'Pretzel', group: 'vegetable' }, {
  poster: 104, echo: 'strangler figs and wicker', height: [0.5, 2.2], nouns: ['pretzel', 'knot', 'twist', 'plait', 'crust'], flesh: { wood: 'maze', heart: 'coil' },
  about: 'A root that ties itself in knots, so that no wind can pull it up. The sun bakes whatever shows, and salt climbs out of the ground to sit on it. Animals come for the salt.',
  pantry: { kind: 'root', taste: { salt: 0.9, umami: 0.5, bitter: 0.2 }, texture: 'crumbly', scent: 'a crust just out of the oven', heat: 0.25, poison: 0, colours: { skin: '#8f4a17', flesh: '#f3dcae', juice: '#d9953f' }, cooking: 'It goes back to being bread.' },
  genes: { arms: [4, 9, 6, 'Roots', 'shape'], spread: [0.1, 1], run: [0.1, 0.5], signal: [0.1, 0.3], restless: [0, 0.25], shy: [0, 0.5] },
})
food('sherbetgeyser', 'Sherbet geysers', sherbetGeyser, ['vents', 'puffball', 'hill', 'crowns'], { what: 'spores', inside: 'strata', noun: 'Sherbet', group: 'spores' }, {
  poster: 101, echo: 'fan worms and hot springs', height: [0.6, 2.4], nouns: ['sherbet', 'fizz', 'jet', 'dab', 'plume'], flesh: { wood: 'agate', heart: 'well' },
  about: 'Acid on one side of a thin wall and soda on the other. When it rains the wall gives, and up go the spores, in every flavour it has been saving. What falls back builds the vent a little higher.',
  pantry: { kind: 'spice', taste: { sour: 1, sweet: 0.8, glint: 0.4 }, texture: 'popping', scent: 'lemon and struck matches', heat: -0.1, poison: 0, colours: { skin: '#ff9ac0', flesh: '#ffe873', juice: '#a4efcf' }, cooking: 'It goes off at once. Stand back.' },
  genes: { gauze: [0.95, 1], arms: [4, 9, 6, 'Vents', 'shape'], spread: [0.1, 1], spark: [0.6, 1], run: [0.4, 0.9], signal: [0.3, 0.7], throb: [0.1, 0.4], restless: [0.3, 0.8], shy: [0.2, 0.8] },
})
food('caviargrape', 'Caviar grapes', caviarGrape, ['cage', 'throats', 'cascade', 'watchers'], { what: 'eggs', inside: 'roe', noun: 'Berries', group: 'eggs' }, {
  poster: 102, echo: 'lantern fruit and finger limes', height: [0.6, 2.6], nouns: ['pearl', 'roe', 'grape', 'beluga', 'bead'], flesh: { wood: 'citrus', heart: 'geode' },
  about: 'Every berry is an eye that watches for whoever will carry it off, and it salts itself to be worth the trip. They burst between the teeth, all but the one it hoped you would swallow.',
  pantry: { kind: 'egg', taste: { salt: 1, umami: 0.8, glint: 0.4 }, texture: 'popping', scent: 'low tide and cucumber', heat: -0.3, poison: 0, colours: { skin: '#ff7a2a', flesh: '#ffb37a', juice: '#a8200c' }, cutting: 'They pop, one after another.', cooking: 'Never. Serve it cold.' },
  genes: { goo: [0.6, 0.75], arms: [4, 9, 6, 'Bunches', 'shape'], spread: [0.1, 1], run: [0.3, 0.8], signal: [0.2, 0.5], restless: [0.2, 0.6], shy: [0.3, 1] },
})
food('taffyrope', 'Taffy ropes', taffyRope, ['harp', 'suckers', 'twists', 'tongues'], { own: false, what: 'stalk', inside: 'rock', noun: 'Taffy', group: 'cuttings' }, {
  poster: 104, echo: 'lianas and candle trees', height: [0.6, 2.8], nouns: ['taffy', 'cane', 'twist', 'bonbon', 'humbug'], flesh: { wood: 'nautilus', heart: 'star' },
  about: 'Its flesh never quite sets. It is pulled by the wind, by its own arms, and by its neighbours, until it is full of air and shines. Pieces that break off stick to fur, and that is all it needs.',
  pantry: { kind: 'sap', taste: { sweet: 1, glint: 0.4 }, texture: 'elastic', scent: 'peppermint and warm sugar', heat: 0, poison: 0, colours: { skin: '#ff8fc0', flesh: '#fff4ea', juice: '#86d9e8' }, cooking: 'It relaxes completely.' },
  genes: { goo: [0.65, 0.8], arms: [4, 9, 6, 'Ropes', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.35], restless: [0.3, 0.9], shy: [0.2, 0.8] },
})
food('wafflecomb', 'Waffle combs', waffleComb, ['fans', 'vases', 'horns', 'ramp'], { own: false, what: 'tuber', inside: 'crumb', noun: 'Waffle', group: 'grain' }, {
  poster: 102, echo: 'fan palms and wasp paper', height: [0.5, 1.9], nouns: ['waffle', 'wafer', 'cell', 'griddle', 'gaufre'], flesh: { wood: 'comb', heart: 'pool' },
  about: 'It grows as comb grows, a cell at a time, and the sun bakes it as it goes: into fans, into vases, into a ramp that winds up its own stem. The cells hold syrup against the winter. It has worked out that a square keeps more than anyone expects.',
  pantry: { kind: 'grain', taste: { sweet: 0.8, umami: 0.35, bitter: 0.15 }, texture: 'crisp', scent: 'batter on hot iron', heat: 0.35, poison: 0, colours: { skin: '#c46f24', flesh: '#f7e2b4', juice: '#b04c08' }, cooking: 'It crisps, and the syrup goes looking for the edge.' },
  genes: { goo: [0.6, 0.75], arms: [4, 8, 6, 'Waffles', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.3], restless: [0, 0.25], shy: [0.1, 0.5] },
})
food('meringuepeak', 'Meringue peaks', meringuePeak, ['wisps', 'crown', 'disc', 'burst'], { own: false, what: 'bud', inside: 'meringue', noun: 'Meringue', group: 'cuttings' }, {
  poster: 103, echo: 'sunflowers and snow fungus', height: [0.4, 1.8], nouns: ['peak', 'kiss', 'pavlova', 'swirl', 'alp'], flesh: { wood: 'nautilus', heart: 'star' },
  about: 'It whips dew and sugar until they stand, one spine a morning, and the noon toasts the tips. It is mostly air and entirely bluff: the spines melt on the tongue, and the berries among them are what it wants you to find.',
  pantry: { kind: 'flower', taste: { sweet: 1, sour: 0.35 }, texture: 'brittle', scent: 'toasted sugar and snow', heat: 0, poison: 0, colours: { skin: '#fffaf2', flesh: '#fff1e6', juice: '#d3203f' }, cooking: 'The tips catch. That is the best part.' },
  genes: { toast: [0.55, 1, 0.75, 'Toasted', 'tips'], arms: [4, 9, 6, 'Peaks', 'shape'], spread: [0.1, 1], run: [0.1, 0.4], signal: [0.1, 0.3], restless: [0, 0.25], shy: [0.2, 0.8] },
})
food('sodabulb', 'Soda bulbs', sodaBulb, ['lungs', 'traps', 'drift', 'coral'], { what: 'capsule', inside: 'bubbling', noun: 'Soda', group: 'fruit' }, {
  poster: 101, echo: 'lungs, coral and pitcher plants', height: [0.6, 2.2], nouns: ['soda', 'fizz', 'bottle', 'bubble', 'seltzer'], flesh: { wood: 'citrus', heart: 'pool' },
  about: 'It holds its breath, dissolved, in lungs of its own glass, blown from sand it drank. Shake it and it all comes out at once, seeds first. It is always a little surprised by the bang.',
  pantry: { kind: 'fruit', taste: { sweet: 0.9, sour: 0.5, glint: 0.7 }, texture: 'popping', scent: 'orange peel and cold tin', heat: -0.4, poison: 0, colours: { skin: '#59d8c9', flesh: '#ffb21e', juice: '#ff5a4a' }, cutting: 'It hisses, and wets everyone.', cooking: 'It goes flat, and is sorry.' },
  genes: { jelly: [0.6, 0.75], arms: [4, 8, 6, 'Bulbs', 'shape'], spread: [0.1, 1], run: [0.4, 0.9], signal: [0.2, 0.5], throb: [0.05, 0.3], restless: [0.1, 0.5], shy: [0.3, 1] },
})
