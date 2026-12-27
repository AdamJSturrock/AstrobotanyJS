// Writes docs/EXPORTS.md from the switchboard: node tools/exports-table.mjs. test/exports-matrix.test.mjs fails when it is out of date
// or when a file does not hold what the table says.
import { writeFileSync } from 'node:fs'
import { carriedBy, FEATURES, FORMAT_NAMES, FORMATS } from '../src/index.js'
import { GROUPS } from '../src/features.js'

const WORD = { full: 'yes', baked: 'baked', data: 'data', no: 'no' }
/** The whole page as text. */
export function page() {
  const list = [...FEATURES.values()], notes = [], cell = (f, k) => { const { how, why } = carriedBy(f.id, k); if (!why) return WORD[how]; const line = `${why[0].toUpperCase()}${why.slice(1)}.`; let i = notes.indexOf(line); if (i < 0) i = notes.push(line) - 1; return `${WORD[how]} (${i + 1})` }
  const rows = Object.entries(GROUPS).flatMap(([g, name]) => { const own = list.filter(f => f.group === g); return own.length ? [`| **${name}** ${'| '.repeat(FORMATS.length)}|`, ...own.map(f => `| ${f.name} (\`${f.id}\`) | ${FORMATS.map(k => cell(f, k)).join(' | ')} |`)] : [] })
  return `# What comes with a plant into which file

[← README](../README.md) · [All docs](README.md)

Made by \`node tools/exports-table.mjs\` from \`src/features.js\`; do not edit it by hand. \`test/exports-matrix.test.mjs\` exports sample plants with every feature on and off in every format, reads the files back (three.js's GLTFLoader, FBXLoader, OBJLoader, USDZLoader, PLYLoader and STLLoader) and checks each word below.

- **yes**: the file holds it as itself.
- **baked**: turned into something the format has.
- **data**: in \`plant.json\` (in GLB and glTF also in the file's own extras), for your game to act on.
- **no**: that format cannot hold it. Switching it on changes nothing in the file.

| Feature | ${FORMATS.map(k => FORMAT_NAMES[k]).join(' | ')} |
| --- | ${FORMATS.map(() => '---').join(' | ')} |
${rows.join('\n')}

${notes.map((n, i) => `${i + 1}. ${n}`).join('\n')}

**Not tested in the real programs.** The files are read back with three.js only. Nobody has yet opened them in Unity, Unreal, Godot or Blender for this table, and the scripts in the engine kits (particles, pickable parts, far-away pictures) were written from those engines' documentation and have not been run. Tell us what you find.

## The switches

One object, read by \`createPlant\`, \`createField\`, \`createLOD\` and every exporter. A switch you leave out keeps what that call does without it.

\`\`\`js
const file = await exportGLB({ family: 'sporecannon', seed: 3 }, { features: { bones: true, effects: true, harvest: true, glow: false } })
\`\`\`

| Switch | What it is | At first | Rough cost |
| --- | --- | --- | --- |
${list.map(f => `| \`${f.id}\` | ${f.name}. ${f.about}${f.needs.length ? ` (needs \`${f.needs.join('`, `')}\`)` : ''} | ${f.default ? 'on' : 'off'} | ${[f.cost.triangles ? `about ${Math.round(f.cost.triangles * 100)}% more triangles in all` : '', f.cost.textures ? `${f.cost.textures} texture${f.cost.textures > 1 ? 's' : ''}` : '', f.cost.draws ? `up to ${f.cost.draws} more draw call${f.cost.draws > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') || 'none'} |`).join('\n')}

A switch may carry options in place of \`true\`: \`harvest: { most: 24 }\` (at most this many parts), \`litter: { size: 1024, age: 0.4 }\` (pixels a side, and 0 just fallen to 1 rotten), \`effects: { most: 160, points: 8 }\` (particles in the air, points for each release), \`grow: { seconds: 5 }\`, \`open: { seconds: 2.5 }\`, \`impostor: { tile: 256 }\` (pixels a view), \`behaviours: { spit: true, hide: null }\` (as \`traitsOf\`).

When a switch needs a file beside the model, the download is a zip: look at \`blob.type\`.

For a link: \`packFeatures({ effects: true, glow: false })\` gives \`-glow,effects\`, and \`readFeatures(text)\` reads it back.

## plant.json

Metres, seconds and radians, right-handed, +Y up, the foot at the origin: glTF's own axes. Colours are linear RGB. In GLB and glTF the same object is \`extras.astrobotany\` on the plant's root node.

| Field | What it holds |
| --- | --- |
| \`format\`, \`version\` | \`"astrobotany-plant"\`, 1 |
| \`name\`, \`latin\`, \`family\`, \`seed\`, \`height\`, \`reach\` | which plant this is, and how big |
| \`bones\`, \`clips\` | how many bones the file has, and the names of its clips: \`Loop\` or \`Wind\`, \`Grow\`, \`Open\`, \`Touch\` |
| \`features\` | the switches that added something |
| \`effects.wind\` | how fast a breeze carries things here, m/s |
| \`effects.releases[]\` | \`{ id, kind, name, amount 0..1, season: [flush, bloom, spore, dormant], when, stock, refill, does, particles }\`: what it gives off, when, and what that does to whoever meets it (\`seed\`, \`heal\`, \`poison\`, \`burn\` ...) |
| \`...particles[]\` | \`{ shape, count, rate (a second), life, size and sizeEnd (radius), speed, spread (degrees), fall (steady settling speed, below 0 it rises), drag, swirl, wind, alpha, glow, rest, burst, tint: [r, g, b, how much] }\`, for the whole plant: share \`rate\` among the points of its release |
| \`effects.emitters[]\` | \`{ name, release, kind, at, dir, radius, colour }\`, and with a skeleton \`bone\` and \`local\`, the place in that bone's own space. In GLB, glTF and FBX an empty node of that name stands there too, on its bone, looking along +Z |
| \`behaviours\` | \`{ temper, tool, health, regrow, traits: [{ name, reach, ... }] }\`, as \`traitsOf\` |
| \`harvest[]\` | \`{ id, node, kind, name, at, axis, centre, radius, yield, luck, regrow }\`: \`node\` is the object of that name in the model, whose own origin is where it is attached |
| \`colliders[]\` | capsules, in USDZ, PLY and STL downloads. GLB and glTF keep them in \`extras.colliders\`, the others in \`colliders.json\` |

## Fallen leaves

\`<name>_litter-colour.png\`, \`-normal\`, \`-roughness\`, \`-height\`, \`-occlusion\` and \`-glow\` are one seamless square of ground covered with this plant's own leaves. Lay them on your terrain under the plant. A plant without leaves has no such switch.

## Far-away pictures

\`<name>_far_colour.png\` (with a cut-out), \`<name>_far_normal.png\` (which way each spot faces, in the plant's own axes) and \`<name>_far_glow.png\` show the plant from eight sides, four across and two down. \`<name>_far.json\` gives the size of a view in metres, its centre and the direction of each. Draw a card of that size that turns about the vertical to the camera, with the view nearest to it. In three.js use \`createImpostor\`, which keeps depth and blends 64 views.
`
}
if (process.argv[1]?.endsWith('exports-table.mjs')) { writeFileSync(new URL('../docs/EXPORTS.md', import.meta.url), page()); console.log('docs/EXPORTS.md written') }
