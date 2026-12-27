import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILIES, describe, genesOf, grow, pose, resolve, sawPlant, tagsOf } from '../src/index.js'
import { drawn } from '../src/families/registry.js'
import { ROLE } from '../src/motion.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'

const IDS = ['quillbark', 'nailclove', 'macelantern', 'aniswheel', 'sumactorch', 'hearthpod', 'frankweep', 'ambercradle', 'liquoriceknot', 'cardawhip', 'carawheel', 'peppercaster', 'fusevine', 'laurelcrown', 'sagesmoulder', 'thymecarpet', 'boragefall', 'roselletea', 'hennapalm', 'indigoline', 'gelblade', 'wasabiwell']
const wide = m => [0, 1, 2].map(k => m.max[k] - m.min[k]), roleOf = (m, i) => { const w = m.rise[i * 4 + 3]; return ((w < 0 ? w + 65535 : w) >> 2) & 7 }

test('every spice is registered late, tagged, named, and says what it releases', () => {
  for (const id of IDS) { const f = FAMILIES.get(id); assert.ok(f?.late && f.about && f.echo && f.poster && f.nouns.length >= 5, id); assert.ok(tagsOf(id).length, id); assert.ok(f.releases.length && f.releases.every(r => r.kind && r.amount > 0 && r.amount <= 1), id); assert.ok(!drawn().includes(id), id) }
  assert.deepEqual([1, 7, 42, 99, 1234].map(seed => resolve({ seed }).family), ['starbloom', 'pelt', 'hydrangeacloud', 'vegcarrot', 'phycatenoid'])
})

test('sound geometry and sensible weight, near and far, and the same outline', () => {
  for (const family of IDS) for (const seed of [11, 305]) {
    const hero = grow({ family, seed }), size = wide(hero); assert.deepEqual(inspect(hero), [], `${family} ${seed}`); assert.ok(hero.triangles < 200000, `${family} ${seed}: ${hero.triangles}`)
    const m = grow({ family, seed }, { detail: 0.2 }); assert.deepEqual(inspect(m), [], `${family} ${seed} far`); assert.ok(m.triangles < 45000, `${family} ${seed} far: ${m.triangles}`)
    wide(m).forEach((w, k) => assert.ok(Math.abs(w - size[k]) < 0.17 * Math.max(...size), `${family} ${seed} changes size: ${w} against ${size[k]}`))
  }
})

test('one piece, and the same plant every time', () => {
  for (const family of IDS) { const a = grow({ family, seed: 64 }, { detail: 0.3 }), b = grow({ family, seed: 64 }, { detail: 0.3 }); assert.deepEqual(a.position, b.position, family); assert.equal(joins(a).floating, 0, `${family} floats pieces`) }
})

test('each has leaf, flower or fruit to find, carries light, sways and stays rooted', () => {
  for (const family of IDS) {
    const m = grow({ family, seed: 5, genes: { breath: 0, throb: 0 } }, { detail: 0.3 }), H = m.height, P = m.position, has = new Set(); for (let i = 0; i < m.count; i += 3) has.add(roleOf(m, i))
    assert.ok(has.has(ROLE.FRUIT) || has.has(ROLE.FLOWER), `${family} has nothing to pick`)
    assert.ok(m.glow.some((g, i) => i % 4 === 3 && g > 60), `${family} has no light`)
    const q = pose(m, { time: 2.7 }); let top = 0, foot = 0; for (let i = 0; i < m.count; i++) { const d = Math.hypot(q[i * 3] - P[i * 3], q[i * 3 + 1] - P[i * 3 + 1], q[i * 3 + 2] - P[i * 3 + 2]) / H; if (P[i * 3 + 1] > H * 0.6) top = Math.max(top, d); else if (P[i * 3 + 1] < H * 0.004 && !m.bind[i * 4 + 2]) foot = Math.max(foot, d) }
    assert.ok(top > 0.003, `${family} stands dead`); assert.ok(foot < 0.004, `${family} leaves its foot ${foot}`)
    const young = pose(m, { time: 0, age: 0.3 }); assert.ok(young.every(Number.isFinite), family)
  }
})

test('every dial a family brings changes the plant', () => {
  for (const family of IDS) {
    const f = FAMILIES.get(family), G = genesOf(f), base = resolve({ family, seed: 21 })
    for (const [k, r] of Object.entries(f.genes)) { if (r.length < 5) continue
      const at = v => { const m = grow({ ...base, genes: { ...base.genes, [k]: v } }, { detail: 0.2 }); return [m.count, m.position.reduce((s, x, i) => s + Math.abs(x) * (i % 7 + 1), 0), m.glow.reduce((s, x) => s + x, 0), m.ink.reduce((s, x) => s + x, 0)].join() }
      assert.notEqual(at(G[k].low), at(G[k].high), `${family}.${k} does nothing`) }
  }
})

test('sawn through at 0.4 they stay whole and above ground, and no family key is undefined', () => {
  const loose = [], sunk = []; for (const family of IDS) {
    const f = FAMILIES.get(family); for (const k in f) assert.notEqual(f[k], undefined, `${family}.${k}`)
    const d = grow({ family, seed: 5 }, { detail: 0.2 }), e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); if (e === d) continue
    assert.ok(e.position.every(Number.isFinite), family); if (e.min[1] < d.min[1] - d.height * 0.005) sunk.push(family)
    const was = joins(d), now = joins({ ...e, height: d.height }); if (now.floating > was.floating && now.floatShare > was.floatShare + 0.01) loose.push(`${family} ${now.floating - was.floating}`)
  }
  assert.deepEqual(sunk, []); assert.deepEqual(loose, [])
})

test('a cook finds them by name', () => {
  for (const [word, id] of [['cinnamon', 'quillbark'], ['nutmeg', 'macelantern'], ['cloves', 'nailclove'], ['cardamom', 'cardawhip'], ['wasabi', 'wasabiwell'], ['frankincense', 'frankweep'], ['henna', 'hennapalm'], ['liquorice', 'liquoriceknot'], ['aloe vera', 'gelblade']]) assert.equal(describe(word, { count: 1 }).matches[0].family, id, word)
})
