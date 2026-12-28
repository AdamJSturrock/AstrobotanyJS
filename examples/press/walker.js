// Whoever walks over the ground on this page: a long-legged thing on claws or in boots, a ball that rolls, a bell that hops. Each sets its feet where it looks as if it does, and says so: that is where the ground is pressed.
import * as THREE from 'three/webgpu'
import { cameraProjectionMatrix, float, mix, normalView, positionLocal, positionView, positionViewDirection, sin, smoothstep, uniform, vec3, vec4 } from 'three/tsl'

const UP = new THREE.Vector3(0, 1, 0), v = () => new THREE.Vector3()
const lathe = (points, n = 20) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), n)

export function createWalker() {
  const group = new THREE.Group(), beat = uniform(0), lamp = uniform(0.6), skin = (a, b, rough = 0.34) => { const m = new THREE.MeshStandardNodeMaterial({ roughness: rough }), rim = float(1).sub(normalView.dot(positionViewDirection).abs()).pow(2.6); m.colorNode = mix(vec3(...new THREE.Color(a)), vec3(...new THREE.Color(b)), smoothstep(-0.12, 0.2, positionLocal.y)); m.emissiveNode = vec3(1, 0.55, 0.32).mul(rim.mul(0.16).mul(lamp)); return m }
  // A print is a hole only to the eye: the ground's mesh stays where it was. So what stands in it is drawn a hand nearer than it is, or the ground would hide it.
  const sunk = m => { m.vertexNode = cameraProjectionMatrix.mul(vec4(positionView.mul(float(1).sub(float(0.17).div(positionView.length()))), 1)); return m }
  const hide = skin('#0d0a16', '#332848'), shell = skin('#0f0a18', '#43304f', 0.26), sole = sunk(skin('#0c0a10', '#1d1722', 0.8)), claw = sunk(skin('#0d0a16', '#2c2340', 0.4)), glow = new THREE.MeshStandardNodeMaterial({ roughness: 0.3, color: '#2a0f08' }); glow.emissiveNode = vec3(1, 0.42, 0.13).mul(sin(beat.mul(2.1).sub(positionLocal.z.mul(9))).mul(0.3).add(0.9)).mul(lamp.mul(1.9))
  const add = (geo, mat, to = group) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; to.add(m); return m }

  // The long-legged one.
  const strider = new THREE.Group(), body = new THREE.Group(); strider.add(body); group.add(strider)
  { // A slim body like a seed, a neck that ends in a lantern, and a train of soft fronds behind it.
    const seed = add(new THREE.SphereGeometry(0.12, 32, 24), shell, body), p = seed.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = z / 0.12, k = 1 - 0.32 * t * t * (t > 0 ? 1.25 : 0.7); p.setXYZ(i, x * k * 0.92, y * k * 0.78 + 0.035 * t * t + Math.max(0, y) * 0.1 * Math.cos(x * 60), z * 1.9) } seed.geometry.computeVertexNormals()
    const line = (pts, r0, r1, mat) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(c, 22, 1, 8), q = g.attributes.position, m = v(); for (let i = 0; i < q.count; i++) { const t = Math.floor(i / 9) / 22; c.getPointAt(t, m); const w = r0 + (r1 - r0) * t; q.setXYZ(i, m.x + (q.getX(i) - m.x) * w, m.y + (q.getY(i) - m.y) * w, m.z + (q.getZ(i) - m.z) * w) } g.computeVertexNormals(); return add(g, mat, body) }
    line([[0, 0.02, -0.17], [0, 0.09, -0.26], [0, 0.2, -0.28], [0, 0.27, -0.33]], 0.034, 0.012, shell); const lantern = add(new THREE.SphereGeometry(0.036, 20, 14), glow, body); lantern.scale.set(0.85, 0.8, 1.3); lantern.position.set(0, 0.275, -0.36); lantern.castShadow = false; line([[0, 0.29, -0.33], [0.012, 0.36, -0.28], [0.03, 0.4, -0.2]], 0.006, 0.001, hide); line([[0, 0.29, -0.33], [-0.012, 0.36, -0.28], [-0.03, 0.4, -0.2]], 0.006, 0.001, hide)
    line([[0, 0.098, -0.14], [0, 0.103, -0.04], [0, 0.1, 0.06], [0, 0.082, 0.16]], 0.0055, 0.002, glow).castShadow = false
    for (let k = 0; k < 7; k++) { const u = k - 3, t = line([[0, 0, 0], [u * 0.012, 0.03, 0.07], [u * 0.03, 0.005, 0.17], [u * 0.05, -0.06 - 0.012 * Math.abs(u), 0.27]], 0.011, 0.0015, hide); t.position.set(u * 0.012, 0.035, 0.19); t.userData.wave = k * 1.3; (body.userData.tails ??= []).push(t) } }
  const bone = r => lathe([[0.001, 0], [r * 1.35, 0.02], [r, 0.12], [r * 0.72, 0.55], [r * 0.85, 0.94], [r * 1.05, 1], [0.001, 1.03]], 10)
  const legs = [-1, 1].map(side => {
    const thigh = add(bone(0.024), hide, strider), shin = add(bone(0.014), hide, strider), foot = new THREE.Group(), paw = new THREE.Group(), boot = new THREE.Group(); foot.add(paw, boot); strider.add(foot)
    // The same toes that src/ground/press.js presses.
    const pad = (w, l, x, z, turn, to, mat = claw, tall = 0.7) => { const m = add(new THREE.CapsuleGeometry(w, Math.max(0.001, l * 2 - w * 2), 5, 12).rotateX(Math.PI / 2).scale(1, tall, 1), mat, to); m.position.set(x, w * tall * 0.8, -z); m.rotation.y = -turn; return m }
    pad(0.052, 0.058, 0, -0.06, 0, paw); pad(0.02, 0.072, 0, 0.066, 0, paw); pad(0.019, 0.076, 0.065, 0.034, 0.56, paw); pad(0.019, 0.076, -0.065, 0.034, -0.56, paw); pad(0.011, 0.03, 0, -0.155, 0, paw); for (const [x, z, a] of [[0, 0.165, 0], [0.114, 0.115, 0.56], [-0.114, 0.115, -0.56]]) pad(0.0075, 0.02, x, z, a, paw, sole)
    pad(0.062, 0.1, 0, 0.062, 0, boot, sole, 0.75); pad(0.052, 0.062, 0, -0.095, 0, boot, sole, 1.1); const cuff = add(lathe([[0.05, 0.02], [0.056, 0.09], [0.045, 0.17], [0.05, 0.19], [0.03, 0.195]], 16), sole, boot); cuff.position.z = 0.09
    return { side, thigh, shin, foot, paw, boot, at: v(), from: v(), to: v(), t: 1, yaw: 0, first: true, ahead: v() }
  })
  // The ball: ribs all round, so that you see it turn.
  const roller = new THREE.Group(), ball = add(new THREE.SphereGeometry(0.2, 40, 36).rotateZ(Math.PI / 2), shell, roller); { const p = ball.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, z), w = Math.abs(x) / 0.2, k = 1 + 0.05 * Math.max(0, 1 - w * 1.5) * Math.tanh(4 * Math.sin(a * 10)) - 0.08 * w * w; p.setXYZ(i, x * 0.78, y * k, z * k) } ball.geometry.computeVertexNormals(); for (const s of [-1, 1]) { const hub = add(new THREE.SphereGeometry(0.06, 16, 12), glow, roller); hub.position.x = s * 0.135; hub.scale.x = 0.5; hub.castShadow = false; for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * Math.PI * 2, d = add(new THREE.SphereGeometry(0.0105, 8, 6), glow, ball); d.position.set(s * 0.072, Math.sin(a) * 0.186, Math.cos(a) * 0.186); d.castShadow = false } } } group.add(roller)
  // The bell: a heavy round foot, and a soft body that squashes.
  const hopper = new THREE.Group(), bell = add(lathe([[0.001, 0], [0.13, 0.002], [0.165, 0.02], [0.17, 0.045], [0.12, 0.075], [0.1, 0.13], [0.15, 0.24], [0.165, 0.33], [0.12, 0.44], [0.05, 0.5], [0.001, 0.51]], 32), shell, hopper), belt = add(new THREE.TorusGeometry(0.108, 0.02, 10, 32).rotateX(Math.PI / 2), glow, hopper); belt.position.y = 0.105; belt.castShadow = false; group.add(hopper)

  const at = v(), go = v(), want = v(), sum = v(), knee = v(), hip = v(), dir = v(), side = v(), a = v(), b = v(), last = v(); let yaw = 0, kind = 'paw', speed = 0, stride = 0, hop = 0, hopping = false, roll = 0, squash = 0, ready = false
  const HEIGHT = 0.62, THIGH = 0.33, SHIN = 0.45, limb = (m, p, q) => { dir.subVectors(q, p); const l = dir.length(); m.position.copy(p); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, dir.divideScalar(l || 1)) }
  return {
    group, at, get yaw() { return yaw }, get speed() { return speed }, get kind() { return kind }, lamp,
    wear(k) { kind = k; const legged = k === 'paw' || k === 'foot'; strider.visible = legged; roller.visible = k === 'wheel'; hopper.visible = k === 'pad'; for (const l of legs) { l.paw.visible = k === 'paw'; l.boot.visible = k === 'foot' } last.set(1e6, 0, 0) },
    place(x, z, turn = 0) { at.set(x, 0, z); go.set(0, 0, 0); yaw = turn; ready = false; hop = 0; hopping = false; last.set(1e6, 0, 0) },
    /** goal: where to, or null. most: metres a second. height(x, z): the ground as it is now. press(mark): a foot came down. */
    update(dt, goal, most, height, press) {
      beat.value += dt; want.set(0, 0, 0); if (goal) { want.set(goal.x - at.x, 0, goal.z - at.z); const d = want.length(); want.multiplyScalar(d > 0.12 ? Math.min(most, d * 2.2) / d : 0) }
      const air = kind === 'pad'; go.lerp(want, 1 - Math.exp(-dt * 5)); speed = go.length(); if (speed > 0.05) { const to = Math.atan2(-go.x, -go.z); yaw += ((to - yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI) * (1 - Math.exp(-dt * 6)) } const fx = -Math.sin(yaw), fz = -Math.cos(yaw), sx = -fz, sz = fx
      if (!air || hopping) at.addScaledVector(go, dt * (air ? 1.35 : 1))
      if (kind === 'wheel') {
        const y = height(at.x, at.z); if (last.x > 1e5) last.copy(at); const d = Math.hypot(at.x - last.x, at.z - last.z); if (d > 0.045) { roll += d; press({ x: at.x, z: at.z, fromX: last.x, fromZ: last.z, dx: at.x - last.x, dz: at.z - last.z, kind: 'wheel', travel: roll, pressure: 0.95, echo: 0.28, crumbs: 0.22 }); last.copy(at) }
        roller.position.set(at.x, y + 0.2, at.z); roller.rotation.set(0, yaw, 0); ball.rotation.x -= Math.hypot(go.x, go.z) * dt / 0.2; return
      }
      if (air) {
        const y = height(at.x, at.z); squash *= Math.exp(-dt * 7); if (!hopping) { hop += dt; if (speed > 0.1 && hop > 0.16 || !ready) { hopping = ready; hop = 0; if (!ready) { ready = true } } } else { hop += dt; if (hop > 0.4) { hopping = false; hop = 0; squash = 1; press({ x: at.x, z: at.z, dx: fx, dz: fz, kind: 'pad', pressure: 1.15 }) } }
        const u = hopping ? hop / 0.4 : 0, up = 4 * u * (1 - u) * 0.36, s = 1 - 0.3 * squash * Math.cos((1 - squash) * 9) + (hopping ? 0.12 : -0.1 * Math.min(1, hop * 6) * (speed > 0.1)); hopper.position.set(at.x, y + up, at.z); hopper.rotation.set(-u * (1 - u) * 0.9 * Math.min(1, speed), yaw, 0, 'YXZ'); bell.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); belt.position.y = 0.105 * s; return
      }
      // Two feet, one at a time: the one furthest behind swings when the body has gone on without it.
      if (!ready) { for (const l of legs) { l.at.set(at.x + sx * l.side * 0.13 + fx * l.side * 0.1, 0, at.z + sz * l.side * 0.13 + fz * l.side * 0.1); l.at.y = height(l.at.x, l.at.z); l.yaw = yaw; l.t = 1 } ready = true }
      const swing = Math.max(0.2, 0.36 - speed * 0.05), lead = speed * swing * 0.62 + Math.min(0.2, speed * 0.13); let busy = legs.some(l => l.t < 1)
      for (const l of [...legs].sort((p, q) => p.at.x * fx + p.at.z * fz - q.at.x * fx - q.at.z * fz)) {
        const hx = at.x + sx * l.side * 0.115, hz = at.z + sz * l.side * 0.115; if (l.t >= 1 && !busy) { const off = Math.hypot(hx + fx * lead * 0.3 - l.at.x, hz + fz * lead * 0.3 - l.at.z), turned = Math.abs(((yaw - l.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (off > 0.12 + speed * 0.1 || turned > 0.7) { l.t = 0; l.from.copy(l.at); busy = true } }
        if (l.t < 1) { l.t = Math.min(1, l.t + dt / swing); l.to.set(hx + fx * lead + go.x * (1 - l.t) * swing, 0, hz + fz * lead + go.z * (1 - l.t) * swing); const e = l.t * l.t * (3 - 2 * l.t); l.at.lerpVectors(l.from, l.to, e); if (l.t >= 1) { l.yaw = yaw - l.side * 0.1; press({ x: l.at.x, z: l.at.z, dx: -Math.sin(l.yaw), dz: -Math.cos(l.yaw), kind, side: l.side, pressure: 0.9 + Math.min(0.2, speed * 0.08) }) } l.at.y = height(l.at.x, l.at.z) + Math.sin(l.t * Math.PI) * 0.15 } else l.at.y += (height(l.at.x, l.at.z) - l.at.y) * Math.min(1, dt * 14)
        l.foot.position.copy(l.at); l.foot.rotation.set(-Math.sin(l.t * Math.PI) * 0.5 * (l.t < 0.6 ? 1 : -0.4), l.t < 1 ? yaw : l.yaw, 0, 'YXZ')
      }
      const ground = (legs[0].at.y + legs[1].at.y) / 2, low = Math.min(legs[0].at.y, legs[1].at.y), bob = legs.reduce((s, l) => s + Math.sin(l.t * Math.PI), 0); body.position.set(at.x, 0, at.z); sum.y += (Math.min(ground, low + 0.08) + HEIGHT - 0.03 * speed + bob * 0.025 - sum.y) * Math.min(1, dt * 12); if (Math.abs(sum.y - ground) > 1.5) sum.y = ground + HEIGHT; body.position.y = sum.y; body.rotation.set(-0.1 * speed + 0.04 * Math.sin(beat.value * 2), yaw, (legs[0].t < 1 ? 0.05 : legs[1].t < 1 ? -0.05 : 0), 'YXZ'); for (const t of body.userData.tails) t.rotation.set(Math.sin(beat.value * 2.1 - t.userData.wave) * 0.12 - speed * 0.12, Math.sin(beat.value * 1.7 + t.userData.wave) * 0.16, 0)
      side.set(sx, 0, sz); for (const l of legs) { hip.set(at.x + sx * l.side * 0.1, sum.y - 0.07, at.z + sz * l.side * 0.1); a.copy(l.at); a.y += 0.04; b.subVectors(a, hip); const d = Math.min(b.length(), (THIGH + SHIN) * 0.995), c = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), h = Math.sqrt(Math.max(0, THIGH * THIGH - c * c)); b.normalize(); knee.crossVectors(b, side).normalize(); if (knee.x * fx + knee.z * fz > 0) knee.negate(); knee.multiplyScalar(h).addScaledVector(b, c).add(hip).addScaledVector(side, l.side * 0.035); limb(l.thigh, hip, knee); limb(l.shin, knee, a) }
    },
  }
}
