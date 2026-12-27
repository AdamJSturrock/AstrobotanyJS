// Share: a 3D file at one press, the full export dialog, links, code and pictures.
import { action, note, toggle } from '../controls.js'

let making = false
export function model(host, api) {
  const quick = action('download', making ? 'Making it…' : 'Download GLB', 'Bones, wind, textures. Opens nearly everywhere', async () => {
    if (making) return; making = true; quick.disabled = true; quick.querySelector('b').textContent = 'Making it…'; api.say('Making the file: textures take a few seconds', 6000)
    try {
      const g = api.genome(), [{ exportGLB }, d] = await Promise.all([import('../../src/three/export.js'), api.growNow(g, { detail: 0.5 })])
      const file = await exportGLB(d, { detail: 0.5, rig: true, maxBones: 64, animate: true, windClip: true, textures: true, textureSize: 1024, normalMap: true, colliders: true })
      api.save(URL.createObjectURL(file), 'glb', g.name.latin); api.say(`Saved ${g.name.common}.glb`)
    } catch (e) { console.error(e); api.say('The file could not be made. Try “More formats”.', 6000) } finally { making = false; api.refresh() }
  }, { className: 'action first', disabled: making })
  host.replaceChildren(quick, action('formats', 'More formats', 'FBX, USDZ, OBJ, 3D print, Unity, Unreal, Godot, Blender, sprites', api.openExport, { 'aria-haspopup': 'dialog', 'data-act': 'export' }), note('Free to use in your own games, films and prints (MIT).'))
}
export function link(host, api) {
  const plant = api.mode() === 'grow' || api.mode() === 'hybrid'
  host.replaceChildren(...(navigator.share ? [action('share', 'Send it', 'With any app on this device', () => navigator.share({ title: plant ? api.genome().name.common : 'AstrobotanyJS', url: api.shareUrl() }).catch(() => {}), { className: 'action first' })] : []), action('link', 'Copy link', plant ? 'Opens this exact plant' : 'Opens this view', api.copyLink, navigator.share ? {} : { className: 'action first' }), plant ? action('code', 'Copy code', 'The JavaScript that grows it in three.js', api.copyCode) : '')
}
export const picture = (host, api) => host.replaceChildren(action('picture', 'Save picture', 'What you see now, as a PNG', api.savePicture, { className: 'action first' }), note('Turn it, change the sky, then save. Panels are left out.'))
export function inside(host, api) {
  const o = api.overlay(), s = api.stats()
  host.replaceChildren(note(`${Math.round(s.triangles).toLocaleString('en')} triangles, seed ${api.genome().seed}.`), toggle('Bones', 'The skeleton a game bends it by', o.bones, v => api.setOverlay({ bones: v })), toggle('Colliders', 'What a player would bump into', o.colliders, v => api.setOverlay({ colliders: v })), toggle('Figures on screen', 'Name, seed and triangles in the corners', api.hud(), api.setHud))
}
