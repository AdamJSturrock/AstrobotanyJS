// Who lives where, and why. A world has a cast: a few kinds for each way of making a living (tall trees, understorey, herbs, shore,
// pioneers of bare ground, stones). Every kind has a niche: how much light, wet, slope and height it bears. Every place is looked at in layers, tallest first,
// so what grows under a tree knows it stands in shade.
//   succession   a slow noise says how long ago a place was last cleared. Old stands are closed and shaded, young ones are thickets of
//                pioneers and saplings, and clearings are left to herbs and grass.
//   neighbours   each layer is a jittered grid. A place's plant gives way to a stronger one whose crown it would stand in. Strength is a
//                hash of the place, so the answer never depends on what was asked for first.
import { Rng } from '../core/rng.js'
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { FAMILIES } from '../families/registry.js'
import { speciesOf } from '../planet.js'
import { noise2, rand2 } from './noise2.js'

// Families that carry a landscape, by role and climate: read from far away, and different from each other. A world draws a few.
const words = s => s.split(' ')
const CAST = {
  canopy: {
    lush: words('parasol lungtree weeper cherry clubtower inkpalm paddlefire plumepalm combtree kauri hosttower wingseed fruitpapaya stiltcrown bottlewood kinitalianstonepine kinbismarckpalm kintasmaniantreefern sfsporetower sftelvanni sfspiritwillow spawnwillow resonancetree fanwood trunkfruit banyan bamboogrove silktree kintravellerstree kindoumpalm veinumbrella nutcashew'),
    dry: words('dragonblood quiver joshua kinafricanbaobab kingrandidiersbaobab bottlewood kinflattopacacia combtree marrowtree kinquivertree caudextree parasol fruitdragonfruit kinxcathedral surpipeorgan'),
    cold: words('spruce norfolk rimewood cypress cordwood catkinwood lungtree cherry kinbluespruce bristlecone surpagoda cosfrostplume sfsporetower coscryogeyser'),
    fire: words('wyrmroot kinxgothic kinxcathedral razorpalm lavaspine basaltpipe geyserhorn ironbark dragonblood cosmagmavent kinxbuttress spirewood'),
    sky: words('lungtree coilspire weeper parasol sfspiritwillow cherry combtree resonancetree helixwood inkpalm spanbridge octaveharp banyan hosttower'),
  },
  shrub: {
    lush: words('cloudhead starpod lanternreed fountainbush gourdling petalfungus leafhand callalily lilytower fanleaf furwoollycloud cycadcrown bronchifern gillfan sporecannon witchegg tussockcrown jellybell birdofparadise puffbush bladefan foldfern veilfern umbelcage sfwallung pitcher maskflower opalfern'),
    dry: words('padcactus stellacactus fingerdark spongecactus geodeegg rosette agaveheart orbfield caudextree bladefan furvelvetcactus sporegem crystalegg beadweed bmpearlvine shardplant antlerbush furfoxbrush'),
    cold: words('furfrostpelt furpompom crystalturf flamecoral coilfern starburst furlionmane quillbush glassgrass umbelcage ghostpipe orbcluster prismreed bubblegrass furwoollycloud'),
    fire: words('magmalily shardplant fingerdark prismreed foambush pumiceball emberpod knuckleflame meteorbloom antlerbush sfwhipspiral porecap ironfern pockback'),
    sky: words('jellybell cloudhead bellvine lanternreed starburst spirograph soapbloom glasscup sfsporeglo fountainbush umbelcage dandelionclock gillcap furwoollycloud'),
  },
  herb: {
    lush: words('flfreesia flbluebell flanemone flcosmos silkpoppy cranebill sporeplume glimmercane fenplume whiskergrass ringwalk velvetsward trumpetcrown veilpoppy bmsporemint coilfern flhyacinth glowcarpet flviolet bmchamomile umbrellawort spearplume starbloom teadaisy'),
    dry: words('livingstone rosette ribbonsteppe herblavender crystalturf flprotea springblade edelweissstar caltrop whiskergrass herbrosemary carrionstar bmlivingstone cropwheat'),
    cold: words('crystalturf flsnowdrop whiskergrass wooltuft edelweissstar ghostpipe starpeat bladefan pelt bubblegrass sporespike furangora'),
    fire: words('netcarpet springblade velvetsward sporespike swarmmouth furcaterpillar shardplant herbrosemary emberbush fluorite ironfern'),
    sky: words('dandelionclock flbluebell bubblegrass sporeplume glassgrass whiskergrass flmoonflower umbrellawort fldelphinium starbloom'),
  },
  shore: {
    lush: words('mirelotus crownlotus pipereed greaseleaf callalily lanternreed chimegrass featherreed croprice bmsamphire snapjaw hoodlamp vegtaro'), dry: words('pipereed chimegrass featherreed bladefan'), cold: words('chimegrass wooltuft starpeat bubblegrass prismreed'),
    fire: words('lavaspine magmalily sporespike basaltpipe'), sky: words('featherreed bellvine glassgrass jellybell'),
  },
  stone: {
    lush: words('hoodoo stormstone fossilslab geodeheart basaltfan rootstone stonerose'), dry: words('hoodoo canyonspire yardang stonerose agateslice fossilslab swordspar'), cold: words('phantomquartz needleburst twinspar swordspar scepterstone cathedralgeode'),
    fire: words('basaltfan pillowlava coreburst ferrospike stormstone dragonegg pyritestack'), sky: words('singcrystal gyroidrock phantomquartz scepterstone cathedralgeode lodestone'),
  },
}
/** What a role asks of its place: [least, best from, best to, most] for light (0..1), wet (0..1), slope (rise over run), metres to water. */
const NICHES = {
  canopy: { light: [0, 0, 1, 1.1], wet: [0.12, 0.35, 0.85, 1.05], slope: [-1, 0, 0.42, 0.75], shore: [3, 8, 1e9, 1e9], stand: 'old', apart: 0.82, why: 'closes the roof where the ground is deep and has been left alone longest' },
  ridgetree: { light: [0, 0, 1, 1.1], wet: [-0.1, 0, 0.4, 0.62], slope: [-1, 0.05, 0.7, 1.1], shore: [8, 20, 1e9, 1e9], stand: 'any', apart: 0.95, why: 'takes the dry slopes the tall trees cannot root in' },
  shade: { light: [0, 0.05, 0.5, 0.72], wet: [0.25, 0.4, 1, 1.2], slope: [-1, 0, 0.6, 0.95], shore: [1.5, 4, 1e9, 1e9], stand: 'any', apart: 0.62, why: 'lives on what light the trees let through' },
  edge: { light: [0.35, 0.55, 0.95, 1.1], wet: [0.1, 0.25, 0.8, 1.1], slope: [-1, 0, 0.6, 0.95], shore: [2, 6, 1e9, 1e9], stand: 'edge', apart: 0.7, why: 'crowds the edge of clearings, where there is light and still shelter' },
  pioneer: { light: [0.55, 0.8, 1, 1.1], wet: [-0.2, 0, 0.7, 1], slope: [-1, 0, 0.75, 1.2], shore: [3, 9, 1e9, 1e9], stand: 'young', apart: 0.9, why: 'comes first to bare ground and is gone when shade returns' },
  meadow: { light: [0.45, 0.7, 1, 1.1], wet: [0.05, 0.25, 0.75, 1], slope: [-1, 0, 0.45, 0.8], shore: [1.5, 5, 1e9, 1e9], stand: 'open', apart: 0.5, why: 'needs full light, so it flowers in clearings' },
  floor: { light: [0, 0, 0.55, 0.8], wet: [0.3, 0.45, 1, 1.2], slope: [-1, 0, 0.6, 0.9], shore: [1, 3, 1e9, 1e9], stand: 'any', apart: 0.5, why: 'carpets damp shade' },
  shore: { light: [0, 0.2, 1, 1.1], wet: [0.3, 0.6, 1.3, 1.5], slope: [-1, 0, 0.4, 0.7], shore: [-6, -2.5, 3.5, 8], stand: 'any', apart: 0.55, why: 'stands with its feet in the shallows' },
  stone: { light: [0, 0, 1, 1.1], wet: [-1, -1, 2, 2], slope: [-1, 0, 1.2, 1.8], shore: [-3, 0, 1e9, 1e9], stand: 'any', apart: 0.8, why: 'fell from the slopes above or was left when softer ground washed away' },
}
const fit = ([a, b, c, d], x) => x <= a || x >= d ? 0 : x < b ? smooth(a, b, x) : x > c ? 1 - smooth(c, d, x) : 1

/** The climate a world casts by. */
export const castOf = (surface, T) => surface === 'gas' || surface === 'neptune' || surface === 'cloud' ? 'sky' : surface === 'lava' || T > 420 ? 'fire' : surface === 'ice' || T < 258 ? 'cold' : surface === 'desert' || surface === 'rock' ? 'dry' : 'lush'

/** The species of a world: [{ id, role, layer, genome, height, radius, foot, share, niche, why }]. layer 0 trees, 1 understorey, 2 herbs, 3 stones. */
export function castSpecies(w, climate, seed, { variety = 1, places = null } = {}) {
  const r = new Rng('cast:' + w.planet.seed + ':' + seed), tag = castOf(w.surface, w.planet.temperature), used = new Set(), out = []
  const pool = role => { const near = CAST[role][tag].filter(id => FAMILIES.has(id) && !used.has(id)); return near.length ? near : CAST[role].lush.filter(id => FAMILIES.has(id) && !used.has(id)) }
  // A planet with written places (src/planets) sends its own: each role is filled from the place and the layer that suits it, commonest first.
  const own = places && (() => {
    const wood = [...places].sort((a, b) => b.density - a.density), shore = places.find(b => b.where.shore?.[0] < 3 || b.where.height?.[0] < 0) ?? wood[0], layer = (list, ...names) => { const all = {}; list.forEach((b, i) => { for (const l of b.layers) if (names.includes(l.name)) for (const [id, s] of Object.entries(l.families)) all[id] = (all[id] ?? 0) + s / (i + 1) }); return all }
    const land = wood.filter(b => b !== shore), dry = land.length ? land : wood, stones = {}; for (const b of places) for (const [id, s] of Object.entries(b.stones)) stones[id] = (stones[id] ?? 0) + s
    return { canopy: layer(dry, 'tall'), ridgetree: layer([...dry].reverse(), 'tall'), shade: layer(dry, 'middle'), edge: layer([...dry].reverse(), 'middle'), pioneer: layer([...dry].reverse(), 'middle', 'low'), meadow: layer(dry, 'low'), floor: layer(dry, 'ground', 'low'), shore: layer([shore], 'middle', 'low'), stone: stones }
  })()
  const choose = (role, from) => { const t = own && Object.fromEntries(Object.entries(own[role]).filter(([id]) => FAMILIES.has(id) && !used.has(id))); return t && Object.keys(t).length ? r.weighted(t) : r.pick(pool(from)) }
  const add = (role, from, layer, [lo, hi], share, wide) => {
    // Mostly the kinds that make a landscape; now and then one the planet itself would draw.
    const id = choose(role, from); if (!id) return; used.add(id); const f = FAMILIES.get(id), tall = layer === 3 ? r.range(lo, hi) : r.range(lo, hi) * mix(1, w.height, layer ? 0.4 : 0.6), n = NICHES[role]
    const own = f.height[1], h = clamp(tall, f.height[0], own * 1.35), genome = speciesOf(w, `${seed}:${out.length}`, { family: id, height: +h.toFixed(2) })
    out.push({ id: out.length, family: id, role, layer, genome, scale: +(tall / h).toFixed(3), height: +tall.toFixed(2), radius: +(tall * wide).toFixed(2), foot: +(tall * (layer === 3 ? 0.3 : layer ? 0.1 : 0.05)).toFixed(3), share, niche: n, why: n.why })
  }
  const lush = climate.lush, dry = tag === 'dry' || tag === 'fire'
  add('canopy', 'canopy', 0, dry ? [6, 11] : [12, 19], 1, 0.34); add('canopy', 'canopy', 0, dry ? [5, 9] : [8, 13], 0.45, 0.36); add('ridgetree', 'canopy', 0, [6, 10], 0.5, 0.36)
  add('shade', 'shrub', 1, [1.6, 3], 1, 0.42); add('edge', 'shrub', 1, [1.8, 3.4], 0.9, 0.45); add('pioneer', 'shrub', 1, [0.9, 2.2], 0.7, 0.45); add('shore', 'shore', 1, [1, 2.2], 1.4, 0.4)
  add('meadow', 'herb', 2, [0.55, 0.95], 1, 0.45); add('meadow', 'herb', 2, [0.45, 0.8], 0.7, 0.45); add('floor', 'herb', 2, [0.35, 0.7], 1, 0.5); if (variety > 0.6) add('shore', 'shore', 2, [0.5, 1], 1.4, 0.45)
  add('stone', 'stone', 3, [1.6, 3.4], 1, 0.5); add('stone', 'stone', 3, [0.8, 2.2], 0.8, 0.55)
  return { tag, lush, list: out }
}

// Metres between places, how thickly each layer stands at best, and how far off it still matters.
export const LAYERS = [{ name: 'trees', cell: 10.5, dense: 0.9 }, { name: 'understorey', cell: 4.6, dense: 0.8 }, { name: 'herbs', cell: 1.9, dense: 0.85 }, { name: 'stones', cell: 9.5, dense: 0.5 }]

/**
 * createLife({ land, species, ... }) -> { place(layer, i, j), within(layer, x0, z0, x1, z1), light(x, z), stand(x, z) }.
 * A place is { x, y, z, yaw, scale, tilt: [x, z], species, age, vary } or null. Asking twice gives the same object back while it is remembered.
 */
export function createLife({ land, height, slope, moisture, shoreAt, species, lush, seed, clearings = [], islands = [] }) {
  const S = new Rng('life:' + seed).int(1, 1e6), first = LAYERS.map(() => new Map()), last = LAYERS.map(() => new Map()), kinds = LAYERS.map((_, L) => species.filter(s => s.layer === L)), key = (i, j) => (i + 32768) * 65536 + j + 32768
  const bound = m => { if (m.size > 60000) m.clear() }
  /** Years since the place was cleared, as 0 bare .. 1 old. */
  const stand = (x, z) => {
    let a = smooth(-0.22, 0.3, noise2(x / 105, z / 105, S + 1) + 0.32 * noise2(x / 38, z / 38, S + 2) + (lush - 0.62) * 0.75)
    a *= 1 - (land.inside(x, z) ? smooth(0.05, 0.55, land.grid(land.trail, x, z)) : 0); for (const c of clearings) a *= smooth(c.r * 0.55, c.r, Math.hypot(x - c.x, z - c.z) + 3 * noise2(x / 9, z / 9, S + 3)); return a
  }
  const stage = (k, a) => k === 'old' ? smooth(0.32, 0.62, a) : k === 'edge' ? smooth(0.1, 0.35, a) * (1 - 0.75 * smooth(0.6, 0.9, a)) : k === 'young' ? smooth(0.03, 0.2, a) * (1 - smooth(0.38, 0.66, a)) + 0.12 : k === 'open' ? 1 - 0.8 * smooth(0.45, 0.75, a) : 0.75
  const top = (x, z) => { for (const q of islands) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r * 0.8) return q } return null }

  /** What would stand at a place if it had no neighbours. */
  function draw(L, i, j) {
    const m = first[L], k = key(i, j); let p = m.get(k); if (p !== undefined) return p; bound(m)
    const C = LAYERS[L].cell, s = S + 100 * (L + 1), x = (i + 0.5 + (rand2(i, j, s) - 0.5) * 0.92) * C, z = (j + 0.5 + (rand2(i, j, s + 1) - 0.5) * 0.92) * C; p = null
    const isle = null, a = stand(x, z), sh = shoreAt(x, z), sl = slope(x, z), wet = moisture(x, z), path = land.inside(x, z) ? land.grid(land.trail, x, z) : 0, sunk = land.water(x, z), deep = sunk === null ? -9 : sunk - height(x, z)
    if (path < (L === 2 ? 0.55 : 0.2) || (L === 3 && path < 0.35)) {
      const light = L === 0 || L === 3 ? 1 : lightAt(x, z); let best = 0, who = null, all = 0
      for (const q of kinds[L]) {
        const n = q.niche; if (q.role !== 'shore' && deep > 0.05) continue; if (deep > 0.7 || (land.sky && deep > -4)) continue
        let f = fit(n.light, light) * fit(n.wet, wet) * fit(n.slope, sl) * fit(n.shore, deep > 0 ? -deep * 6 : sh) * stage(n.stand, a); if (f < 0.02) continue
        // Each kind has its own patches, so a kind forms drifts instead of being sprinkled.
        f *= q.share * smooth(-0.35, 0.3, noise2(x / (C * 5.5) + q.id * 7.7, z / (C * 5.5), S + 50 + q.id)); all = Math.max(all, f); const g = f * mix(0.55, 1, rand2(i, j, s + 10 + q.id)); if (g > best) { best = g; who = q }
      }
      // Stones gather under steep ground and along water, and are rare in the open.
      const thick = L === 3 ? clamp(0.12 + 0.75 * smooth(0.25, 0.8, sl) + 0.25 * smooth(12, 2, Math.abs(sh))) * 0.7 : LAYERS[L].dense * mix(0.4, 1, lush) * clamp(all * 1.35)
      if (who && rand2(i, j, s + 2) < thick) {
        const u = rand2(i, j, s + 3), size = L === 3 ? 0.35 + 1.5 * u ** 4 : L === 0 ? mix(0.62, 1.18, u) * mix(0.7, 1, smooth(0.3, 0.8, a)) : mix(0.7, 1.25, u)
        p = { x, z, y: 0, i, j, species: who.id, scale: who.scale * size, r: who.radius * size, foot: who.foot * size, yaw: rand2(i, j, s + 4) * TAU, vary: rand2(i, j, s + 5), rank: rand2(i, j, s + 6) + (L === 0 ? size * 0.3 : 0), age: a, isle }
      }
    }
    m.set(k, p); return p
  }
  /** The plant at a place after its neighbours have had their say, set on the ground. */
  function place(L, i, j) {
    const m = last[L], k = key(i, j); let p = m.get(k); if (p !== undefined) return p; bound(m); p = draw(L, i, j)
    if (p) {
      const C = LAYERS[L].cell, apart = species[p.species].niche.apart, n = L === 0 ? 1 : L === 3 ? 1 : 1
      for (let b = -n; b <= n && p; b++) for (let a = -n; a <= n; a++) { if (!a && !b) continue; const q = draw(L, i + a, j + b); if (q && q.rank > p.rank && Math.hypot(q.x - p.x, q.z - p.z) < (q.r + p.r) * apart * (L === 0 ? 1 : 0.75) && Math.hypot(a, b) * C < 99) { p = null; break } }
      // Nothing low grows out of a trunk or a boulder.
      if (p && L > 0) for (const T of L === 3 ? [0] : [0, 3]) { if (!p) break; const c = LAYERS[T].cell, I = Math.floor(p.x / c), J = Math.floor(p.z / c); for (let b = -1; b < 2 && p; b++) for (let a = -1; a < 2; a++) { const q = place(T, I + a, J + b); if (q && Math.hypot(q.x - p.x, q.z - p.z) < q.foot * (T === 3 ? 1.6 : 2.2) + p.foot + 0.2) { p = null; break } } }
    }
    if (p) {
      // The foot goes down to the lowest ground under it, so no side of it hangs in the air; stones lie with the slope and are sunk in.
      const f = Math.max(0.12, p.foot), h = height(p.x, p.z), a = height(p.x + f, p.z), b = height(p.x - f, p.z), c = height(p.x, p.z + f), d = height(p.x, p.z - f), lie = L === 3 ? 0.75 : L === 2 ? 0.55 : 0.08
      const gx = clamp((a - b) / (2 * f), -1, 1), gz = clamp((c - d) / (2 * f), -1, 1); p = { ...p, y: Math.max(h - f * 1.3, Math.min(h, L === 3 || L === 2 ? h - f * 0.12 : Math.min(a, b, c, d))) - (L === 3 ? p.foot * 0.35 : 0.02), tilt: [gx * lie, gz * lie] }
    }
    m.set(k, p); return p
  }
  /** Light on the ground 0..1 under the trees' crowns. */
  function lightAt(x, z) { const c = LAYERS[0].cell, I = Math.floor(x / c), J = Math.floor(z / c); let dark = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = place(0, I + a, J + b); if (q) dark = 1 - (1 - dark) * (1 - 0.72 * smooth(q.r * 1.15, q.r * 0.35, Math.hypot(q.x - x, q.z - z))) } return 1 - dark }
  function within(L, x0, z0, x1, z1) {
    const C = LAYERS[L].cell, out = []; for (let j = Math.floor(z0 / C) - 1; j <= Math.floor(z1 / C) + 1; j++) for (let i = Math.floor(x0 / C) - 1; i <= Math.floor(x1 / C) + 1; i++) { const p = place(L, i, j); if (p && p.x >= x0 && p.x < x1 && p.z >= z0 && p.z < z1) out.push(p) } return out
  }
  return { place, within, light: lightAt, stand, top }
}
