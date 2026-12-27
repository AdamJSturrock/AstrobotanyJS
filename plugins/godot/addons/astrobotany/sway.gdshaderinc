// The wind and the travelling light of AstrobotanyJS (sway() and signal() in src/motion.js), on the numbers a kit keeps in every vertex:
// UV2 = how far up the plant (0 rooted, 1 crown) and its own rhythm; CUSTOM0 = how far this part swings, its phase, how far along the part.
uniform float height = 1.0;
uniform float swing = 1.0; // metres that a swing of 1 stands for
uniform float water : hint_range(0.0, 1.0) = 0.0; // 0 stands in air, 1 in water
uniform float restless = 0.0;
uniform float wave = 0.0;
uniform float signal_speed = 0.3;
uniform vec4 lights = vec4(0.0); // shares of running waves, dots, rings and winking
uniform float train = 2.2;
uniform float sharp = 0.4;
uniform float throb = 0.0;
uniform float tempo = 0.3;
uniform float wind_strength : hint_range(0.0, 3.0) = 1.0;
uniform float wind_speed : hint_range(0.0, 3.0) = 1.0;
uniform float wind_angle : hint_range(-3.1416, 3.1416) = 0.4;

float bump(float x, float k) { return pow(0.5 + 0.5 * sin(x * TAU), k); }
float crest(float phase, float t) { return bump(phase - t * signal_speed * 0.8, 4.0); }
float beat_of(float a, float w, float f) { return smoothstep(a, a + w * 0.3, f) * (1.0 - smoothstep(a + w * 0.3, a + w, f)); }
float knock(float x) { float f = fract(x); return max(beat_of(0.0, 0.28, f), beat_of(0.24, 0.42, f) * 0.7); }

float surge(float t, float travel, float ph) {
	return water * (sin(t * 1.15 - travel + ph) * 0.75 + sin(t * 0.47 - travel * 0.6 + ph * 2.0) * 0.35)
		+ (1.0 - water) * (0.42 + 0.34 * sin(t * 1.5 - travel * 2.0 + ph) + 0.16 * sin(t * 3.7 - travel * 3.0 + ph * 3.0));
}

// p: the vertex in the plant's space. at: where the plant stands, so neighbours do not move as one. dir: the wind in the plant's space.
vec3 sway(vec3 p, vec3 at, vec2 dir, float flex, float beat, float reach, float along, float phase, float t) {
	float T = t * wind_speed;
	float travel = (p.x * dir.x + p.z * dir.y) * 0.35 + dot(at.xz, vec2(cos(wind_angle), sin(wind_angle))) * 0.35;
	float stem = flex * flex * height * mix(0.022, 0.055, water) * wind_strength;
	float s0 = surge(T, travel, beat * 2.0);
	float side = sin(T * 0.9 + beat * TAU) * stem * 0.35;
	vec3 o = vec3(dir.x * s0 * stem - dir.y * side, 0.0, dir.y * s0 * stem + dir.x * side);
	float amp = reach * swing;
	if (amp > 0.0) {
		float a = amp * pow(along, 1.35) * wind_strength * mix(0.5, 1.0, water);
		float ph = phase * TAU;
		float rate = mix(2.6, 1.5, water);
		float s1 = surge(T - along * (water * 0.9 + 0.25), travel, phase * 1.2) * 0.6;
		float whip = sin(T * rate - along * 4.6 + ph) * 0.34;
		float lift = cos(T * rate * 0.73 - along * 3.8 + ph * 1.7) * 0.26;
		o += a * vec3(dir.x * s1 - dir.y * whip, lift, dir.y * s1 + dir.x * whip);
		float c = amp * pow(along, 1.2) * restless * 0.55;
		float u = t * 0.83 + ph * 3.0;
		float v = along * 3.1;
		o += c * vec3(sin(u - v) * cos(t * 0.31 + ph), 0.7 * sin(u * 0.77 - v * 1.3 + ph * 2.0), cos(u * 1.13 - v) * cos(t * 0.27 + ph * 1.6));
		o.y += amp * pow(along, 1.2) * wave * crest(phase, t) * 0.6;
	}
	return o;
}

// How bright the plant's light is here: 1 is steady.
float signal(float flex, float along, float phase, float t) {
	float path = flex + along * 0.45;
	vec4 s = lights / max(1.0, lights.x + lights.y + lights.z + lights.w);
	float flow = bump(path * train - t * signal_speed, 2.0 + sharp * sharp * 40.0) * (1.6 + sharp * 1.6);
	float dart = bump(path * train * 1.7 - t * signal_speed * (0.7 + fract(phase * 7.3) * 0.9) + phase * 5.0, 60.0) * 4.0;
	float wink = 0.1 + 3.0 * bump(t * signal_speed * (0.6 + phase * 2.0) + phase * 17.0, 14.0);
	float light = 1.0 - s.x - s.y - s.z - s.w + s.x * (0.12 + flow) + s.y * (0.08 + dart) + s.z * (0.12 + 2.2 * crest(phase, t)) + s.w * wink;
	return light * (1.0 - throb * 0.6 + throb * 1.6 * knock(t * tempo - flex * 0.12));
}
