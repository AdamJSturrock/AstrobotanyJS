#!/usr/bin/env node
// The Studio as a static site, for GitHub Pages.   node tools/site.mjs [--out out/site]
// The library needs no build step, but served file by file the Studio makes a few hundred requests per visit, and
// GitHub Pages throttles an address that does that. So the site gets the Studio bundled: one file for the page (three.js
// included), one for the worker that grows plants, and a chunk for the exporter, loaded only when someone downloads.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { galleryPage } from './gallery.mjs'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--out'), out = resolve(at > 0 ? process.argv[at + 1] : join(root, 'out/site'))
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true })
for (const f of ['LICENSE', 'README.md', 'llms.txt']) await cp(join(root, f), join(out, f))
await mkdir(join(out, 'docs'), { recursive: true }); await cp(join(root, 'docs/media'), join(out, 'docs/media'), { recursive: true })

// Pictures, styles and data the Studio fetches by name; none of its scripts.
await cp(join(root, 'studio'), join(out, 'studio'), { recursive: true, filter: f => !f.endsWith('.js') })

// The page and the worker. grower.js keeps its name: the page starts it with new URL('./grower.js', import.meta.url).
const common = { bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'eof', logLevel: 'warning' }
const page = await build({ ...common, entryPoints: { main: join(root, 'studio/main.js') }, outdir: join(out, 'studio'), splitting: true, chunkNames: 'chunks/[name]-[hash]', metafile: true })
const worker = await build({ ...common, entryPoints: { grower: join(root, 'studio/grower.js') }, outdir: join(out, 'studio'), metafile: true })

// One script tag, no import map. GitHub Pages now and then fails a file: if the Studio does not start, reload once, then say so.
let html = await readFile(join(root, 'index.html'), 'utf8')
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')
html = html.replace('<script type="module" src="studio/main.js"></script>', `<script type="module">
const tries = +(sessionStorage.getItem('astrobotany.tries') ?? 0)
import('./studio/main.js').then(() => sessionStorage.removeItem('astrobotany.tries')).catch(e => { console.error(e); if (tries < 1) { sessionStorage.setItem('astrobotany.tries', tries + 1); setTimeout(() => location.reload(), 1500) } else { sessionStorage.removeItem('astrobotany.tries'); document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 0 1rem;text-align:center;color:#eee">The Studio did not load. Please reload the page in a minute.</p>') } })
</script>`)
await writeFile(join(out, 'index.html'), html); await writeFile(join(out, '.nojekyll'), '')
await cp(join(root, 'trailer'), join(out, 'trailer'), { recursive: true, filter: f => !f.endsWith('.js') }); await build({ ...common, entryPoints: { director: join(root, 'trailer/director.js') }, outdir: join(out, 'trailer') }) // the trailer (docs/TRAILER.md), bundled like the Studio
await cp(join(root, 'gallery'), join(out, 'gallery'), { recursive: true }); await writeFile(join(out, 'gallery/index.html'), galleryPage()) // every picture, linked to its plant
await cp(join(root, 'grove'), join(out, 'grove'), { recursive: true, filter: f => !f.endsWith('.js') }); await writeFile(join(out, 'grove/index.html'), (await readFile(join(root, 'grove/index.html'), 'utf8')).replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')) // meshlets on and off; it grows its plants with the Studio's worker
await build({ ...common, entryPoints: { grove: join(root, 'grove/grove.js') }, outdir: join(out, 'grove') })

const files = async d => (await readdir(d, { recursive: true, withFileTypes: true })).filter(e => e.isFile() && e.name.endsWith('.js')).length
const kb = m => Object.values(m.metafile.outputs).reduce((s, o) => s + o.bytes, 0) / 1024
console.log(`site in ${relative(root, out)}: ${await files(out)} script files, page ${kb(page).toFixed(0)} KB, worker ${kb(worker).toFixed(0)} KB`)
