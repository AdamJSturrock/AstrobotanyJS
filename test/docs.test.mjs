// The README and docs hold together: every link and heading exists, links to the live site are pages tools/site.mjs makes, and no doc is lost.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
const root = resolve(fileURLToPath(new URL('..', import.meta.url))), read = f => readFileSync(join(root, f), 'utf8')
const docs = readdirSync(join(root, 'docs')).filter(f => f.endsWith('.md')).map(f => `docs/${f}`), pages = [...readdirSync(root).filter(f => f.endsWith('.md')), 'llms.txt', ...docs]
const site = 'https://adamjsturrock.github.io/AstrobotanyJS/', repo = /^https:\/\/(?:raw\.githubusercontent\.com\/AdamJSturrock\/AstrobotanyJS\/main|github\.com\/AdamJSturrock\/AstrobotanyJS\/(?:blob|tree)\/main)\//

const prose = text => text.replace(/^```[\s\S]*?^```/gm, '').replace(/<!--[\s\S]*?-->/g, '')   // links and headings inside code are not real ones
const links = text => { const t = prose(text).replace(/`[^`\n]*`/g, '`'); return [...t.matchAll(/\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)/g), ...t.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]) }
// A heading's anchor as GitHub writes it: lower case, punctuation gone, spaces to dashes, -1 and on for repeats.
const anchors = text => { const seen = new Map(); return new Set([...prose(text).matchAll(/^#{1,6} +(.+?) *#*$/gm)].map(([, h]) => {
  const a = h.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`/g, '').toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu, '').replace(/ /g, '-'), n = seen.get(a) ?? 0
  seen.set(a, n + 1); return n ? `${a}-${n}` : a
})) }
const cache = new Map(), anchorsOf = f => cache.get(f) ?? cache.set(f, anchors(read(f))).get(f)

// The folders of the live site, read from the build itself.
const build = read('tools/site.mjs'), live = new Set(['', ...[...build.matchAll(/join\(out, '(\w+)\/index\.html'\)/g)].map(m => m[1])])
for (const [, list] of build.matchAll(/for \(const name of \[([^\]]+)\]\)/g)) for (const [, name] of list.matchAll(/'([\w-]+)'/g)) live.add(name)
if (/join\(root, 'trailer'\), join\(out, 'trailer'\)/.test(build)) live.add('trailer')

test('the site build still says which pages it makes', () => { for (const p of ['', 'gallery', 'grove', 'play', 'cards']) assert.ok(live.has(p), `no ${p || 'Studio'} page found in tools/site.mjs`) })

test('every link in the README and docs leads somewhere', () => {
  const bad = []; let n = 0
  for (const page of pages) for (const link of links(read(page))) {
    n++; let file = null, hash = ''
    if (link.startsWith(site)) { const p = link.slice(site.length).replace(/[?#].*/, '').replace(/\/$/, ''); if (!live.has(p)) bad.push(`${page}: ${link} is not a page the site build makes`); continue }
    if (repo.test(link)) [file, hash = ''] = link.replace(repo, '').split('#')
    else if (/^(https?:|mailto:)/.test(link)) continue
    else { const [p, h = ''] = link.split('#'); hash = h; file = p ? relative(root, resolve(root, dirname(page), decodeURI(p))) : page }
    if (!existsSync(join(root, file))) bad.push(`${page}: ${link} does not exist`)
    else if (hash && file.endsWith('.md') && !anchorsOf(file).has(decodeURIComponent(hash))) bad.push(`${page}: ${link} has no such heading`)
    else if (hash && statSync(join(root, file)).isDirectory()) bad.push(`${page}: ${link} points into a folder`)
  }
  assert.ok(n > 200, `only ${n} links found`); assert.deepEqual(bad, [])
})

test('every doc is in the list of docs and leads back to the README', () => {
  const listed = new Set(links(read('docs/README.md')))
  for (const f of docs) { assert.ok(links(read(f)).includes('../README.md'), `${f} has no link back to the README`); if (f !== 'docs/README.md') assert.ok(listed.has(f.slice(5)), `${f} is missing from docs/README.md`) }
})
