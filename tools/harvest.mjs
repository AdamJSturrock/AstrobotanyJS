#!/usr/bin/env node
// What every plant bears, as a table for people: node tools/harvest.mjs [--out docs/HARVEST.md]
// Read from src/parts/harvest-table.js alone, so it takes a second and grows nothing. A match that nobody chose, or that sits oddly with
// where the plant lives, is marked, to be put right by hand in that file (BY_ID) or by the family itself (defineFamily({ bears })).
import { writeFileSync } from 'node:fs'
import { editionOf, FAMILIES, HABITATS } from '../src/index.js'
import { bearsOf, bestCut } from '../src/parts/harvest-table.js'
const at = process.argv.indexOf('--out'), out = at > 0 ? process.argv[at + 1] : 'docs/HARVEST.md', all = [...FAMILIES.values()].filter(f => f.habitat !== 'larder').map(f => ({ f, echo: editionOf(f).echo, b: bearsOf(f.id, 2) }))
const count = key => { const c = {}; for (const e of all) { const k = key(e); c[k] = (c[k] ?? 0) + 1 } return Object.entries(c).sort((a, b) => b[1] - a[1]) }, table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
/** Why a match may be wrong, or ''. */
export const doubt = ({ f, b }) => b.from === 'hand' || b.from === 'itself' ? '' : b.from === 'habitat' ? 'only its habitat says so' : f.habitat === 'reef' && ['nut', 'cone', 'grain'].includes(b.group) ? 'a reef plant with a land fruit' : f.habitat === 'rot' && ['fruit', 'nut', 'grain'].includes(b.group) ? 'a fungus with a fruit' : f.habitat === 'stone' && !['crystals'].includes(b.group) ? 'a stone that does not bear crystals' : ''
const weak = all.filter(e => doubt(e)), larder = [...FAMILIES.values()].filter(f => f.habitat === 'larder'), veg = larder.filter(f => f.group === 'vegetable').length
const text = `# What every plant bears

[Back to the README](../README.md)

Made by \`node tools/harvest.mjs\` from src/parts/harvest-table.js: do not edit by hand. ${all.length} families, and the larder's ${larder.length - veg} fruit and ${veg} vegetables besides.
A plant that was drawn again is listed as it grows now; its first edition bears what it always did. Everybody has a way to make more of itself; not everybody has a fruit. ${all.filter(e => e.b.fruitless).length} families bear none and carry spores, eggs, polyps, cuttings or crystals instead.

${table(['Class', 'Families'], count(e => e.b.group))}

Seeds inside: ${count(e => e.b.fruitless ? 'not a seed plant' : e.b.seeds === 'none' ? 'seedless' : e.b.seeds).map(([k, v]) => `${k} ${v}`).join(', ')}.
${all.filter(e => e.b.own).length} families show their fruit on the plant by default: that very fruit is measured, picked and cut. The others show theirs with \`bearing\`.

## To look at again

${weak.length ? table(['Family', 'Bears', 'Why'], weak.map(e => [e.f.id, e.b.noun, doubt(e)])) : 'Nothing: every match was chosen by hand, by the family, or by its botanical tag, and sits well with its habitat.'}

${Object.entries(HABITATS).map(([h, name]) => [name, all.filter(e => e.f.habitat === h)]).filter(([, l]) => l.length).map(([name, l]) => `## ${name}\n\n${table(['Family', 'Answers to', 'Bears', 'Inside', 'Seeds', 'Best cut', 'Chosen by'], l.map(({ f, b, echo }) => [f.id, echo ?? '', `${b.noun} (${b.what})`, b.inside, b.seeds === 'none' ? b.fruitless ? '' : `none: ${b.spreads.toLowerCase()}` : b.seeds, bestCut(b.inside), b.own ? 'hand, on the plant' : b.from]))}`).join('\n\n')}
`
writeFileSync(out, text); console.log(`${out}: ${all.length} families, ${weak.length} to look at again`); console.log(count(e => e.b.group).map(([k, v]) => `${k} ${v}`).join(', '))
