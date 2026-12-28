// The Studio's sound: the plant on show, in its own voice (src/voice.js). Off until the Voice button is pressed.
import { createChorus } from '../src/three/voice.js'
import { world } from '../src/three/material.js'
import { words } from './load.js'

let chorus = null, enabled = false, timer = 0, held = false
const HERE = { at: [0, 1.2, 5], right: [1, 0, 0] }

export function isAudioOn() { return enabled }

/** Must be called from a press, as the button does. */
export function setAudio(on) {
  enabled = !!on
  if (enabled) {
    chorus ??= createChorus(null, { volume: 0.7, limit: 4, density: 0.7 })
    chorus.start().then(ok => { if (!ok) enabled = false })
    clearInterval(timer); timer = setInterval(() => { // a slow tick is enough for one plant that stays where it is
      if (document.hidden) return
      const hand = world.touch.value.w > 0.2; if (hand && !held && shown) chorus.touch(shown); held = hand
      chorus.setSeason(world.season.value); chorus.update(HERE)
    }, 120)
  } else { clearInterval(timer); chorus?.stop() }
  return enabled
}

let shown = null, asked = null
/** The plant on show speaks, and goes on speaking now and then while it is there. Does nothing while the sound is off. */
export async function playPlantVoice(genome) {
  if (!enabled || !genome) return; const mine = asked = genome; await words(); if (!enabled || mine !== asked) return
  if (shown) chorus.remove(shown)
  shown = { genome, position: [0, 0, 0] }; chorus.add(shown)
  const say = n => { if (!enabled) return; if (chorus.playing) chorus.call(shown); else if (n) setTimeout(() => say(n - 1), 150) }; say(8) // the first press may still be waking the speakers
}
