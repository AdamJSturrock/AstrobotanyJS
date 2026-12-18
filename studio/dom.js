// The few helpers every panel uses.
export const $ = id => document.getElementById(id)
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k.startsWith('on')) e[k] = v; else if (k.includes('-') || k === 'role' || k === 'for') e.setAttribute(k, v); else e[k] = v } e.append(...kids.flat().filter(k => k != null && k !== false)); return e }
export const put = (node, ...kids) => node.replaceChildren(...kids.flat().filter(k => k != null && k !== false))
export const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props })
const ICONS = {
  download: '<path d="M12 4v11M8 11l4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  picture: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5" fill="currentColor" stroke="none"/><path d="M21 15l-5-5-6 6-2-2-5 5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.2"/><path d="M14 11a5 5 0 0 0-7.07 0l-2.12 2.12a5 5 0 0 0 7.07 7.07l1.42-1.4"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  keep: '<path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z"/>',
  marks: '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  families: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  dials: '<path d="M4 7h3M12 7h8M4 17h9M18 17h2"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  view: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  actions: '<path d="M12 4v10M8 8l4-4 4 4M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  undo: '<path d="M9 6L4 11l5 5"/><path d="M4 11h11a5 5 0 0 1 0 10h-3"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
}
export function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('class', 'ico'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '16'); s.setAttribute('height', '16')
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true')
  s.innerHTML = ICONS[name] ?? ''
  return s
}
export const iconButton = (name, text, onclick, props = {}) => el('button', { type: 'button', onclick, ...props }, icon(name), text ? el('span', { textContent: text }) : null)
export const pretty = s => s ? s[0].toUpperCase() + s.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase() : ''
export const say = (t, ms = 2600) => { const n = $('note'); n.textContent = t; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), ms) }
export const metres = h => h >= 1 ? h.toFixed(1) + ' m' : Math.round(h * 100) + ' cm'
export const seed = () => Math.floor(Math.random() * 1e6)

// Pictures drawn by tools/thumbs.mjs, listed in studio/thumbs/index.json. Only listed ones are asked for, so a part added
// since the last drawing shows its lettered tile at once instead of a broken image. No list: try each, and keep the tile if it fails.
const drawn = typeof document === 'undefined' ? Promise.resolve(null) : fetch('studio/thumbs/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(a => Array.isArray(a) ? new Set(a) : null, () => null)
/** Two letters for a name: "Sea fan" SF, "Netwoods" Ne. */
export const letters = s => { const w = pretty(s).split(' ').filter(Boolean); return !w.length ? '?' : w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0][0].toUpperCase() + (w[0][1] ?? '') }
const hue = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h }
/** A picture from studio/thumbs laid over a lettered tile in a colour of its own; the tile stays until the picture has come. */
export function tile(name, label, size = {}) {
  const t = el('span', { className: 'pic', 'aria-hidden': 'true', 'data-letters': letters(label) }); t.style.setProperty('--h', hue(label))
  drawn.then(s => { if (s && !s.has(name)) return; const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', width: size.width, height: size.height, onload: () => t.classList.add('drawn'), onerror: () => img.remove() }); img.src = `studio/thumbs/${name}.webp`; t.append(img) })
  return t
}
