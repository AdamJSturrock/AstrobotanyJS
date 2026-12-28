// Ground that gives way, drawn: the window of src/ground/press.js as a picture that a ground's material reads. A print is a real hole there: the line of sight is followed down into it, its walls hide
// each other and the sun is looked for from its floor. TSL, so WebGPU and WebGL2 alike. Only what changed is sent to the card.
import * as THREE from 'three/webgpu'
import { attribute, Break, cameraPosition, cameraViewMatrix, cos, float, Fn, If, Loop, mix, normalGeometry, positionGeometry, sin, smoothstep, texture, uint, uniform, uniformArray, varying, vec2, vec3, vec4 } from 'three/tsl'
import { hex } from '../core/color.js'
import { answerOf, createPressField, FAR_DEEP, threadNoise, THREADS } from '../ground/press.js'

const ECHOES = 8, NEVER = -1e3
const plainTexture = (data, n, format, type, filter) => { const t = new THREE.DataTexture(data, n, n, format, type); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = filter; t.generateMipmaps = false; t.needsUpdate = true; return t }

/** Writes rectangles of a texture's own data to the card, on either of three.js's two backends. false when the card does not have the texture yet: then three.js sends all of it, once. */
function send(renderer, t, rects) {
  const b = renderer?.backend, on = b?.has?.(t) ? b.get(t) : null, { data, width } = t.image, C = t.format === THREE.RGBAFormat ? 4 : t.format === THREE.RGFormat ? 2 : 1, size = data.BYTES_PER_ELEMENT * C
  if (b?.isWebGPUBackend && on?.texture && b.device) { for (const [x, y, w, h] of rects) b.device.queue.writeTexture({ texture: on.texture, origin: { x, y } }, data.buffer, { offset: data.byteOffset + (y * width + x) * size, bytesPerRow: width * size, rowsPerImage: h }, { width: w, height: h }); return true }
  const gl = b?.gl; if (!gl || !on?.textureGPU) return false; b.state.bindTexture(gl.TEXTURE_2D, on.textureGPU); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, width)
  for (const [x, y, w, h] of rects) gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, on.glFormat, on.glType, data, (y * width + x) * C); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); return true
}

/**
 * createPress({ ground, hold, size, res, memory, seed }) -> press: ground that remembers what stood on it (options as for createPressField in src/ground/press.js).
 *   press.stamp(mark), press.step(seconds), press.move(x, z), press.at(x, z) as there; press.update(renderer) once a frame, after them and before you draw.
 *   press.map: the window as a texture, red metres pressed in, green metres pushed up, blue packed, alpha fresh. It is a ring: read it at world x, z / size, never minus the centre. press.centre (uniform, metres), press.size.
 *   press.far: the wide trace, 28 m across, for trails you left. press.on(f): f(result of stamp, mark) for every mark, for crumbs, sound or a rumble.
 * Give it to groundMaterial(set, { press }).
 */
export function createPress(options = {}) {
  const field = createPressField(options), { size, res } = field, map = plainTexture(field.map, res, THREE.RGBAFormat, THREE.HalfFloatType, THREE.LinearFilter), far = plainTexture(field.trace, 512, THREE.RGFormat, THREE.UnsignedByteType, THREE.LinearFilter)
  // A card allows twelve lists of numbers for one material, and the ground has many: so the last marks and the bits that say where anything is pressed share one, 16 bits to a number.
  const centre = uniform(new THREE.Vector2(field.x, field.z)), reach = uniform(new THREE.Vector2(field.deep, field.tall)), time = uniform(0), book = Array.from({ length: ECHOES + field.near.length / 2 }, (_, i) => new THREE.Vector4(0, 0, i < ECHOES ? NEVER : 0, 0)), echoes = book.slice(0, ECHOES), table = uniformArray(book, 'vec4'), latest = uniform(NEVER), heard = []; let next = 0, whole = true, sent = 0, frames = 0
  const press = {
    field, map, far, table, centre, size, res, wide: field.wide, cell: field.cell, reach, time, latest,
    stamp(mark) { const r = field.stamp(mark); if (!r) return null; if (r.answer.run) { echoes[next].set(r.x, r.z, field.time, Math.min(1, (mark.pressure ?? 1) * (mark.echo ?? 1))); latest.value = field.time; next = (next + 1) % ECHOES } for (const f of heard) f(r, mark); return r },
    step(dt) { const n = field.step(dt); time.value = field.time; return n },
    move(x, z) { const moved = field.move(x, z); if (moved) centre.value.set(field.x, field.z); return moved },
    /** Fills the press slot of a landMaterial (world-ground.js): { map, centre, size }, whose values it sets. The window goes on being shared: no need to do it again when it moves. */
    into(slot) { slot.map.value = map; slot.centre.value = centre.value; slot.size.value = size; return press },
    at: field.at, on(f) { heard.push(f); return press },
    /** Sends what changed. -> bytes sent. */
    update(renderer) {
      const a = [], b = [], c = field.take((...r) => a.push(r), (...r) => b.push(r)); reach.value.set(field.deep, field.tall); sent = 0; frames++; if (c) { for (let i = 0; i < field.near.length; i += 2) { const a = field.near[i], b = field.near[i + 1]; book[ECHOES + i / 2].set(a & 65535, a >>> 16, b & 65535, b >>> 16) } sent += field.near.byteLength }
      for (const [t, rects, bytes] of [[map, a, 8], [far, b, 2]]) if (rects.length) { if (!whole && send(renderer, t, rects)) for (const r of rects) sent += r[2] * r[3] * bytes; else { t.needsUpdate = true; sent += t.image.data.byteLength } } whole = !renderer?.backend?.has?.(map); return sent
    },
    clear() { field.clear(); for (const e of echoes) e.z = NEVER; latest.value = NEVER },
    /** Bytes in memory and on the card. */ get bytes() { return field.bytes + field.map.byteLength + field.trace.byteLength + field.near.byteLength }, get sent() { return sent }, get frames() { return frames },
    stats: field.stats, dispose() { map.dispose(); far.dispose(); field.dispose(); heard.length = 0 },
  }
  return press
}

/** The threads light runs along, as a texture, made once and shared. */
let lines = null
const threadTexture = () => { if (lines) return lines; const { n, data } = threadNoise(); lines = new THREE.DataTexture(data, n, n); lines.wrapS = lines.wrapT = THREE.RepeatWrapping; lines.minFilter = THREE.LinearMipmapLinearFilter; lines.magFilter = THREE.LinearFilter; lines.generateMipmaps = true; lines.anisotropy = 4; lines.needsUpdate = true; return lines }

/** What a material keeps of each of its grounds: how it answers, and in which colours. list: baked maps, or [{ kind, colours }]. -> facts(which: int node) -> { look, way, under, light, path }, vec4 each. */
export function pressFacts(list, own = {}) {
  const of = q => { const kind = q.recipe?.kind ?? q.kind, c = q.recipe?.colours ?? q.colours, a = answerOf(kind, own[kind]); return { a, under: hex(c[a.under] ?? c.rockDark), light: hex(c[a.light] ?? c.glow) } }, all = list.map(of)
  const rows = { look: ({ a }) => [a.wet, a.shine, a.glow, a.spark], way: ({ a }) => [a.bare, a.run, a.tone, a.plate > 0 ? 1 : 0], under: ({ a, under }) => [...under, a.sink], light: ({ a, light }) => [...light, a.fade], path: ({ a }) => ['threads', 'cracks', 'points', 'rings'].map(k => a.path === k ? 1 : 0) }, names = Object.keys(rows), all5 = uniformArray(all.flatMap(q => names.map(k => new THREE.Vector4(...rows[k](q)))), 'vec4')
  return l => Object.fromEntries(names.map((k, i) => [k, all5.element(l.mul(names.length).add(i))]))
}

/**
 * pressNodes(press, { P, N, view, away, sun, quality }) inside your own Fn: what lies under this pixel. P world position, N the ground's normal, view from P to the eye (unit), away metres to the eye, sun towards the light.
 * -> { slide (vec2: metres to add to where you look your textures up, so that they lie on the floor of the print), slope (vec2: take it from the normal's x and z), depth (metres, less than 0 on the rim),
 *      pack, fresh, dark (0..1 sun shut out), sky (0..1 of the sky that reaches it), here (0..1: 0 where nothing was ever pressed) }
 */
export function pressNodes(press, { P, N, view, away, sun, quality = 'high' }) {
  const { map, far, table, centre, size, wide, cell, reach } = press, fast = quality === 'low', steps = fast ? 8 : 13, looks = fast ? 4 : 6
  const slide = vec2(0).toVar(), slope = vec2(0).toVar(), depth = float(0).toVar(), pack = float(0).toVar(), fresh = float(0).toVar(), dark = float(0).toVar(), sky = float(1).toVar(), here = float(0).toVar()
  const read = q => texture(map, q.div(size)).level(0), high = q => { const s = read(q); return s.y.sub(s.x) }, off = P.xz.sub(centre).abs(), edge = smoothstep(size * 0.485, size * 0.41, off.x.max(off.y)).mul(smoothstep(0.35, 0.6, N.y)).toVar()
  const sunward = sun.xz.div(sun.y.max(0.14)).toVar()
  // One bit says whether anything is pressed near here at all, so untouched ground costs next to nothing.
  const W = press.res / 16, B = P.xz.div(size).fract().mul(W).floor().clamp(0, W - 1).toVar(), bit = B.y.mul(W).add(B.x).toUint().toVar(), word = table.element(bit.shiftRight(uint(6)).add(uint(ECHOES))).toVar(), part = bit.shiftRight(uint(4)).bitAnd(uint(3)).toVar(), row = part.equal(uint(0)).select(word.x, part.equal(uint(1)).select(word.y, part.equal(uint(2)).select(word.z, word.w)))
  If(edge.greaterThan(0.001).and(row.toUint().shiftRight(bit.bitAnd(uint(15))).bitAnd(uint(1)).equal(uint(1))), () => {
    // Down the line of sight from the top of the rims, until it is under the ground; then back to where it went in.
    const up = view.dot(N).max(0.2).toVar(), run = view.sub(N.mul(view.dot(N))).xz.div(up).toVar(), top = reach.y.add(0.002).toVar(), low = reach.x.mul(-1.02).sub(0.002).toVar(), y = top.toVar(), was = top.toVar(), over = float(1).toVar(), hit = float(0).toVar()
    Loop(steps, ({ i }) => { const t = float(i).add(1).div(steps), Y = mix(top, low, t).toVar(), h = high(P.xz.add(run.mul(Y))).toVar(), above = Y.sub(h).toVar(); If(above.lessThanEqual(0), () => { hit.assign(mix(was, Y, over.div(over.sub(above).max(1e-5)))); y.assign(Y); Break() }); was.assign(Y); over.assign(above) })
    if (!fast) { const h = high(P.xz.add(run.mul(hit))).toVar(), above = hit.sub(h).toVar(); hit.assign(above.greaterThan(0).select(mix(hit, y, above.div(above.add(high(P.xz.add(run.mul(y))).sub(y)).max(1e-5)).clamp()), mix(was, hit, over.div(over.sub(above).max(1e-5)).clamp()))) }
    const q = P.xz.add(run.mul(hit)).toVar(), s = read(q).toVar(), h = s.y.sub(s.x).toVar(), e = cell * 0.9, r = cell * 4.2, X = vec2(1, 0), Z = vec2(0, 1)
    slide.assign(run.mul(hit)); depth.assign(h.negate()); pack.assign(s.z); fresh.assign(s.w); slope.assign(vec2(high(q.add(X.mul(e))).sub(high(q.sub(X.mul(e)))), high(q.add(Z.mul(e))).sub(high(q.sub(Z.mul(e))))).div(2 * e))
    const about = high(q.add(vec2(r, r * 0.4))).add(high(q.add(vec2(-r * 0.4, r)))).add(high(q.sub(vec2(r, r * 0.4)))).add(high(q.sub(vec2(-r * 0.4, r)))).mul(0.25).toVar(), all = high(q.add(X.mul(r * 2.3))).add(high(q.sub(X.mul(r * 2.3)))).add(high(q.add(Z.mul(r * 2.3)))).add(high(q.sub(Z.mul(r * 2.3)))).mul(0.25).toVar()
    sky.assign(about.sub(h).div(r * 1.1).clamp(0, 0.5).add(all.sub(h).div(r * 3).clamp(0, 0.4)).oneMinus())
    // From the floor towards the sun: whatever stands higher than the ray is in its way, softer the further off it is.
    const climb = reach.y.sub(h).max(0).toVar(); If(climb.greaterThan(0.004), () => { for (let k = 1; k <= looks; k++) { const u = climb.mul((k / looks) ** 1.4); dark.assign(dark.max(smoothstep(0.001, u.mul(0.22).add(0.007), high(q.add(sunward.mul(u))).sub(h).sub(u)))) } })
    here.assign(smoothstep(0.0012, 0.006, depth.abs()).max(smoothstep(0.02, 0.12, pack)).max(slope.length().mul(2).min(1)))
    for (const v of [slide, slope, depth, pack, fresh, dark, here]) v.mulAssign(edge); sky.assign(mix(1, sky, edge))
  })
  // Trails further off: only the wide trace knows them, softly.
  If(edge.lessThan(0.999).and(away.lessThan(24)), () => {
    const rim = smoothstep(wide * 0.49, wide * 0.4, off.x.max(off.y)).mul(edge.oneMinus()).mul(smoothstep(24, 14, away)).toVar(), look = q => texture(far, q.div(wide)).level(0), k = FAR_DEEP * 255 / 127, tall = q => look(q).x.sub(128 / 255).mul(k), t = look(P.xz).toVar(), h = t.x.sub(128 / 255).mul(k).toVar()
    If(rim.greaterThan(0.01).and(h.abs().greaterThan(0.0012).or(t.y.greaterThan(0.02))), () => {
      const e = wide / 512, d = vec2(tall(P.xz.add(vec2(e, 0))).sub(tall(P.xz.sub(vec2(e, 0)))), tall(P.xz.add(vec2(0, e))).sub(tall(P.xz.sub(vec2(0, e))))).div(2 * e).mul(1.5).toVar(), deep = h.negate().mul(1.35).toVar()
      slope.addAssign(d.mul(rim)); depth.addAssign(deep.mul(rim)); pack.addAssign(t.y.mul(rim)); sky.mulAssign(deep.max(0).mul(5).min(0.55).mul(rim).oneMinus()); dark.assign(dark.max(smoothstep(0.004, 0.04, tall(P.xz.add(sunward.mul(deep.max(0).mul(0.6)))).sub(h)).mul(rim))); here.assign(here.max(smoothstep(0.004, 0.02, deep.abs()).max(t.y).mul(rim)))
    })
  })
  return { slide, slope, depth, pack, fresh, dark, sky, here }
}

/** Light that runs from the last eight marks outward at `run` metres a second, at xz: x a front with a tail behind it, y narrow rings. 0..1. */
export function echoNode(press, xz, run, fade) {
  const sum = vec2(0).toVar(); If(run.greaterThan(0.01).and(press.time.sub(press.latest).lessThan(fade.mul(1.2))), () => { Loop(ECHOES, ({ i }) => { const e = press.table.element(i), age = press.time.sub(e.z).toVar(), d = xz.sub(e.xy).length().toVar(), front = run.mul(age).sub(d).toVar(); const alive = smoothstep(fade, 0, age).mul(smoothstep(run.mul(fade).mul(0.75).min(3.2), 0.1, d)).mul(e.w), wide = run.mul(0.05).add(0.028), wave = x => x.div(wide).pow(2).negate().exp(); sum.addAssign(vec2(smoothstep(0, 0.1, front).mul(front.div(run.mul(0.42).add(0.18)).negate().exp()), wave(front).add(wave(front.sub(wide.mul(4.5))).mul(0.55)).add(wave(front.sub(wide.mul(9))).mul(0.25))).mul(alive)) }) }); return sum.min(1.2)
}

/**
 * How the pressed ground looks, laid over a finished ground: changes col, rough, shade, n (world, unit) and lit in place. mark: from pressNodes. fact: { look, way, under, light, path } (vec4 each, of this pixel's ground).
 * high: how high this spot of the ground's own relief stands, 0..1. crack: 0..1 where its joints are. grit: vec4 of the fine grain.
 */
export function pressOver(press, mark, { P, N, col, rough, shade, n, lit, metal = null, fact, high, crack, grit }) {
  const { slope, depth, pack, fresh, dark, sky, here } = mark, { look, way, under, light, path } = fact, sink = under.w, hard = smoothstep(0.004, 0.001, sink).toVar(), plates = way.w.mul(hard.oneMinus()).toVar(), xz = P.xz.add(mark.slide).toVar()
  const ring = echoNode(press, xz, way.y, light.w).toVar()
  If(here.greaterThan(0.002).or(ring.x.add(ring.y).greaterThan(0.002)).or(fresh.greaterThan(0.002)), () => {
    const down = mix(depth.div(sink.max(0.004)).clamp(), pack, hard).toVar(), steep = smoothstep(0.25, 1.1, slope.length()).toVar(), rim = depth.negate().div(sink.max(0.004)).mul(3).clamp().toVar(), gone = grit.z.sub(0.5).add(high.sub(0.5).mul(0.7)).toVar()
    // The floor is trodden smooth, the walls are fresh and broken, the rim is loose and dry.
    n.assign(mix(n, N, down.mul(plates.oneMinus()).mul(mix(0.62, 0.15, hard)))); const rag = vec2(grit.x.sub(0.45), grit.z.sub(0.5)).mul(steep.max(rim.mul(0.6))).mul(0.5).mul(look.y.oneMinus())
    n.assign(n.sub(vec3(slope.x.add(rag.x), 0, slope.y.add(rag.y)).mul(1.15)).normalize())
    const trod = down.max(pack.mul(plates.oneMinus())).toVar(); col.mulAssign(mix(1, way.z, trod.mul(plates.mul(0.45).oneMinus()))); col.mulAssign(steep.mul(grit.z.sub(0.5)).mul(0.5).add(rim.mul(0.16).mul(look.x.oneMinus())).add(1))
    const open = smoothstep(0.38, 0.86, down.add(gone.mul(0.55))).mul(way.x).toVar(); col.assign(mix(col, under.xyz.mul(grit.z.mul(0.7).add(0.6)), open)); rough.assign(mix(rough, rough.max(0.75), steep.mul(look.y.oneMinus()).mul(0.6)))
    // Water comes up in the low of it, a dark and shining film; a slick ground shines wherever it was moved.
    const damp = look.x.mul(smoothstep(0.12, 0.7, down)).toVar(), pool = look.x.mul(smoothstep(0.62, 0.95, down.sub(gone.mul(0.3)))).mul(hard.mul(0.6).oneMinus()).mul(steep.oneMinus()).toVar(); col.mulAssign(damp.mul(0.42).add(pool.mul(0.2)).oneMinus()); rough.assign(mix(mix(rough, rough.min(0.34), damp), 0.05, pool)); n.assign(mix(n, N, pool.mul(0.9)).normalize())
    rough.assign(mix(rough, 0.07, look.y.mul(here).mul(0.85)))
    // Between tipped plates it is dark, or lit from below.
    const gap = pack.mul(plates).toVar(); col.mulAssign(gap.mul(0.8).oneMinus()); rough.assign(mix(rough, 0.95, gap))
    // Shade in a hole is not black: light goes to and fro between its walls and takes their colour deeper.
    const bounce = dark.mul(0.62).max(sky.oneMinus().mul(0.5)).toVar(); col.assign(mix(col, col.mul(col.div(col.dot(vec3(0.3, 0.59, 0.11)).max(0.02)).mul(0.55).add(0.45)), bounce)); col.mulAssign(bounce.oneMinus()); shade.mulAssign(mix(1, sky, 0.45))
    // Light. Under the foot it wakes where the ground keeps it: in gaps, in cracks, along threads, in embers; and from there it runs.
    const net = texture(threadTexture(), xz.div(THREADS)).toVar(), beat = sin(press.time.mul(4.1).add(net.z.mul(43))).mul(0.5).add(0.5).toVar(), line = smoothstep(0.7, 0.9, net.x).add(net.x.pow(4).mul(0.35)).toVar(), spark = smoothstep(0.62, 0.9, net.y).mul(smoothstep(0.35, 0.9, beat)).toVar(), ember = smoothstep(0.3, 0.75, net.w.add(grit.z.sub(0.5).mul(0.7)).add(beat.sub(0.5).mul(0.16))).toVar(), fine = texture(threadTexture(), vec2(xz.x.mul(0.8).sub(xz.y.mul(0.6)), xz.x.mul(0.6).add(xz.y.mul(0.8))).div(THREADS * 0.31)).toVar(), glint = sin(press.time.mul(fine.z.mul(3).add(2)).add(fine.z.mul(91))).mul(0.5).add(0.5).toVar(), dots = smoothstep(fine.z.mul(-0.5).add(0.86), fine.z.mul(-0.5).add(1.02), fine.y).mul(glint.mul(glint).mul(1.5).add(0.2)).add(smoothstep(0.35, 0.8, net.w.add(fine.w.sub(0.5).mul(0.5))).mul(0.07)).add(line.mul(0.16)).toVar()
    // On each ground light keeps to something of its own: threads, joints, single grains, or it goes in rings.
    const along = line.mul(path.x).add(crack.add(line.mul(0.42)).mul(path.y)).add(dots.mul(path.z)).add(path.w.mul(0.3)).toVar(), keeps = mix(along.add(0.12), gap.mul(1.7).add(0.03), plates).toVar(); keeps.assign(mix(keeps, ember.mul(0.85).add(0.12), look.w.min(1).mul(plates.oneMinus()).mul(hard.oneMinus()).mul(path.z.oneMinus()).mul(0.85)))
    const went = ring.x.mul(along).mul(path.w.oneMinus()).add(ring.y.mul(path.w).mul(1.5)).toVar(); lit.addAssign(mix(light.xyz, light.xyz.add(0.3), look.w.min(1).mul(hard).mul(0.6)).mul(fresh.pow(1.3).mul(keeps).add(went.mul(0.8)).add(spark.mul(look.w).mul(fresh.add(went.mul(0.6))))).mul(look.z).mul(0.6))
    if (metal) metal.mulAssign(open.max(damp).oneMinus())
  })
}

/**
 * pressWhere(maps, lay, { height }) -> { ground, hold } for createPress, when the ground is one of groundMaterial: maps the same set, lay its material.userData.ground (or layGround(...)).
 * So moss answers as moss and the rock beside it as rock, and a still pool in the moss takes no print.
 */
export function pressWhere(maps, lay = null, { height = () => 0, steep = null } = {}) {
  if (maps.colour) maps = { flat: maps }; const one = Object.keys(maps).filter(k => maps[k]).length === 1, kindOf = k => maps[k].recipe.kind, up = (x, z) => { if (steep) return steep(x, z); const e = 0.15, a = height(x + e, z) - height(x - e, z), b = height(x, z + e) - height(x, z - e); return 1 / Math.sqrt(1 + (a * a + b * b) / (4 * e * e)) }, slot = (x, z) => one || !lay ? 'flat' : lay.slotAt(x, z, height(x, z), up(x, z))
  return { ground: (x, z) => kindOf(slot(x, z)), hold: (x, z) => { if (!lay || !answerOf(kindOf(slot(x, z))).firm) return 1; const r = lay.roughAt(x, z, height(x, z), up(x, z)); return Math.min(1, Math.max(0, (r - 0.12) / 0.25)) } }
}

/**
 * createCrumbs(press, { count, look }) -> a mesh to add to your scene: loose bits thrown up where something is pressed. count (180) of them, one draw, no work between marks: they fly on the card.
 *   look: (x, z) => { ink, light (linear [r, g, b]), y (metres, the ground there) }.
 */
export function createCrumbs(press, { count = 180, look, shadows = false } = {}) {
  const g = new THREE.InstancedBufferGeometry(), base = new THREE.TetrahedronGeometry(1, 1); { const p = base.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.4 * Math.abs(Math.sin(x * 7.1 + y * 5.3 + z * 9.7)); p.setXYZ(i, x * k, y * k * 0.7, z * k) } base.computeVertexNormals() } g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.instanceCount = count
  const make = (name, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a }, from = make('crumbFrom', 4), go = make('crumbGo', 4), ink = make('crumbInk', 4), glow = make('crumbGlow', 3); for (let i = 0; i < count; i++) from.array[i * 4 + 3] = NEVER
  let next = 0, n = 1, frame = -1; const rnd = () => { n = Math.imul(n ^ n >>> 15, 1 | n) + 0x6D2B79F5 | 0; let t = n; t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, flatShading: false }), a = attribute('crumbFrom', 'vec4'), v = attribute('crumbGo', 'vec4'), c = attribute('crumbInk', 'vec4'), age = press.time.sub(a.w)
  // How a crumb flies: up and out, down again, one small hop, and it lies there until it sinks in. What floats rises slowly and drifts.
  const floats = v.w.lessThan(0), size = v.w.abs(), up = v.y, flight = up.div(4.9), t = age.min(flight), hop = age.sub(flight).clamp(0, 0.16), fall = up.mul(t).sub(t.mul(t).mul(4.9)).add(hop.mul(0.8).sub(hop.mul(hop).mul(5))).max(0), along = t.add(hop.mul(0.35)), life = floats.select(smoothstep(2.6, 0.3, age), smoothstep(9, 6, age)).mul(smoothstep(-0.001, 0.03, age)).mul(age.lessThan(20).select(1, 0))
  const spin = age.min(floats.select(float(9), flight.add(0.16))).mul(c.w), S = sin(spin), C = cos(spin), turn = p => { const q = vec3(p.x, p.y.mul(C).sub(p.z.mul(S)), p.y.mul(S).add(p.z.mul(C))); return vec3(q.x.mul(C).sub(q.y.mul(S)), q.x.mul(S).add(q.y.mul(C)), q.z) }, soft = age.mul(-2.2).exp().oneMinus().div(2.2)
  m.positionNode = Fn(() => a.xyz.add(turn(positionGeometry).mul(size).mul(life)).add(floats.select(vec3(v.x.mul(soft).add(sin(age.mul(1.7).add(c.w)).mul(0.02)), up.mul(soft).mul(0.8), v.z.mul(soft)), vec3(v.x.mul(along), fall.add(size.mul(0.35)), v.z.mul(along)))))()
  m.normalNode = varying(cameraViewMatrix.mul(vec4(turn(normalGeometry), 0)).xyz).normalize(); m.colorNode = vec4(c.xyz, 1); m.emissiveNode = varying(attribute('crumbGlow', 'vec3').mul(floats.select(smoothstep(2.4, 0, age), age.mul(-1.1).exp())))
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = shadows; mesh.receiveShadow = true; mesh.name = 'crumbs'
  press.on((r, mark) => {
    const A = r.answer, much = A.crumble * Math.min(1.2, mark.pressure ?? 1) * (mark.crumbs ?? 1), many = Math.min(18, Math.round(much * 11 * Math.sqrt(r.contact / 0.03) + rnd() * 0.8)); if (many < 1) return; const seen = look?.(r.x, r.z) ?? { ink: [0.3, 0.27, 0.24], light: [0, 0, 0], y: 0 }, first = next, sx = -r.dz, sz = r.dx
    for (let q = 0; q < many; q++) { const i = next, a = rnd() * 6.283, e = 0.75 + rnd() * 0.35, u = Math.cos(a) * r.width / 2 * e, w = Math.sin(a) * r.length / 2 * e, x = sx * u + r.dx * w, z = sz * u + r.dz * w, l = Math.hypot(x, z) || 1, air = rnd() < A.puff, fast = (0.18 + rnd() * 0.5) * (air ? 0.5 : 1), k = 0.72 + rnd() * 0.55, s = air ? 0.0022 + rnd() * 0.003 : 0.0035 + 0.0095 * rnd() ** 2.4; next = (next + 1) % count
      from.array.set([r.x + x, seen.y + 0.004, r.z + z, press.field.time], i * 4); go.array.set([x / l * fast + r.dx * 0.1, air ? 0.25 + rnd() * 0.4 : 0.5 + rnd() * 1.05, z / l * fast + r.dz * 0.1, air ? -s : s], i * 4); ink.array.set([seen.ink[0] * k, seen.ink[1] * k, seen.ink[2] * k, (rnd() - 0.5) * 26], i * 4); const b = A.glow * (air ? 1.6 : 0.5 * (rnd() < 0.4)); glow.array.set([seen.light[0] * b, seen.light[1] * b, seen.light[2] * b], i * 3) }
    if (frame !== press.frames) { frame = press.frames; for (const t of [from, go, ink, glow]) t.clearUpdateRanges() } // three.js leaves them; what was thrown before the last frame is on the card already
    for (const t of [from, go, ink, glow]) { const w = t.itemSize; if (first + many <= count) t.addUpdateRange(first * w, many * w); else { t.addUpdateRange(first * w, (count - first) * w); t.addUpdateRange(0, (first + many - count) * w) } t.needsUpdate = true }
  })
  return Object.assign(mesh, { dispose() { g.dispose(); base.dispose(); m.dispose(); mesh.removeFromParent() } })
}
