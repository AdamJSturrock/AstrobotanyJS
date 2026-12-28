// The movement a kind of plant has of its own (src/moves.js), in TSL: stir() once more, on the graphics card. Change both together.
// Six numbers-of-four per plant; nothing in the vertices, no new output of the vertex stage, and a plant that has no movement of its own
// takes the short side of one branch.
import * as THREE from 'three/webgpu'
import { atan, cos, float, If, mix, normalGeometry, pow, sin, uniform, vec3 } from 'three/tsl'
import { movesOf } from '../moves.js'

const TAU = 6.283
/** What the plant being drawn does. Per layer: a swell lift lean twist, b up out round rate, c pulse sharp girth and (first) where it starts, (second) the height at which it is free. */
export const moving4 = () => {
  const four = read => uniform(new THREE.Vector4()).onObjectUpdate(({ object, material }, self) => { const q = movesOf((object?.userData.plant ?? material?.userData?.plant)?.genome); if (q) read(q, self.value); else self.value.set(0, 0, 0, 0) })
  return [0, 1].map(i => ({ a: four((q, v) => v.fromArray(q.A[i], 0)), b: four((q, v) => v.fromArray(q.A[i], 4)), c: four((q, v) => v.set(q.A[i][8], q.A[i][9], q.A[i][10], i ? q.hold : q.A[0][11])) }))
}
const ease = (a, b, x) => { const t = x.sub(a).div(float(b).sub(a)).saturate(); return t.mul(t).mul(float(3).sub(t.mul(2))) }
/** Shift `at` (a var) by what the plant does at `now`. rest: where the point rests, pivot: the middle of its stem, part: 1 where it is not on a stem, much: how much life there is in it. */
export function stirNode(L, { at, rest, pivot, part, height, much, now }) {
  If(L[0].b.w.add(L[1].b.w).greaterThan(0), () => {
    const q = rest.div(height).toVar(), hold = L[1].c.w, r = q.xz.length().toVar(), far = hold.negate().max(1e-4), w = hold.greaterThan(0).select(ease(0, hold.max(1e-4), q.y), hold.lessThan(0).select(ease(far, far.mul(1.6), r).mul(ease(0, 0.25, q.y)), float(1))).mul(ease(0, 2, now)).mul(height).toVar()
    const h = q.y.clamp(0, 1.3).toVar(), tall = h.mul(h.sqrt()), a = atan(q.z, q.x.add(1e-6)).toVar(), from = rest.sub(pivot).div(height).toVar(), off = from.mul(float(0.04).div(from.length().max(1e-6)).min(1)).mul(float(1).sub(part)).toVar(), sum = vec3(0).toVar()
    L.forEach((l, i) => {
      const start = i ? L[0].c.w.mul(7.13).add(0.37).fract() : L[0].c.w, f = now.mul(l.b.w).sub(h.mul(l.b.x)).sub(r.mul(l.b.y)).add(start).mul(TAU).sub(a.mul(l.b.z)).toVar()
      const on = l.b.z.equal(0).select(float(1), r.mul(5).min(1)).mul(w).toVar(), u = sin(f), s = mix(u, pow(u.mul(0.5).add(0.5).max(1e-5), 5).mul(1.6).sub(0.4), l.c.y).mul(on).toVar(), tw = l.a.w.mul(s).mul(h.mul(1.4).min(1)).toVar()
      sum.addAssign(vec3(q.x.mul(l.a.x).add(tall.mul(l.a.z)).mul(s).sub(q.z.mul(tw)), l.a.y.mul(s), q.z.mul(l.a.x).mul(s).add(tall.mul(l.a.z).mul(sin(f.add(1.9)).mul(on))).add(q.x.mul(tw))).add(normalGeometry.mul(l.c.x.mul(s))).add(off.mul(l.c.z.mul(s))))
    })
    at.addAssign(sum.mul(much))
  })
}
