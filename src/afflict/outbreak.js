// From plant to plant. A fire jumps to what its flames can reach, further downwind; ice only creeps between plants that touch; sickness sends
// spores. No three.js: a game server runs this, and src/three/afflict.js draws the same thing.
//
//   const outbreak = createOutbreak({ seed: 1 })
//   const a = outbreak.add(meshData, { x: 0, z: 0 }), b = outbreak.add(meshData, { x: 2, z: 1 })
//   outbreak.start(a, [0, 0.4, 0], { kind: 'burn' }); outbreak.on('jump', e => ...); outbreak.step(1 / 60, { wind: 1 })
import { resolveKind } from './kinds.js'
import { createAffliction, FIRE, GONE, ICE, SICK, STATE } from './sim.js'

const { cos, hypot, imul, max, min, sin } = Math
/** A steady 0..1 number for four whole ones. */
const dice = (a, b, c, d) => { let h = imul(a + 1, 0x9E3779B1) ^ imul(b + 1, 0x85EBCA6B) ^ imul(c + 1, 0xC2B2AE35) ^ imul(d + 1, 0x27D4EB2F); h ^= h >>> 15; h = imul(h, 0x2C1B3C6D); h ^= h >>> 12; return ((h ^ h >>> 16) >>> 0) / 4294967296 }
/** What an event from somebody else (a liquid, a spell, a spore cloud) does to plants near it. */
const MEANS = { burn: 'burn', ignite: 'burn', chill: 'freeze', freeze: 'freeze', poison: 'infect', infect: 'infect' }
/** The affliction an event of effects, fluids or magic would start, or null: { type, does, at, r }. */
export const touchedBy = e => { for (const w of [].concat(e?.does ?? [], e?.type ?? [])) if (MEANS[w]) return MEANS[w]; return null }

/**
 * createOutbreak({ seed = 1, jumps = 1, play }) -> outbreak. jumps: how readily it goes from plant to plant, 0 never. play: a createPlay() whose garden this is:
 * its plants join when they are added here with add(data, plant), its on() hears our events, and fire makes the plants that can, raise the alarm.
 * .add(meshData, { x, y, z, yaw, scale } | { matrix } ) -> host { id, sim (null until something happens), ... }. .start(host, point in the world | 'ground', { kind, strain, r })
 * .step(dt, env) -> events, all { type, plant (the host), at: [x, y, z] in the world, kind, ... }; jump also has from. .cure(point, r) or .cure(host).
 * .hear(event) takes { does: 'burn' | 'chill' | 'poison', at, r } from other parts of a game and starts what fits. .shatter(host, point, r).
 */
export function createOutbreak({ seed = 1, jumps = 1, play = null } = {}) {
  const hosts = [], calls = new Map(); let t = 0, beat = 0, wait = 0, out = []
  const emit = (e, h) => { const o = { ...e, plant: h, at: e.patch >= 0 || e.world ? e.world ?? world(h, e.at) : world(h, [0, h.H * 0.5, 0]) }; delete o.world; out.push(o); for (const f of calls.get(o.type) ?? []) f(o); for (const f of calls.get('*') ?? []) f(o); if (play && (o.type === 'ignite' || o.type === 'jump') && h.inPlay) play.alarm(h.inPlay, null, 'fire') }
  function world(h, p) { const m = h.m; return [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]) }
  function local(h, p) { const m = h.m, q = [p[0] - m[12], p[1] - m[13], p[2] - m[14]], s = h.scale * h.scale || 1; return [0, 1, 2].map(i => (m[i * 4] * q[0] + m[i * 4 + 1] * q[1] + m[i * 4 + 2] * q[2]) / s) }
  function add(data, at = {}) {
    const s = at.scale ?? 1, y = at.yaw ?? 0, m = at.matrix ? Array.from(at.matrix) : [cos(y) * s, 0, -sin(y) * s, 0, 0, s, 0, 0, sin(y) * s, 0, cos(y) * s, 0, at.x ?? 0, at.y ?? 0, at.z ?? 0, 1], scale = hypot(m[0], m[1], m[2])
    const h = { id: hosts.length, data, m, scale, H: data.height, x: m[12], y: m[13], z: m[14], wide: max(data.max[0] - data.min[0], data.max[2] - data.min[2]) / 2 * scale, tall: data.height * scale, sim: null, till: { burn: 0, freeze: 0, infect: 0 }, inPlay: play && at.kind ? at : null, out: false }; hosts.push(h); return h
  }
  function simOf(h, o) { if (!h.sim) { h.sim = createAffliction(h.data, { ...o, seed: seed * 1009 + h.id }); h.sim.on('*', e => emit(e, h)) } return h.sim }
  function start(h, at = 'ground', o = {}) { const { kind, strain } = resolveKind(o), sim = simOf(h, { kind, strain }); return sim.start(Array.isArray(at) ? local(h, at) : at, { ...(o.r ? { r: o.r / h.scale } : {}), ...(o.strength ? { strength: o.strength } : {}), kind, strain: strain ?? undefined }) }

  /** The part of a host that would pass it on: the hottest, coldest or ripest patch nearest the other plant. */
  function source(h, x, z, channel) { const s = h.sim, n = s.network; let best = -1, score = 0; for (let k = 0; k < n.count; k++) { const v = s.state[k * STATE + channel]; if (v < 0.35 || s.state[k * STATE + GONE] > 0.9) continue; const p = world(h, [n.at[k * 3], n.at[k * 3 + 1], n.at[k * 3 + 2]]), q = v / (0.3 + hypot(p[0] - x, p[2] - z)); if (q > score) { score = q; best = k; h.spot = p } } return best }
  function spread(env) {
    beat++; const wx = cos(env.direction ?? 0.4) * (env.wind ?? 0.3), wz = sin(env.direction ?? 0.4) * (env.wind ?? 0.3), wet = env.wet ?? 0
    for (const h of hosts) {
      if (!h.sim || h.out) continue; const s = h.sim.share; for (const [kind, channel, much] of [['burn', FIRE, s.burning * (1 - wet * 0.8)], ['freeze', ICE, max(0, s.frozen - 0.4)], ['infect', SICK, max(0, s.sick - 0.35)]]) {
        if (much < 0.03) continue
        for (const o of hosts) {
          if (o === h || o.out) continue; const dx = o.x - h.x, dz = o.z - h.z, d = hypot(dx, dz) || 1e-6, gap = d - h.wide - o.wide, down = (dx * wx + dz * wz) / d, reach = kind === 'burn' ? h.tall * (0.3 + max(0, down) * 0.35) : kind === 'infect' ? h.tall * (0.55 + max(0, down) * 0.6) : h.tall * 0.06; if (gap > reach) continue
          const have = o.sim ? o.sim.share : null; if (have && (kind === 'burn' ? have.burning + have.burnt : kind === 'freeze' ? have.frozen : have.sick) > 0.004 || t < o.till[kind]) continue // it has it, or it has just caught it
          const chance = jumps * (kind === 'burn' ? 0.16 * min(1, much * 4) * (1 + max(-0.7, down)) : kind === 'infect' ? 0.07 * min(1, much * 2) * (1 + max(-0.5, down)) : 0.12 * min(1, much * 2)) * (1 - 0.6 * max(0, gap) / reach); if (dice(h.id, o.id, beat, seed) > chance) continue
          if (source(h, o.x, o.z, channel) < 0) continue; const from = h.spot, k = max(0, 1 - (o.wide * 0.8) / d), to = [o.x + (from[0] - o.x) * min(1, o.wide / d) * 0.8, max(o.y + o.tall * 0.05, min(o.y + o.tall * 0.8, from[1] + (kind === 'burn' ? o.tall * 0.1 : 0))), o.z + (from[2] - o.z) * min(1, o.wide / d) * 0.8], [patch] = start(o, to, { kind, strain: kind === 'infect' ? h.sim.strain ?? 'bloom' : undefined }); if (patch === undefined) continue; o.till[kind] = t + 8
          emit({ type: 'jump', t, kind, ...(kind === 'infect' ? { strain: h.sim.strain } : {}), from: h, start: from, world: to, k }, o)
        }
      }
    }
  }
  const me = {
    hosts, add, start, world, local,
    remove(h) { h.out = true; h.sim = null }, /** Where it stands now, if it moved. */ place(h, matrix) { h.m = Array.from(matrix); h.scale = hypot(h.m[0], h.m[1], h.m[2]); h.x = h.m[12]; h.y = h.m[13]; h.z = h.m[14] },
    step(dt, env = {}) { out = []; t += dt; for (const h of hosts) if (h.sim && !h.out) h.sim.step(dt, env); wait += dt; if (jumps > 0) while (wait >= 0.5) { wait -= 0.5; spread(env) } else wait = 0; return out },
    cure(p = null, r = Infinity) { let n = 0; for (const h of hosts) { if (!h.sim || p && p.m && p !== h) continue; n += Array.isArray(p) ? h.sim.cure(local(h, p), r / h.scale) : h.sim.cure() } return n },
    shatter: (h, p, r) => h.sim ? h.sim.shatter(local(h, p), r && r / h.scale) : [],
    hear(e, { reach = 0.4 } = {}) { const kind = touchedBy(e); if (!kind || !e.at || e.plant && hosts.includes(e.plant)) return 0; let n = 0; const r = max(e.r ?? 0, reach); for (const h of hosts) { if (h.out || hypot(h.x - e.at[0], h.z - e.at[2]) > h.wide + r) continue; const p = local(h, e.at), D = h.data; if (p[0] < D.min[0] - r || p[0] > D.max[0] + r || p[2] < D.min[2] - r || p[2] > D.max[2] + r || p[1] > D.max[1] + r) continue; if (start(h, e.at, { kind, strain: e.strain, r: r * 0.6 }).length) n++ } return n },
    on(type, f) { if (!calls.has(type)) calls.set(type, new Set()); calls.get(type).add(f); return () => calls.get(type).delete(f) },
    toJSON: () => ({ v: 1, seed, t, beat, wait, hosts: hosts.flatMap(h => h.sim ? [{ id: h.id, till: { ...h.till }, sim: h.sim.toJSON() }] : []) }),
    /** Goes on from a saved outbreak: add the same plants in the same order first. */
    restore(s) { t = s.t; beat = s.beat; wait = s.wait; for (const q of s.hosts) { const h = hosts[q.id]; h.till = { ...q.till }; h.sim = createAffliction(h.data, { from: q.sim }); h.sim.on('*', e => emit(e, h)) } return me },
  }
  return me
}
