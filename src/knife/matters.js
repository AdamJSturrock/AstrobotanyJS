// The matters: what a thing is made of, how it answers a slow blade, and how it sounds. Plain data; src/three/knife-paint.js paints them,
// blade.js runs the answers (its ANSWER says what each number means), sound.js plays them.
//   body    what bodyOf() takes (body.js).   slice: how thick a slice is, metres. slices: after so many a new piece is fetched
//   answer  see ANSWER.   ends: what a finished slice does: 'fall' | 'roll' | 'shatter' | 'crumble' | 'flop' | 'drift' | 'close'
//   crumbs  { many, size, shape: 'grain' | 'flake' | 'shard' | 'bead', wild }   strings { many, long, thick }   flow { much, thick, slow, from }
//   colours the paint's palette, then light: the halo of the room.   sound: see sound.js
const M = {}
const matter = (id, name, say, rest) => { M[id] = { id, name, say, slice: 0.24, slices: 5, crumbs: null, strings: null, flow: null, holds: null, second: false, ...rest } }

matter('soap', 'Moon soap', 'It curls off the blade in one long roll, and the bands inside keep their order.', {
  body: { shape: 'bar', long: 2.3, high: 1.02, deep: 1.25, ends: 0.1 }, slice: 0.05, slices: 12, ends: 'roll', answer: { dent: 0.02, drag: 0.42, curl: 0.085, lean: 0 },
  crumbs: { many: 26, size: 0.018, shape: 'flake', wild: 0.35 }, colours: ['#ff9fc4', '#fff0e6', '#8fe0d8', '#7b6be0', '#ffd27a'], light: '#ffb7d6', sound: { kind: 'shave', tone: 1500, wet: 0.1 } })
matter('honeycomb', 'Star honeycomb', 'The wax gives with a snap. The honey does not want to let go.', {
  body: { shape: 'pillow', long: 2.2, high: 1.05, deep: 1.35, ends: 0.16, lump: 0.05, grain: 2.6 }, slice: 0.3, ends: 'fall', answer: { dent: 0.075, drag: 0.72, slip: 0.05, lean: 0.62 },
  crumbs: { many: 34, size: 0.03, shape: 'flake', wild: 0.6 }, strings: { many: 30, long: 0.95, thick: 0.02 }, flow: { much: 0.55, thick: 0.045, slow: 0.7, from: 'face' }, colours: ['#ffb21a', '#ff7a00', '#ffe9ad', '#d98a1f', '#fff6c9'], light: '#ffb63d', sound: { kind: 'snap', tone: 700, wet: 0.8 } })
matter('glass', 'Emberglass', 'Seven skins of cold glass, each with its own note, over something that never cooled.', {
  body: { shape: 'dome', long: 2.3, high: 1.2, deep: 1.4, ends: 0.8 }, slice: 0.26, ends: 'shatter', answer: { dent: 0.004, drag: 0.6, slip: 0.1, layers: 7, lean: 0.12, keep: 0 },
  crumbs: { many: 60, size: 0.022, shape: 'shard', wild: 1 }, flow: { much: 0.8, thick: 0.09, slow: 0.55, from: 'core', hot: true }, colours: ['#2456ff', '#2fd0ff', '#8d4dff', '#ff5a1a', '#ffd76a'], light: '#5a8cff', sound: { kind: 'chime', tone: 1250, wet: 0.25 } })
matter('jelly', 'Aquarium jelly', 'It shivers before you touch it. What swims inside moves politely out of the way.', {
  body: { shape: 'scallop', long: 2.1, high: 1.12, deep: 1.3, ends: 0.2 }, slice: 0.36, ends: 'flop', answer: { dent: 0.17, keep: 0.4, drag: 0.3, spring: 1, damp: 2.2, lean: 0.5 },
  crumbs: { many: 12, size: 0.03, shape: 'bead', wild: 0.4 }, holds: [['embryo', 5, 0.2], ['pearl', 12, 0.05], ['planet', 3, 0.14]], colours: ['#12e6b4', '#1660ff', '#c24dff', '#eafffa', '#ff8ad0'], light: '#48ecd0', sound: { kind: 'squelch', tone: 210, wet: 0.9 } })
matter('sand', 'Kinetic dune', 'It cuts like butter, stands a moment, and then remembers that it is sand.', {
  body: { shape: 'block', long: 2.2, high: 1.05, deep: 1.25, ends: 0.03 }, slice: 0.24, ends: 'crumble', answer: { dent: 0.03, drag: 0.5, lean: 0.2 },
  crumbs: { many: 2200, size: 0.0085, shape: 'grain', wild: 0.35 }, colours: ['#ff6f91', '#7b4ae8', '#26c6c9', '#ffc36b', '#fff1dc'], light: '#ff9bb0', sound: { kind: 'sift', tone: 2600, wet: 0 } })
matter('chocolate', 'Midnight shell', 'A shell that cracks like thin ice. Then the lagoon it was keeping comes out to look at you.', {
  body: { shape: 'loaf', long: 2.2, high: 1.0, deep: 1.3, ends: 0.3 }, slice: 0.3, ends: 'fall', answer: { dent: 0.012, drag: 0.25, slip: 0.045, lean: 0.4 },
  crumbs: { many: 46, size: 0.034, shape: 'shard', wild: 0.8 }, flow: { much: 1, thick: 0.1, slow: 0.7, from: 'core' }, colours: ['#2a120c', '#5a2a18', '#1fd6c2', '#0b6fb0', '#ffce73'], light: '#35d9c8', sound: { kind: 'crack', tone: 420, wet: 0.6 } })
export const MATTERS = M
export const MATTER_IDS = Object.keys(M)
