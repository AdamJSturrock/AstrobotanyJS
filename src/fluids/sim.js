// Bleeding, step by step: a wound pushes its liquid out, trickles find their way down the skin, drops hang, neck and fall, and what lands makes a
// puddle, a heap of rope, a mirror ball or a pit. No three.js, no clock and no dice but the seed: the same calls give the same drops on a server and
// on every screen. src/three/fluids.js draws what this keeps; a game reads the events, at() and ledger().
//
//   const b = createBleeding(grow(genome, { detail: 0.3 }), { seed: 1 }); b.wound([x, y, z]); const events = b.step(1 / 60)
import { clamp, dot, mad, norm, smooth } from '../core/math.js'
import { noise } from '../core/noise.js'
import { Rng } from '../core/rng.js'
import { knock } from '../motion.js'
import { bloodOf } from './blood.js'
import { beadOf, liquidOf, meet, speedOf } from './liquids.js'
import { Pool } from './pool.js'
import { sizeOf, surfaceOfPlant } from './surface.js'

const STEP = 1 / 60, BALL = 4 / 3 * Math.PI
export const radiusOf = v => Math.cbrt(Math.max(0, v) / BALL)
/** Limits that keep a phone and a server happy. A plant with more wounds than this loses its oldest scar. */
export const MOST = { wounds: 8, runs: 34, drops: 90, balls: 26, rope: 72 }

/**
 * createBleeding(meshData, { seed, gravity (Earth = 1), blood (else bloodOf), planet, plant (what events carry), ground(x, z) in the plant's space, most }) -> bleeding.
 * bleeding.wound(point, normal, { size = 1, depth = 0.6, liquid, color, amount }) -> wound. point is in the plant's own space; it is moved to the nearest skin.
 * bleeding.step(dt) -> events { type, t, plant, at: [x, y, z], liquid, color, amount (ml), r (m), does: [...] }: bleed, drip, puddle, corrode, clot, scar, burn, steam.
 * bleeding.on(type | '*', f), .at(x, z) -> what lies there, .ignite(x, z), .ledger() -> where every millilitre is, .clear().
 */
export function createBleeding(data, { seed = 1, gravity = 1, blood = null, planet = null, plant = null, ground = null, most = {} } = {}) {
  const S = sizeOf(data), B = beadOf(S), U = BALL * B ** 3, cap = { ...MOST, ...most }, floorAt = ground ?? (() => 0), H = Math.max(data.height || S, 1e-3), G = 9.8 * gravity * Math.sqrt(clamp(S, 0.08, 1.6)), own = blood ?? bloodOf(data.genome, { planet })
  const wounds = [], runs = [], drops = [], balls = [], ropes = [], pools = new Map(), listeners = new Map(), splashes = []; let rng = new Rng(`bleed:${seed}`), t = 0, left = 0, events = [], id = 0, lost = 0, surface = null
  const emit = (type, at, w, more = {}) => { const e = { type, t, plant, at, liquid: w.l.id, color: w.blood.color, does: w.l.does, ...more }; events.push(e); for (const k of [type, '*']) for (const f of listeners.get(k) ?? []) f(e) }, ml = v => v * 1e6

  function newRun(w, p, n, { push = 0, share = 1, deep = 0, after = 0 } = {}) {
    if (runs.length >= cap.runs) { const i = runs.findIndex(r => r.quiet > 6 && !r.head); if (i < 0) return null; const [r] = runs.splice(i, 1); for (const v of r.film) lost += v; lost += r.tip }
    const l = w.l, X = l.shape, vb = U * X.bead ** 3, wide = B * X.bead * X.width, path = surface.trace(p, n, { wander: clamp(0.75 - 0.13 * Math.log10(l.viscosity / 0.001), 0.06, 0.75), wide, seed: rng.range(0, 99), up: !!X.rise, push, floor: floorAt(p[0], p[2]), most: 150 }); if (path.n < 2) return null
    const e = path.n - 1, at = [0, 1, 2].map(k => path.at[e * 3 + k]), run = { id: ++id, w, l, path, share, deep, vb, wide, s: 0, head: 0, v: 0, film: new Float32Array(path.n), eat: new Float32Array(path.n), tip: 0, crit: vb * rng.range(0.8, 1.35), quiet: 0, seed: rng.range(0, 99), done: false, slugs: [], after, born: t, fed: 0, q: 0, stream: 0, kids: 0, fork: X.hold || X.width > 1.2 ? Infinity : rng.range(0.12, 0.3) * S * (l.viscosity > 1 ? 2.5 : 1), end: path.end, at }
    // Where a drop from its lip lands: lower down on the plant, or on the ground.
    if (path.end !== 'ground' && !X.rise) { const o = [at[0], at[1] - B * 1.2, at[2]], hit = surface.cast(o, [0, -1, 0], o[1] - floorAt(at[0], at[2])); run.land = hit && hit.n[1] > 0.05 ? { y: hit.p[1], hit } : { y: floorAt(at[0], at[2]), hit: null } }
    runs.push(run); return run
  }

  function wound(point, normal = null, { size = 1, depth = 0.6, liquid = null, color = null, amount = 1, pressure = null, axis = null } = {}) {
    surface ??= surfaceOfPlant(data); let q = null; if (normal) q = surface.cast(mad(point, normal, B * 1.5), normal.map(v => -v), B * 5); q ??= surface.nearest(point, S, normal) ?? surface.nearest(point, S); if (!q) return null
    const mine = liquid || color ? { ...bloodOf(data.genome, { planet, liquid: liquid ?? own.liquid }), ...(color ? { color } : {}) } : own, l = liquidOf(liquid ?? own.liquid), X = l.shape, n = q.n
    if (wounds.length >= cap.wounds) { const w = wounds.shift(); lost += w.mouth; for (let i = runs.length - 1; i >= 0; i--) if (runs[i].w === w) { const r = runs[i]; for (const v of r.film) lost += v; lost += r.head + r.tip; for (const g of r.slugs) lost += g.vol; runs.splice(i, 1) } for (let i = drops.length - 1; i >= 0; i--) if (drops[i].run?.w === w) drops[i].run = null }
    // Pressure falls towards the top, as in any standing pipe.
    const high = clamp(q.p[1] / H), P = clamp((pressure ?? mine.pressure) * (1 - 0.45 * high), 0.05, 1), V = mine.amount * size * (0.45 + depth * 0.55) * U * amount * (0.55 + P * 0.75) * Math.min(1.6, X.bead ** 0.8), thick = Math.log10(l.viscosity / 0.001)
    const w = { id: ++id, p: q.p, n, v: q.v, r: B * (1.05 + 0.85 * size) * (X.hold ? 1.15 : 1), size, depth, l, blood: mine, V, V0: V, P, t: 0, tau: 2.4 + Math.max(0, thick) * 1.15, mouth: 0, flow: 0, clot: 0, heal: 0, state: 'bleeding', seed: rng.range(0, 99), axis: axis ?? norm([rng.range(-1, 1), rng.range(-0.4, 0.4), rng.range(-1, 1)]), clotAt: l.clot * (0.85 + rng.next() * 0.3) * (0.8 + size * 0.2), eat: 0 }
    wounds.push(w)
    const count = Math.max(1, Math.round(X.runs * (0.55 + 0.3 * size))), down = [0, X.rise ? 1 : -1, 0], g = dot(down, n), slip = mad(down, n, -g), dir = Math.hypot(...slip) > 0.1 ? norm(slip) : norm(mad([1, 0, 0.3], n, -dot([1, 0, 0.3], n))), side = norm([n[1] * dir[2] - n[2] * dir[1], n[2] * dir[0] - n[0] * dir[2], n[0] * dir[1] - n[1] * dir[0]])
    for (let i = 0; i < count; i++) {
      const a = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2, o = mad(mad(q.p, side, a * w.r * 0.6), dir, w.r * 0.22 * (1 - a * a * 0.5)), h = surface.cast(mad(o, n, w.r), n.map(v => -v), w.r * 3) ?? surface.nearest(o, w.r * 1.5) ?? q
      newRun(w, h.p, h.n, { push: a * 0.7, share: Math.abs(a) < 0.35 ? 1 : rng.range(0.3, 0.75), after: Math.abs(a) < 0.35 ? 0 : rng.range(0.15, 1.4) * (1 + thick * 0.25) })
    }
    if (!runs.some(r => r.w === w)) newRun(w, q.p, n)
    // The first of it is out before you have lifted the knife.
    for (const r of runs) if (r.w === w && !X.hold) { const q0 = Math.min(w.V * 0.1, r.vb * 0.4 * r.share); r.head = q0; w.V -= q0 }
    emit('bleed', q.p, w, { amount: ml(V), r: w.r, pressure: P }); return w
  }

  const poolOf = w => { let p = pools.get(w.l.id); if (!p) { const lo = data.min, hi = data.max, across = Math.max(hi[0] - lo[0], hi[2] - lo[2]), size = clamp(across * 1.25, S * 1.1, S * 1.9), at = w.p; p = new Pool(w.l, mix3(at[0], (lo[0] + hi[0]) / 2), mix3(at[2], (lo[2] + hi[2]) / 2), size, B, seed + 3); p.w = w; p.blood = w.blood; pools.set(w.l.id, p) } return p }, mix3 = (a, b) => a * 0.35 + b * 0.65
  function land(w, x, z, y, vol, speed, bit = false) {
    if (w.l.shape.hold) { rollBall(w, x, z, vol, speed); if (!bit) emit('drip', [x, y, z], w, { amount: ml(vol), r: radiusOf(vol) }); return }
    // Poured on something else: oil floats, water on lava steams, a spark on oil burns.
    for (const p of pools.values()) if (p.l !== w.l && p.depth(x, z) > p.rest * 0.1) { const m = meet(w.l, p.l); if (m.makes === 'fire') p.fire = Math.max(p.fire, 1); if (m.how === 'reacts' && !bit) emit(m.makes === 'fire' ? 'burn' : 'steam', [x, y, z], w, { r: p.r, on: p.l.id, makes: m.makes }) }
    const p = poolOf(w), r = radiusOf(vol), X = w.l.shape; p.w = w; p.blood = w.blood; const was = p.depth(x, z); lost += p.add(x, z, vol, Math.max(p.cell * 1.3, r * (X.stream ? 1 : 1.5)))
    if (!bit) {
      if (X.ripple && was > p.rest * 0.2) p.knock(x, z, clamp(speed / Math.sqrt(G * S)) * 0.8); splashes.push({ p: [x, y, z], t, r, w }); if (splashes.length > 12) splashes.shift(); emit('drip', [x, y, z], w, { amount: ml(vol), r })
    }
  }
  function splash(w, d) { // thin liquids throw a crown of small drops, and the drop itself loses what they carry
    const k = w.l.shape.splash ?? 0; if (!k || d.bit || drops.length > cap.drops - 12) return 0; const n = Math.round(3 + k * 5 * rng.range(0.6, 1)), v = Math.sqrt(G * B * 14) * 0.6 * (0.6 + k * 0.5); let out = 0
    for (let i = 0; i < n; i++) { const a = (i + rng.range(0, 0.8)) / n * 6.283, q = d.vol * 0.03 * rng.range(0.4, 1.3); out += q; const s = rng.range(0.35, 1); drops.push({ w, p: d.p.slice(), v: [Math.cos(a) * v * s * 0.62, v * rng.range(0.5, 1), Math.sin(a) * v * s * 0.62], vol: q, bit: true, t: 0, y0: d.p[1], floor: d.floor, seed: rng.next() * 9, L: 0, wob: 0.4, wobV: 0 }) } return out
  }
  function rollBall(w, x, z, vol, speed) {
    const metal = w.l.shape.roll, n = metal && vol > U * 0.5 ? 1 + rng.int(1, 3) : 1; let rest = vol
    for (let i = 0; i < n; i++) { const q = i === n - 1 ? rest : vol * rng.range(0.08, 0.3); rest -= q; const a = rng.range(0, 6.283), v = metal ? Math.sqrt(G * S) * rng.range(0.08, 0.3) * (i === n - 1 ? 0.35 : 1) : 0; balls.push({ w, x: x + Math.cos(a) * B * 0.3, z: z + Math.sin(a) * B * 0.3, y: 0, vy: metal ? speed * rng.range(0.15, 0.3) : speed * 0.05, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vol: q, wob: -0.5, wobV: 0, seed: rng.range(0, 9), t: 0 }) }
    while (balls.length > cap.balls) { let s = 0; balls.forEach((b, i) => { if (b.vol < balls[s].vol) s = i }); const [b] = balls.splice(s, 1); let near = null, d = Infinity; for (const o of balls) { const q = o.w.l === b.w.l ? Math.hypot(o.x - b.x, o.z - b.z) : Infinity; if (q < d) { d = q; near = o } } if (near) { near.vol += b.vol; near.wobV += 2 } else lost += b.vol }
  }

  function stepWound(w, dt) {
    w.t += dt; const X = w.l.shape, close = 1 - smooth(w.clotAt * 0.62, w.clotAt, w.t); let k = 1
    if (X.pulse) k = 0.15 + 2.4 * knock(w.t * 0.95); else if (X.glug) k = 0.12 + 2.6 * Math.max(0, Math.sin(w.t * 1.5 + w.seed)) ** 3; else if (X.hold) k = 1
    w.flow = Math.min(w.V, w.V * k * close * (0.35 + w.P) * Math.min(1, w.t * 3) / w.tau * dt); w.V -= w.flow
    if (w.state === 'bleeding' && w.t > w.clotAt) { w.state = 'clotted'; emit('clot', w.p, w, { set: w.l.set, amount: 0, r: w.r }) }
    w.clot = smooth(w.clotAt * 0.7, w.clotAt * 1.15, w.t); w.heal = smooth(w.clotAt + 8, w.clotAt + 26, w.t); if (w.state === 'clotted' && w.heal >= 1) { w.state = 'scar'; emit('scar', w.p, w, { amount: 0, r: w.r }); lost += w.mouth; w.mouth = 0 }
    if (w.l.corrosion > 0.5 && w.state === 'bleeding') w.eat = Math.min(1, w.eat + dt * 0.12)
    const list = runs.filter(r => r.w === w && !r.deep && !r.forked && w.t > r.after); if (!list.length) { w.mouth += w.flow; return }
    if (X.hold) { // it gathers at the mouth until its own weight pulls it off
      w.mouth += w.flow; w.crit ??= U * X.bead ** 3 * rng.range(0.7, 1.4) * (X.roll ? 0.55 : 1); if (w.mouth > w.crit || (w.clot > 0.6 && w.mouth > w.crit * 0.25)) { const r = list[Math.floor(rng.next() * list.length)], q = Math.min(w.mouth, w.crit); w.mouth -= q; w.crit = null; r.slugs.push({ s: 0, v: 0, vol: q, wob: 0.4, wobV: 0, seed: rng.range(0, 9), t: 0 }); r.quiet = 0 } return
    }
    let sum = 0; for (const r of list) sum += r.share; const give = w.flow + w.mouth; w.mouth = 0; for (const r of list) { const q = give * r.share / sum; r.film[0] += q; r.q += (q / dt - r.q) * Math.min(1, dt * 2) }
  }

  function stepRun(r, dt) {
    const { l, path, film } = r, X = l.shape, ds = path.step, V = speedOf(l, gravity) * S, full = path.length, dry = l.evaporate / 60 * dt; r.quiet += dt
    if (X.hold) { stepSlugs(r, dt, V); return }
    const keep = X.film * B * X.bead * r.wide * 1.3 * ds, ih = Math.min(path.n - 1, Math.floor(r.s / ds)), setting = 1 - r.w.clot * (l.set === 'skin' || l.set === 'crystal' || l.set === 'crust' ? 0.96 : 0.6); let arrive = 0
    // What stands above the film it leaves behind runs on, faster where it is deeper, so a pulse from the wound travels down as a wave.
    for (let i = ih; i >= 0; i--) { const a = film[i]; if (a <= 0) continue; if (dry) { const e = Math.min(a, a * dry * 0.4 + keep * dry * 0.3); film[i] -= e; lost += e } const m = film[i] - keep; if (m > 0) { const f = Math.min(0.55, V * (1.1 + 0.5 * Math.min(4, m / keep)) * (0.3 + 0.7 * path.slope[i]) * setting * dt / ds), q = m * f; film[i] -= q; if (i >= ih) arrive += q; else film[i + 1] += q; if (q > keep * 0.002) r.quiet = 0 } if (l.corrosion > 0.5) r.eat[i] = Math.min(1, r.eat[i] + dt * 0.1 * l.corrosion) }
    if (!r.done) {
      r.head += arrive; const least = r.vb * 0.1, size = r.head / r.vb
      if (r.head > least) {
        const slope = path.slope[ih], jerk = l.viscosity < 0.05 ? 0.35 + 1.3 * smooth(-0.35, 0.35, noise(r.seed, r.s / B * 0.22, 1.5)) : 1, v = V * clamp(Math.cbrt(size), 0.35, 1.7) * (0.3 + 0.7 * slope) * jerk * setting; r.v += (v - r.v) * Math.min(1, dt * 9); const go = Math.min(r.v * dt, ds * 0.9), was = r.s; r.s = Math.min(full, r.s + go)
        const leave = Math.min(r.head - least * 0.5, keep * (r.s - was) / ds); if (leave > 0) { r.head -= leave; film[ih] += leave } r.quiet = 0
        // A fat head on thin liquid splits and goes both ways round.
        if (r.s > r.fork && r.head > r.vb * 0.45 && r.deep < 2 && runs.length < cap.runs - 4) { r.fork = r.kids++ < (X.runs > 3 ? 2 : 1) ? r.s + rng.range(0.14, 0.35) * S : Infinity; const i = Math.max(0, ih - 1), kid = newRun(r.w, at3(path.at, i), at3(path.normal, i), { push: rng.sign() * rng.range(0.8, 1.3), share: 0.5, deep: r.deep }); if (kid) { kid.forked = r; const q = r.head * rng.range(0.3, 0.5); r.head -= q; kid.head = q; kid.off = i } }
        if (r.s >= full - 1e-9) { r.done = true; r.tip += r.head; r.head = 0 }
      } else r.v *= 0.9
    } else r.tip += arrive
    if (!r.done) return
    r.fed += (arrive / dt - r.fed) * Math.min(1, dt * 1.5)
    if (r.end === 'ground') { if (r.tip > 0) { const q = r.tip * Math.min(1, dt * 6); r.tip -= q; const [x, y, z] = r.at; if (l.shape.hold) rollBall(r.w, x, z, q, 0); else { const p = poolOf(r.w); p.w = r.w; p.blood = r.w.blood; lost += p.add(x + path.normal[(path.n - 1) * 3] * B, z + path.normal[(path.n - 1) * 3 + 2] * B, q, B * 1.6) } } return }
    if (r.stream) return stepStream(r, dt)
    // A drop swells until its weight beats its surface tension. What sets as it hangs stays there, as an icicle.
    if (r.tip > r.crit && drops.length < cap.drops && setting > 0.12) release(r, r.crit)
  }
  const at3 = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]
  function release(r, vol, slug = null) {
    const { l } = r, X = l.shape; r.tip = Math.max(0, r.tip - vol); r.crit = r.vb * rng.range(0.75, 1.4); r.quiet = 0
    drops.push({ w: r.w, run: r, p: [r.at[0], r.at[1] + (X.rise ? 1 : -1) * radiusOf(vol) * 0.9, r.at[2]], v: [0, 0, 0], vol, bit: false, t: 0, y0: r.at[1], floor: r.land?.y ?? floorAt(r.at[0], r.at[2]), hit: r.land?.hit ?? null, seed: slug?.seed ?? rng.next() * 9, L: l.string > 0.15 ? 1 : 0, wob: slug?.wob ?? 0.25, wobV: 0, rest: 0 })
  }
  function stepStream(r, dt) { // honey: one thread from the lip to the ground, which coils where it lands
    const q = r.tip * Math.min(1, dt * 5); r.tip -= q; r.flow = (r.flow ?? 0) + (q / dt - (r.flow ?? 0)) * Math.min(1, dt * 2.5); r.stream += dt; const thin = Math.sqrt(Math.max(0, r.flow) / (r.vb * 0.9)), a = r.stream * 5.2 + r.seed, R = B * 1.15 * (0.75 + 0.25 * Math.sin(r.stream * 0.7)) * clamp(thin * 1.4, 0.3, 1), x = r.at[0] + Math.cos(a) * R, z = r.at[2] + Math.sin(a) * R; r.quiet = 0; r.thin = thin
    if (r.land.hit) { if (r.kid) r.kid.film[0] += q; else lost += q } else land(r.w, x, z, r.land.y, q, 0, true)
    if (l_coil(r)) { r.lay = (r.lay ?? 0) + dt; if (r.lay > 0.05) { r.lay = 0; const rope = r.rope ??= (ropes.push({ w: r.w, r: 0, at: [], y: r.land.y }), ropes[ropes.length - 1]); rope.at.push({ x, z, t, k: clamp(thin, 0.25, 1) }); if (rope.at.length > cap.rope) rope.at.shift() } }
    if (thin < 0.16) { r.stream = 0; r.rope = null; r.crit = r.vb * 0.5 }
  }
  const l_coil = r => r.l.shape.coil && !r.land.hit
  function stepSlugs(r, dt, V) {
    const { l, path } = r, X = l.shape; r.slugs.sort((a, b) => b.s - a.s)
    for (let i = 0; i < r.slugs.length; i++) {
      const g = r.slugs[i], k = Math.min(path.n - 1, Math.floor(g.s / path.step)), slope = path.slope[k]; g.t += dt; g.wobV += (-g.wob * (X.roll ? 420 : 150) - g.wobV * (X.roll ? 5 : 2.6)) * dt; g.wob += g.wobV * dt
      const top = V * (X.roll ? 1.5 : 1) * (0.2 + 0.8 * slope) * clamp(Math.cbrt(g.vol / r.vb), 0.5, 1.4); g.v += (top - g.v) * Math.min(1, dt * (X.roll ? 5 : 3)); g.s += g.v * dt; r.quiet = 0; const ahead = r.slugs[i - 1]; if (ahead && ahead.s - g.s < (radiusOf(ahead.vol) + radiusOf(g.vol)) * 0.8) { if (X.roll || ahead.vol < r.vb * 1.4) { ahead.vol += g.vol; ahead.wobV += 5; r.slugs.splice(i--, 1); continue } g.s = Math.min(g.s, ahead.s - radiusOf(ahead.vol)); g.v *= 0.5 }
      if (g.s >= path.length) {
        // A lump holds on by its neck for a moment before it drops.
        g.s = path.length; g.hang = (g.hang ?? 0) + dt; if (r.end === 'ground') { rollBall(r.w, r.at[0] + path.normal[(path.n - 1) * 3] * radiusOf(g.vol), r.at[2] + path.normal[(path.n - 1) * 3 + 2] * radiusOf(g.vol), g.vol, 0); r.slugs.splice(i--, 1) } else if (r.end !== 'rest' || g.hang > 2) { if (g.hang > (X.roll ? 0.12 : 0.9)) { release(r, g.vol, g); r.slugs.splice(i--, 1) } }
      }
    }
  }
  function stepDrops(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i], { l } = d.w, X = l.shape; d.t += dt; d.wobV += (-d.wob * (X.wobble ? 150 : 700) - d.wobV * (X.wobble ? 2.2 : 7)) * dt; d.wob += d.wobV * dt
      if (X.rise) { // plasma climbs away and thins out
        d.v[1] += (S * 0.42 - d.v[1]) * dt * 2; const sway = Math.sin(d.t * 2.3 + d.seed * 5) * S * 0.09; d.p[0] += sway * dt; d.p[2] += Math.cos(d.t * 1.9 + d.seed * 3) * S * 0.09 * dt; d.p[1] += d.v[1] * dt; const e = Math.min(d.vol, d.vol * dt * 0.55 + r0(d) * dt); d.vol -= e; lost += e; if (d.vol < U * 0.01 || d.t > 6) { lost += d.vol; drops.splice(i, 1) } continue
      }
      const r = radiusOf(d.vol), slow = Math.min(1, d.t / (0.04 + l.string * 0.45 + (X.wobble ? 0.15 : 0))), reach = d.y0 - d.p[1]
      if (d.L && X.bounce && !d.bit) { // elastic: it hangs from its thread and bounces, a little lower each time, until the thread gives
        const span = Math.max(S * 0.12, (d.y0 - d.floor)), want = span * (0.22 + d.t * 0.13), pull = (want - reach) * 26; d.v[1] -= (pull - (-d.v[1]) * 1.15) * dt; if (d.t > 5.5 + d.seed * 0.35 || !d.run) d.L = 0
      } else { d.v[1] -= G * slow * dt; if (d.L) { const v = -S * (1.7 - l.string * 1.15) * (0.3 + 0.7 * slow); if (d.v[1] < v) d.v[1] = v; if (!X.stream && reach > S * 0.42 * l.string + r * 2) d.L = 0 } }
      for (let k = 0; k < 3; k++) d.p[k] += d.v[k] * dt
      const floor = d.bit ? floorAt(d.p[0], d.p[2]) : d.floor; if (d.p[1] - r * 0.6 > floor || (d.bit && d.v[1] > 0)) continue
      const speed = Math.abs(d.v[1]); d.p[1] = floor; drops.splice(i, 1)
      if (d.hit && !d.bit) { // it lands lower down on the plant, and runs on from there
        const run = d.run; let kid = run?.kid; if (run && !kid && run.deep < 2) { kid = newRun(d.w, d.hit.p, d.hit.n, { deep: run.deep + 1, share: 1 }); if (kid) { run.kid = kid; kid.forked = run } } if (kid) { kid.quiet = 0; if (X.hold) kid.slugs.push({ s: 0, v: 0, vol: d.vol, wob: -0.5, wobV: 0, seed: d.seed, t: 0 }); else { kid.film[0] += d.vol; kid.hits = t } emit('drip', d.hit.p, d.w, { amount: ml(d.vol), r, on: 'plant' }); if (X.stream && run) run.stream = 0.01 } else { lost += d.vol; emit('drip', d.hit.p, d.w, { amount: ml(d.vol), r, on: 'plant' }) } continue
      }
      const away = splash(d.w, d); land(d.w, d.p[0], d.p[2], floor, d.vol - away, speed, d.bit); if (X.stream && d.run && !d.bit) d.run.stream = 0.01
    }
  }
  const r0 = () => U * 0.02
  function stepBalls(dt) {
    for (const b of balls) { const X = b.w.l.shape; b.t += dt; b.wobV += (-b.wob * (X.roll ? 300 : 130) - b.wobV * (X.roll ? 6 : 1.7)) * dt; b.wob += b.wobV * dt; b.vy -= G * dt; b.y += b.vy * dt; if (b.y < 0) { b.y = 0; if (b.vy < -Math.sqrt(G * B) * 0.7) { b.wobV -= X.roll ? 3 : 5; b.vy *= X.roll ? -0.38 : -0.16 } else b.vy = 0 } if (b.y === 0) { const f = Math.exp(-dt * (X.roll ? 0.9 : 9)); b.vx *= f; b.vz *= f } b.x += b.vx * dt; b.z += b.vz * dt
      const e = Math.min(b.vol, b.vol * (b.w.l.evaporate / 60) * dt * 0.5); b.vol -= e; lost += e }
    for (let i = 0; i < balls.length; i++) for (let j = balls.length - 1; j > i; j--) { const a = balls[i], b = balls[j]; if (a.w.l !== b.w.l || a.y > B || b.y > B) continue; const ra = radiusOf(a.vol), rb = radiusOf(b.vol), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-6
      if (a.w.l.shape.roll) { if (d < (ra + rb) * 0.92) { const q = a.vol + b.vol; a.x = (a.x * a.vol + b.x * b.vol) / q; a.z = (a.z * a.vol + b.z * b.vol) / q; a.vx = (a.vx * a.vol + b.vx * b.vol) / q; a.vz = (a.vz * a.vol + b.vz * b.vol) / q; a.wobV += 6 * Math.min(1, rb / ra * 1.4); a.vol = q; balls.splice(j, 1) } else if (d < (ra + rb) * 5) { const f = S * 0.5 * dt / d; a.vx += dx * f * rb / (ra + rb); a.vz += dz * f * rb / (ra + rb); b.vx -= dx * f * ra / (ra + rb); b.vz -= dz * f * ra / (ra + rb) } }
      else if (d < (ra + rb) * 0.86) { const f = ((ra + rb) * 0.86 - d) / d * 0.5 * Math.min(1, dt * 7); a.x -= dx * f; a.z -= dz * f; b.x += dx * f; b.z += dz * f; if (a.t > 0.2 && b.t > 0.2 && Math.abs(a.wob) < 0.05) a.wobV += 0.5 } }
  }
  let beat = 0
  function tick() {
    const dt = STEP; t += dt; for (const w of wounds) if (w.state !== 'scar') stepWound(w, dt); for (const r of [...runs]) stepRun(r, dt); stepDrops(dt); stepBalls(dt)
    while (splashes.length && t - splashes[0].t > 0.9) splashes.shift(); if (++beat % 2) return
    for (const rope of ropes) while (rope.at.length && t - rope.at[0].t > 9) rope.at.shift(); for (let i = ropes.length - 1; i >= 0; i--) if (!ropes[i].at.length && !runs.some(r => r.rope === ropes[i])) ropes.splice(i, 1)
    for (const p of pools.values()) {
      if (!p.volume && !(p.awake > 0)) continue; const burning = p.fire > 0; p.step(dt * 2); const [x, z] = p.mid ?? [p.x, p.z], at = [x, floorAt(x, z), z]
      if (p.r > p.told * 1.25 && p.r > B) { p.told = p.r; emit('puddle', at, p.w, { r: p.r, amount: ml(p.volume), depth: p.volume / Math.max(p.area, 1e-9) }) }
      if (p.l.corrosion > 0.5 && p.volume && t - (p.ate ?? -9) > 1.5) { p.ate = t; let deep = 0; for (const v of p.pit) if (v > deep) deep = v; emit('corrode', at, p.w, { r: p.r, amount: ml(p.volume), depth: deep * B }) }
      if (burning && t - (p.lit ?? -9) > 0.5) { p.lit = t; emit('burn', at, p.w, { r: p.r, amount: ml(p.volume) }) }
    }
  }
  const total = () => { let onPlant = 0, falling = 0, onGround = 0, gone = lost, inPlant = 0; for (const w of wounds) { inPlant += w.V; onPlant += w.mouth } for (const r of runs) { for (const v of r.film) onPlant += v; onPlant += r.head + r.tip; for (const g of r.slugs) onPlant += g.vol } for (const d of drops) falling += d.vol; for (const b of balls) onGround += b.vol; for (const p of pools.values()) { onGround += p.volume; gone += p.gone } return { onPlant, falling, onGround, gone, inPlant } }
  const bleeding = {
    data, size: S, bead: B, blood: own, wounds, runs, drops, balls, ropes, pools, splashes, plant,
    get time() { return t }, /** Is anything still moving? */ get busy() { return drops.length > 0 || wounds.some(w => w.state !== 'scar') || balls.some(b => Math.abs(b.wob) + Math.abs(b.vx) + Math.abs(b.vz) > 1e-3) || runs.some(r => r.quiet < 1) || [...pools.values()].some(p => p.awake > 0 || p.volume > 0) },
    wound, step(dt) { left += Math.min(dt, 2); while (left >= STEP - 1e-9) { left -= STEP; tick() } const out = events; events = []; return out },
    on(type, f) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(f); return () => listeners.get(type).delete(f) },
    /** What lies at x, z on the ground: { liquid, depth (m), slip, stick, heat, corrosion, does, fire }, or null. For feet, wheels and noses. */
    at(x, z) { let best = null; for (const p of pools.values()) { const d = p.depth(x, z); if (d > p.rest * 0.05 && (!best || p.l.density < best.l.density)) best = { l: p.l, depth: d, fire: p.fire } } for (const b of balls) if (Math.hypot(b.x - x, b.z - z) < radiusOf(b.vol)) best ??= { l: b.w.l, depth: radiusOf(b.vol), fire: 0 }; if (!best) return null; const { l } = best; return { liquid: l.id, depth: best.depth, slip: l.slip, stick: l.stick, heat: l.heat, corrosion: l.corrosion, does: l.does, fire: best.fire } },
    /** Set fire to what burns at x, z. true if it caught. */ ignite(x, z) { for (const p of pools.values()) if (p.l.does.includes('ignite') && p.l.heat < 200 && p.depth(x, z) > p.rest * 0.03) { p.fire = 1; p.awake = 2; return true } return false },
    /** Millilitres: bled = onPlant + falling + onGround + gone (dried, drunk, burnt or grown over). */ ledger() { const v = total(), o = {}; for (const k in v) o[k] = ml(v[k]); o.bled = o.onPlant + o.falling + o.onGround + o.gone; return o },
    clear() { for (const a of [wounds, runs, drops, balls, ropes, splashes]) a.length = 0; pools.clear(); lost = 0; rng = new Rng(`bleed:${seed}`); t = 0; left = 0; events = [] },
  }
  return bleeding
}

/** The open ends a plant already has: cut trunks (team saw), snapped branches, sliced fruit (team larder), as [{ point, normal, size, depth }], the widest few first. */
export function woundsOf(data, most = 6) {
  const B = beadOf(sizeOf(data)), size = r => clamp(r / B * 0.35, 0.6, 2.4), out = []
  for (const c of data.saw?.cuts ?? []) out.push({ point: c.centre, normal: c.normal, size: size(c.radius), depth: 1, from: 'saw' })
  for (const c of data.breaks ?? []) out.push({ point: c.centre, normal: c.normal, size: size(c.radius), depth: 0.6, from: 'snap' })
  for (const c of data.piece?.cuts ?? []) { const n = [-c[0], -c[1], -c[2]], o = data.piece.centre ?? [0, 0, 0], k = dot(c, o) - c[3]; out.push({ point: mad(o, c.slice(0, 3), -k), normal: n, size: 1.2, depth: 0.8, from: 'slice', color: data.piece.juice ?? null }) }
  return out.sort((a, b) => b.size - a.size).slice(0, most)
}
