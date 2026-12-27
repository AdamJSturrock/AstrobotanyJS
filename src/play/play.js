// Plants as part of the game: they notice players, act, are picked, felled and grow back. Plain state machines and plain
// numbers, no three.js: the same code runs in the page and on a game server in node, and the same steps give the same result.
//
//   const play = createPlay({ seed: 1 })
//   const kind = play.kind(grow({ family: 'lunger', seed: 5 }, { detail: 0.2 }))
//   const plant = play.add(kind, { x: 3, z: -2 })
//   play.on('snap', e => hurt(e.by, e.damage))
//   play.update(dt, [{ id: 'ada', x, y, z }])
//
// How a plant looks right now is twelve numbers in play.pose and four per organ in play.crops. src/three/play.js hands those
// two arrays to the graphics card as they are. Only plants near a player, or still settling, are looked at in a step.
import { harvestOf, chance, RARITY, rarityAt, seedOf } from './harvest.js'
import { traitsOf } from './traits.js'

const { min, max, abs, hypot, sin, cos, exp, ceil, floor, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Numbers per plant in play.pose: lean x and z (in the plant's own frame), hidden, open (0 as it grew, -1 shut, 1 wide);
 *  extra glow, shake, toppled, gone; where its organs start in play.crops, look x and z, spare. All 0: the plant as it always was. */
export const POSE = 12
/** Numbers per organ in play.crops: when it was picked, seconds to grow back, its rarity 0..4, how many times it was picked. */
export const CROP = 4
/** How far a full lean (1) bends the top of a plant, radians. */
export const BEND = 1.25
/** The stub that a picked organ leaves, as a share of its size, and how long it stays one, as a share of the time to grow back. */
export const STUB = 0.12, WAIT = 0.3
const NEVER = -1e6, SHOTS = 192, FALL = 1.1, DEAF = 2.5

/** How large an organ is, STUB..1, u of the way (0..1) from picked to ripe. */
export const grownTo = u => u >= 1 ? 1 : STUB + (1 - STUB) * smooth(WAIT, 1, u)
/** Bend a point of a plant H tall by a lean: the stem follows an arc, so nothing is stretched. Repeated in src/three/play.js. */
export function bend(p, lx, lz, H, out = p) {
  const m = hypot(lx, lz); if (m < 1e-5) { out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; return out }
  const dx = lx / m, dz = lz / m, c = m * BEND / H, y = max(p[1], 0), a = c * y, s = p[0] * dx + p[2] * dz, far = (1 - cos(a)) / c + s * cos(a) - s, up = sin(a) / c - s * sin(a) + min(p[1], 0)
  out[0] = p[0] + dx * far; out[2] = p[2] + dz * far; out[1] = up; return out
}

/**
 * createPlay({ seed = 1, capacity = 256, cell = 4, day = 0, gravity = 6 }) -> play. seed: another garden's luck. capacity: room for plants, grows by itself.
 * cell: metres between the lines of the grid plants are looked up in. day: 0 night .. 1 day; change it in update().
 * gravity: how fast thrown spores fall, m/s2 (they are light: 6 on a world like Earth).
 */
export function createPlay({ seed = 1, capacity = 256, cell = 4, day = 0, gravity = 6 } = {}) {
  const plants = [], awake = [], heap = [], calls = new Map(), salt = seedOf(seed), BUCKETS = 4096, heads = new Int32Array(BUCKETS).fill(-1)
  let pose = new Float32Array(capacity * POSE), crops = new Float32Array(1024 * CROP), next = new Int32Array(capacity).fill(-1), cropCount = 0, time = 0, wide = 0, wave = 0, version = 0, dirty = 0, cropDirty = 0, box = [[], []], turn = 0, everSaved = 0
  // Spores in flight: x, y, z, speed x, y, z, seconds left, who threw it.
  const shots = new Float32Array(SHOTS * 8); let shotAt = 0, flying = 0
  const bucket = (cx, cz) => (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) & BUCKETS - 1

  /** Tell the game. Objects are only made when something happens. */
  function emit(type, plant, by, more) { const e = { type, t: time, plant, by: by ?? null, ...more }; box[turn].push(e); const a = calls.get(type), b = calls.get('*'); if (a) for (const f of a) f(e); if (b) for (const f of b) f(e); return e }
  // What is still to come (an alarm arriving, an organ ripening), the soonest first.
  function later(t, what, plant, a = 0, b = 0, by = null) { const e = { t, what, plant, a, b, by }; let i = heap.push(e) - 1; while (i > 0) { const u = i - 1 >> 1; if (heap[u].t <= t) break; heap[i] = heap[u]; i = u } heap[i] = e }
  function soonest() { const e = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].t < heap[c].t) c++; if (heap[c].t >= l.t) break; heap[i] = heap[c]; i = c } heap[i] = l } return e }
  const wake = p => { if (!p.up) { p.up = true; awake.push(p) } }
  const grown = (old, n) => { const a = new old.constructor(n); a.set(old); return a }

  /** What every copy of one species shares. source: mesh data from grow(), or { genome, height, radius, organs, traits } when there is no mesh. */
  function kind(source, { traits = {}, most = 32, organs } = {}) {
    if (source.species) return source
    const d = source, genome = d.genome, H = d.height ?? genome.height, list = organs ?? d.organs ?? (d.position ? harvestOf(d, { most }) : []), own = d.traits ?? traitsOf(genome, traits)
    let sense = 0; for (const k of ['light', 'follow', 'lure', 'snap', 'grab', 'spit', 'hide', 'alarm', 'heal', 'defend']) if (own[k]) sense = max(sense, own[k].reach); if (own.sleep) sense = max(sense, own.sleep.wake)
    const wide = d.max ? max(d.max[0] - d.min[0], d.max[2] - d.min[2]) / 2 : H * 0.4, top = list.reduce((b, o) => o.kind === 'head' && (!b || o.centre[1] * o.radius > b.centre[1] * b.radius) ? o : b, null)
    return { species: genome.name?.common ?? genome.family, genome, height: H, radius: d.radius ?? wide, organs: list, traits: own, sense: sense * 1.5, seed: seedOf(genome.family + ':' + genome.seed), mouth: top ? top.centre : [0, H * 0.85, 0] }
  }

  /** Stand a plant in the world. at: { x, y = 0, z, yaw = 0, scale = 1, data (yours to use) }. Returns the plant; plant.id counts up from 0. */
  function add(what, { x = 0, y = 0, z = 0, yaw = 0, scale = 1, data = null } = {}) {
    const k = kind(what), id = plants.length
    if (id >= capacity) { capacity *= 2; pose = grown(pose, capacity * POSE); next = grown(next, capacity); next.fill(-1, capacity / 2); version++ }
    while ((cropCount + k.organs.length) * CROP > crops.length) { crops = grown(crops, crops.length * 2); version++ }
    const p = {
      id, kind: k, x, y, z, yaw, scale, data, base: cropCount, mode: 'idle', by: null, hp: k.traits.health, felled: NEVER, store: k.traits.heal?.store ?? 0, storeAt: 0,
      up: false, seen: -1, near: null, d: 1e9, since: 0, until: 0, rest: 0, alert: NEVER, wave: 0, heard: NEVER, asleep: false, wakeUntil: NEVER, hidden: false, calm: 0, lit: false, noticed: false, stung: NEVER, called: NEVER, luredAt: NEVER, healAt: 0, shake: 0, rung: NEVER,
      /** Where it is going, eased into play.pose. */ to: new Float32Array(8), c: cos(yaw), s: sin(yaw), out: false,
    }
    for (let i = 0; i < k.organs.length; i++) { const j = (cropCount + i) * CROP; crops[j] = NEVER; crops[j + 1] = 1; crops[j + 2] = tierOf(p, i + 1, 0); crops[j + 3] = 0 }
    pose[id * POSE + 8] = cropCount; cropCount += k.organs.length; dirty++; cropDirty++
    const b = bucket(floor(x / cell), floor(z / cell)); next[id] = heads[b]; heads[b] = id; plants.push(p); wide = max(wide, k.sense * scale); wake(p); return p
  }
  /** Take a plant out of the game for good (it keeps its number). */
  function remove(p) { if (p.out) return; p.out = true; pose[p.id * POSE + 7] = 1; dirty++ }
  const tierOf = (p, organ, times) => rarityAt(chance(p.kind.seed, salt ^ p.id, organ, times), p.kind.organs[organ - 1].luck)

  /** From the world into the plant's own turned frame, as a direction. */
  const inX = (p, x, z) => p.c * x - p.s * z, inZ = (p, x, z) => p.s * x + p.c * z
  /** Where a point of the plant's own space is now, bent and turned, in the world. */
  function place(p, local, out = [0, 0, 0]) {
    const j = p.id * POSE, H = p.kind.height, h = pose[j + 2], g = 1 - pose[j + 7]; bend(local, pose[j], pose[j + 1], H, out)
    const x = out[0] * (1 - 0.6 * h) * g * p.scale, y = out[1] * (1 - 0.94 * h) * g * p.scale, z = out[2] * (1 - 0.6 * h) * g * p.scale; out[0] = p.x + p.c * x + p.s * z; out[1] = p.y + y; out[2] = p.z - p.s * x + p.c * z; return out
  }

  /** Every plant within r metres of a point; f(plant, distance). */
  function around(x, z, r, f) {
    const a = floor((x - r) / cell), b = floor((x + r) / cell), c = floor((z - r) / cell), d = floor((z + r) / cell)
    for (let i = a; i <= b; i++) for (let k = c; k <= d; k++) for (let id = heads[bucket(i, k)]; id >= 0; id = next[id]) { const p = plants[id]; if (p.out || floor(p.x / cell) !== i || floor(p.z / cell) !== k) continue; const q = hypot(p.x - x, p.z - z); if (q <= r) f(p, q) }
  }

  // ---- Alarm: a call that runs from plant to plant. Each one answers a call once, and then none for a while, so two calls that meet do not set each other off for ever.
  const deaf = (p, id) => p.wave === id || time - p.heard < DEAF || p.out || standing(p) < 0.5
  function ring(p, id, hops, by, cause) {
    if (hops ? deaf(p, id) : p.out || standing(p) < 0.5) return; p.wave = id; p.heard = time; p.alert = time + 6; p.rung = time; wake(p)
    const a = p.kind.traits.alarm; if (hops === 0 || a) emit('alarm', p, by, { hops, cause, at: [p.x, p.y, p.z] })
    if (p.kind.traits.hide && !p.hidden) { p.hidden = true; p.calm = time + p.kind.traits.hide.rest; emit('hide', p, by, { at: [p.x, p.y, p.z] }) }
    const s = a ?? { spread: 4, speed: 7, hops: 0 }; if (hops && !a || hops >= s.hops) return
    around(p.x, p.z, s.spread * max(1, p.scale), (q, d) => { if (!deaf(q, id)) later(time + d / s.speed, 'ring', q, id, hops + 1, by) })
  }
  /** Raise the alarm at a plant yourself: an explosion, a scream. Any plant can start one; those with the alarm trait pass it on. */
  const alarm = (p, by = null, cause = 'game') => ring(p, ++wave, 0, by, cause)

  // ---- Felling. A felled plant is a time: how far it has fallen, sunk and grown back follows from it, so it saves as one number.
  /** 1 standing, 0 gone, between: growing back. */
  function standing(p) { const u = time - p.felled; if (p.out) return 0; if (p.felled <= NEVER || u >= p.kind.traits.regrow) return 1; return u < FALL + 1.4 ? 1 - smooth(FALL + 0.5, FALL + 1.4, u) : smooth(p.kind.traits.regrow * 0.35, p.kind.traits.regrow, u) }
  /** One blow with an axe, a pick or a spade. power: how many blows it is worth. Returns the event, or null if there is nothing to hit. */
  function chop(p, by = null, power = 1) {
    if (standing(p) < 0.95 || p.felled > NEVER && time - p.felled < p.kind.traits.regrow) return null
    p.hp -= power; p.rung = time - 0.6; wake(p); const k = p.kind, how = k.traits.tool, who = near(by), to = who ? [p.x - who.x, p.z - who.z] : [cos(p.id), sin(p.id)], l = hypot(...to) || 1
    p.shake = 1; anger(p, by, how)
    if (p.hp > 0) return emit(how, p, by, { left: p.hp, share: p.hp / k.traits.health, at: [p.x, p.y + k.height * p.scale * 0.2, p.z] })
    const u = chance(k.seed, salt ^ p.id, 0, round3(time) | 0), tier = rarityAt(u), count = max(1, Math.round(k.height * p.scale * 1.2 + u)); p.felled = time; p.mode = 'idle'; p.hidden = false; p.hp = k.traits.health; p.to[0] = inX(p, to[0] / l, to[1] / l); p.to[1] = inZ(p, to[0] / l, to[1] / l)
    // What hung on it comes down with it, and is ripe again when it has grown back.
    const lost = []; for (let i = 0; i < k.organs.length; i++) if (ripeness(p, i + 1) >= 1) lost.push(i + 1)
    later(time + k.traits.regrow, 'stand', p)
    return emit('felled', p, by, { how, at: [p.x, p.y, p.z], toward: [to[0] / l, to[1] / l], organs: lost, name: `${k.species} ${how === 'mine' ? 'ore' : how === 'dig' ? 'root' : 'wood'}`, rarity: RARITY[tier], tier, count, pieces: count, regrow: k.traits.regrow })
  }

  // ---- Picking
  /** 0 just picked .. 1 ripe. */
  const ripeness = (p, organ) => { const j = (p.base + organ - 1) * CROP; return clamp((time - crops[j]) / crops[j + 1]) }
  /** Which plants a player could pick from, right now: the nearest ripe organ within reach of a point, as { plant, organ, d }, or null. */
  function pickable(x, y, z, reach = 1.6) {
    let best = null, least = reach; around(x, z, reach + 3 + wide * 0, p => { if (standing(p) < 0.95) return; for (const o of p.kind.organs) { if (ripeness(p, o.id) < 1) continue; const q = place(p, o.centre, spot), d = max(0, hypot(q[0] - x, max(0, abs(q[1] - y) - 1.2), q[2] - z) - o.radius * p.scale); if (d < least) { least = d; best = { plant: p, organ: o, d } } } }); return best
  }
  /**
   * Pick an organ (its number, or the entry of kind.organs). Returns the event { type: 'picked', plant, organ, by, at, name, kind, rarity,
   * tier, count, pieces, regrow }, or null when it is not ripe, or the plant hides or is down. What it gives is settled by species, plant,
   * organ and how often it was picked, so every machine agrees and nobody can try again for better luck.
   */
  function pick(p, organ, by = null) {
    const id = organ?.id ?? organ, o = p.kind.organs[id - 1]; if (!o || standing(p) < 0.95 || pose[p.id * POSE + 2] > 0.6 || ripeness(p, id) < 1) return null
    const j = (p.base + id - 1) * CROP, at = place(p, o.centre), times = crops[j + 3], tier = crops[j + 2], count = o.yield + (tier > 2 ? 1 : 0)
    crops[j] = time; crops[j + 1] = o.regrow; crops[j + 3] = times + 1; crops[j + 2] = tierOf(p, id, times + 1); cropDirty++; p.shake = 0.7; wake(p); later(time + o.regrow, 'ripe', p, id, times + 1)
    const e = emit('picked', p, by, { organ: o, at, name: o.name, kind: o.kind, rarity: RARITY[tier], tier, count, pieces: count, regrow: o.regrow }); anger(p, by, 'picked'); return e
  }
  /** Being hurt: thorns answer, and those who can, call out. */
  function anger(p, by, cause) {
    const t = p.kind.traits; if (t.defend) sting(p, by, cause); if (t.alarm && time - p.called > t.alarm.rest * 0.5) { p.called = time; ring(p, ++wave, 0, by, cause) } p.alert = max(p.alert, time + 4)
  }
  function sting(p, by, cause) { const t = p.kind.traits.defend; if (time - p.stung < t.rest) return; p.stung = time; p.shake = 1; wake(p); emit('sting', p, by, { damage: t.damage, cause, at: [p.x, p.y, p.z] }) }

  let crowd = [], spot = [0, 0, 0]; const near = id => { for (let i = 0; i < crowd.length; i++) if (crowd[i].id === id) return crowd[i]; return null }
  const go = (p, mode, seconds) => { p.mode = mode; p.since = time; p.until = time + seconds }

  function throwSpores(p, who) {
    const t = p.kind.traits.spit, m = place(p, p.kind.mouth), dx = who.x - m[0], dz = who.z - m[2], d = hypot(dx, dz) || 1, T = d / t.speed, up = ((who.y ?? 0) + 0.7 - m[1]) / T + gravity / 2 * T
    for (let i = 0; i < t.shots; i++) {
      const j = shotAt * 8, u = chance(p.id, i, round3(time) * 1000 | 0) - 0.5, v = chance(p.id, i + 50, round3(time) * 1000 | 0) - 0.5; shotAt = (shotAt + 1) % SHOTS
      shots[j] = m[0]; shots[j + 1] = m[1]; shots[j + 2] = m[2]; shots[j + 3] = dx / T + u * 1.6 * (i ? 1 : 0.2); shots[j + 4] = up + v * 1.4 * (i ? 1 : 0); shots[j + 5] = dz / T + v * 1.6 * (i ? 1 : 0.2); shots[j + 6] = min(4, T + 1.5); shots[j + 7] = p.id
    }
    flying = 1; emit('spit', p, who.id, { at: m, toward: [who.x, who.y ?? 0, who.z], shots: t.shots })
  }

  /** One plant, one step. Everything it wants goes into p.to; the pose follows. Returns true once nothing moves any more. */
  function act(p, dt) {
    const k = p.kind, t = k.traits, to = p.to, j = p.id * POSE, H = k.height, stand = standing(p), who = p.seen === tick ? p.near : null, d = who ? p.d : 1e9, S = p.scale, alert = p.alert > time, keen = alert ? 1.4 : 1
    // Down, or growing back: it only follows its clock.
    const u = time - p.felled; if (p.felled > NEVER && u < t.regrow) { pose[j] = to[0]; pose[j + 1] = to[1]; pose[j + 2] = pose[j + 3] = pose[j + 5] = pose[j + 9] = pose[j + 10] = 0; pose[j + 6] = u < FALL + 1.4 ? clamp(u / FALL) ** 2.2 : 0; pose[j + 7] = 1 - stand; if (u >= FALL + 1.4) pose[j] = pose[j + 1] = 0; pose[j + 4] *= exp(-dt * 3); dirty++; return false }
    let lx = 0, lz = 0, hide = 0, open = 0, glow = 0, shake = 0, look = 0, ease = 5
    const dx = who ? inX(p, who.x - p.x, who.z - p.z) : 0, dz = who ? inZ(p, who.x - p.x, who.z - p.z) : 0, l = hypot(dx, dz) || 1, ux = dx / l, uz = dz / l
    // Asleep: shut, dim and bowed. Someone close wakes it for a while.
    if (t.sleep) {
      const due = t.sleep.when === 'day' ? day > 0.5 : day < 0.5; if (due && d < t.sleep.wake * S && (who.noise ?? 1) > 0.3 || alert) p.wakeUntil = time + t.sleep.stay
      const now = due && p.wakeUntil < time; if (now !== p.asleep) { p.asleep = now; emit(now ? 'sleep' : 'wake', p, now ? null : who?.id, { at: [p.x, p.y, p.z] }) }
    }
    if (p.asleep) { open = -0.7; glow = -0.75; lx = 0.16; ease = 1.2 }
    else {
      if (t.light) { const g = who ? smooth(t.light.reach * S * keen, t.light.reach * S * 0.35, d) : 0; glow += g * t.light.glow; if (g > 0.25 !== p.lit) { p.lit = g > 0.25; if (p.lit) emit('light', p, who.id, { at: [p.x, p.y, p.z] }) } }
      if (t.lure && who && d < t.lure.reach * S) { const w = sin(time * 1.7 + p.id); open += 0.35; glow += 0.6 + 0.35 * w; lx += ux * 0.12 * w + ux * 0.1; lz += uz * 0.12 * w + uz * 0.1; if (time - p.luredAt > t.lure.every) { p.luredAt = time; emit('lure', p, who.id, { at: place(p, k.mouth) }) } }
      if (t.follow && who && d < t.follow.reach * S * keen) { const g = smooth(t.follow.reach * S * keen, t.follow.reach * S * 0.6, d); lx += ux * t.follow.lean * g; lz += uz * t.follow.lean * g; look = t.follow.turn * g; if (!p.noticed) { p.noticed = true; emit('notice', p, who.id, { at: [p.x, p.y, p.z] }) } } else if (!who) p.noticed = false
      if (t.heal) {
        p.store = min(t.heal.store, p.store + (time - p.storeAt) * t.heal.store / t.heal.refill); p.storeAt = time
        if (who && d < t.heal.reach * S) { glow += 0.5 + p.store / t.heal.store + 0.4 * sin(time * 3); open += 0.25; if (p.store >= 1 && time >= p.healAt) { p.store--; p.healAt = time + t.heal.every; emit('heal', p, who.id, { amount: t.heal.amount, left: floor(p.store), at: place(p, k.mouth) }) } }
      }
      if (t.alarm && who && d < t.alarm.reach * S && time - p.called > t.alarm.rest) { p.called = time; ring(p, ++wave, 0, who.id, 'seen') }
      if (t.defend && who && d < t.defend.reach * S && (who.noise ?? 1) > 0.3) sting(p, who.id, 'bump')
      if (t.hide) {
        if (who && d < t.hide.reach * S * keen) { if (!p.hidden) { p.hidden = true; emit('hide', p, who.id, { at: [p.x, p.y, p.z] }) } p.calm = time + t.hide.rest } else if (p.hidden && time > p.calm && !(who && d < t.hide.reach * S * 1.3)) { p.hidden = false; emit('show', p, null, { at: [p.x, p.y, p.z] }) }
        if (p.hidden) { hide = 1; glow -= 0.6; ease = 9 } else ease = 2.2
      }
      // The ones that act on you, one thing at a time.
      const target = p.by === null ? null : near(p.by), T = target ?? who
      if (p.mode === 'idle') {
        if (who && time > p.rest) {
          if (t.snap && d < t.snap.reach * S * keen) { p.by = who.id; go(p, 'snap-ready', t.snap.ready); emit('ready', p, who.id, { will: 'snap', seconds: t.snap.ready, at: place(p, k.mouth) }) }
          else if (t.grab && d < t.grab.reach * S * keen) { p.by = who.id; go(p, 'grab-ready', t.grab.ready); emit('ready', p, who.id, { will: 'grab', seconds: t.grab.ready, at: place(p, k.mouth) }) }
          else if (t.spit && d < t.spit.reach * S * keen && d > 0.8) { p.by = who.id; go(p, 'spit-ready', t.spit.ready); emit('ready', p, who.id, { will: 'spit', seconds: t.spit.ready, at: place(p, k.mouth) }) }
        }
      } else if (T) {
        const ax = inX(p, T.x - p.x, T.z - p.z), az = inZ(p, T.x - p.x, T.z - p.z), al = hypot(ax, az) || 1, ad = hypot(T.x - p.x, T.z - p.z), vx = ax / al, vz = az / al
        // How far it must bend for its head to come down on you: more for one that stands close.
        const far = clamp(ad / max(0.2, H * S) * 0.9 + 0.35, 0.5, 1.25)
        if (p.mode === 'snap-ready') { lx = -vx * 0.3; lz = -vz * 0.3; open = 0.7; glow = 1.6; shake = 0.35; look = 0.8; ease = 10; if (time >= p.until) go(p, 'snap', 0.13) }
        else if (p.mode === 'snap') { lx = vx * far; lz = vz * far; open = 0.9; glow = 2.5; look = 1; ease = 26; if (time >= p.until) { const hit = ad < t.snap.reach * S * 1.12 && abs((T.y ?? 0) - p.y) < H * S + 1; go(p, 'snap-hold', t.snap.hold); emit('snap', p, p.by, { hit, damage: hit ? t.snap.damage : 0, at: place(p, k.mouth) }) } }
        else if (p.mode === 'snap-hold') { lx = vx * far * 0.9; lz = vz * far * 0.9; open = -0.85; glow = 0.8; look = 0.6; ease = 22; if (time >= p.until) { go(p, 'idle', 0); p.rest = time + t.snap.rest; p.by = null } }
        else if (p.mode === 'grab-ready') { lx = -vx * 0.2; lz = -vz * 0.2; open = 0.5; glow = 1; ease = 9; if (time >= p.until) { if (ad < t.grab.reach * S * 1.2) { go(p, 'grab', t.grab.hold); emit('grab', p, p.by, { seconds: t.grab.hold, at: place(p, k.mouth) }) } else { go(p, 'idle', 0); p.rest = time + t.grab.rest * 0.4; p.by = null } } }
        else if (p.mode === 'grab') { const w = sin(time * 7); lx = vx * far * (1 + 0.06 * w); lz = vz * far * (1 + 0.06 * w); open = -0.7; glow = 1.2; look = 1; ease = 14; if (time >= p.until || ad > t.grab.reach * S * 1.6) { emit('letgo', p, p.by, { broke: time < p.until }); go(p, 'idle', 0); p.rest = time + t.grab.rest; p.by = null } }
        else if (p.mode === 'spit-ready') { const g = clamp((time - p.since) / t.spit.ready); lx = -vx * 0.12 * g; lz = -vz * 0.12 * g; open = -0.5 * g; glow = 2 * g; shake = 0.5 * g; look = 0.8; ease = 10; if (time >= p.until) { throwSpores(p, T); go(p, 'spit', 0.35) } }
        else if (p.mode === 'spit') { lx = vx * 0.25; lz = vz * 0.25; open = 0.9; glow = 1.5; look = 0.8; ease = 24; if (time >= p.until) { go(p, 'idle', 0); p.rest = time + t.spit.rest; p.by = null } }
      } else if (time > p.until + 0.5) { go(p, 'idle', 0); p.by = null }
    }
    if (p.shake > 0) { shake = max(shake, p.shake); p.shake = max(0, p.shake - dt * 1.8) } if (alert) shake = max(shake, 0.12)
    // The call itself: one bright beat when it arrives, two softer ones after.
    const beat = time - p.rung; if (beat >= 0 && beat < 2.6) glow = max(glow, 0) + 3 * smooth(0, 0.12, beat) * (0.5 + 0.5 * cos(beat * 5.4)) * exp(-beat * 1.1)
    const e = 1 - exp(-dt * ease), soft = 1 - exp(-dt * 4), hideE = 1 - exp(-dt * (hide ? 9 : 2)), fade = 1 - exp(-dt * (glow > pose[j + 4] ? 12 : t.light ? 3 / t.light.fade : 2.5))
    let rest = true; const set = (i, v, r) => { const o = pose[j + i], n = o + (v - o) * r; if (abs(n - v) > 0.002) rest = false; pose[j + i] = abs(n - v) < 1e-4 ? v : n }
    set(0, lx, e); set(1, lz, e); set(2, hide, hideE); set(3, open, e); set(4, glow, fade); set(5, shake, 1 - exp(-dt * 20)); set(9, ux * look, soft); set(10, uz * look, soft); pose[j + 6] = 0; pose[j + 7] = 0; dirty++
    return rest && !who && p.mode === 'idle' && !p.shake && beat > 2.6 && !p.hidden && time > p.alert && !(t.heal && p.store < t.heal.store && false)
  }

  let tick = 0
  /**
   * One step. dt: seconds (a fixed step, such as 1/30, gives the same result on every machine). players: [{ id, x, y, z, noise }], noise
   * 0 creeping .. 1 running (1 when left out): plants notice a quiet one from nearer. day: 0 night .. 1 day.
   * Returns what happened since the last step, in order; the list is used again two steps later.
   */
  function update(dt, players = crowd, options) {
    time += dt; tick++; crowd = players; if (options?.day !== undefined && options.day !== day) { const was = day > 0.5; day = options.day; if (was !== day > 0.5) for (const p of plants) if (p.kind.traits.sleep) wake(p) }
    for (let n = 0; n < players.length; n++) {
      const w = players[n], x = w.x, z = w.z, quiet = 0.5 + 0.5 * (w.noise ?? 1), a = floor((x - wide) / cell), b = floor((x + wide) / cell), c = floor((z - wide) / cell), d = floor((z + wide) / cell)
      for (let i = a; i <= b; i++) for (let k = c; k <= d; k++) for (let id = heads[bucket(i, k)]; id >= 0; id = next[id]) {
        const p = plants[id], ex = p.x - x, ez = p.z - z, r = p.kind.sense * p.scale, q = ex * ex + ez * ez; if (q > r * r || p.out) continue
        // Measured to a point above the ground, so one flying over is felt less.
        const high = max(0, (w.y ?? 0) - p.y - p.kind.height * p.scale), s = Math.sqrt(q + high * high) / quiet; if (s > r) continue
        if (p.seen !== tick) { p.seen = tick; p.near = w; p.d = s; if (!p.up) { p.up = true; awake.push(p) } } else if (s < p.d) { p.near = w; p.d = s }
      }
    }
    while (heap.length && heap[0].t <= time) {
      const e = soonest(), p = e.plant
      if (e.what === 'ring') ring(p, e.a, e.b, e.by, 'heard')
      else if (e.what === 'ripe') { if (!p.out && crops[(p.base + e.a - 1) * CROP + 3] === e.b && standing(p) >= 1) { const o = p.kind.organs[e.a - 1], tier = crops[(p.base + e.a - 1) * CROP + 2]; emit('regrown', p, null, { organ: o, name: o.name, rarity: RARITY[tier], tier, at: place(p, o.centre) }) } }
      else if (e.what === 'stand' && !p.out) { p.to[0] = p.to[1] = 0; p.felled = NEVER; const j = p.id * POSE; pose[j + 6] = pose[j + 7] = 0; dirty++; wake(p); emit('regrown', p, null, { organ: null, name: p.kind.species, at: [p.x, p.y, p.z] }) }
    }
    let kept = 0; for (let i = 0; i < awake.length; i++) { const p = awake[i]; if (p.out || act(p, dt)) p.up = false; else awake[kept++] = p } awake.length = kept
    if (flying) {
      flying = 0
      for (let i = 0; i < SHOTS; i++) {
        const j = i * 8; if (!(shots[j + 6] > 0)) continue; shots[j + 6] -= dt; shots[j + 4] -= gravity * dt; for (let c = 0; c < 3; c++) shots[j + c] += shots[j + 3 + c] * dt
        for (let n = 0; n < players.length; n++) { const w = players[n]; if (hypot(shots[j] - w.x, shots[j + 1] - (w.y ?? 0) - 0.7, shots[j + 2] - w.z) < 0.55) { shots[j + 6] = 0; const p = plants[shots[j + 7]]; emit('hit', p, w.id, { damage: p.kind.traits.spit?.damage ?? 1, at: [shots[j], shots[j + 1], shots[j + 2]] }); break } }
        if (shots[j + 1] < plants[shots[j + 7]].y + 0.03 || !(shots[j + 6] > 0)) shots[j + 6] = 0; else flying++
      }
    }
    const list = box[turn]; turn ^= 1; box[turn].length = 0; return list
  }

  const round3 = x => Math.round(x * 1000) / 1000
  /** The garden as small JSON: only what differs from an untouched one. Add the same plants in the same order before restore(). What a plant was in the middle of doing is not kept. */
  function save() {
    const list = []; for (const p of plants) {
      const picked = []; for (let i = 0; i < p.kind.organs.length; i++) { const j = (p.base + i) * CROP; if (crops[j + 3]) picked.push([i + 1, round3(crops[j]), crops[j + 3]]) }
      const down = p.felled > NEVER ? round3(p.felled) : null, dry = p.kind.traits.heal && p.store < p.kind.traits.heal.store ? [round3(p.store), round3(p.storeAt)] : null; if (picked.length || down !== null || dry || p.hp !== p.kind.traits.health || p.out) list.push({ id: p.id, ...(picked.length ? { picked } : {}), ...(down !== null ? { down, to: [round3(p.to[0]), round3(p.to[1])] } : {}), ...(dry ? { dry } : {}), ...(p.hp !== p.kind.traits.health ? { hp: p.hp } : {}), ...(p.out ? { out: 1 } : {}) })
    }
    return { v: 1, seed, time: round3(time), day, plants: list }
  }
  /** Put a saved garden back. away: seconds that passed meanwhile, so things grew while nobody played. */
  function restore(s, away = 0) {
    if (s?.v !== 1) throw new Error('play.restore: not a saved garden'); if (String(s.seed) !== String(seed)) throw new Error(`play.restore: saved with seed ${s.seed}, this garden has ${seed}`)
    time = s.time; day = s.day; heap.length = 0; for (const b of box) b.length = 0; shots.fill(0); flying = 0
    for (const p of plants) {
      Object.assign(p, { mode: 'idle', by: null, hp: p.kind.traits.health, felled: NEVER, rest: 0, alert: NEVER, rung: NEVER, called: NEVER, stung: NEVER, luredAt: NEVER, wakeUntil: NEVER, hidden: false, asleep: false, lit: false, noticed: false, wave: 0, heard: NEVER, shake: 0, healAt: 0, store: p.kind.traits.heal?.store ?? 0, storeAt: time, out: false })
      p.to.fill(0); const j = p.id * POSE; for (let i = 0; i < 8; i++) pose[j + i] = 0; pose[j + 9] = pose[j + 10] = 0; for (const o of p.kind.organs) { const c = (p.base + o.id - 1) * CROP; crops[c] = NEVER; crops[c + 1] = 1; crops[c + 3] = 0; crops[c + 2] = tierOf(p, o.id, 0) } wake(p)
    }
    for (const q of s.plants) {
      const p = plants[q.id]; if (!p) continue; if (q.hp !== undefined) p.hp = q.hp; if (q.dry) { p.store = q.dry[0]; p.storeAt = q.dry[1] } if (q.out) remove(p)
      if (q.down !== undefined) { p.felled = q.down; p.to[0] = q.to[0]; p.to[1] = q.to[1]; later(q.down + p.kind.traits.regrow, 'stand', p) }
      for (const [id, at, times] of q.picked ?? []) { const o = p.kind.organs[id - 1]; if (!o) continue; const c = (p.base + id - 1) * CROP; crops[c] = at; crops[c + 1] = o.regrow; crops[c + 3] = times; crops[c + 2] = tierOf(p, id, times); if (at + o.regrow > time) later(at + o.regrow, 'ripe', p, id, times) }
    }
    time += max(0, away); dirty++; cropDirty++; return play
  }

  const play = {
    plants, kind, add, remove, update, pick, pickable, chop, alarm, place, around, ripeness, standing, save, restore, shots,
    /** Listen: on('picked', e => ...), or on('*', ...) for everything. Returns a function that stops listening. */
    on(type, f) { if (!calls.has(type)) calls.set(type, new Set()); calls.get(type).add(f); return () => calls.get(type).delete(f) },
    /** Which copy of the arrays this is (they are made again when they grow), and how often each has changed: for whoever draws them. */
    get version() { return version }, get dirty() { return dirty }, get cropDirty() { return cropDirty }, get pose() { return pose }, get crops() { return crops },
    get time() { return time }, get day() { return day }, get awake() { return awake.length }, get flying() { return flying }, seed,
  }
  return play
}
