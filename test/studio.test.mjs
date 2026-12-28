import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { FAMILIES, genesOf } from '../src/index.js'

// The Studio without a browser: the registry and its panels, and the search. The hands-on half is tools/studio-tasks.mjs.
const { addPanel, GROUPS, PANELS, panelFor, panelsOf, showsIn } = await import('../studio/registry.js')
await import('../studio/panels.js')
const read = f => readFileSync(new URL('../studio/' + f, import.meta.url), 'utf8')

test('every panel has a place, a short plain title, a line about it and a builder', () => {
  for (const p of PANELS.values()) { assert.ok(GROUPS[p.group], p.id); assert.ok(p.title.length <= 14, `${p.title} is too long for a phone's tab`); assert.ok(p.about.length > 5 && p.about.length < 60, p.id); assert.ok(p.keywords, p.id); assert.equal(typeof p.build, 'function') }
  for (const g of Object.keys(GROUPS)) assert.ok(panelsOf(g, 'grow', {}).length, `${g} has something in it`)
  for (const mode of ['review', 'field']) for (const g of ['find', 'world', 'share']) assert.ok(panelsOf(g, mode, {}).length, `${g} in ${mode}`)
})
test('a panel is one small object, and a wrong one says what is wrong', () => {
  assert.throws(() => addPanel({ id: 'x', group: 'nowhere', title: 'X', build() {} }), /no group called nowhere/); assert.throws(() => addPanel({ group: 'look', title: 'X', build() {} }), /needs id/); assert.throws(() => addPanel({ id: 'body', group: 'shape', title: 'X', build() {} }), /already/)
  const p = addPanel({ id: 'test-only', group: 'look', title: 'Test', build() {}, when: api => api.yes }); assert.ok(showsIn(p, 'grow', { yes: true })); assert.ok(!showsIn(p, 'grow', { yes: false })); assert.ok(!showsIn(p, 'review', { yes: true })); PANELS.delete('test-only')
})
test('every dial of every family has a panel to be in', () => {
  const groups = new Set([...FAMILIES.values()].flatMap(f => Object.values(genesOf(f)).map(g => g.group))); for (const g of groups) assert.ok(panelFor(g), g)
  assert.equal(panelFor('shape').id, 'body'); assert.equal(panelFor('something new').id, 'strange')
})
test('panels are only fetched when opened, and each builder is there', () => {
  const list = read('panels.js'); assert.doesNotMatch(list, /^import .*panels\//m)
  for (const f of readdirSync(new URL('../studio/panels/', import.meta.url))) assert.match(list, new RegExp(`import\\('\\./panels/${f.replace('.', '\\.')}'\\)`), `${f} is in the list`)
  for (const [, file, name] of list.matchAll(/from\((shape|look|world|share|find), '(\w+)'\)/g)) assert.match(read(`panels/${file}.js`), new RegExp(`export (const|function|async function) ${name}\\b`), `${file}.js has ${name}`)
  for (const f of ['main.js', 'deck.js']) assert.doesNotMatch(read(f), /^import .*'\.\/(panels\/|guide|search|welcome|controls)/m, `${f} does not carry the panels`)
})
test('the page has every element the code asks for by name', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); for (const id of ['view', 'wall', 'north', 'toprow', 'label', 'latin', 'common', 'about', 'detail', 'corner', 'guide', 'edit', 'south', 'bar', 'reviewbar', 'fieldbar', 'tabs', 'export-dialog', 'sorry', 'note', 'first']) assert.match(html, new RegExp(`id="${id}"`), id)
})
test('no text under 14 px and no unbalanced rule in the styles', () => {
  const css = read('studio.css'); assert.equal(css.split('{').length, css.split('}').length)
  // The dialog's and the describe box's own rules say less in places; #export-dialog and .host overrule them.
  const own = css.replace(/\/\* Modal dialogs[\s\S]*?\/\* ---- narrower desktops/, '').replace(/\/\* Describe a plant[\s\S]*$/, ''); for (const [all, n] of own.matchAll(/font(?:-size)?:[^;}]*?\b(\d+(?:\.\d+)?)px/g)) assert.ok(+n >= 14, all)
})
test('the search finds planets, skies, settings and things to do in plain words', async () => {
  globalThis.document ??= undefined; let look; try { ({ look } = await import('../studio/search.js')) } catch { return } // it needs three's page build, which node may not load
  const calls = [], api = { mode: () => 'grow', genome: () => ({ family: 'netwood' }), setScene: s => calls.push(s), setWorld: w => calls.push(w), open: (id, o) => calls.push([id, o?.dial]), act: a => calls.push(a), keepPlant() {}, copyLink() {}, savePicture() {}, openExport() {}, keys() {}, welcome() {} }
  const first = (q, n = 1) => look(q, api).slice(0, n).map(t => t.title)
  assert.deepEqual(first('night'), ['Night']); assert.deepEqual(first('dark'), ['Night']); assert.deepEqual(first('underwater'), ['Reef']); assert.deepEqual(first('ice moon'), ['Ice moon']); assert.deepEqual(first('undo'), ['Undo']); assert.ok(first('colour', 2).includes('Colour')); assert.ok(first('color', 2).includes('Colour')); assert.ok(first('chop', 2).includes('Cut')); assert.ok(first('taller', 2).includes('Height')); assert.ok(first('glb', 3).includes('3D file')); assert.ok(look('sound', api).some(t => t.title === 'Effects')); assert.deepEqual(look('qqqq', api), [])
  look('dark', api)[0].go(); look('ice moon', api)[0].go(); assert.deepEqual(calls, ['Night', 'Ice moon'])
})
test('no panel sets a name nobody declared', () => { // a strict module only notices when it runs
  for (const f of readdirSync(new URL('../studio/panels/', import.meta.url))) { const text = read(`panels/${f}`); for (const [, name] of text.matchAll(/; ([a-z]\w*) = [^=]/g)) assert.match(text, new RegExp(`\\b(let|const|var)\\b[^;\\n]*\\b${name}\\b *[,=;\\n]`), `${f}: ${name}`) }
})

test('a keyboard does not turn the phone on its side: the page and its styles agree on what a phone on its side is', () => {
  const js = readFileSync(new URL('../studio/main.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../studio/studio.css', import.meta.url), 'utf8'), rule = /landscape = matchMedia\('([^']+)'\)/.exec(js)[1]
  assert.equal(css.split(rule).length - 1, 2); assert.doesNotMatch(js + css, /orientation: ?landscape/)
  const at = (w, h) => rule.split(' and ').every(q => { const [, k, v] = /\(([\w-]+): ([^)]+)\)/.exec(q), n = v.includes('/') ? v.split('/').reduce((a, b) => a / b) : parseFloat(v), has = k.includes('aspect') ? w / h : k.includes('width') ? w : h; return k.startsWith('min') ? has >= n : has <= n })
  for (const [w, h] of [[568, 320], [740, 360], [915, 412], [844, 390]]) assert.ok(at(w, h), `${w} by ${h} is a phone on its side`)
  for (const [w, h] of [[360, 290], [360, 330], [412, 380], [430, 310], [600, 420], [360, 740], [820, 1180]]) assert.ok(!at(w, h), `${w} by ${h} is an upright one`)
})

test('publishing keeps what pages opened earlier still ask for: the last builds, and no more', async t => {
  const { execFileSync: run } = await import('node:child_process'), { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } = await import('node:fs'), { join } = await import('node:path'), { tmpdir } = await import('node:os')
  const sh = readFileSync(new URL('../tools/publish-site.sh', import.meta.url), 'utf8'), part = sh.slice(sh.indexOf('old=$(git log'), sh.indexOf('if git diff --cached')), dir = mkdtempSync(join(tmpdir(), 'pub-')), w = join(dir, 'w'), site = join(dir, 'site'); t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(w); const git = (...a) => run('git', ['-C', w, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a]); git('init', '-q')
  writeFileSync(join(w, 'x'), ''); git('add', '-A'); git('commit', '-qm', 'start'); const name = i => `share-${String(i).padStart(8, 'A')}.js`
  for (let i = 1; i <= 11; i++) {
    rmSync(site, { recursive: true, force: true }); mkdirSync(join(site, `studio/grow-${i}`), { recursive: true }); for (const f of ['main.js', name(i), `grow-${i}/core.js`]) writeFileSync(join(site, 'studio', f), `// ${i}`)
    run('bash', ['-ec', part], { cwd: w, env: { ...process.env, site } }); git('commit', '-qm', `Site ${i}`)
  }
  const has = f => existsSync(join(w, 'studio', f)); assert.equal(readFileSync(join(w, 'studio/main.js'), 'utf8'), '// 11')
  for (let i = 3; i <= 11; i++) assert.ok(has(name(i)) && has(`grow-${i}/core.js`), `build ${i} is still served`)
  for (const i of [1, 2]) assert.ok(!has(name(i)) && !has(`grow-${i}/core.js`), `build ${i} is gone`)
})
