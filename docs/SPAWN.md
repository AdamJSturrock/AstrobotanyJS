# Astrobotany as a mod for Spawn

[← README](../README.md) · [All docs](README.md)

[Spawn](https://www.spawn.co) is a place to make multiplayer games. A mod is a folder other makers add to their game. Ours lets a player press B (or the Plants button), search every family of the library, and click the ground to place a plant; change its form, colours, seed, height and turn; and take it away again. Plants sway, breathe, beat and glow, and trunks stop players. Builders can save the garden into the game.

```sh
npm run build:spawn                 # writes dist/spawn/astrobotany, about 6.5 MB
npm run build:spawn -- <folder>     # or straight into mods/astrobotany of a Spawn game
npm run build:spawn -- --cdn        # the menu's pictures as uploaded files (see step 5)
node tools/spawn-look.mjs --families netwood,skybell --look night --out out/spawn.png   # look at the material
node --test test/spawn.test.mjs     # about two minutes
```

The build needs Chrome for the picture sheets, 144 families to a sheet, as many sheets as it takes (six for 1,163). Without it the cards show each plant's colours. It takes a minute or so.

**Nobody has run this mod on Spawn yet.** See [What is not known](#what-is-not-known).

## Putting it on Spawn (for the owner)

*Confirmed* means one of Spawn's public pages says so (read on 27 December 2026). *Inferred* means we worked it out from TreeGen's files or from hints, and it may differ.

You need a computer for steps 3 to 5. Everything else works on a phone. Spawn's page lists pictures, GLB models and sounds as files you can drop into its chat, not folders of code.

1. **Sign in at spawn.co and make a game** with the Make button. Any simple 3D world with ground will do. (Confirmed. The mod needs the newer kind of game, "Spawn 7": TreeGen's page says it works in those.)
2. **Type `/agent` in Savi's chat.** Savi is Spawn's own helper. You get a key that works once, for ten minutes. (Confirmed.)
3. **On your computer, open Claude Code or Codex and paste the key.** It then works on the same files as Savi. (Confirmed.) Treat the key like a password: paste it only there.
4. **Tell it:** "Run `npm ci` and `npm run build:spawn -- <the game's folder>/mods/astrobotany` in my AstrobotanyJS folder, then save the game." The folder has to be called `astrobotany` inside `mods`, because the code names its own path. (That a folder with a small `mod.json` is the whole mod is confirmed. The place `mods/<name>` is inferred from TreeGen, which writes to `mods/treegen`.)
5. **Open the game and press B.** If plants appear and the cards have pictures, go on. If the cards only show colours, Spawn wants the pictures uploaded: tell the agent "build again with `--cdn`, upload every file in `astrobotany-pictures` as a game asset under the name it has, then save". (That Spawn serves an uploaded file as `cdn/value.<checksum>.webp` is confirmed; the build works the names out, so there is nothing to copy by hand. That pictures also work from the mod's own folder is said on Spawn's notes for makers, but we have not seen it done.)
6. **Try it:** place ten plants, walk into a trunk, save, reload, and open the game on a phone.
7. **Publish it as a mod.** Ask Savi or the agent: "publish mods/astrobotany as a mod". (That mods are published, and that every file in the folder goes along, is confirmed. The exact button or words are not on a public page.) `mod.json` says `"visibility": "private"`, so nobody else sees it at first. Change that to `"public"` when you are happy. (Public, unlisted and private exist: confirmed. The exact spelling of `private` in the file is inferred; TreeGen's says `public`.)

After adding families, run the build again and save. New families, and new habitats as shelves, are in the list by themselves, however many there are; one without a thumbnail yet shows its colours. Gardens already saved keep their plants: a family's number is made from its id, so do not rename ids.

## How it is built

| File | What it does |
| --- | --- |
| `plugins/spawn/generator.js` | What the mod takes from the library: a species from its number, its mesh at five distances, its row of numbers for the shader, the pieces of trunk that stop players |
| `plugins/spawn/mod/` | The mod itself: menu, placing and saving (`library.js`), worker, material and movement in WGSL (`tree.js`), posts in trunks (`trunks.js`), settings |
| `tools/spawn.mjs` | Bundles the generator, writes the list of families with their search words, draws the picture sheets |
| `tools/spawn-look.mjs` | Draws a plant with the mod's own WGSL on Chrome's software graphics card |
| `test/spawn-host.mjs`, `test/spawn.test.mjs` | A small fake of Spawn, and the tests that run the built mod in it |

- **Adapted from TreeGen.** SamG-Coder's [TreeGen mod](https://www.spawn.co/mods/treegen) (MIT, in ProcThreeTree) showed how a mod talks to Spawn, and the menu, worker, posts and saving follow it. See [THIRD_PARTY.md](../THIRD_PARTY.md). We use only calls his mod uses, apart from pictures from the mod's folder.
- **No textures to run out of.** Our colour is in the vertices, so all plants share two small detail pictures. A species is 32 numbers. TreeGen stops at about 25 kinds; we stop the menu at 96 different plants (48 on phones), counting each kind, form, colour and seed, to keep memory in hand, and at 600 plants in all.
- **Distance.** Level 1 has up to about 16,000 triangles (6,000 on phones), then 6,000, 2,000, about 1,000 and about 350. Spawn chooses the level. A few lattices and dense crowns stay above these.
- **Waiting.** The plant you choose grows in a worker and appears when it is ready, so the game does not stop. A saved garden's plants, and those a friend places, grow on the game's own thread when Spawn first asks for them: each different one can hold a frame for a tenth of a second or more. TreeGen does the same.
- **Movement** is `src/motion.js`: breathing, throbbing, beating, riding on what a part sits on, sway, searching arms, floating and spinning. A test runs both on nine families and finds them within 1% of a plant's size, usually 0.1%.
- **Glass** (jelly, bladders) is drawn as a fine sieve, clear face on and closed at its edge. It needs no blending or sorting, and you see what is inside.
- **Left out:** touch, footsteps, seasons, ageing, falling leaves (they lie on the ground), turning through the fourth dimension (the families that turn or fold through it stand at rest), the singularity lenses and the X-ray skin. Plants that roam or roll stay on their spot, where their posts and your click are.

## Using it from game code

    tree: { at: [1, 0, 0, -10], size: [1, 1, 1], passable: true, mods/astrobotany/tree: { model: 2035064717, seed: 25 } }

`models.md` in the built folder lists every number, form and colour. `settings.js` holds who may open the menu, the key, the most plants and the brightness of the glow.

## What is not known

Checked here: the built mod runs in a fake of Spawn from menu to reload; its meshes are the library's; its WGSL compiles in Chrome and moves and draws plants. Only an account can answer these:

- Whether Spawn takes a script of 4.4 MB (`generator.js`, 1.7 MB zipped). We found no stated limit. If it refuses, the generator has to be cut up the way `tools/split.mjs` does for the site.
- How it looks in Spawn's light. The strength of the glow against its exposure and bloom is a guess: `glow` in `settings.js` turns it up or down.
- Whether ten attributes a vertex are fine (TreeGen uses five), and how fast a full garden runs on a real phone.
- When Spawn changes from one level to the next, and whether that can be seen.
- Whether another mod or the game already uses the B key.
