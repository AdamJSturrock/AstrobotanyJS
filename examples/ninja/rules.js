// Pith & Fury: the rules, with no drawing, no sound and no clock of their own. The same seed gives the same run on every phone.
// Times are in seconds of game time, places in units of a screen 10 high with its middle at 0, 0.
/** A seeded stream of numbers 0..1. */
export function dice(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const GRAVITY = 8.6, FLOOR = -5.9, LIVES = 3, CHAIN_GAP = 0.75

/**
 * The cast, in the order they turn up: one new face a wave. id: the larder family, seed: which one of it. does: what its inside does to you.
 * wet: its liquid (LIQUIDS below). size: radius in units. hint: said once, the first time. note: for the book.
 */
export const CAST = [
  { id: 'glimquat', name: 'Glimquat', seed: 104, does: 'rainbow', wet: 'juice', size: 0.92, hint: 'Cut it straight across. A full rainbow pays double.', note: 'Nine flavours, all of them orange.' },
  { id: 'vaultpear', name: 'Vaultpear', seed: 101, does: 'geode', wet: 'metal', size: 1.02, hint: 'Rock solid. One cut to crack it, one more to open it.', note: 'Took nine thousand years to grow. You took a second.' },
  { id: 'cradlepod', name: 'Cradlepod', seed: 101, does: 'slow', wet: 'jelly', size: 0.98, hint: 'Its jelly gets into the clock. Everything slows down.', note: 'The lodger was asleep. The lodger is not asleep now.' },
  { id: 'orrerypod', name: 'Orrerypod', seed: 102, does: 'planets', wet: 'sap', size: 1.22, hint: 'Worlds in a pod. Cut it end to end to free them all.', note: 'Four worlds, no survivors, one very good stir-fry.' },
  { id: 'roefig', name: 'Roefig', seed: 120, does: 'eggs', wet: 'haem', size: 0.98, hint: 'The eggs bounce. Swipe those as well.', note: 'They would have been so many little figs.' },
  { id: 'snarlfruit', name: 'Snarlfruit', seed: 100, does: 'bite', wet: 'slime', size: 0.96, hint: 'It bites! Follow its spine, stem to tail. Never across the teeth.', note: 'Started it.' },
  { id: 'emberdrupe', name: 'Emberdrupe', seed: 101, does: 'molten', wet: 'lava', size: 0.95, hint: 'Too hot for a slow blade. Swipe it fast.', note: 'Serve at 900 degrees.' },
  { id: 'voltberry', name: 'Voltberry', seed: 106, does: 'storm', wet: 'plasma', size: 0.96, hint: 'It takes the neighbours with it.', note: 'Tastes of nine volts. Everything does, afterwards.' },
  { id: 'nestquince', name: 'Nestquince', seed: 100, does: 'nest', wet: 'jelly', size: 1.06, hint: 'Something moved in there. Keep cutting.', note: 'Fruit all the way down.' },
  { id: 'helixgourd', name: 'Helixgourd', seed: 100, does: 'twin', wet: 'oil', size: 1.12, hint: 'It mutates your blade. Two cuts for one swipe.', note: 'Your knife is now related to a marrow.' },
  { id: 'bloodmango', name: 'Bloodmango', seed: 102, does: 'heart', wet: 'haem', size: 1.0, hint: 'Cut it as it swells. A heart for a hanky.', note: 'It was only ever pumping for you.' },
  { id: 'hexmelon', name: 'Hexmelon', seed: 108, does: 'honey', wet: 'honey', size: 1.0, hint: 'Honey on the blade. Your chain cannot break while it lasts.', note: 'The tenants want their deposit back.' },
  { id: 'starcarn', name: 'Starcarn', seed: 100, does: 'pull', wet: 'ink', size: 1.0, hint: 'There is a black hole in it. Watch who drops by.', note: 'Contains several hundred thousand stars. May contain nuts.' },
  { id: 'lampion', name: 'Lampion', seed: 100, does: 'none', wet: 'honey', size: 1.0, hint: 'All lamp, no fruit. Mind the paper.', note: 'Somebody left it on.' },
  { id: 'terrarind', name: 'Terrarind', seed: 103, does: 'none', wet: 'juice', size: 1.0, hint: 'There was weather in it.', note: 'You have ended a small summer.' },
  { id: 'murmurplum', name: 'Murmurplum', seed: 118, does: 'none', wet: 'oil', size: 0.96, hint: 'It hums. It stops.', note: 'It was humming your tune.' },
  { id: 'mazenut', name: 'Mazenut', seed: 107, does: 'none', wet: 'latex', size: 0.95, hint: 'It has been thinking about this.', note: 'Knew. Did not mind.' },
  { id: 'graspberry', name: 'Graspberry', seed: 101, does: 'none', wet: 'slime', size: 0.9, hint: 'All arms. No hugs.', note: 'It only wanted the pearl.' },
  { id: 'nautilime', name: 'Nautilime', seed: 100, does: 'none', wet: 'water', size: 0.94, hint: 'One room a year. Count them.', note: 'Three bedrooms, sea view, some damage.' },
  { id: 'gillsimmon', name: 'Gillsimmon', seed: 101, does: 'none', wet: 'froth', size: 0.98, hint: 'It was breathing. Quietly.', note: 'Well read. Badly bound.' },
  { id: 'crescorn', name: 'Crescorn', seed: 105, does: 'eggs', wet: 'acid', size: 1.12, hint: 'Full from end to end, and all of it bounces.', note: 'Not a phone. Do not answer it.' },
  { id: 'wyvernfruit', name: 'Wyvernfruit', seed: 123, does: 'eggs', wet: 'acid', size: 1.0, hint: 'Older than the fruit, those eggs.', note: 'Mother has been informed.' },
  { id: 'coronapple', name: 'Coronapple', seed: 102, does: 'none', wet: 'juice', size: 1.0, hint: 'Royalty. Off with its head.', note: 'The crown is not edible. The rest is not either.' },
  { id: 'obelime', name: 'Obelime', seed: 107, does: 'geode', wet: 'metal', size: 1.02, hint: 'A crystal that has been told about fruit. Two cuts.', note: 'Nobody knows who left it there.' },
]
/** The one you leave alone. */
export const BOMB = { id: 'huffball', name: 'Huffball', seed: 7, does: 'bomb', wet: 'froth', size: 0.86, hint: 'Do. Not. Cut. This.', note: 'We did say.' }
/** Guests of this run join the kinds the rules know. */
export const learn = kinds => { for (const k of kinds) KIND[k.id] = k }
export const KIND = Object.fromEntries([...CAST, BOMB].map((k, i) => [k.id, Object.assign(k, { nth: i })]))
/** How a liquid behaves in the air and on the glass. drag 1/s, bead size, run: units a second down the glass, thick 0..1, glow 0..1, string: how far it draws out, bright: gloss. */
export const LIQUIDS = {
  juice: { drag: 0.5, bead: 1, run: 1.5, thick: 0.55, glow: 0.15, string: 0.3 }, water: { drag: 0.3, bead: 0.85, run: 2.4, thick: 0.4, glow: 0.1, string: 0.1 }, sap: { drag: 1, bead: 1.1, run: 0.6, thick: 0.7, glow: 0.2, string: 0.5 }, haem: { drag: 0.5, bead: 1, run: 1.3, thick: 0.6, glow: 0.08, string: 0.3 },
  oil: { drag: 0.7, bead: 1.1, run: 1.1, thick: 0.5, glow: 0.1, string: 0.4, sheen: 1 }, acid: { drag: 0.3, bead: 0.8, run: 1.9, thick: 0.45, glow: 0.7, string: 0.1 }, slime: { drag: 1.3, bead: 1.35, run: 0.45, thick: 0.85, glow: 0.25, string: 1 }, jelly: { drag: 1.2, bead: 1.7, run: 0.25, thick: 0.95, glow: 0.25, string: 0.2 },
  honey: { drag: 1.5, bead: 1.35, run: 0.3, thick: 0.9, glow: 0.35, string: 1 }, latex: { drag: 1.1, bead: 1.2, run: 0.4, thick: 0.95, glow: 0.05, string: 0.6 }, metal: { drag: 0.1, bead: 0.9, run: 2.8, thick: 1, glow: 0, string: 0, metal: 1 }, lava: { drag: 0.9, bead: 1.2, run: 0.5, thick: 0.9, glow: 1, string: 0.4 },
  plasma: { drag: 1.8, bead: 0.8, run: -0.5, thick: 0.3, glow: 1, string: 0.8 }, ink: { drag: 0.4, bead: 0.9, run: 1.7, thick: 0.95, glow: 0.05, string: 0.1 }, froth: { drag: 1.9, bead: 1.5, run: 0.35, thick: 0.8, glow: 0.05, string: 0.1 },
}
export const BOSS_EVERY = 8
/** What the big one is made of, outside in. hits: cuts each coat takes. */
export const BOSS_COATS = [['coronapple', 4], ['nestquince', 4], ['bloodmango', 3], ['voltberry', 4], ['emberdrupe', 1]]

/** Wave n (from 1) of a run: { fresh: a kind never seen before or null, kinds, launches, boss, end }. A launch: { at, kind, side: which nostril,
 *  aim: -1..1 of half the width where it hangs, top: how high, turn, tilt, luck: a number of its own }. Pure. */
export function waveOf(seed, n, { calm = false, crop = [] } = {}) {
  if (crop.length && (calm || n % BOSS_EVERY)) return mixed(seed, n, { calm, crop })
  const r = dice(`${seed}/${n}`), known = Math.min(CAST.length, n + 1), fresh = n === 1 ? CAST[0] : CAST[n] ?? null, launches = [], up = (at, kind, side, aim) => launches.push({ at: +at.toFixed(3), kind: kind.id, side: side < 0 ? -1 : 1, aim: Math.max(-0.62, Math.min(0.62, aim)), top: 0.6 + 2.9 * r(), turn: (r() - 0.5) * 2.4, tilt: (r() - 0.5) * 2.6, luck: r() })
  if (!calm && n % BOSS_EVERY === 0) return { n, fresh: null, kinds: BOSS_COATS.map(c => c[0]), launches: [], boss: { hits: BOSS_COATS.map(([id, h]) => [id, h + Math.floor(n / BOSS_EVERY / 2)]), seconds: 24 }, end: 26 }
  // Who is in season: the newcomer, its predecessors, and one or two old friends.
  const kinds = [...new Set([fresh, CAST[known - 2], CAST[known - 3], CAST[Math.floor(r() * known)], CAST[Math.floor(r() * known)]].filter(Boolean))], pick = () => kinds[Math.floor(r() * kinds.length)], hard = Math.min(1, (n - 1) / 14)
  let t = 0.35; if (fresh) { up(t, fresh, r() - 0.5, (r() - 0.5) * 0.3); t += n < 3 ? 1.5 : 1.9 }
  const groups = calm ? 5 : 4 + Math.round(3 * hard)
  for (let g = 0; g < groups; g++) {
    const how = r(), many = Math.min(6, 1 + Math.floor(r() * (1.6 + 3.6 * hard + Math.min(1.4, n * 0.35)))), bomb = !calm && n >= 3 && r() < 0.2 + 0.3 * hard
    if (how < 0.4) for (let i = 0; i < many; i++) up(t + i * 0.1, pick(), i % 2 - 0.5, (i - (many - 1) / 2) * 1.15 / Math.max(2, many - 1)) // a fan, all at once
    else if (how < 0.7) { const s = r() < 0.5 ? 1 : -1; for (let i = 0; i < many; i++) up(t + i * (0.34 - 0.12 * hard), pick(), s, s * (0.55 - 1.1 * i / Math.max(1, many - 1))) } // a sweep across
    else for (let i = 0; i < many; i++) up(t + i * 0.26, pick(), r() - 0.5, (r() - 0.5) * 1.1)
    if (bomb) up(t + 0.12 + r() * 0.3, BOMB, r() - 0.5, (r() - 0.5) * 1.1)
    t += (calm ? 2.6 : 2.35 - 0.75 * hard) + many * 0.12
  }
  return { n, fresh, kinds: kinds.map(k => k.id), launches: launches.sort((a, b) => a.at - b.at), boss: null, end: t + 0.6 }
}

/** The same wave with guests in it: two or three things nobody has seen before for every known face. The heroes turn up in their own order, one every other wave. */
function mixed(seed, n, { calm, crop }) {
  const r = dice(`${seed}/${n}/guests`), met = Math.min(CAST.length, 1 + Math.ceil(n / 2)), old = n % 2 ? CAST[met - 1] : null, guest = i => crop[((i % crop.length) + crop.length) % crop.length], fresh = old ?? guest(n * 2 - 4)
  const cast = [...new Set([fresh, ...(n === 1 ? [guest(0)] : [guest(n * 2 - 4), guest(n * 2 - 3), guest(n > 2 ? n * 2 - 6 : 2)]), CAST[Math.floor(r() * met)], ...(n > 5 ? [guest(Math.floor(r() * n * 2))] : [])])], plain = waveOf(seed, n, { calm }), swap = new Map()
  // The plain wave keeps its shape and its timing; who is in it changes.
  const launches = plain.launches.map((l, i) => l.kind === BOMB.id ? l : { ...l, kind: i === 0 && plain.fresh ? fresh.id : swap.get(l.kind + i % 3) ?? (() => { const k = cast[Math.floor(r() * cast.length)].id; swap.set(l.kind + i % 3, k); return k })() })
  return { ...plain, fresh, kinds: cast.map(k => k.id), launches }
}

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Times the points for the chain you are on. */
export const worth = chain => chain < 3 ? 1 : chain < 6 ? 2 : chain < 10 ? 3 : 4
const CHEERS = [[3, 'Juicy'], [5, 'Outrageous'], [8, 'Unhygienic'], [12, 'Call a mop'], [18, 'Bless you!']]
export const cheer = chain => CHEERS.filter(c => chain === c[0])[0]?.[1] ?? null

/**
 * One run. mode: 'harvest' (three hankies), 'today' (the same, on the day's seed), 'daydream' (nothing to lose).
 * cut(what) and miss(kind) say what happened and return what it meant: { points, chain, times, effects: [names], lives, over, say }.
 */
export function createRun({ mode = 'harvest', seed = 'now', lives = LIVES, crop = [] } = {}) {
  learn(crop)
  const calm = mode === 'daydream', s = { mode, seed: mode === 'today' ? `day ${seed}` : seed, calm, score: 0, lives, chain: 0, best: 0, last: -9, honey: 0, twin: 0, dull: 0, cuts: 0, fruits: 0, freed: 0, over: false, seen: new Set() }
  const link = t => { s.chain = t - s.last < CHAIN_GAP || t < s.honey ? s.chain + 1 : 1; s.last = t; s.best = Math.max(s.best, s.chain) }
  const lose = effects => { if (calm) return; s.lives--; effects.push('ouch'); if (s.lives <= 0) { s.lives = 0; s.over = true } }
  return Object.assign(s, {
    crop, wave: n => waveOf(s.seed, n, { calm, crop: s.crop }),
    /**
     * A blade went through something. t: game time, kind: its id, part: true for a piece that was cut before, along: 0 straight across its axis .. 1 end to end, speed: units a second,
     * cracked: this geode has had its first cut, freed: planets let go, swell: 0..1 how far a heart has swollen, boss: { left } hits the coat still takes.
     */
    cut({ t, kind, part = false, along = 0, speed = 20, cracked = false, freed = 0, swell = 0, boss = false }) {
      const k = KIND[kind], effects = []; let points = part ? 5 : 10
      if (s.over || t < s.dull) return { points: 0, chain: s.chain, times: 1, effects: ['dull'], split: false, lives: s.lives, over: s.over, say: null }
      if (k.does === 'bomb') { s.chain = 0; s.cuts++; effects.push('bomb'); lose(effects); return { points: 0, chain: 0, times: 1, effects, split: true, lives: s.lives, over: s.over, say: null } }
      if (!part && !boss) {
        if (k.does === 'bite' && along < 0.6) { s.dull = t + 1.3; s.chain = 0; return { points: 0, chain: 0, times: 1, effects: ['bite'], split: false, lives: s.lives, over: false, say: 'Bitten' } }
        if (k.does === 'molten' && speed < 9) { s.chain = 0; return { points: 0, chain: 0, times: 1, effects: ['sizzle'], split: false, lives: s.lives, over: false, say: 'Too slow' } }
        if (k.does === 'geode' && !cracked) { link(t); s.score += 5; return { points: 5, chain: s.chain, times: 1, effects: ['crack'], split: false, lives: s.lives, over: false, say: null } }
      }
      link(t); s.cuts++; if (!part) { s.fruits++; s.seen.add(kind) }
      if (!part && !boss) {
        if (k.does === 'rainbow' && along < 0.45) { points *= 2; effects.push('rainbow') }
        if (k.does === 'geode') { points = 30; effects.push('open') }
        if (k.does === 'slow') effects.push('slow')
        if (k.does === 'planets') { points += freed * 15; s.freed += freed; effects.push('planets') }
        if (k.does === 'eggs') effects.push('eggs'); if (k.does === 'storm') effects.push('storm'); if (k.does === 'nest') effects.push('nest'); if (k.does === 'pull') effects.push('pull')
        if (k.does === 'twin') { s.twin = t + 6; effects.push('twin') }
        if (k.does === 'honey') { s.honey = t + 4; effects.push('honey') }
        if (k.does === 'heart' && swell > 0.5) { points = 25; effects.push('heart'); if (!calm && s.lives < LIVES) s.lives++ }
        if (k.does === 'bite') points = 25; if (k.does === 'molten') points = 20
      }
      if (boss) points = 15
      const times = worth(s.chain); points *= times; s.score += points; return { points, chain: s.chain, times, effects, split: true, lives: s.lives, over: false, say: cheer(s.chain) }
    },
    /** An egg, a planet or a moon caught in the air. */
    catch(t) { link(t); const points = 3 * worth(s.chain); s.score += points; return { points, chain: s.chain, times: worth(s.chain), effects: [], lives: s.lives, over: false, say: cheer(s.chain) } },
    /** A whole one fell back. */
    miss(kind) { const effects = []; s.chain = 0; if (KIND[kind].does !== 'bomb') lose(effects); return { points: 0, chain: 0, effects, lives: s.lives, over: s.over, say: null } },
    /** The big one is open, or got away. */
    boss(won) { const points = won ? 250 : 0, effects = [won ? 'won' : 'fled']; s.score += points; if (won && !calm && s.lives < LIVES) s.lives++; return { points, chain: s.chain, effects, lives: s.lives, over: s.over, say: won ? 'Juiced' : 'It got away' } },
  })
}
