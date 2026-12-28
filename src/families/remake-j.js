// List j: twenty-four more drawn again, chosen at phone size for looking like an Earth plant, like something made, or like nothing much (docs: src/families/editions.js).
// All of them flesh: grown, wet, uneven, rooted or adrift, and no animals. Same ids, names and colours. Builds: src/parts/remake-j-*.js on remake-i-flesh.js.
import { remake as again } from './editions.js'
import * as A from '../parts/remake-j-1.js'
import * as B from '../parts/remake-j-2.js'
import * as C from '../parts/remake-j-3.js'
import * as D from '../parts/remake-j-4.js'
import * as E from '../parts/remake-j-5.js'
import * as F from '../parts/remake-j-6.js'

const calm = { fruit: [0, 0], thorns: [0, 0], plating: [0, 0], crystal: [0, 0], bubbly: [0, 0], molten: [0, 0], wet: [0, 0], frost: [0, 0], beat: [0, 0], throb: [0, 0], breath: [0, 0], run: [0.4, 0.9], signal: [0.4, 0.9], train: [1.5, 3], spark: [0.2, 0.6], ring: [0, 0.4], restless: [0.4, 1], shy: [0.3, 1] }
const remake = (id, over) => again(id, { ...over, genes: { ...calm, ...over.genes } }), pace = (a, b) => [a, b, (a + b) / 2, 'Pace of its folding', 'move']

remake('fleeceboll', { echo: 'dough that found the lid', about: 'Something soft that keeps rising, in a net of tight cords that does not. It comes through every mesh, pale and downy and a little warm, and the cords grow with it, never quite fast enough.',
  poster: 108, build: A.fleeceboll, height: [0.9, 2.4], genes: { hyper: pace(0.3, 0.6), meshes: [3.6, 5.4, 4.5, 'Meshes', 'shape'] } })
remake('cherrybush', { echo: 'nothing: a vessel that swallowed a necklace', about: 'One clear vessel, looped about itself until it stood up, swollen wherever a cherry is. They go round and round in it, and nobody has seen one arrive. Knuckles of root have hold of it where it hangs lowest.',
  poster: 108, build: A.cherrybush, height: [1, 2.8], genes: { hyper: pace(0.3, 0.6), cherries: [12, 19, 15, 'Cherries', 'shape'] } })
remake('jewelrind', { echo: 'a full house, from the stage', about: 'A rind as thick as an arm, round rooms that opened by themselves. In every room the walls have come out in seeds, wet and lit, all leaning inwards, as if somebody in the middle were talking.',
  poster: 111, build: A.jewelrind, height: [1.2, 3.2], genes: { hyper: pace(0.25, 0.5), rooms: [5, 9, 7, 'Rooms', 'shape'] } })
remake('glimmercane', { echo: 'the northern lights', about: 'Northern lights that took root. A curtain of thin flesh hangs upwards in folds, brighter and brighter to its hem, and rays run up through it as if somebody walked behind with a lamp.',
  poster: 109, build: A.glimmercane, height: [1, 2.8], genes: { hyper: pace(0.3, 0.6), folds: [2.6, 4.4, 3.4, 'Folds', 'shape'] } })
remake('runnerberry', { echo: 'aspic, and rivers from the air', about: 'A hill of clear jelly, and the veins that hold it together. They run down it, forking, and on over the ground to see what there is. Berries hang in the jelly, each on a thread of its own.',
  poster: 103, build: B.runnerberry, height: [0.5, 1.4], genes: { hyper: pace(0.35, 0.7), veins: [4, 7, 5, 'Veins', 'shape'] } })
remake('rufflehead', { echo: 'a long thought in a small room', about: 'A skin with one edge, and the edge will not stop growing. It doubles back and doubles back on itself, and there is light down between the folds, where it began.',
  poster: 108, build: B.rufflehead, height: [0.6, 1.8], genes: { hyper: pace(0.35, 0.7), ruffles: [4, 6, 5, 'Ruffles', 'shape'] } })
remake('tuberlode', { echo: 'yeast, under a glass', about: 'It buds, and the buds bud. Every knob is a smaller one of the last, joined at the neck, and the smallest are the ones awake. When one drops off it begins again where it fell.',
  poster: 111, build: B.tuberlode, height: [0.7, 2], genes: { hyper: pace(0.3, 0.6), buds: [5, 8, 6, 'Buds to a knob', 'shape'] } })
remake('bulbdrift', { echo: 'nothing: a wreath that breathes in', about: 'Bladders of a dozen sizes on one wet vine, none of them quite like the next, with something lit asleep in each. It drifts where the air does, and winds its tendrils tighter when there is nothing to hold.',
  poster: 103, build: B.bulbdrift, height: [0.8, 2], genes: { hyper: pace(0.3, 0.6), bladders: [10, 16, 13, 'Bladders', 'shape'], hover: [0.45, 0.9], roam: [0.2, 0.5] } })
remake('vaultpad', { echo: 'nothing: a pond on stilts of its own', about: 'Horns came up through a skin and took it with them. It hangs between them, veined and wet, and rain has made a pond of it. There is a light in the pond, and a drip where the skin is thinnest.',
  poster: 107, build: C.vaultpad, height: [0.8, 2.2], genes: { hyper: pace(0.3, 0.6), horns: [4, 7, 5, 'Horns', 'shape'] } })
remake('bmsargassum', { echo: 'flies in amber, if they had minded less', about: 'A small tree of nerves that bled amber until it was standing in it. The amber is still soft. Bubbles go up through it, very slowly, and the nerves light one after another as they pass.',
  poster: 102, build: C.bmsargassum, height: [0.9, 2.4], genes: { hyper: pace(0.3, 0.6), boughs: [2, 4, 3, 'Boughs to a fork', 'shape'] } })
remake('bmironjaw', { echo: 'a loaf torn in two', about: 'One body of something like soft metal, that parted along a crooked seam and has been trying ever since to remember how it fitted. It comes almost together, and opens again. Wet threads still go across.',
  poster: 107, build: C.bmironjaw, height: [0.7, 1.9], genes: { hyper: pace(0.35, 0.7), teeth: [1.6, 2.8, 2.2, 'Steps in the seam', 'shape'] } })
remake('bmscaletree', { echo: 'stockings that have slipped', about: 'A few trunks out of one foot. Each grows its new skin from the top and lets the old ones slip. They sag down it in folds, one under another, lit along the edge where each has come away. The newest is at the tip, wet, and still wound up.',
  poster: 107, build: C.bmscaletree, height: [2, 5], genes: { hyper: pace(0.25, 0.5), skins: [6, 10, 8, 'Skins', 'shape'] } })
remake('shellfan', { echo: 'surf, stopped by a noise', about: 'A wave that was about to break and took root instead. It leans over and rolls its lip under, and spray hangs off the lip on threads. Light runs up the back of it in streaks, as if there were still wind.',
  poster: 101, build: D.shellfan, height: [0.6, 2.4], genes: { hyper: pace(0.3, 0.6) } })
remake('teadaisy', { echo: 'a crowd that joined hands', about: 'Fat soft rings that grew through one another. Nothing fastens them; they hold because none can leave. Where two of them press together there is light, and every ring wears a small crown or two for show.',
  poster: 101, build: D.teadaisy, height: [0.6, 1.8], genes: { hyper: pace(0.35, 0.7), rings: [5, 8, 6, 'Rings', 'shape'] } })
remake('arilwood', { echo: 'nothing: a ball of string with a secret', about: 'One root, and it never forks. It went round and round a light until there was a nest, and the light has been tied to it from all sides ever since. Clear cups sit where the root turned hard, a lit seed in each.',
  poster: 101, build: D.arilwood, height: [2, 7], genes: { hyper: pace(0.25, 0.5), rounds: [4.2, 6.4, 5.2, 'Rounds', 'shape'], arils: [12, 26, 18, 'Arils', 'shape'] } })
remake('lanternreed', { echo: 'soap bubbles on a hair', about: 'A stalk with clear bladders grown round it, gathered tight where it goes in and where it comes out. Inside, on short strings, hang the parts it would rather you did not touch. They are all lit.',
  poster: 101, build: D.lanternreed, height: [1.4, 4.5], genes: { hyper: pace(0.3, 0.6), bladders: [4, 7, 5, 'Bladders', 'shape'] } })
remake('columnbloom', { echo: 'bone, from the inside', about: 'It grows as bone does, a strut wherever something pulled and nothing where nothing did. Below it is thick, above it is fine as thread. In the gaps the marrow has opened, soft and lit, and feels about for more to hold up.',
  poster: 101, build: E.columnbloom, height: [1.2, 3.6], genes: { hyper: pace(0.25, 0.5), knots: [26, 40, 33, 'Knots', 'shape'] } })
remake('inkpalm', { echo: 'a hand of cards, dealt by the wind', about: 'A bent keel with thick rays out of it, and a wet skin from every ray to the next. It lies on the wind and lets itself be turned. At the end of each ray something is awake.',
  poster: 101, build: E.inkpalm, height: [2.5, 9], genes: { hyper: pace(0.3, 0.6), rays: [6, 9, 7, 'Rays', 'shape'], hover: [0.45, 0.9], roam: [0.2, 0.5] } })
remake('caudextree', { echo: 'nothing: rain, kept by someone who worries', about: 'All it ever drank, in one clear bladder, and its roots have hold of that with everything they have. They come up out of the ground, twist, and go on over it, finer and finer. A bush of threads stands in the water with a drop of light on each.',
  poster: 101, build: E.caudextree, height: [1, 3.6], genes: { hyper: pace(0.3, 0.6), lobes: [4, 7, 5, 'Lobes', 'shape'] } })
remake('wooltuft', { echo: 'combs, never cleaned', about: 'Horns that comb the wind and keep what they catch. Floss hangs between them in veils and winds itself round them in knots, and there are seeds in it, lit, from plants that do not grow here.',
  poster: 101, build: E.wooltuft, height: [0.6, 1.8], genes: { hyper: pace(0.3, 0.6), threads: [70, 120, 95, 'Threads', 'shape'] } })
remake('waxbloom', { echo: 'a stone in a pond, that very moment', about: 'Something fell into it, long ago. The warm wax leapt up in a crown and threw out fingers with a drop on each, and it is still deciding whether to come down. The drops that let go have not got far.',
  poster: 101, build: F.waxbloom, height: [0.9, 2.6], genes: { hyper: pace(0.3, 0.6), drops: [8, 13, 10, 'Drops', 'shape'] } })
remake('sunwheel', { echo: 'the edge of the sun, in an eclipse', about: 'A small sun that took root. It throws loops of itself out on every side and they come back, all but a few, which have a drop of it at the end and have not decided. Warm to stand beside, not to touch.',
  poster: 101, build: F.sunwheel, height: [0.9, 3], genes: { hyper: pace(0.35, 0.7), loops: [9, 15, 12, 'Loops', 'shape'] } })
remake('runnerweed', { echo: 'a delta, from a great height', about: 'A river that stood up. The water is a sheet of clear jelly, and the streams go up in it, fork, and fork again until they are too fine to say. Where one ends there is a small lit lake.',
  poster: 101, build: F.runnerweed, height: [0.6, 1.8], genes: { hyper: pace(0.35, 0.7) } })
remake('lilytower', { echo: 'nothing: a stair that breathes', about: 'One long gill, wound round a tower from the foot to the tip, and open. There are fine wet bars across it, and behind them a cord with lamps on it, and the light goes up and down as it breathes.',
  poster: 101, build: F.lilytower, height: [1.2, 4], genes: { hyper: pace(0.25, 0.5), turns: [2.6, 4.4, 3.4, 'Turns of the gill', 'shape'] } })
