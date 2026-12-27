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
  families: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  dials: '<path d="M4 7h3M12 7h8M4 17h9M18 17h2"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  view: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  actions: '<path d="M12 4v10M8 8l4-4 4 4M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  find: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  shape: '<path d="M12 21v-9M12 12C12 7 8 5 4 5c0 4.5 3 7 8 7ZM12 15c0-3.5 3-5.5 8-5.5 0 4-3.5 5.5-8 5.5Z"/>',
  look: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.5.4-2.6 2-2.6H18a3 3 0 0 0 3-3.2C20.7 7 16.9 3 12 3Z"/><circle cx="8" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="10.5" r="1.1" fill="currentColor" stroke="none"/>',
  world: '<circle cx="12" cy="12" r="6"/><path d="M6.7 15.2C4 17 2.3 18.6 2.7 19.4c.7 1.3 6.3-.9 11.9-4.8S24 6.5 23.3 5.2c-.4-.8-2.7-.4-5.7.8" transform="translate(-1)"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  leaf: '<path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15ZM5 19c3-5 6-8 10-10"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8.8" cy="8.8" r="1.4"/><circle cx="15.2" cy="8.8" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="8.8" cy="15.2" r="1.4"/><circle cx="15.2" cy="15.2" r="1.4"/></g>',
  spark: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9ZM19 16v4M17 18h4"/>',
  vary: '<path d="M4 8c3-4 5 4 8 0s5 4 8 0M4 16c3-4 5 4 8 0s5 4 8 0"/>',
  redo: '<path d="M15 6l5 5-5 5"/><path d="M20 11H9a5 5 0 0 0 0 10h3"/>',
  compare: '<path d="M12 3v18M9 6H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h4M15 6h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-4" /><path d="M15 6h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-4Z" fill="currentColor" fill-opacity=".35" stroke="none"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2.9-1.2 1.8"/><circle cx="12" cy="17" r="1.1" fill="currentColor" stroke="none"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  hand: '<path d="M9 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6c-3 0-4.2-1.5-5.3-3.6L4.8 14a1.5 1.5 0 0 1 2.6-1.5L9 14.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>', step: '<path d="M6 5.5v13l8-6.5Z" fill="currentColor"/><path d="M18 5.5v13"/>',
  mix: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>', many: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  forest: '<path d="M8 21v-5M8 4l5 7h-3l4 5H2l4-5H3ZM17 21v-4M15 9l2-3 5 7h-2.5l2.5 4h-5"/>', frame: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/>', formats: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9ZM4.3 7.7L12 12l7.7-4.3M12 12v9"/>',
  back: '<path d="M10 6l-6 6 6 6M4 12h16"/>', left: '<path d="M14 7l-5 5 5 5"/>', right: '<path d="M10 7l5 5-5 5"/>', down: '<path d="M7 10l5 5 5-5"/>',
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
