using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.RegularExpressions;
using UnityEditor;
using UnityEngine;

namespace Astrobotany.Editor
{
    /// <summary>Something about a kit that the person can fix, in plain words.</summary>
    public class KitException : Exception { public KitException(string why) : base(why) { } }

    /// <summary>kit.json (docs/ENGINES.md in AstrobotanyJS). Names are as in the file, for JsonUtility.</summary>
    [Serializable]
    public class Kit
    {
        public const int Version = 1; // the newest kit.json this package reads

        [Serializable] public class Level { public string file; public int triangles; public float screenHeight, until, alphaCutoff; public bool cards; }
        [Serializable] public class Wind { public float water, swing, restless, wave, signal; }
        [Serializable] public class Glow { public float run, dots, ring, spark, signal, train, sharp, throb, tempo; }
        [Serializable] public class Kinds { public string[] thin, glass, cards; public float alphaCutoff; }
        [Serializable] public class Capsule { public string name; public float[] center, axis; public float radius, height; }
        [Serializable] class Capsules { public Capsule[] all; }

        public string format, name, latin, family, stem, colliders, moves;
        public int version;
        public long seed;
        public float height, reach;
        public Level[] lods;
        public Wind wind;
        public Glow glow;
        public Kinds materials;

        /// <summary>Reads and checks kit.json. files: what else is in the zip.</summary>
        public static Kit Read(string json, ICollection<string> files)
        {
            Kit k;
            try { k = JsonUtility.FromJson<Kit>(json); } catch (ArgumentException) { throw new KitException("kit.json is damaged: export the kit again."); }
            if (k == null || k.format != "astrobotany-kit") throw new KitException("kit.json is not from AstrobotanyJS.");
            if (k.version < 1 || k.version > Version) throw new KitException($"This kit is version {k.version} and this package reads up to {Version}. Update the package.");
            if (!Regex.IsMatch(k.stem ?? "", "^[a-z0-9][a-z0-9-]*$") || k.lods == null || k.lods.Length == 0) throw new KitException("kit.json is damaged: export the kit again.");
            foreach (var l in k.lods) if (!files.Contains(l.file) || !Plain(l.file)) throw new KitException($"{l.file} is missing from the kit.");
            return k;
        }

        /// <summary>Only plain names: a zip must not write outside its own folder.</summary>
        public static bool Plain(string name) { return name.Length > 0 && name.IndexOfAny(new[] { '/', '\\', ':' }) < 0 && name != "." && name != ".."; }

        public static Capsule[] ReadCapsules(string json) { return JsonUtility.FromJson<Capsules>("{\"all\":" + json + "}").all ?? new Capsule[0]; }
    }

    /// <summary>Turns a kit into a prefab. KitImporter.Import("/path/kit.zip") gives the prefab's path.</summary>
    public static class KitImporter
    {
        const string Home = "Assets/Astrobotany";
        static readonly string[] Wanted = { ".glb", ".json", ".png", ".wav" };

        [MenuItem("Tools/Astrobotany/Import a kit...", priority = 1)]
        static void Choose()
        {
            var zip = EditorUtility.OpenFilePanel("A kit exported from AstrobotanyJS", "", "zip");
            if (!string.IsNullOrEmpty(zip)) Bring(zip);
        }

        /// <summary>Import, with any problem said in a window.</summary>
        public static void Bring(string zip)
        {
            try { EditorGUIUtility.PingObject(AssetDatabase.LoadAssetAtPath<GameObject>(Import(zip))); }
            catch (KitException e) { EditorUtility.DisplayDialog("Astrobotany", e.Message, "OK"); }
        }

        public static string Import(string zip)
        {
            Kit kit; string dir;
            try
            {
                using (var z = ZipFile.OpenRead(zip))
                {
                    var page = z.GetEntry("kit.json");
                    if (page == null) throw new KitException("There is no kit.json in it. Export an engine kit from AstrobotanyJS again: older kits have none.");
                    using (var r = new StreamReader(page.Open())) kit = Kit.Read(r.ReadToEnd(), z.Entries.Select(e => e.FullName).ToList());
                    dir = $"{Home}/{kit.stem}"; Directory.CreateDirectory(dir);
                    foreach (var e in z.Entries) if (Kit.Plain(e.FullName) && Wanted.Contains(Path.GetExtension(e.FullName).ToLowerInvariant())) e.ExtractToFile(Path.Combine(dir, e.FullName), true);
                }
            }
            catch (InvalidDataException) { throw new KitException($"{Path.GetFileName(zip)} is not a zip file I can open."); }
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport); // glTFast reads the levels here
            return Build(kit, dir);
        }

        static string Build(Kit kit, string dir)
        {
            var shader = Shader.Find("Astrobotany/Plant");
            if (shader == null) throw new KitException("The shader Astrobotany/Plant is missing. Is the Universal Render Pipeline installed?");
            var root = new GameObject(kit.name); var levels = new List<LOD>(); string far = null;
            try
            {
                for (int i = 0; i < kit.lods.Length; i++)
                {
                    var path = $"{dir}/{kit.lods[i].file}"; var model = AssetDatabase.LoadAssetAtPath<GameObject>(path);
                    if (model == null) throw new KitException($"{kit.lods[i].file} did not import. Is the package glTFast (com.unity.cloud.gltfast) installed?");
                    var level = UnityEngine.Object.Instantiate(model, root.transform); level.name = $"LOD{i}";
                    if (kit.moves == "shapes") // the wind shader does what the baked loop would
                    {
                        foreach (var a in level.GetComponentsInChildren<Animation>(true)) UnityEngine.Object.DestroyImmediate(a);
                        foreach (var a in level.GetComponentsInChildren<Animator>(true)) UnityEngine.Object.DestroyImmediate(a);
                    }
                    var renderers = level.GetComponentsInChildren<Renderer>(true); var made = new Dictionary<string, Material>();
                    var pictures = AssetDatabase.LoadAllAssetsAtPath(path).OfType<Texture2D>().ToArray();
                    foreach (var r in renderers) r.sharedMaterials = r.sharedMaterials.Select(m => Dress(m, kit, kit.lods[i], i, pictures, shader, dir, made)).ToArray();
                    // The last level stays until the plant is a hundredth of the screen; Unity cannot keep one for ever.
                    levels.Add(new LOD(Mathf.Max(kit.lods[i].screenHeight, 0.01f), renderers));
                    if (i == kit.lods.Length - 1) far = Detail(renderers, kit, dir);
                }
                var group = root.AddComponent<LODGroup>(); group.SetLODs(levels.ToArray()); group.RecalculateBounds();
                Collide(root.transform, kit, dir);
                var plant = root.AddComponent<AstrobotanyPlant>();
                plant.species = kit.latin; plant.family = kit.family; plant.seed = kit.seed; plant.height = kit.height; plant.windInShader = kit.moves != "bones"; plant.Apply();
                var prefab = $"{dir}/{kit.stem}.prefab"; PrefabUtility.SaveAsPrefabAsset(root, prefab); AssetDatabase.SaveAssets();
                Debug.Log($"Astrobotany: made {prefab}" + (far != null ? $" and {far} for terrain details" : ""));
                return prefab;
            }
            finally { UnityEngine.Object.DestroyImmediate(root); }
        }

        static Material Dress(Material from, Kit kit, Kit.Level level, int i, Texture2D[] pictures, Shader shader, string dir, Dictionary<string, Material> made)
        {
            var kind = from != null ? from.name.Replace(" (Instance)", "") : "flesh"; Material m;
            if (made.TryGetValue(kind, out m)) return m;
            m = new Material(shader) { name = kind, enableInstancing = true }; made[kind] = m;
            Func<string, Texture2D> picture = name => pictures.FirstOrDefault(t => t.name == name);
            Texture2D colour = picture("baseColor"), relief = picture("normal"), orm = picture("orm"), light = picture("emissive");
            if (colour != null) m.SetTexture("_BaseMap", colour);
            if (orm != null) { m.SetTexture("_OrmMap", orm); m.SetFloat("_Metallic", 1f); }
            if (relief != null) { m.SetTexture("_BumpMap", relief); m.EnableKeyword("_NORMALMAP"); }
            if (light != null) { m.SetTexture("_EmissionMap", light); m.SetColor("_EmissionColor", Color.white); }
            bool glass = kit.materials.glass.Contains(kind), cards = level.cards, thin = cards || kind.EndsWith("tissue") || kit.materials.thin.Contains(kind);
            if (thin) { m.SetFloat("_Cull", 0f); m.EnableKeyword("_THIN"); }
            if (cards) { m.SetFloat("_Cutoff", level.alphaCutoff); m.EnableKeyword("_ALPHATEST_ON"); m.renderQueue = 2450; m.SetOverrideTag("RenderType", "TransparentCutout"); }
            if (glass)
            {
                m.SetFloat("_Cull", 0f); m.SetFloat("_ZWrite", 0f); m.SetFloat("_SrcBlend", 5f); m.SetFloat("_DstBlend", 10f); // over what is behind it, by its alpha
                m.EnableKeyword("_GLASS"); m.renderQueue = 3000; m.SetOverrideTag("RenderType", "Transparent"); m.SetShaderPassEnabled("ShadowCaster", false); m.SetShaderPassEnabled("DepthOnly", false); m.SetShaderPassEnabled("DepthNormals", false);
                // glTFast calls the tint by one of two names, in its two sets of shaders.
                foreach (var name in new[] { "baseColorFactor", "_BaseColor" }) if (from.HasProperty(name)) { m.SetColor("_BaseColor", from.GetColor(name)); break; }
            }
            m.SetFloat("_Height", kit.height); m.SetFloat("_Swing", kit.wind.swing); m.SetFloat("_Water", kit.wind.water); m.SetFloat("_Restless", kit.wind.restless); m.SetFloat("_Wave", kit.wind.wave);
            m.SetVector("_Shares", new Vector4(kit.glow.run, kit.glow.dots, kit.glow.ring, kit.glow.spark));
            m.SetFloat("_Signal", kit.glow.signal); m.SetFloat("_Train", kit.glow.train); m.SetFloat("_Sharp", kit.glow.sharp); m.SetFloat("_Throb", kit.glow.throb); m.SetFloat("_Tempo", kit.glow.tempo);
            AssetDatabase.CreateAsset(m, $"{dir}/{kit.stem}_LOD{i}_{Regex.Replace(kind, "[^A-Za-z0-9]+", "_")}.mat");
            return m;
        }

        /// <summary>Terrain details take one mesh on one object: the last level, alone.</summary>
        static string Detail(Renderer[] renderers, Kit kit, string dir)
        {
            var filter = renderers.Select(r => r.GetComponent<MeshFilter>()).FirstOrDefault(f => f != null); if (filter == null) return null;
            var o = new GameObject(kit.name + " detail");
            try
            {
                o.AddComponent<MeshFilter>().sharedMesh = filter.sharedMesh; o.AddComponent<MeshRenderer>().sharedMaterials = filter.GetComponent<Renderer>().sharedMaterials;
                var path = $"{dir}/{kit.stem}_detail.prefab"; PrefabUtility.SaveAsPrefabAsset(o, path); return path;
            }
            finally { UnityEngine.Object.DestroyImmediate(o); }
        }

        static void Collide(Transform root, Kit kit, string dir)
        {
            var file = $"{dir}/{kit.colliders}"; if (string.IsNullOrEmpty(kit.colliders) || !Kit.Plain(kit.colliders) || !File.Exists(file)) return;
            var home = new GameObject("Colliders").transform; home.SetParent(root, false);
            foreach (var c in Kit.ReadCapsules(File.ReadAllText(file)))
            {
                var o = new GameObject(c.name); o.transform.SetParent(home, false);
                // glTFast mirrors x: glTF is right-handed and Unity is not.
                o.transform.localPosition = new Vector3(-c.center[0], c.center[1], c.center[2]);
                o.transform.localRotation = Quaternion.FromToRotation(Vector3.up, new Vector3(-c.axis[0], c.axis[1], c.axis[2]));
                var capsule = o.AddComponent<CapsuleCollider>(); capsule.radius = c.radius; capsule.height = c.height;
            }
        }
    }
}
