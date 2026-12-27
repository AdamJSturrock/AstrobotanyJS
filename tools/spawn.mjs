#!/usr/bin/env node
// Builds the Astrobotany mod for games on spawn.co: npm run build:spawn, or node tools/spawn.mjs [folder] [--cdn] [--no-sheets]
//   folder        where the mod goes, dist/spawn/astrobotany by default; mods/astrobotany of a Spawn game's folder also works
//   --cdn         the menu's pictures by the address Spawn gives an uploaded file (cdn/value.<sha256>.webp) instead of files in the mod
//   --no-sheets   leave the pictures out: each card shows the plant's colours
//   --chrome      path to Chrome, which draws the picture sheets (or CHROME_PATH)
// The generator and the list of families come from src/, the menu, material and collision from plugins/spawn/mod, so a family added
// to the library is in the next build with nothing to change here. See docs/SPAWN.md.
// The layout of the mod and of catalog.js is adapted from ProcThreeTree's scripts/spawn.js (MIT; see THIRD_PARTY.md).
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve as path } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { FAMILIES, HABITATS, grow, resolve } from '../src/index.js'
import { PALETTES } from '../src/core/palette.js'
import { LEAF_SUBTYPES, tagsOf } from '../src/earth/index.js'
import { COLOURS, formsOf, numberOf } from '../plugins/spawn/generator.js'

const root = path(dirname(fileURLToPath(import.meta.url)), '..'), plugin = join(root, 'plugins/spawn'), thumbs = join(root, 'studio/thumbs')
/** The menu's picture sheets: CELLS to a sheet, COLUMNS across, each cell the shape of a family's thumbnail (6 : 7). */
export const COLUMNS = 12, CELLS = 144, CELL = [144, 168]
const HOME = 'mods/astrobotany/'

/** Everything the menu knows of every family, in the library's order. forms: ask the generator whether a family's choices change it. */
export function rowsOf({ forms = true } = {}) {
  const posters = JSON.parse(readFileSync(join(root, 'studio/posters.json'))), dull = new Set('and the of a an in with to for from that or on its their by at as is are some many other others like nothing'.split(' ')), seen = new Map()
  return [...FAMILIES.values()].map((f, i) => {
    const seed = posters[f.id] ?? f.poster ?? 25, id = numberOf(f.id), g = resolve({ family: f.id, seed })
    if (seen.has(id)) throw new Error(`tools/spawn.mjs: ${f.id} and ${seen.get(id)} have the same number. Give one another id.`)
    if (seed > 65535) throw new Error(`tools/spawn.mjs: ${f.id}: a Spawn seed goes up to 65535`)
    seen.set(id, f.id)
    let own = formsOf(f)?.options ?? []
    // Some families name a choice they do not draw (a tree with a build of its own): no Form for those.
    if (own.length && forms && f.build) { const [a, b] = own.map(v => grow({ family: f.id, seed, [formsOf(f).key]: v }, { detail: 0.05 })); if (a.count === b.count && a.position.every((v, k) => v === b.position[k])) own = [] }
    const tags = tagsOf(f.id).map(t => LEAF_SUBTYPES.get(t)).filter(Boolean), said = [f.name, f.id, f.echo, ...(f.nouns ?? []), HABITATS[f.habitat], ...tags.flatMap(t => [t.name, ...(t.keywords ?? []), ...(t.examples ?? []), t.group?.name])]
    const words = [...new Set(said.join(' ').toLowerCase().replace(/['’]s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !dull.has(w)))]
    const pal = typeof g.palette === 'string' ? PALETTES[g.palette] : g.palette
    return { i, id, family: f.id, name: f.name, echo: f.echo ?? '', habitat: HABITATS[f.habitat] ?? 'Others', height: g.height, seed, forms: own, hues: [pal.base, pal.disc].map(c => c.slice(1)), words }
  })
}

/** catalog.js: a compact list the menu opens up. */
export function catalogText(rows, sheets) {
  const habitats = [...new Set([...Object.values(HABITATS), ...rows.map(r => r.habitat)])].filter(h => rows.some(r => r.habitat === h)), clean = s => String(s).replace(/[|\n`$\\]/g, ' ')
  const lines = rows.map(r => [r.id, r.name, r.echo, habitats.indexOf(r.habitat), r.height, r.seed, r.forms.join(' '), r.hues.join(' '), r.words.join(' ')].map(clean).join('|'))
  return `// The library's list: number, name, what it answers to on Earth, habitat, height in meters, the seed of its picture, forms, its colours, words to find it by.
// Built by tools/spawn.mjs of AstrobotanyJS. Do not edit it here.
export const COLUMNS = ${COLUMNS}, CELLS = ${CELLS};
export const sheets = ${JSON.stringify(sheets)};
export const habitats = ${JSON.stringify(habitats)};
export const colours = ${JSON.stringify(COLOURS)};
const text = \`${lines.join('\n')}\`;
export const catalog = text.split("\\n").map((line, i) => { const [id, name, echo, habitat, height, seed, forms, hues, find] = line.split("|"); return { i, id: +id, name, echo, habitat: habitats[+habitat], height: +height, seed: +seed, forms: forms ? forms.split(" ") : [], hues: hues.split(" "), find }; });
`
}

/** The families' thumbnails, CELLS to a sheet, drawn by Chrome: [Buffer of webp]. A family with no picture yet leaves its cell clear. */
async function sheetsOf(rows, chrome) {
  const { chromium } = await import('playwright-core'), at = chrome ?? process.env.CHROME_PATH ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync)
  const browser = await chromium.launch({ ...(at ? { executablePath: at } : { channel: 'chrome' }), args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] }), out = []
  try {
    const page = await browser.newPage()
    for (let s = 0; s * CELLS < rows.length; s++) {
      const cells = rows.slice(s * CELLS, (s + 1) * CELLS).map(r => { const f = join(thumbs, `family-${r.family}.webp`); return existsSync(f) ? readFileSync(f).toString('base64') : null })
      const made = await page.evaluate(async ({ cells, COLUMNS, CELLS, CELL: [w, h] }) => {
        const c = new OffscreenCanvas(COLUMNS * w, CELLS / COLUMNS * h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'
        await Promise.all(cells.map(async (b, i) => { if (!b) return; const im = await createImageBitmap(await (await fetch('data:image/webp;base64,' + b)).blob()); g.drawImage(im, i % COLUMNS * w, Math.floor(i / COLUMNS) * h, w, h) }))
        const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.8 })).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t)
      }, { cells, COLUMNS, CELLS, CELL })
      out.push(Buffer.from(made, 'base64'))
    }
  } finally { await browser.close() }
  return out
}
const address = (bytes, ext) => `value.${createHash('sha256').update(bytes).digest('hex')}.${ext}`

/** buildSpawn({ out, cdn, sheets, chrome, forms }) -> { out, rows, files: { name: bytes } } */
export async function buildSpawn({ out = join(root, 'dist/spawn/astrobotany'), cdn = false, sheets = true, chrome, forms = true } = {}) {
  // Only what a build writes is cleared: the folder may be inside someone's game.
  mkdirSync(out, { recursive: true }); rmSync(join(out, 'sheets'), { recursive: true, force: true })
  await build({ absWorkingDir: root, entryPoints: [join(plugin, 'generator.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: join(out, 'generator.js'), logLevel: 'error', legalComments: 'none' })
  const rows = rowsOf({ forms }), missing = rows.filter(r => !existsSync(join(thumbs, `family-${r.family}.webp`))).map(r => r.family)
  const count = rows.length.toLocaleString('en'), example = rows.find(r => r.family === 'netwood')?.id ?? rows[0].id, names = [], pictures = {}
  if (sheets) {
    try {
      const made = await sheetsOf(rows, chrome)
      if (!cdn) mkdirSync(join(out, 'sheets'), { recursive: true })
      made.forEach((b, i) => { const name = address(b, 'webp'); pictures[name] = b; if (cdn) names.push(`cdn/${name}`); else { writeFileSync(join(out, 'sheets', `${i}.webp`), b); names.push(`${HOME}sheets/${i}.webp`) } })
    } catch (e) { console.warn(`No picture sheets (${e.message.split('\n')[0]}). The menu's cards show each plant's colours instead.`) }
  }
  const cover = readFileSync(join(root, 'docs/media/hero.jpg')), coverName = address(cover, 'jpg'); pictures[coverName] = cover
  if (cdn) { // what to put on Spawn's servers first, under the names Spawn gives them: a file's name there is its own checksum
    const side = `${out}-pictures`; rmSync(side, { recursive: true, force: true }); mkdirSync(side, { recursive: true }); for (const [n, b] of Object.entries(pictures)) writeFileSync(join(side, n), b)
  }
  for (const file of readdirSync(join(plugin, 'mod'))) {
    if (!/\.(md|json)$/.test(file)) { copyFileSync(join(plugin, 'mod', file), join(out, file)); continue }
    let text = readFileSync(join(plugin, 'mod', file), 'utf8').replaceAll('COUNT', count).replaceAll('EXAMPLE', example)
    if (file === 'mod.json' && cdn) text = JSON.stringify({ ...JSON.parse(text), pictures: [`cdn/${coverName}`] }, null, 2) + '\n'
    writeFileSync(join(out, file), text)
  }
  writeFileSync(join(out, 'catalog.js'), catalogText(rows, names))
  writeFileSync(join(out, 'models.md'), `# Astrobotany models\n\nPut the number in a thing's \`mods/astrobotany/tree: { model, variant, colour, seed }\`. \`variant\` 0 is what the seed gives, 1 and up the forms in order. \`colour\` 0 is its own, then: ${COLOURS.slice(1).map((c, i) => `${i + 1} ${c}`).join(', ')}.\n\n| Plant | Number | Habitat | Height | Seed of its picture | Forms |\n|---|---|---|---|---|---|\n${rows.map(r => `| ${r.name} | ${r.id} | ${r.habitat} | ${r.height} m | ${r.seed} | ${r.forms.join(', ')} |`).join('\n')}\n`)
  writeFileSync(join(out, 'LICENSE'), `${readFileSync(join(root, 'LICENSE'), 'utf8').trim()}\n\n${'-'.repeat(72)}\n\nThird-party code\n\n${readFileSync(join(root, 'THIRD_PARTY.md'), 'utf8').trim()}\n`)
  return { out, rows, missing, sheets: names, pictures: cdn ? `${out}-pictures` : null }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), at = args.indexOf('--chrome'), chrome = at >= 0 ? args.splice(at, 2)[1] : undefined, folder = args.find(a => !a.startsWith('--'))
  const made = await buildSpawn({ ...(folder ? { out: path(folder) } : {}), cdn: args.includes('--cdn'), sheets: !args.includes('--no-sheets'), chrome })
  console.log(`${made.rows.length} kinds of plant, ${made.sheets.length} picture sheets -> ${made.out}${made.pictures ? `\nUpload these to Spawn first: ${made.pictures}` : ''}`)
  if (made.missing.length) console.log(`No thumbnail yet, so their cards show colours only: ${made.missing.join(', ')}`)
}
