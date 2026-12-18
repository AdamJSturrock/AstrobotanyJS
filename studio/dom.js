// The few helpers every panel uses.
export const $ = id => document.getElementById(id)
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k.startsWith('on')) e[k] = v; else if (k.includes('-') || k === 'role' || k === 'for') e.setAttribute(k, v); else e[k] = v } e.append(...kids.flat().filter(k => k != null && k !== false)); return e }
export const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props })
export const pretty = s => s ? s[0].toUpperCase() + s.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase() : ''
export const say = (t, ms = 2600) => { const n = $('note'); n.textContent = t; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), ms) }
export const metres = h => h >= 1 ? h.toFixed(1) + ' m' : Math.round(h * 100) + ' cm'
export const seed = () => Math.floor(Math.random() * 1e6)

// Pictures drawn by tools/thumbs.mjs, listed in studio/thumbs/index.json. Only listed ones are asked for, so a part added
// since the last drawing shows its lettered tile at once instead of a broken image. No list: try each, and keep the tile if it fails.
const drawn = typeof document === 'undefined' ? Promise.resolve(null) : fetch('studio/thumbs/index.json').then(r => r.ok ? r.json() : null).then(a => Array.isArray(a) ? new Set(a) : null, () => null)
/** Two letters for a name: "Sea fan" SF, "Netwoods" Ne. */
export const letters = s => { const w = pretty(s).split(' ').filter(Boolean); return !w.length ? '?' : w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0][0].toUpperCase() + (w[0][1] ?? '') }
const hue = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h }
/** A picture from studio/thumbs laid over a lettered tile in a colour of its own; the tile stays until the picture has come. */
export function tile(name, label, size = {}) {
  const t = el('span', { className: 'pic', 'aria-hidden': 'true', 'data-letters': letters(label) }); t.style.setProperty('--h', hue(label))
  drawn.then(s => { if (s && !s.has(name)) return; const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', width: size.width, height: size.height, onload: () => t.classList.add('drawn'), onerror: () => img.remove() }); img.src = `studio/thumbs/${name}.webp`; t.append(img) })
  return t
}
