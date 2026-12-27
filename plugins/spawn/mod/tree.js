// An Astrobotany plant, grown from its number, form, colours and seed. models.md lists the numbers.
// The structure of this file (levels, kept meshes, wind, light through leaves) is adapted from ProcThreeTree's
// plugins/spawn/mod/tree.js (MIT, Copyright (c) 2026 SamG-Coder and contributors; see THIRD_PARTY.md). The mesh, movement and light are ours.
import { levelOf, pack, recipeOf, STRIDE } from "./generator.js";
import { styles, want, made, tidy, wind, keyOf } from "./grower.js";
import { pictures } from "./detail.js";
export const schema = { model: "u32", variant: "u8", colour: "u8", seed: "u32", grown: "u16" };
export const starts = { seed: 1 };
export const local = ["grown"]; // this device's row of numbers, 0 while they are worked out
export const pointerEvents = "none"; // the pointer goes through to the ground, so plants can be placed under and behind each other
// What pack() in generator.js writes, in its order. Colours are stored as their square roots, as in the library.
export const attributes = {
  normal: "snorm8x4", ink: "unorm8x4", glow: "unorm8x4", skin: "unorm8x4", bind: "unorm8x4",
  pivot: "float32x3", axis: "snorm8x4", ride: "float32x3", under: "snorm8x4", rode: "unorm8x4",
};
export const textures = { astroDetail: { source: pictures, format: "rgba8unorm" } };
export const buffers = { astroStyles: styles };
const grown = new Map(); // the last few plants grown here, while their levels are made
export function mesh(m, lod, thing) {
  const f = thing["mods/astrobotany/tree"], ask = { model: f.model, variant: f.variant, colour: f.colour, seed: f.seed }, key = keyOf(ask), level = Math.max(1, Math.min(5, lod || 1));
  // The worker has it if someone chose it from the menu. A garden's plants, or a friend's, grow here, at the detail their distance needs.
  let is = made(key, level);
  if (!is) {
    let plant = grown.get(key);
    if (plant === undefined) {
      const recipe = recipeOf(ask); plant = recipe && { recipe, cache: new Map() };
      if (grown.size > 5) grown.delete(grown.keys().next().value);
      grown.set(key, plant);
    }
    if (!plant) return;
    is = pack(levelOf(plant.recipe, level, !!pointer.touch, plant.cache));
  }
  const { data: d, index } = is;
  for (let k = 0; k < index.length; k++) {
    const o = index[k] * STRIDE;
    m.vertex(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], d[o + 12], d[o + 13], d[o + 14], d[o + 15], d[o + 16], d[o + 17], d[o + 18], d[o + 19], d[o + 20],
      d[o + 21], d[o + 22], d[o + 23], d[o + 24], d[o + 25], d[o + 26], d[o + 27], d[o + 28], d[o + 29], d[o + 30], d[o + 31], d[o + 32], d[o + 33], d[o + 34], d[o + 35], d[o + 36], d[o + 37], d[o + 38], d[o + 39], d[o + 40]);
  }
}
let turn = 0;
on("frame", () => {
  if (turn++ % 6) return;
  const live = new Map();
  for (const t of having("mods/astrobotany/tree")) {
    const f = t["mods/astrobotany/tree"], key = keyOf(f); live.set(key, !!live.get(key) || !t["mods/astrobotany/ghost"]);
    const row = want(key)?.row ?? 0; if (f.grown !== row) f.grown = row;
  }
  if (turn % 60 === 1) tidy(live);
  let set = false;
  for (const t of having("wind")) { const x = t.wind.x, z = t.wind.z, speed = Math.hypot(x, z); wind(speed ? x / speed : 1, speed ? z / speed : 0, Math.min(2, speed / 4.5)); set = true; break; }
  if (!set) wind(.8, .6, 1);
});
export const shader = `
// One row per species: rowOf() in generator.js writes it. Row 0 is the wind (x, z, strength) and how bright the plants' light is.
struct AstroStyle { size: vec4f, body: vec4f, light: vec4f, signal: vec4f, drift: vec4f, more: vec4f, centre: vec4f, vein: vec4f }
var<storage, read> astroStyles: array<AstroStyle>;
struct VertexOutput { at: vec3f, normal: vec3f, ink: vec4f, glow: vec4f, skin: vec4f, rest: vec4f, face: vec4f, beat: vec3f }

// Movement: src/motion.js in WGSL, for a grown plant in Bloom. test/spawn.test.mjs runs both and compares.
fn astroStep(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn astroBump(x: f32, k: f32) -> f32 { return pow(max(.5 + .5 * sin(x * 6.283), 1e-4), k); }
fn astroSqueeze(x: f32) -> f32 { let f = fract(x); return astroStep(0., .18, f) * (1. - astroStep(.18, .85, f)); }
fn astroKnock(x: f32) -> f32 {
  let f = fract(x);
  let one = astroStep(0., .084, f) * (1. - astroStep(.084, .28, f));
  let two = astroStep(.24, .366, f) * (1. - astroStep(.366, .66, f));
  return max(one, two * .7);
}
fn astroCrest(phase: f32, t: f32, rate: f32) -> f32 { return astroBump(phase - t * rate * .8, 4.); }
fn astroSurge(t: f32, ph: f32, travel: f32, w: f32) -> f32 {
  return w * (sin(t * 1.15 - travel + ph) * .75 + sin(t * .47 - travel * .6 + ph * 2.) * .35)
    + (1. - w) * (.42 + .34 * sin(t * 1.5 - travel * 2. + ph) + .16 * sin(t * 3.7 - travel * 3. + ph * 3.));
}
// The body: it breathes, throbs and beats about its pivot, and goes along with what it sits on.
fn astroLife(p: vec3f, r: vec3f, axis: vec4f, ride: vec3f, under: vec4f, rode: vec4f, flex: f32, phase: f32, along: f32, t: f32, s: AstroStyle) -> vec3f {
  let code = i32(round(axis.w * 4.)); let part = f32(code & 1); let calm = 1. - f32(code >> 1u);
  let a = normalize(axis.xyz + vec3f(0., 1e-6, 0.));
  let q = p - r; let h = dot(q, a);
  let breath = s.body.x; let beat = s.body.y; let tempo = s.body.z; let throb = s.body.w; let rate = s.signal.x; let train = s.signal.y;
  let gulp = (1. - part) * calm * breath * .17 * astroBump(flex * train - t * rate, 4.) + throb * mix(calm * .15, .09, part) * astroKnock(t * tempo - flex * .12);
  let b = part * calm * beat * astroSqueeze(t * tempo + phase - along * .22 - flex * .15);
  let side = 1. + gulp - b * .26; let tall = 1. + gulp + b * .16;
  var o = r + (q - a * h) * side + a * h * select(side, tall, part > .5);
  let sits = i32(round(under.w * 4.));
  if (sits == 1) {
    o += ride * (breath * .17 * astroBump(rode.x * train - t * rate, 4.) + throb * .15 * astroKnock(t * tempo - rode.x * .12));
  } else if (sits > 1) {
    let g = throb * .09 * astroKnock(t * tempo - rode.x * .12);
    let c = select(beat * astroSqueeze(t * tempo + rode.y), 0., sits == 3);
    let up = under.xyz * dot(ride, under.xyz);
    o += (ride - up) * (g - c * .26) + up * (g + c * .16);
  }
  return o;
}
// The air or the water. p in the plant's own space, wind too; gust: where this plant stands along the wind.
fn astroSway(p: vec3f, bind: vec4f, along: f32, wind: vec2f, strength: f32, gust: f32, T: f32, t: f32, s: AstroStyle) -> vec3f {
  let dx = wind.x; let dz = wind.y; let w = s.size.z; let H = s.size.x;
  let travel = (p.x * dx + p.z * dz) * .35 + gust;
  let stem = bind.x * bind.x * H * (w * .055 + (1. - w) * .022) * strength;
  let s0 = astroSurge(T, bind.y * 2., travel, w) * stem;
  let side = sin(t * .9 + bind.y * 6.283) * stem * .35;
  var o = vec3f(dx * s0 - dz * side, 0., dz * s0 + dx * side);
  let amp = bind.z * s.size.y;
  if (amp > 0.) {
    let ph = bind.w * 6.283; let rate = w * 1.5 + (1. - w) * 2.6; let al = max(along, 1e-4);
    let a = amp * pow(al, 1.35) * strength * (w + (1. - w) * .5);
    let s1 = astroSurge(T - along * (w * .9 + .25), bind.w * 1.2, travel, w) * .6;
    let whip = sin(t * rate - along * 4.6 + ph) * .34; let lift = cos(t * rate * .73 - along * 3.8 + ph * 1.7) * .26;
    o += a * vec3f(dx * s1 - dz * whip, lift, dz * s1 + dx * whip);
    let c = amp * pow(al, 1.2) * s.drift.x * .55; let u = t * .83 + ph * 3.; let v = along * 3.1;
    o += c * vec3f(sin(u - v) * cos(t * .31 + ph), .7 * sin(u * .77 - v * 1.3 + ph * 2.), cos(u * 1.13 - v) * cos(t * .27 + ph * 1.6));
    o.y += amp * pow(al, 1.2) * s.drift.y * astroCrest(bind.w, t, s.signal.x) * .6;
  }
  return o;
}
fn astroTurn(v: vec3f, k: vec3f, a: f32) -> vec3f { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }
// Plants without roots float, tumble and spin. They stay on the spot, where their trunk posts and the player's click are.
struct AstroPose { p: vec3f, n: vec3f }
fn astroCarry(p: vec3f, n: vec3f, along: f32, t: f32, st: AstroStyle) -> AstroPose {
  let hover = st.drift.z; let roll = st.drift.w; let spin = st.more.x; let roam = st.centre.w; let r = max(st.more.y, 1e-6); let s = st.size.w; let c = st.centre.xyz;
  let rolls = roll > 0.; let late = t - along * select(1.1, .16, rolls);
  let Q = r * (3. + roam * 6.); let d = roll * r * .9 * (late + .6 * sin(late * .8 + s)); let f = d / Q + s; let a = late * .11 + s;
  let up = select(hover * r * (.2 * sin(late * .55 + s) + .07 * sin(late * 1.3 + s * 2.)), r * .16 * abs(sin(d / r * .9)), rolls);
  let axis = select(vec3f(cos(a), 0., sin(a)), vec3f(-sin(f), 0., -cos(f)), rolls);
  let angle = select(hover * .2 * sin(late * .47 + s), d / r, rolls); let yaw = spin * 2.4 * (t - along * .35);
  let Y = vec3f(0., 1., 0.);
  return AstroPose(c + astroTurn(astroTurn(p - c, Y, yaw), axis, angle) + vec3f(0., up, 0.), astroTurn(astroTurn(n, Y, yaw), axis, angle));
}
// Light is a signal that travels: signal() of src/motion.js. 1 is steady.
fn astroSignal(flex: f32, along: f32, phase: f32, t: f32, s: AstroStyle) -> f32 {
  let k = s.light / max(1., s.light.x + s.light.y + s.light.z + s.light.w); let rate = s.signal.x; let train = s.signal.y; let sharp = s.signal.z;
  let path = (flex + along * .45) * train;
  let flow = astroBump(path - t * rate, 2. + sharp * sharp * 40.) * (1.6 + sharp * 1.6);
  let dart = astroBump(path * 1.7 - t * rate * (.7 + fract(phase * 7.3) * .9) + phase * 5., 60.) * 4.;
  let wink = .1 + 3. * astroBump(t * rate * (.6 + phase * 2.) + phase * 17., 14.);
  let sum = (1. - k.x - k.y - k.z - k.w) + k.x * (.12 + flow) + k.y * (.08 + dart) + k.z * (.12 + 2.2 * astroCrest(phase, t, rate)) + k.w * wink;
  return sum * (1. - s.body.w * .6 + s.body.w * 1.6 * astroKnock(t * s.body.z - flex * .12));
}
// Copies of one species breathe and flash each in their own time.
fn astroNow(k: Thing) -> f32 { return camera.time + fract(dot(toWorld(vec3f(0.), k).xz, vec2f(.2137, .3391))) * 40.; }

fn vertex(v: VertexInput, k: Thing) -> VertexOutput {
  var c: VertexOutput;
  let row = mods_astrobotany_tree_grown(k);
  let s = astroStyles[u32(row)];
  let air = astroStyles[0].size;
  // The wind keeps its heading in the world however the plant is turned, and gusts travel through the garden.
  let wind = vec2f(dot(air.xy, normalize(rotate(vec3f(1., 0., 0.), k)).xz), dot(air.xy, normalize(rotate(vec3f(0., 0., 1.), k)).xz));
  let gust = dot(toWorld(vec3f(0.), k).xz, air.xy) * .35;
  let t = astroNow(k);
  var p = astroLife(v.at, v.pivot, v.axis, v.ride, v.under, v.rode, v.bind.x, v.bind.y, v.skin.w, t, s);
  p += astroSway(p, v.bind, v.skin.w, wind, air.z, gust, camera.time, t, s);
  var n = v.normal.xyz;
  if (s.drift.z + s.drift.w + s.more.x + s.centre.w > 0.) { let moved = astroCarry(p, n, v.skin.w, t, s); p = moved.p; n = moved.n; }
  if (row < .5) { p = vec3f(0.); } // its numbers are still on the way: unseen
  c.at = toWorld(p, k);
  c.normal = worldNormal(n, k);
  c.ink = v.ink; c.glow = v.glow; c.skin = v.skin;
  c.rest = vec4f(v.at / max(s.size.x, .01), v.normal.w);
  c.face = vec4f(v.normal.xyz, row);
  c.beat = vec3f(v.bind.x, v.bind.w, t - camera.time); // the copy's own time too, so its light keeps step with its body
  return c;
}
// A number for each small cell of the skin, about a pixel wide at any distance: it stays put as the plant moves. The steps are the
// golden ratio's for three directions, which spreads the holes evenly instead of in clumps.
fn astroGrain(p: vec3f) -> f32 {
  let wide = max(max(length(dpdx(p)), length(dpdy(p))), 1e-7); let cell = exp2(round(log2(wide)));
  let i = vec3u(vec3i(floor(p / cell)) & vec3i(4095));
  return fract(dot(vec3f(i), vec3f(.8191725, .6710436, .5497005)));
}
// Glass (bladders, jelly, clear caps) is drawn as a fine sieve: clear face on, closed at its edges and where it glows. What is
// inside shows through the holes, and it needs no sorting and no blending.
fn keep(c: VertexOutput) -> bool {
  let grain = astroGrain(c.rest.xyz);
  if (c.rest.w < .75) { return true; }
  let rim = 1. - abs(dot(normalize(c.normal), normalize(camera.at - c.at)));
  return grain < clamp(mix(.8, .26, c.skin.x) + pow(max(rim, 1e-4), 2.2) * .8 + c.glow.w * .5, 0., 1.);
}
fn astroFilm(facing: f32, d: f32) -> vec3f { let o = d * sqrt(max(0., 1. - (1. - facing * facing) / 1.7689)) * 2.66 * 6.283; return .5 - .5 * cos(vec3f(o) / vec3f(.65, .54, .45)); }
fn fragment(c: VertexOutput) -> Lit {
  let row = u32(c.face.w + .5);
  let s = astroStyles[row];
  let glass = c.rest.w > .75;
  let q = c.rest.xyz; let qx = dpdx(q); let qy = dpdy(q); let px = dpdx(c.at); let py = dpdy(c.at);
  // Fine detail from three sides, in the plant's own space, so it does not swim as the plant moves.
  var W = pow(max(abs(c.face.xyz), vec3f(1e-4)), vec3f(4.)); W /= W.x + W.y + W.z;
  let d = textureSampleGrad(astroDetail, repeatSampler, q.zy * 6., 0, qx.zy * 6., qy.zy * 6.).rgb * W.x
    + textureSampleGrad(astroDetail, repeatSampler, q.xz * 6., 0, qx.xz * 6., qy.xz * 6.).rgb * W.y
    + textureSampleGrad(astroDetail, repeatSampler, q.xy * 6., 0, qx.xy * 6., qy.xy * 6.).rgb * W.z;
  let soft = c.skin.x; let gloss = c.skin.y; let pearl = c.skin.z;
  var n = normalize(c.normal);
  let view = normalize(camera.at - c.at);
  if (!c.frontFacing) { n = -n; }
  // The detail also raises the skin.
  let raised = (d.x * .5 + d.y * .35 - d.z * .3) * s.size.x * .0035 * (1. - pearl);
  let r1 = cross(py, n); let r2 = cross(n, px); let det = dot(px, r1);
  let bent = normalize((abs(det) + 1e-12) * n - sign(det) * (dpdx(raised) * r1 + dpdy(raised) * r2));
  let facing = clamp(dot(n, view), 0., 1.); let rim = max(1. - facing, 1e-4);
  let tone = 1. + (d.x - .5) * .55 + (d.y - .5) * .22 + d.z * .14;
  let t = camera.time + c.beat.z;
  // Pearl shifts its colour with the angle like the inside of a shell; from 0.4 up it is a thin film, like oil or a beetle's back.
  let base = c.ink.rgb * c.ink.rgb;
  let shell = vec3f(sin(facing * 9.), sin(facing * 9. + 2.1), sin(facing * 9. + 4.2)) * .3 + .85;
  let thick = fract(s.size.w * .618) * .4 + .2 + (d.x - .5) * (soft * .5 + .1) + sin(t * .25 + d.x * 8.) * soft * .05;
  var color = mix(base * tone * mix(vec3f(1.), shell, pearl), (astroFilm(facing, thick) * 1.1 + .06) * tone, astroStep(.4, .95, pearl) * .75);
  // Frost: pale grains that catch the sun.
  let sun = sunDirection();
  var spark = 0.;
  if (s.more.w > 0.) {
    let e = textureSampleGrad(astroDetail, repeatSampler, q.zy * 6., 1, qx.zy * 6., qy.zy * 6.).r * W.x + textureSampleGrad(astroDetail, repeatSampler, q.xz * 6., 1, qx.xz * 6., qy.xz * 6.).r * W.y + textureSampleGrad(astroDetail, repeatSampler, q.xy * 6., 1, qx.xy * 6., qy.xy * 6.).r * W.z;
    let grain = clamp(s.more.w * astroStep(.55, .85, dot(c.ink.rgb, vec3f(.2, .3, .5))), 0., 1.) * astroStep(.12, .3, e);
    let own = clamp((e - .3) / .7, 0., 1.); let across = cross(bent, vec3f(.31, .95, .07));
    let mirror = normalize(bent + (across * cos(own * 43.98) + cross(bent, across) * sin(own * 43.98)) * (fract(own * 7.3) * .35 + .25));
    color = mix(color, vec3f(.92, .96, 1.), grain * .6);
    spark = pow(max(dot(reflect(-view, mirror), sun), 1e-4), 40.) * (rim * .65 + .35) * grain * 1.2;
  }
  // Glass: a bright rim, and just inside it the light split into faint colours.
  if (glass) { color = mix(mix(color, color * .6 + astroFilm(facing, soft * .4 + .9) * .55, rim * gloss * .3), vec3f(1.), pow(rim, 3.) * gloss * .55); }
  // Soft things turn pale at the edge and pass light from behind.
  color = mix(color, color * .75 + .25, pow(rim, 3.) * soft * .45);
  let through = color * soft * 1.25 * sunColor() * sunReach(c.at) * (pow(max(dot(view, -normalize(sun + n * .35)), 1e-4), 2.4) * 1.3 + soft * .07);
  // Its own light travels along stems and arms, glows under the skin in veins, and in hot seams crawls and flickers.
  let along = c.beat.x + c.skin.w * .45;
  let beat = astroSignal(c.beat.x, c.skin.w, c.beat.y, t, s);
  let crawl = .5 + .5 * sin((d.x * .8 + q.y * 2.5 + t * .1) * 6.283);
  let heat = clamp(s.more.z * astroStep(.3, .7, c.glow.r - c.glow.b), 0., 1.);
  let lava = (crawl * .8 + .6) * (1. + .22 * sin(t * 9.1 + q.x * 4.1 + q.y * 6.3) * sin(t * 3.3 + q.z * 5.2 - q.y * 3.7));
  let hot = c.glow.rgb * c.glow.rgb + vec3f(0., .3, .08) * (crawl * heat * c.glow.r);
  let vein = pow(max(d.z, 1e-4), 5.) * s.signal.w * (astroStep(.35, 1., .5 + .5 * sin((along * s.signal.y - t * s.signal.x) * 6.283)) * 1.5 + .25) * .7;
  let light = (hot * c.glow.w * beat * mix(1., lava, heat) + s.vein.rgb * vein) * s.vein.w * astroStyles[0].size.w;
  let rough = clamp(mix(.82, select(.16, .05, glass), gloss) + (d.x - .5) * .25, .06, 1.);
  return Lit(color * mix(1., c.ink.w, .7), c.at, bent, rough, pearl * .55, light + through + spark * sunColor() * sunReach(c.at));
}
`;
