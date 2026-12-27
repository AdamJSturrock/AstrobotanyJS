// World: the planet a plant comes from, the sky over it, wind and time, a person for scale, and the forest.
import { PLANETS, worldOf } from '../../src/index.js'
import { action, chips, choices, heading, note, slider, toggle } from '../controls.js'
import { SCENES } from '../stage.js'
import { FIELD_VIEWS } from '../field.js'

const seen = new Map(), looks = n => { if (!seen.has(n)) { const w = worldOf(PLANETS[n]); seen.set(n, { sky: w.sky, low: w.low, ground: w.ground, count: w.families.size }) } return seen.get(n) }
const land = w => `radial-gradient(120% 60% at 50% 118%, ${w.ground} 62%, transparent 64%), linear-gradient(${w.low}, ${w.sky})`
export function planet(host, api) {
  const w = api.world(), names = Object.keys(PLANETS), now = !w ? 'any' : PLANETS[w.name] ? w.name : 'random'
  const about = w ? `${w.title}: ${w.families.size} families live here, in ${w.pigments.slice(0, 2).join(' and ')}.` : 'Every family grows, in any colours.'
  host.replaceChildren(note(about), choices('Planets', [{ id: 'any', title: 'Any world', about: 'Every family', swatch: 'conic-gradient(from 40deg, #7fe0cf, #c06a5a, #6d7bad, #c9b26b, #7fe0cf)' }, { id: 'random', title: now === 'random' ? w.title : 'A new planet', about: 'One nobody has seen', swatch: now === 'random' ? land(w) : 'radial-gradient(circle at 50% 50%, #f4efe6 0 7%, transparent 8%), radial-gradient(circle at 30% 35%, #7fe0cf55, transparent 60%), #14182a' }, ...names.map(n => { const l = looks(n); return { id: n, title: n, about: `${l.count} families`, swatch: land(l) } })], now, id => api.setWorld(id === 'any' ? null : id === 'random' ? { random: Math.floor(Math.random() * 1e6) } : id), { wide: true }))
}
const SKY = { Studio: 'Soft daylight', Night: 'Dark, so it glows', Reef: 'Under water', Dusk: 'A low red sun', Abyssal: 'Deep sea', Microscope: 'A dish in the dark' }
export function sky(host, api) {
  const w = api.world(), sw = s => `radial-gradient(circle at 34% 30%, ${s.sun[0]} 0 9%, transparent 10%), radial-gradient(120% 60% at 50% 118%, ${s.ground} 60%, transparent 62%), linear-gradient(${s.low}, ${s.sky})`
  host.replaceChildren(choices('Sky', [...(w ? [{ id: 'World', title: w.title, about: 'Its own sky', swatch: land(w) }] : []), ...Object.entries(SCENES).map(([id, s]) => ({ id, title: id, about: SKY[id], swatch: sw(s) }))], api.scene(), api.setScene, { wide: 'three' }), toggle('Plant lights', 'Everything plants light by themselves', api.lights(), v => api.setLights(v)))
}
export function wind(host, api) {
  const { stage } = api, paused = stage.clock.rate === 0
  host.replaceChildren(slider(stage.inWater ? 'Current' : 'Wind', { min: 0, max: 2.5, value: stage.world.strength.value, reset: 1, about: 'Still to storm', key: 'wind', set: v => { stage.world.strength.value = v } }), slider('Speed', { min: 0, max: 3, value: stage.clock.rate, reset: 1, about: 'Of everything that moves', key: 'speed', set: v => { stage.clock.rate = v } }),
    api.mode() === 'review' ? '' : slider('Ground', { value: stage.solid ?? 1, reset: 1, about: 'Lower it to see the roots', key: 'ground', set: v => { stage.solid = v; stage.ground(v) } }),
    action(paused ? 'play' : 'pause', paused ? 'Play' : 'Pause', paused ? 'Time stands still' : 'Hold everything still', api.togglePause), paused ? action('step', 'One step', 'A tenth of a second', () => { stage.clock.t += 0.1 }) : '')
}
export const scale = (host, api) => host.replaceChildren(toggle('A person', '1.8 m tall, standing beside it', api.person(), api.setPerson), note(`This plant is ${api.stats().height >= 1 ? api.stats().height.toFixed(1) + ' m' : Math.round(api.stats().height * 100) + ' cm'} tall.`))
export function forest(host, api) {
  const w = api.world(), on = api.mode() === 'field'
  host.replaceChildren(on ? heading('Stand') : action('forest', `Walk on ${w?.title ?? 'Second Earth'}`, 'Its plants as a forest that goes on to the horizon', () => api.setMode('field'), { className: 'action first' }), on ? chips('Stand', Object.keys(FIELD_VIEWS).map(v => [v, v === 'Walk' ? 'On the ground' : v === 'Close' ? 'Close up' : `${v} up`]), api.field().view, v => { api.field().look(v); api.refresh() }) : note('Grows a dozen kinds first, so give it a moment. Another planet gives another forest.'), on ? action('back', 'Back to the plant', null, () => api.setMode('grow')) : '')
}
