// Export Studio modal (<dialog closedby="any">): a format, a list of what to include with a switch each, how much detail, and what
// comes out: rigged or morph-animated GLB/glTF, FBX 7.4, OBJ + MTL, USDZ, PLY, STL, a multi-LOD bundle, an animated sprite sheet or an
// engine kit (Blender, Godot, Unity, Unreal, Three.js). The switches are src/features.js; what a format cannot hold is said plainly.
import { carriedBy, FEATURES, GROUPS, packFeatures } from '../src/features.js'
import { buildColliders, buildRig, estimateExport } from '../src/pipeline/index.js'
import { $, button, el, put, say } from './dom.js'
import { growing } from './load.js'

const TARGETS = [
  { id: 'glb', label: 'GLB: one 3D file for nearly everything', group: 'Standard 3D' },
  { id: 'gltf', label: 'glTF: the same as text', group: 'Standard 3D' },
  { id: 'fbx', label: 'FBX 7.4: Unity, Unreal, Maya', group: 'Standard 3D' },
  { id: 'obj', label: 'OBJ + MTL: a still model', group: 'Standard 3D' },
  { id: 'usdz', label: 'USDZ: view it in your room on an iPhone', group: 'Standard 3D' },
  { id: 'ply', label: 'PLY: shape and colours', group: 'Mesh and 3D print' },
  { id: 'stl', label: 'STL: shape only, for 3D printing', group: 'Mesh and 3D print' },
  { id: 'lods', label: 'LOD bundle: near, middle and far', group: 'Game bundles' },
  { id: 'kit-blender', label: 'Blender kit', group: 'Engine kits', engine: 'blender' },
  { id: 'kit-godot', label: 'Godot 4.5+ kit', group: 'Engine kits', engine: 'godot' },
  { id: 'kit-unity', label: 'Unity 6 kit', group: 'Engine kits', engine: 'unity' },
  { id: 'kit-unreal', label: 'Unreal Engine 5 kit', group: 'Engine kits', engine: 'unreal' },
  { id: 'kit-threejs', label: 'Three.js kit', group: 'Engine kits', engine: 'threejs' },
  { id: 'sprites', label: 'Sprite sheet: 8 frames (.png)', group: '2D' },
]
/** The word for a target in the switchboard's table. */
const formatOf = t => t.engine ? 'kit' : t.id

const DETAILS = [
  ['Hero', 1, 'Hero'],
  ['Game', 0.5, 'Game'],
  ['Field', 0.2, 'Field'],
  ['Far', 0.06, 'Far'],
]

const TRIANGLES = [[0, 'All'], [40000, '40k'], [20000, '20k'], [8000, '8k']]
const BONE_BUDGETS = [16, 32, 64, 128]
const TEX_SIZES = [512, 1024, 2048]

const LOOK = { glow: true, glass: true, pearl: true }
/** Starting points: a set of switches with the detail to suit. A switch not named is off. */
const PRESETS = {
  game: { name: 'Game ready', set: { target: t => ['glb', 'fbx', 'lods'].includes(t) || t.startsWith('kit') ? t : 'glb', detail: 'Game', triangles: 20000, textureSize: 1024, maxBones: 64 }, on: { ...LOOK, textures: true, relief: true, wind: true, bones: true, colliders: true, effects: true, behaviours: true } },
  mobile: { name: 'Mobile', set: { target: t => ['glb', 'fbx', 'lods'].includes(t) || t.startsWith('kit') ? t : 'glb', detail: 'Field', triangles: 8000, textureSize: 512, maxBones: 16 }, on: { ...LOOK, textures: true, wind: true, bones: true, colliders: true } },
  film: { name: 'Film quality', set: { target: () => 'glb', detail: 'Hero', triangles: 0, textureSize: 2048, maxBones: 128 }, on: { ...LOOK, finish: true, textures: true, relief: true, wind: true, bones: true, grow: true, open: true, touch: true } },
  print: { name: '3D print', set: { target: () => 'stl', detail: 'Hero', triangles: 0 }, on: {} },
}
const FIRST = { ...LOOK, textures: true, relief: true, wind: true, bones: true, colliders: true }

// Remember user's last export choices across opens.
const state = {
  target: 'glb',
  preset: null,
  features: { ...FIRST },
  maxBones: 64,
  textureSize: 1024,
  detail: 'Game',
  triangles: 0, // about the most the plant may have, 0 all it has
}
/** The switches as a few letters for a link, "" while they are as the page first sets them. */
export const exportLink = () => Object.keys({ ...state.features, ...FIRST }).every(id => !!state.features[id] === !!FIRST[id]) ? '' : packFeatures({ ...Object.fromEntries([...FEATURES.keys()].map(id => [id, false])), ...state.features })
/** Takes the switches of a link. */
export const setExportFeatures = features => { state.features = { ...LOOK, wind: true, ...features }; state.preset = null }

let fallbackWired = false
let exporting = false

function wireClosedByFallback(dialog) {
  if (fallbackWired || 'closedBy' in HTMLDialogElement.prototype) return
  fallbackWired = true
  const outside = e => {
    const r = dialog.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  let pressedOutside = false
  dialog.addEventListener('pointerdown', e => { pressedOutside = outside(e) })
  dialog.addEventListener('pointerup', e => { if (pressedOutside && outside(e)) dialog.close() })
}

function radioRow(name, options, current, onChange) {
  return el('div', { className: 'exp-radios' }, ...options.map(([val, label]) => {
    const id = `exp-${name}-${val}`
    const checked = String(val) === String(current)
    const input = el('input', { type: 'radio', id, name, value: String(val), checked, onchange: () => onChange(val) })
    return el('div', { className: 'exp-radio' }, input, el('label', { for: id, textContent: label }))
  }))
}

const FORMAT_WORDS = { glb: 'GLB', gltf: 'glTF', fbx: 'FBX', obj: 'OBJ', usdz: 'USDZ', ply: 'PLY', stl: 'STL', lods: 'The LOD bundle', kit: 'The kit' }
/** One switch: its name, what it is, and what this format makes of it. */
function switchRow(f, on, note, onChange) {
  const id = `exp-f-${f.id}`, input = el('input', { type: 'checkbox', role: 'switch', id, name: f.id, checked: on, onchange: () => onChange(input.checked) })
  return el('label', { className: 'exp-switch', for: id }, el('span', { className: 'exp-what' }, el('b', { textContent: f.name }), el('small', { textContent: note || f.about })), input)
}
const size = n => n > 1e6 ? `${(n / 1e6).toFixed(n > 1e7 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`
const listed = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/**
 * openExportDialog({ genome, made, meshData, detailName, growNow, stage, save, overlayState, toggleOverlay })
 * Opens the native modal Export Studio dialog.
 */
export function openExportDialog({ genome, made = {}, meshData, detailName, growNow, stage, save, overlayState, toggleOverlay }) {
  const dialog = $('export-dialog')
  if (!dialog || !genome) return
  wireClosedByFallback(dialog)
  if (!dialog.dataset.initDetail && detailName) {
    state.detail = detailName
    dialog.dataset.initDetail = '1'
  }

  let statusEl = null
  let submitBtn = null
  const currentTarget = () => TARGETS.find(t => t.id === state.target) ?? TARGETS[0]

  // What this plant has is read once, by the code that writes the files, which comes when the panel opens.
  let has = null, carry = null
  import('../src/pipeline/carry.js').then(c => { carry = c; has = new Set(c.featuresFor(meshData ?? { genome }).map(f => f.id)); if (dialog.open) render() }, () => { has = new Set(FEATURES.keys()); if (dialog.open) render() })
  // The plant as it will be written: grown in the worker when the detail changes, and used again for the file itself.
  const grown = new Map(), rigs = new WeakMap(); let turn = 0
  const detailOf = () => DETAILS.find(x => x[0] === state.detail)?.[1] ?? 0.5
  const plantNow = () => { const k = `${detailOf()}:${state.triangles}`; if (!grown.has(k)) { const p = growNow(genome, { detail: detailOf(), triangles: state.triangles, ...made }); p.catch(() => grown.delete(k)); grown.clear(); grown.set(k, p) } return grown.get(k) }
  const rigOf = d => { let r = rigs.get(d); if (!r) rigs.set(d, r = new Map()); if (!r.has(state.maxBones)) r.set(state.maxBones, buildRig(d, { maxBones: state.maxBones })); return r.get(state.maxBones) }
  const optionsNow = t => ({ triangles: state.triangles, detail: detailOf(), maxBones: state.maxBones, textureSize: state.textureSize, features: featuresNow(t) })
  /** Every switch by name, so nothing is left to an exporter's own habits. One this plant has nothing for is left out. */
  const featuresNow = t => Object.fromEntries([...FEATURES.values()].filter(f => !has || has.has(f.id)).map(f => [f.id, !!state.features[f.id] && carriedBy(f.id, formatOf(t)).how !== 'no']))

  async function estimate() {
    const mine = ++turn, t = currentTarget(), out = statusEl; if (!out || exporting) return
    if (t.id === 'sprites') { out.textContent = '8 pictures of 256 pixels in one PNG'; return }
    out.textContent = 'Growing it at this detail to see how big it is…'
    try {
      const d = await plantNow(); if (mine !== turn) return
      const f = featuresNow(t), e = estimateExport(d, formatOf(t), { ...optionsNow(t), bones: f.bones ? rigOf(d).bones.length : 0 })
      put(out, ...[['Triangles', e.triangles.toLocaleString()], ['Bones', e.bones ? String(e.bones) : 'none'], ['File', `about ${size(e.bytes)}`]].map(([k, v]) => el('span', {}, el('small', { textContent: k }), el('b', { textContent: v }))))
    } catch (err) { console.error(err); if (mine === turn) out.textContent = 'Could not work out its size. Export may still work.' }
  }

  async function runExport(e) {
    e.preventDefault()
    if (exporting) return
    exporting = true
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Exporting…' }
    if (statusEl) statusEl.textContent = 'Building mesh, bones and textures…'
    const t = currentTarget()
    try {
      if (t.id === 'sprites') {
        if (statusEl) statusEl.textContent = 'Capturing 8 animation frames…'
        const url = await stage.snapshotSheet({ frames: 8, frameSize: 256, seconds: 6 })
        save(url, 'png', `${genome.name.latin}-sheet`)
        say('Saved 8-frame sprite sheet')
        dialog.close()
        return
      }

      const [exp, d] = await Promise.all([import('../src/three/export.js'), t.id === 'lods' ? null : plantNow()]), opts = optionsNow(t), f = opts.features
      if (statusEl) statusEl.textContent = f.textures ? `Painting ${state.textureSize} px textures and packing…` : 'Packing…'

      const name = genome.name.latin, make = { glb: 'exportGLB', gltf: 'exportGLTF', fbx: 'exportFBX', obj: 'exportOBJ', usdz: 'exportUSDZ', ply: 'exportPLY', stl: 'exportSTL' }[t.id]
      // Switches left out are for features this plant has nothing of; older options are off unless a switch says so.
      const plain = { textures: false, colliders: false, rig: false, lods: false }
      const blob = t.id === 'lods' ? await growing(() => exp.exportLODBundle({ genome, made }, { ...plain, ...opts }))
        : t.engine ? await (f.lods ? growing : run => run())(() => exp.exportEngineKit(d, { ...plain, ...opts, engine: t.engine }))
        : await exp[make](d, { ...plain, ...opts })
      const ext = blob.type === 'application/zip' ? 'zip' : t.id, stem = t.engine ? `${name}-${t.engine}-kit` : ext === 'zip' ? `${name}-${t.id}` : name

      if (blob) {
        save(URL.createObjectURL(blob), ext, stem)
        say(`Exported ${stem.toLowerCase().replace(/\s+/g, '-')}.${ext}`)
        dialog.close()
      }
    } catch (err) {
      console.error(err)
      if (statusEl) statusEl.textContent = `Export failed: ${err.message || 'see console'}`
      say('Could not export this plant')
    } finally {
      exporting = false
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Export' }
    }
  }

  /** Turning one on may need another; turning one off takes along what is useless without it. */
  function flip(id, on) {
    state.preset = null; state.features[id] = on
    if (on) for (const n of FEATURES.get(id).needs) state.features[n] = true
    else for (const f of FEATURES.values()) if (f.needs.includes(id)) state.features[f.id] = false
    if (on && id === 'wind' && state.target === 'fbx') state.features.bones = true
    render(`exp-f-${id}`)
  }
  function start(id) {
    const p = PRESETS[id]; state.preset = id; Object.assign(state, p.set, { target: p.set.target(state.target) }); state.features = { ...p.on }; render(`exp-preset-${id}`)
  }

  function render(focus = null) {
    const t = currentTarget(), format = formatOf(t), top = dialog.scrollTop

    const groups = new Map()
    for (const item of TARGETS) {
      if (!groups.has(item.group)) groups.set(item.group, [])
      groups.get(item.group).push(item)
    }

    const formatSelect = el('select', {
      id: 'exp-target', name: 'target', autofocus: true,
      onchange: () => { state.target = formatSelect.value; state.preset = null; render('exp-target') },
    }, ...[...groups].map(([grp, items]) =>
      el('optgroup', { label: grp }, ...items.map(it =>
        el('option', { value: it.id, textContent: it.label, selected: it.id === state.target }),
      )),
    ))

    const mine = [...FEATURES.values()].filter(f => has?.has(f.id)), can = mine.filter(f => carriedBy(f.id, format).how !== 'no'), cannot = mine.filter(f => carriedBy(f.id, format).how === 'no')
    // What it makes of a feature, when that is not simply "it is in there".
    const note = f => { const { how, why } = carriedBy(f.id, format); return how === 'full' && !why || !state.features[f.id] ? '' : how === 'data' ? `${f.about}. Comes as data for your game to use` : why ? `${why[0].toUpperCase()}${why.slice(1)}` : '' }
    const rows = Object.entries(GROUPS).flatMap(([g, title]) => { const own = can.filter(f => f.group === g); return own.length ? [el('h3', { textContent: title }), ...own.map(f => switchRow(f, !!state.features[f.id], note(f), v => flip(f.id, v)))] : [] })
    const wanted = cannot.filter(f => state.features[f.id]), kindOf = FORMAT_WORDS[format]

    const ov = overlayState(), on = featuresNow(t)
    statusEl = el('p', { className: 'exp-status', role: 'status' })
    submitBtn = el('button', { type: 'submit', className: 'primary', textContent: 'Export' })

    const form = el('form', { className: 'exp-form', onsubmit: runExport },
      el('div', { className: 'exp-presets', role: 'group', 'aria-label': 'Start from' }, ...Object.entries(PRESETS).map(([id, p]) => button(p.name, () => start(id), { id: `exp-preset-${id}`, 'aria-pressed': String(state.preset === id) }))),
      el('div', { className: 'exp-field' },
        el('label', { for: 'exp-target', textContent: 'Format' }),
        formatSelect,
      ),

      t.id !== 'sprites' && el('fieldset', { className: 'exp-group exp-include' },
        el('legend', { textContent: 'Include' }),
        !has && el('p', { className: 'exp-note', textContent: 'Looking at what this plant has…' }),
        ...rows,
        has && !rows.length && el('p', { className: 'exp-note', textContent: `${kindOf} holds the shape of the plant and nothing else.` }),
        cannot.length > 0 && rows.length > 0 && el('p', { className: `exp-note${wanted.length ? ' loud' : ''}`, textContent: `${kindOf} cannot hold ${listed((wanted.length ? wanted : cannot).map(f => f.name.toLowerCase()))}.${!wanted.length ? '' : wanted.every(f => carriedBy(f.id, 'glb').how !== 'no') ? ' You had switched that on: GLB can.' : ' You had switched that on.'}` }),
      ),

      t.id !== 'sprites' && el('fieldset', { className: 'exp-group' },
        el('legend', { textContent: 'Size' }),
        t.id !== 'lods' && el('div', { className: 'exp-sub' }, el('span', { className: 'exp-sub-lbl', textContent: 'Detail' }), radioRow('detail', DETAILS.map(([k, , lbl]) => [k, lbl]), state.detail, v => { state.preset = null; state.detail = v; render(`exp-detail-${v}`) })),
        el('div', { className: 'exp-sub' }, el('span', { className: 'exp-sub-lbl', textContent: 'Triangles, at most' }), radioRow('triangles', TRIANGLES, state.triangles, v => { state.preset = null; state.triangles = v; render(`exp-triangles-${v}`) })),
        on.bones && el('div', { className: 'exp-sub' }, el('span', { className: 'exp-sub-lbl', textContent: 'Bones, at most' }), radioRow('bones', BONE_BUDGETS.map(n => [n, String(n)]), state.maxBones, v => { state.preset = null; state.maxBones = +v; render(`exp-bones-${v}`) })),
        on.textures && el('div', { className: 'exp-sub' }, el('span', { className: 'exp-sub-lbl', textContent: 'Texture size, pixels' }), radioRow('texsize', TEX_SIZES.map(n => [n, String(n)]), state.textureSize, v => { state.preset = null; state.textureSize = +v; render(`exp-texsize-${v}`) })),
      ),

      el('div', { className: 'exp-foot' },
        statusEl,
        button(ov.bones || ov.colliders ? 'Hide bones' : 'Show bones', () => {
          const next = !(ov.bones || ov.colliders)
          toggleOverlay(next, next)
          dialog.close()
        }, { className: 'ghost', title: 'Show the bones and collision shapes on the plant' }),
        el('div', { className: 'exp-foot-right' },
          button('Cancel', () => dialog.close(), { className: 'ghost' }),
          submitBtn,
        ),
      ),
    )

    put(dialog,
      el('header', {},
        el('div', {},
          el('h1', { id: 'export-title', textContent: 'Export' }),
          el('p', { className: 'exp-subhead', textContent: `${genome.name.common} (${genome.name.latin})` }),
        ),
        button('Close', () => dialog.close(), { className: 'close', 'aria-label': 'Close export dialog' }),
      ),
      form,
    )
    // The panel is drawn anew at each change: stay where the hand was.
    dialog.scrollTop = top; if (focus) $(focus)?.focus({ preventScroll: true })
    estimate()
  }

  render()
  if (!dialog.open) { dialog.showModal(); dialog.scrollTop = 0 }
}
