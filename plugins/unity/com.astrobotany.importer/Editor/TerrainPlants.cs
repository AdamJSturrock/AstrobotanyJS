using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace Astrobotany.Editor
{
    /// <summary>Puts imported plants on a terrain: tall ones as trees, small ones as details you paint.</summary>
    public static class TerrainPlants
    {
        const string Trees = "Tools/Astrobotany/Add selected plants to terrain trees", Details = "Tools/Astrobotany/Add selected plants to terrain details", Many = "Tools/Astrobotany/Scatter terrain trees";

        static GameObject[] Chosen() { return Selection.gameObjects.Where(o => o.GetComponent<AstrobotanyPlant>() != null && AssetDatabase.Contains(o)).ToArray(); }
        [MenuItem(Trees, true), MenuItem(Details, true)] static bool Ready() { return Terrain.activeTerrain != null && Chosen().Length > 0; }
        [MenuItem(Many, true)] static bool HasTrees() { return Terrain.activeTerrain != null && Terrain.activeTerrain.terrainData.treePrototypes.Length > 0; }

        [MenuItem(Trees, priority = 20)]
        static void AddTrees()
        {
            var land = Terrain.activeTerrain.terrainData; Undo.RegisterCompleteObjectUndo(land, "Add plants to terrain trees");
            land.treePrototypes = land.treePrototypes.Concat(Chosen().Where(o => land.treePrototypes.All(p => p.prefab != o)).Select(o => new TreePrototype { prefab = o })).ToArray(); land.RefreshPrototypes();
        }

        [MenuItem(Details, priority = 21)]
        static void AddDetails()
        {
            var land = Terrain.activeTerrain.terrainData; Undo.RegisterCompleteObjectUndo(land, "Add plants to terrain details");
            foreach (var o in Chosen())
            {
                var alone = AssetDatabase.LoadAssetAtPath<GameObject>(Path.ChangeExtension(AssetDatabase.GetAssetPath(o), null) + "_detail.prefab"); if (alone == null) continue;
                land.detailPrototypes = land.detailPrototypes.Append(new DetailPrototype { prototype = alone, usePrototypeMesh = true, useInstancing = true, renderMode = DetailRenderMode.VertexLit, minWidth = 0.7f, maxWidth = 1.3f, minHeight = 0.7f, maxHeight = 1.3f, healthyColor = Color.white, dryColor = Color.white }).ToArray();
            }
            land.RefreshPrototypes();
        }

        /// <summary>A few hundred of every tree kind on the terrain, off the steep parts. Undo takes them away again.</summary>
        [MenuItem(Many, priority = 22)]
        static void Scatter() { Scatter(Terrain.activeTerrain, 400, 1, 35f); }

        public static int Scatter(Terrain terrain, int count, int seed, float steepest)
        {
            var land = terrain.terrainData; Undo.RegisterCompleteObjectUndo(land, "Scatter terrain trees");
            var dice = new System.Random(seed); int kinds = land.treePrototypes.Length, stood = 0;
            for (int i = 0; i < count && kinds > 0; i++)
            {
                float x = (float)dice.NextDouble(), z = (float)dice.NextDouble(); if (land.GetSteepness(x, z) > steepest) continue; float size = 0.7f + 0.6f * (float)dice.NextDouble();
                terrain.AddTreeInstance(new TreeInstance { position = new Vector3(x, land.GetInterpolatedHeight(x, z) / land.size.y, z), prototypeIndex = dice.Next(kinds), widthScale = size, heightScale = size, rotation = (float)(dice.NextDouble() * System.Math.PI * 2), color = Color.white, lightmapColor = Color.white }); stood++;
            }
            terrain.Flush(); return stood;
        }
    }
}
