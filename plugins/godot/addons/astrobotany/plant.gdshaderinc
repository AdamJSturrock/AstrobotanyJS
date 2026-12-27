// The body of the three plant shaders. They differ only in how they are drawn: solid, thin (seen from both sides) and glass.
#include "sway.gdshaderinc"
uniform sampler2D colour_map : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D light_map : source_color, hint_default_white, filter_linear_mipmap;
uniform sampler2D orm_map : hint_default_white, filter_linear_mipmap;
uniform sampler2D normal_map : hint_normal, filter_linear_mipmap;
uniform vec4 tint : source_color = vec4(1.0);
uniform vec3 light_tint : source_color = vec3(1.0);
uniform vec2 rough_metal = vec2(1.0);
uniform float glow : hint_range(0.0, 12.0) = 3.0;
uniform float pulse : hint_range(0.0, 1.0) = 1.0; // 0: a steady light
uniform float cutoff : hint_range(0.0, 1.0) = 0.0;
uniform float translucency : hint_range(0.0, 1.0) = 0.25;
varying float brightness;

void vertex() {
	vec3 wind = transpose(mat3(MODEL_MATRIX)) * vec3(cos(wind_angle), 0.0, sin(wind_angle));
	vec2 dir = normalize(wind.xz + vec2(1e-5, 0.0));
	float phase = CUSTOM0.y;
	float along = CUSTOM0.z;
	VERTEX += sway(VERTEX, MODEL_MATRIX[3].xyz, dir, UV2.x, UV2.y, CUSTOM0.x, along, phase, TIME);
	brightness = mix(1.0, signal(UV2.x, along, phase, TIME + dot(MODEL_MATRIX[3].xyz, vec3(1.7, 0.0, 2.3))), pulse);
}

void fragment() {
	vec4 base = texture(colour_map, UV) * tint * vec4(COLOR.rgb, 1.0);
	vec3 orm = texture(orm_map, UV).rgb;
	ALBEDO = base.rgb;
	AO = orm.r;
	ROUGHNESS = orm.g * rough_metal.x;
	METALLIC = orm.b * rough_metal.y;
	NORMAL_MAP = texture(normal_map, UV).rgb;
	EMISSION = texture(light_map, UV).rgb * light_tint * glow * brightness;
#ifdef CUT
	if (base.a < cutoff) {
		discard;
	}
#endif
#ifdef THIN
	BACKLIGHT = base.rgb * translucency;
#endif
#ifdef GLASS
	// Clearest face on, closing up at its edges and where it glows.
	float rim = pow(1.0 - clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 2.2);
	ALPHA = clamp(tint.a + rim * 0.7 + max(EMISSION.r, max(EMISSION.g, EMISSION.b)) * 0.3, 0.0, 1.0);
#endif
}
