// Plants that are food: they grow noodles, eggs, bread and cheese, each for a reason of its own. The bodies are src/parts/food-1.js and on,
// what they are made with src/parts/food-kit.js, what is inside when one is picked and cut src/parts/food-insides.js.
// Every family has four forms or more, dealt out by seed (turns: 'forms'), so that neighbours never share an outline; genome.form names one.
// late: they came after seeds were being shared, so a bare seed or a world's own draw never lands on them (see registry.js).
import { defineFamily } from './registry.js'
import { breadPuff, candyFloss, eggClutch, noodleVine } from '../parts/food-1.js'
import { iceCream, popcornBush, sausageGourd, sushiReed } from '../parts/food-2.js'
import { cheeseWheel, doughnutFungus, dumplingBud, pancakeLichen } from '../parts/food-wild.js'

/** Nothing else grows on food. */
const BARE = { fruit: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], bubbly: [0, 0], wet: [0, 0], iridescence: [0, 0], beat: [0, 0], breath: [0, 0], keeps: [1, 1] }
export const food = (id, name, build, forms, bears, o) => defineFamily({ id, name, habitat: 'kitchen', late: true, ownMatter: true, turns: 'forms', skins: { plain: 1 }, form: Object.fromEntries(forms.map(f => [f, 1])), bears: { own: true, seeds: 'none', ...bears }, ...o, genes: { ...BARE, goo: [0.6, 0.75], ...o.genes }, build })

food('noodlevine', 'Noodle vines', noodleVine, ['nest', 'curtain', 'fork', 'worms'], { own: false, what: 'bud', inside: 'helix', noun: 'Noodles', group: 'grain' }, {
  poster: 101, echo: 'dodder and spaghetti squash', height: [0.9, 3], nouns: ['noodle', 'vermicelli', 'tangle', 'tagliatelle', 'ravel'], flesh: { wood: 'maze', heart: 'coil' },
  about: 'It has no leaves: it drinks light through hundreds of soft threads, and keeps them supple in a sauce of its own. They hang from a bough to dry, wind themselves on a fork, pile up in a leaf where two sticks lift them, or live in the ground and stand up to see who is there.',
  pantry: { kind: 'grain', taste: { umami: 0.8, sweet: 0.35, salt: 0.5 }, texture: 'elastic', scent: 'wheat and warm broth', heat: 0.4, poison: 0, colours: { skin: '#f3d27c', flesh: '#ffe9b0', juice: '#e39a3a' }, cooking: 'It softens in three minutes and lets go of its knots.' },
  genes: { noodle: [0.75, 1.4, 1, 'Thickness', 'shape'], fullness: [0.7, 1.25, 1, 'How many', 'shape'], arms: [1, 5, 3, 'Forks', 'shape'], spread: [0.1, 1], restless: [0.7, 1.6], run: [0.2, 0.6], signal: [0.2, 0.5], shy: [0.3, 1.2], coil: [0.2, 0.7] },
})
food('candyfloss', 'Candyfloss canes', candyFloss, ['cone', 'orchard', 'helter', 'thunderhead'], { own: false, what: 'head', inside: 'gleba', noun: 'Floss', group: 'seed head' }, {
  poster: 102, echo: 'cotton, cattails and spun sugar', height: [1, 4], nouns: ['floss', 'cane', 'spun', 'candycloud', 'whisp'], flesh: { wood: 'nautilus', heart: 'star' },
  about: 'The cane pumps hot sap to its tip and lets the wind spin it. The threads are its net: they catch the pollen that drifts by, and rain washes it down to the roots, sweet.',
  pantry: { kind: 'flower', taste: { sweet: 1, sour: 0.2, echo: 0.3 }, texture: 'foamy', scent: 'burnt sugar and a fairground', heat: 0, poison: 0, colours: { skin: '#ffb3d6', flesh: '#ffd9ec', juice: '#ff6fae' }, cooking: 'It vanishes, and leaves a drop of syrup.' },
  genes: { fullness: [0.85, 1.25, 1, 'Fullness', 'tips'], arms: [3, 8, 5, 'Canes', 'shape'], spread: [0.1, 1], run: [0.3, 0.8], signal: [0.2, 0.5], spark: [0.2, 0.6], restless: [0.1, 0.4], shy: [0.3, 1] },
})
food('eggclutch', 'Egg clutches', eggClutch, ['cups', 'nest', 'spiral', 'fried'], { what: 'eggs', inside: 'yolk', noun: 'Egg', group: 'eggs' }, {
  poster: 102, echo: 'eggs, and cup fungi', height: [0.5, 1.9], nouns: ['clutch', 'egg', 'yolk', 'brood', 'cooper'], flesh: { wood: 'agate', heart: 'pool' },
  about: 'It lays. No two shells of a clutch are alike, so that no thief can learn them all. Some have opened, the yolk still lit by what it was going to be; and where the sun is strong enough the leaves fry them where they lie.',
  pantry: { kind: 'egg', taste: { umami: 0.9, salt: 0.35, glint: 0.2 }, texture: 'creamy', scent: 'butter in a hot pan', heat: 0.1, poison: 0, colours: { skin: '#eadfce', flesh: '#fbf6ea', juice: '#ff9a1a' }, cooking: 'The white sets and the light stays on in the yolk.' },
  genes: { arms: [4, 9, 6, 'Eggs', 'shape'], spread: [0.1, 1], tipSize: [0.85, 1.2], run: [0.3, 0.8], signal: [0.15, 0.4], throb: [0, 0.3], restless: [0, 0.2], shy: [0.2, 0.8] },
})
food('breadpuff', 'Bread puffs', breadPuff, ['boule', 'sheaf', 'plait', 'buns'], { what: 'tuber', inside: 'crumb', noun: 'Loaf', group: 'grain' }, {
  poster: 103, echo: 'puffballs, and a baker’s window', height: [0.5, 1.8], nouns: ['loaf', 'crust', 'boule', 'crumb', 'bun'], flesh: { wood: 'comb', heart: 'well' },
  about: 'It eats starch and breathes out gas, and by morning it has risen. By noon the sun has baked it: the crust splits along its scores and steam comes out with the spores. What the birds leave, it sows.',
  pantry: { kind: 'mushroom', taste: { umami: 0.5, sweet: 0.4, salt: 0.3 }, texture: 'crumbly', scent: 'a bakery before dawn', heat: 0.35, poison: 0, colours: { skin: '#c1732a', flesh: '#f3dcae', juice: '#f7e2b4' }, cooking: 'It toasts, and sings a little as it cools.' },
  genes: { gauze: [0.95, 1], goo: [0, 0], rise: [0.8, 1.3, 1, 'Rise', 'shape'], arms: [3, 8, 5, 'Loaves', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.3], breath: [0.05, 0.25], restless: [0.1, 0.3], shy: [0.1, 0.6] },
})
food('cheesewheel', 'Cheese wheels', cheeseWheel, ['lungs', 'sponge', 'bloom', 'helix'], { what: 'spores', inside: 'caves', noun: 'Cheese', group: 'spores' }, {
  poster: 104, echo: 'sponges and bracket fungi, and a dairy cellar', height: [0.5, 2.2], nouns: ['wheel', 'truckle', 'rind', 'round', 'wedge'], flesh: { wood: 'comb', heart: 'well' },
  about: 'It breathes with its whole rind. The caves are its lungs: air goes in cold and comes out ripe, and small lamps on stalks keep them clean. Now and then it opens and lets something take a wedge, which is how it is carried away and planted.',
  pantry: { kind: 'mushroom', taste: { umami: 1, salt: 0.6, bitter: 0.2 }, texture: 'waxy', scent: 'a cellar with the door open', heat: 0, poison: 0, colours: { skin: '#c4702a', flesh: '#ffd069', juice: '#ef9a2a' }, cooking: 'It melts in one long pull.' },
  genes: { caves: [0.2, 1, 0.6, 'Caves', 'shape'], veins2: [0, 1, 0.4, 'Blue veins', 'shape'], arms: [3, 8, 5, 'Wheels', 'shape'], spread: [0.1, 1], run: [0.3, 0.8], signal: [0.1, 0.35], restless: [0, 0.2], shy: [0, 0.5] },
})
food('dumplingbud', 'Dumpling buds', dumplingBud, ['throats', 'clones', 'drift', 'ribs'], { what: 'bud', inside: 'filling', noun: 'Dumpling', group: 'cuttings' }, {
  poster: 104, echo: 'pitcher plants and budding cacti', height: [0.6, 2.4], nouns: ['dumpling', 'parcel', 'bao', 'purse', 'pleat'], flesh: { wood: 'citrus', heart: 'lotus' },
  about: 'It buds, and every bud buds again, each folded shut round a hot supper of seeds. Some it holds up in ribbed throats, to be seen. A finder eats the supper and drops the twist, and the twist takes root.',
  pantry: { kind: 'vegetable', taste: { umami: 0.9, salt: 0.4, sour: 0.2 }, texture: 'juicy', scent: 'ginger and steam', heat: 0.6, poison: 0, colours: { skin: '#f7ecd6', flesh: '#e8815a', juice: '#e9a03a' }, cutting: 'It gives a sigh, and the broth runs out.', cooking: 'It has cooked itself. Eat it.' },
  genes: { gauze: [0.95, 1], plump: [0, 1, 0.5, 'Plumpness', 'tips'], arms: [4, 10, 7, 'Buds', 'shape'], spread: [0.1, 1], run: [0.3, 0.7], signal: [0.15, 0.4], throb: [0.05, 0.3], restless: [0.1, 0.4], shy: [0.3, 1], shut: [0.1, 0.4] },
})
food('sushireed', 'Sushi reeds', sushiReed, ['reed', 'cones', 'fallen', 'fingers'], { what: 'stalk', inside: 'roll', noun: 'Roll', group: 'vegetable' }, {
  poster: 103, echo: 'horsetails, rice, and a good knife', height: [0.6, 2.6], nouns: ['roll', 'maki', 'reed', 'segment', 'bento'], flesh: { wood: 'citrus', heart: 'star' },
  about: 'A reed that packs its grain in a skin of dried sea leaf, with a picture running through it from root to tip. The picture is how its fish know it. When a joint is ripe it slides apart by itself, a slice for each.',
  pantry: { kind: 'vegetable', taste: { umami: 0.8, salt: 0.6, sour: 0.35, glint: 0.3 }, texture: 'grainy', scent: 'cold sea and clean rice', heat: -0.25, poison: 0, colours: { skin: '#17332a', flesh: '#f8f4e8', juice: '#ff7d4f' }, cutting: 'It slides apart where it always meant to.', cooking: 'Better not.' },
  genes: { girth2: [0, 1, 0.5, 'Girth', 'shape'], arms: [3, 8, 5, 'Reeds', 'shape'], spread: [0.1, 1], run: [0.3, 0.8], signal: [0.15, 0.4], restless: [0, 0.3], shy: [0.2, 0.8] },
})
food('popcornbush', 'Popcorn bushes', popcornBush, ['bush', 'cob', 'burst', 'globes'], { what: 'grain', inside: 'puff', noun: 'Popcorn', group: 'grain' }, {
  poster: 102, echo: 'maize, and squirting cucumbers', height: [0.6, 2.2], nouns: ['popcorn', 'kernel', 'poppet', 'cob', 'pop'], flesh: { wood: 'comb', heart: 'geode' },
  about: 'Its seeds are small boilers. On a hot day they go off one after another, turn inside out and jump, buttered, as far as they can. The gold ones have not gone yet.',
  pantry: { kind: 'grain', taste: { salt: 0.7, umami: 0.5, sweet: 0.4 }, texture: 'crumbly', scent: 'hot butter and a dark cinema', heat: 0.35, poison: 0, colours: { skin: '#fff3d6', flesh: '#fff8e6', juice: '#ffcf52' }, cooking: 'What had not popped, pops.' },
  genes: { popped: [0.55, 0.95, 0.8, 'Popped', 'tips'], arms: [4, 10, 7, 'Boughs', 'shape'], spread: [0.1, 1], spark: [0.5, 1], run: [0.1, 0.4], signal: [0.3, 0.7], restless: [0.2, 0.6], throb: [0, 0.3], shy: [0.4, 1.2], snap: [0.8, 1] },
})
food('icecreamcone', 'Ice-cream cones', iceCream, ['scoops', 'soft', 'sundae', 'lollies'], { what: 'capsule', inside: 'ripple', noun: 'Scoop', group: 'fruit' }, {
  poster: 101, echo: 'snowdrops, and pine cones', height: [0.5, 1.9], nouns: ['scoop', 'cone', 'gelato', 'sorbet', 'wafer'], flesh: { wood: 'nautilus', heart: 'pool' },
  about: 'It keeps a winter of its own in every cone, a scoop for each cold night. Moths come for the frost and leave with the pollen; what they do not finish the sun does, and the drips sow it.',
  pantry: { kind: 'fruit', taste: { sweet: 1, sour: 0.25, glint: 0.6 }, texture: 'creamy', scent: 'snow and vanilla', heat: -0.85, poison: 0, colours: { skin: '#ffc4d2', flesh: '#fff3dc', juice: '#a3123a' }, cooking: 'It is a puddle now. It was worth a try.' },
  genes: { goo: [0.6, 0.75], twist2: [0, 1, 0.5, 'Two flavours', 'tips'], arms: [2, 6, 4, 'Cones', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.3], restless: [0, 0.3], shy: [0.2, 0.8] },
})
food('sausagegourd', 'Sausage gourds', sausageGourd, ['garland', 'coil', 'bunch', 'log'], { what: 'squash', inside: 'marbled', noun: 'Gourd', group: 'vegetable' }, {
  poster: 104, echo: 'the African sausage tree, and a smokehouse', height: [0.6, 2.4], nouns: ['gourd', 'link', 'banger', 'salami', 'string'], flesh: { wood: 'agate', heart: 'star' },
  about: 'A gourd with flesh like flesh, marbled with seeds and a lit star down the middle. The vine ties it off in links as it grows, one for each full moon, and smokes them over its own dry leaves.',
  pantry: { kind: 'vegetable', taste: { umami: 1, salt: 0.6, hum: 0.3 }, texture: 'juicy', scent: 'wood smoke and fennel', heat: 0.3, poison: 0, colours: { skin: '#8f2a10', flesh: '#cf4030', juice: '#ffb27a' }, cutting: 'The skin snaps, and there is a star in it.', cooking: 'It spits, splits and browns.' },
  genes: { gauze: [0.9, 1], plump: [0, 1, 0.5, 'Plumpness', 'tips'], sear: [0.2, 1, 0.6, 'Seared', 'tips'], arms: [4, 9, 6, 'Links', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [0.1, 0.3], restless: [0.1, 0.5], shy: [0.2, 0.8] },
})
food('doughnutfungus', 'Doughnut fungi', doughnutFungus, ['budding', 'hydra', 'dome', 'orbit'], { own: false, what: 'bud', inside: 'jam', noun: 'Ring', group: 'spores' }, {
  poster: 104, echo: 'fairy rings and budding yeast', height: [0.5, 2], nouns: ['ring', 'glaze', 'hoop', 'quoit', 'torus'], flesh: { wood: 'rings', heart: 'pool' },
  about: 'Rings that bud from rings, each born through the one before. It sweats a glaze against the rain, and its spores are the sprinkles: they stick to whoever takes the first bite. No two agree where the plant begins.',
  pantry: { kind: 'mushroom', taste: { sweet: 1, umami: 0.2, sour: 0.3 }, texture: 'foamy', scent: 'warm sugar', heat: 0.2, poison: 0, colours: { skin: '#ff9ac2', flesh: '#f8dfae', juice: '#c3102f' }, cooking: 'The glaze runs and the hole closes.' },
  genes: { sprinkles: [0.4, 1.4, 1, 'Sprinkles', 'cover'], arms: [4, 9, 6, 'Rings', 'shape'], spread: [0.1, 1], ring: [0.4, 1], run: [0.1, 0.5], signal: [0.2, 0.5], restless: [0, 0.2], shy: [0.1, 0.6] },
})
food('pancakelichen', 'Pancake lichens', pancakeLichen, ['pour', 'tongues', 'rose', 'swarm'], { what: 'spores', inside: 'crumb', noun: 'Pancake', group: 'spores' }, {
  poster: 102, echo: 'shield lichens and cabbage roses', height: [0.4, 1.7], nouns: ['pancake', 'griddle', 'stack', 'crepe', 'flapjack'], flesh: { wood: 'rings', heart: 'pool' },
  about: 'A lichen with a hot organ of its own. Batter wells up over it, sets, browns and is pushed out as a tongue, a petal or a kite, and does the breathing until something eats it. The syrup is what it could not use.',
  pantry: { kind: 'mushroom', taste: { sweet: 0.9, umami: 0.3, bitter: 0.15 }, texture: 'layered', scent: 'Sunday, and butter', heat: 0.35, poison: 0, colours: { skin: '#c98436', flesh: '#f3dcae', juice: '#d9831a' }, cooking: 'It browns on one side. Turn it.' },
  genes: { goo: [0.7, 0.85], arms: [4, 9, 6, 'Rounds', 'shape'], spread: [0.1, 1], run: [0.2, 0.6], signal: [-0.4, -0.12], restless: [0.1, 0.3], shy: [0.1, 0.6] },
})
