// Look: colour, glow, matter, season, camera, and how finely the plant is drawn.
import { PALETTES } from '../../src/index.js'
import { SEASONS } from '../../src/motion.js'
import { action, chips, choices, heading, note, slider, toggle } from '../controls.js'
import { button, el, pretty } from '../dom.js'
import { PART, partPic } from '../parts.js'
import { kit } from './shape.js'

export function colour(host, api) {
  const s = kit(api), G = s.G
  const names = Object.entries(PALETTES).map(([name, p]) => { const b = button('', () => api.change({ palette: name, hue: 0 }), { title: pretty(name), 'aria-label': pretty(name), 'aria-pressed': String(name === G.palette), 'data-choice': name }); b.append(...['base', 'stem', 'disc', 'rim', 'glow'].map(k => { const i = el('i'); i.style.background = p[k]; return i })); return b })
  host.replaceChildren(s.head('colour', 'Colours'), el('div', { className: 'palettes', role: 'group', 'aria-label': 'Palettes' }, ...names),
    slider('Hue', { min: -180, max: 180, step: 1, value: G.hue, reset: 0, about: 'Turn every colour round the wheel', pin: 'palette', key: 'hue', set: (v, draft) => api.change({ hue: v }, { draft }) }),
    heading('Markings'), choices('Markings', Object.keys(PART.skin[1]).map(o => ({ id: o, title: pretty(o), pic: partPic('skin', o) })), G.skin, o => api.change({ skin: o })), s.group('skin') ?? '')
}
export function glow(host, api) {
  const { world } = api.stage, plant = api.mode() === 'grow' || api.mode() === 'hybrid'
  host.replaceChildren(toggle('Plant lights', 'Everything it lights by itself', api.lights(), v => api.setLights(v)), slider('Brightness', { min: 0, max: 6, value: world.glow.value, key: 'glow', set: v => api.stage.setGlow(v) }), slider('Travelling light', { value: world.pulse.value, about: 'Steady to running', key: 'pulse', set: v => { world.pulse.value = v } }), plant ? kit(api).group('light', { title: 'This plant’s light' }) ?? '' : '')
}
export const matter = (host, api) => host.replaceChildren(kit(api).group('matter') ?? note('This family is made of one thing only.'))
export function season(host, api) {
  host.replaceChildren(chips('Season', SEASONS.map((s, i) => [i, s]), Math.abs(api.season() - Math.round(api.season())) < 0.05 ? Math.round(api.season()) % 4 : -1, i => { api.glide(i); api.say(`Turning to ${SEASONS[i].toLowerCase()}`) }), slider('Time of year', { min: 0, max: 4, value: api.season(), reset: 1, key: 'season', set: v => api.setSeason(v) }), note('Leaves turn, heads open and spores ripen as the year goes round.'))
}
export function camera(host, api) {
  const st = api.stage, cine = api.cinema()
  host.replaceChildren(chips('Stand', ['Front', 'Side', 'Above', 'Below', 'Close'].map(c => [c, c === 'Close' ? 'Close up' : c === 'Front' ? 'In front' : c === 'Side' ? 'To the side' : c]), null, c => st.from(c)), action('frame', 'See all of it', 'Fit the plant to the screen', () => st.fit(true)),
    toggle('Turn slowly', 'It goes round by itself until you touch it', st.controls.autoRotate, v => { st.controls.autoRotate = v }),
    toggle('Cinema', 'A lens that blurs what is near and far', cine.on, v => api.setCinema(v)), cine.on ? chips('Lens', cine.presets.map(p => [p, p]), cine.preset, p => api.setCinema(true, p)) : '')
}
export function detail(host, api) {
  const say = { Auto: `The finest this device draws smoothly (${api.level()} now)`, Hero: 'Every leaf and vein', Game: 'About half the triangles', Field: 'For many at once', Far: 'What a forest draws on the horizon' }
  host.replaceChildren(...(api.mode() === 'review' ? [] : [heading('Built'), chips('Detail', Object.keys(say).map(k => [k, k, say[k]]), api.detail(), api.setDetail), note(say[api.detail()])]), heading('Drawn'), chips('Show', [['Full', 'In colour'], ['Clay', 'Grey clay', 'To judge its shape'], ['Light', 'Its light only'], ['Outline', 'Outline', 'A dark shape on pale ground']], api.view(), api.setView))
}
export function alive(host, api) {
  host.replaceChildren(toggle('Effects', 'What it lets go: spores, pollen, embers, bubbles', api.effects(), api.setEffects), toggle('Voice', 'It hums, chimes, clicks or sings', api.voice(), api.setVoice), action('hand', 'Touch it', 'Sets both off', () => api.stage.poke()))
}
