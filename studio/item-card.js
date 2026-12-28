// One thing out of the pantry on a card: what it is, how it tastes and feels, what a knife and a fire make of it. The /pantry/ page and the
// Studio's Pantry panel both draw it here, so an item reads the same everywhere. Styles come with it.
import { TASTES, tasteLine } from '../src/pantry/facts.js'
import { el } from './dom.js'

const CSS = `.itemcard { display: grid; gap: 10px } .itemcard h2 { margin: 0; font: 600 23px/1.15 Georgia, 'Times New Roman', serif; text-wrap: balance } .itemcard .what { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; font-size: 14px; color: var(--dim) } .itemcard .what b { color: var(--ink); font-weight: 600 }
.itemcard .rank { padding: 2px 9px; border-radius: 99px; border: 1px solid currentColor; font-size: 13px; font-weight: 600 } .itemcard p { margin: 0; font-size: 15px; line-height: 1.45 }
.tastes { display: grid; grid-template-columns: repeat(8, 1fr); gap: 5px } .tastes span { display: grid; gap: 4px; justify-items: center; font-size: 11px; color: var(--dim) } .tastes i { position: relative; width: 100%; height: 44px; border-radius: 7px; background: rgb(255 255 255 / .07); overflow: hidden } .tastes i::after { content: ''; position: absolute; inset: auto 0 0; height: calc(var(--v) * 100%); background: var(--c); border-radius: 7px } .tastes .top { color: var(--ink); font-weight: 600 }
.itemfacts { display: grid; grid-template-columns: auto 1fr; gap: 5px 12px; font-size: 14px; margin: 0 } .itemfacts dt { color: var(--dim) } .itemfacts dd { margin: 0 } .itemdots { display: inline-flex; gap: 5px; vertical-align: -3px } .itemdots i { width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .25) }`
const LOOK = { sweet: ['sweet', '#ff9fc4'], sour: ['sour', '#d9f04a'], salt: ['salt', '#cfe3f2'], bitter: ['bitter', '#8fae5e'], umami: ['savoury', '#d58a4e'], hum: ['hum', '#ffb52e'], glint: ['glint', '#7be9ff'], echo: ['echo', '#b79bff'] }, RANKS = ['#c9c2b4', '#7ddc8f', '#6cb8ff', '#c792ff', '#ffc14d', '#ff7d92']
const KIND = { meat: 'Plant flesh', sap: 'Sap', egg: 'Egg' }, SAFE = { raw: 'Good to eat as it is', cooked: 'Poisonous raw: cook it first', never: 'Never eat this one' }, heat = h => h > 0.65 ? 'Very hot' : h > 0.3 ? 'Warm in the throat' : h < -0.3 ? 'Freezes the tongue' : h < -0.12 ? 'Cool' : 'Neither hot nor cold'
export const kindWord = k => KIND[k] ?? k[0].toUpperCase() + k.slice(1)
let styled = false
/** An item -> an element. short: leave out what a small panel has no room for. */
export function itemCard(i, { short = false } = {}) {
  if (!styled) { styled = true; document.head.append(el('style', { textContent: CSS })) }
  const dot = c => { const d = el('i'); d.style.background = c; return d }, bar = ([k, [word, c]]) => { const b = el('i'); b.style.setProperty('--v', i.taste[k]); b.style.setProperty('--c', c); return el('span', { className: i.tastes.includes(k) ? 'top' : '', title: `${word} ${Math.round(i.taste[k] * 100)}%` }, b, word) }, rank = el('span', { className: 'rank', textContent: i.rarity.name }); rank.style.color = RANKS[i.rarity.tier]
  return el('div', { className: 'itemcard' }, el('h2', { textContent: i.name.replace(/^./, c => c.toUpperCase()) }), el('div', { className: 'what' }, el('b', { textContent: kindWord(i.kind) }), el('span', { className: 'itemdots', 'aria-label': `mostly ${i.colour}` }, ...['skin', 'flesh', 'juice', 'glow'].map(k => dot(i.colours[k]))), rank), el('p', { textContent: tasteLine(i) }), el('div', { className: 'tastes', role: 'img', 'aria-label': `Tastes: ${i.tastes.map(t => TASTES[t]).join(', ')}` }, ...Object.entries(LOOK).map(bar)),
    el('dl', { className: 'itemfacts' }, ...[['Knife', i.cutting], ['Fire', i.cooking], !short && ['Heat', heat(i.heat)], ['Safe?', SAFE[i.safe]]].filter(Boolean).flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })])))
}
