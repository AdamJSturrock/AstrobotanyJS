// Draws plants that burn, freeze and fall ill (src/afflict), in WebGPU and WebGL2 alike. A plant nobody has touched keeps its own material
// and costs nothing. What happens to a plant is eight bytes per patch of its skin in one small texture; the vertices know which patches
// they belong to, and the skin's own grain cuts the front per pixel. Flames, smoke, embers, spores and ice glitter come from src/three/fx.js.
//
//   const ills = createAfflictions(field, { on: e => ... }); scene.add(ills)
//   ills.start(hit, { kind: 'burn' })                      // hit: what a Raycaster gives, or start(plant, point, { kind })
//   each frame: ills.update(dt)
import * as THREE from 'three/webgpu'
import { attribute, cos, cross, float, If, instanceIndex, ivec2, mix, normalLocal, sin, smoothstep, textureLoad, texture, uniform, uniformArray, varyingProperty, vec3, vec4, vertexIndex } from 'three/tsl'
import { wire } from '../features.js'
import { growthsOf } from '../afflict/growth.js'
import { STRAINS, susceptible } from '../afflict/kinds.js'
import { NEAR, networkOf } from '../afflict/network.js'
import { createOutbreak } from '../afflict/outbreak.js'
import { BROKEN, CHAR, FIRE, GONE, ICE, SCAR, SICK, STATE } from '../afflict/sim.js'
import { LOOK } from '../afflict/skin.js'
import { createEffects } from './fx.js'
import { named, plantMaterial, world } from './material.js'
import { dataOf, toGeometry } from './plant.js'

const WIDE = 1024, ROWS = 8, NAMES = Object.keys(STRAINS), ss = (a, b, x) => { const t = x.sub(a).div(b - a).saturate(); return t.mul(t).mul(float(3).sub(t.mul(2))) }, V = a => vec3(...a)
const turn = (v, k, a) => { const c = cos(a), s = sin(a); return v.mul(c).add(cross(k, v).mul(s)).add(k.mul(k.dot(v)).mul(float(1).sub(c))) }

/** The hooks plantMaterial() calls. growth: for what has grown on a plant, which is all of one kind. The laws are those of src/afflict/skin.js. */
function hooks(state, table, links, tints, growth) {
  const own = uniform(0, 'uint').onObjectUpdate(({ object }) => object?.userData.ail?.first ?? 0), base = uniform(0, 'uint').onObjectUpdate(({ object }) => object?.userData.ail?.links ?? 0),
    // Which patches a vertex belongs to is looked up by its number, not carried as an attribute: a tinted field of a thousand copies already uses all 16.
    linkOf = k => { const i = base.add(vertexIndex.mul(growth ? 2 : 1)).add(k); return textureLoad(links, ivec2(i.mod(WIDE), i.div(WIDE))) }, LINK = 0.999,  cold = uniform(0).onObjectUpdate(({ object }) => object?.userData.ail?.ice ?? 0)
  const pack = varyingProperty('vec4', 'vAil'), code = pack.x // strain, falling leaf, ice | how ripe (play), char | extra light (play), fire | sick, or minus the scar
   let A, B, whole
  const T = k => tints.element(code.div(4).floor().toInt().mul(4).add(k)).xyz
  return {
    pack, ripe: pack.y.floor().div(64), glow: pack.z.floor().div(64).sub(1), falls: code.mod(4).greaterThan(1.99).select(float(1), float(0)), scale: 2.1,
    vertex(isFall, acts = null) {
      const row = own.add(instanceIndex), cell = textureLoad(table, ivec2(row.mod(256), row.div(256))), slot = cell.x.mul(255).round().toInt().toVar(), strain = cell.y.mul(255).round(); A = vec4(0).toVar(); B = vec4(0).toVar(); whole = float(0).toVar()
      If(slot.greaterThan(0), () => {
        const L = linkOf(0).toVar(), N = L.floor(), W = L.fract().div(LINK); whole.assign(W.x.greaterThan(0.99).select(1, 0))
        for (const c of ['x', 'y', 'z', 'w']) { const i = N[c].toInt().mul(2), at = k => textureLoad(state, ivec2(i.mod(WIDE).add(k), i.div(WIDE).add(slot.mul(ROWS)))); A.addAssign(at(0).mul(W[c])); B.addAssign(at(1).mul(W[c])) }
      })
      pack.assign(vec4(strain.mul(4).add(isFall.mul(2)).add(A.z.mul(0.98)), acts ? acts.ripe.mul(64).round().add(A.x.mul(0.98)) : A.x.mul(0.98), acts ? acts.glow.clamp(-1, 8).add(1).mul(64).round().add(A.y.mul(0.98)) : A.y.mul(0.98), A.w.greaterThan(0.004).select(A.w, B.z.negate())))
    },
    shape(p, pivot, axis, part, along) {
      if (growth) { const F = linkOf(1).toVar(), amount = mix(A.w, A.z, cold).mul(float(1).sub(B.x)).mul(float(1).sub(ss(0.3, 0.8, A.x))), t = amount.sub(F.w).div(0.32).saturate(), s = t.mul(t).mul(float(3).sub(t.mul(2))), size = s.mul(sin(s.mul(Math.PI)).mul(0.12).add(1)); return F.xyz.add(p.sub(F.xyz).mul(size)) }
      const leaf = B.w.mul(part), k = ss(0.16, 0.8, A.x).max(ss(0.35, 1, A.w).mul(0.45)).mul(1.75).mul(leaf), a = k.mul(along), h = axis.xz.length(), side = h.greaterThan(0.05).select(vec3(axis.z, 0, axis.x.negate()).div(h.max(1e-4)), vec3(1, 0, 0))
      const small = float(1).sub(k.min(1).mul(0.3)).mul(float(1).sub(smoothstep(whole.mul(0.81).add(0.05), 1, B.x).mul(leaf))), drop = whole.mul(leaf).mul(pivot.y.max(0)).mul(B.x).mul(B.x); normalLocal.assign(turn(normalLocal, side, a))
      const curled = pivot.add(turn(p.sub(pivot).mul(small), side, a)).sub(vec3(0, drop, 0)); return mix(p, curled, leaf.greaterThan(0.01).select(1, 0))
    },
    alive: () => float(1).sub(A.x.max(A.z).max(A.w.mul(0.5)).mul(1.4).min(1)),
    stiff: bind => { const s = float(1).sub(ss(0.2, 0.75, A.z).mul(0.95)); return vec4(bind.x.mul(s.sqrt()), bind.y, bind.z.mul(s), bind.w) },
    skin({ body, d, big, up, out, soft, gloss, pearl, now }) {
      const ice = code.mod(2).div(0.98), char = pack.y.fract().div(0.98), fire = pack.z.fract().div(0.98), sick = pack.w.max(0), scar = pack.w.negate().max(0); if (growth) return { body, soft, gloss, pearl, relief: float(0), smooth: float(1), dim: float(1), light: vec3(0) }
      const n = big.x.mul(0.7).add(d.x.mul(0.3)).toVar(), crack = big.y.mul(0.9).add(d.y.mul(0.1)).toVar(), vein = big.z.mul(0.65).add(d.z.mul(0.35)), jag = n.sub(0.5).mul(LOOK.edge * 2).toVar(), one = float(1), slow = sin(now.mul(1.9).add(n.mul(31))).mul(0.14).add(0.86)
      let light = vec3(0), dim = one, relief = float(0); const smooth = one.sub(ss(0.2, 0.4, sick).max(ss(0.35, 0.75, ice)).max(ss(0.36, 0.5, char).mul(0.8)).mul(0.8)) // its own fine grain is under all this
      { // sickness
        const a = sick.add(jag.mul(ss(0, 0.2, sick)).mul(one.sub(ss(0.7, 0.95, sick)))), on = ss(0.2, 0.34, a).toVar(), old = ss(0.45, 0.95, sick), lum = body.dot(vec3(0.3, 0.55, 0.15)), v = ss(0.55, 0.95, vein), edge = ss(0.1, 0.24, a).mul(one.sub(ss(0.27, 0.42, a))), web = v.mul(on).mul(one.sub(old).mul(0.4).add(0.2))
        body = mix(body, mix(T(0), T(1), float(0.75).sub(crack.mul(0.6)).sub(lum.mul(0.8)).add(v.mul(0.3)).saturate()), on.mul(old.mul(0.28).add(0.72))); light = mix(T(3), T(2), edge.mul(1.6).min(1)).mul(edge.mul(0.95).max(web)).mul(slow); dim = one.sub(on.mul(0.92)); const S = tints.element(code.div(4).floor().toInt().mul(4)).w, G = tints.element(code.div(4).floor().toInt().mul(4).add(1)).w; soft = mix(soft, S, on); gloss = mix(gloss, G, on); pearl = pearl.mul(one.sub(on.mul(0.8))); relief = relief.add(on.mul(big.y.mul(0.3).sub(big.z.mul(0.2))))
      }
      { // fire
        const c = char.add(jag.mul(ss(0, 0.2, char)).mul(one.sub(ss(0.8, 1, char)))), dry = ss(0.03, 0.3, c), black = ss(0.36, 0.48, c).toVar(), ash = ss(0.72, 1, c).mul(ss(0.5, 0.74, n)).mul(ss(0.1, 0.4, crack)).mul(ss(-0.2, 0.8, up).mul(0.65).add(0.35)), lum = body.dot(vec3(0.3, 0.55, 0.15))
        body = mix(body, V(LOOK.dry).mul(lum.mul(1.6).add(0.35)), dry.mul(0.85)); body = mix(body, mix(V(LOOK.char).mul(ss(-0.1, 0.25, crack)), V(LOOK.sheen), ss(0.25, 0.8, crack).mul(n.mul(0.65).add(0.35))), black); body = mix(body, V(LOOK.ash), ash.mul(0.62).mul(one.sub(fire.mul(0.6))))
        const line = ss(0.27, 0.37, c).mul(one.sub(ss(0.42, 0.56, c))).mul(ss(0.04, 0.3, fire)), coal = black.mul(one.sub(ss(0.05, 0.24, crack))).mul(ss(0.03, 0.4, fire)), hot = line.mul(0.95).add(coal.mul(fire.mul(0.6).add(0.4))).mul(slow).min(1.1), heat = hot.mul(fire.mul(0.6).add(0.55))
        light = light.mul(one.sub(black)).add(mix(V(LOOK.coal), V(LOOK.flare), ss(0.5, 1.15, heat)).mul(hot).mul(1.7)); dim = dim.mul(one.sub(black.max(dry.mul(0.7)))); soft = mix(soft, float(0.02), black); gloss = mix(gloss.mul(one.sub(dry.mul(0.8))), float(0.24), black.mul(one.sub(ash))); pearl = pearl.mul(one.sub(dry)); relief = relief.add(black.mul(ss(0, 0.7, big.y)).mul(0.45))
      }
      { // ice
        const a = ice.add(jag.mul(0.8).mul(one.sub(ss(0.8, 1, ice)))), rime = ss(0.12, 0.3, a).mul(ss(0, 0.8, up).mul(0.6).add(out.mul(0.45)).add(0.12).min(1)), solid = ss(0.35, 0.75, ice).toVar(), fern = ss(0.35, 0.8, vein), white = rime.mul(fern.mul(0.65).add(0.35)).add(solid.mul(0.3).mul(one.sub(ss(0.05, 0.3, crack)))).min(1).toVar(), edge = ss(0.08, 0.2, a).mul(one.sub(ss(0.24, 0.4, a)))
        body = mix(mix(body, body.mul(0.45).add(V(LOOK.deepIce).mul(0.55)), solid.mul(0.8)), V(LOOK.rime), white.mul(0.9)); light = light.mul(one.sub(solid.mul(0.75))).add(V(LOOK.iceLight).mul(edge.mul(0.4))); dim = dim.mul(one.sub(solid.mul(0.75))); soft = mix(soft, float(0.55), solid.mul(0.8)); gloss = mix(gloss, float(0.95).sub(white.mul(0.5)), solid.add(rime.mul(0.5)).min(1)); pearl = pearl.mul(one.sub(solid.mul(0.5))); relief = relief.add(rime.mul(fern).mul(0.2))
      }
      body = mix(body, V(LOOK.scar).mul(crack.mul(0.9).add(0.6)), scar.mul(ss(0.42, 0.68, n)).mul(0.7).mul(one.sub(ss(0.35, 0.45, char)))); return { body: body.toVar(), soft, gloss, pearl, relief, smooth, dim, light }
    },
  }
}

/** What an afflicted plant gives off, and where: points spread over its patches, each with the patch that lets it go. */
function givesOf(d, net, kind, strain) {
  const own = net.gives ??= new Map(), key = kind + strain; if (own.has(key)) return own.get(key)
  const T = STRAINS[strain], list = kind === 'burn' ? [['flame', 1], ['soot', 0.22], ['embers', 0.3]] : kind === 'freeze' ? [['glitter', 0.5]] : strain === 'blight' ? [['glitter', 0.6]] : strain === 'vines' || strain === 'slime' ? [] : [['spores', strain === 'void' ? 0.5 : 0.8]], near = new Int32Array(net.count).fill(-1); for (let i = 0; i < d.count; i++) { const k = net.node[i]; if (k >= 0 && (near[k] < 0 || d.normal[i * 3 + 1] > d.normal[near[k] * 3 + 1])) near[k] = i }
  // Well spread: patches in a scrambled order, thick ones oftener, never two in one spot.
  const order = Array.from({ length: net.count }, (_, k) => k).filter(k => near[k] >= 0 && net.at[k * 3 + 1] > -0.01).map(k => [((k * 0.61803398875) % 1) * (net.leaf[k] > 0.5 ? 1.25 : 0.8), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), taken = new Set(), spots = []; for (const k of order) { const q = [0, 1, 2].map(a => Math.floor(net.at[k * 3 + a] / net.cell / 1.3)).join(); if (taken.has(q)) continue; taken.add(q); spots.push(k); if (spots.length >= 220) break }
  const releases = list.map(([k, amount]) => ({ kind: k, site: 'tips', amount, season: [1, 1, 1, 1], when: 'steady', stock: 0, refill: 1, does: 'burn' }))
  const emitters = releases.flatMap((r, slot) => spots.map(k => { const i = near[k], n = [0, 1, 2].map(a => d.normal[i * 3 + a]); return { kind: r.kind, slot, p: [0, 1, 2].map(a => d.position[i * 3 + a]), dir: [n[0] * 0.5, Math.abs(n[1]) * 0.5 + 0.5, n[2] * 0.5], r: net.cell * 0.4, role: net.role[k], color: kind === 'burn' ? [1, 0.45, 0.1] : kind === 'freeze' ? [0.85, 0.95, 1] : T.front, v: i, patch: k, channel: kind === 'burn' ? 1 : kind === 'freeze' ? 2 : 3 } })), out = { releases, emitters }; own.set(key, out); return out
}

const M = new THREE.Matrix4(), P = new THREE.Vector3(), NIL = new THREE.Matrix4().makeScale(0, 0, 0)
/**
 * createAfflictions(plants, options) -> an Object3D to add to the scene, with nothing in it until a plant is touched.
 *   plants: a createPlant() mesh, a createField(), a group, or an array of them (add() for more), already standing where they grow.
 *   on: false starts it switched off; a function hears every event (see createOutbreak). most: how many plants can be afflicted at once.
 *   seed, jumps: as in createOutbreak. growths: how many growths, 0..1. fire: 0..2 how much flame and smoke. quality: as createEffects.
 *   light: true adds one lamp that follows the largest fire. fluids: a createFluids(), whose pools catch fire from falling leaves.
 * .start(hit | plant, point, { kind, strain }) .cure(point, r) .shatter(hit | plant, point) .update(dt, { wind, direction, wet, temperature }) .on(type, f)
 * .hear(event) from play, effects, fluids and spells. .enabled = false hides it all and gives the plants their own materials back.
 */
export function createAfflictions(plants, options = {}) { return new Afflictions(plants, options) }
export class Afflictions extends THREE.Group {
  constructor(plants, { on = true, most = 24, seed = 1, jumps = 1, growths = 1, fire = 1, quality = 'high', light = true, fluids = null, env = {} } = {}) {
    super(); this.name = 'afflictions'; this.env = env; this.fluids = fluids; this.rich = growths; this.most = Math.min(250, most); this.outbreak = createOutbreak({ seed, jumps }); if (typeof on === 'function') this.outbreak.on('*', on); this.live = on !== false
    this.fires = { quality, amount: fire }; this.wantsLight = light; this.kinds = new Map(); this.targets = new Map(); this.slots = new Array(this.most + 1).fill(null); this.shards = []; this.rows = 0; this.kit = null
    this.outbreak.on('ash', e => { if (this.fluids?.ignite && e.kind === 'burn') this.fluids.ignite(e.at[0], e.at[2]) }); this.add(plants ?? [])
  }
  add(...list) {
    for (const x of list.flat(9)) {
      if (!x?.userData?.plant || !x.geometry?.attributes.bind) { if (x?.children?.length && !x.isLight && this.takes(x)) { x.traverse(o => { if (o.userData.plant) this.add(o) }); continue } if (x?.isObject3D) super.add(x); continue }
      if (this.targets.has(x) || x.userData.plant.fourth) continue; // one that turns in four dimensions has a material of its own, and is left alone
       const d = dataOf(x); if (!d) throw new Error('createAfflictions: this plant was not made by createPlant() or createField()'); x.updateMatrixWorld(true); const hosts = [], n = x.isInstancedMesh ? x.count : 1
      for (let i = 0; i < n; i++) { if (x.isInstancedMesh) { x.getMatrixAt(i, M); M.premultiply(x.matrixWorld) } else M.copy(x.matrixWorld); hosts.push(Object.assign(this.outbreak.add(d, { matrix: M.elements }), { mesh: x, index: i, slot: 0 })) }
      this.targets.set(x, { mesh: x, d, hosts, first: this.rows, own: x.material, growth: new Map(), ready: false }); this.rows += n
    } return this
  }
  takes(x) { let any = false; x.traverse(o => { any ||= !!o.userData.plant }); return any }
  /** What is needed once, made the first time a plant is touched. */
  #kit() {
    if (this.kit) return this.kit; const data = new Uint8Array(WIDE * ROWS * (this.most + 1) * 4), state = new THREE.DataTexture(data, WIDE, ROWS * (this.most + 1)), tall = Math.max(4, Math.ceil(this.rows / 256) + 4), rows = new Uint8Array(256 * tall * 4), table = new THREE.DataTexture(rows, 256, tall); state.needsUpdate = table.needsUpdate = true
    const linkMap = new THREE.DataTexture(new Float32Array(WIDE * 4), WIDE, 1, THREE.RGBAFormat, THREE.FloatType), links = texture(linkMap), tints = uniformArray(NAMES.flatMap(k => { const T = STRAINS[k]; return [new THREE.Vector4(...T.skin, T.soft), new THREE.Vector4(...T.deep, T.gloss), new THREE.Vector4(...T.front, 0), new THREE.Vector4(...T.glow, 0)] }), 'vec4'), sets = new Map(), of = (play, growth) => { // plants in play keep what their layer does to them: one more set of materials for each layer
      let q = sets.get(play); if (!q) sets.set(play, q = []); return q[+growth] ??= (h => named(['solid', 'thin', 'glass'].map(k => { const m = plantMaterial(k, false, null, null, null, play, h); m.name = `afflicted ${k}`; return m })))(hooks(texture(state), texture(table), links, tints, growth)) }
    this.kit = { data, state, rows, table, links, used: 0, sets, of }
    // Flames and the rest: the plants' own effects, told by the state texture how strong each point is.
    const at = this.kit.state, gate = (patch, slot, channel) => { const i = patch.add(0.5).toInt().mul(2), s = textureLoad(texture(at), ivec2(i.mod(WIDE), i.div(WIDE).add(slot.add(0.5).toInt().mul(ROWS)))), g = textureLoad(texture(at), ivec2(i.mod(WIDE).add(1), i.div(WIDE).add(slot.add(0.5).toInt().mul(ROWS)))); return channel.lessThan(1.5).select(smoothstep(0.08, 0.75, s.y), channel.lessThan(2.5).select(smoothstep(0.35, 0.8, s.z).mul(0.5), smoothstep(0.5, 0.9, s.w).mul(0.7))).mul(g.x.greaterThan(0.95).select(0, 1)) }
    if (this.fires.amount > 0) { this.effects = createEffects([], { quality: this.fires.quality, source: p => p.host?.slot ? p.host.gives : null, gate, sag: false, reach: 1e4 }); this.effects.o.amount = this.fires.amount; super.add(this.effects) }
    if (this.wantsLight) { this.lamp = new THREE.PointLight('#ff8a3a', 0, 0, 1); super.add(this.lamp) } return this.kit
  }
  /** A species gets its patches written into its geometry the first time one of its plants is touched. */
  #ready(t) {
    if (t.ready) return; this.#kit(); const net = networkOf(t.d), n = t.d.count, L = new Float32Array(n * 4); for (let i = 0; i < n * NEAR; i++) L[i] = net.ids[i] + net.share[i] / 65535 * 0.999; const at = this.#link(L)
    t.net = net; t.ready = true; t.links = at; t.mesh.userData.ail = { first: t.first, ice: 0, links: at }; t.own = t.mesh.material; t.play = t.mesh.userData.play ?? null; t.mesh.material = t.skin = this.kit.of(t.play?.kit ?? null, false)
    if (this.effects) for (const h of t.hosts) { const p = { mesh: t.mesh, holder: t.mesh, index: t.mesh.isInstancedMesh ? h.index : -1, row: -1, host: h }; this.effects.plants.push(p) } if (this.effects) { this.effects.room(); this.effects.sorted = -1 }
  }
  /** Room in the table of links, which every species shares: what each vertex belongs to, as patch number + share. Returns where it starts. */
  #link(list) {
    const K = this.kit, from = K.used, old = K.links.value; K.used += list.length / 4; let array = old.image.data
    if (K.used * 4 > array.length) { const tall = Math.ceil(K.used * 1.5 / WIDE); array = new Float32Array(WIDE * tall * 4); array.set(old.image.data); const t = new THREE.DataTexture(array, WIDE, tall, THREE.RGBAFormat, THREE.FloatType); K.links.value = t; old.dispose() }
    array.set(list, from * 4); K.links.value.needsUpdate = true; return from
  }
  #growth(t, what) {
    if (t.growth.has(what) || !this.rich) return; t.growth.set(what, null); const e = growthsOf(t.d, t.net, what, { rich: this.rich }); if (!e) return
    const g = toGeometry(e), n = e.count, L = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const h = e.host[i] * NEAR; for (let c = 0; c < NEAR; c++) L[i * 8 + c] = t.net.ids[h + c] + t.net.share[h + c] / 65535 * 0.999; L.set([e.foot[i * 3], e.foot[i * 3 + 1], e.foot[i * 3 + 2], e.from[i]], i * 8 + 4) } const at = this.#link(L)
    const src = t.mesh, own = this.kit.of(t.play?.kit ?? null, true), m = src.isInstancedMesh ? new THREE.InstancedMesh(g, own, src.count) : new THREE.Mesh(g, own);
    if (t.play) { m.userData.play = t.play; const a = src.geometry.attributes.hyper, b = g.attributes.hyper; for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) b.data.array[i * b.data.stride + b.offset + c] = a.data.array[e.host[i] * a.data.stride + a.offset + c] } // it goes with the organ it stands on
    if (src.isInstancedMesh) m.instanceMatrix = src.instanceMatrix.clone()
    m.userData.plant = src.userData.plant; m.userData.ail = { first: t.first, ice: what === 'freeze' ? 1 : 0, links: at }; m.frustumCulled = !src.isInstancedMesh && src.frustumCulled; m.castShadow = src.castShadow; m.receiveShadow = true; m.name = `growth ${what}`; m.userData.strain = what; m.raycast = () => {}
    if (src.isInstancedMesh) this.#only(t, m, what); src.add(m); t.growth.set(what, m)
  }
  /** Only the copies that have this kind of growth are drawn with it. */
  #only(t, m, what) { t.hosts.forEach((h, i) => { const on = h.slot && !h.hidden && (what === 'freeze' ? h.cold : h.strain === what); if (on) { t.mesh.getMatrixAt(i, M); m.setMatrixAt(i, M) } else m.setMatrixAt(i, NIL) }); m.instanceMatrix.needsUpdate = true }
  /** The meshes a Raycaster should be given: the plants, and what is left of the broken ones. */
  get bodies() { return [...this.targets.keys(), ...this.outbreak.hosts.flatMap(h => h.stump ? [h.stump] : [])] }
  /** The host a raycaster's hit, a mesh or a point belongs to. */
  hostOf(x, point = null) {
    if (x?.sim !== undefined && x.mesh) return x; const o = x?.object ?? x; if (o?.userData?.host) return o.userData.host; const t = this.targets.get(o) ?? this.targets.get(o?.parent); if (t) return t.hosts[x.instanceId ?? 0]
    const p = point ?? (Array.isArray(x) ? x : x?.isVector3 ? x.toArray() : null); if (!p) return null; let best = null, least = Infinity; for (const h of this.outbreak.hosts) { const s = Math.hypot(h.x - p[0], h.z - p[2]) - h.wide; if (!h.out && s < least) { least = s; best = h } } return best
  }
  #touch(h) {
    const t = this.targets.get(h.mesh); this.#ready(t); const s = h.sim, strain = s.strain ?? h.strain ?? null; if (!h.slot) { const i = this.slots.findIndex((x, i) => i && !x); if (i < 0) return false; this.slots[i] = h; h.slot = i; h.seen = -1 }
    if (s.kind === 'freeze') h.cold = true; if (s.strain) h.strain = s.strain; const k = s.kind; if (h.gave !== k + s.strain) { h.gave = k + s.strain; const G = givesOf(t.d, t.net, k, s.strain); h.gives = G.releases.length ? { ...G, slot: h.slot, built: null } : null; if (this.effects) this.effects.sorted = -1 }
    const R = this.kit.rows, j = (t.first + h.index) * 4; R[j] = h.slot; R[j + 1] = Math.max(0, NAMES.indexOf(strain)); this.kit.table.needsUpdate = true
    if (h.cold) this.#growth(t, 'freeze'); if (h.strain) this.#growth(t, h.strain); if (h.mesh.isInstancedMesh) for (const [w, m] of t.growth) if (m) this.#only(t, m, w); return true
  }
  /** Set a plant alight, freeze it or infect it. Give what a Raycaster hit, or a plant and a point in the world. Returns the host, or null. */
  start(hit, point, o) {
    if (!Array.isArray(point) && !point?.isVector3 && point !== 'ground') { o = point ?? o; point = hit?.point ?? 'ground' } const h = this.hostOf(hit, point?.toArray?.() ?? point); if (!h || h.hidden) return null
    this.enabled ||= true; this.outbreak.start(h, point?.toArray?.() ?? point, o ?? {}); this.#touch(h); return h
  }
  cure(p, r) { return this.outbreak.cure(p?.toArray?.() ?? p, r) }
  on(type, f) { return typeof type === 'string' && typeof f === 'function' ? this.outbreak.on(type, f) : null }
  hear(e) { return this.outbreak.hear(e) }
  /** How a plant takes each affliction, in words. */
  why(x) { const h = this.hostOf(x); return h ? susceptible(h.data.genome) : null }
  get enabled() { return this.live }
  set enabled(on) { if (on === this.live) return; this.live = on; this.visible = on; for (const t of this.targets.values()) { if (!t.ready) continue; t.mesh.material = on ? t.skin : t.own; for (const m of t.growth.values()) if (m) m.visible = on } }
  #write(h) {
    const S = h.sim.state, net = h.sim.network, D = this.kit.data, base = h.slot * ROWS * WIDE * 4, b = x => x <= 0 ? 0 : x >= 1 ? 255 : x * 255 + 0.5
    for (let k = 0; k < net.count; k++) { const j = k * STATE, o = base + k * 8; D[o] = b(S[j + CHAR]); D[o + 1] = b(S[j + FIRE]); D[o + 2] = b(S[j + ICE]); D[o + 3] = b(S[j + SICK]); D[o + 4] = b(S[j + GONE]); D[o + 5] = S[j + BROKEN] ? 255 : 0; D[o + 6] = b(S[j + SCAR]); D[o + 7] = b(net.leaf[k]) } this.kit.state.needsUpdate = true
  }
  update(dt, env = {}) {
    if (!this.live || !this.kit && !this.outbreak.hosts.some(h => h.sim)) return []; const w = { wind: world.strength.value, direction: world.direction.value, ...this.env, ...env }, events = this.outbreak.step(Math.min(dt, 0.25), w); let hot = 0, best = null
    for (const h of this.outbreak.hosts) { if (!h.sim || !h.mesh) continue; if (!h.slot || h.gave !== h.sim.kind + h.sim.strain) { if (!this.#touch(h)) continue } if (h.seen !== h.sim.version) { h.seen = h.sim.version; this.#write(h) } const s = h.sim.share.burning * h.tall; if (s > hot) { hot = s; best = h } }
    if (this.effects) this.effects.weather = { rain: w.wet ?? 0, wind: w.wind, direction: w.direction, ...(w.ground !== undefined ? { ground: w.ground } : {}) }
    if (this.lamp) { const L = this.lamp; if (best) { const n = best.sim.network, S = best.sim.state; let sum = 0; P.set(0, 0, 0); for (let k = 0; k < n.count; k += 3) { const f = S[k * STATE + FIRE]; if (f < 0.05) continue; sum += f; P.x += n.at[k * 3] * f; P.y += n.at[k * 3 + 1] * f; P.z += n.at[k * 3 + 2] * f } if (sum) { P.multiplyScalar(1 / sum); const q = this.outbreak.world(best, P.toArray()); this.lit ? L.position.lerp(P.set(...q), Math.min(1, dt * 3)) : L.position.set(...q); this.lit = true } } else this.lit = false
      const T = this.outbreak.hosts.length ? performance.now() / 1000 : 0, want = Math.min(1, hot * 1.3) * 1.5 * Math.max(0.3, best?.tall ?? 1) ** 1.4 * (0.9 + 0.1 * Math.sin(T * 2.3) * Math.sin(T * 1.7)); L.intensity += (want - L.intensity) * Math.min(1, dt * 4) }
    for (const s of this.shards) s.step(dt); this.shards = this.shards.filter(s => !s.done || (s.end(), false)); return events
  }
  /** Break a frozen plant at a point: what grew out from there falls to pieces. Returns false where it is not frozen through. */
  shatter(hit, point = hit?.point, r) {
    const h = this.hostOf(hit, point), p = point?.toArray?.() ?? point; if (!h?.sim || !p) return false; const broke = this.outbreak.shatter(h, p, r); if (!broke.length) return false
    const t = this.targets.get(h.mesh), d = t.d, S = h.sim.state, net = t.net, off = i => S[net.node[i] * STATE + BROKEN] > 0
    // The plant in pieces keeps its place in the texture, but its broken triangles leave its own mesh and become shards.
    const keep = [], fall = new Map(); let solid = 0, thin = 0; for (let k = 0; k < d.index.length; k += 3) { const a = d.index[k], b = d.index[k + 1], c = d.index[k + 2]; if (net.node[a] < 0 || !(off(a) || off(b) || off(c))) { keep.push(a, b, c); if (k < d.solidCount) solid += 3; else if (k < d.solidCount + d.thinCount) thin += 3 } else if (!h.lost?.has(k)) { const q = off(a) ? net.node[a] : off(b) ? net.node[b] : net.node[c]; let l = fall.get(q); if (!l) fall.set(q, l = []); l.push(a, b, c); (h.fresh ??= []).push(k) } }
    h.lost ??= new Set(); for (const k of h.fresh ?? []) h.lost.add(k); h.fresh = null
    const cut = { ...d, index: Uint32Array.from(keep), solidCount: solid, thinCount: thin, glassCount: keep.length - solid - thin }, m = h.stump ?? new THREE.Mesh(new THREE.BufferGeometry(), t.skin), g = t.mesh.geometry.clone(); g.setIndex(new THREE.BufferAttribute(cut.index, 1)); g.clearGroups(); if (solid) g.addGroup(0, solid, 0); if (thin) g.addGroup(solid, thin, 1); if (cut.glassCount) g.addGroup(solid + thin, cut.glassCount, 2)
    m.geometry = g; if (!h.stump) { h.stump = m; m.userData.host = h; m.userData.plant = t.mesh.userData.plant; m.userData.ail = { first: t.first + h.index, ice: 0, links: t.links }; if (t.play) m.userData.play = { ...t.play, row: t.play.row + h.index }; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.fromArray(h.m); super.add(m); if (t.mesh.isInstancedMesh) { h.hidden = false; h.was = new THREE.Matrix4(); t.mesh.getMatrixAt(h.index, h.was); t.mesh.setMatrixAt(h.index, NIL); t.mesh.instanceMatrix.needsUpdate = true } else { t.mesh.geometry = g } if (!t.mesh.isInstancedMesh) { super.remove(m); h.stump = null } } this.shards.push(shardsOf(this, h, d, net, fall, p)); return true
  }
  /** Everything as it was: healthy plants, whole again. */
  reset() { for (const h of this.outbreak.hosts) { if (!h.sim) continue; h.sim.cure(); h.sim.regrow(); if (h.slot && h.seen !== undefined) this.#write(h); const t = this.targets.get(h.mesh); if (h.stump) { super.remove(h.stump); h.stump.geometry.dispose(); h.stump = null; h.mesh.setMatrixAt(h.index, h.was); h.mesh.instanceMatrix.needsUpdate = true } else if (h.lost) { const g = h.mesh.geometry, o = toGeometry(t.d); g.setIndex(o.index); g.clearGroups(); for (const q of o.groups) g.addGroup(q.start, q.count, q.materialIndex); o.dispose() } h.lost = null; if (h.slot) { this.slots[h.slot] = null; const j = (t.first + h.index) * 4; this.kit.rows[j] = 0; this.kit.table.needsUpdate = true } h.slot = 0; h.sim = null; h.cold = false; h.strain = null; h.gave = null; h.gives = null } for (const t of this.targets.values()) for (const [w, m] of t.growth) if (m && t.mesh.isInstancedMesh) this.#only(t, m, w); for (const s of this.shards) s.end(); this.shards = []; if (this.effects) this.effects.sorted = -1 }
  dispose() { this.reset(); for (const t of this.targets.values()) { if (!t.ready) continue; t.mesh.material = t.own; delete t.mesh.userData.ail; for (const m of t.growth.values()) if (m) { m.removeFromParent(); m.geometry.dispose() } } this.effects?.dispose(); if (this.kit) { this.kit.state.dispose(); this.kit.table.dispose(); this.kit.links.value.dispose(); for (const m of [...this.kit.sets.values()].flat(2)) m?.dispose() } this.targets.clear(); this.kit = null; this.removeFromParent() }
}

// features: { afflict: true | options }: the layer waits in plant.userData.afflict. Add it to your scene, not to the plant, once the plant stands where it grows.
wire('afflict', (plant, options) => { let made = null; Object.defineProperty(plant.userData, 'afflict', { configurable: true, get: () => made ??= createAfflictions(plant, options === true ? {} : options) }) })

/** Pieces of a shattered plant: the skin that came off, patch by patch, over blocks of clear ice, thrown and falling. Moved in the vertex shader. */
function shardsOf(layer, h, d, net, fall, hit) {
  const pos = [], nor = [], ink = [], mid = [], way = [], P = d.position, N = d.normal, rnd = (i => () => { let x = Math.imul(++i, 0x9E3779B1); x ^= x >>> 15; x = Math.imul(x, 0x85EBCA6B); return ((x ^ x >>> 13) >>> 0) / 4294967296 })(h.id * 977 + net.count), W = p => layer.outbreak.world(h, p), s = h.scale, sq = x => (x / 255) ** 2
  for (const [k, tris] of fall) {
    const c = W([net.at[k * 3], net.at[k * 3 + 1], net.at[k * 3 + 2]]), dx = c[0] - hit[0], dz = c[2] - hit[2], l = Math.hypot(dx, dz) || 1, late = Math.min(0.5, Math.hypot(dx, c[1] - hit[1], dz) / Math.max(0.1, h.tall) * 0.6), v = [dx / l * (0.35 + rnd() * 0.8) * h.tall * 0.4 + (rnd() - 0.5) * h.tall * 0.25, rnd() * h.tall * 0.3, dz / l * (0.35 + rnd() * 0.8) * h.tall * 0.4 + (rnd() - 0.5) * h.tall * 0.25], put = (p, n, col) => { pos.push(p[0] - c[0], p[1] - c[1], p[2] - c[2]); nor.push(...n); ink.push(...col); mid.push(...c, late); way.push(...v, (rnd() * 0 + ((k * 0.618) % 1) - 0.5) * 9) }
    const blue = [0.5, 0.75, 0.92]; for (const i of tris) { const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], w = W(n), o = W([0, 0, 0]); put(W([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), w.map((x, a) => (x - o[a]) / s), [0, 1, 2].map(a => sq(d.ink[i * 4 + a]) * 0.35 + blue[a] * 0.5)) }
    // A splinter of ice through the middle of each: four flat faces.
    const R = Math.max(net.cell * 0.3, Math.min(net.cell, net.thick[k] * net.size)) * s * (0.6 + rnd() * 0.8), q = Array.from({ length: 4 }, (_, i) => { const a = i * 2.1 + rnd() * 1.4, y = i === 3 ? 1.5 : -0.5 + rnd() * 0.6; return [c[0] + Math.cos(a) * R * (i === 3 ? 0.3 : 1), c[1] + y * R, c[2] + Math.sin(a) * R * (i === 3 ? 0.3 : 1)] })
    for (const [a, b, e] of [[0, 1, 2], [0, 3, 1], [1, 3, 2], [2, 3, 0]]) { const u = q[b].map((x, i) => x - q[a][i]), w = q[e].map((x, i) => x - q[a][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...n) || 1; for (const i of [a, b, e]) put(q[i], n.map(x => x / L), [0.55, 0.8, 0.95]) }
  }
  const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a), n)); set('position', pos, 3); set('normal', nor, 3); set('ink', ink, 3); set('mid', mid, 4); set('way', way, 4)
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, roughness: 0.12, metalness: 0, transparent: true }), t = uniform(0), A = attribute('mid', 'vec4'), B = attribute('way', 'vec4'), T = t.sub(A.w).max(0), G = 6.5, floorY = float(h.y + net.cell * s * 0.25), up = B.y, land = up.add(up.mul(up).add(A.y.sub(floorY).max(0).mul(2 * G)).sqrt()).div(G), fly = T.min(land), slide = T.sub(land).max(0).mul(3).negate().exp().oneMinus().mul(0.22)
  const spin = B.w.mul(fly.add(slide)), axis = vec3(B.z, 0.3, B.x.negate()).normalize(), local = attribute('position', 'vec3'), away = fly.add(slide), small = float(1).sub(smoothstep(5, 8, T))
  m.positionNode = vec3(A.x.add(B.x.mul(away)), A.y.add(up.mul(fly)).sub(fly.mul(fly).mul(G / 2)).max(A.y.min(floorY)), A.z.add(B.z.mul(away))).add(turn(local, axis, spin).mul(small)); m.normalNode = null; normalLocal; m.colorNode = attribute('ink', 'vec3'); m.emissiveNode = V(LOOK.iceLight).mul(0.05); m.opacityNode = float(0.93); m.flatShading = true
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = true; mesh.name = 'shards'; THREE.Group.prototype.add.call(layer, mesh); const o = { done: false, step(dt) { t.value += dt; o.done = t.value > 9 }, end() { mesh.removeFromParent(); g.dispose(); m.dispose() } }; return o
}
