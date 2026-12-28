// The Studio's plant code in pieces, for the built site (tools/site.mjs). Whole, it is 4.4 MB, and a phone showing one plant needs
// about a tenth of it. Nothing in src/ knows about this: node, bundlers and the dev server go on importing everything.
//
//   studio/grow-<hash>/table.js   what every family is (names, genes, words; no code), for the page and the workers
//   studio/grow-<hash>/words.js   what each family looks like, in a sentence or two: a third of the table, and no plant needs it to be drawn first.
//                                 For the families no seed lands on unasked (`late`) also what they answer to on Earth (echo), by the same rules
//   studio/grow-<hash>/core.js    what every plant uses, and studio/load-split.js, which fetches the rest
//   studio/grow-<hash>/<file>.js  the code of the families in src/families/<file>.js, and chunks they share
//
// 1. The library runs once here, whole, with a note after every module of what it added to the registries. That gives the table,
//    which file each family and part comes from, and every name two files give to different things: the last one wins, as always.
// 2. The core is whatever load-split.js reaches once src/families/index.js only fills in the table, and small helpers many files use.
// 3. Each family file is an entry of its own. What it imports from the core comes from core.js, so nothing is there twice.
// 5. A family's description chooses some of its colours, leaves and blood, so it may be late but never missing: in the worker, reading
//    one that is not here fetches its family's code, which has it; the page is told it with the plant, and whatever the page fetches
//    later (panels, the knife, search) brings words.js along. Pages in one piece have it from the start.
// 4. The page gets the table and none of the code that grows plants: grow() and the parts are stand-ins there.
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { build } from 'esbuild'

const REGISTRIES = { FORMS: 'src/core/skeleton.js', STEMS: 'src/parts/stems.js', COVERS: 'src/parts/covers.js', GROWTHS: 'src/parts/growths.js', ROOTS: 'src/parts/roots.js', ORGANS: 'src/parts/organs.js', FAMILIES: 'src/families/registry.js', REMADE: 'src/families/editions.js' }
/** Core code imports these for effect only. What they register is fetched like any family, so in the core they are empty. */
const LEFT_OUT = f => /^src\/families\/(?!index|registry|editions)/.test(f) || f === 'src/parts/colony.js'
/** Files of nothing but functions that few plants call: in the core each function asks for its file. */
const ON_CALL = ['src/parts/fruits-berry.js', 'src/parts/fruits-exotic.js', 'src/parts/fruits-orchard.js', 'src/parts/fruits-tropical.js', 'src/afflict/bake.js', 'src/parts/harvest-call.js', 'src/saw.js', 'src/parts/element-soak.js', 'src/leaf/call.js', 'src/kitchen/cook.js']
const ANGULAR = 'src/parts/angular.js', js = JSON.stringify
const quiet = { bundle: true, format: 'esm', target: 'es2022', write: false, metafile: true, logLevel: 'warning' }

/** Runs the whole library and reports what is in it. */
async function look(root) {
  const at = p => relative(root, p).replaceAll('\\', '/')
  const whole = await build({ ...quiet, absWorkingDir: root, entryPoints: { index: join(root, 'src/index.js'), ...Object.fromEntries(ON_CALL.map((f, i) => [`call${i}`, join(root, f)])) }, outdir: 'x' }), inputs = whole.metafile.inputs, files = Object.keys(inputs)
  const traced = await build({
    ...quiet, absWorkingDir: root, platform: 'node', outdir: 'x', metafile: false,
    stdin: { resolveDir: root, contents: `import './src/index.js'\n${files.map((f, i) => `import * as m${i} from './${f}'`).join('\n')}\nexport default { ${files.map((f, i) => `${js(f)}: m${i}`)} }` },
    plugins: [{ name: 'trace', setup(b) { b.onLoad({ filter: /[\\/]src[\\/].*\.js$/ }, async a => { const f = at(a.path), own = Object.keys(REGISTRIES).filter(k => REGISTRIES[k] === f); return { contents: `${await readFile(a.path, 'utf8')}\n;${own.map(k => `globalThis.__split.has(${js(k)}, ${k});`).join('')}globalThis.__split.done(${js(f)})`, loader: 'js' } }) } }],
  })
  const regs = {}, seen = {}, writers = {} // writers: registry -> name -> the files that set it, in order
  globalThis.__split = {
    has(k, r) { regs[k] = r; seen[k] = new Map(); writers[k] = {} },
    done(f) { for (const k in regs) for (const [n, v] of regs[k] instanceof Map ? regs[k] : Object.entries(regs[k])) if (seen[k].get(n) !== v) { seen[k].set(n, v); if (f !== ANGULAR) (writers[k][n] ??= []).push(f) } },
  }
  const dir = await mkdtemp(join(tmpdir(), 'split-'))
  try { await writeFile(join(dir, 'whole.mjs'), traced.outputFiles[0].contents); return { files, inputs, regs, writers, modules: (await import(pathToFileURL(join(dir, 'whole.mjs')))).default } }
  finally { delete globalThis.__split; await rm(dir, { recursive: true, force: true }) }
}

/** Data as it goes over the wire. Anything JSON would change stops the build. */
const plain = (x, what) => { const s = js(x); if (!isDeepStrictEqual(JSON.parse(s), x)) throw new Error(`tools/split.mjs: ${what} is not plain data`); return s }
const parse = json => `JSON.parse(${js(json)})`

const tagData = async a => { const t = await import(pathToFileURL(a.path).href); return { loader: 'js', contents: Object.entries(t).map(([n, v]) => `export const ${n} = /* @__PURE__ */ ${v instanceof Set ? `new Set(${js([...v])})` : `JSON.parse(${js(JSON.stringify(v))})`}`).join('\n') } }

/** splitPlants(root, common) -> { files: [{ path, contents }], dir, page: an esbuild plugin for pages, report } */
export async function splitPlants(root, common = {}) {
  const { files, inputs, regs, writers, modules } = await look(root), abs = f => join(root, f), at = p => relative(root, p).replaceAll('\\', '/')
  const reach = (from, into = new Set()) => { if (!into.has(from)) { into.add(from); for (const i of inputs[from]?.imports ?? []) if (inputs[i.path]) reach(i.path, into) } return into }
  const last = a => a[a.length - 1]

  // The table in place of the family files.
  const missFile = abs('studio/load-miss.js'), wordsFile = abs('studio/load-words.js'), index = (build, whole) => `export * from './registry.js'
import { FAMILIES, GENES } from './registry.js'
import { OWN, REMADE } from './editions.js'
import { TABLE } from 'split:table'
${build ? `import { lack } from ${js(missFile)}` : `const lack = () => { throw new Error('Plants grow in the worker') }`}
${whole ? `import { ABOUT } from 'split:words'` : ''}
export const said = new Map(${whole ? 'ABOUT.map(([id, ...w]) => [id, w])' : ''}), early = new Set() // descriptions that have come, [about, echo]; families asked for theirs before it had
const later = (f, k, i, at) => Object.defineProperty(f, k, { enumerable: true, configurable: true, get: () => ${build ? 'lack(at)' : `said.get(f.id)?.[i] ?? (early.add(f.id), '')`} }), late = (f, at) => { later(f, 'about', 0, at); if (f.late && !('echo' in f)) later(f, 'echo', 1, at); return f }
// What a drawing with a name of its own has in common with the plant it was drawn on is only in the table once.
const full = f => { const old = f.was && FAMILIES.get(f.was); if (old) for (const k of Object.keys(old)) if (!(k in f) && k !== 'about' && k !== 'echo' && !OWN.has(k)) f[k] = old[k]; return f }
for (const [f, at] of TABLE.families) FAMILIES.set(f.id, at < 0 ? full(f) : late(full({ ...f, build: () => lack(at) }), at))
for (const [id, f, at] of TABLE.remade) REMADE.set(id, { ...f, build: () => lack(at) })
Object.assign(GENES, TABLE.genes)
${build ? '' : `import { FORMS } from '../core/skeleton.js'
for (const n of ${js(Object.keys(regs.FORMS))}) FORMS[n] ??= lack // hybrids ask which forms there are`}`
  const table = build => ({ name: 'table', setup(b) {
    b.onResolve({ filter: /^split:(table|core|words)$/ }, a => ({ path: a.path === 'split:table' ? table.at : a.path === 'split:words' ? './words.js' : core.at, external: true }))
    b.onLoad({ filter: /[\\/]src[\\/]families[\\/]index\.js$/ }, () => ({ contents: index(build), loader: 'js' }))
  } }), core = { at: './core.js' }; table.at = './table.js'
  const lean = number => ({ name: 'lean', setup(b) { // the core without what is fetched later
    b.onLoad({ filter: /[\\/]src[\\/].*\.js$/ }, a => {
      const f = at(a.path); if (LEFT_OUT(f)) return { contents: '', loader: 'js' }; if (!ON_CALL.includes(f)) return
      const names = Object.keys(modules[f]); for (const n of names) if (typeof modules[f][n] !== 'function') throw new Error(`tools/split.mjs: ${n} of ${f} is not a function`)
      return { loader: 'js', contents: `import { called, lack } from ${js(missFile)}\n${names.map(n => `export const ${n} = (...a) => (called.get(${number?.get(f) ?? 0}) ?? lack(${number?.get(f) ?? 0})).${n}(...a)`).join('\n')}` }
    })
  } })

  // What the core holds.
  const split = { ...quiet, ...common, absWorkingDir: root, write: false, metafile: true, outdir: 'x' }, coreFile = abs('studio/load-split.js')
  const first = await build({ ...split, entryPoints: [coreFile], plugins: [table(true), lean()] }), inCore = new Set(Object.keys(first.metafile.inputs).filter(f => f.startsWith('src/') && !LEFT_OUT(f) && !ON_CALL.includes(f)))

  // The files fetched later: those that define a family the core does not have. A part comes with the smallest of them that has it.
  const ids = [...regs.FAMILIES.keys()], homeOf = id => last(writers.FAMILIES[id]), again = [...regs.REMADE.keys()].map(id => [id, last(writers.REMADE[id])]), entries = [...new Set([...ids.map(homeOf), ...again.map(a => a[1])]), ...ON_CALL], number = new Map(entries.map((f, i) => [f, i]))
  const reached = new Map(entries.map(f => [f, reach(f)])), parts = {}
  const small = files.filter(f => !inCore.has(f) && inputs[f].bytes < 12000 && !entries.includes(f) && !Object.values(writers).some(w => Object.values(w).some(a => a.includes(f))) && entries.filter(e => reached.get(e).has(f)).length > 4)
  for (const f of small) if ([...reach(f)].every(g => inCore.has(g) || small.includes(g))) inCore.add(f)
  for (const k in REGISTRIES) if (k !== 'FAMILIES' && k !== 'REMADE') for (const n in writers[k]) {
    const from = last(writers[k][n]); if (inCore.has(from)) continue
    const holder = entries.filter(f => reached.get(f).has(from)).sort((a, b) => reached.get(a).size - reached.get(b).size)[0]
    if (!holder) throw new Error(`tools/split.mjs: ${k}.${n} comes from ${from}, which no family file imports`)
    ;(parts[k] ??= {})[n] = number.get(holder)
  }
  // Two files, one name: the last one loaded wins when everything is loaded in order. Here files come in any order, so the others put back what they found.
  const losers = {}
  for (const k in writers) for (const n in writers[k]) for (const f of new Set(writers[k][n])) if (f !== last(writers[k][n]) && f !== REGISTRIES[k]) { if (inCore.has(f) && inCore.has(last(writers[k][n]))) continue; (losers[f] ??= []).push([k, n]) }

  // The other files, with what they take from the core imported from core.js under one name per export.
  const short = f => 'm' + files.indexOf(f), taken = new Set()
  const fromCore = (text, file) => text.replace(/^import\s+(?:(\{[^}]*\})\s*from\s*)?'(\.[^']+)'[ \t]*;?/gm, (all, names, path) => {
    const f = at(join(file, '..', path)); if (!inCore.has(f)) return all
    return names ? `import { ${names.slice(1, -1).split(',').map(n => n.trim()).filter(Boolean).map(n => { const [from, to = from] = n.split(/\s+as\s+/); taken.add(`${short(f)}$${from}`); return `${short(f)}$${from} as ${to}` }).join(', ')} } from 'split:core'` : ''
  })
  const later = { name: 'later', setup(b) {
    b.onResolve({ filter: /^split:core$/ }, () => ({ path: core.at, external: true, sideEffects: false }))
    b.onResolve({ filter: /^\.\.?\// }, a => { if (a.kind !== 'entry-point' && inCore.has(at(join(a.resolveDir, a.path)))) throw new Error(`tools/split.mjs: ${at(a.importer)} imports ${a.path} in a way it cannot follow`) })
    // The tags of every family as plain data: the file itself collects them from the files that build the plants, and would bring those along.
    b.onLoad({ filter: /[\\/]src[\\/]earth[\\/]tags\.js$/ }, tagData)
    b.onLoad({ filter: /[\\/]src[\\/].*\.js$/ }, async a => {
      let text = await readFile(a.path, 'utf8'); const lost = losers[at(a.path)]
      if (lost) {
        const get = ([k, n]) => k === 'FAMILIES' ? `__${k}.get(${js(n)})` : `__${k}[${js(n)}]`, set = ([k, n], v) => k === 'FAMILIES' ? `__${k}.set(${js(n)}, ${v})` : `__${k}[${js(n)}] = ${v}`
        const regsHere = [...new Set(lost.map(l => l[0]))], back = p => { const r = relative(join(a.path, '..'), abs(p)).replaceAll('\\', '/'); return r.startsWith('.') ? r : './' + r }
        text = `${regsHere.map(k => `import { ${k} as __${k} } from '${back(REGISTRIES[k])}'`).join('\n')}\nconst __was = [${lost.map(get)}]\n${text}\n;${lost.map((l, i) => set(l, `__was[${i}]`)).join(';')}`
      }
      return { contents: fromCore(text, a.path), loader: 'js' }
    })
  } }
  const rest = await build({ ...split, entryPoints: Object.fromEntries(entries.map(f => [basename(f, '.js'), abs(f)])), plugins: [later], splitting: true, chunkNames: 'shared-[hash]' })

  // Every file a chunk needs, its own first, so they can all be asked for at once.
  const out = rest.metafile.outputs, name = k => basename(k), needs = (k, into = new Set()) => { if (!into.has(k)) { into.add(k); for (const i of out[k].imports) if (!i.external) needs(i.path, into) } return into }
  const entryOf = Object.fromEntries(Object.entries(out).filter(([, o]) => o.entryPoint).map(([k, o]) => [o.entryPoint, k]))
  const chunks = entries.map(f => [...needs(entryOf[f])].map(name))

  const drawn = modules['src/parts/fruits-pass.js'], bodies = drawn.FRUIT_KINDS.map(k => number.get(ON_CALL.find(f => Object.values(modules[f]).includes(drawn.FRUIT_BODIES[k]))) ?? -1) // which file draws each kind of fruit
  const about = [], families = [...regs.FAMILIES.values()].map(({ build: made, ...f }) => { const at = made ? number.get(homeOf(f.id)) : -1; if (at >= 0) { about.push([f.id, f.about ?? '', ...(f.late && f.echo ? [f.echo] : [])]); delete f.about; if (f.late && f.echo) delete f.echo }
    const old = f.was && regs.FAMILIES.get(f.was); if (old) for (const k of Object.keys(f)) if (k !== 'id' && !modules['src/families/editions.js'].OWN.has(k) && isDeepStrictEqual(f[k], old[k])) delete f[k]; return [f, at] })
  const tableText = `export const TABLE = ${parse(plain({ families, remade: again.map(([id, f]) => { const { build: made, ...over } = regs.REMADE.get(id); return [id, over, number.get(f)] }), genes: modules[REGISTRIES.FAMILIES].GENES, parts, chunks, bodies, called: Object.fromEntries(ON_CALL.map(f => [f, number.get(f)])) }, 'the family table'))}\n`

  const by = {}; for (const t of taken) { const [m, ...n] = t.split('$'); (by[files[+m.slice(1)]] ??= []).push(n.join('$')) }
  const coreMade = await build({ ...split, plugins: [table(true), lean(number)], stdin: { resolveDir: root, contents: `export * from ${js(coreFile)}\n${Object.entries(by).map(([f, ns]) => `export { ${ns.map(n => `${n} as ${short(f)}$${n}`).join(', ')} } from ${js(abs(f))}`).join('\n')}` } }), coreText = coreMade.outputFiles[0].contents

  const made = [{ path: 'table.js', contents: Buffer.from(tableText) }, { path: 'words.js', contents: Buffer.from(`export const ABOUT = ${parse(plain(about, 'the descriptions'))}\n`) }, { path: 'core.js', contents: Buffer.from(coreText) }, ...rest.outputFiles.map(o => ({ path: name(o.path), contents: Buffer.from(o.contents) }))]
  const hash = createHash('sha256'); for (const f of made) hash.update(f.path).update(f.contents)
  const dir = `grow-${hash.digest('hex').slice(0, 10)}`

  /** For a page or a worker entry: plants grow in core.js, and what the page reads of the plant code is names and numbers. */
  const ACTS = new Set(['src/index.js', 'src/genome.js', 'src/engines/index.js', 'src/families/index.js', 'src/families/registry.js', 'src/parts/fruits.js', 'src/parts/matter.js', 'src/parts/singularity.js', 'src/holo/carry.js'])
  const REAL = new Set(['src/parts/fruits.js', 'src/parts/matter.js', 'src/parts/singularity.js', 'src/parts/harvest-table.js']) // they add how a random plant draws its dials, and what the lens needs
  const shell = f => Object.entries(modules[f]).map(([n, v]) => {
    const stub = `() => { throw new Error(${js(`${n} of ${f} is only in the worker`)}) }`
    if (typeof v === 'function') return `export const ${n} = ${stub}`
    if (v && typeof v === 'object' && Object.values(v).some(x => typeof x === 'function')) return `export const ${n} = Object.fromEntries(${js(Object.keys(v))}.map(k => [k, ${stub}]))`
    return v instanceof Set || v instanceof Map || v instanceof WeakMap || v instanceof WeakSet ? `export const ${n} = null` : `export const ${n} = /* @__PURE__ */ ${parse(js(v) ?? 'null')}`
  }).join('\n')
  // esbuild gives a piece fetched later (the exporter, the knife) and the page one shared file for all that src/index.js names, used or not.
  // So on a page each name is asked for where it is written, not through an index. The files that act when read (ACTS) come along as before.
  const texts = new Map(), told = async f => { if (!texts.has(f)) texts.set(f, await readFile(abs(f), 'utf8')); return texts.get(f) }
  const writtenIn = async (index, name) => {
    const next = (f, n) => basename(f) === 'index.js' && !ACTS.has(f) ? writtenIn(f, n) : [f, n], near = p => at(join(abs(index), '..', p)), text = await told(index)
    for (const [, names, p] of text.matchAll(/^export \{([^}]*)\} from '(\.[^']+)'/gm)) for (const n of names.split(',')) { const [from, to = from] = n.trim().split(/\s+as\s+/); if (to === name) return next(near(p), from) }
    for (const [, p] of text.matchAll(/^export \* from '(\.[^']+)'/gm)) if (modules[near(p)] && name in modules[near(p)]) return next(near(p), name)
    return [index, name]
  }
  const direct = async (text, file) => {
    let out = '', last = 0, asked = false; for (const m of text.matchAll(/^import \{([^}]*)\} from '(\.[^']+\/index\.js)'/gm)) {
      const f = at(join(file, '..', m[2])); if (!f.startsWith('src/') || ACTS.has(f) && f !== 'src/index.js' || !modules[f] && f !== 'src/index.js') continue; if (f === 'src/index.js') asked = true
      const by = new Map(); for (const n of m[1].split(',').map(n => n.trim()).filter(Boolean)) { const [from, to = from] = n.split(/\s+as\s+/), [home, own] = await writtenIn(f, from); by.set(home, [...(by.get(home) ?? []), `${own} as ${to}`]) }
      out += text.slice(last, m.index) + [...by].map(([home, names]) => `import { ${names.join(', ')} } from ${js(abs(home))}`).join('; '); last = m.index + m[0].length
    }
    return (asked ? ['families/index', 'parts/matter', 'parts/fruits', 'parts/singularity', 'engines/index'].map(f => `import ${js(abs(`src/${f}.js`))}`).join('; ') + '; ' : '') + out + text.slice(last)
  }
  // whole: a page in one piece, which has every description from the start.
  const page = (prefix, whole = false) => ({ name: 'page', setup(b) {
    const own = `${prefix}${dir}/`
    b.onResolve({ filter: /^split:(table|core|words)$/ }, a => ({ path: `${own}${a.path.slice(6)}.js`, external: true }))
    // A piece fetched later waits for the descriptions, so nothing in it can read one too early.
    if (!whole) b.onResolve({ filter: /\.js$/ }, a => a.namespace === 'after-words' ? { path: a.path } : a.kind === 'dynamic-import' && a.path[0] === '.' && !a.path.endsWith('load-words.js') ? { path: join(a.resolveDir, a.path), namespace: 'after-words' } : undefined)
    b.onLoad({ filter: /./, namespace: 'after-words' }, a => ({ contents: `import ${js(wordsFile)}\nexport * from ${js(a.path)}`, resolveDir: root, loader: 'js' }))
    b.onResolve({ filter: /[\\/]load\.js$/ }, a => at(join(a.resolveDir, a.path)) === 'studio/load.js' ? { path: abs('studio/load-page.js') } : undefined)
    b.onResolve({ filter: /[\\/](earth[\\/]index|engines[\\/](describe|lineage)|voice)\.js$/ }, a => { // the taxonomy and the dictionary: only for a page that asks for them by file, not through src/index.js
      const f = at(a.path[0] === '/' ? a.path : join(a.resolveDir, a.path)), through = at(a.importer) === 'src/index.js' && /earth|describe/.test(f); return { path: abs(f), sideEffects: false, ...(through ? { namespace: 'left-out' } : {}) }
    })
    b.onLoad({ filter: /./, namespace: 'left-out' }, a => ({ contents: shell(at(a.path)), loader: 'js' }))
    // Effects, seeds and the Earth tags they choose by: a page only carries what it uses of them, and the Studio asks for them later.
    b.onResolve({ filter: /[\\/](earth|fx|seeds)[\\/][\w-]+\.js$|[\\/](tags|fx|seeds|emitters|rig|play)\.js$/ }, a => a.kind === 'dynamic-import' ? undefined : ({ path: a.path[0] === '/' ? a.path : join(a.resolveDir, a.path), sideEffects: false }))
    b.onLoad({ filter: /[\\/](studio|studio[\\/]panels|grove|src[\\/]three)[\\/][\w-]+\.js$/ }, async a => ({ contents: await direct(await readFile(a.path, 'utf8'), a.path), loader: 'js' }))
    // And so for the rest of src/: all but a few files only set up what is their own, so a page (and each piece it asks for later) carries
    // what it calls and no more, though it imports src/index.js. ACTS are the few that change something elsewhere when they are read.
    b.onResolve({ filter: /^(\.\.?)?\/.*\.js$/ }, a => { const f = at(a.path[0] === '/' ? a.path : join(a.resolveDir, a.path)); return a.kind === 'dynamic-import' || !f.startsWith('src/') || f.startsWith('src/three/') || ACTS.has(f) ? undefined : { path: abs(f), sideEffects: false } })
    b.onLoad({ filter: /[\\/]src[\\/]families[\\/]index\.js$/ }, () => ({ contents: index(false, whole), loader: 'js' }))
    b.onLoad({ filter: /[\\/]src[\\/]grow\.js$/ }, () => ({ contents: `export { grow, stock } from ${js(abs('studio/load-page.js'))}`, loader: 'js' }))
    // The tags of every family, as plain data: the file itself collects them from the files that build the plants.
    b.onLoad({ filter: /[\\/]src[\\/]earth[\\/]tags\.js$/ }, tagData)
    // Files of families and flora build plants: a page has the table instead.
    b.onLoad({ filter: /[\\/]src[\\/](families|flora)[\\/].*\.js$/ }, a => /[\\/]families[\\/](index|registry|editions)\.js$/.test(a.path) || !modules[at(a.path)] ? undefined : { contents: shell(at(a.path)) || 'export {}', loader: 'js' })
    b.onLoad({ filter: /[\\/]src[\\/]parts[\\/].*\.js$/ }, a => REAL.has(at(a.path)) || !modules[at(a.path)] ? undefined : { contents: shell(at(a.path)), loader: 'js' })
  } })
  const worker = prefix => ({ name: 'worker', setup(b) { b.onResolve({ filter: /[\\/]load\.js$/ }, () => ({ path: `${prefix}${dir}/core.js`, external: true })) } })
  return { files: made, coreMeta: coreMade.metafile, dir, page, worker, chunkOf: Object.fromEntries(families.filter(f => f[1] >= 0).map(([f, i]) => [f.id, chunks[i]])), chunks, entries, inCore: [...inCore], losers }
}
