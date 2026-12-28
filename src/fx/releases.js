// Which plant gives off what. Decided from the plant itself: what it answers to on Earth (its tags), what it is made of (its matter
// genes), how old it is, and a few families named for what they do. Most plants give off nothing, or very little, so it matters
// when one does. A family may say it outright: defineFamily({ ..., releases: [{ kind: 'slime', amount: 0.6 }] }), or [] for nothing.
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'
import { FAMILY_TAGS } from '../earth/tags.js'
import { KINDS } from './kinds.js'

/** Tag -> what it lets go: 'kind amount @site', amount 0..1. No @site: the kind's own. A tag that is not here lets nothing go. */
const BY_TAG = {
  // Fungi. Spores fall from under a cap and are carried off; a puffball and a cup throw them; the rest dust them from their ends.
  'gilled-mushrooms': 'spores 0.7', 'parasol-mushrooms': 'spores 0.7', 'milkcaps': 'spores 0.5', 'oyster-mushrooms': 'spores 0.6', 'boletes': 'spores 0.5', 'chanterelles': 'spores 0.4', 'elfin-saddles': 'spores 0.3',
  'ink-caps': 'spores 0.4, slime 0.35 @drips', 'brackets': 'spores 0.6', 'tooth-fungi': 'spores 0.5', 'mycelium-fairy-rings': 'spores 0.4', 'coral-fungi': 'spores 0.35 @tips', 'cordyceps-clubs': 'spores 0.4 @tips', 'morels': 'spores 0.3 @tips',
  'puffballs': 'puff 0.9', 'earthstars': 'puff 0.8', 'pin-moulds': 'puff 0.7', 'cup-fungi': 'puff 0.5', 'rusts-smuts': 'dust 0.5', 'stinkhorns': 'slime 0.5 @drips, scent 0.5 @mouth', 'jelly-fungi': 'slime 0.35', 'slime-moulds': 'slime 0.35, spores 0.25 @tips', 'truffles': 'scent 0.4 @mouth',
  // Flowers: pollen from the heart while it is open. Orchids and arums keep theirs in lumps and call with scent instead; peas and violets keep theirs shut in.
  'daisies': 'pollen 0.45', 'lilies': 'pollen 0.55', 'tulips': 'pollen 0.4', 'poppies': 'pollen 0.55', 'irises': 'pollen 0.3', 'roses': 'pollen 0.35', 'umbels': 'pollen 0.35', 'spikes': 'pollen 0.3', 'proteas-bromeliads': 'pollen 0.4', 'hibiscus-mallows': 'pollen 0.5', 'daffodils-snowdrops': 'pollen 0.3', 'bell-flowers': 'pollen 0.3', 'trumpets': 'pollen 0.35, scent 0.2 @mouth', 'camellias-gardenias': 'pollen 0.25', 'rose-bushes': 'petals 0.25', 'flowering-shrubs': 'petals 0.25',
  'pompoms': 'pollen 0.3, fluff 0.35 @heads', 'orchids': 'scent 0.3 @mouth', 'arums-spaths': 'scent 0.45 @mouth', 'carrion-flowers': 'scent 0.7 @mouth, rot 0.3 @heart', 'water-lilies-lotuses': 'pollen 0.35', 'chamomile-tea-herbs': 'pollen 0.25', 'mint-basil-culinary': 'scent 0.2 @tips',
  // Trees: blossom falls, conifers and catkins smoke with pollen on a gust, keys spin down when they are ripe. Most trees: next to nothing.
  'flowering-trees': 'petals 0.6', 'fruit-nut-trees': 'petals 0.2', 'pines-spruces-firs': 'dust 0.45', 'cedars': 'dust 0.4', 'cypresses-redwoods': 'dust 0.35', 'araucarias-kauris': 'dust 0.2', 'larches': 'dust 0.3, seeds 0.15', 'yews-junipers': 'dust 0.35', 'birches-alders-poplars': 'dust 0.25, fluff 0.2 @tips', 'oaks-beeches': 'dust 0.12', 'maples-sycamores-ashes': 'seeds 0.6', 'rainforest-emergents': 'seeds 0.25', 'willows-weepers': 'fluff 0.2 @tips', 'acacias-savanna-trees': 'dust 0.15',
  // Grasses, ferns and mosses, on the wind.
  'meadow-grasses': 'dust 0.3', 'plume-saw-grasses': 'fluff 0.35 @tips', 'reeds-rushes-sedges': 'fluff 0.25 @tips', 'cotton-grasses': 'fluff 0.6 @tips', 'cotton-bolls': 'fluff 0.4 @heads', 'grains-cereals': 'dust 0.2', 'gliding-rolling-seeds': 'seeds 0.5', 'horsetails': 'dust 0.25',
  'woodland-ferns': 'dust 0.35 @underleaf', 'tree-ferns': 'dust 0.35 @underleaf', 'staghorn-epiphyte-ferns': 'dust 0.2 @underleaf', 'tongue-ribbon-ferns': 'dust 0.2 @underleaf', 'filmy-climbing-ferns': 'dust 0.15 @underleaf', 'whisk-adders-tongue-ferns': 'dust 0.25', 'clubmosses': 'dust 0.45', 'cushion-carpet-mosses': 'dust 0.2', 'peat-sphagnum-mosses': 'puff 0.3 @tips', 'land-hornworts': 'dust 0.2', 'liverworts': 'dust 0.12',
  // Hunters: scent off the rim and nectar on it while the trap is open. Sundews and butterworts are glue.
  'pitcher-plants': 'scent 0.7, nectar 0.6', 'snap-traps': 'scent 0.5, nectar 0.35', 'sundews': 'slime 0.45 @tips, scent 0.25 @tips', 'butterworts': 'slime 0.4', 'corkscrew-plants': 'scent 0.35 @mouth', 'bladderworts': 'bubbles 0.35', 'pits-lures': 'scent 0.55', 'lungers-jaws': 'scent 0.35',
  // Under water: weeds breathe out bubbles, reefs spawn, sponges smoke.
  'giant-kelps': 'bubbles 0.4 @tips, eggs 0.15 @tips', 'red-seaweeds': 'bubbles 0.2 @tips', 'green-seaweeds': 'bubbles 0.35 @tips', 'wracks-rockweeds': 'bubbles 0.25 @tips', 'sargassum-drifters': 'bubbles 0.25 @tips', 'underwater-pondweeds': 'bubbles 0.5 @tips', 'seagrasses': 'bubbles 0.45 @tips',
  'branching-corals': 'eggs 0.55, bubbles 0.12', 'brain-boulder-corals': 'eggs 0.55', 'plate-lettuce-corals': 'eggs 0.45, bubbles 0.1', 'sea-fans-whips': 'eggs 0.4', 'black-corals': 'eggs 0.35', 'mushroom-corals-zoanthids': 'eggs 0.4', 'sea-anemones': 'eggs 0.3, bubbles 0.12', 'sea-pens-sea-lilies': 'eggs 0.35', 'organ-pipe-tube-worms': 'milt 0.5', 'sponges': 'milt 0.6', 'plankton-blooms': 'bubbles 0.15', 'stalked-jellies-siphonophores': 'eggs 0.2',
}
/** Families that say more than their tags do: their own story. '' gives nothing whatever the tags say, '+' adds to the tags. */
const BY_NAME = {
  // Fire and stone.
  lavaspine: 'embers 0.8', magmalily: 'embers 0.6, pollen 0', slagvine: 'embers 0.45', pumiceball: 'embers 0.4', cosmagmavent: 'embers 0.9 @mouth, steam 0.3', coscaldera: 'embers 0.8, steam 0.25 @glow', meteorbloom: 'embers 0.45', sporeshell: 'embers 0.35', crownfire: 'embers 0.45 @tips, pollen 0.3', maple: 'embers 0.3 @tips, seeds 0.4', kinsiberianfir: 'embers 0.25 @tips, dust 0.3',
  geyserhorn: 'steam 0.9', basaltpipe: 'steam 0.6', cosbasaltchimney: 'steam 0.8', surpipeorgan: 'steam 0.35',
  // Cold.
  rimewood: 'glitter 0.7', cosfrostplume: 'glitter 0.7', coscryogeyser: 'glitter 0.6, steam 0.4', furfrostpelt: 'glitter 0.45', fursilklantern: 'glitter 0.3', coscometbloom: 'glitter 0.6', shardplant: 'glitter 0.35', crystalegg: 'glitter 0.3', prismbloom: 'glitter 0.25, pollen 0.2',
  // Charge.
  phylightning: 'arcs 0.8', phyplasmabush: 'arcs 0.9', phycoronatree: 'arcs 0.75', phyarcfern: 'arcs 0.7', ironfern: 'arcs 0.35', nerveplexus: 'arcs 0.4', ironbark: 'arcs 0.25', corkrush: 'arcs 0.2, fluff 0.15 @tips',
  // Wet.
  sacling: 'slime 0.55', beadweed: 'slime 0.2', surmercury: 'slime 0.45', bleedingheart: 'nectar 0.5 @drips', toothfall: 'spores 0.45, slime 0.35', sfnectarchalice: 'nectar 0.7, scent 0.4', suralembic: 'nectar 0.5 @drips', surretort: 'nectar 0.5 @drips', combtree: 'nectar 0.35 @drips', soapbloom: 'bubbles 0.45 @mouth', foambush: 'bubbles 0.25 @mouth', physoapcluster: 'bubbles 0.45 @mouth', sfslimevat: 'slime 0.7',
  // Throwers and drifters.
  sporecannon: 'puff 1', sporeshot: 'puff 0.8', sporemother: 'puff 1', sporenebuloid: 'spores 0.7 @mouth', kingoldenwattle: 'dust 0.8', sporeplume: 'dust 0.5', springblade: 'dust 0.5', dandelionclock: 'fluff 0.9 @heads', paraseed: 'fluff 0.7 @heads', furpompom: 'fluff 0.35 @heads', sporeglobe: 'pollen 0.4, fluff 0.3 @heads', witchegg: 'puff 0.6, slime 0.3', xenohatch: 'puff 0.6, slime 0.3', huskrider: 'spores 0.6 @tips, rot 0.15', velvetface: 'scent 0.25 @mouth',
  // Made of numbers, bone or mirrors: these only look like what they are tagged with.
  toroid: 'puff 0.6 @mouth', cliffordine: '', toruswort: '', tesseroot: '', swellstar: 'puff 0.6', polybloom: '', orbfield: '', prismreed: '', tallycoral: 'eggs 0.25', netwood: '', helixwood: '',
}
const read = text => text.split(',').map(s => s.trim()).filter(Boolean).map(s => { const [kind, amount, at] = s.split(' '); return { kind, amount: +amount, ...(at ? { site: at.slice(1) } : {}) } })
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** What a cloud does to whoever walks into it, drawn once per species: a few puffballs are poison, a few heal. */
const TURNS = { spores: { seed: 5, poison: 3, heal: 1, sleep: 1 }, puff: { seed: 4, poison: 4, sleep: 1.5, heal: 1 }, pollen: { heal: 4, seed: 3, sleep: 1.5, poison: 0.7 }, dust: { seed: 6, sleep: 0.7 } }

/**
 * releaseOf(genome) -> [{ kind, site, amount, season, when, stock, refill, does }], strongest first, at most three; [] for most plants.
 * amount 0..1 how much; season its share in Flush, Bloom, Spore and Dormant; when what else must be so (see levelOf in sim.js).
 * Give it a finished genome (resolve(), or mesh data's .genome).
 */
export function releaseOf(genome) {
  const f = FAMILIES.get(genome.family), g = genome.genes ?? {}, stage = g.stage ?? 0.4, water = !!f?.water, out = new Map(), named = [genome.family, rootOf(genome.family)].find(k => k in BY_NAME) // a drawing with a name of its own gives off what it did under the old one
  const add = r => { if (KINDS[r.kind] && r.amount > 0 && !(out.get(r.kind)?.amount >= r.amount)) out.set(r.kind, r) }
  const dead = Math.max(ramp(0.72, 0.86, stage), Math.min(1, g.fallen ?? 0) * 0.85)
  if (dead < 0.5) {
    if (f?.releases) f.releases.forEach(add)
    else if (named) read(BY_NAME[named]).forEach(add)
    else for (const t of FAMILY_TAGS[genome.family] ?? []) if (BY_TAG[t]) read(BY_TAG[t]).forEach(add)
    // What it is made of has its own say: any plant that is molten throws embers, and rime sheds ice.
    if (g.molten > 0.2) add({ kind: 'embers', amount: 0.25 + g.molten * 0.65 })
    if (g.frost > 0.25) add({ kind: 'glitter', amount: 0.15 + g.frost * 0.5 })
    if (g.crystal > 0.4 && !(g.molten > 0.2)) add({ kind: 'glitter', amount: g.crystal * 0.35 })
    if (g.bubbly > 0.3) add({ kind: 'bubbles', amount: g.bubbly * (water ? 0.5 : 0.35), site: water ? 'polyps' : 'mouth' })
    if (g.wet > 0.45 && !water) add({ kind: 'slime', amount: g.wet * 0.35 })
    // Out of water a weed or a drifter has nothing to bubble in. Soap and foam do: they are named, or bubbly.
    if (!water && !named && !f?.releases && !(g.bubbly > 0.3)) out.delete('bubbles')
    // Under water nothing burns, nothing drips and no dust flies; out of it no coral spawns.
    for (const k of water ? ['embers', 'slime', 'nectar', 'glitter', 'dust', 'fluff', 'seeds', 'petals', 'scent', 'steam', 'arcs', 'puff', 'pollen', 'spores'] : ['eggs', 'milt']) out.delete(k)
    // A sprout has nothing to give yet, and an old plant gives less.
    const ripe = ramp(0.12, 0.34, stage) * (1 - 0.5 * ramp(0.62, 0.74, stage))
    for (const r of out.values()) r.amount *= KINDS[r.kind].site === 'glow' || r.kind === 'glitter' ? 1 : ripe
  }
  const rotten = Math.max(dead * (1 - 0.65 * ramp(0.88, 1, stage)), 0.35 * ramp(0.62, 0.74, stage)); if (rotten > 0.05 && !water) add({ kind: 'rot', amount: rotten * 0.7, site: 'wounds' })
  const r = new Rng(`release:${rootOf(genome.family)}:${genome.seed}`)
  return [...out.values()].filter(x => x.amount > 0.04).sort((a, b) => b.amount - a.amount).slice(0, 3).map(x => {
    const K = KINDS[x.kind], foul = (FAMILY_TAGS[genome.family] ?? []).some(t => t === 'carrion-flowers' || t === 'stinkhorns')
    return { kind: x.kind, site: x.site ?? K.site, amount: Math.min(1, x.amount), season: x.season ?? K.season, when: x.when ?? K.when, stock: x.stock ?? K.stock, refill: (x.refill ?? K.refill) * r.range(0.85, 1.2), does: x.does ?? (TURNS[x.kind] ? r.weighted(TURNS[x.kind]) : K.does), ...(foul && x.kind === 'scent' ? { foul: true } : {}), ...(x.color ? { color: x.color } : {}) }
  })
}
