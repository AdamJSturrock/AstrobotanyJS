// The wind and the travelling light of AstrobotanyJS (sway() and signal() in src/motion.js), on the numbers a kit keeps in every vertex:
// uv1 = how far up the plant (0 rooted, 1 crown) and its own rhythm; uv2 = how far this part swings and its phase; uv3.x = how far along the part.
// No engine names in here: the Unreal material is written from the same lines.
#ifndef ASTROBOTANY_SWAY
#define ASTROBOTANY_SWAY
#define ASTRO_TAU 6.2831853

struct AstroPlant { float height, swing, water, restless, wave, signalSpeed, strength, speed; };
struct AstroLight { float4 shares; float train, sharp, throb, tempo, signalSpeed; }; // shares: running waves, dots, rings, winking

float AstroBump(float x, float k) { return pow(max(0.5 + 0.5 * sin(x * ASTRO_TAU), 1e-5), k); }
float AstroCrest(float phase, float t, float signalSpeed) { return AstroBump(phase - t * signalSpeed * 0.8, 4.0); }
float AstroBeat(float a, float w, float f) { return smoothstep(a, a + w * 0.3, f) * (1.0 - smoothstep(a + w * 0.3, a + w, f)); }
float AstroKnock(float x) { float f = frac(x); return max(AstroBeat(0.0, 0.28, f), AstroBeat(0.24, 0.42, f) * 0.7); }

float AstroSurge(float t, float travel, float ph, float water)
{
    return water * (sin(t * 1.15 - travel + ph) * 0.75 + sin(t * 0.47 - travel * 0.6 + ph * 2.0) * 0.35)
        + (1.0 - water) * (0.42 + 0.34 * sin(t * 1.5 - travel * 2.0 + ph) + 0.16 * sin(t * 3.7 - travel * 3.0 + ph * 3.0));
}

// How far a vertex moves, +Y up, metres. travel: 0.35 for every metre downwind. dir: where the wind blows, on the ground, in the plant's own space.
// side: 1 where z is 90 degrees after x as in glTF; -1 in a mirrored world, so tendrils still whip the same way round.
float3 AstroSway(AstroPlant q, float travel, float2 dir, float side, float flex, float beat, float reach, float phase, float along, float t)
{
    float T = t * q.speed;
    float stem = flex * flex * q.height * lerp(0.022, 0.055, q.water) * q.strength;
    float push = AstroSurge(T, travel, beat * 2.0, q.water) * stem;
    float across = sin(T * 0.9 + beat * ASTRO_TAU) * stem * 0.35 * side;
    float3 o = float3(dir.x * push - dir.y * across, 0.0, dir.y * push + dir.x * across);
    float amp = reach * q.swing, far = max(along, 1e-5);
    float a = amp * pow(far, 1.35) * q.strength * lerp(0.5, 1.0, q.water);
    float ph = phase * ASTRO_TAU, rate = lerp(2.6, 1.5, q.water);
    float lean = AstroSurge(T - along * (q.water * 0.9 + 0.25), travel, phase * 1.2, q.water) * 0.6;
    float whip = sin(T * rate - along * 4.6 + ph) * 0.34 * side;
    float lift = cos(T * rate * 0.73 - along * 3.8 + ph * 1.7) * 0.26;
    o += a * float3(dir.x * lean - dir.y * whip, lift, dir.y * lean + dir.x * whip);
    // Arms that search by themselves, whatever the weather.
    float reachOut = amp * pow(far, 1.2), c = reachOut * q.restless * 0.55, u = t * 0.83 + ph * 3.0, v = along * 3.1;
    o += c * float3(side * sin(u - v) * cos(t * 0.31 + ph), 0.7 * sin(u * 0.77 - v * 1.3 + ph * 2.0), cos(u * 1.13 - v) * cos(t * 0.27 + ph * 1.6));
    o.y += reachOut * q.wave * AstroCrest(phase, t, q.signalSpeed) * 0.6;
    return o;
}

// How bright the plant's light is at a vertex: 1 is steady.
float AstroSignal(AstroLight q, float flex, float along, float phase, float t)
{
    float path = flex + along * 0.45, s = q.signalSpeed;
    float4 k = q.shares / max(1.0, q.shares.x + q.shares.y + q.shares.z + q.shares.w);
    float flow = AstroBump(path * q.train - t * s, 2.0 + q.sharp * q.sharp * 40.0) * (1.6 + q.sharp * 1.6);
    float dart = AstroBump(path * q.train * 1.7 - t * s * (0.7 + frac(phase * 7.3) * 0.9) + phase * 5.0, 60.0) * 4.0;
    float wink = 0.1 + 3.0 * AstroBump(t * s * (0.6 + phase * 2.0) + phase * 17.0, 14.0);
    float light = 1.0 - k.x - k.y - k.z - k.w + k.x * (0.12 + flow) + k.y * (0.08 + dart) + k.z * (0.12 + 2.2 * AstroCrest(phase, t, s)) + k.w * wink;
    return light * (1.0 - q.throb * 0.6 + q.throb * 1.6 * AstroKnock(t * q.tempo - flex * 0.12));
}
#endif
