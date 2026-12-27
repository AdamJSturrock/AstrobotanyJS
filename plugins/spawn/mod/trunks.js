// Plants let bodies through, so nobody is caught in leaves. This stands unseen posts in the trunks near the player's view: one for
// each piece of trunk or thick limb that reaches down to where people walk, so a banyan with ten stems has ten.
// Adapted from ProcThreeTree's plugins/spawn/mod/trunks.js (MIT, Copyright (c) 2026 SamG-Coder and contributors; see THIRD_PARTY.md).
import { kindOf } from "./grower.js";
const TALL = 2.2, THIN = .04, NEAR = 14, EACH = 10;
const posts = new Map(); // plant -> { is, posts }
// The posts of one plant: [x, bottom, z, radius, top] in the world. Pure, so a test can check it.
export function postsOf(trunk, { x, y, z }, scale = 1, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), out = [];
  for (const [ax, ay, az, bx, by, bz, r] of trunk) {
    // The part of this piece between the ground and head height.
    const lo = Math.min(ay, by) * scale, hi = Math.max(ay, by) * scale, R = r * scale; if (lo > TALL || hi < 0 || R < THIN) continue;
    const at = (h) => { const t = by === ay ? .5 : (h / scale - ay) / (by - ay), px = (ax + (bx - ax) * t) * scale, pz = (az + (bz - az) * t) * scale; return [px * c + pz * s, pz * c - px * s]; };
    const from = Math.max(0, lo), to = Math.min(TALL, hi), run = Math.hypot(...[0, 1].map((k) => at(to)[k] - at(from)[k])), n = Math.max(1, Math.min(3, Math.ceil(run / (2 * R))));
    // A leaning piece is a stair of upright posts.
    for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n, [px, pz] = at((a + b) / 2); out.push([x + px, y + Math.max(0, a - R * .5), z + pz, R, y + b + R * .5]); }
  }
  return out.sort((a, b) => b[3] - a[3]).slice(0, EACH);
}
let wait = 0;
export function step(dt) {
  if ((wait -= dt) > 0) return;
  wait = .2;
  const my = mainCamera?.at; if (!my) return;
  const seen = new Set();
  for (const t of having("mods/astrobotany/tree", "at")) {
    if (t["mods/astrobotany/ghost"] || !t.passable || t.at.space !== my.space) continue;
    if (Math.abs(t.at.x - my.x) > NEAR || Math.abs(t.at.z - my.z) > NEAR) continue;
    const kind = kindOf(t["mods/astrobotany/tree"]); if (!kind?.trunk.length) continue;
    const scale = t.size?.y ?? 1, turn = t.rotation?.y ?? 0, is = [kind.row, scale, turn, t.at.x, t.at.y, t.at.z].join();
    seen.add(t);
    if (posts.get(t)?.is === is) continue;
    for (const p of posts.get(t)?.posts ?? []) destroy(p);
    posts.set(t, { is, posts: postsOf(kind.trunk, t.at, scale, turn).map(([x, y0, z, r, y1]) => spawn({ at: [t.at.space, x, (y0 + y1) / 2, z], size: [2 * r, y1 - y0, 2 * r], passable: false, "mods/astrobotany/trunk": true })) });
  }
  for (const [t, p] of posts) if (!seen.has(t)) { for (const q of p.posts) destroy(q); posts.delete(t); }
}
