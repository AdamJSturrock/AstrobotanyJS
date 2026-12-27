// Burn, freeze, infect: done to the plant on show, not part of its species. Healthy, it is not there at all; the worker fetches the
// code the first time it is asked for. For the panels of team/studio (studio/panels.js, controls.js); until those land, editor.js draws the same.
import { action, chips, note, slider } from '../controls.js'
const KINDS = [['', 'Healthy', 'The plant as it was'], ['burn', 'Burn', 'Set it alight'], ['freeze', 'Freeze', 'Let ice creep up from the ground'], ['infect', 'Infect', 'Let something else move in']]
const STRAINS = [['bloom', 'Fungus'], ['blight', 'Crystal'], ['void', 'Void'], ['spores', 'Spores'], ['vines', 'Vines'], ['slime', 'Slime']]
export function build(host, api) {
  const a = api.work().afflict, set = (part, draft) => { api.setWork({ afflict: { kind: 'burn', amount: 0.5, ...api.work().afflict, ...part } }, draft); if (!draft) api.refresh?.() }, heal = () => { api.setWork({ afflict: null }); api.refresh?.() }, why = api.mesh?.()?.afflicted?.why
  host.replaceChildren(chips('Burn, freeze, infect', KINDS, a?.kind ?? '', k => k ? set({ kind: k, strain: k === 'infect' ? a?.strain ?? 'bloom' : undefined }) : heal()))
  if (!a) return
  if (a.kind === 'infect') host.append(chips('What moves in', STRAINS, a.strain, strain => set({ strain })))
  host.append(slider('How far', { min: 0.01, max: 1, value: a.amount, reset: 0.5, set: (amount, draft) => set({ amount }, draft) }),
    slider('Starts at height', { value: a.from?.share?.[1] ?? 0, reset: 0, set: (v, draft) => set({ from: v > 0.01 ? { share: [0.5, v, 0.5] } : undefined }, draft) }),
    action('undo', 'Start again', 'Back to the first spark', () => set({ amount: 0.02 })), action('leaf', 'Cure', 'Put it out and heal it', heal)); if (why) host.append(note(why))
}
