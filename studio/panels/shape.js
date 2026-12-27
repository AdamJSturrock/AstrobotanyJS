// Shape: the parts a plant is built of and every dial of its body, plus its age and the saw. Dials come from the family's own genes,
// so a new gene shows up by itself: in the panel that names its group (studio/panels.js), or under Alien when none does.
import { evolve, FAMILIES, FRUIT_KINDS, genesOf, SAFE_PARTS } from '../../src/index.js'
import { action, chips, choices, heading, holdPin, note, slider } from '../controls.js'
import { el, icon, metres, pretty, seed } from '../dom.js'
import { PART, partPic } from '../parts.js'
import { held, keep, pins } from '../pins.js'
import { PANELS } from '../registry.js'

const TITLES = { shape: 'Shape', tips: 'Heads', cover: 'Covering', growth: 'Second growth', roots: 'Roots', life: 'Life', touch: 'Touch', light: 'Light', move: 'Movement', armour: 'Thorns and plates', leaf: 'Leaves', structure: 'Plants on plants', angular: 'Angles', singularity: 'Black holes', alien: 'How alien', matter: 'Matter', skin: 'Skin', fruit: 'Fruit' }, BUILT = ['shape', 'tips', 'cover', 'growth', 'roots'], WHOLE = ['arms', 'tiers', 'tendrils', 'leaders', 'rootCount', 'fruitKind']
// What a dial does, where its name alone does not say so.
const SAYS = { girth: 'Thin to stout', arms: 'How many limbs', tiers: 'How often limbs split', spread: 'Upright to wide', droop: 'How far limbs hang', wander: 'Straight to crooked', flare: 'How wide the foot is', holes: 'Windows through the stem', tipCount: 'How many it carries', curl: 'How far they roll up', coverDensity: 'Bare to thick', hang: 'How far it hangs down', reach: 'How far it goes', sweep: 'How far it curves', leaders: 'Main stems', breath: 'A slow swell', beat: 'A double thump', tempo: 'Slow to fast', restless: 'How much it fidgets', throb: 'Heads swell and sink', wave: 'A ripple round the rim', shy: 'Below zero it leans to you', whole: 'A leaf, or all of it', shut: 'Heads fold', duck: 'It bends away', sink: 'Pulls into the ground', snap: 'How fast', recover: 'How long until it trusts you', sense: 'From how far it feels you', memory: 'It learns you are harmless', run: 'Light along the limbs', signal: 'Below zero it runs down', train: 'How many at once', veins: 'Light under the skin', thorns: 'How many', nestDepth: 'Plants on plants on plants', epibiont: 'Lodgers on its limbs', square: 'Round to box', fall: 'Leaves on the floor', frost: 'Rime on its edges', molten: 'Cracks of lava', wet: 'Dry to dripping', xray: 'See through the skin', iridescence: 'Colours that shift as you turn it' }
const LONG = { leafType: 'Leaf shape', leafAlien: 'Alien leaf', alien: 'How alien', kinLeaves: 'Leaves become', kinBark: 'Bark becomes', kinHang: 'Hanging from it', kinCoil: 'How far limbs coil' }
/** A label like "Leaf: simple, lobed, toothed" is a name and a list of what the numbers mean. */
const spoken = (k, g) => { const [name, list] = String(g.label ?? pretty(k)).split(': '); return { name: LONG[k] ?? name, about: SAYS[k] ?? (list ? pretty(list) : null) } }
const NAMED = () => new Set([...PANELS.values()].flatMap(p => p.genes ?? []))

function shop(api) {
  const G = api.genome(), f = FAMILIES.get(G.family), genes = genesOf(f), isEngine = f.id === 'chimera' || f.id === 'grammar', stock = !f.build || isEngine
  const usable = k => k === 'skin' || stock || (k === 'roots' && Object.keys(f.roots).some(r => r !== 'none'))
  const options = (k, table) => isEngine && SAFE_PARTS[k] ? SAFE_PARTS[k].filter(o => o in table) : Object.keys(table)
  /** Draw one group again and leave the rest of the plant. */
  const reroll = group => { const e = evolve(G, seed(), []), part = { genes: { ...G.genes } }; for (const k in genes) if (genes[k].group === group && !pins.has(k)) part.genes[k] = e.genes[k]; for (const k in PART) if (PART[k][2] === group && !pins.has(k) && usable(k)) part[k] = e[k]; if (group === 'colour') { part.palette = e.palette; part.hue = e.hue; part.skin = e.skin } api.change(part) }
  const head = (group, title = TITLES[group] ?? pretty(group)) => {
    const on = () => held(group).every(k => keep.has(k)), lock = el('button', { type: 'button', className: 'pin', title: `Hold all of ${title.toLowerCase()} when growing a new plant`, 'aria-label': `Hold all of ${title}`, 'aria-pressed': String(on()), onclick: () => { const was = on(); held(group).forEach(k => was ? keep.delete(k) : keep.add(k)); lock.setAttribute('aria-pressed', String(on())) } }, icon('lock'))
    return heading(title, el('button', { type: 'button', className: 'small', title: `Change ${title.toLowerCase()} and nothing else`, onclick: () => reroll(group) }, icon('dice'), el('span', { textContent: 'Shuffle' })), lock)
  }
  const part = k => { const [title, table] = PART[k]; return el('div', { className: 'choice' }, el('p', {}, el('span', { textContent: title }), el('em', { textContent: pretty(G[k]) }), holdPin(k, title)), choices(title, options(k, table).map(o => ({ id: o, title: pretty(o), pic: partPic(k, o) })), G[k], o => api.change({ [k]: o }))) }
  const gene = (k, g) => {
    if (k === 'fruitKind') { const now = Math.round(G.genes[k] ?? g.default), s = el('select', { id: 'fruit-kind', onchange: () => api.change({ genes: { ...api.genome().genes, [k]: +s.value } }) }, ...['Its own choice', ...FRUIT_KINDS.map(pretty)].map((t, i) => el('option', { value: i, textContent: t, selected: i === now }))); return el('div', { className: 'dial pickdial', 'data-dial': k }, el('label', { for: 'fruit-kind' }, el('span', { textContent: g.label })), s, holdPin(k, g.label)) }
    const { name, about } = spoken(k, g); return slider(name, { min: g.low, max: g.high, value: G.genes[k] ?? g.default, step: WHOLE.includes(k) ? 1 : 0.01, reset: g.default, about, pin: k, key: k, set: (v, draft) => api.change({ genes: { ...api.genome().genes, [k]: v } }, { draft }) })
  }
  /** One group of dials with its parts, or null when this family has none. Families with a build of their own show the dials they read. */
  const group = (id, { title, first = [], bare: plain } = {}) => { const list = Object.entries(genes).filter(([, g]) => g.group === id && (stock || g.set || !BUILT.includes(id))), parts = Object.keys(PART).filter(k => PART[k][2] === id && usable(k)); return list.length || parts.length || first.length ? el('section', { className: 'block' }, plain ? null : head(id, title), ...first, ...parts.map(part), ...list.map(([k, g]) => gene(k, g))) : null }
  return { G, f, genes, group, head, gene, part, others: () => { const named = NAMED(); return [...new Set(Object.values(genes).map(g => g.group))].filter(g => !named.has(g)) } }
}
export const kit = shop
const fill = (host, ...kids) => { const list = kids.flat().filter(Boolean); host.replaceChildren(...(list.length ? list : [note('This family has nothing to change here. Try another panel, or another plant.')])) }

export const body = (host, api) => { const s = shop(api), now = api.stats(); fill(host, s.group('shape', { title: 'Body', first: [slider('Height', { min: 0.2, max: 40, value: s.G.height, step: 0.1, about: `${metres(now.height)} as it stands`, pin: 'height', key: 'height', set: (v, draft) => api.change({ height: v }, { frame: true, draft }) })] }), s.group('structure'), action('vary', 'Small change', 'The same plant, a little different', () => api.act('vary'), { className: 'action narrow' })) }
export const heads = (host, api) => fill(host, shop(api).group('tips'))
export const covering = (host, api) => { const s = shop(api); fill(host, s.group('cover'), s.group('leaf'), s.group('armour')) }
export const fruit = (host, api) => fill(host, shop(api).group('fruit'))
export const extras = (host, api) => { const s = shop(api); fill(host, s.group('growth'), s.group('roots')) }
export const strange = (host, api) => { const s = shop(api); fill(host, ...['alien', 'angular', 'singularity', ...s.others()].map(g => s.group(g))) }
export const behaviour = (host, api) => { const s = shop(api); fill(host, action('hand', 'Touch it', 'See how it answers. Or stroke it with your finger or pointer.', () => api.stage.poke()), s.group('life'), s.group('touch'), s.group('move')) }

export function age(host, api) {
  const s = shop(api), now = api.lifeStage(), fallen = api.fallen()
  const state = fallen > 0.5 ? 'fallen' : now >= 0.94 ? 'relic' : now >= 0.78 ? 'dead' : now < 0.72 ? 'alive' : null
  fill(host, action('play', 'Watch it grow', 'From a sprout to this', api.sprout),
    slider('Age', { min: 0.02, max: 1, value: api.age(), reset: 1, about: 'Sprout to grown', key: 'age', set: v => api.setAge(v) }),
    heading('Alive or not'), chips('Life', [['alive', 'Alive'], ['dead', 'Dead'], ['relic', 'Relic', 'Long dead, worn by time'], ['fallen', 'Fallen']], state, id => id === 'alive' ? api.setStage(0.4, false, 0) : id === 'dead' ? api.setStage(0.88, false) : id === 'relic' ? api.setStage(1, false) : api.setStage(Math.max(0.86, api.lifeStage()), false, api.fallen() > 0.5 ? 0 : 1)),
    slider('Life stage', { value: now, reset: 0.4, about: 'Young, in fruit, old, dead', pin: 'stage', key: 'stage', set: (v, draft) => api.setStage(v, draft) }),
    ...Object.entries(s.genes).filter(([k, g]) => g.group === 'stage' && k !== 'stage' && k !== 'fallen').map(([k, g]) => s.gene(k, g)))
}

/** Sawing the plant through, and leaves by height. These are done to the plant, not part of its species. */
export function saw(host, api) {
  const w = api.work(), s = w.saw, L = w.leaves ?? {}, base = { share: 0.35, angle: 0.25, turn: 0.45 }, deg = Math.PI / 180, cut = (part, draft) => api.setWork({ saw: { ...base, ...api.work().saw, ...part } }, draft)
  const leaves = (part, draft) => { const n = { from: 0, to: 1, share: true, ...api.work().leaves, ...part }; api.setWork({ leaves: n.from > 0 || n.to < 1 ? n : null }, draft) }
  fill(host, chips('Cut', [['whole', 'Whole', 'Put the plant back together'], ['stump', 'Stump', 'Saw it through and look at the wood'], ['both', 'Stump and top', 'Lay the felled top beside its stump'], ['top', 'Top', 'Only what came off']], s?.keep ?? 'whole', id => id === 'whole' ? api.setWork({ saw: null }) : cut({ keep: id })),
    s ? [slider('Cut height', { min: 0.03, max: 0.95, value: s.share, reset: 0.35, about: 'Foot to top', set: (v, d) => cut({ share: v }, d) }),
      slider('Cut angle', { min: -50, max: 50, step: 1, value: Math.round(s.angle / deg), reset: 14, set: (v, d) => cut({ angle: +(v * deg).toFixed(3) }, d) }),
      slider('Faces', { min: 0, max: 360, step: 1, value: Math.round(s.turn / deg), reset: 26, about: 'Which way the cut looks', set: (v, d) => cut({ turn: +(v * deg).toFixed(3) }, d) }),
      slider('Snapped', { value: s.torn ?? 0, reset: 0, about: 'Splinters, not a clean cut', set: (v, d) => cut({ torn: v }, d) }),
      s.keep === 'top' ? null : slider('Regrowth', { value: s.regrow ?? 0, reset: 0, about: 'New shoots from the stump', set: (v, d) => cut({ regrow: v }, d) })] : note('Pick one to saw it through. Undo puts it back.'),
    heading('Trim the leaves'), slider('Lowest leaves', { value: L.from ?? 0, reset: 0, about: 'Bare below this', set: (v, d) => leaves({ from: v }, d) }), slider('Highest leaves', { value: L.to ?? 1, reset: 1, about: 'Bare above this', set: (v, d) => leaves({ to: v }, d) }),
    api.lifeStage() > 0.7 ? chips('Dead branches', [['on', 'Splintered branches', 'Show the wood where dead branches snapped']], w.splinters ? 'on' : '', () => api.setWork({ splinters: !api.work().splinters })) : null,
    note('A cut goes into pictures and 3D files. Links carry the whole plant.'))
}
