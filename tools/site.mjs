#!/usr/bin/env node
// The Studio as a static site, for GitHub Pages.   node tools/site.mjs [--out out/site]
// The library needs no build step: this copies the pages, the library and the few three.js files they use,
// and points the import map at those copies.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--out'), out = resolve(at > 0 ? process.argv[at + 1] : join(root, 'out/site'))
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true })
for (const d of ['src', 'studio']) await cp(join(root, d), join(out, d), { recursive: true })
for (const f of ['LICENSE', 'README.md']) await cp(join(root, f), join(out, f))
await mkdir(join(out, 'docs'), { recursive: true }); await cp(join(root, 'docs/media'), join(out, 'docs/media'), { recursive: true })

// three.js: the builds, then every addon the pages import, with whatever those import in turn.
const three = join(root, 'node_modules/three'), lib = join(out, 'lib/three')
for (const f of ['three.webgpu.js', 'three.tsl.js', 'three.core.js', 'three.module.js']) await cp(join(three, 'build', f), join(lib, 'build', f))
const seen = new Set(), queue = []
const scan = async file => { const text = await readFile(file, 'utf8'); for (const m of text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) queue.push([file, m[1]]) }
for (const f of ['studio/main.js', 'studio/stage.js', 'studio/editor.js', 'studio/review.js', 'src/three/export.js']) await scan(join(root, f))
while (queue.length) {
  const [from, spec] = queue.shift(); let file
  if (spec.startsWith('three/addons/')) file = join(three, 'examples/jsm', spec.slice(13))
  else if (spec.startsWith('.') && from.startsWith(join(three, 'examples/jsm'))) file = resolve(dirname(from), spec)
  else continue
  if (seen.has(file)) continue; seen.add(file); await mkdir(dirname(join(lib, 'addons', relative(join(three, 'examples/jsm'), file))), { recursive: true }); await cp(file, join(lib, 'addons', relative(join(three, 'examples/jsm'), file))); await scan(file)
}
const map = { three: './lib/three/build/three.webgpu.js', 'three/webgpu': './lib/three/build/three.webgpu.js', 'three/tsl': './lib/three/build/three.tsl.js', 'three/addons/': './lib/three/addons/' }
let html = await readFile(join(root, 'index.html'), 'utf8')
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">${JSON.stringify({ imports: map })}</script>`)
// GitHub Pages now and then fails one file of many. If the Studio does not start, reload once, then say so.
html = html.replace('<script type="module" src="studio/main.js"></script>', `<script type="module">
const tries = +(sessionStorage.getItem('astrobotany.tries') ?? 0)
import('./studio/main.js').then(() => sessionStorage.removeItem('astrobotany.tries')).catch(e => { console.error(e); if (tries < 2) { sessionStorage.setItem('astrobotany.tries', tries + 1); setTimeout(() => location.reload(), 400) } else { sessionStorage.removeItem('astrobotany.tries'); document.getElementById('latin').textContent = 'The Studio did not load'; document.getElementById('common').textContent = 'Reload the page to try again.' } })
</script>`)
await writeFile(join(out, 'index.html'), html); await writeFile(join(out, '.nojekyll'), '')
console.log(`site in ${relative(root, out)}: ${seen.size} three.js addon files`)
