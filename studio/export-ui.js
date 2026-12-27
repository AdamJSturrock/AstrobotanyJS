// Export Studio modal (<dialog closedby="any">): lets users export any grown plant as a rigged or
// morph-animated GLB/glTF, rigged ASCII FBX 7.4, OBJ + MTL + PBR ZIP, USDZ, PLY, STL, Multi-LOD
// Bundle, animated Sprite Sheet, or tailored Engine Kit (Blender, Godot, Unity, Unreal, Three.js).
import { buildColliders, buildRig } from '../src/pipeline/index.js'
import { $, button, el, put, say } from './dom.js'
import { growing } from './load.js'

const TARGETS = [
  { id: 'glb', label: 'GLB — Binary 3D model (.glb)', group: 'Standard 3D', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true },
  { id: 'gltf', label: 'glTF — Embedded JSON 3D (.gltf)', group: 'Standard 3D', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true },
  { id: 'fbx', label: 'FBX 7.4 — Rigged + PBR textures (.zip / .fbx)', group: 'Standard 3D', supportsRig: true, supportsMorph: false, supportsTex: true, supportsColliders: true },
  { id: 'obj', label: 'OBJ + MTL — Mesh + PBR textures (.zip / .obj)', group: 'Standard 3D', supportsRig: false, supportsMorph: false, supportsTex: true, supportsColliders: true },
  { id: 'usdz', label: 'USDZ — Apple AR / Quick Look (.usdz)', group: 'Standard 3D', supportsRig: false, supportsMorph: false, supportsTex: false, supportsColliders: false },
  { id: 'ply', label: 'PLY — Binary vertex-colour mesh (.ply)', group: 'Mesh & 3D Print', supportsRig: false, supportsMorph: false, supportsTex: false, supportsColliders: false },
  { id: 'stl', label: 'STL — Binary triangle mesh (.stl)', group: 'Mesh & 3D Print', supportsRig: false, supportsMorph: false, supportsTex: false, supportsColliders: false },
  { id: 'lods', label: 'LOD Bundle — 3 detail GLBs + lods.json (.zip)', group: 'Game Bundles', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true },
  { id: 'kit-blender', label: 'Blender Kit — GLB + Python importer (.zip)', group: 'Engine Kits', engine: 'blender', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true, supportsLods: true },
  { id: 'kit-godot', label: 'Godot 4.5+ Kit — GLB + GDScript + Wind shader (.zip)', group: 'Engine Kits', engine: 'godot', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true, supportsLods: true },
  { id: 'kit-unity', label: 'Unity 6 Kit — GLB + C# Colliders + HLSL (.zip)', group: 'Engine Kits', engine: 'unity', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true, supportsLods: true },
  { id: 'kit-unreal', label: 'Unreal Engine 5 Kit — GLB + Python + HLSL (.zip)', group: 'Engine Kits', engine: 'unreal', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true, supportsLods: true },
  { id: 'kit-threejs', label: 'Three.js Kit — GLB + Skinned loader (.zip)', group: 'Engine Kits', engine: 'threejs', supportsRig: true, supportsMorph: true, supportsTex: true, supportsColliders: true, supportsLods: true },
  { id: 'sprites', label: 'Sprite Sheet — 8-frame animation strip (.png)', group: '2D & Sprites', supportsRig: false, supportsMorph: false, supportsTex: false, supportsColliders: false },
]

const DETAILS = [
  ['Hero', 1, 'Hero (1.0)'],
  ['Game', 0.5, 'Game (0.5)'],
  ['Field', 0.2, 'Field (0.2)'],
  ['Far', 0.06, 'Far (0.06)'],
]

const TRIANGLES = [[0, 'All'], [40000, '40k'], [20000, '20k'], [8000, '8k']]
const BONE_BUDGETS = [16, 32, 64, 128]
const TEX_SIZES = [512, 1024, 2048]

// Remember user's last export choices across opens.
const state = {
  target: 'glb',
  motion: 'rig', // 'rig' | 'morph' | 'static'
  maxBones: 64,
  windClip: true,
  growClip: false,
  materials: 'pbr', // 'pbr' | 'vertex'
  textureSize: 1024,
  normalMap: true,
  detail: 'Game',
  triangles: 0, // about the most the plant may have, 0 all it has
  colliders: true,
  lods: false,
}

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

function checkRow(id, name, label, checked, onChange) {
  const input = el('input', { type: 'checkbox', id, name, checked, onchange: () => onChange(input.checked) })
  return el('div', { className: 'exp-check' }, input, el('label', { for: id, textContent: label }))
}

/**
 * openExportDialog({ genome, meshData, detailName, growNow, stage, save, overlayState, toggleOverlay })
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

  const estimate = () => {
    if (!meshData) return ''
    const rig = buildRig(meshData, { maxBones: state.maxBones })
    const caps = buildColliders(meshData, { rig })
    const t = currentTarget()
    const parts = [`${Math.round(meshData.triangles).toLocaleString()} tris (current view)`]
    if (t.supportsRig && state.motion === 'rig') parts.push(`${rig.bones.length} bones (${rig.meta.source})`)
    if (t.supportsColliders && state.colliders) parts.push(`${caps.length} collision capsules`)
    if (t.supportsTex && state.materials === 'pbr') parts.push(`${state.textureSize}px PBR maps`)
    return parts.join(' · ')
  }

  async function runExport(e) {
    e.preventDefault()
    if (exporting) return
    exporting = true
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Exporting…' }
    if (statusEl) statusEl.textContent = 'Building mesh, rig and textures…'
    const t = currentTarget()
    const detailVal = DETAILS.find(x => x[0] === state.detail)?.[1] ?? 0.5
    try {
      if (t.id === 'sprites') {
        if (statusEl) statusEl.textContent = 'Capturing 8 animation frames…'
        const url = await stage.snapshotSheet({ frames: 8, frameSize: 256, seconds: 6 })
        save(url, 'png', `${genome.name.latin}-sheet`)
        say('Saved 8-frame sprite sheet')
        dialog.close()
        return
      }

      const [exp, d] = await Promise.all([
        import('../src/three/export.js'),
        t.id === 'lods' ? Promise.resolve(null) : growNow(genome, { detail: detailVal, triangles: state.triangles }),
      ])

      const isRig = t.supportsRig && state.motion === 'rig'
      const isMorph = t.supportsMorph && state.motion === 'morph'
      const useTex = t.supportsTex && state.materials === 'pbr'
      const common = {
        detail: detailVal,
        triangles: state.triangles,
        rig: isRig,
        maxBones: state.maxBones,
        animate: isRig || isMorph,
        windClip: isRig && state.windClip,
        grow: isMorph && state.growClip ? 5 : 0,
        textures: useTex,
        textureSize: state.textureSize,
        normalMap: useTex && state.normalMap,
        colliders: t.supportsColliders && state.colliders,
      }

      if (statusEl) {
        statusEl.textContent = useTex
          ? `Baking ${state.textureSize}px PBR maps & packing ${t.id.toUpperCase()}…`
          : `Packing ${t.id.toUpperCase()}…`
      }

      let blob, ext, stem = genome.name.latin
      if (t.id === 'glb') { blob = await exp.exportGLB(d, common); ext = 'glb' }
      else if (t.id === 'gltf') { blob = await exp.exportGLTF(d, common); ext = 'gltf' }
      else if (t.id === 'fbx') { blob = await exp.exportFBX(d, { ...common, zip: useTex || common.colliders }); ext = (useTex || common.colliders) ? 'zip' : 'fbx'; stem = `${genome.name.latin}-fbx` }
      else if (t.id === 'obj') { blob = await exp.exportOBJ(d, { ...common, zip: useTex || common.colliders }); ext = (useTex || common.colliders) ? 'zip' : 'obj'; stem = `${genome.name.latin}-obj` }
      else if (t.id === 'usdz') { blob = await exp.exportUSDZ(d, { detail: detailVal }); ext = 'usdz' }
      else if (t.id === 'ply') { blob = await exp.exportPLY(d, { detail: detailVal }); ext = 'ply' }
      else if (t.id === 'stl') { blob = await exp.exportSTL(d, { detail: detailVal }); ext = 'stl' }
      else if (t.id === 'lods') { blob = await growing(() => exp.exportLODBundle({ genome, made }, common)); ext = 'zip'; stem = `${genome.name.latin}-lods` }
      else if (t.engine) { blob = await (state.lods ? growing : run => run())(() => exp.exportEngineKit(d, { ...common, engine: t.engine, lods: state.lods })); ext = 'zip'; stem = `${genome.name.latin}-${t.engine}-kit` }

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

  function render() {
    const t = currentTarget()
    if (!t.supportsRig && state.motion === 'rig') state.motion = t.supportsMorph ? 'morph' : 'static'
    if (!t.supportsMorph && state.motion === 'morph') state.motion = t.supportsRig ? 'rig' : 'static'

    const groups = new Map()
    for (const item of TARGETS) {
      if (!groups.has(item.group)) groups.set(item.group, [])
      groups.get(item.group).push(item)
    }

    const formatSelect = el('select', {
      id: 'exp-target', name: 'target', autofocus: true,
      onchange: () => { state.target = formatSelect.value; render() },
    }, ...[...groups].map(([grp, items]) =>
      el('optgroup', { label: grp }, ...items.map(it =>
        el('option', { value: it.id, textContent: it.label, selected: it.id === state.target }),
      )),
    ))

    const motionOptions = []
    if (t.supportsRig) motionOptions.push(['rig', 'Skeletal Rig (Bones)'])
    if (t.supportsMorph) motionOptions.push(['morph', 'Morph Targets (Organic loop)'])
    motionOptions.push(['static', 'Static (Bind pose)'])

    const ov = overlayState()
    statusEl = el('p', { className: 'exp-status', role: 'status', textContent: estimate() })
    submitBtn = el('button', { type: 'submit', className: 'primary', textContent: 'Export' })

    const form = el('form', { className: 'exp-form', onsubmit: runExport },
      el('div', { className: 'exp-field' },
        el('label', { for: 'exp-target', textContent: 'Format & target engine' }),
        formatSelect,
      ),

      t.id !== 'sprites' && t.id !== 'lods' && el('fieldset', { className: 'exp-group' },
        el('legend', { textContent: 'Mesh detail' }),
        radioRow('detail', DETAILS.map(([k, , lbl]) => [k, lbl]), state.detail, v => { state.detail = v; render() }),
      ),

      t.id !== 'sprites' && el('fieldset', { className: 'exp-group' },
        el('legend', { textContent: 'Triangles, at most' }),
        radioRow('triangles', TRIANGLES, state.triangles, v => { state.triangles = v; render() }),
      ),

      (t.supportsRig || t.supportsMorph) && el('fieldset', { className: 'exp-group' },
        el('legend', { textContent: 'Animation & rig' }),
        radioRow('motion', motionOptions, state.motion, v => { state.motion = v; render() }),
        state.motion === 'rig' && t.supportsRig && el('div', { className: 'exp-sub' },
          el('span', { className: 'exp-sub-lbl', textContent: 'Bone budget' }),
          radioRow('bones', BONE_BUDGETS.map(n => [n, `${n} bones`]), state.maxBones, v => { state.maxBones = +v; render() }),
          t.id !== 'fbx' && checkRow('exp-wind', 'windClip', 'Include looping Wind animation clip', state.windClip, v => { state.windClip = v }),
        ),
        state.motion === 'morph' && t.supportsMorph && el('div', { className: 'exp-sub' },
          checkRow('exp-grow', 'growClip', 'Include Grow-from-sprout clip (doubles size)', state.growClip, v => { state.growClip = v }),
        ),
      ),

      t.supportsTex && el('fieldset', { className: 'exp-group' },
        el('legend', { textContent: 'Materials & UV baking' }),
        radioRow('materials', [['pbr', 'Baked PBR Textures (UVs + Glow + ORM)'], ['vertex', 'Vertex Colours (Lightweight)']], state.materials, v => { state.materials = v; render() }),
        state.materials === 'pbr' && el('div', { className: 'exp-sub' },
          el('span', { className: 'exp-sub-lbl', textContent: 'Texture resolution' }),
          radioRow('texsize', TEX_SIZES.map(n => [n, `${n} px`]), state.textureSize, v => { state.textureSize = +v; render() }),
          checkRow('exp-normal', 'normalMap', 'Bake organic micro-detail Normal map', state.normalMap, v => { state.normalMap = v }),
        ),
      ),

      (t.supportsColliders || t.supportsLods) && el('fieldset', { className: 'exp-group' },
        el('legend', { textContent: 'Game engine extras' }),
        t.supportsColliders && checkRow('exp-colliders', 'colliders', 'Include trunk & branch collision capsules', state.colliders, v => { state.colliders = v; render() }),
        t.supportsLods && checkRow('exp-lods', 'lods', 'Bundle 3 LOD levels (LOD0 / LOD1 / LOD2)', state.lods, v => { state.lods = v }),
      ),

      statusEl,

      el('div', { className: 'exp-foot' },
        button(ov.bones || ov.colliders ? 'Hide Bones & Colliders' : 'Preview Bones & Colliders', () => {
          const next = !(ov.bones || ov.colliders)
          toggleOverlay(next, next)
          dialog.close()
        }, { className: 'ghost' }),
        el('div', { className: 'exp-foot-right' },
          button('Cancel', () => dialog.close(), { className: 'ghost' }),
          submitBtn,
        ),
      ),
    )

    put(dialog,
      el('header', {},
        el('div', {},
          el('h1', { id: 'export-title', textContent: 'Export 3D Asset' }),
          el('p', { className: 'exp-subhead', textContent: `${genome.name.common} (${genome.name.latin})` }),
        ),
        button('Close', () => dialog.close(), { className: 'close', 'aria-label': 'Close export dialog' }),
      ),
      form,
    )
  }

  render()
  if (!dialog.open) dialog.showModal()
}
