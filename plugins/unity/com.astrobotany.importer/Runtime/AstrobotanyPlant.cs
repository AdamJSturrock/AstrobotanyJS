using System.Collections.Generic;
using UnityEngine;

namespace Astrobotany
{
    /// <summary>On every imported plant: what it is, and dials for its wind and light. The dials reach all copies that share its materials.</summary>
    [DisallowMultipleComponent]
    public class AstrobotanyPlant : MonoBehaviour
    {
        public string species;
        public string family;
        public long seed;
        [Tooltip("Metres, at scale 1.")] public float height;

        [Range(0f, 3f)] public float wind = 1f;
        [Range(-180f, 180f)] public float windDirection = 23f;
        [Range(0f, 12f)] public float glow = 3f;
        [Range(0f, 1f), Tooltip("0: a steady light. 1: it travels, winks and beats as the plant's own does.")] public float pulse = 1f;
        [HideInInspector] public bool windInShader = true;

        static readonly int Strength = Shader.PropertyToID("_WindStrength"), Angle = Shader.PropertyToID("_WindAngle"), Glow = Shader.PropertyToID("_Glow"), Pulse = Shader.PropertyToID("_Pulse");
        static readonly List<Material> Found = new List<Material>();

        void OnValidate() { Apply(); }

        /// <summary>Writes the dials to the materials. Call it after changing them from a script.</summary>
        public void Apply()
        {
            foreach (var r in GetComponentsInChildren<Renderer>(true))
            {
                r.GetSharedMaterials(Found);
                foreach (var m in Found)
                {
                    if (m == null || !m.HasProperty(Strength)) continue;
                    m.SetFloat(Strength, windInShader ? wind : 0f); // a skeleton does the moving otherwise
                    m.SetFloat(Angle, windDirection * Mathf.Deg2Rad);
                    m.SetFloat(Glow, glow);
                    m.SetFloat(Pulse, pulse);
                }
            }
        }
    }
}
