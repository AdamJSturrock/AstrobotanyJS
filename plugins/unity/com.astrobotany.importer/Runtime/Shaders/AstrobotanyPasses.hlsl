// What the four passes of the plant shader share.
#ifndef ASTROBOTANY_PASSES
#define ASTROBOTANY_PASSES
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#include "AstrobotanySway.hlsl"

TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);
TEXTURE2D(_BumpMap); SAMPLER(sampler_BumpMap);
TEXTURE2D(_OrmMap); SAMPLER(sampler_OrmMap);
TEXTURE2D(_EmissionMap); SAMPLER(sampler_EmissionMap);

// One block, the same in every pass, so the SRP Batcher can draw plants together.
CBUFFER_START(UnityPerMaterial)
    float4 _BaseMap_ST, _BaseColor, _EmissionColor, _Shares;
    float _Roughness, _Metallic, _Cutoff, _Glow, _Pulse, _Translucency;
    float _WindStrength, _WindSpeed, _WindAngle, _Height, _Swing, _Water, _Restless, _Wave, _Signal, _Train, _Sharp, _Throb, _Tempo;
CBUFFER_END

struct Attributes
{
    float4 positionOS : POSITION; float3 normalOS : NORMAL; float4 tangentOS : TANGENT;
    float2 uv : TEXCOORD0, sway1 : TEXCOORD1, sway2 : TEXCOORD2, sway3 : TEXCOORD3;
    UNITY_VERTEX_INPUT_INSTANCE_ID
};
struct Varyings
{
    float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; float3 positionWS : TEXCOORD1; float3 normalWS : TEXCOORD2; float4 tangentWS : TEXCOORD3; float2 lightAndFog : TEXCOORD4;
    UNITY_VERTEX_INPUT_INSTANCE_ID
    UNITY_VERTEX_OUTPUT_STEREO
};

// Where a vertex is now. glTFast turns the v of every UV set over, so the second number of each pair is turned back.
float3 Moved(Attributes v, out float brightness)
{
    AstroPlant q; q.height = _Height; q.swing = _Swing; q.water = _Water; q.restless = _Restless; q.wave = _Wave; q.signalSpeed = _Signal; q.strength = _WindStrength; q.speed = _WindSpeed;
    AstroLight l; l.shares = _Shares; l.train = _Train; l.sharp = _Sharp; l.throb = _Throb; l.tempo = _Tempo; l.signalSpeed = _Signal;
    float flex = v.sway1.x, beat = 1.0 - v.sway1.y, reach = v.sway2.x, phase = 1.0 - v.sway2.y, along = v.sway3.x, t = _Time.y;
    float2 blows = float2(cos(_WindAngle), sin(_WindAngle));
    float3 stands = TransformObjectToWorld(float3(0, 0, 0)), here = TransformWorldToObjectDir(float3(blows.x, 0, blows.y));
    float2 dir = normalize(here.xz + float2(1e-5, 0));
    // Neighbours feel the same gust one after the other.
    float travel = (dot(v.positionOS.xz, dir) + dot(stands.xz, blows)) * 0.35;
    brightness = lerp(1.0, AstroSignal(l, flex, along, phase, t + dot(stands, float3(1.7, 0, 2.3))), _Pulse);
    return v.positionOS.xyz + AstroSway(q, travel, dir, -1.0, flex, beat, reach, phase, along, t);
}

Varyings PlantVertex(Attributes v)
{
    Varyings o = (Varyings)0;
    UNITY_SETUP_INSTANCE_ID(v); UNITY_TRANSFER_INSTANCE_ID(v, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
    float brightness; o.positionWS = TransformObjectToWorld(Moved(v, brightness));
    o.positionCS = TransformWorldToHClip(o.positionWS);
    o.normalWS = TransformObjectToWorldNormal(v.normalOS);
    o.tangentWS = float4(TransformObjectToWorldDir(v.tangentOS.xyz), v.tangentOS.w * GetOddNegativeScale());
    o.uv = v.uv * _BaseMap_ST.xy + _BaseMap_ST.zw;
    o.lightAndFog = float2(brightness, ComputeFogFactor(o.positionCS.z));
    return o;
}

float4 BaseAt(float2 uv)
{
    float4 c = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, uv) * _BaseColor;
#if defined(_ALPHATEST_ON)
    clip(c.a - _Cutoff);
#endif
    return c;
}

float3 NormalAt(Varyings i, bool front)
{
    float3 n = normalize(i.normalWS) * (front ? 1.0 : -1.0);
#if defined(_NORMALMAP)
    float3 bump = UnpackNormal(SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, i.uv));
    float3 across = i.tangentWS.xyz, up = cross(n, across) * i.tangentWS.w;
    n = normalize(across * bump.x + up * bump.y + n * bump.z);
#endif
    return n;
}

float4 PlantFragment(Varyings i, bool front : SV_IsFrontFace) : SV_Target
{
    UNITY_SETUP_INSTANCE_ID(i); UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
    float4 base = BaseAt(i.uv);
    float3 orm = SAMPLE_TEXTURE2D(_OrmMap, sampler_OrmMap, i.uv).rgb, n = NormalAt(i, front), eye = GetWorldSpaceNormalizeViewDir(i.positionWS);

    InputData scene = (InputData)0;
    scene.positionWS = i.positionWS; scene.normalWS = n; scene.viewDirectionWS = eye; scene.fogCoord = i.lightAndFog.y;
    scene.shadowCoord = TransformWorldToShadowCoord(i.positionWS); scene.bakedGI = SampleSH(n);
    scene.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(i.positionCS); scene.shadowMask = float4(1, 1, 1, 1);

    SurfaceData skin = (SurfaceData)0;
    skin.albedo = base.rgb; skin.metallic = orm.b * _Metallic; skin.smoothness = 1.0 - orm.g * _Roughness; skin.occlusion = orm.r; skin.normalTS = float3(0, 0, 1);
    skin.emission = SAMPLE_TEXTURE2D(_EmissionMap, sampler_EmissionMap, i.uv).rgb * _EmissionColor.rgb * _Glow * i.lightAndFog.x;
    skin.alpha = 1.0;
#if defined(_GLASS)
    // Clearest face on, closing up at its edges and where it glows.
    skin.alpha = saturate(base.a + pow(1.0 - saturate(abs(dot(n, eye))), 2.2) * 0.7 + max(skin.emission.r, max(skin.emission.g, skin.emission.b)) * 0.3);
#endif
#if defined(_THIN)
    // Light that comes through a leaf from behind.
    Light sun = GetMainLight(scene.shadowCoord);
    skin.emission += base.rgb * sun.color * (saturate(-dot(n, sun.direction)) * sun.shadowAttenuation * _Translucency);
#endif
    float4 c = UniversalFragmentPBR(scene, skin);
    c.rgb = MixFog(c.rgb, i.lightAndFog.y);
    return float4(c.rgb, skin.alpha);
}

float3 _LightDirection, _LightPosition;
Varyings ShadowVertex(Attributes v)
{
    Varyings o = PlantVertex(v);
#if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
    float3 toLight = normalize(_LightPosition - o.positionWS);
#else
    float3 toLight = _LightDirection;
#endif
    o.positionCS = TransformWorldToHClip(ApplyShadowBias(o.positionWS, o.normalWS, toLight));
#if UNITY_REVERSED_Z
    o.positionCS.z = min(o.positionCS.z, UNITY_NEAR_CLIP_VALUE);
#else
    o.positionCS.z = max(o.positionCS.z, UNITY_NEAR_CLIP_VALUE);
#endif
    return o;
}
float4 DepthFragment(Varyings i) : SV_Target { UNITY_SETUP_INSTANCE_ID(i); BaseAt(i.uv); return 0; }
float4 DepthNormalsFragment(Varyings i, bool front : SV_IsFrontFace) : SV_Target { UNITY_SETUP_INSTANCE_ID(i); BaseAt(i.uv); return float4(NormalAt(i, front), 0); }
#endif
