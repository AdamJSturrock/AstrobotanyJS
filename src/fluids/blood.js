// What a species bleeds, from what it is: how it feeds, where it lives, what it is made of, how it behaves and what its world is rich in.
// Every cue is one a botanist would accept, turned up: spurges and rubber trees bleed latex, traps bleed what they digest with, kelp
// bleeds slime, and where the ground is full of copper sap carries copper and runs blue. Same genome, same blood, always.
import { hex, lin2lab, oklch, toHex } from '../core/color.js'
import { clamp, mix, smooth } from '../core/math.js'
import { PALETTES } from '../core/palette.js'
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'
import { pigmentsOf, worldOf } from '../planet.js'
import { LIQUIDS, liquidOf } from './liquids.js'

// [words in the family's name, echo, nouns and story, what it bleeds, how sure, why]. Echo and nouns count twice: the story may only mention a thing.
const WORDS = [
  [/flytrap|pitcher|sundew|butterwort|carnivor|digest|stomach|\bmaw|\bjaws?\b|\btrap\b|swallow|bladderwort/, 'acid', 5, 'It eats what it catches, and bleeds what it digests with.'],
  [/spurge|euphorb|rubber|poppy|dandelion|milkweed|\bfigs?\b|latex|milk\b|papaya|frangipani/, 'latex', 5, 'Bitten, it floods the wound with bitter milk that gums up the biter.'],
  [/\bpines?\b|spruce|\bfirs?\b|cedar|larch|resin|amber|frankincense|araucaria|kauri|conifer|cypress|redwood/, 'sap', 4.5, 'Its resin flows to every wound and hardens into a gem.'],
  [/maple|birch|vine|bamboo|willow|sycamore|cucumber|melon|horsetail|impatiens|begonia/, 'water', 3, 'Its veins are full pipes under pressure. Cut one and it runs like a tap.'],
  [/honey|nectar|\bbees?\b|hive|comb\b|clover|lime tree|heather|agave/, 'honey', 5, 'It keeps its sugar in its veins, thick as honey.'],
  [/olive|\bnuts?\b|coconut|\bpalms?\b|eucalypt|citrus|orange|lemon|rosemary|lavender|\bmint|walnut|avocado|sunflower|\boil|linseed|flax/, 'oil', 4, 'It saves for hard times as oil, and leaks it when cut.'],
  [/\binks?\b|squid|octop|cuttle|nautil|nightshade|elderberr|blackberr/, 'ink', 5.5, 'It hides behind its own ink. A wound is a smokescreen.'],
  [/spores?\b|puffball|mushroom|fung|toadstool|\bcaps?\b|bracket|mould|lichen/, 'froth', 3, 'It is mostly young. Its blood froths up and carries the spores away.'],
  [/heart|lung|organ\b|flesh|muscle|liver|womb|brain|neuro|synapse|nerve|vein|rib ?cage|marrow|gut\b/, 'haem', 4.5, 'It has a pulse, so it has blood, or something that does the same work.'],
  [/jell(y|ies)|medusa|siphonophore|salp|comb jell|gelatin|agar|anemone|polyp/, 'jelly', 4, 'It is all jelly inside. Nothing runs out: lumps of it do.'],
  [/kelps?\b|seaweed|\balgae?\b|slime|slug|snail|sponge|eelgrass|seagrass|okra|\baloe|mucil/, 'slime', 4.2, 'Its cells sit in slime that keeps them wet when the tide is out.'],
  [/goo\b|goop|amoeb|blob|slime mould/, 'goop', 5, 'There is not much more to it than goop with a skin on.'],
  [/\btar\b|\bpeat|pitch\b|bitumen|\bcoal|charcoal|\brot(s|ten|ting)?\b|deadwood|sulphur|swamp|\bbogs?\b/, 'tar', 3.2, 'Old, dark and slow. It has been turning into tar for a thousand years.'],
  [/mercury|metal|mirror|chrome|\biron|steel|\bwires?\b|ferro|copper|silver|gold(en)? ?leaf|machine|circuit|\bgears?\b/, 'metal', 4.5, 'It drinks ore. What runs in it is metal, and will not wet a thing.'],
  [/lava|magma|volcan|molten|ember|\bfire\b|flame|furnace|geotherm|vent\b|vents\b/, 'lava', 4, 'It grows round a hot heart. Break the skin and the heat comes out.'],
  [/plasma|lightning|\bstars?\b(?! ?(fish|moss|fruit))|aurora|supernova|accretion|singularit|black hole|quantum|photon|tesla|spirit|ghost|aether|nebula/, 'plasma', 3.6, 'It holds light the way others hold water. Cut it and the light climbs out.'],
]
// Where it lives: what plants there tend to run on.
const PLACES = {
  canopy: { sap: 2.4, water: 1.6, latex: 1.3, honey: 0.6, oil: 0.6 }, thicket: { latex: 1.8, sap: 1.6, oil: 1.3, haem: 0.7, acid: 0.5 }, meadow: { water: 2.2, latex: 1.3, sap: 0.9, honey: 0.9, haem: 0.4 },
  bloom: { honey: 2, water: 1.5, latex: 1.1, haem: 0.9, ink: 1, oil: 0.6 }, dryland: { latex: 2.4, oil: 1.6, slime: 1.1, honey: 0.6, sap: 0.8 }, reef: { slime: 2.2, haem: 1.9, jelly: 1.5, ink: 1.4, froth: 0.5 },
  mire: { acid: 1.7, tar: 1.6, slime: 1.6, goop: 2, froth: 0.5 }, sky: { plasma: 1.6, water: 1.6, haem: 1, froth: 0.8, honey: 0.5 }, rot: { froth: 1.7, ink: 2, tar: 1.4, goop: 1.7, acid: 0.8 },
  adrift: { jelly: 2.1, haem: 1.6, plasma: 1.2, slime: 0.7, ink: 0.7 }, between: { metal: 1.7, plasma: 1.7, haem: 1, ink: 1.6, jelly: 1, goop: 1.4 }, stone: { lava: 2, metal: 1.8, oil: 1, tar: 0.9, water: 0.7 },
  larder: { water: 1.6, honey: 1.6, jelly: 1.4, oil: 0.8 }, shell: { slime: 1.8, haem: 1.6, jelly: 1.3, ink: 1.1, latex: 0.8 }, magic: { plasma: 1.8, metal: 1.2, honey: 1.1, ink: 1.1, haem: 1 },
}
const HOME = { canopy: 'Tall trunks move a lot of it', thicket: 'Everything browses here, so its blood is a defence', meadow: 'It grows fast on a full stem', bloom: 'It spends everything on flowers', dryland: 'Water is dear here, so it thickens what it has', reef: 'It lives soaked', mire: 'The mire soaks into it for years', sky: 'It has to stay light', rot: 'It lives on what died', adrift: 'It has no roots and no bones', between: 'It grows where the rules are thin', stone: 'It is half rock already', larder: 'It is made to be eaten', shell: 'There is something soft in there', magic: 'The old stories say what is in it' }
// What a matter gene says about the inside. The name of the gene, the liquid, and why.
const MADE = { molten: ['lava', 'It is molten inside. The skin is only where it has cooled.'], mercury: ['metal', 'It is made of liquid metal from skin to root.'], honey: ['honey', 'It is made of honey all the way through.'], goo: ['goop', 'It is goo, and leaks more of the same.'], jelly: ['jelly', 'It is jelly right through, and comes off in lumps.'], slime: ['slime', 'The slime on its skin comes from inside.'], wax: ['latex', 'Its wax starts as milk and sets in the air.'], froth: ['froth', 'It is froth with a skin on. Prick it and out it comes.'], bubbly: ['froth', 'It is full of gas, so it bleeds foam.'], crystal: ['sap', 'What sets as crystal outside is liquid inside.'], iridescence: ['oil', 'The colours on its skin are a film of oil.'], wet: ['slime', 'It lives wet and stays wet with slime.'], frost: ['sap', 'Its sap is syrup, so that it never freezes.'] }
// Five kinds of breath-carrying blood that real animals have or could have, by what sits at the heart of the pigment.
const METALS = { Cu: { hue: 250, L: 0.55, C: 0.17, say: 'It carries copper where ours has iron, so it bleeds blue.' }, Fe: { hue: 22, L: 0.5, C: 0.2, say: 'It carries iron, like ours, so it bleeds red. There the likeness ends.' }, Cr: { hue: 150, L: 0.6, C: 0.18, say: 'Its blood is green, like that of some worms in our own sea.' }, V: { hue: 305, L: 0.5, C: 0.21, say: 'It gathers vanadium, as sea squirts do, and bleeds violet.' }, S: { hue: 100, L: 0.78, C: 0.17, say: 'Sulphur does the work of iron in it, so it bleeds yellow.' }, C: { hue: 285, L: 0.2, C: 0.05, say: 'So rich in carbon that its blood is black.' } }

const lch = c => { const [L, a, b] = lin2lab(c); return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 } }, apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180), between = (a, b, t) => (a + (((b - a + 540) % 360) - 180) * t + 360) % 360

/** How likely each liquid is for a genome: { id: score }, with the best reason for each. Before the species' own dice. */
export function bloodScores(genome, { planet = null } = {}) {
  const f = FAMILIES.get(genome.family) ?? {}, g = genome.genes ?? {}, score = {}, why = {}, best = {}, add = (id, n, say) => { score[id] = (score[id] ?? 0) + n; if (say && n > (best[id] ?? 0)) { best[id] = n; why[id] = say } }
  const loud = [f.name, f.id, f.echo?.replace(/^nothing[^:(]*/, ''), ...(f.nouns ?? [])].join(' ').toLowerCase(), quiet = String(f.about ?? '').toLowerCase()
  for (const [re, id, n, say] of WORDS) { const k = (re.test(loud) ? 1 : 0) + (re.test(quiet) ? 0.4 : 0); if (k) add(id, n * k, say) }
  for (const [id, n] of Object.entries(PLACES[f.habitat] ?? PLACES.between)) add(id, n, (HOME[f.habitat] ?? HOME.between) + { water: '. What it bleeds is mostly water.', sap: '. It bleeds a clear sap that sticks.', latex: '. It bleeds milk that sets like rubber.', honey: '. It bleeds sugar, thick and slow.', oil: '. It bleeds oil.', haem: '. It has real blood, of a kind.', acid: '. It bleeds acid.', slime: '. It bleeds slime.', jelly: '. It bleeds jelly, in lumps.', tar: '. It bleeds tar.', goop: '. It bleeds goop.', froth: '. It bleeds froth.', ink: '. It bleeds ink.', plasma: '. It bleeds light.', metal: '. It bleeds metal.', lava: '. It bleeds fire.' }[id])
  if (score.lava && !(g.molten > 0.1) && ['canopy', 'meadow', 'bloom'].includes(f.habitat)) score.lava *= 0.4 // a red leaf is not a volcano
  if (f.water) { add('slime', 0.8); add('haem', 0.6); for (const k of ['oil', 'lava', 'latex', 'water']) if (score[k]) score[k] *= 0.35 }
  for (const [k, [id, say]] of Object.entries(MADE)) if (g[k] > 0.12) add(id, g[k] * (k === 'iridescence' || k === 'wet' || k === 'frost' || k === 'bubbly' || k === 'crystal' ? 3.2 : 9), say)
  // Temperament. A beating plant has a heart; a shy one folds by letting its water go; one that bristles defends itself from inside too.
  add('haem', (g.beat ?? 0) * 1.6 + (g.throb ?? 0) * 1.5, 'You can see its pulse. It pumps this round all day.'); add('water', Math.max(0, g.shy ?? 0) * (1 - (g.bristle ?? 0)) * 0.9, 'It moves by pushing water about, so it is full of it.')
  add('acid', (g.bristle ?? 0) * 0.5 + (g.thorns ?? 0) * 0.5, 'Thorns outside, acid inside. It means it.'); add('latex', (g.thorns ?? 0) * 0.8, 'Thorns outside, bitter milk inside.')
  if ((g.stage ?? 0.4) > 0.8) add('tar', 2.5, 'It has been dead a while. What is left in it is tar.')
  if (planet) { const w = worldOf(planet), els = pigmentsOf(planet).map(p => p.el), T = w.planet.temperature; if (w.matter.molten > 0.4) add('lava', w.matter.molten * 5, 'On a world this hot, sap is rock.'); if (els[0] === 'S') add('acid', 1.6, 'Sulphur in the ground makes sour blood.'); if ((w.planet.carbide ?? 0) > 0.4) { add('oil', 1.8, 'This world is carbon, and so is its blood: oil.'); add('tar', 2, 'This world is carbon, and so is its blood: tar.') } if (T < 235) { add('oil', 1.4, 'Water would freeze in it. Oil does not.'); if (score.water) score.water *= 0.15 } if (w.surface === 'desert' && score.water) score.water *= 0.3; if (['Cu', 'Fe', 'V', 'Cr'].includes(els[0])) add('haem', 1.2, METALS[els[0]].say) }
  return { score, why }
}

/**
 * bloodOf(genome, { planet, liquid }) -> { liquid, name, color, deep, light (hex), glow 0..1, pressure 0..1, amount (beads from one good cut), why }.
 * Drawn from the plant's own palette, habitat, matter genes and temperament, and from its planet when you give one. liquid: name one yourself
 * and you get this plant's version of it. genome.world.blood = { liquid, color } settles it for good.
 */
export function bloodOf(genome, { planet = null, liquid = genome.world?.blood?.liquid ?? null } = {}) {
  const r = new Rng(`blood:${rootOf(genome.family)}:${genome.seed}`), rolls = Object.fromEntries(Object.keys(LIQUIDS).map(k => [k, r.next()])), { score, why } = bloodScores(genome, { planet }), own = Object.keys(score).sort((a, b) => score[b] * (0.8 + rolls[b] * 0.4) - score[a] * (0.8 + rolls[a] * 0.4))[0], id = typeof liquid === 'string' ? liquid : liquid?.id ?? own, l = liquid ? liquidOf(liquid) : LIQUIDS[id], g = genome.genes ?? {}
  const pal = typeof genome.palette === 'string' ? PALETTES[genome.palette] ?? PALETTES['Deep lagoon'] : genome.palette ?? PALETTES['Deep lagoon'], shift = genome.hue ?? 0, inks = ['glow', 'disc', 'throat', 'top', 'glow2', 'rim', 'stem'].filter(k => pal[k]).map(k => { const c = lch(hex(pal[k])); c.h = (c.h + shift + 360) % 360; return c }), rich = inks.slice().sort((a, b) => b.C - a.C), skin = inks.find((_, i) => i === 3) ?? inks[0]
  const { L: [L0, L1], C: [C0, C1], h, pull } = l.colour; let hue, L = mix(L0, L1, r.next()), C = mix(C0, C1, r.next()), say = why[id]
  // The plant's strongest colour that is not simply its skin's, so blood shows on it.
  const petal = inks.find((_, i) => i === 1) ?? skin, shows = c => Math.min(apart(c.h, skin.h), apart(c.h, petal.h) * 1.4, 90) * c.C, best3 = rich.slice(0, 6).sort((a, b) => shows(b) - shows(a)), first = best3[0], other = best3.find(c => c.C > 0.05 && apart(c.h, first.h) > 40) ?? first, own_ = liquid && id !== own || id === 'plasma' ? ({ jelly: other, froth: other, haem: other, plasma: inks[0].C > 0.05 ? inks[0] : other })[id] ?? first : first, base = own_.C > 0.03 ? own_.h : r.range(0, 360); hue = h === null ? base : between(h, base, 1 - pull)
  if (id === 'haem') {
    const els = planet ? pigmentsOf(planet).map(p => p.el) : [], gem = genome.world?.matter?.gem ? lch(hex(genome.world.matter.gem)) : null, copper = els.includes('Cu') || (gem && gem.C > 0.08 && apart(gem.h, 172) < 18)
    // Its world's metal decides; on a world we know nothing about, the metal whose colour is nearest something it already wears.
    const el = copper ? 'Cu' : els.find(k => METALS[k]) ?? (own_.C < 0.05 && r.chance(0.6) ? 'C' : Object.keys(METALS).filter(k => k !== 'C').sort((a, b) => apart(METALS[a].hue, base) * (0.75 + r.next() * 0.5) - apart(METALS[b].hue, base))[0]), m = METALS[el]
    hue = between(m.hue, base, apart(m.hue, base) < 40 ? 0.35 : 0.08); L = m.L + (r.next() - 0.5) * 0.06; C = m.C; if (copper || !say || say === best(why, 'haem')) say = m.say
  }
  const c = oklch(L, C, hue), deep = oklch(L * (id === 'latex' || id === 'froth' ? 0.78 : 0.5), C * (id === 'latex' || id === 'froth' ? 1.6 : 0.95), between(hue, hue - 22, 1)), light = oklch(clamp(L + 0.16), C * 0.75, hue + 14)
  const nerve = Math.max(g.run ?? 0, g.ring ?? 0, g.spark ?? 0, g.dots ?? 0, g.throb ?? 0), night = /lantern|glow|lum|star|spark|light|noct/i.test(genome.family) ? 0.25 : 0
  // Pressure: tall plants and full ones push hard; amount: juicy habitats give more, dry ones little.
  const f = FAMILIES.get(genome.family) ?? {}, juicy = { dryland: 0.7, rot: 0.85, reef: 1.15, mire: 1.2, meadow: 0.95, stone: 0.7, adrift: 1.1 }[f.habitat] ?? 1
  return { liquid: id, name: l.name, color: genome.world?.blood?.color ?? toHex(c), deep: toHex(deep), light: toHex(light), glow: clamp(Math.max(l.glow, (0.1 + nerve * 0.35 + night) * (0.35 + l.clarity * 0.65) * (id === 'metal' || id === 'tar' ? 0 : 1))), pressure: clamp(0.45 + 0.3 * smooth(0, 1, g.throb ?? 0) + 0.2 * smooth(0, 1, g.breath ?? 0) + (r.next() - 0.5) * 0.3 - ((g.stage ?? 0.4) > 0.8 ? 0.35 : 0), 0.1, 1), amount: 34 * juicy * (0.8 + r.next() * 0.4), why: liquid && id !== own ? l.say : say ?? l.say }
}
const best = (why, k) => why[k]
