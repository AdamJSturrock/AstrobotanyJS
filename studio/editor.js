// The editor panel: what the plant is made of, and every dial.
import { evolve, FAMILIES, FRUIT_KINDS, genesOf, PALETTES, recipeOf, SAFE_PARTS, SLOT_FIELD, SLOT_LABEL, SLOTS } from '../src/index.js'
import { SEASONS } from '../src/motion.js'
import { $, button, el, metres, pretty, put, seed, tile } from './dom.js'
import { bare } from './store.js'
import { PART, partPic } from './parts.js'

// Titles and order of the groups we know; any other group in GENES or a family's genes follows them, titled from its name.
const GROUPS = { shape: 'Shape', tips: 'Heads', cover: 'Covering', growth: 'Second growth', roots: 'Roots', stage: 'Life stage', life: 'Life', touch: 'Touch', light: 'Light', move: 'Movement' }, BUILT = ['shape', 'tips', 'cover', 'growth', 'roots']
const WHOLE = ['arms', 'tiers', 'tendrils', 'leaders', 'rootCount', 'fruitKind'], open = new Set(['Shape', 'Life', 'Light'])
export const pins = new Set()
/** Whole groups held through New species, by the names evolve() knows. */
export const keep = new Set()
const HOLD = { shape: ['structure'], tips: ['crowns'], cover: ['cover'], growth: ['growth'], roots: ['growth'], colour: ['pigment', 'skin'] }, held = g => HOLD[g] ?? ['temper']

function drawHybridWorkbench(api, G) {
  const h = api.hybrid(), fA = FAMILIES.get(h.a), fB = FAMILIES.get(h.b), rA = recipeOf(h.a), rB = recipeOf(h.b)
  const kind = G.hybrid ? `Hybrid · ${fA?.name ?? h.a} × ${fB?.name ?? h.b}` : G.formula ? 'Named species' : G.grammar ? 'Grammar plant' : 'Hybrid workbench'

  const parentCard = (side, fam) => {
    const label = side.toUpperCase(), active = h.active === side
    const b = button('', () => api.pickSide(side), { className: `pcard side-${side}`, 'aria-pressed': String(active), title: `Pick Parent ${label} from the guide` })
    b.append(
      el('i', { className: 'ptag', textContent: label }),
      el('img', { src: `studio/thumbs/family-${fam?.id ?? ''}.webp`, alt: '', loading: 'lazy', width: 52, height: 60, onerror: e => e.target.classList.add('missing') }),
      el('span', { textContent: fam?.name ?? side }),
    )
    return b
  }

  // Name algebra box: typing e.g. Frostlamp grows the species it describes.
  const nameIn = el('input', { type: 'text', value: G.formula?.input ?? '', placeholder: 'Name a species (e.g. Frostlamp)', 'aria-label': 'Species name' })
  const runName = () => { const q = nameIn.value.trim(); if (q) api.fromName(q) }
  nameIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runName() } }

  // Six slot toggles choosing Parent A or Parent B for each slot.
  const topPart = (rec, s) => Object.entries(rec.slots[s] ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none'
  const slotRow = s => {
    const owner = h.slots[s] ?? 'a', aPart = topPart(rA, s), bPart = topPart(rB, s)
    const partName = G.hybrid ? (G[SLOT_FIELD[s]] ?? (owner === 'a' ? aPart : bPart)) : (owner === 'a' ? aPart : bPart)
    return el('div', { className: 'slot-row' },
      el('span', { className: 'slot-lbl', textContent: SLOT_LABEL[s] }),
      el('em', { className: 'slot-val', textContent: pretty(partName) }),
      el('div', { className: 'seg slot-seg', role: 'group', 'aria-label': SLOT_LABEL[s] },
        button('A', () => api.setSlot(s, 'a'), { 'aria-pressed': String(owner === 'a'), title: `${fA?.name ?? 'A'}: ${pretty(aPart)}` }),
        button('B', () => api.setSlot(s, 'b'), { 'aria-pressed': String(owner === 'b'), title: `${fB?.name ?? 'B'}: ${pretty(bPart)}` }),
      ),
    )
  }

  // Shared dial blend slider: 0 (all A) to 1 (all B).
  const blendVal = el('em', { className: 'blend-val', textContent: `${Math.round((1 - h.blend) * 100)}/${Math.round(h.blend * 100)}` })
  const blendRange = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: h.blend, 'aria-label': 'Blend shared dials between Parent A and Parent B' })
  blendRange.oninput = () => { const v = +blendRange.value; blendVal.textContent = `${Math.round((1 - v) * 100)}/${Math.round(v * 100)}`; api.setBlend(v, true) }
  blendRange.onchange = () => api.setBlend(+blendRange.value, false)

  return el('section', { className: 'hybrid-box' },
    el('div', { className: 'hybrid-head' }, el('span', { className: 'badge', textContent: kind }), button('Surprise', api.surprise, { className: 'dice', title: 'Grow a random body-plan grammar plant' })),
    el('div', { className: 'name-box' }, nameIn, button('Grow', runName, { className: 'dice', title: 'Grow the species described by this name' })),
    el('div', { className: 'parents' }, parentCard('a', fA), parentCard('b', fB)),
    el('p', { className: 'hint', textContent: `Click a family in the guide to set Parent ${h.active.toUpperCase()}.` }),
    el('div', { className: 'row hybrid-acts' },
      button('Mix', api.mixSlots, { className: 'main', title: 'Randomly choose A or B for each slot' }),
      button('Swap', api.swapParents, { title: 'Swap Parent A and Parent B' }),
      button('Random pair', api.randomPair, { title: 'Pick two random parents' }),
      button(h.mode === 'graft' ? 'Graft body' : '6-slot mix', () => api.setHybridMode?.(h.mode === 'graft' ? 'slots' : 'graft'), { 'aria-pressed': String(h.mode === 'graft'), title: 'Toggle between 6-slot chimera synthesis and true custom-body socket grafting' }),
      !G.hybrid ? button('Splice A × B', api.resplice, { title: 'Return to splicing Parent A and Parent B' }) : null,
    ),
    el('div', { className: 'slots' }, ...SLOTS.map(slotRow)),
    el('div', { className: 'blend-row' }, el('span', { textContent: 'A' }), blendRange, el('span', { textContent: 'B' }), blendVal),
  )
}

/** Sawing the plant through, and leaves by height. These are done to the plant, not part of its species. */
function drawSaw(api, fold, slider) {
  const w = api.work(), s = w.saw, L = w.leaves ?? {}, base = { share: 0.35, angle: 0.25, turn: 0.45 }, deg = Math.PI / 180, saw = (part, draft) => api.setWork({ saw: { ...base, ...api.work().saw, ...part } }, draft)
  const leaves = (part, draft) => { const n = { from: 0, to: 1, share: true, ...api.work().leaves, ...part }; api.setWork({ leaves: n.from > 0 || n.to < 1 ? n : null }, draft) }
  const mode = (label, keep, title) => button(label, () => keep ? saw({ keep }) : api.setWork({ saw: null }), { 'aria-pressed': String(keep ? s?.keep === keep : !s), title })
  return fold('Saw', null,
    el('div', { className: 'chips', role: 'group', 'aria-label': 'Saw' }, mode('Whole', null, 'Put the plant back together'), mode('Stump', 'stump', 'Saw it through and look at the wood'), mode('Stump and top', 'both', 'Lay the felled top beside its stump'), mode('Top', 'top', 'Only what came off')),
    ...(s ? [
      slider('Cut height', 0.03, 0.95, s.share, 0.01, (v, draft) => saw({ share: v }, draft), { reset: 0.35 }),
      slider('Cut angle', -50, 50, Math.round(s.angle / deg), 1, (v, draft) => saw({ angle: +(v * deg).toFixed(3) }, draft), { reset: 14 }),
      slider('Faces', 0, 360, Math.round(s.turn / deg), 1, (v, draft) => saw({ turn: +(v * deg).toFixed(3) }, draft), { reset: 26 }),
      slider('Snapped', 0, 1, s.torn ?? 0, 0.01, (v, draft) => saw({ torn: v }, draft), { reset: 0 }),
      ...(s.keep === 'top' ? [] : [slider('Regrowth', 0, 1, s.regrow ?? 0, 0.01, (v, draft) => saw({ regrow: v }, draft), { reset: 0 })]),
    ] : []),
    slider('Lowest leaves', 0, 1, L.from ?? 0, 0.01, (v, draft) => leaves({ from: v }, draft), { reset: 0 }),
    slider('Highest leaves', 0, 1, L.to ?? 1, 0.01, (v, draft) => leaves({ to: v }, draft), { reset: 1 }),
    api.stage() > 0.7 ? el('div', { className: 'row' }, button('Splintered branches', () => api.setWork({ splinters: !api.work().splinters }), { 'aria-pressed': String(!!w.splinters), title: 'Show the wood where dead branches snapped' })) : null)
}

/** Burning, freezing and infecting the plant on show. Off, it is not there at all. The worker fetches the code for it the first time. */
const ILLS = { burn: 'Burn', freeze: 'Freeze', infect: 'Infect' }, MOVES_IN = { bloom: 'Fungus', blight: 'Crystal', void: 'Void', spores: 'Spores', vines: 'Vines', slime: 'Slime' }
function drawAfflict(api, fold, slider) {
  const a = api.work().afflict, set = (part, draft) => api.setWork({ afflict: { kind: 'burn', amount: 0.5, ...api.work().afflict, ...part } }, draft), pick = (label, on, go, title) => button(label, go, { 'aria-pressed': String(on), title })
  return fold('Burn, freeze, infect', null,
    el('div', { className: 'chips', role: 'group', 'aria-label': 'Burn, freeze, infect' }, pick('Healthy', !a, () => api.setWork({ afflict: null }), 'Cure it: the plant as it was'), ...Object.entries(ILLS).map(([k, n]) => pick(n, a?.kind === k, () => set({ kind: k, strain: k === 'infect' ? a?.strain ?? 'bloom' : undefined }), { burn: 'Set it alight', freeze: 'Let ice creep up from the ground', infect: 'Let something else move in' }[k]))),
    ...(a ? [
      ...(a.kind === 'infect' ? [el('div', { className: 'chips', role: 'group', 'aria-label': 'What moves in' }, ...Object.entries(MOVES_IN).map(([k, n]) => pick(n, a.strain === k, () => set({ strain: k }), n)))] : []),
      slider('How far', 0.01, 1, a.amount, 0.01, (v, draft) => set({ amount: v }, draft), { reset: 0.5 }),
      slider('Starts at height', 0, 1, a.from?.share?.[1] ?? 0, 0.01, (v, draft) => set({ from: v > 0.01 ? { share: [0.5, v, 0.5] } : undefined }, draft), { reset: 0 }),
      el('div', { className: 'row' }, button('Start again', () => set({ amount: 0.02 }), { title: 'Back to the first spark' }), button('Cure', () => api.setWork({ afflict: null }), { title: 'Put it out and heal it' })),
      api.why?.() ? el('p', { className: 'hint', textContent: api.why() }) : null,
    ] : []))
}

/** api: { genome(), plant(genome, opts), stats(), age(), setAge(v), sprout(), season(), setSeason(v), glide(i), mode?(), hybrid?(), ... } */
export function drawEditor(api) {
  const root = $('dials'), pane = $('edit'), top = pane.scrollTop, G = api.genome(), f = FAMILIES.get(G.family), genes = genesOf(f)
  const isEngine = f.id === 'chimera' || f.id === 'grammar', stock = !f.build || isEngine
  const change = (part, opts) => api.plant({ ...bare(G), ...part }, { frame: false, ...opts })
  const pin = (k, label) => { const b = button('', () => { pins.has(k) ? pins.delete(k) : pins.add(k); b.setAttribute('aria-pressed', String(pins.has(k))) }, { className: 'pin', title: `Hold ${label.toLowerCase()} when growing new species`, 'aria-label': `Hold ${label}`, 'aria-pressed': String(pins.has(k)) }); return b }
  const hold = (group, title) => { const on = () => held(group).every(k => keep.has(k)), b = button('', e => { e.preventDefault(); const was = on(); held(group).forEach(k => was ? keep.delete(k) : keep.add(k)); root.querySelectorAll('summary .pin').forEach(p => p.sync()) }, { className: 'pin', title: `Hold all of ${title.toLowerCase()} when growing new species`, 'aria-label': `Hold ${title}`, 'aria-pressed': String(on()) }); b.sync = () => b.setAttribute('aria-pressed', String(on())); return b }
  const slider = (label, min, max, value, step, set, { key, reset } = {}) => {
    const n = el('input', { type: 'number', className: 'num', min, max, step, value: +(+value).toFixed(2), 'aria-label': `${label}, number` }), r = el('input', { type: 'range', min, max, step, value, 'aria-label': label })
    r.oninput = () => { n.value = +(+r.value).toFixed(2); set(+r.value, true) }; r.onchange = () => set(+r.value, false); n.onchange = () => { const v = Math.max(min, Math.min(max, +n.value || 0)); r.value = v; n.value = v; set(v, false) }; if (reset != null) r.ondblclick = () => { r.value = n.value = reset; set(reset, false) }
    return el('div', { className: 'slider', title: reset != null ? 'Double-click to reset' : null }, key ? pin(key, label) : el('i'), el('span', { textContent: label }), r, n)
  }
  const fold = (title, group, ...kids) => { const s = el('summary', {}, group ? hold(group, title) : null, el('span', { textContent: title })); if (group) s.append(button('Re-roll', e => { e.preventDefault(); reroll(group) }, { className: 'dice', title: `New ${title.toLowerCase()} only` })); const d = el('details', { open: open.has(title) }, s, ...kids); d.ontoggle = () => d.open ? open.add(title) : open.delete(title); return d }
  const reroll = group => { const e = evolve(G, seed(), []), part = { genes: { ...G.genes } }; for (const k in genes) if (genes[k].group === group && !pins.has(k)) part.genes[k] = e.genes[k]; for (const k in PART) if (PART[k][2] === group && !pins.has(k) && usable(k)) part[k] = e[k]; if (group === 'colour') { part.palette = e.palette; part.hue = e.hue; part.skin = e.skin } change(part) }
  const usable = k => k === 'skin' || stock || (k === 'roots' && Object.keys(f.roots).some(r => r !== 'none'))
  const keysFor = (k, table) => isEngine && SAFE_PARTS[k] ? SAFE_PARTS[k].filter(o => o in table) : Object.keys(table)
  const choice = k => { const [title, table] = PART[k]; return el('div', { className: 'choice' }, el('p', {}, pin(k, title), el('span', { textContent: title }), el('em', { textContent: pretty(G[k]) })), el('div', { className: 'parts', role: 'group', 'aria-label': title }, ...keysFor(k, table).map(o => { const b = button('', () => change({ [k]: o }), { title: pretty(o), 'aria-label': pretty(o), 'aria-pressed': String(o === G[k]) }); b.append(tile(partPic(k, o), o, { width: 48, height: 52 }), el('span', { className: 'cap', textContent: pretty(o) })); return b }))) }
  const fruitSelect = (k, g) => {
    const val = Math.round(G.genes[k] ?? g.default)
    const sel = el('select', { className: 'num', 'aria-label': g.label, style: 'flex:1;min-width:110px;text-align:left;padding:3px 6px' },
      el('option', { value: 0, textContent: 'Auto (seed)', selected: val === 0 }),
      ...FRUIT_KINDS.map((name, i) => el('option', { value: i + 1, textContent: pretty(name), selected: val === i + 1 })),
    )
    sel.onchange = () => change({ genes: { ...api.genome().genes, [k]: +sel.value } }, { record: true })
    return el('div', { className: 'slider' }, pin(k, g.label), el('span', { textContent: g.label }), sel)
  }
  const gene = (k, g) => k === 'fruitKind' ? fruitSelect(k, g) : slider(g.label, g.low, g.high, G.genes[k] ?? g.default, WHOLE.includes(k) ? 1 : 0.01, (v, draft) => change({ genes: { ...api.genome().genes, [k]: v } }, { record: !draft, draft }), { key: k, reset: g.default })
  // A family with its own build shows only the shape genes it sets (plus Height always on Shape); temperament, touch and any new group show for every plant.
  const ids = [...new Set([...Object.keys(GROUPS), ...Object.values(genes).map(g => g.group)])], groups = ids.map(id => [id, GROUPS[id] ?? pretty(id)]).map(([id, title]) => { const list = Object.entries(genes).filter(([, g]) => g.group === id && (stock || g.set || !BUILT.includes(id))), parts = Object.keys(PART).filter(k => PART[k][2] === id && usable(k)); return list.length || parts.length || id === 'shape' ? fold(title, id, ...parts.map(choice), ...(id === 'shape' ? [slider('Height', 0.2, 40, G.height, 0.1, (v, draft) => change({ height: v }, { frame: true, record: !draft, draft }), { key: 'height' })] : []), ...list.map(([k, g]) => gene(k, g))) : null })
  const now = api.stats(), hybridUi = api.mode?.() === 'hybrid' && api.hybrid ? drawHybridWorkbench(api, G) : null
  put(root,
    hybridUi,
    el('p', { className: 'stats', textContent: `${(now.triangles / 1000).toFixed(0)}k triangles, ${metres(now.height)} tall, seed ${G.seed}` }), ...groups.filter(Boolean),
    fold('Colour', 'colour', el('div', { className: 'palettes' }, ...Object.entries(PALETTES).map(([name, p]) => button('', () => change({ palette: name, hue: 0 }), { title: name, 'aria-label': name, 'aria-pressed': String(name === G.palette) })).map((b, i) => { const p = Object.values(PALETTES)[i]; b.append(...['base', 'stem', 'disc', 'rim', 'glow'].map(k => { const s = el('i'); s.style.background = p[k]; return s })); return b })), slider('Hue', -180, 180, G.hue, 1, (v, draft) => change({ hue: v }, { record: !draft, draft }), { key: 'palette', reset: 0 }), choice('skin')),
    fold('Age and season', null,
      slider('Age', 0.02, 1, api.age(), 0.01, v => api.setAge(v), { reset: 1 }),
      slider('Season', 0, 4, api.season(), 0.01, v => api.setSeason(v), { reset: 1 }),
      el('div', { className: 'row' }, button('Watch it grow', api.sprout), ...SEASONS.map((s, i) => button(s, () => api.glide(i)))),
      slider('Life stage', 0, 1, api.stage(), 0.01, (v, draft) => api.setStage(v, draft), { key: 'stage', reset: 0.4 }),
      el('div', { className: 'row' },
        button('Alive', () => api.setStage(0.4, false, 0), { 'aria-pressed': String(api.stage() < 0.72 && api.fallen() < 0.5) }),
        button('Dead', () => api.setStage(0.88, false), { 'aria-pressed': String(api.stage() >= 0.78 && api.stage() < 0.94) }),
        button('Relic', () => api.setStage(1, false), { 'aria-pressed': String(api.stage() >= 0.94) }),
        button('Fallen', () => api.setStage(Math.max(0.86, api.stage()), false, api.fallen() > 0.5 ? 0 : 1), { 'aria-pressed': String(api.fallen() > 0.5) }),
      )),
    api.work ? drawSaw(api, fold, slider) : null, api.work ? drawAfflict(api, fold, slider) : null)
  pane.scrollTop = top
}
