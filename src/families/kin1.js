// Families of team kin1: Earth trees grown again by the kin engine, each with an alien twin of its own anatomy. See docs/KIN.md.
// kin1(species, words, twin) takes the species' numbers from src/kin/species.js and its alien anatomy from src/parts/kin1*.js.
import { kin1 } from '../parts/kin1.js'
import { acorns, aerialRoot, beadPod, cistern, coins, figs, fins, hand, kapokHang, kapokShoot, plums, polyp, rain, ribbons, rosette, samaras, scrolls, sinew, sponge, strangler, tassels, windfall } from '../parts/kin1-woods.js'
import { bells, fireTubes, flames, lampCup, puff, scabbard, seedCone, sparks, truss } from '../parts/kin1-blooms.js'

kin1('Japanese Maple', {
  name: 'Handmaples', nouns: ['hand', 'palm', 'grasp', 'tier', 'ember'],
  about: 'Low, layered tiers of red palmate leaves on a crooked, fine-boned frame, as a maple grows in a temple garden. Further gone, every leaf becomes a hand: the web between its lobes draws back, the fingers lengthen and curl at lit tips, and they feel the air by themselves.',
  genes: { restless: [0.7, 1.6], shy: [0.4, 1.5], breath: [0, 0.4], run: [0, 0.7], signal: [0.2, 0.6] },
}, { organ: hand, swap: [0.1, 0.65] })

kin1('Andean Polylepis', {
  name: 'Scrollwoods', nouns: ['scroll', 'parchment', 'flake', 'rosette', 'tinder'],
  about: 'A gnarled, many-stemmed little tree of the high Andes, its red bark peeling in layer on layer of paper, small leaflets crowded at the twig ends. Further gone, the layers lift off as translucent scrolls lit along their edges, and the leaflets close into fleshy rosettes with lit hearts.',
  genes: { breath: [0.1, 0.5], run: [0.3, 0.9], signal: [0.1, 0.4], restless: [0, 0.4] },
}, { organ: rosette, extra: scrolls, bend: 0.55 })

kin1('Black Alder', {
  name: 'Tasselalders', nouns: ['tassel', 'catkin', 'alder', 'fringe', 'lantern'],
  about: 'A dark, conical tree of riverbanks with round leaves, hanging catkins and little woody cones. Further gone, the catkins lengthen into tassels of scales lit in their seams that swing at the slightest air, and the cones turn to glass with their seeds alight.',
  genes: { restless: [0.2, 0.8], dots: [0.4, 1], signal: [0.3, 0.9] },
}, { organ: tassels })

kin1('Cork Oak', {
  name: 'Spongeoaks', nouns: ['sponge', 'pore', 'cork', 'pearl', 'honeycomb'],
  about: 'A gnarled, low evergreen oak whose trunk wears a thick coat of cork, stripped red at the foot where the harvest was taken. Further gone, the cork becomes a living sponge with every pore lit from within, and the shaggy acorn cups hold pearls ringed with lit nubs.',
  genes: { breath: [0.3, 0.9], throb: [0, 0.4], tempo: [0.1, 0.3] },
}, { organ: acorns, wood: sponge, swap: [0.15, 0.8], sprays: 200 })

kin1('European Hornbeam', {
  name: 'Sinewbeams', nouns: ['sinew', 'cord', 'muscle', 'wing', 'chain'],
  about: 'A dense, upright tree whose grey trunk is fluted like flexed muscle, hung with clusters of three-lobed winged bracts. Further gone, the trunk is what it always looked like, cords of sinew twisting round a lit core, and the bracts hang in long chains of glassy wings.',
  genes: { breath: [0.4, 1], throb: [0, 0.5], tempo: [0.1, 0.35], run: [0, 0.6] },
}, { organ: samaras, wood: sinew })

kin1('Ghaf Tree', {
  name: 'Rainveils', nouns: ['veil', 'rain', 'thread', 'weeper', 'drop'],
  about: 'A tough desert tree with a weeping crown of feathery leaves and long thin pods. Further gone, its weeping shoots run down as threads like rain, each ending in a lit drop that never falls, and the pods hang as strings of glowing seeds.',
  genes: { restless: [0.4, 1.1], dots: [0.4, 1], signal: [0.2, 0.7] },
}, { organ: rain, hang: beadPod })

kin1('Grandidier’s Baobab', {
  name: 'Pillarwells', nouns: ['pillar', 'well', 'cistern', 'column', 'font'],
  about: 'A smooth, colossal column of a trunk with a flat crown of short limbs on top, like a tree planted upside down. Further gone, the column becomes a cistern, a netted wall round a column of lit water, and every twig ends in a small cup ringed with arms that open to the sky.',
  genes: { run: [0.5, 1], signal: [0.2, 0.6], breath: [0.2, 0.6] },
}, { organ: polyp, wood: cistern, sprays: 180 })

kin1('Kapok', {
  name: 'Finwalls', nouns: ['fin', 'sail', 'floss', 'wall', 'giant'],
  about: 'A rainforest giant: a straight, thorny trunk rising out of plank buttresses to a flat crown in tiers, hung with pods that burst into floss. Further gone, the buttresses rise into fins of living membrane veined with light, the thorns glow at their tips, and the pods pour floss that streams in the air.',
  genes: { run: [0.2, 0.8], wave: [0, 0.5], restless: [0, 0.5] },
}, { organ: kapokShoot, wood: fins, hang: kapokHang, swap: [0.15, 0.8] })

kin1('Marula', {
  name: 'Brewplums', nouns: ['plum', 'brew', 'sac', 'lantern', 'cask'],
  about: 'A broad savanna tree with grey plated bark and compound leaves, its yellow plums dropping in their thousands. Further gone, the plums swell into sacs with their stones alight, and the windfall lies glowing in the grass round the trunk as it ferments.',
  genes: { breath: [0.2, 0.6], throb: [0.1, 0.6], tempo: [0.15, 0.4], spark: [0, 0.6] },
}, { organ: plums, extra: windfall, swap: [0.1, 0.7] })

kin1('Moreton Bay Fig', {
  name: 'Tanglefigs', nouns: ['tangle', 'strangler', 'net', 'fig', 'root'],
  about: 'A vast, spreading fig on buttressed roots, its trunk wrapped in the roots of its own past. Further gone, the roots fuse into a net lit in its seams, aerial roots drop from every limb to stand as props or hang with lit tips, and the figs turn clear with their seeds alight.',
  genes: { run: [0.3, 0.9], signal: [-0.6, -0.15], restless: [0, 0.4] },
}, { organ: figs, wood: strangler, hang: aerialRoot, swap: [0.12, 0.75], sprays: 220 })

kin1('Mountain Birch', {
  name: 'Ribbonbirches', nouns: ['ribbon', 'birch', 'coin', 'streamer', 'paper'],
  about: 'A crooked, many-stemmed birch of the tree line, white-barked and bent by snow, its small round leaves shivering. Further gone, the paper bark peels in long ribbons lit along their edges, and the leaves turn to clear coins on hair-thin stalks that tremble and wink.',
  genes: { spark: [0.4, 1], restless: [0.3, 0.9], signal: [0.3, 0.9] },
}, { organ: coins, extra: ribbons })

kin1('Cherry Bloom', {
  name: 'Bellcherries', nouns: ['bell', 'blossom', 'chime', 'jelly', 'petal'],
  about: 'A spreading, vase-shaped tree that covers itself in pink blossom before its leaves come. Further gone, the petals of each blossom fuse into a translucent bell that hangs from its stalk, trails lit filaments and beats like a jellyfish.',
  genes: { beat: [0.4, 0.9], tempo: [0.2, 0.5], spark: [0, 0.5] },
}, { organ: bells, base: 0.6, swap: [0.1, 0.7], sprays: 220 })

kin1('Chilean Firebush', {
  name: 'Flamewicks', nouns: ['wick', 'flame', 'tube', 'torch', 'brand'],
  about: 'A slender evergreen of the southern cloud forests that bursts into clusters of scarlet tubular flowers, each splitting into curled lobes. Further gone, the tubes stretch and curve like tube worms, their lobes spread into lit collars, and a lit style stands out of every mouth.',
  genes: { restless: [0.3, 0.9], run: [0.4, 1], signal: [0.3, 0.8] },
}, { organ: fireTubes, base: 0.4, sprays: 220 })

kin1('Himalayan Rhododendron', {
  name: 'Trusshearts', nouns: ['truss', 'heart', 'bell', 'lamp', 'cluster'],
  about: 'A gnarled mountain tree with leathery leaves in whorls and dense trusses of blood-red bells at every branch end. Further gone, the trusses swell into balls of clear trumpets lit in their throats, which open and close together with each beat.',
  genes: { throb: [0.3, 0.8], tempo: [0.2, 0.5], beat: [0.2, 0.6] },
}, { organ: truss, base: 0.4, sprays: 150 })

kin1('Southern Magnolia', {
  name: 'Lampcups', nouns: ['lamp', 'cup', 'chalice', 'wax', 'glow'],
  about: 'A dense, glossy evergreen with great creamy cup flowers and seed cones that dangle red seeds on threads. Further gone, each flower is a lamp, its petals clear and lit from the base round a glowing cone, and the seeds hang like drops of light.',
  genes: { breath: [0.2, 0.6], ring: [0.3, 0.9], signal: [0.1, 0.4] },
}, { organ: lampCup, base: 0.15, share: 0.4, hang: seedCone })

kin1('Royal Poinciana', {
  name: 'Flametops', nouns: ['flame', 'canopy', 'torch', 'scabbard', 'blaze'],
  about: 'A wide, flat umbrella of feathery leaves set ablaze with scarlet flowers, one petal of each streaked gold, and long dark pods hanging below. Further gone, the petals ruffle and clear, the stamens curl like arms, and the pods hang like scabbards with seams of light.',
  genes: { wave: [0.3, 0.9], ring: [0.2, 0.7], restless: [0.2, 0.7] },
}, { organ: flames, base: 0.35, hang: scabbard, sprays: 200 })

kin1('Blue Palo Verde', {
  name: 'Sparkbarks', nouns: ['spark', 'glimmer', 'wire', 'flare', 'needle'],
  about: 'A desert tree whose green bark does the work of its few tiny leaves, smothered in spring in small yellow flowers. Further gone, the bark turns clear over lit vessels, the leaves fall away, and every flower becomes a burst of lit pins that wink on and off.',
  genes: { spark: [0.5, 1], run: [0.5, 1], signal: [0.3, 0.9] },
}, { organ: sparks, base: 0.5, sprays: 220, bark: (ctx, K) => K.A > 0.3 ? 3 : 0 }) // 3: the engine's glass bark

kin1('Persian Silk Tree', {
  name: 'Puffsilks', nouns: ['puff', 'silk', 'plume', 'whisk', 'tassel'],
  about: 'A low, flat-topped tree of fern-fine leaves that fold at night, crowned in summer with pink powder puffs. Further gone, the puffs lengthen into heads of arching filaments lit at the tips, which sway like an anemone\'s arms and flinch from a touch.',
  genes: { restless: [0.6, 1.4], shy: [0.6, 1.6], wave: [0.2, 0.8] },
}, { organ: puff, base: 0.35, sprays: 220 })
