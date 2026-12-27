// Words in, plants out: what was understood, which families came first, which dials turned, and honesty about the rest.
import test from 'node:test'
import assert from 'node:assert/strict'
import { describe, describeWords, FAMILIES, grow, readDescription, resolve } from '../src/index.js'
import { hex, lin2lab } from '../src/core/color.js'

const words = f => `${f.id} ${f.name} ${f.echo} ${(f.nouns ?? []).join(' ')} ${f.about}`.toLowerCase()
const hue = h => { const [L, a, b] = lin2lab(hex(h)); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360] }
const near = (a, b, d) => Math.abs((a - b + 540) % 360 - 180) <= d
// [phrase, what the first match's family must say, a test of its genome]
const ASKS = [
  ['a sad glowing willow that hates light', /willow/, g => g.genes.run > 0.6 && g.genes.restless < 0.5],
  ['an angry red thorn bush', /rose|thorn|bramble|briar|spine/, g => g.genes.thorns > 0.4 && g.genes.bristle > 0.6 && near(hue(g.palette.disc)[2], hue('#d92a2a')[2], 30)],
  ['a tiny cute pink mushroom', /mushroom|toadstool|fung|cap/, g => g.height < 0.7],
  ['like a cactus but soft and pink', /cact|fruit/, g => g.genes.thorns < 0.1],
  ['a black tree with red flowers', /tree|wood|lily|tower/, g => hue(g.palette.stem)[0] < 0.3 && near(hue(g.palette.disc)[2], 28, 25)],
  ['a huge ancient oak covered in moss', /oak/, g => g.genes.stage > 0.6 && g.genes.epibiont > 0.6],
  ['a frozen fern', /fern|frond/, g => g.genes.frost > 0.5],
  ['something scary from a swamp that eats flies', /trap|pitcher|sundew|carniv|jaw|maw/, g => g.genes.snap > 0.6],
  ['a very tall slender blue tree', /tree|palm|pine|wood/, g => g.height > 4 && near(hue(g.palette.disc)[2], hue('#2a6cf0')[2], 30)],
  ['a golden lotus', /lotus/],
  ['a burning palm tree', /palm/, g => g.genes.molten > 0.5],
  ['a nervous flower that closes when touched', /./, g => g.genes.shy > 1 && g.genes.shut > 0.5],
  ['a ghostly white orchid', /orchid/, g => g.genes.xray > 0.3 && hue(g.palette.disc)[0] > 0.8],
  ['floating jellyfish balloons', /jelly|siphon/, g => ['adrift', 'sky', 'reef'].includes(FAMILIES.get(g.family).habitat)],
  ['a dead tree', /tree|wood|pine|oak/, g => g.genes.stage > 0.85],
  ['a crystal rose, purple and silver', /rose/, g => g.genes.crystal > 0.6 || g.family === 'stonerose'],
  ['a fluffy orange thing with eyes', /fur|wool|plume|feather|fleece|hair|velvet/],
  ['striped green and yellow grass, not tall', /grass|reed|sedge/, g => g.skin === 'banded'],
  ['a rainbow coral with tentacles', /coral|anemone|polyp/, g => g.genes.iridescence > 0.6],
  ['a poisonous purple flower in a dark cave', /./, g => g.genes.bubbly > 0.3 && near(hue(g.palette.disc)[2], hue('#8433cf')[2], 30)],
  ['a robotic blue pine', /pine/, g => g.genes.dots > 0.5],
  ['a happy sunflower', /sunflower/],
  ['a weeping cherry tree in blossom', /cherry/],
  ['a lonely blue rose', /rose/],
  ['a slimy green fungus that breathes', /fung|mould|coral|cap|slime|puffball|stinkhorn/, g => g.genes.wet > 0.5 && g.genes.breath > 0.4],
  ['an elegant white lily at night', /lil/],
  ['a giant carnivorous pitcher, red and yellow', /pitcher/, g => g.height > 1.5],
  ['a pastel spring cherry', /cherr/],
  ['a snowy pine', /pine/, g => g.genes.frost > 0.5],
  ['a vine with glowing orange lanterns', /vine|hop|lantern/, g => g.genes.run > 0.6],
  ['a dragon plant with scales and claws', /./, g => g.genes.plating > 0.4 && g.genes.hooks > 0.5],
  ['a peaceful bamboo, 2 metres tall', /bamboo/, g => g.height === 2 && g.genes.restless < 0.4],
  ['a fern but made of glass', /fern/, g => g.genes.xray > 0.4],
  ['a rotting brown mushroom covered in slime', /mushroom|fung|cap|cup/, g => g.genes.stage > 0.6 && g.genes.wet > 0.5],
  ['a mushroom as tall as a house', /mushroom|cap|fung|tower/, g => g.height > 3],
  ['a lava bamboo', /bamboo|reed|cane/, g => g.genes.molten > 0.5],
  ['a cheerful yellow daisy', /dais/, g => near(hue(g.palette.disc)[2], hue('#f6d32a')[2], 25)],
  ['a jewelled silver flower', /./, g => g.genes.crystal > 0.5],
  ['a feathery white palm', /palm/],
  ['a kelp forest that glows blue', /kelp|seaweed|coral|wrack/],
  ['a desert flower that hates water', /./, g => g.genes.wet === 0 && ['dryland', 'bloom'].includes(FAMILIES.get(g.family).habitat)],
  ['underwater feather thing', /./, g => FAMILIES.get(g.family).water],
  ['a venus flytrap', /flytrap/],
  ['monkey puzzle', /monkey puzzle/],
  ['a dandelion', /dandelion/],
  ['tumbleweed', /tumble/],
  ['a brain coral, not pink', /brain/],
  ['a quick twitchy vine', /vine|creeper|ivy/, g => g.genes.restless > 0.7],
  ['a slow, sleepy giant', /./, g => g.genes.restless < 0.5 && g.height > 3],
  ['a young oak', /oak/, g => g.genes.stage < 0.25],
  ['an oak with falling leaves in autumn', /oak/, g => g.genes.fall > 0.6],
  ['an apple tree full of fruit', /apple/, g => g.genes.fruit > 0.6],
  ['bubbly pink coral', /coral|polyp|sponge/, g => g.genes.bubbly > 0.6],
  ['a metal cactus', /cact/, g => g.genes.plating > 0.6],
  ['a spotted red mushroom', /mushroom|cap|fung/, g => g.skin === 'spotted'],
  ['a spiral green plant from space', /./, g => near(hue(g.palette.disc)[2], hue('#3aa63a')[2], 30)],
  ['a gentle tree that loves people', /tree|wood|palm|pine|oak/, g => g.genes.shy < 0.2],
  ['30 cm tall fern', /fern/, g => g.height < 0.8],
  ['a pulsing heart on a stalk', /heart/, g => g.genes.beat > 0.5],
  ['toxic neon ivy', /ivy|vine|creeper/],
  ['a mossy old willow', /willow/, g => g.genes.epibiont > 0.5 && g.genes.stage > 0.6],
  ['a square tree', /./, g => g.genes.square > 0.5],
  ['wilow', /willow/],
  ['a grumpy pumpkin', /pumpkin|gourd|squash/, g => g.genes.bristle > 0.5],
]

test('sixty-odd phrases find the plant they describe', () => {
  assert.ok(ASKS.length >= 60)
  const wrong = []
  for (const [text, says, holds] of ASKS) {
    const r = describe(text, { count: 3 }), m = r.matches[0], f = m && FAMILIES.get(m.family)
    if (!m) { wrong.push(`${text}: nothing`); continue }
    if (r.unknown.length) wrong.push(`${text}: did not know ${r.unknown}`)
    if (!says.test(words(f))) wrong.push(`${text}: got ${f.id}, ${f.echo}`)
    else if (holds && !holds(m.genome)) wrong.push(`${text}: ${f.id} has the wrong dials ${JSON.stringify({ h: m.genome.height, ...m.genome.genes })}`)
    assert.ok(m.why.length + m.but.length > 0, text)
  }
  assert.deepEqual(wrong, [])
})

test('the same words give the same plants, another seed gives others, and links keep them', () => {
  const a = describe('a sad glowing willow'), b = describe('A sad, glowing willow!'), c = describe('a sad glowing willow', { seed: 5 })
  assert.deepEqual(a.matches.map(m => m.genome), describe('a sad glowing willow').matches.map(m => m.genome))
  assert.equal(b.matches[0].family, a.matches[0].family); assert.notDeepEqual(c.matches[0].genome, a.matches[0].genome)
  for (const m of a.matches) assert.deepEqual(resolve(JSON.parse(JSON.stringify(m.genome))), m.genome)
})

test('scores fall, and a page of answers is not one kind over and over', () => {
  for (const t of ['a tree', 'a glowing mushroom', 'something sad']) { const m = describe(t, { count: 8 }).matches; assert.equal(m.length, 8); assert.ok(new Set(m.map(x => x.family)).size === 8); for (let i = 1; i < 8; i++) assert.ok(m[i].score <= m[i - 1].score + 1e-9) }
})

test('it says what it did not understand, and does nothing for words it knows nothing of', () => {
  const r = describe('a blorptastic willow with zzzquux'); assert.deepEqual(r.unknown, ['blorptastic', 'zzzquux']); assert.match(FAMILIES.get(r.matches[0].family).echo, /willow/)
  const none = describe('zzzquux vvblort'); assert.deepEqual(none.matches, []); assert.deepEqual(none.unknown, ['zzzquux', 'vvblort'])
  assert.deepEqual(describe('').matches, []); assert.deepEqual(describe('the of and').matches, [])
  assert.deepEqual(describe('a sad wilow').mended, [['wilow', 'willow']])
})

test('it admits what a kind cannot be', () => {
  const r = describe('a 30 m tall dandelion', { count: 1 }).matches[0]; assert.ok(r.but.some(x => /stops at/.test(x)), r.but.join())
  const own = describe('a purple weeping willow', { count: 6 }).matches.filter(m => m.family === 'kinweepingwillow'); for (const m of own) assert.ok(m.but.some(x => /own colours/.test(x)))
})

test('not, very, a bit and but change what a word does', () => {
  const g = t => describe(t, { count: 1 }).matches[0].genome, spikes = t => describe(t, { count: 1, families: new Set(['starbloom']) }).matches[0].genome.genes.thorns
  assert.ok(spikes('a very spiky starbloom') >= spikes('a spiky starbloom') && spikes('a spiky starbloom') > spikes('a bit spiky starbloom') && spikes('a bit spiky starbloom') > 0.1)
  assert.equal(spikes('a daisy without thorns'), 0)
  assert.ok(g('a daisy that is not happy').genes.restless < 0.4) // the opposite of happy is sad
  assert.ok(!describe('a coral, not a brain coral').matches.some(m => m.family === 'braincoral'))
  const blue = describe('not blue, a willow'); assert.ok(blue.matches.length)
})

test('two plants named together are crossed, body first', () => {
  for (const [t, a, b] of [['half mushroom half jellyfish', /mushroom|cap|shelf/, /jelly|bell/], ['a cactus with orchid flowers', /cact/, /orchid/]]) {
    const m = describe(t).matches.find(x => x.genome.hybrid); assert.ok(m, t); assert.match(words(FAMILIES.get(m.genome.hybrid.a)), a); assert.match(words(FAMILIES.get(m.genome.hybrid.b)), b)
    assert.deepEqual(resolve(JSON.parse(JSON.stringify(m.genome))), m.genome); assert.match(m.why[0], /a cross/)
  }
})

test('made-up names, seasons, night and a choice of families', () => {
  const f = describe('frostlamp').matches[0]; assert.equal(f.genome.formula?.input, 'Frostlamp'.toLowerCase()); assert.ok(f.genome.genes.frost > 0.5)
  assert.equal(describe('a maple in autumn').season, 2); assert.equal(describe('a pine in winter').season, 3); assert.equal(describe('a lily at night').night, true)
  const only = new Set(['kelp', 'netwood', 'starbloom']); assert.ok(describe('a sad willow', { families: only }).matches.every(m => only.has(m.family)))
})

test('every plant asked for by a dial-heavy phrase still grows whole', () => {
  for (const t of ['a frozen burning crystal willow', 'a gigantic angry metal mushroom', 'a dead hollow cactus with eyes', 'half fern half coral', 'a minuscule fat bubbly rose']) for (const m of describe(t, { count: 2 }).matches) { const d = grow(m.genome, { detail: 0.15 }); assert.ok(d.triangles > 50, t); assert.ok(d.position.every(Number.isFinite), t) }
})

test('every word of the dictionary reads back', () => {
  const all = describeWords(); assert.ok(Object.values(all).flat().length > 600)
  let lost = []; for (const w of Object.values(all).flat()) { const r = readDescription(w); if (!r.heard.length) lost.push(w) } assert.deepEqual(lost, [])
})
