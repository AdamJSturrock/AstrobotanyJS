// The few helpers every panel uses.
export const $ = id => document.getElementById(id)
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k.startsWith('on')) e[k] = v; else if (k.includes('-') || k === 'role' || k === 'for') e.setAttribute(k, v); else e[k] = v } e.append(...kids.flat().filter(k => k != null && k !== false)); return e }
export const button = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props })
export const pretty = s => s[0].toUpperCase() + s.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase()
export const say = (t, ms = 2600) => { const n = $('note'); n.textContent = t; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), ms) }
export const metres = h => h >= 1 ? h.toFixed(1) + ' m' : Math.round(h * 100) + ' cm'
export const seed = () => Math.floor(Math.random() * 1e6)
