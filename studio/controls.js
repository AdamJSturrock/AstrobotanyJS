// The controls every panel is made of: 44 px to press, 14 px to read, named for screen readers, usable from the keyboard.
import { button, el, icon, tile } from './dom.js'
import { pins } from './pins.js'

let count = 0
/** One dial. set(value, draft): draft is true while it is being dragged. reset: double-press puts it back. pin: a name to hold it by. */
export function slider(label, { min = 0, max = 1, value = 0, step = 0.01, reset, about, set, pin, key, unit = '' } = {}) {
  const id = `dial-${++count}`, trim = v => +(+v).toFixed(2), range = el('input', { type: 'range', id, min, max, step, value }), number = el('input', { type: 'number', className: 'num', min, max, step, value: trim(value), 'aria-label': `${label}, exact number`, inputMode: min < 0 ? 'text' : 'decimal' })
  const fill = () => range.style.setProperty('--at', `${(range.value - min) / (max - min || 1) * 100}%`), go = (v, draft) => { fill(); set(v, draft) }; fill()
  if (about) range.setAttribute('aria-describedby', id + '-about')
  range.oninput = () => { number.value = trim(range.value); go(+range.value, true) }; range.onchange = () => go(+range.value, false)
  number.onchange = () => { const v = Math.max(min, Math.min(max, +number.value || 0)); range.value = number.value = v; go(v, false) }
  if (reset != null) range.ondblclick = () => { range.value = reset; number.value = trim(reset); go(+reset, false) }
  return el('div', { className: 'dial', 'data-dial': key ?? label }, el('label', { for: id }, el('span', { textContent: label }), about && el('small', { id: id + '-about', textContent: about })), range, number, pin ? holdPin(pin, label) : null)
}
/** A small lock: what it holds stays when New plant is pressed. */
export function holdPin(key, label) {
  const b = el('button', { type: 'button', className: 'pin', title: `Hold ${label.toLowerCase()} when growing a new plant`, 'aria-label': `Hold ${label}`, 'aria-pressed': String(pins.has(key)), onclick: () => { pins.has(key) ? pins.delete(key) : pins.add(key); b.setAttribute('aria-pressed', String(pins.has(key))) } }, icon('lock')); return b
}
export function toggle(label, about, on, set) {
  const input = el('input', { type: 'checkbox', role: 'switch', checked: !!on, onchange: () => set(input.checked) })
  return el('label', { className: 'switchrow' }, el('span', {}, el('b', { textContent: label }), about && el('small', { textContent: about })), input)
}
/** Big picture tiles. items: { id, title, about, pic (a name in studio/thumbs), swatch (css background) }. */
export function choices(label, items, now, set, { wide = false } = {}) {
  return el('div', { className: wide ? `tiles wide ${wide === 'three' ? wide : ''}` : 'tiles', role: 'group', 'aria-label': label }, ...items.map(o => {
    const b = button('', () => set(o.id), { title: o.about ?? o.title, 'aria-pressed': String(o.id === now), 'data-choice': o.id })
    const pic = o.pic ? tile(o.pic, o.title, { width: 96, height: 104 }) : el('span', { className: 'pic swatch', 'aria-hidden': 'true' }); if (o.swatch) pic.style.background = o.swatch
    b.append(pic, el('span', { className: 'cap' }, el('b', { textContent: o.title }), wide && o.about ? el('small', { textContent: o.about }) : null)); return b
  }))
}
/** One of a few words. */
export const chips = (label, items, now, set) => el('div', { className: 'chips', role: 'group', 'aria-label': label }, ...items.map(([id, text, title]) => button(text, () => set(id), { title, 'aria-pressed': String(id === now), 'data-choice': id })))
export const note = text => el('p', { className: 'hint', textContent: text })
export const heading = (text, ...more) => el('div', { className: 'heading' }, el('h3', { textContent: text }), ...more)
/** A wide button that says what it will do. */
export const action = (name, label, about, run, props = {}) => el('button', { type: 'button', className: 'action', onclick: run, ...props }, icon(name), el('span', {}, el('b', { textContent: label }), about && el('small', { textContent: about })))
