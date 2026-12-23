#!/usr/bin/env node
// The gallery: every picture in studio/thumbs on one page, each a link that opens that plant in the Studio.
//   node tools/gallery.mjs     writes gallery/index.html. Run it after adding families, parts or pictures; tools/site.mjs also does.
// Plain links and one small script, so the page opens without loading three.js or the library.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FAMILIES, GROUPS, familiesFor } from '../src/index.js'
import { PART } from '../studio/parts.js'
import { encode } from '../studio/store.js'
import { partGenome } from './part-hosts.mjs'

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const pretty = s => s[0].toUpperCase() + s.slice(1).replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').toLowerCase()

export function galleryPage() {
  const drawn = JSON.parse(read('studio/thumbs/index.json')), posters = JSON.parse(read('studio/posters.json'))
  const groups = new Map([...FAMILIES.keys()].map(id => [id, []]))
  for (const g of GROUPS.values()) for (const id of familiesFor(g.id)) groups.get(id)?.push(g.id)
  const card = (name, href, label, find, tags, w, h) => `<a href="${esc(href)}" data-t="${tags}" data-f="${esc(find.toLowerCase())}"><img src="../studio/thumbs/${name}.webp" alt="" loading="lazy" decoding="async" width="${w}" height="${h}"><span>${esc(label)}</span></a>`

  const families = [], parts = []
  for (const name of drawn) {
    if (name.startsWith('family-')) {
      const f = FAMILIES.get(name.slice(7)); if (!f) continue
      const echo = f.echo && !f.echo.startsWith('nothing') ? f.echo : ''
      families.push([f.name, card(name, `../#family=${f.id}&seed=${posters[f.id] ?? f.poster ?? 25}`, f.name, `${f.name} ${f.id} ${echo}`, groups.get(f.id).join(' '), 216, 252)])
    } else {
      const [, k, ...rest] = name.split('-'), o = rest.join('-'); if (!PART[k]) continue
      parts.push([k, card(name, `../#g=${encode(partGenome(k, o))}`, pretty(o), `${pretty(o)} ${o} ${PART[k][0]}`, `part-${k}`, 144, 156)])
    }
  }
  families.sort((a, b) => a[0].localeCompare(b[0], 'en'))
  const option = (id, name, n) => `<option value="${id}">${esc(name)} (${n})</option>`
  const groupOptions = kind => [...GROUPS.values()].filter(g => g.kind === kind).map(g => option(g.id, g.name, familiesFor(g.id).length)).join('')
  const partOptions = Object.entries(PART).map(([k, [title]]) => option(`part-${k}`, title, parts.filter(p => p[0] === k).length)).join('')
  const partSections = Object.entries(PART).map(([k, [title]]) => `<section><h2>${esc(title)} <small></small></h2><div class="grid parts">\n${parts.filter(p => p[0] === k).map(p => p[1]).join('\n')}\n</div></section>`).join('\n')

  return `<!doctype html>
<!-- Written by tools/gallery.mjs. Change that file, not this one. -->
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Gallery · AstrobotanyJS</title>
<meta name="description" content="Every AstrobotanyJS plant family and part in pictures. Pick one to open it in the editor.">
<meta name="theme-color" content="#2b2622">
<link rel="stylesheet" href="gallery.css">
</head>
<body>
<header>
<div class="top"><h1>Gallery</h1><a class="open" href="../">Open the editor</a></div>
<form role="search">
<input id="q" type="search" placeholder="Search ${drawn.length.toLocaleString('en')} pictures" aria-label="Search pictures by name or Earth cousin" autocomplete="off" enterkeyhint="search">
<select id="show" aria-label="Show">
<option value="">Everything</option><option value="families">All families (${families.length})</option><option value="parts">All parts (${parts.length})</option>
<optgroup label="Like Earth plants">${groupOptions('earth')}</optgroup><optgroup label="Alien">${groupOptions('alien')}</optgroup><optgroup label="Parts">${partOptions}</optgroup>
</select>
</form>
</header>
<main>
<p id="none" role="status" hidden>No picture matches that. <button type="button" id="clear">Show everything</button></p>
<section><h2>Families <small></small></h2><div class="grid">
${families.map(f => f[1]).join('\n')}
</div></section>
${partSections}
</main>
<script src="gallery.js"></script>
</body>
</html>
`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(new URL('gallery/', root), { recursive: true })
  const html = galleryPage(); writeFileSync(new URL('gallery/index.html', root), html)
  console.log(`gallery/index.html: ${html.split('<img ').length - 1} pictures, ${(html.length / 1024).toFixed(0)} KB`)
}
