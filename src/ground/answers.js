// How each kind of ground answers when something stands on it. Data only: press.js does the pressing, src/three/press.js the light.
//   sink: metres a grown walker goes in. rim: share of what is pressed down that comes up round it. wall: how steep a side may stand (metres up for one along); looser ground
//   slides until it is flatter. heal: seconds until half of the mark is gone, 0 never. edge: how ragged the mark is, 0..1. plate: metres across the pieces a crust breaks into, 0 none; they tip.
//   tone: how bright what was pressed is, 1 as before. bare, under: how much another colour shows in the floor, and which of the ground's colours. wet: how much water comes up in it. shine: slick.
//   glow, light, fade: how bright it lights up, in which of its colours, and for how many seconds. run: metres a second the light travels outward, along threads; 0 it stays under the foot.
//   path: what the light keeps to: threads, cracks, points (single grains that twinkle) or rings that widen.
//   spark: twinkling in cracks and grains. crumble: loose bits thrown up. puff: how much of that floats. firm: still water, ice and glass in it take no mark. voice: what it sounds like. say: in words.
const NONE = { sink: 0, rim: 0, wall: 2, heal: 0, edge: 0.4, plate: 0, tone: 0.85, bare: 0, under: 'rockDark', wet: 0, shine: 0, glow: 0, light: 'glow', fade: 4, run: 0, path: 'threads', spark: 0, crumble: 0, puff: 0, firm: false, voice: 'soft', say: '' }
const a = (say, o) => ({ ...NONE, ...o, say })

export const ANSWERS = {
  // Loose and dry: they keep a print, or slide shut.
  sporedust: a('Velvet, and deep. It keeps every toe, and a little of it flies off.', { path: 'points', sink: 0.095, rim: 0.3, wall: 2.6, edge: 0.5, tone: 0.86, crumble: 1, puff: 0.8, glow: 0.22, light: 'spore', fade: 3, voice: 'puff' }),
  emberash: a('Soft as snow, with embers still breathing in the floor of the print.', { sink: 0.085, rim: 0.26, wall: 3, edge: 0.6, tone: 0.55, glow: 0.75, light: 'lava', fade: 9, spark: 0.9, crumble: 0.7, puff: 0.6, voice: 'puff' }),
  emberveil: a('Step through the ash and the fire under it opens like an eye.', { sink: 0.05, rim: 0.3, wall: 3, edge: 0.8, tone: 0.5, bare: 0.4, under: 'lava', glow: 1.25, light: 'lava', fade: 15, run: 0.3, spark: 0.5, crumble: 0.6, puff: 0.5, voice: 'puff' }),
  crystalsand: a('It slides back in from the sides, glittering as it goes.', { path: 'points', sink: 0.06, rim: 0.72, wall: 0.62, heal: 120, edge: 0.3, tone: 0.92, spark: 0.7, light: 'gem', glow: 0.25, fade: 2.5, crumble: 0.45, voice: 'sand' }),
  litter: a('Leaves crackle, sink to the black humus, and slowly rise again.', { sink: 0.05, rim: 0.4, wall: 1.3, heal: 25, edge: 1, tone: 0.7, bare: 0.35, crumble: 0.9, puff: 0.3, voice: 'crackle' }),
  // Loose pieces: they shift and knock.
  bonegravel: a('Old bones shift, tip and knock together.', { path: 'cracks', sink: 0.032, rim: 0.65, wall: 1, edge: 0.8, plate: 0.06, tone: 0.8, crumble: 0.8, voice: 'knock' }),
  coralrubble: a('Dead coral clinks aside, and the living bits blush.', { path: 'cracks', sink: 0.034, rim: 0.6, wall: 1.1, edge: 0.8, plate: 0.065, tone: 0.85, glow: 0.4, light: 'coral', fade: 5, run: 0.8, crumble: 0.8, voice: 'knock' }),
  glassshingle: a('Glass tips over glass, and every edge catches the light.', { path: 'cracks', sink: 0.024, rim: 0.55, wall: 1.2, edge: 0.6, plate: 0.075, tone: 1, glow: 0.35, light: 'gem', fade: 2.2, spark: 1, run: 3, crumble: 0.6, firm: false, voice: 'chime' }),
  // Crusts: plates that crack and tip.
  glowclay: a('The baked crust cracks into plates that tip, and the heat looks out between them.', { path: 'cracks', sink: 0.042, rim: 0.3, wall: 4, edge: 0.6, plate: 0.105, tone: 0.8, glow: 1.1, light: 'lava', fade: 10, run: 0.5, crumble: 0.7, voice: 'crack' }),
  saltpolygon: a('Thin salt snaps underfoot, and brine stains the break.', { path: 'cracks', sink: 0.026, rim: 0.4, wall: 4, edge: 0.6, plate: 0.1, tone: 0.8, bare: 0.4, under: 'pig', wet: 0.5, crumble: 0.8, firm: true, voice: 'crack' }),
  saltpan: a('Curled plates of salt give way and stand on edge, brine shining under them.', { path: 'cracks', sink: 0.04, rim: 0.4, wall: 4, edge: 0.5, plate: 0.13, tone: 0.8, bare: 0.3, under: 'pig', wet: 0.5, crumble: 0.7, firm: true, voice: 'crack' }),
  combcrust: a('The wax skin breaks cell by cell, and lets out what light was in it.', { path: 'cracks', sink: 0.042, rim: 0.2, wall: 4, edge: 0.4, plate: 0.055, tone: 0.6, glow: 0.85, light: 'glow', fade: 6, crumble: 0.6, voice: 'crack' }),
  // Cold.
  lumice: a('Snow packs to blue over the ice, and something far below answers.', { path: 'cracks', sink: 0.055, rim: 0.34, wall: 4, edge: 0.7, tone: 0.95, bare: 0.55, under: 'iceDeep', glow: 0.55, light: 'glow', fade: 5, run: 2.2, crumble: 0.6, firm: true, voice: 'snow' }),
  hoarfrost: a('Frost melts under you to black wet ground, and creeps back over it.', { path: 'points', sink: 0.016, rim: 0.1, wall: 2, heal: 26, edge: 1, tone: 0.45, bare: 0.92, under: 'rockDark', wet: 1, crumble: 0.25, voice: 'snow' }),
  // Wet.
  biosilt: a('Cold light wakes in the mud and runs away from your foot.', { path: 'points', sink: 0.075, rim: 0.5, wall: 1.25, heal: 60, edge: 0.3, tone: 0.6, wet: 1, glow: 1.2, light: 'glow', fade: 5, run: 0.9, spark: 0.35, voice: 'mud' }),
  oilmud: a('Slick mud squeezes up, and oil draws colours in every step.', { path: 'rings', sink: 0.07, rim: 0.5, wall: 1, heal: 45, edge: 0.25, tone: 0.75, wet: 0.8, shine: 1, voice: 'mud' }),
  peat: a('It gives a long way, and black water wells up in the hole.', { sink: 0.085, rim: 0.32, wall: 1.5, heal: 30, edge: 0.7, tone: 0.5, wet: 1, firm: true, voice: 'mud' }),
  tar: a('Tar takes your foot slowly, stretches, and slowly lies flat again.', { path: 'rings', sink: 0.075, rim: 0.65, wall: 0.55, heal: 7, edge: 0.1, tone: 0.6, shine: 1, voice: 'goo' }),
  slimefilm: a('Slime parts, shines, and closes over where you were.', { path: 'rings', sink: 0.055, rim: 0.65, wall: 0.7, heal: 3.2, edge: 0.1, tone: 0.85, shine: 1, glow: 0.8, light: 'glow', fade: 3.5, voice: 'goo' }),
  goo: a('It dents, wobbles, and swells shut behind you.', { path: 'rings', sink: 0.09, rim: 0.7, wall: 0.7, heal: 2.4, edge: 0, tone: 0.9, shine: 1, glow: 0.4, light: 'goo', fade: 2.5, run: 0.7, voice: 'goo' }),
  // Growing.
  breathmoss: a('Moss holds the shape of your foot for a breath, then springs back.', { path: 'points', sink: 0.085, rim: 0.08, wall: 1.5, heal: 6, edge: 0.5, tone: 0.62, glow: 0.55, light: 'glow', fade: 4, run: 0.7, firm: true, voice: 'moss' }),
  sporecarpet: a('Pinhead caps bow under you and light up, ring after ring.', { path: 'points', sink: 0.055, rim: 0.05, wall: 1.7, heal: 9, edge: 0.6, tone: 0.65, glow: 1, light: 'glow2', fade: 5, run: 1, spark: 0.3, crumble: 0.8, puff: 1, voice: 'moss' }),
  fungalmat: a('The threads feel you, and pass it on in light.', { sink: 0.04, rim: 0.14, wall: 1.5, heal: 16, edge: 0.5, tone: 0.62, glow: 1.3, light: 'glow', fade: 5, run: 1.2, voice: 'moss' }),
  rootcarpet: a('The roots do not give. They carry the news of you away as light.', { sink: 0.022, rim: 0.1, wall: 1.2, heal: 8, edge: 0.5, tone: 0.7, glow: 1.2, light: 'glow', fade: 4, run: 2.2, voice: 'wood' }),
  silkfloor: a('The whole web dips, trembles, and pulls itself tight.', { sink: 0.06, rim: 0, wall: 0.6, heal: 0.7, edge: 0, tone: 1.1, glow: 0.8, light: 'glow', fade: 2.5, run: 3, spark: 0.4, voice: 'string' }),
  // Alive.
  veinflesh: a('The skin blanches where you stand, and its veins race.', { sink: 0.06, rim: 0.4, wall: 0.95, heal: 2.6, edge: 0, tone: 1, bare: 0.4, under: 'bone', shine: 0.4, glow: 1, light: 'glow', fade: 3, run: 1.6, voice: 'flesh' }),
  scalehide: a('Something very large feels you. The hide dimples, and a shiver runs off.', { path: 'rings', sink: 0.035, rim: 0.3, wall: 0.8, heal: 1.4, edge: 0, tone: 0.8, glow: 0.45, light: 'glow', fade: 2, run: 2.6, voice: 'flesh' }),
  chitinplate: a('The armour dips plate by plate, light in its seams, and clicks back.', { path: 'cracks', sink: 0.026, rim: 0.2, wall: 4, heal: 1.1, edge: 0, plate: 0.17, tone: 0.95, glow: 0.9, light: 'glow', fade: 2.4, run: 2.8, voice: 'knock' }),
  metalscale: a('Living metal dips, rings, and settles bright.', { path: 'rings', sink: 0.022, rim: 0.3, wall: 4, heal: 1.2, edge: 0, plate: 0.12, tone: 1.25, glow: 0.5, light: 'metal', fade: 1.8, run: 5, spark: 0.8, voice: 'chime' }),
  // Hard: nothing sinks. Damp soles, dust, and a sound.
  crystalscree: a('It does not give. It chimes, and sparks run through the cracks.', { path: 'cracks', tone: 1.1, heal: 5, glow: 1.3, light: 'gem', fade: 2.6, run: 2.6, spark: 1.2, crumble: 0.35, voice: 'chime' }),
  obsidian: a('Black glass rings under you, and light flickers in its breaks.', { path: 'cracks', tone: 1.5, heal: 7, wet: 0.2, glow: 0.8, light: 'lava', fade: 1.8, run: 3.4, spark: 0.9, voice: 'chime' }),
  agatefloor: a('Polished stone keeps only the damp of your soles, and hums along its rings.', { path: 'rings', tone: 0.48, heal: 9, wet: 0.7, glow: 0.55, light: 'pig2', fade: 2.4, run: 1.8, voice: 'chime' }),
  rimpools: a('Warm water jumps from your foot and dries on the stone.', { path: 'rings', tone: 0.62, heal: 11, wet: 1, glow: 0.25, light: 'glow2', fade: 2, run: 1, crumble: 0.3, firm: true, voice: 'splash' }),
  basalttiles: a('Rock. It keeps the wet of your soles for a moment, and nothing else.', { path: 'cracks', tone: 0.42, heal: 8, wet: 0.7, crumble: 0.12, voice: 'stone' }),
  lichenpave: a('Rock takes nothing. The lichen bruises pale where you trod.', { tone: 1.15, heal: 60, bare: 0.4, under: 'leafPale', crumble: 0.2, voice: 'stone' }),
}
/** The answer for a kind of ground, or your own numbers over it: answerOf('goo', { heal: 9 }). A kind nobody has described takes a shallow plain print. */
export function answerOf(kind, own = {}) { return { ...(ANSWERS[kind] ?? { ...NONE, sink: 0.03, rim: 0.3, heal: 60, say: 'It gives a little.' }), ...own } }
