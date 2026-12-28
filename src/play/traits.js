// What a species does when somebody comes near, drawn from its own body and temperament: a jawed hunter snaps, a glowing reed
// lights the path, a shy frill hides, a thorny thing defends itself. Any of the families gives an answer, and the same genome
// always gives the same one. A game may change any of it: traitsOf(genome, { snap: null, light: { reach: 6 } }).
import { CALM } from '../motion.js'
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'

const { min, max } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x))
/** Every behaviour and what it means. Times in seconds, reach in metres. */
export const TRAITS = {
  light: 'glows as you come near and fades behind you',
  follow: 'turns its heads to watch you',
  lure: 'opens, brightens and sways to draw you in',
  snap: 'draws back, then strikes at you and holds shut',
  grab: 'bends down and holds you for a while',
  spit: 'swells and throws a burst of glowing spores',
  hide: 'folds down into the ground until you have gone',
  defend: 'stings whoever picks, chops or bumps into it',
  alarm: 'calls out, and the call runs from plant to plant',
  heal: 'gives strength to whoever stands beside it, until it runs dry',
  sleep: 'closes for the day or the night; footsteps wake it',
}
// Words in a family's own description that give its nature away, for what the genes alone do not say.
const NATURE = {
  snap: /snap|\bjaw|\btrap|strik|\bhunt|carniv|\bbit(e|es|ing)\b|\bmaw|gulp|fang|lunge/i, grab: /tentacl|\bwhip|\blash|grasp|clutch|\bfingers?\b|snare|beckon|\bclaw/i, lure: /\blure|angler|nectar|honey|perfume|scent|\bbait|attract/i,
  spit: /\bspores?\b|\bpuff|cannon|geyser|\bburst|shoots?\b.*seed|spray|smok/i, light: /lantern|\blamp|firefl|candle|beacon|foxfire|bioluminesc|\bglow|ember|\btorch|\bstars?\b/i, follow: /\beyes?\b|\bgaze|\bwatch|sunflower|periscope|\bsees?\b|\biris/i,
  alarm: /\bbells?\b|chime|\bring(s|ing)\b|drum|\bnerve|murmur|network|whisper|\bcolony|\bhum\b|synap/i, heal: /lotus|\bheart|\bmilk|\bbalm|\bhealing|\bmoss|\bspring\b|nurs/i, hide: /\bhid(e|es|ing)\b|withdraw|retract|\bshy\b|flinch|pull(s)? (in|down)/i, sleep: /night-?bloom|moonflower|at night|at dusk|by day|sleep/i,
  defend: /\bspin(e|es|y)\b|thorn|cact|needle|nettle|barb|bristl|prickl|armou?r/i,
}

/**
 * traitsOf(genome, change = {}) -> { [trait]: options, temper, tool, health, regrow }.
 * genome: a whole one, from resolve(), grow() or mesh.userData.plant.genome. temper: gentle, curious, shy or fierce. tool: what
 * brings it down ('chop', 'mine' for stone and crystal, 'dig' for what is lower than a knee). health: how many blows that takes.
 * regrow: seconds until a felled one stands again. change: options to lay over the drawn ones; null takes a trait away.
 */
export function traitsOf(genome, change = {}) {
  const g = { ...CALM, ...genome.genes }, f = FAMILIES.get(genome.family) ?? {}, r = new Rng(`play:${rootOf(genome.family)}:${genome.seed}`), H = genome.height ?? 1, words = `${f.name} ${f.echo} ${f.about}`
  const says = k => NATURE[k].test(words) || NATURE[k].test(genome.family) ? 1 : 0, own = r.fork('own'), roll = {}; for (const k in TRAITS) roll[k] = own.next()
  // How strongly each trait calls, about 0..2. Above 1 the species has it.
  const lit = max(g.run, g.dots, g.ring, g.spark), night = /night|moon|dusk|lantern|noct/i.test(words + genome.family), call = {
    snap: says('snap') * 0.8 + (g.shut > 0.5 ? 0.5 : 0) + (g.snap > 0.75 && g.shut > 0.3 ? 0.4 : 0) + (g.shy < -0.2 ? 0.4 : 0),
    grab: says('grab') * 0.85 + (g.coil > 0.5 ? 0.35 : 0) + (g.shy < 0 ? 0.35 : 0) + (g.restless > 0.8 ? 0.2 : 0) + roll.grab * 0.15,
    lure: says('lure') * 0.75 + (genome.tip === 'lantern' ? 0.2 : 0) + (/lure|angler|bait/.test(genome.family + f.about) ? 0.4 : 0) + roll.lure * 0.4,
    spit: says('spit') * 0.75 + (f.habitat === 'rot' ? 0.2 : 0) + roll.spit * 0.5,
    light: says('light') * 0.6 + (genome.tip === 'lantern' ? 0.6 : 0) + lit * 0.3 + g.veins * 0.2 + (f.habitat === 'rot' ? 0.15 : 0) + roll.light * 0.35,
    follow: says('follow') * 1.02 + (g.shy < 0.1 ? 0.5 : 0) + g.restless * 0.2 + roll.follow * 0.65,
    alarm: says('alarm') * 0.8 + g.ripple * 0.7 + (g.flash > 0.5 ? 0.3 : 0) + roll.alarm * 0.45,
    hide: says('hide') * 0.5 + (g.shy > 1 ? 0.9 : 0) + g.sink * 0.9 + (g.shy > 0.6 && H < 2 ? 0.35 : 0) + g.whole * 0.3 + roll.hide * 0.35,
    defend: says('defend') * 0.6 + g.bristle * 0.8 + ((g.thorns ?? 0) > 0.2 ? 0.7 : 0) + ((g.barbs ?? 0) + (g.hooks ?? 0) > 0.3 ? 0.5 : 0) + roll.defend * 0.4,
    heal: says('heal') * 0.75 + (g.shy > 0 && g.throb > 0.3 ? 0.3 : 0) + roll.heal * 0.55,
    sleep: says('sleep') * 0.7 + (f.habitat === 'bloom' ? 0.4 : 0) + roll.sleep * 0.7,
  }
  // One that strikes does not also hide, and one that holds you does not heal you.
  if (call.snap > 1) call.hide = call.heal = 0; if (call.grab > 1) call.hide = call.heal = 0; if (call.hide > 1) call.follow = call.lure = 0
  let has = Object.keys(call).filter(k => call[k] > 1); if (!has.length) has = [Object.keys(call).reduce((a, b) => call[b] > call[a] ? b : a)]
  // Quick ones act quickly, wary ones notice you from further off. Sizes grow slower than the plant: a tree does not strike across a field.
  const span = 0.8 + Math.sqrt(clamp(H, 0.2, 25)) * 1.1, keen = 0.75 + g.sense * 0.5, slow = 1.5 - g.snap, make = {
    light: () => ({ reach: span * 1.9 * keen, glow: 1.2 + lit, fade: 2.5 }),
    follow: () => ({ reach: span * 2.2 * keen, lean: clamp(0.18 - g.shy * 0.12, 0.08, 0.35), turn: 0.9 }),
    lure: () => ({ reach: span * 2.6 * keen, every: 9 }),
    snap: () => ({ reach: 0.45 + H * 0.75, ready: 0.35 * slow + 0.15, hold: 0.8 + g.recover * 0.12, rest: 2 + g.recover * 0.2, damage: 1 + (H > 1.5 ? 1 : 0) }),
    grab: () => ({ reach: 0.4 + H * 0.7, ready: 0.3 * slow + 0.1, hold: 2.2, rest: 5 }),
    spit: () => ({ reach: span * 2.4, ready: 0.7, rest: 4.5, shots: 3 + Math.floor(roll.spit * 4), speed: 5.5, damage: 1 }),
    hide: () => ({ reach: span * 1.1 * keen, rest: 1.5 + min(4, g.recover * 0.4) }),
    defend: () => ({ reach: 0.25 + H * 0.12, rest: 1.6, damage: 1 }),
    alarm: () => ({ reach: span * 1.3 * keen, spread: 3 + span, speed: 7, hops: 6, rest: 10 }),
    heal: () => ({ reach: span * 0.9, every: 1, amount: 1, store: 5, refill: 40 }),
    sleep: () => ({ when: night ? 'day' : 'night', wake: 1.2 + H * 0.2, stay: 8 }),
  }
  const out = {}; for (const k of Object.keys(TRAITS)) if (has.includes(k)) out[k] = make[k]()
  for (const k in change) if (change[k] === null || change[k] === false) delete out[k]; else if (TRAITS[k]) out[k] = { ...(out[k] ?? make[k]()), ...(change[k] === true ? {} : change[k]) }; else out[k] = change[k]
  const stone = (g.crystal ?? 0) > 0.5 || f.habitat === 'stone' || /crystal|stone|rock|geode|mineral|glass/i.test(`${f.name} ${genome.family}`)
  out.temper ??= out.snap || out.grab || out.spit ? 'fierce' : out.hide ? 'shy' : out.follow || out.lure ? 'curious' : 'gentle'
  out.tool ??= stone ? 'mine' : H < 0.6 ? 'dig' : 'chop'; out.health ??= Math.round(clamp(1 + H * 1.3 + (stone ? 2 : 0), 1, 14)); out.regrow ??= Math.round(60 + 60 * Math.sqrt(clamp(H, 0.2, 30)))
  return out
}
