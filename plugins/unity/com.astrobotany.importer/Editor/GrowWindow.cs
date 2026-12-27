using System.Diagnostics;
using System.IO;
using UnityEditor;
using UnityEngine;

namespace Astrobotany.Editor
{
    /// <summary>Grows plants from inside Unity, when Node.js and AstrobotanyJS are on this computer.</summary>
    public class GrowWindow : EditorWindow
    {
        const string FolderKey = "Astrobotany.ToolFolder", NodeKey = "Astrobotany.Node";
        string family = "skybell", said = ""; int seed = 1; Process running; string kit, errors = "";

        [MenuItem("Tools/Astrobotany/Grow a plant...", priority = 2)]
        static void Open() { GetWindow<GrowWindow>("Grow a plant"); }

        void OnGUI()
        {
            var folder = EditorGUILayout.TextField("AstrobotanyJS folder", EditorPrefs.GetString(FolderKey, "")); EditorPrefs.SetString(FolderKey, folder);
            var node = EditorGUILayout.TextField("Node.js command", EditorPrefs.GetString(NodeKey, "node")); EditorPrefs.SetString(NodeKey, node);
            family = EditorGUILayout.TextField("Family", family); seed = Mathf.Max(0, EditorGUILayout.IntField("Seed", seed));
            using (new EditorGUI.DisabledScope(running != null)) if (GUILayout.Button("Grow it")) Grow(folder, node);
            if (said != "") EditorGUILayout.HelpBox(said, MessageType.Info);
        }

        void Grow(string folder, string node)
        {
            var tool = Path.Combine(folder, "tools", "engine-kit.mjs");
            if (!File.Exists(tool)) { said = "Set the folder of AstrobotanyJS first: download it and run npm install in it once. Or export a kit from the Studio website and use Import a kit."; return; }
            // The family goes on a command line, so it may only be a name.
            if (!System.Text.RegularExpressions.Regex.IsMatch(family.Trim(), "^[A-Za-z0-9]+$")) { said = "A family is one word, like skybell."; return; }
            kit = Path.Combine(Path.GetTempPath(), "astrobotany-kit.zip"); errors = "";
            var how = new ProcessStartInfo(node, $"\"{tool}\" --family {family.Trim()} --seed {seed} --out \"{kit}\" --quiet") { UseShellExecute = false, CreateNoWindow = true, RedirectStandardError = true };
            try
            {
                running = Process.Start(how); running.ErrorDataReceived += (_, e) => { if (e.Data != null) errors += e.Data + "\n"; }; running.BeginErrorReadLine();
                said = "Growing. This takes about ten to thirty seconds."; EditorApplication.update += Wait;
            }
            catch (System.ComponentModel.Win32Exception) { running = null; said = "Node.js was not found. Install it from nodejs.org, or write its full path above."; }
        }

        void Wait()
        {
            if (running == null || !running.HasExited) return;
            EditorApplication.update -= Wait; running.WaitForExit(); var ok = running.ExitCode == 0; running.Dispose(); running = null;
            said = ok ? "" : errors.Trim(); Repaint(); if (ok) KitImporter.Bring(kit);
        }

        void OnDisable() { EditorApplication.update -= Wait; if (running != null && !running.HasExited) running.Kill(); running = null; }
    }
}
