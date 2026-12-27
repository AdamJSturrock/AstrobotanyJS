// The rest of the one search box: planets, skies, settings, single dials and things to do, in the words people use for them.
import { FAMILIES, genesOf, PLANETS } from '../src/index.js'
import { SCENES } from './stage.js'
import { GROUPS, panelFor, PANELS, showsIn } from './registry.js'

// Words people type for what a dial or panel calls something else. "a = b" means: whoever types a means b too.
const SAME = Object.fromEntries(`color=colour colors=colour dark=night black=night midnight=night sea=reef ocean=reef underwater=reef water=reef sunset=dusk evening=dusk bigger=height smaller=height tall=height taller=height short=height size=height big=height fat=stem thick=stem thin=stem wide=spread twist=wander bend=droop leaf=leaves chop=cut slice=cut saw=cut download=glb save=picture photo=picture screenshot=picture share=link send=link url=link copy=link sound=voice audio=voice music=voice particles=effects spores=effects ice=frost frozen=frost cold=ice hot=lava fire=lava spikes=thorns spiky=thorns prickles=thorns random=surprise dice=surprise back=undo revert=undo again=redo favourite=keep favorite=keep heart=keep like=keep compare=before light=glow lights=glow bright=glow shine=glow faster=speed slower=speed slow=speed storm=wind breeze=wind stop=pause freeze=pause rotate=turn spin=turn hybrid=mix cross=mix combine=mix grown=age old=age young=age sprout=age dead=age unity=file unreal=file godot=file blender=file fbx=file print=file phone=glb`.split(' ').map(p => p.split('=')))

function things(api) {
  const out = [], add = (title, about, icon, words, go, lift = 0) => out.push({ title, about, icon, words: `${title} ${words}`.toLowerCase(), go, lift }), mode = api.mode(), plant = mode === 'grow' || mode === 'hybrid'
  add('Night', 'Sky: dark, so it glows', 'world', 'dark sky scene', () => api.setScene('Night'), 1)
  for (const s of Object.keys(SCENES)) if (s !== 'Night') add(s, 'Sky', 'world', `sky scene ${s === 'Studio' ? 'day daylight' : ''}`, () => api.setScene(s), 1)
  for (const n of Object.keys(PLANETS)) add(n, 'Planet: grow what lives there', 'world', `planet world ${PLANETS[n].surface ?? ''}`, () => api.setWorld(n), 1)
  add('A new planet', 'Planet: one nobody has seen', 'dice', 'random planet world surprise', () => api.setWorld({ random: Math.floor(Math.random() * 1e6) }))
  if (plant) {
    add('New plant', 'Another of this family', 'dice', 'seed random roll next species surprise', () => api.act('new')); add('Surprise me', 'Any plant at all', 'spark', 'random anything dice', () => api.act('surprise')); add('Small change', 'The same plant, nudged', 'vary', 'vary variation mutate', () => api.act('vary'))
    add('Undo', 'Take back the last change', 'undo', '', () => api.act('undo')); add('Redo', 'Do it again', 'redo', '', () => api.act('redo')); add('Keep this plant', 'It waits under Yours', 'heart', 'keep shelf save', () => api.keepPlant())
    add('Copy link', 'Opens this exact plant', 'link', 'share', api.copyLink); add('Save picture', 'What you see now', 'picture', 'png image', api.savePicture); add('More file formats', 'FBX, USDZ, print, Unity, Unreal', 'download', 'export file 3d', api.openExport)
    const seen = new Set(), f = FAMILIES.get(api.genome().family), genes = genesOf(f)
    for (const [k, g] of Object.entries(genes)) { const p = panelFor(g.group), title = String(g.label ?? k).split(': ')[0]; if (!p || seen.has(title + p.id) || (f.build && !g.set && ['shape', 'tips', 'cover', 'growth', 'roots'].includes(g.group))) continue; seen.add(title + p.id); add(title, `${GROUPS[p.group].title}, ${p.title}`, GROUPS[p.group].icon, `${k} dial setting`, () => api.open(p.id, { dial: k })) }
    add('Height', 'Shape, Body', 'shape', 'tall size metres', () => api.open('body', { dial: 'height' }), 1); add('Hue', 'Look, Colour', 'look', 'colour tint', () => api.open('colour', { dial: 'hue' }))
  }
  for (const p of PANELS.values()) if (showsIn(p, mode, api)) add(p.title, p.about || GROUPS[p.group].title, GROUPS[p.group].icon, `${p.keywords} ${GROUPS[p.group].title}`, () => api.open(p.id), 2)
  add('Keyboard shortcuts', 'What every key does', 'help', 'keys help hotkeys', api.keys); add('Show the first steps again', 'Three short hints', 'help', 'help tour intro welcome how tutorial', api.welcome)
  return out
}
/** The best answers to some words, best first. Every word must begin a word of the answer, or mean one (SAME). */
export function look(text, api, most = 6) {
  const q = text.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!q.length || q.join('').length < 2) return []
  const score = t => {
    const title = t.title.toLowerCase(), words = t.words.split(/[^\p{L}\p{N}]+/u); let s = title === q.join(' ') ? 12 : title.startsWith(q.join(' ')) ? 6 : 0
    for (const w of q) { const alt = SAME[w]; if (title.split(/\W+/).some(x => x.startsWith(w))) s += 4; else if (alt && title.toLowerCase().split(/\W+/).some(x => x === alt)) s += 3.5; else if (words.some(x => x.startsWith(w))) s += 2; else if (alt && words.includes(alt)) s += 1.5; else return 0 }
    return s + t.lift * 0.5
  }
  const seen = new Set(); return things(api).map(t => [score(t), t]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).filter(([, t]) => { const k = t.title + t.about; if (seen.has(k)) return false; seen.add(k); return true }).slice(0, most).map(x => x[1])
}
