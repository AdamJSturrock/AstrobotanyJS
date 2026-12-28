// Everything this plant gives, one card at a time, with the way to the pantry and to other plants that taste like it.
import { itemsOf, itemsWhere } from '../../src/pantry/index.js'
import { button, el, put } from '../dom.js'
import { itemCard, kindWord } from '../item-card.js'
import { bare } from '../store.js'

export function build(host, api) {
  let at = 0, key = null
  const draw = () => {
    const g = api.genome?.(); if (!g || g.hybrid || g.grammar || g.formula) return put(host, el('p', { className: 'hint', textContent: 'Hybrids and invented plants are not in the pantry yet.' })); const k = JSON.stringify(bare(g)); if (k !== key) { key = k; at = 0 }
    const items = itemsOf(bare(g)), i = items[at] ?? items[0]; if (!i) return put(host, el('p', { className: 'hint', textContent: 'It gives nothing just now.' })); const like = itemsWhere({ kind: i.kind, taste: i.tastes[0], texture: i.texture, limit: 9 }).filter(o => o.family !== i.family).slice(0, 5)
    put(host, el('div', { className: 'seg', role: 'group', 'aria-label': 'What it gives' }, ...items.map((o, n) => button(o.noun, () => { at = n; draw() }, { 'aria-pressed': String(o === i) }))), itemCard(i, { short: true }), el('div', { className: 'row wrap' }, el('a', { href: `${document.querySelector('script[type=importmap]') ? 'examples/pantry.html' : 'pantry/'}#i=${encodeURIComponent(i.plant ? `${i.family}/${i.organ}/${i.seed}` : i.id)}`, className: 'button', textContent: 'See it in the pantry' })), like.length ? el('p', { className: 'hint', textContent: `More ${kindWord(i.kind).toLowerCase()} like it` }) : null, el('div', { className: 'row wrap' }, ...like.map(o => button(o.name, () => api.plant({ family: o.family, seed: o.seed })))))
  }
  draw(); return { refresh: draw }
}
