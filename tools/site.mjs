#!/usr/bin/env node
// The Studio as a static site, for GitHub Pages.   node tools/site.mjs [--out out/site]
// The library needs no build step, but served file by file the Studio makes a few hundred requests per visit, and
// GitHub Pages throttles an address that does that. So the site gets the Studio bundled: one file for the page (three.js
// included), a small one for the worker that grows plants, and a chunk for the exporter, loaded only when someone downloads. The
// plants' own code comes in pieces, fetched when a plant first needs them (tools/split.mjs): most visits look at a few families.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { galleryPage } from './gallery.mjs'
import { splitPlants } from './split.mjs'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--out'), out = resolve(at > 0 ? process.argv[at + 1] : join(root, 'out/site'))
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true })
for (const f of ['LICENSE', 'THIRD_PARTY.md', 'README.md', 'llms.txt']) await cp(join(root, f), join(out, f))
await mkdir(join(out, 'docs'), { recursive: true }); await cp(join(root, 'docs/media'), join(out, 'docs/media'), { recursive: true })

// Pictures, styles and data the Studio fetches by name; none of its scripts.
await cp(join(root, 'studio'), join(out, 'studio'), { recursive: true, filter: f => !f.endsWith('.js') })

// The page and the worker. grower.js keeps its name: the page starts it with new URL('./grower.js', import.meta.url).
const common = { bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'eof', logLevel: 'warning' }
const plants = await splitPlants(root, { minify: true, legalComments: 'eof' }), grow = `studio/${plants.dir}`
await mkdir(join(out, grow)); for (const f of plants.files) await writeFile(join(out, grow, f.path), f.contents)
// 'three' is the WebGPU build here as in the dev server's import map. Without this the controls and exporters bring in the WebGL one as well.
const oneThree = { name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, a => b.resolve('three/webgpu', { resolveDir: a.resolveDir, kind: a.kind })) } }
const page = await build({ ...common, entryPoints: { main: join(root, 'studio/main.js') }, outdir: join(out, 'studio'), splitting: true, chunkNames: '[name]-[hash]', metafile: true, plugins: [oneThree, plants.page('./')] }) // chunks sit beside main.js, so ./grow-... means the same in all of them
await build({ ...common, entryPoints: { grower: join(root, 'studio/grower.js') }, outdir: join(out, 'studio'), plugins: [plants.worker('./')] })

// One script tag, no import map. GitHub Pages now and then fails a file: if the Studio does not start, reload once, then say so.
let html = await readFile(join(root, 'index.html'), 'utf8')
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')
// The worker's core, and the family the Studio opens with, are asked for at once instead of after the page's own script has run.
const opens = /start = \{ family: '(\w+)'/.exec(await readFile(join(root, 'studio/main.js'), 'utf8'))?.[1], early = f => `${grow}/${f}`
html = html.replace('</head>', `<link rel="modulepreload" href="${early('table.js')}">\n</head>`)
html = html.replace('<script type="module" src="studio/main.js"></script>', `<script type="module">
for (const f of ${JSON.stringify([early('core.js')])}.concat(location.hash.length > 1 ? [] : ${JSON.stringify((plants.chunkOf[opens] ?? []).map(early))})) fetch(f).then(r => r.arrayBuffer()).catch(() => {})
const tries = +(sessionStorage.getItem('astrobotany.tries') ?? 0)
import('./studio/main.js').then(() => sessionStorage.removeItem('astrobotany.tries')).catch(e => { console.error(e); if (tries < 1) { sessionStorage.setItem('astrobotany.tries', tries + 1); setTimeout(() => location.reload(), 1500) } else { sessionStorage.removeItem('astrobotany.tries'); document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 0 1rem;text-align:center;color:#eee">The Studio did not load. Please reload the page in a minute.</p>') } })
</script>`)
await writeFile(join(out, 'index.html'), html); await writeFile(join(out, '.nojekyll'), '')
await cp(join(root, 'trailer'), join(out, 'trailer'), { recursive: true, filter: f => !f.endsWith('.js') }); await build({ ...common, entryPoints: { director: join(root, 'trailer/director.js') }, outdir: join(out, 'trailer') }) // the trailer (docs/TRAILER.md), bundled like the Studio
await cp(join(root, 'gallery'), join(out, 'gallery'), { recursive: true }); await writeFile(join(out, 'gallery/index.html'), galleryPage()) // every picture, linked to its plant
await cp(join(root, 'grove'), join(out, 'grove'), { recursive: true, filter: f => !f.endsWith('.js') }); await writeFile(join(out, 'grove/index.html'), (await readFile(join(root, 'grove/index.html'), 'utf8')).replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')) // meshlets on and off; it grows its plants with the Studio's worker
await build({ ...common, entryPoints: { grove: join(root, 'grove/grove.js') }, outdir: join(out, 'grove'), plugins: [oneThree, plants.page('../studio/')] })
// Examples people can open from a phone, each bundled whole: they grow their plants on the page.
// studio/growers.js starts the worker that lies beside it. Bundled into a page of another folder, it has to look in studio/ for it.
const growerNextDoor = { name: 'grower-next-door', setup(b) { b.onLoad({ filter: /[\\/]studio[\\/]growers\.js$/ }, async ({ path }) => ({ contents: (await readFile(path, 'utf8')).replace("'./grower.js'", "'../studio/grower.js'"), loader: 'js' })) } }
for (const name of ['climb', 'impostors', 'play', 'fx', 'seeds', 'breed', 'cards', 'twins', 'bleed', 'magic', 'ninja', 'leaves', 'elements', 'ground', 'slice', 'pantry', 'cut', 'afflict', 'world', 'dimensions', 'holo', 'kitchen', 'gorge']) {
  const src = await readFile(join(root, `examples/${name}.html`), 'utf8'), code = /<script type="module">([\s\S]*?)<\/script>/.exec(src)[1]
  await build({ ...common, stdin: { contents: code.replace('../src/slice-worker.js', './slice-worker.js').replace('./kitchen/cook.js', './cook.js'), resolveDir: join(root, 'examples'), loader: 'js' }, ...(name === 'cut' ? { outdir: join(out, name), entryNames: name, chunkNames: 'part-[hash]', splitting: true } : { outfile: join(out, name, `${name}.js`) }), plugins: ['twins', 'pantry', 'kitchen'].includes(name) ? [oneThree, growerNextDoor, plants.page('../studio/')] : [oneThree] }) // twins grows its plants in the Studio's worker, a family at a time; cut fetches what lives in its jelly, and the pantry, only when asked
  await writeFile(join(out, name, 'index.html'), src.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '').replace(/<script type="module">[\s\S]*?<\/script>/, () => `<script type="module" src="${name}.js"></script>`))
  // An example with a folder of its own (examples/<name>/): its pictures, and its worker as a second file beside the page's script.
  if (name === 'slice') await build({ ...common, entryPoints: { 'slice-worker': join(root, 'src/slice-worker.js') }, outdir: join(out, name) }) // it cuts off the main thread; the page asks for it beside itself
  if (name === 'kitchen') await build({ ...common, entryPoints: { 'kitchen-worker': join(root, 'src/kitchen/worker.js') }, outdir: join(out, name) }) // the cook: the page itself carries no plant code
  const own = join(root, 'examples', name); if (existsSync(own)) { if (name !== 'pantry') await cp(own, join(out, name), { recursive: true, filter: f => !f.endsWith('.js') }); for (const w of (await readdir(own)).filter(f => f.endsWith('worker.js'))) await build({ ...common, entryPoints: [join(own, w)], outdir: join(out, name), plugins: w === 'pantry-worker.js' ? [plants.worker('../studio/')] : [] }) }
  if (name === 'kitchen') await build({ ...common, entryPoints: { cook: join(root, 'examples/kitchen/cook.js') }, outdir: join(out, name), plugins: [plants.worker('../studio/')] }) // the cook takes the Studio's plant code, a family at a time
  const own = join(root, 'examples', name); if (existsSync(own)) { await cp(own, join(out, name), { recursive: true, filter: f => !f.endsWith('.js') }); for (const w of (await readdir(own)).filter(f => f.endsWith('worker.js'))) await build({ ...common, entryPoints: [join(own, w)], outdir: join(out, name) }) }
}
await build({ ...common, entryPoints: { worker: join(root, 'src/seeds/worker.js') }, outdir: join(out, 'src/seeds') }) // where /seeds/ grows the plant while you water it
for (const to of ['elements/elements', 'examples/elements']) await cp(join(root, 'examples/elements'), join(out, to), { recursive: true }) // the pictures in the alien periodic table, for its page and for the Studio's Element panel
await cp(join(root, 'examples/pantry'), join(out, 'pantry/pantry'), { recursive: true }) // pictures of the things in it, at the path the page asks for

await build({ ...common, entryPoints: { worker: join(root, 'src/world/worker.js') }, outdir: join(out, 'world') }) // grows a world's plants beside the page; src/three/world.js asks for it as ../world/worker.js, which is this place on the site too
await build({ ...common, entryPoints: [join(root, 'src/ground/worker.js')], outfile: join(out, 'src/ground/worker.js') }) // bakes the ground example's textures; the page asks for it by this same path

// Every file a script asks for beside itself (its worker, a picture) must be on the site, or the page would open and never do anything.
const lost = []; for (const e of await readdir(out, { recursive: true, withFileTypes: true })) if (e.isFile() && /\.(js|html)$/.test(e.name)) {
  const f = join(e.parentPath ?? e.path, e.name); for (const [, , u] of (await readFile(f, 'utf8')).matchAll(/new URL\((["'`])(\.[^"'`$]+)\1, ?import\.meta\.url\)/g)) if (!existsSync(resolve(dirname(f), u))) lost.push(`${relative(out, f)} asks for ${u}`)
}
if (lost.length) throw new Error(`The site is missing files its pages ask for:\n${lost.join('\n')}`)

const statics = k => { const seen = new Set(), go = f => { if (!seen.has(f)) { seen.add(f); for (const i of page.metafile.outputs[f].imports) if (i.kind === 'import-statement' && !i.external) go(i.path) } }; go(k); return [...seen] }
if (process.env.SIZES) await writeFile(process.env.SIZES, JSON.stringify(page.metafile)) // the whole account, for a closer look
if (process.env.SIZES) for (const [what, meta] of [['page', page.metafile], ['worker', plants.coreMeta]]) { // SIZES=<file>: the largest files of the first download, in KB before gzip
  const by = {}, first = what === 'page' && statics(Object.keys(meta.outputs).find(k => k.endsWith('studio/main.js'))); for (const [k, o] of Object.entries(meta.outputs)) if (!first || first.includes(k)) for (const [f, i] of Object.entries(o.inputs)) by[f] = (by[f] ?? 0) + i.bytesInOutput / 1024
  console.log(`${what}: ${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 50).map(([f, v]) => `${f.replace(/^.*node_modules\//, '')} ${v.toFixed(0)}`).join(', ')}`)
}

const files = async d => (await readdir(d, { recursive: true, withFileTypes: true })).filter(e => e.isFile() && e.name.endsWith('.js')).length
const zip = async f => gzipSync(await readFile(join(out, f))).length / 1024, sum = a => a.reduce((s, x) => s + x, 0), kb = x => `${x.toFixed(0)} KB`
const main = sum(await Promise.all(statics(Object.keys(page.metafile.outputs).find(k => k.endsWith('studio/main.js'))).map(f => zip(relative(out, resolve(f)))))), table = await zip(early('table.js')), core = await zip(early('core.js')) + await zip('studio/grower.js')
const sizes = await Promise.all(plants.chunks.map(async c => sum(await Promise.all(c.map(f => zip(early(f))))))), first = sum(await Promise.all((plants.chunkOf[opens] ?? []).map(f => zip(early(f)))))
console.log(`site in ${relative(root, out)}: ${await files(out)} script files, gzipped: page ${kb(main)}, family table ${kb(table)}, worker ${kb(core)}, a family's code ${kb(Math.min(...sizes))} to ${kb(Math.max(...sizes))}; ${kb(main + table + core + first)} to the first plant`)
