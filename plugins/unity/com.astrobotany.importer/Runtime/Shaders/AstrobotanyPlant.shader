// Plants from AstrobotanyJS kits, for the Universal Render Pipeline: wind, travelling light, glass, leaves lit from behind.
// Not yet run in Unity: see the README.
Shader "Astrobotany/Plant"
{
    Properties
    {
        [MainTexture] _BaseMap ("Colour", 2D) = "white" {}
        [MainColor] _BaseColor ("Tint", Color) = (1, 1, 1, 1)
        [Normal] _BumpMap ("Relief", 2D) = "bump" {}
        _OrmMap ("Occlusion, roughness, metal", 2D) = "white" {}
        _EmissionMap ("Light", 2D) = "white" {}
        _EmissionColor ("Light tint", Color) = (0, 0, 0, 1)
        _Roughness ("Roughness", Range(0, 1)) = 1
        _Metallic ("Metal", Range(0, 1)) = 0
        _Cutoff ("Cut-out", Range(0, 1)) = 0.4
        _Translucency ("Light through leaves", Range(0, 2)) = 0.35
        [Header(Light)]
        _Glow ("Glow", Range(0, 12)) = 3
        _Pulse ("Travelling light", Range(0, 1)) = 1
        [Header(Wind)]
        _WindStrength ("Strength", Range(0, 3)) = 1
        _WindSpeed ("Speed", Range(0, 3)) = 1
        _WindAngle ("Direction, radians", Range(-3.1416, 3.1416)) = 0.4
        [Header(From the kit)]
        _Height ("Height", Float) = 1
        _Swing ("Swing", Float) = 0
        _Water ("In water", Range(0, 1)) = 0
        _Restless ("Restless", Float) = 0
        _Wave ("Wave", Float) = 0
        _Shares ("Waves, dots, rings, winking", Vector) = (0, 0, 0, 0)
        _Signal ("Light speed", Float) = 0.3
        _Train ("Waves at once", Float) = 2.2
        _Sharp ("Sharpness", Float) = 0.4
        _Throb ("Heartbeat", Float) = 0
        _Tempo ("Beats per second", Float) = 0.3
        [HideInInspector] _Cull ("Cull", Float) = 2
        [HideInInspector] _SrcBlend ("Source", Float) = 1
        [HideInInspector] _DstBlend ("Destination", Float) = 0
        [HideInInspector] _ZWrite ("Depth", Float) = 1
    }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Opaque" "Queue" = "Geometry" "DisableBatching" = "True" }
        LOD 300
        Cull [_Cull]

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            Blend [_SrcBlend] [_DstBlend]
            ZWrite [_ZWrite]
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex PlantVertex
            #pragma fragment PlantFragment
            #pragma multi_compile_instancing
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma shader_feature_local_fragment _NORMALMAP
            #pragma shader_feature_local_fragment _GLASS
            #pragma shader_feature_local_fragment _THIN
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile _ _FORWARD_PLUS _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile_fragment _ _SCREEN_SPACE_OCCLUSION
            #pragma multi_compile_fog
            #include "AstrobotanyPasses.hlsl"
            ENDHLSL
        }
        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }
            ZWrite On
            ColorMask 0
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex ShadowVertex
            #pragma fragment DepthFragment
            #pragma multi_compile_instancing
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW
            #include "AstrobotanyPasses.hlsl"
            ENDHLSL
        }
        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }
            ZWrite On
            ColorMask R
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex PlantVertex
            #pragma fragment DepthFragment
            #pragma multi_compile_instancing
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #include "AstrobotanyPasses.hlsl"
            ENDHLSL
        }
        Pass
        {
            Name "DepthNormals"
            Tags { "LightMode" = "DepthNormals" }
            ZWrite On
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex PlantVertex
            #pragma fragment DepthNormalsFragment
            #pragma multi_compile_instancing
            #pragma shader_feature_local_fragment _ALPHATEST_ON
            #pragma shader_feature_local_fragment _NORMALMAP
            #include "AstrobotanyPasses.hlsl"
            ENDHLSL
        }
    }
    FallBack "Universal Render Pipeline/Lit"
}
