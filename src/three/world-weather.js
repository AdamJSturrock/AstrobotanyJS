// What falls or drifts through a world's air: rain, snow, ash, embers, dust and spores. One instanced mesh of small quads that follows the
// camera: each drop has its own place in a box that wraps round you, so nothing is ever moved by the CPU.
import * as THREE from 'three/webgpu'
import { cameraPosition, cameraProjectionMatrix, cameraViewMatrix, float, Fn, fract, hash, instanceIndex, mix, positionGeometry, sin, uniform, uv, vec2, vec3, vec4, varying, smoothstep } from 'three/tsl'

/** fall m/s, across m/s, size m, long: how far it is drawn out, how much closes the sky in, glow: lit by itself. */
export const WEATHERS = {
  clear: { amount: 0, storm: 0 }, mist: { amount: 0, storm: 0.45, wind: 0.5 }, rain: { amount: 1, storm: 0.62, fall: 13, across: 2, size: 0.011, long: 38, color: '#cfe3f5', alpha: 0.42, wind: 1.4 }, storm: { amount: 1, storm: 1, fall: 15, across: 7, size: 0.013, long: 44, color: '#d7e6f5', alpha: 0.5, wind: 2.4 },
  snow: { amount: 0.9, storm: 0.4, fall: 1.1, across: 1.3, size: 0.026, long: 1, color: '#ffffff', alpha: 0.9, sway: 0.7, wind: 1 }, ash: { amount: 0.7, storm: 0.45, fall: 0.6, across: 1, size: 0.028, long: 1, color: '#8d8480', alpha: 0.8, sway: 1, wind: 0.9 }, embers: { amount: 0.45, storm: 0.15, fall: -0.9, across: 1.2, size: 0.02, long: 1.6, color: '#ff8a2a', alpha: 1, sway: 1.2, glow: 3, wind: 1 },
  dust: { amount: 0.9, storm: 0.8, fall: 0.05, across: 9, size: 0.02, long: 12, color: '#e0b98a', alpha: 0.3, sway: 0.6, wind: 2.2 }, spores: { amount: 0.5, storm: 0.12, fall: -0.12, across: 0.35, size: 0.028, long: 1, color: null, alpha: 0.95, sway: 1.4, glow: 1.6, wind: 0.8 },
}
export function createWeather(air, { count = 5000 } = {}) {
  const { uniforms: u, climate } = air, k = { fall: uniform(1), across: uniform(1), size: uniform(0.02), long: uniform(1), color: uniform(new THREE.Color('#fff')), alpha: uniform(0), sway: uniform(0), glow: uniform(0) }, box = vec3(26, 15, 26)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), shine = varying(float(1), 'vDrop'), t = u.time
  m.vertexNode = Fn(() => {
    const i = instanceIndex, r = o => hash(i.mul(5).add(o)), speed = r(3).mul(0.5).add(0.75), move = vec3(u.wind.x.mul(k.across), k.fall.negate(), u.wind.y.mul(k.across)).toVar()
    const p = vec3(r(0), r(1), r(2)).mul(box).add(move.mul(t).mul(speed)).add(vec3(sin(t.mul(0.9).add(r(0).mul(40))), sin(t.mul(0.6).add(r(1).mul(40))).mul(0.4), sin(t.mul(0.8).add(r(2).mul(40)))).mul(k.sway)).toVar()
    const at = fract(p.sub(cameraPosition).div(box)).sub(0.5).mul(box).toVar(), eye = cameraViewMatrix.mul(vec4(at.add(cameraPosition), 1)).toVar(), along = cameraViewMatrix.mul(vec4(move.normalize(), 0)).xy.toVar(), l = along.length().max(0.05).toVar(), y = along.div(l), x = vec2(y.y.negate(), y.x), wide = k.size.mul(r(4).mul(0.8).add(0.6))
    shine.assign(smoothstep(13, 8, at.length()).mul(smoothstep(0.4, 1.4, eye.z.negate()))); const q = eye.xy.add(x.mul(positionGeometry.x).mul(wide)).add(y.mul(positionGeometry.y).mul(wide).mul(mix(1, k.long, l.min(1)))); return cameraProjectionMatrix.mul(vec4(q, eye.z, 1))
  })()
  const soft = smoothstep(0.5, 0.1, uv().sub(0.5).length()); m.colorNode = k.color.mul(mix(u.horizon.mul(0.9).add(u.sunColor.mul(u.light).mul(0.35)), vec3(1), k.glow.min(1))).mul(k.glow.max(1)); m.opacityNode = soft.mul(k.alpha).mul(shine)
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), m, count); mesh.name = 'weather'; mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.count = 0; mesh.visible = false; let now = null, amount = 0, share = 1, full = 0
  return {
    mesh, get name() { return now }, get amount() { return amount },
    /** set('snow', 0..1). Returns how far the sky closes in and how hard the wind blows. */
    set(name, a = 1) {
      const w = WEATHERS[name]; if (!w) throw new RangeError(`Unknown weather "${name}". Known: ${Object.keys(WEATHERS).join(', ')}`); now = name; amount = a
      if (w.amount) { for (const q of ['fall', 'across', 'size', 'long', 'alpha']) k[q].value = w[q]; k.sway.value = w.sway ?? 0; k.glow.value = w.glow ?? 0; k.color.value.set(w.color ?? climate.colours.glow); if (climate.liquid?.kind === 'methane' && name === 'rain') { k.fall.value = 4; k.color.value.set('#e8a860') } if (climate.liquid?.kind === 'acid' && (name === 'rain' || name === 'storm')) k.color.value.set('#dff08a'); if (climate.liquid?.kind === 'lava' && name === 'storm') { k.fall.value = 2; k.long.value = 3; k.color.value.set('#6b5f5a') } }
      full = Math.round(count * (w.amount ?? 0) * a); mesh.count = Math.round(full * share); mesh.visible = mesh.count > 0; return { storm: w.storm * a, wind: 1 + ((w.wind ?? 0.6) - 1) * a }
    },
    /** Draws only a share of the drops. */ thin(v) { share = v; mesh.count = Math.round(full * share); mesh.visible = mesh.count > 0 },
    dispose() { mesh.geometry.dispose(); m.dispose(); mesh.removeFromParent() },
  }
}
