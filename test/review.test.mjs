// The reviewer: its numbers mean what they say, its quick pictures match the real renderer's, and scores by eye are read strictly.
import test from 'node:test'
import assert from 'node:assert/strict'
import { grow } from '../src/index.js'
import { quick } from '../tools/quick.mjs'
import { render } from '../tools/raster.mjs'
import { apart, ASPECTS, contact, crossings, deeper, guess, look, measure, overall, readNotes, readPairs, twins } from '../tools/review.mjs'

test('quick pictures are the same pictures', () => {
  for (const [family, seed] of [['sporeshell', 1], ['chainlord', 1], ['syruplamp', 1]]) { // shell, glass with glow, and goo
    const m = grow({ family, seed }, { detail: 0.3 }), size = [100, 120], a = render(m, { size }), b = quick(m, { size }); let s = 0, c = 0
    for (let i = 0; i < a.rgb.length; i++) s += Math.abs(a.rgb[i] - b.rgb[i]); for (let i = 0; i < a.cover.length; i++) c += Math.abs(a.cover[i] - b.cover[i])
    assert.ok(s / a.rgb.length < 1.5, `${family} differs by ${s / a.rgb.length}`); assert.ok(c / a.cover.length < 0.005)
  }
})
test('one family is measured whole: four seeds, four moments, sane numbers', () => {
  const { numbers: n, pics } = measure('sporeshell', { size: [60, 72], detail: [0.2, 0.2] })
  assert.equal(pics.length, 8); assert.equal(new Set(n.seeds).size, 4); assert.deepEqual(n.errors, []); assert.ok(n.looks.every(l => l.fill > 0.02 && l.fill < 1 && l.solid <= 1.01 && l.edge > 0.8)); assert.ok(['still', 'subtle', 'lively'].includes(n.motion.kind)); assert.ok(n.vary > 0 && n.vary < 1)
  const c = contact([{ numbers: n, pics }], [60, 72]); assert.equal(c.rgb.length, c.width * c.height * 3); assert.equal(c.height, 92)
  const marks = guess(n); for (const k of ASPECTS) assert.ok(marks[k] >= 1 && marks[k] <= 10, k)
  const d = deeper('sporeshell', 0.2); assert.ok(Number.isFinite(d.slip) && Number.isFinite(d.loose) && d.gust >= 0 && d.hand >= 0)
})
test('a picture is measured by its plant, not its background', () => {
  const w = 40, h = 40, pic = (rgb, inside) => { const p = { width: w, height: h, rgb: new Uint8Array(w * h * 3).fill(120), cover: new Float32Array(w * h) }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) { p.cover[y * w + x] = 1; p.rgb.set(rgb, (y * w + x) * 3) } return p }, box = (x, y) => x >= 10 && x < 30 && y >= 10 && y < 30, cross = (x, y) => box(x, y) && (Math.abs(x - 19.5) < 2 || Math.abs(y - 19.5) < 2)
  const red = look(pic([200, 20, 20], box)), black = look(pic([4, 4, 4], box)), thin = look(pic([200, 20, 20], cross))
  assert.equal(red.fill, 0.25); assert.equal(red.solid, 1); assert.equal(black.black, 1); assert.ok(red.chroma > 60 && black.chroma < 5); assert.ok(thin.solid < 0.7 && thin.edge > red.edge)
  assert.equal(apart(red.print, red.print), 0); assert.ok(apart(red.print, black.print) > 0.4); assert.equal(apart(red.print, thin.print), apart(thin.print, red.print)); assert.equal(look(pic([1, 1, 1], () => false)).empty, true)
  const list = twins([{ id: 'a', looks: [red] }, { id: 'b', looks: [black] }, { id: 'c', looks: [red] }]); assert.equal(list[0].twin.id, 'c'); assert.equal(list[0].twin.far, 0)
})
test('crossings finds a sheet pushed through another', () => {
  const two = dx => ({ count: 6, height: 1, index: Uint32Array.from([0, 1, 2, 3, 4, 5]), position: Float32Array.from([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0.02 + dx, 0.02, -0.05, 0.02 + dx, 0.02, 0.05, 0.03 + dx, 0.03, 0.06]) })
  const a = two(0), b = two(0.5); assert.ok(crossings(a, a.position).hit.size > 0); assert.equal(crossings(b, b.position).hit.size, 0)
})
test('scores by eye: read strictly, weighed with the weakest side', () => {
  const n = readNotes('# a comment\nnetwood 8 8 9 8 8 8 ok Strong trunk.\n'); assert.equal(n.netwood.note, 'Strong trunk.'); assert.equal(n.netwood.scores.alien, 9); assert.deepEqual(readPairs('= a b same trunk\nnetwood 1'), [{ pair: ['a', 'b'], why: 'same trunk' }]); assert.equal(readNotes('netwood 8 8 9 8 8 8 ok Bare. | Add leaves.').netwood.idea, 'Add leaves.')
  for (const bad of ['netwood 8 8 9', 'netwood 8 8 9 8 8 11 ok x', 'netwood 8 8 9 8 8 8 perhaps x']) assert.throws(() => readNotes(bad))
  const s = v => Object.fromEntries(ASPECTS.map((k, i) => [k, v[i]])); assert.equal(overall(s([7, 7, 7, 7, 7, 7])), 7); assert.ok(overall(s([7, 2, 7, 7, 7, 7])) < 5.9)
})
