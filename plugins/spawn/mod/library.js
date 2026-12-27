// The Astrobotany menu: find a plant, set its form, colours, seed, height and turn, place it, save the garden.
// Adapted from ProcThreeTree's plugins/spawn/mod/library.js (MIT, Copyright (c) 2026 SamG-Coder and contributors; see THIRD_PARTY.md):
// its search, its bar, the way the plant in hand waits while the bar is used, and its saving. Ours: shelves by habitat, colours, seeds, the card pictures.
import { catalog, sheets, habitats, colours, COLUMNS, CELLS } from "./catalog.js";
import { growing, crowded, keyOf, kindOf, want, made, mark, broken } from "./grower.js";
import { everyone, most, key as openKey } from "./settings.js";
import { art } from "lib/boxes/fit";
import { row } from "lib/boxes/listed";
const INK = "color:#e6f4f1;font:500 14px/1.25 system-ui,sans-serif;", KEY = "background:#ffffff14;border-radius:8px;border:1px solid #ffffff1f;&:hover{background:#ffffff26}&:active{background:#ffffff3a}", MAIN = "background:#3fe0c5;color:#04211d;font-weight:700;border-radius:8px;&:hover{background:#6cf0da}&:active{background:#2fbfa7}", BACK = "background:#07131af2;";
const button = (text, style = "", kind = KEY) => spawn({ text, press: {}, style: INK + kind + "display:flex;align-items:center;justify-content:center;text-align:center;min-height:36px;padding:0 12px;cursor:pointer;user-select:none;" + style });
const label = (text, style = "") => spawn({ text, style: INK + style });
const group = (style, children) => spawn({ style, children });
const SHELVES = ["All", ...habitats];
const LETTER = openKey.replace("Key", "");

let open = false, ui = null, shelf = 0, words = "", list = catalog, chosen = null, ghost = null, note = "", noteUntil = 0;
const set = { variant: 0, colour: 0, seed: 1, scale: 1, turn: 0 };
const cards = new Map();
const say = (text, seconds = 4) => { note = text; noteUntil = performance.now() + seconds * 1000; };
const typing = () => !!ui?.search.textInput.focused;
const builds = () => !!(me && (me.builds || me.mods));
const allowed = () => everyone ? !!me : builds();

// The plant's own colours lie behind its picture, so a card is never blank, even before the pictures are there.
function card(m, wide) {
  const sheet = sheets[Math.floor(m.i / CELLS)], high = Math.round(wide * 7 / 6);
  const b = spawn({ press: {}, style: `${INK}flex:1 1 0;min-width:0;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;background:#0b1a20;border:1px solid #ffffff17;cursor:pointer;&:hover{border-color:#6cf0da}&:active{border-color:#fff}`, children: [
    { style: `width:100%;height:${high}px;pointer-events:none;background:linear-gradient(170deg,#${m.hues[1]},#${m.hues[0]});`, children: sheet ? [{ style: `width:100%;height:${high}px;pointer-events:none;${art(sheet, m.i % CELLS, COLUMNS, CELLS / COLUMNS)}` }] : [] },
    { text: m.name, style: "padding:6px 8px 7px;font:600 12px/1.2 system-ui,sans-serif;color:#e6f4f1;height:43px;overflow:hidden;pointer-events:none;" }] });
  cards.set(b, m); return b;
}
const rank = (m, q) => { const n = m.name.toLowerCase(); return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : (" " + m.find + " ").includes(" " + q + " ") ? 3 : 4; };
export function find(text, habitat = null) {
  const ask = text.toLowerCase().split(/\s+/).filter(Boolean), q = ask.join(" ");
  const out = catalog.filter((m) => (!habitat || m.habitat === habitat) && ask.every((w) => m.find.includes(w)));
  return q ? out.sort((a, b) => rank(a, q) - rank(b, q) || a.i - b.i) : out;
}
function filter() {
  list = find(words, shelf ? SHELVES[shelf] : null);
  ui.count.text = list.length === 1 ? "1 kind" : list.length.toLocaleString("en") + " kinds";
  for (const [i, g] of ui.shelves.entries()) g.style = chip(i === shelf);
  cards.clear();
  const wide = Math.floor((ui.width - 24 - 16) / 3);
  ui.list.scroll.rows = Math.ceil(list.length / 3); ui.list.scroll.y = 0;
  row(ui.list, (r) => spawn({ style: "display:flex;gap:8px;padding-bottom:8px;", children: [0, 1, 2].map((k) => list[3 * r + k] ? card(list[3 * r + k], wide) : spawn({ style: "flex:1 1 0;" })) }));
}
const chip = (on) => INK + (canvas.width < 700 ? "padding:5px 9px;font-size:12px;" : "padding:6px 11px;font-size:13px;") + "border-radius:99px;white-space:nowrap;cursor:pointer;" + (on ? "background:#3fe0c5;color:#04211d;font-weight:700;" : "background:#ffffff14;&:hover{background:#ffffff28}");

function build() {
  const width = Math.min(430, canvas.width), phone = canvas.width < 700;
  const close = button("Close", "min-height:34px;"), search = spawn({ text: words, textInput: {}, style: INK + "height:40px;padding:0 12px;border-radius:8px;background:#ffffff14;border:1px solid #ffffff2b;font-size:16px;display:flex;align-items:center;" });
  const hint = label(`Search ${catalog.length.toLocaleString("en")} alien plants`, "position:absolute;left:13px;top:11px;opacity:.55;pointer-events:none;font-size:16px;");
  const shelves = SHELVES.map((name) => spawn({ text: name, press: {}, style: chip(false) })), count = label("", "opacity:.65;font-size:12px;");
  const scroller = spawn({ scroll: { rows: 0 }, style: "flex:1 1 0;min-height:0;overflow-y:auto;padding-right:2px;" });
  const save = builds() ? button("Save to game", "flex:1;", MAIN) : null, clear = button("Remove a plant", "flex:1;");
  const look = `position:absolute;z-index:900;left:0;top:0;bottom:0;width:${width}px;${phone ? "height:62%;top:auto;" : ""}display:flex;flex-direction:column;gap:9px;padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));${BACK}`;
  const panel = group(look, [
    group("display:flex;align-items:center;justify-content:space-between;", [label("Astrobotany", "font-weight:750;font-size:20px;"), count, close]),
    group("position:relative;", [search, hint]), group("display:flex;flex-wrap:wrap;gap:6px;", shelves), scroller, group("display:flex;gap:8px;", save ? [save, clear] : [clear])]);
  ui = { panel, look, aside: false, close, search, hint, shelves, count, list: scroller, save, clear, width };
  filter();
}
// The bar for the plant in hand
let aimed = false, bar = null, removing = false;
// A species shows six individuals in turn, starting with the one on its picture: neighbours differ, and the world still holds few meshes.
const seedAt = (m, n) => n % 6 ? 1 + (m.seed + n % 6 * 37) % 999 : m.seed;
let nth = 0;
const asks = () => ({ model: chosen.id, variant: set.variant, colour: set.colour, seed: set.seed });
function hold(m) {
  chosen = m; removing = false; nth = 0; set.variant = 0; set.colour = 0; set.seed = m.seed; set.scale = 1; set.turn = Math.random() * 6.28;
  if (bar) destroy(bar.box);
  const name = label("", "font-weight:700;font-size:15px;text-align:center;"), info = label("", "opacity:.7;font-size:12px;text-align:center;");
  const step = (word) => { const less = button("−", "width:38px;padding:0;"), value = label("", "min-width:74px;text-align:center;font-size:13px;"), more = button("+", "width:38px;padding:0;"); return { less, value, more, box: group("display:flex;flex-direction:column;align-items:center;gap:3px;", [label(word, "opacity:.6;font-size:11px;"), group("display:flex;align-items:center;gap:3px;", [less, value, more])]) }; };
  const form = m.forms.length ? step("Form") : null, colour = step("Colours"), seed = step("Seed"), size = step("Height"), turn = step("Turn"), place = button("Place", "min-width:92px;", MAIN), stop = button("Done", "min-width:72px;");
  const left = ui && canvas.width >= 700 ? ui.width : 0;
  const hud = spawn({ hover: {}, style: `pointer-events:auto;max-width:96%;padding:10px 14px;border-radius:14px;${BACK}display:flex;flex-direction:column;gap:8px;`, children: [name, info, group("display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:flex-end;", [...(form ? [form.box] : []), colour.box, seed.box, size.box, turn.box, place, stop])] });
  bar = { name, info, form, colour, seed, size, turn, place, stop, hud, box: group(`position:absolute;z-index:910;left:${left}px;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;`, [hud]) };
  if (ghost) destroy(ghost);
  ghost = null; // it comes once the worker has grown it, so the game never waits
  words_();
}
const Big = (t) => t[0].toUpperCase() + t.slice(1);
function words_() {
  if (!bar) return;
  const tall = (kindOf(asks())?.height ?? chosen.height) * set.scale;
  bar.name.text = chosen.name; bar.info.text = chosen.echo ? "Answers to " + chosen.echo : "";
  if (bar.form) bar.form.value.text = set.variant ? Big(chosen.forms[set.variant - 1]) : "Its own"; bar.colour.value.text = colours[set.colour]; bar.seed.value.text = String(set.seed);
  bar.size.value.text = tall >= 1 ? tall.toFixed(1) + " m" : Math.round(tall * 100) + " cm"; bar.turn.value.text = Math.round(set.turn * 180 / Math.PI) % 360 + "°";
}
// The field that turns the player's view with the mouse, wherever this game keeps it on its camera
function aim() {
  for (const a of ["eye", "look", "aim", "view", "camera", "cam", "orbit", "follow", "walk"]) for (const b of ["look", "aim", "view", "turn"]) { const f = mainCamera?.[a]?.[b]; if (f && typeof f === "object" && "locked" in f) return f; }
  return null;
}
let freed = false; // the menu let the mouse go, and gives it back when it closes
function drop() { if (ghost) destroy(ghost); if (bar) destroy(bar.box); ghost = bar = chosen = rest = last = null; paused = false; furthest = 0; }
function shut() { drop(); note = ""; if (foot) { destroy(foot); foot = null; } if (finish) destroy(finish); finish = null; removing = false; if (ui) destroy(ui.panel); ui = null; open = false; if (freed) { const look = aim(); if (look) look.locked = true; freed = false; } }
const spot = () => { const at = pointer.at; return at && Math.hypot(at.x - pointer.origin.x, at.z - pointer.origin.z) < 400 ? [at.space, at.x, at.y, at.z] : null; };
const over = () => pointer.x < (ui && canvas.width >= 700 ? ui.width : 0) || (canvas.width < 700 && ui && pointer.y > (ui.aside ? canvas.height - 240 : canvas.height * .38));
// The settings bar is under the pointer
const onBar = () => !!bar?.hud.hover?.on;
const set_ = (at) => { const p = ghost.at; if (p.x === at[1] && p.y === at[2] && p.z === at[3]) return; p.space = at[0]; p.x = at[1]; p.y = at[2]; p.z = at[3]; };
let rest = null, paused = false, furthest = 0, still = { x: -99, y: -99, held: 0 }, last = null; // where the pointer paused, and where the last plant went
function place() {
  if (!ghost) return say("Still growing. One moment.");
  const p = ghost.at, f = ghost["mods/astrobotany/tree"]; if (p.y < -900 || (!aimed && !pointer.touch)) return say("Point at the ground first");
  if (last && Math.hypot(p.x - last.x, p.z - last.z) < .05) return say("There is one here already. Point at a new spot.");
  let count = 0; for (const t of having("mods/astrobotany/placed")) count++;
  if (count >= most) return say("This world is full. Remove a plant to place another.");
  if (crowded(keyOf(f))) return say("This world has as many different plants as it can hold. Place more of the ones here, or remove some.", 6);
  spawn({ at: [p.space, p.x, p.y, p.z], size: [set.scale, set.scale, set.scale], rotation: [0, set.turn, 0], passable: true, "mods/astrobotany/tree": { model: f.model, variant: f.variant, colour: f.colour, seed: f.seed }, "mods/astrobotany/placed": { id: Math.floor(Math.random() * 4294967295) } });
  mark(keyOf(f));
  last = { x: p.x, z: p.z };
  set.seed = seedAt(chosen, ++nth); set.turn = Math.random() * 6.28; words_();
}
// The nearest placed plant to where the player points
function pointed() {
  const at = spot(); if (!at) return null;
  let best = null, least = 3;
  for (const t of having("mods/astrobotany/placed", "at")) { const d = Math.hypot(t.at.x - at[1], t.at.z - at[3]); if (d < least) { least = d; best = t; } }
  return best;
}
const round = (v) => +v.toFixed(3);
async function save() {
  const path = "astrobotany-garden.yml", bytes = await files.bytes("astrobotany-garden.yml").catch(() => null), was = bytes ? new TextDecoder().decode(bytes) : null, live = [];
  let text = '# Plants placed with the Astrobotany menu. "Save to game" writes this file.\n';
  for (const t of having("mods/astrobotany/placed", "mods/astrobotany/tree", "at")) {
    const id = t["mods/astrobotany/placed"].id, f = t["mods/astrobotany/tree"], key = "plant" + id, r = t.rotation?.y ?? 0, s = t.size?.y ?? 1;
    text += `${key}: { at: [${t.at.space}, ${round(t.at.x)}, ${round(t.at.y)}, ${round(t.at.z)}], size: [${round(s)}, ${round(s)}, ${round(s)}], rotation: [0, ${round(r)}, 0], passable: true, mods/astrobotany/tree: { model: ${f.model}, variant: ${f.variant}, colour: ${f.colour}, seed: ${f.seed} }, mods/astrobotany/placed: { id: ${id} } }\n`;
    if (!was?.includes(key + ":")) live.push(t);
  }
  if (text === was) return say("Nothing new to save");
  await files.save([{ path, text, was }], "Save the Astrobotany garden");
  for (const t of live) destroy(t); // the saved file brings them back
  say("Saved to the game. Publish the game to show it to players.", 6);
}
addEventListener("keydown", (e) => {
  if (typing() || !allowed() || e.repeat) return;
  if (e.code === openKey) { if (open) shut(); else open = true; }
  if (e.code === "Escape" && open) { if (chosen) drop(); else shut(); }
});
let finish = null, tab = null, foot = null, held = null;
export function step(dt) {
  if (!allowed()) { if (tab) { destroy(tab); tab = null; } return; }
  if (!open) {
    // Below the corner, which TreeGen's own button takes.
    tab ??= button(pointer.touch ? "Plants" : `Plants (${LETTER})`, `position:absolute;z-index:890;left:calc(12px + env(safe-area-inset-left));top:calc(56px + env(safe-area-inset-top));min-height:${pointer.touch ? 48 : 36}px;${BACK}`);
    if (tab.press.pressed) open = true; else return;
  }
  if (tab) { destroy(tab); tab = null; }
  if (!ui) build();
  const look = aim(); if (look?.locked) { look.locked = false; freed = true; }
  if (ui.close.press.pressed) return shut();
  const typed = ui.search.text ?? ""; if (typed !== words) { words = typed; filter(); }
  const see = words || typing() ? "position:absolute;opacity:0;pointer-events:none;" : INK + "position:absolute;left:13px;top:11px;opacity:.55;pointer-events:none;font-size:16px;"; if (ui.hint.style !== see) ui.hint.style = see;
  for (const [i, g] of ui.shelves.entries()) if (g.press.pressed) { shelf = i; filter(); }
  for (const [b, m] of cards) { if (b.press === undefined) cards.delete(b); else if (b.press.pressed) { hold(m); break; } }
  if (ui.save?.press.pressed) save().catch((e) => say(e?.moved ? "Someone else changed the garden. Press save again." : "Could not save: " + (e?.refused ?? e?.message ?? e), 8));
  if (ui.clear.press.pressed) { drop(); removing = !removing; if (removing) say("Click a plant to remove it. Press the button again when done.", 60); else note = ""; }
  // A click is a press let go in the same place; a drag turns the view.
  if (pointer.down && !held) held = { x: pointer.x, y: pointer.y, out: over() };
  const pressed = !pointer.down && !!held && !held.out && Math.hypot(pointer.x - held.x, pointer.y - held.y) < 6; if (!pointer.down) held = null;
  if (chosen) {
    const by = (s) => (s.more.press.pressed ? 1 : 0) - (s.less.press.pressed ? 1 : 0), n = chosen.forms.length + 1;
    const a = bar.form ? by(bar.form) : 0, h = by(bar.colour), b = by(bar.seed), c = by(bar.size), d = by(bar.turn);
    if (a || h || b || c || d) { set.variant = (set.variant + a + n) % n; set.colour = (set.colour + h + colours.length) % colours.length; set.seed = Math.max(1, Math.min(4294967295, set.seed + b)); set.scale = Math.max(.1, Math.min(6, set.scale * 1.1 ** c)); set.turn = (set.turn + d * Math.PI / 12 + 6.2832) % 6.2832; words_(); }
    // The plant in hand changes only when the worker has the next one ready.
    const f = ghost?.["mods/astrobotany/tree"], key = keyOf(asks());
    if (!f || keyOf(f) !== key) {
      if (want(key, true) && made(key, 1)) {
        if (f) { f.model = chosen.id; f.variant = set.variant; f.colour = set.colour; f.seed = set.seed; }
        else ghost = spawn({ at: [1, 0, -1000, 0], size: [1, 1, 1], rotation: [0, 0, 0], passable: true, "mods/astrobotany/ghost": true, "mods/astrobotany/tree": asks() });
        words_();
      } else if (broken(key)) say("This plant could not be grown. Try another seed or form.", 3);
    }
    if (ghost) {
      if (!over() && !onBar() && !(pointer.touch && !pointer.down)) {
        const at = spot(); aimed = !!at; if (at) { set_(at); }
        // While the bar is used the plant waits where the pointer last paused, or at the furthest near spot it passed
        if (at && !paused) { const away = Math.hypot(at[1] - pointer.origin.x, at[3] - pointer.origin.z); if (away < 40 && away > furthest) { furthest = away; rest = at; } }
        if (Math.hypot(pointer.x - still.x, pointer.y - still.y) > 4) still = { x: pointer.x, y: pointer.y, held: 0 };
        else if (at && (still.held += Math.min(dt, .034)) > .15) { rest = at; paused = true; }
      } else if (!pointer.touch && onBar()) { aimed = !!rest; set_(rest ?? [ghost.at.space, 0, -1000, 0]); }
      ghost.rotation.y = set.turn; ghost.size.x = ghost.size.y = ghost.size.z = set.scale;
    }
    if (bar.place.press.pressed || (pressed && !pointer.touch && !over())) place();
    if (bar.stop.press.pressed) drop();
  } else if (removing && pressed && !over()) { const t = pointed(); if (t) destroy(t); else say("Click closer to a plant you placed", 3); }
  const aside = canvas.width < 700 && !!(chosen || removing); if (ui.aside !== aside) { ui.aside = aside; ui.panel.style = aside ? "display:none;" : ui.look; }
  if (removing && aside) { finish ??= button("Done removing", "position:absolute;z-index:910;left:50%;translate:-50% 0;min-height:48px;bottom:calc(18px + env(safe-area-inset-bottom));", MAIN); if (finish.press.pressed) { removing = false; note = ""; } }
  else if (finish) { destroy(finish); finish = null; }
  const line = performance.now() < noteUntil ? note : chosen && growing() && !(ghost && keyOf(ghost["mods/astrobotany/tree"]) === keyOf(asks())) ? "Growing " + chosen.name + "…" : "";
  if (line) { foot ??= label("", ""); foot.text = line; foot.style = INK + `position:absolute;z-index:920;right:16px;top:calc(16px + env(safe-area-inset-top));padding:9px 14px;border-radius:10px;${BACK}max-width:60%;`; }
  else if (foot) { destroy(foot); foot = null; }
}
