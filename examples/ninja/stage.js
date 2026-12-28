// Pith & Fury: everything that is drawn. Plain WebGL2 through three's WebGLRenderer, with a light shader of our own: one draw for a fruit's body, one
// for its glass, one for all drops and halos, one for all ribbons (blade, goo strings, lightning), one for the juice on the screen.
import * as THREE from 'three/src/Three.js'
import { noiseBytes } from '../../src/knife/noise.js'
export { THREE }

const LIGHT = /* glsl */`
vec3 lin(vec3 c) { return c * c; }
vec3 curve(vec3 c) { return c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); }
/** Bright without going pale: half of the curve is applied to the strongest channel only, so an orange stays orange in full light. */
vec3 film(vec3 c) { c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 1.18)) * 0.86; float m = max(max(c.r, c.g), max(c.b, 1e-4)); return pow(clamp(mix(curve(c), c / m * curve(vec3(m)).r, 0.62), 0.0, 1.0), vec3(0.4545)); }
/** The sky as a glossy skin sees it: a warm window upper left, a cold edge from behind, violet from below. */
vec3 sky(vec3 r) { float up = r.y * 0.5 + 0.5; vec3 c = mix(vec3(0.16, 0.05, 0.22), vec3(0.10, 0.22, 0.42), up); float w = smoothstep(0.86, 0.95, dot(r, normalize(vec3(-0.5, 0.72, 0.5)))); return c + vec3(1.9, 1.6, 1.25) * w; }
vec3 shade(vec3 base, float ao, vec4 glow, vec3 skin, vec3 N, vec3 V) {
  const vec3 K = vec3(-0.473, 0.71, 0.52), R = vec3(0.70, 0.18, -0.69);
  float soft = skin.x, gloss = skin.y, pearl = skin.z, nv = clamp(dot(N, V), 0.0, 1.0), wrap = 0.18 + 0.5 * soft, k = clamp((dot(N, K) + wrap) / (1.0 + wrap), 0.0, 1.0), edge = pow(1.0 - nv, 3.0);
  vec3 amb = mix(vec3(0.24, 0.10, 0.30), vec3(0.24, 0.38, 0.62), N.y * 0.5 + 0.5), c = base * (vec3(2.5, 2.2, 1.85) * k * k * (0.5 + 0.5 * ao) + amb * 0.95 * ao);
  c += base * soft * vec3(1.0, 0.75, 0.6) * 0.5 * pow(clamp(dot(-N, K) * 0.5 + 0.5, 0.0, 1.0), 2.0) * ao;                       // light through it
  c += (base * 0.8 + 0.05) * vec3(0.35, 1.0, 1.35) * 2.0 * smoothstep(0.0, 0.8, dot(N, R)) * (0.35 + edge) * ao;               // the cold edge
  vec3 H = normalize(K + V); float p = mix(10.0, 170.0, gloss * gloss); c += vec3(1.2, 1.12, 1.0) * gloss * (0.25 + 1.5 * gloss * gloss) * pow(max(dot(N, H), 0.0), p) * ao;
  c += sky(reflect(-V, N)) * (0.035 + 0.5 * edge) * gloss * ao; if (pearl > 0.02) c = mix(c, c * (0.7 + 0.6 * sin(nv * 9.0 + vec3(0.0, 2.1, 4.2))), pearl * 0.6);
  return c + lin(glow.rgb) * glow.a * 2.3;
}`
const FRUIT_V = /* glsl */`
in vec4 ink; in vec4 glow; in vec4 skin; in vec4 facing;
uniform vec3 uEye; uniform float uSwell; uniform vec4 uBend;
out vec3 vP, vN, vW; out vec4 vInk, vGlow; out vec4 vSkin;
#ifdef MATTER
out vec3 vL;
#endif
void main() {
#ifdef MATTER
  vL = facing.xyz;
#endif
  vec3 p = position; p *= 1.0 + uSwell * (0.6 + 0.4 * sin(p.y * 3.0 + p.x * 2.0)); if (uBend.w != 0.0) p += uBend.xyz * sin(p.y * 3.0 + uBend.w) * smoothstep(-1.0, 1.0, p.y);
  vP = p; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * facing.xyz; vInk = ink; vGlow = glow; vSkin = vec4(skin.xyz, facing.w); gl_Position = projectionMatrix * viewMatrix * w;
}`
const FRUIT_F = /* glsl */`
precision highp float; precision highp sampler3D;
in vec3 vP, vN, vW; in vec4 vInk, vGlow; in vec4 vSkin; out vec4 outColor;
uniform mat4 modelMatrix; uniform vec3 uEye, uTint; uniform vec4 uCrack[6]; uniform int uCracks; uniform float uHeat, uFade; uniform mat4 uClip;
#ifdef CUT
uniform vec4 uCut[8]; uniform int uCuts; uniform sampler3D uIn; uniform vec3 uLo, uDims, uJuice; uniform float uStep;
vec4 inside(vec3 p) { return texture(uIn, ((p - uLo) / uStep + 0.5) / uDims); }
#endif
${LIGHT}
#ifdef MATTER
// The fresh face close up, as the slow knife paints it (PAINTS.real in src/three/knife-paint.js): wet, grain, pores, fibre; rings, sparkle, sheen, glow.
in vec3 vL; uniform sampler3D uNoise; uniform vec4 uCloseA, uCloseB, uFace[8]; uniform int uFaces; uniform vec3 uUp;
float bell(float x, float w) { x /= w; return exp(-x * x); }
/** 1 on a face the knife left: on its plane, and looking its way. */
float freshAt(vec3 p, vec3 n) { float k = 0.0; for (int i = 0; i < uFaces; i++) k = max(k, smoothstep(0.03, 0.012, abs(dot(uFace[i].xyz, p) - uFace[i].w)) * smoothstep(-0.4, -0.7, dot(n, uFace[i].xyz))); return k; }
/** p: the place in the fruit. Changes its colour and gloss; returns { what it adds in light, its height for the bumps }. */
vec4 closeUp(vec3 p, vec3 v, float k, inout vec3 base, inout vec3 skin) {
  vec3 q = p * 0.55; float along = dot(q, uUp); vec3 r3 = q - uUp * along; vec4 a = texture(uNoise, q * 1.9), b = texture(uNoise, q * 5.3 + 0.4);
  float thread = texture(uNoise, r3 * 8.0 + uUp * along * 0.8 + a.r * 0.25).g - 0.5, pore = min(1.0, smoothstep(0.34, 0.16, texture(uNoise, q * 1.35).b) + 0.6 * smoothstep(0.4, 0.2, texture(uNoise, q * 3.4 + 0.2).b)), line = bell(fract(length(r3) * 15.0 + a.g * 2.6) - 0.5, 0.07);
  float n = texture(uNoise, q * 4.6).a, spark = step(0.965, n) * pow(max(fract(n * 57.0 + dot(v, vec3(3.1, 4.7, 2.3)) * 2.2), 0.0001), 6.0);
  base *= 1.0 + k * ((b.g - 0.5) * 0.8 * uCloseA.y + thread * 0.8 * uCloseA.w - pore * 0.5 * uCloseA.z + line * 0.4 * uCloseB.x); skin.y = mix(skin.y, 1.0, k * uCloseA.x * 0.85) * (1.0 - 0.6 * k * pore * uCloseA.z);
  return vec4(k * (base * (uCloseB.w + 0.04) + lin(vGlow.rgb) * line * 0.25 * uCloseB.x + vec3(1.0, 0.97, 0.9) * spark * 1.6 * uCloseB.y), k * (b.g * 0.05 * uCloseA.y + thread * 0.05 * uCloseA.w - pore * 0.07 * uCloseA.z + line * 0.02 * uCloseB.x + a.g * 0.012));
}
/** Bumps from a height, by how it changes from pixel to pixel. */
vec3 bumped(vec3 N, float h) { vec3 x = dFdx(vW), y = dFdy(vW), r1 = cross(y, N), r2 = cross(N, x); float d = dot(x, r1); return normalize(abs(d) * N - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }
#endif
void main() {
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN); bool back = !gl_FrontFacing;
#ifdef CUT
  float depth = gl_FragCoord.z; for (int i = 0; i < uCuts; i++) if (dot(uCut[i].xyz, vP) < uCut[i].w) discard;
  if (back && vSkin.w < 0.5) {
    // We look through the cut at the far side of the skin. Go back along the ray to where it came in through the knife's plane, and paint what the fruit has there.
    vec3 d = normalize(vP - uEye); float t = -1.0; vec3 n = N; for (int i = 0; i < uCuts; i++) { float s = dot(uCut[i].xyz, d); if (s <= 0.0) continue; float a = (uCut[i].w - dot(uCut[i].xyz, uEye)) / s; if (a > t) { t = a; n = -uCut[i].xyz; } }
    if (t < 0.0) discard; vec3 p = uEye + d * t; vec4 s = inside(p); if (s.a > 0.92 || dot(s.rgb, vec3(1.0)) < 0.03) discard;
    float deep = 0.0; for (int i = 0; i < 14; i++) { if (s.a > 0.485) break; float g = max(0.35, (0.502 - s.a) * 15.0) * uStep; deep += g; s = inside(p + d * deep); if (s.a > 0.92 || deep > 1.6) break; }
    vec3 q = p + d * deep; if (deep > 0.0) { float e = uStep; n = -vec3(inside(q + vec3(e, 0, 0)).a - inside(q - vec3(e, 0, 0)).a, inside(q + vec3(0, e, 0)).a - inside(q - vec3(0, e, 0)).a, inside(q + vec3(0, 0, e)).a - inside(q - vec3(0, 0, e)).a); n = length(n) > 0.001 ? normalize(n) : -d; }
    vec3 W = normalize(mat3(modelMatrix) * n), c = lin(s.rgb), wet = vec3(0.6, deep > 0.0 ? 0.8 : 0.55, 0.0), more = vec3(0.0);
#ifdef MATTER
    if (deep <= 0.0) more = closeUp(p, normalize(uEye - p), 1.0, c, wet).rgb;
#endif
    float far = exp(-deep * 1.1); vec4 clip = uClip * vec4(p, 1.0); gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);
    outColor = vec4(film(shade(c * (0.25 + 0.75 * far), 0.4 + 0.6 * far, vec4(s.rgb, 0.2), wet, W, V) * uFade + more), 1.0); return;
  }
  gl_FragDepth = depth;
#endif
  if (back) N = -N; vec3 base = lin(vInk.rgb) * uTint; vec4 glow = vGlow;
  // A crack: a bright line in the skin with a dark lip.
  for (int i = 0; i < uCracks; i++) { float d = abs(dot(uCrack[i].xyz, vP) - uCrack[i].w + 0.03 * sin(vP.x * 23.0 + vP.z * 17.0) + 0.02 * sin(vP.y * 41.0)); base *= mix(0.25, 1.0, smoothstep(0.02, 0.09, d)); float k = smoothstep(0.045, 0.012, d); glow = mix(glow, vec4(1.0, 0.92, 0.75, 1.0), k); }
  vec3 skin = vSkin.xyz, more = vec3(0.0);
#ifdef MATTER
  float fresh = freshAt(vP, normalize(vL)), high = 0.0; if (fresh > 0.01) { vec4 q = closeUp(vP, normalize(uEye - vP), fresh, base, skin); more = q.rgb; high = q.a; } N = bumped(N, high);
#endif
  vec3 c = shade(base, vInk.a, glow, skin, N, V) + more; c += uHeat * vec3(1.0, 0.33, 0.06) * (0.25 + 0.75 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0));
#ifdef GLASS
  float edge = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0); outColor = vec4(film(c * uFade), clamp(0.2 + 0.75 * edge + vGlow.a * 0.25, 0.0, 0.95) * (1.15 - 0.45 * vSkin.x));
#else
  outColor = vec4(film(c * uFade), 1.0);
#endif
}`

/** Bakes the noise that fresh faces are painted with: a tenth of a second, best spent on the title. */
export const warmFaces = () => void noiseTexture()
/** What the worker sends -> geometry. The body and the glass share their buffers. */
export function geometryOf(m) {
  const c = new THREE.InterleavedBuffer(m.col, 12), part = k => new THREE.InterleavedBufferAttribute(c, 4, k, true), at = { position: new THREE.BufferAttribute(m.pos, 3), facing: new THREE.BufferAttribute(m.nor, 4, true), ink: part(0), glow: part(4), skin: part(8) }, index = new THREE.BufferAttribute(m.index, 1)
  const make = (from, n) => { if (!n) return null; const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(index); g.setDrawRange(from, n); return g }
  return { solid: make(0, m.solid), glass: make(m.solid, m.glass), all: make(0, m.solid + m.glass), triangles: m.triangles, free() { this.solid?.dispose(); this.glass?.dispose(); this.all?.dispose() } }
}
const vec4s = n => Array.from({ length: n }, () => new THREE.Vector4())
let noise = null; const noiseTexture = () => noise ??= (() => { const { size: n, data } = noiseBytes(), t = new THREE.Data3DTexture(data, n, n, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t })()
const fruitUniforms = () => ({ uEye: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSwell: { value: 0 }, uBend: { value: new THREE.Vector4() }, uCrack: { value: vec4s(6) }, uCracks: { value: 0 }, uHeat: { value: 0 }, uFade: { value: 1 }, uClip: { value: new THREE.Matrix4() }, uCut: { value: vec4s(8) }, uCuts: { value: 0 }, uIn: { value: null }, uLo: { value: new THREE.Vector3() }, uDims: { value: new THREE.Vector3() }, uStep: { value: 1 }, uJuice: { value: new THREE.Vector3() } })
const material = (defines, more = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FRUIT_V, fragmentShader: FRUIT_F, defines, uniforms: fruitUniforms(), side: THREE.DoubleSide, ...more })

/** One thing on the stage that is made of fruit: a whole one, a stand-in for a cut one, or a real piece. Its materials are its own, its programs shared. */
export class Body {
  constructor(scene) { this.scene = scene; this.u = fruitUniforms(); this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; scene.add(this.group); this.mats = {}; this.a = new THREE.Mesh(); this.b = new THREE.Mesh(); this.a.frustumCulled = this.b.frustumCulled = false; this.b.renderOrder = 2; this.group.add(this.a, this.b); this.a.visible = this.b.visible = false; this.geo = null; this.own = false }
  mat(name) { return this.mats[name] ??= (() => { const own = this.matter ? { MATTER: 1 } : {}, m = name === 'cut' ? material({ CUT: 1, ...own }) : name === 'glass' ? material({ GLASS: 1 }, { transparent: true, depthWrite: false }) : material(own); m.uniforms = this.u; return m })() }
  /** This body is the inside of a guest: its fresh faces are painted as the slow knife would. face: matterFor().face; up: the fruit's axis; cuts: the planes it was cut along. */
  made(face, up, cuts) { this.matter = true; Object.assign(this.u, { uNoise: { value: noiseTexture() }, uCloseA: { value: new THREE.Vector4(...face.a) }, uCloseB: { value: new THREE.Vector4(...face.b) }, uUp: { value: new THREE.Vector3(...up).normalize() }, uFace: { value: vec4s(8) }, uFaces: { value: Math.min(8, cuts.length) } }); cuts.slice(-8).forEach((c, i) => this.u.uFace.value[i].fromArray(c)) }
  /** own: this geometry dies with the body. */
  show(geo, own = false) { if (this.own && this.geo !== geo) this.geo.free(); this.geo = geo; this.own = own; this.u.uCuts.value = 0; this.a.visible = !!geo.solid; if (geo.solid) { this.a.geometry = geo.solid; this.a.material = this.mat('solid') } this.b.visible = !!geo.glass; if (geo.glass) { this.b.geometry = geo.glass; this.b.material = this.mat('glass') } }
  /** The whole fruit's geometry, cut in the shader, its inside read from the block of colour. */
  standIn(geo, volume, cuts) {
    if (this.own && this.geo !== geo) this.geo.free(); this.geo = geo; this.own = false; const u = this.u; u.uIn.value = volume.texture; u.uLo.value.fromArray(volume.lo); u.uDims.value.fromArray(volume.dims); u.uStep.value = volume.step
    u.uCuts.value = Math.min(8, cuts.length); cuts.slice(-8).forEach((c, i) => u.uCut.value[i].fromArray(c)); this.a.visible = true; this.a.geometry = geo.all; this.a.material = this.mat('cut'); this.b.visible = false
  }
  cracks(list) { this.u.uCracks.value = Math.min(6, list.length); list.slice(-6).forEach((c, i) => this.u.uCrack.value[i].fromArray(c)) }
  /** Drawn at position + quaternion * scale * (p - pivot). */
  place(camera, position, quaternion, scale, pivot) {
    const m = this.group.matrix.compose(position, quaternion, V1.set(scale, scale, scale)).multiply(M1.makeTranslation(-pivot[0], -pivot[1], -pivot[2])); this.group.matrixWorldNeedsUpdate = true
    if (this.u.uCuts.value || this.matter) { this.u.uEye.value.copy(camera.position).applyMatrix4(M2.copy(m).invert()); this.u.uClip.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(m) }
  }
  free() { if (this.own) this.geo.free(); this.scene.remove(this.group); for (const m of Object.values(this.mats)) m.dispose() }
}
const V1 = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4()
export function volumeTexture({ data, dims, lo, step }) { const t = new THREE.Data3DTexture(data, ...dims); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { texture: t, dims, lo, step } }

/** Drops, halos, sparks, spores and rings: one instanced quad each, one draw for all. */
class Sprites {
  constructor(scene, max = 760) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.max = max; this.n = 0
    const a = (name, k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); return b }; this.at = a('at', 4); this.go = a('go', 4); this.tint = a('tint', 4)
    // at: place and size. go: the way it is drawn out (x, y), how far, and what it is: 0 liquid, 1 halo, 2 spark, 3 spore cloud, 4 ring, 5 flake, 6 shard, 7 grain. tint: colour (linear) and strength.
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'in vec4 at, go, tint; out vec2 vQ; out vec4 vC; flat out float vK; out float vL; void main() { vQ = position.xy; vC = tint; vK = go.w; vL = 1.0 + go.z; vec2 d = go.xy, s = vec2(-d.y, d.x), q = d * position.y * at.w * vL + s * position.x * at.w / sqrt(vL); gl_Position = projectionMatrix * (viewMatrix * vec4(at.xyz, 1.0) + vec4(q, 0.0, 0.0)); }',
      fragmentShader: `precision highp float; in vec2 vQ; in vec4 vC; flat in float vK; in float vL; out vec4 o; ${LIGHT}
void main() { float r = length(vQ), a = vC.a; vec3 c = vC.rgb;
  if (vK < 0.5) { float k = 1.0 - r; if (k <= 0.0) discard; float cover = smoothstep(0.0, 0.16, k); vec3 N = normalize(vec3(vQ, sqrt(max(0.0, 1.0 - r * r)) + 0.15)); float glow = fract(a) , metal = floor(a) ; vec3 b = shade(c, 1.0, vec4(sqrt(c), glow), vec3(0.8, 1.0, metal * 0.5), N, vec3(0.0, 0.0, 1.0)); b += c * 1.3 * smoothstep(0.15, 0.95, -N.y * 0.85 + N.x * 0.35) + vec3(1.0, 0.95, 0.9) * 2.2 * pow(max(dot(N, normalize(vec3(-0.42, 0.62, 0.66))), 0.0), 60.0); if (metal > 0.5) b = sky(reflect(vec3(0, 0, -1), N)) * 1.3 * (0.5 + c); o = vec4(film(b) * cover, cover * 0.93); }
  else if (vK < 1.5) { float k = max(0.0, 1.0 - r); o = vec4(film(c * k * k * k * a) , 0.0); }
  else if (vK < 2.5) { float k = max(0.0, 1.0 - r); o = vec4(film((c + 0.6 * k) * k * k * 2.2) * a, 0.0); }
  else if (vK < 3.5) { float k = smoothstep(1.0, 0.1, r + 0.16 * sin(vQ.x * 5.0 + a * 7.0) * sin(vQ.y * 6.0 + 2.0)); o = vec4(film(c), 1.0) * k * a; }
  else if (vK > 4.5) { // a dry bit: a chip with edges, its facet turning in the light as it tumbles (go.xy)
    float an = atan(vQ.y, vQ.x), e = vK < 5.5 ? 0.74 + 0.17 * sin(an * 3.0 + c.r * 40.0) + 0.09 * sin(an * 5.0 + c.g * 70.0) : vK < 6.5 ? 0.42 / cos(mod(an + 1.0472, 2.0944) - 1.0472) : 0.85, cover = smoothstep(0.0, 0.14, e - r); if (cover <= 0.0) discard;
    vec3 N = normalize(vec3(vQ * 0.55 + 0.6 * vec2(sin(vL * 9.0), cos(vL * 7.0)), 0.75)); o = vec4(film(shade(c, 1.0, vec4(sqrt(c), fract(a)), vec3(0.4, vK > 5.5 && vK < 6.5 ? 0.95 : 0.35, 0.0), N, vec3(0.0, 0.0, 1.0))) * cover, cover); }
  else { float k = smoothstep(0.16, 0.0, abs(r - 0.82)); o = vec4(film(c * k) * a, 0.0); } }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh); this.geo = g
  }
  begin() { this.n = 0 }
  put(x, y, z, size, dx, dy, long, kind, r, g, b, a) { const i = this.n; if (i >= this.max) return; this.n++; const j = i * 4, A = this.at.array, G = this.go.array, T = this.tint.array; A[j] = x; A[j + 1] = y; A[j + 2] = z; A[j + 3] = size; G[j] = dx; G[j + 1] = dy; G[j + 2] = long; G[j + 3] = kind; T[j] = r; T[j + 1] = g; T[j + 2] = b; T[j + 3] = a }
  end() { this.geo.instanceCount = this.n; for (const b of [this.at, this.go, this.tint]) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true } this.mesh.visible = this.n > 0 }
}
/** Soft-edged bands along lines: the blade, strings of goo, lightning. */
class Ribbons {
  constructor(scene, max = 1400) {
    const g = new THREE.BufferGeometry(); this.max = max; this.p = new THREE.BufferAttribute(new Float32Array(max * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(max * 4), 4); this.k = new THREE.BufferAttribute(new Float32Array(max * 3), 3); for (const b of [this.p, this.c, this.k]) b.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('position', this.p); g.setAttribute('tint', this.c); g.setAttribute('kind', this.k); const idx = new Uint16Array(max * 3); for (let i = 0, k = 0; i + 3 < max; i += 2) { idx[k++] = i; idx[k++] = i + 1; idx[k++] = i + 2; idx[k++] = i + 1; idx[k++] = i + 3; idx[k++] = i + 2 } g.setIndex(new THREE.BufferAttribute(idx, 1)); this.geo = g
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'in vec4 tint; in vec3 kind; out vec4 vC; out vec3 vK; void main() { vC = tint; vK = kind; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; in vec4 vC; in vec3 vK; out vec4 o; ${LIGHT}
void main() { float s = abs(vK.x), t = vK.y; if (vK.z < 0.5) { float core = smoothstep(0.34, 0.12, s), halo = pow(1.0 - s, 2.2); vec3 c = vC.rgb * halo * 1.5 + vec3(1.0, 0.98, 0.94) * core * 2.6; o = vec4(film(c * vC.a), core * vC.a * 0.85); }
  else { float k = smoothstep(1.0, 0.72, s); vec3 N = normalize(vec3(vK.x * 0.9, 0.25, sqrt(max(0.0, 1.0 - s * s)) + 0.1)); o = vec4(film(shade(vC.rgb, 1.0, vec4(sqrt(vC.rgb), vC.a), vec3(0.8, 1.0, 0.0), N, vec3(0, 0, 1))) * k, k * 0.95); } }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh)
  }
  begin() { this.n = 0 }
  /** pts: [[x, y, z, half width], ...]. kind 0 light, 1 goo. */
  band(pts, r, g, b, a, kind = 0) {
    const m = pts.length; if (m < 2 || this.n + m * 2 + 2 > this.max) return; const P = this.p.array, C = this.c.array, K = this.k.array, put = (x, y, z, s, t) => { const i = this.n++; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 4] = r; C[i * 4 + 1] = g; C[i * 4 + 2] = b; C[i * 4 + 3] = a; K[i * 3] = s; K[i * 3 + 1] = t; K[i * 3 + 2] = kind }
    for (let i = 0; i < m; i++) { const q = pts[Math.max(0, i - 1)], v = pts[Math.min(m - 1, i + 1)], p = pts[i], dx = v[0] - q[0], dy = v[1] - q[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * p[3], ny = dx / l * p[3]; if (!i && this.n) { const e = (this.n - 1) * 3; put(P[e], P[e + 1], P[e + 2], 1, 0); put(p[0] + nx, p[1] + ny, p[2], 1, 0) } put(p[0] + nx, p[1] + ny, p[2], 1, i / (m - 1)); put(p[0] - nx, p[1] - ny, p[2], -1, i / (m - 1)) }
  }
  end() { this.geo.setDrawRange(0, Math.max(0, (this.n - 2) * 3)); for (const [b, k] of [[this.p, 3], [this.c, 4], [this.k, 3]]) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * k); b.needsUpdate = true } this.mesh.visible = this.n > 2 }
}

/** Juice on the screen itself. Splats and what runs down from them are stamped into a small picture that slowly thins; where it is thick enough it is
 *  drawn as one skin of liquid with a lit edge, so drops melt together. */
class Glass {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.runs = []; this.wet = 0; this.turn = 0; this.W = 360; this.H = 720; this.target = new THREE.WebGLRenderTarget(this.W, this.H, { depthBuffer: false, type: THREE.UnsignedByteType }); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const max = 160; this.max = max; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('at', this.at); g.setAttribute('tint', this.tint); this.geo = g
    this.stamps = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: 'in vec4 at, tint; out vec2 q; out vec4 c; void main() { q = position.xy; c = tint; gl_Position = vec4(at.xy + position.xy * at.zw, 0.0, 1.0); }', fragmentShader: 'precision highp float; in vec2 q; in vec4 c; out vec4 o; void main() { float k = max(0.0, 1.0 - dot(q, q)) * c.a; o = vec4(c.rgb * k, k); }' })); this.stamps.frustumCulled = false
    this.thin = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(0.0, 0.0, 0.0, 0.045); }' })); this.thin.frustumCulled = false
    this.show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: this.target.texture }, uPx: { value: new THREE.Vector2(1 / this.W, 1 / this.H) } }, vertexShader: 'out vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; ${LIGHT}
float h(vec2 p) { return texture(uT, p).a; }
void main() { vec4 t = texture(uT, u); float under = smoothstep(0.2, 0.42, h(u + vec2(-2.5, 4.0) * uPx)); if (t.a < 0.17) { if (under < 0.01) discard; o = vec4(0.0, 0.0, 0.0, 0.32 * under); return; }
  // A lens of liquid: rounded by its own thickness, a window and a thin cold edge mirrored in it, light gathered on the far side.
  vec2 g = vec2(h(u + vec2(1.5 * uPx.x, 0.0)) - h(u - vec2(1.5 * uPx.x, 0.0)), h(u + vec2(0.0, 1.5 * uPx.y)) - h(u - vec2(0.0, 1.5 * uPx.y))); vec3 N = normalize(vec3(-g * 4.2, 0.55)), V = vec3(0.0, 0.0, 1.0), c = t.rgb / max(t.a, 0.01), H = normalize(vec3(-0.42, 0.72, 1.0));
  float k = smoothstep(0.17, 0.27, t.a), nh = max(dot(N, H), 0.0), edge = pow(1.0 - N.z, 2.0), thick = smoothstep(0.17, 0.95, t.a); vec3 b = c * mix(1.5, 0.75, thick) + c * 1.5 * smoothstep(0.1, 0.75, -N.y * 0.8 + N.x * 0.4) + vec3(1.0, 0.96, 0.9) * (3.2 * pow(nh, 190.0) + 0.38 * pow(nh, 22.0)) + sky(reflect(-V, N)) * (0.06 + 0.7 * edge);
  float a = k * mix(0.62, 0.9, max(thick, edge)); o = vec4(film(b) * a, a); }` })); this.show.frustumCulled = false; this.show.renderOrder = 9; scene.add(this.show); this.show.visible = false
    this.S = new THREE.Scene(); this.S.add(this.stamps); this.T = new THREE.Scene(); this.T.add(this.thin); this.n = 0; this.clear()
  }
  clear() { const old = this.r.getRenderTarget(); this.r.setRenderTarget(this.target); this.r.setClearColor(0, 0); this.r.clear(); this.r.setRenderTarget(old); this.runs = []; this.wet = 0; this.n = 0 }
  stamp(x, y, w, c, a, tall = 1) { if (this.n >= this.max) return; const j = this.n++ * 4; this.at.array.set([x, y, w / this.aspect, w * tall], j); this.tint.array.set([c[0], c[1], c[2], a], j); this.wet = 4 }
  /** x, y: -1..1. size: share of half the screen's height. liquid: an entry of LIQUIDS. */
  splat(x, y, size, c, liquid, rnd = Math.random) {
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.283, d = i ? size * (0.25 + 0.75 * rnd()) : 0, w = size * (i ? 0.16 + 0.3 * rnd() : 0.52); this.stamp(x + Math.cos(a) * d / this.aspect, y + Math.sin(a) * d, w * 1.25, c, i ? 0.62 : 0.8) }
    const n = 1 + Math.floor(rnd() * 3); for (let i = 0; i < n && this.runs.length < 26; i++) this.runs.push({ x: x + (rnd() - 0.5) * size * 1.2 / this.aspect, y: y - size * 0.2 * rnd(), w: size * (0.13 + 0.1 * rnd()), c, v: liquid.run * (0.09 + 0.12 * rnd()), go: 0, left: 0.5 + 0.5 * rnd() + 0.4 * liquid.thick, ph: rnd() * 6 })
  }
  update(dt) {
    if (this.wet <= 0 && !this.n) { this.show.visible = false; return } this.wet -= dt; this.show.visible = true
    for (const r of this.runs) { r.go += dt; r.left -= dt * 0.55; const stop = 0.35 + 0.65 * Math.sin(r.go * 3 + r.ph) ** 2, d = r.v * stop * dt; r.y -= d; r.x += Math.sin(r.go * 2.1 + r.ph) * 0.02 * dt; this.stamp(r.x, r.y, r.w * (0.55 + 0.45 * Math.max(0, r.left)), r.c, Math.min(0.5, 5 * dt), 1.3) } this.runs = this.runs.filter(r => r.left > 0 && r.y > -1.1)
    const R = this.r, old = R.getRenderTarget(), auto = R.autoClear; R.autoClear = false; R.setRenderTarget(this.target); this.turn += dt; if (this.turn > 0.04) { this.turn = 0; R.render(this.T, this.cam) } if (this.n) { this.geo.instanceCount = this.n; this.at.needsUpdate = this.tint.needsUpdate = true; R.render(this.S, this.cam) } R.setRenderTarget(old); R.autoClear = auto; this.n = 0
  }
}

/** The renderer, the eye, the sky and the shared draws. The world is 10 units high at z 0 whatever the screen. */
export function createStage(canvas, { ratio = Math.min(devicePixelRatio, 2) } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 4, 60); camera.position.z = 5 / Math.tan(14 * Math.PI / 180)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uHas: { value: 0 }, uFit: { value: new THREE.Vector4(1, 1, 0, 0) }, uMood: { value: new THREE.Vector4(0, 0, 0, 0) }, uTime: { value: 0 } }, vertexShader: 'out vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: `precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; uniform float uHas, uTime; uniform vec4 uFit, uMood; void main() { vec3 sky = mix(vec3(0.10, 0.03, 0.16), vec3(0.02, 0.03, 0.10), u.y); vec3 c = uHas > 0.5 ? texture(uT, (u - 0.5) * uFit.xy + 0.5 + uFit.zw).rgb : sky; float v = length((u - 0.5) * vec2(0.8, 1.0)); c = mix(c, c * uMood.rgb * 1.6 + uMood.rgb * 0.10, uMood.a); o = vec4(c * (1.0 - 0.45 * smoothstep(0.35, 0.75, v)), 1.0); }` })); back.frustumCulled = false; back.renderOrder = -5; scene.add(back)
  const S = { renderer, scene, camera, back, ratio, width: 0, height: 0, wide: 2.3, sprites: new Sprites(scene), ribbons: new Ribbons(scene), shake: 0 }; S.glass = new Glass(renderer, scene)
  S.fit = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; S.width = w; S.height = h; renderer.setPixelRatio(S.ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); S.half = 5 * w / h; S.wide = Math.min(5.2, S.half); S.glass.aspect = w / h; if (S.bed) S.bed.material.uniforms.uWide.value = S.half; S.fitBack() }
  S.fitBack = () => { const t = back.material.uniforms.uT.value; if (!t?.image) return; const a = t.image.width / t.image.height, b = S.width / S.height; back.material.uniforms.uFit.value.set(b > a ? 1 : b / a, b > a ? a / b : 1, 0, 0); back.material.uniforms.uHas.value = 1 }
  S.backdrop = url => new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; back.material.uniforms.uT.value = t; S.fitBack() })
  /** The flower beds in both lower corners, one picture with the left and the right one side by side (bed.webp, real plants of the library, drawn by tools/raster.mjs).
   *  They sway, and duck when somebody sneezes. */
  const bed = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 5, 7)); bed.instanceCount = 2; bed.setAttribute('side', new THREE.InstancedBufferAttribute(new Float32Array([-1, 1]), 1)); S.bed = new THREE.Mesh(bed, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: null }, uWide: { value: 2.3 }, uTime: { value: 0 }, uGust: { value: 0 } },
    vertexShader: 'in float side; out vec2 u; uniform float uWide, uTime, uGust; void main() { float h = position.y + 0.5; u = vec2((position.x + 0.5 + (side > 0.0 ? 1.0 : 0.0)) * 0.5, h); vec2 p = vec2(side * (uWide - 0.72) + position.x * 1.98, -5.05 + h * 2.16); p.x += h * h * (0.05 * sin(uTime * 1.3 + side * 2.0 + position.x * 2.0) + side * 0.3 * uGust); p.y -= h * 0.14 * uGust; gl_Position = projectionMatrix * viewMatrix * vec4(p, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; void main() { o = texture(uT, u); if (o.a < 0.01) discard; }' })); S.bed.visible = false; S.bed.frustumCulled = false; S.bed.renderOrder = 1; S.bed.position.z = -0.2; scene.add(S.bed)
  S.beds = url => new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.NoColorSpace; S.bed.material.uniforms.uT.value = t; S.bed.visible = true })
  /** A point of the page in pixels -> the world at depth z. */
  S.world = (x, y, z = 0) => { const k = (camera.position.z - z) / camera.position.z; return [(x / S.width * 2 - 1) * S.half * k + camera.position.x, (1 - y / S.height * 2) * 5 * k + camera.position.y] }
  S.pixel = p => { V1.copy(p).project(camera); return [(V1.x * 0.5 + 0.5) * S.width, (0.5 - V1.y * 0.5) * S.height] }
  S.render = () => { renderer.info.reset(); renderer.render(scene, camera) }
  /** What is rendered here comes back as pixels on a small canvas: pictures for the book. */
  S.picture = (draw, size = 192) => { const t = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 1, 1, 40); c.position.set(0, 0, 7.6); c.updateMatrixWorld(); draw(s, c); renderer.setRenderTarget(t); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(s, c); const px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(t, 0, 0, size, size, px); renderer.setRenderTarget(null); t.dispose(); const out = document.createElement('canvas'); out.width = out.height = size; const g = out.getContext('2d'), im = g.createImageData(size, size); for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); g.putImageData(im, 0, 0); return out }
  S.fit(); return S
}
