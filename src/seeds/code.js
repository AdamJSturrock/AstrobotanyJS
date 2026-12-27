// A seed as a short line of text you can say, send or print:   netwood.2n.k3f9   (family . number . check)
// A plant whose dials were turned carries only what differs from its family and number:   netwood.2n.<changes>.k3f9
// Changes are in the Studio's link format (base64url of JSON), with the genes and colours packed first. The check catches a wrong letter.
import { FAMILIES } from '../families/index.js'
import { familyOf, genesOf, resolve } from '../genome.js'

const ABC = '0123456789abcdefghijkmnpqrstuvwxyz' // no l and no o: they read as 1 and 0
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0 }
const small = n => { let s = ''; do { s = ABC[n % 34] + s; n = Math.floor(n / 34) } while (n); return s }
const number = s => [...s].reduce((n, c) => n * 34 + ABC.indexOf(c), 0)
const check = s => small(hash(s) % 34 ** 4).padStart(4, '0')
// The same two lines as encode() and decode() in studio/store.js, so a Studio link's #g= part reads here too.
const encode = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const decode = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
const steady = x => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, steady(x[k])])) : x // the order of keys says nothing
const same = (a, b) => JSON.stringify(steady(a)) === JSON.stringify(steady(b)), plain = g => { const { name, ...rest } = g; return rest }

const PAINT = ['base', 'stem', 'top', 'disc', 'throat', 'rim', 'tip', 'thread', 'glow', 'glow2'], HEX = /^#[0-9a-f]{6}$/i
const packPaint = p => typeof p === 'object' && p && Object.keys(p).join() === PAINT.join() && PAINT.every(k => HEX.test(p[k])) ? '#' + PAINT.map(k => p[k].slice(1)).join('') : p
const openPaint = p => typeof p === 'string' && p[0] === '#' ? Object.fromEntries(PAINT.map((k, i) => [k, '#' + p.slice(1 + i * 6, 7 + i * 6)])) : p
/** Two letters for a gene's name, or the whole name where two genes of the family would share them. */
const short = family => { const by = new Map(), out = {}; for (const k of Object.keys(genesOf(family))) { const s = small(hash(k) % 1156).padStart(2, '0'); by.set(s, by.has(s) ? null : k) } for (const [s, k] of by) if (k) out[k] = s; return out }
const packGenes = (genes, names) => Object.entries(genes).map(([k, v]) => { const n = Math.round(v * 1000); return `${names[k] ?? `~${k}~`}${n < 0 ? '-' : ''}${small(Math.abs(n))}` }).join(',')
const openGenes = (text, names) => { const full = Object.fromEntries(Object.entries(names).map(([k, s]) => [s, k])); return Object.fromEntries(text.split(',').map(t => { const m = /^(?:~(.+)~|(..))(-?)(.+)$/.exec(t), k = m?.[1] ?? full[m?.[2]]; if (!k) throw new Error('This seed code was made by a newer version.'); return [k, (m[3] ? -1 : 1) * number(m[4]) / 1000] })) }

/** seedCode(genome or seed) -> text. Every genome has one, and readSeed() gives exactly that genome back. */
export function seedCode(any) {
  const g = resolve(any.kind === 'seed' ? any.plant : any), family = familyOf(g), whole = Number.isSafeInteger(g.seed) && g.seed >= 0, roots = Object.fromEntries(['hybrid', 'grammar', 'formula', 'edition'].filter(k => g[k]).map(k => [k, g[k]])), from = resolve({ family: g.family, seed: g.seed, ...roots }), changes = { ...roots }
  for (const k in g) if (k !== 'genes' && k !== 'family' && k !== 'seed' && k !== 'name' && !(k in roots) && !same(g[k], from[k])) changes[k] = k === 'palette' ? packPaint(g[k]) : g[k]
  const genes = Object.fromEntries(Object.entries(g.genes).filter(([k, v]) => v !== from.genes[k])); if (Object.keys(genes).length) changes.genes = packGenes(genes, short(family))
  if (!whole) changes.seed = g.seed
  let body = `${g.family}.${whole ? small(g.seed) : '0'}`; const more = Object.keys(changes).length ? '.' + encode(changes) : ''
  // The proof is in the growing: if these few changes do not give the same genome back, send all of it.
  let back = null; try { back = open(body + more) } catch {}
  if (!back || !same(plain(back), plain(g))) body += '.' + encode({ all: plain(g) }); else body += more
  if (back && !same(back.name, g.name)) body = `${g.family}.${whole ? small(g.seed) : '0'}.` + encode(changes.genes || more ? { ...changes, name: g.name } : { name: g.name })
  return `${body}.${check(body)}`
}
const open = body => {
  const [family, n, more] = body.split('.'), c = more ? decode(more) : {}; if (c.all) return resolve(c.all)
  const f = FAMILIES.get(family); if (!f) throw new Error(`No plant family "${family}" here. The seed may come from a newer version.`)
  const { genes, palette, ...rest } = c; return resolve({ family, seed: number(n), ...rest, ...(palette ? { palette: openPaint(palette) } : {}), ...(genes ? { genes: openGenes(genes, short(familyOf({ family, edition: rest.edition }))) } : {}) })
}
/** readSeed(text) -> genome. Forgives spaces and capitals round a plain code; also reads a Studio link (…#g=…). Throws, saying what is wrong. */
export function readSeed(text) {
  const t = String(text).trim(), link = /[#&?]g=([\w-]+)/.exec(t); if (link) return resolve(decode(link[1]))
  const link2 = /[#&?](?:s|code)=([\w.~-]+)/.exec(t), parts = (link2?.[1] ?? t).replace(/\s+/g, '').split('.'); if (parts.length < 3 || parts.length > 4) throw new Error('That does not look like a seed code. It should read like netwood.2n.k3f9')
  const sum = parts.pop().toLowerCase(), id = [...FAMILIES.keys()].find(k => k.toLowerCase() === parts[0].toLowerCase()) ?? parts[0], body = [id, parts[1].toLowerCase(), ...parts.slice(2)].join('.')
  if (check(body) !== sum) throw new Error('A letter in that seed code is wrong. Check it and try again.')
  return open(body)
}
