// List j, second half. Not in src/families/index.js yet: it is still being tuned.
import { pace, remake } from './remake-j.js'
import * as D from '../parts/remake-j-4.js'
import * as E from '../parts/remake-j-5.js'
import * as F from '../parts/remake-j-6.js'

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
