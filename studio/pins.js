// What stays as it is when you ask for a new plant: single dials and parts, and whole groups by the names evolve() knows.
export const pins = new Set(), keep = new Set()
const HOLD = { shape: ['structure'], tips: ['crowns'], cover: ['cover'], growth: ['growth'], roots: ['growth'], colour: ['pigment', 'skin'] }
export const held = g => HOLD[g] ?? ['temper']
