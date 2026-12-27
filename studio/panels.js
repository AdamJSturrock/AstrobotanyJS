// The Studio's panels, in the order they appear. To add yours: one file in studio/panels/, one addPanel() here (see registry.js).
import { addPanel } from './registry.js'
const from = (load, name = 'build') => (host, api) => load().then(m => m[name](host, api))
const shape = () => import('./panels/shape.js'), look = () => import('./panels/look.js'), world = () => import('./panels/world.js'), share = () => import('./panels/share.js'), find = () => import('./panels/find.js')

addPanel({ id: 'plants', group: 'find', title: 'Plants', about: 'Every family, with pictures', keywords: 'browse families species list all search trees flowers corals fungi stones', modes: 'all', build: from(() => import('./guide.js')) })
addPanel({ id: 'describe', group: 'find', title: 'Describe', about: 'Say what you want in your own words', keywords: 'words text ask write type prompt imagine', modes: 'all', build: from(find, 'describe') })
addPanel({ id: 'yours', group: 'find', title: 'Yours', about: 'Plants you kept, and the last ones you saw', keywords: 'favourites favorites kept saved shelf recent history back forward heart', modes: 'all', build: from(find, 'yours') })
addPanel({ id: 'many', group: 'find', title: 'Side by side', about: 'Dozens at once, to compare', keywords: 'review wall compare many grid variations crosses 24 more', modes: 'all', build: from(find, 'many') })

addPanel({ id: 'body', group: 'shape', title: 'Body', about: 'Height, stem and branches', keywords: 'size tall short height skeleton trunk big small', genes: ['shape', 'structure'], build: from(shape, 'body') })
addPanel({ id: 'heads', group: 'shape', title: 'Heads', about: 'Flowers, crowns and tips', keywords: 'flower bloom petals crown top', genes: ['tips'], build: from(shape, 'heads') })
addPanel({ id: 'covering', group: 'shape', title: 'Leaves', about: 'Leaves, scales, fur and thorns', keywords: 'leaf leaves covering spikes armour armor', genes: ['cover', 'armour', 'leaf'], build: from(shape, 'covering') })
addPanel({ id: 'fruit', group: 'shape', title: 'Fruit', about: 'What it bears, and how ripe', keywords: 'fruit berries ripe food', genes: ['fruit'], build: from(shape, 'fruit') })
addPanel({ id: 'extras', group: 'shape', title: 'Growths', about: 'What grows on it, and its roots', keywords: 'second growth roots underground', genes: ['growth', 'roots'], build: from(shape, 'extras') })
addPanel({ id: 'strange', group: 'shape', title: 'Alien', about: 'Square limbs, black holes and stranger parts', keywords: 'weird alien angular square cube singularity black hole', genes: ['*', 'angular', 'alien', 'singularity'], build: from(shape, 'strange') })
addPanel({ id: 'life', group: 'shape', title: 'Behaviour', about: 'How it breathes, moves and feels a touch', keywords: 'animate animation move breathing heartbeat shy touch float', genes: ['life', 'touch', 'move'], build: from(shape, 'behaviour') })
addPanel({ id: 'age', group: 'shape', title: 'Age', about: 'Sprout, grown, dead or fallen', keywords: 'grow sprout old dead relic fallen life stage time lapse', genes: ['stage'], build: from(shape, 'age') })
addPanel({ id: 'saw', group: 'shape', title: 'Cut', about: 'Saw it through and see the wood', keywords: 'saw chop fell slice trim stump log wood prune leaves', build: from(shape, 'saw') })
addPanel({ id: 'mix', group: 'shape', title: 'Mix two', about: 'Cross two families, or invent one by name', keywords: 'hybrid splice cross breed combine merge chimera frostlamp name surprise grammar', build: from(() => import('./panels/mix.js')) })

addPanel({ id: 'colour', group: 'look', title: 'Colour', about: 'Palettes, hue and markings', keywords: 'color paint palette hue tint red green blue purple pattern stripes spots skin', genes: ['skin', 'colour'], build: from(look, 'colour') })
addPanel({ id: 'glow', group: 'look', title: 'Glow', about: 'The plant’s own light', keywords: 'light lights lamp bright shine bioluminescent pulse', genes: ['light'], modes: 'all', build: from(look, 'glow') })
addPanel({ id: 'matter', group: 'look', title: 'Matter', about: 'Frost, crystal, lava, bubbles', keywords: 'material ice frozen molten lava wet glass crystal rainbow', genes: ['matter'], build: from(look, 'matter') })
addPanel({ id: 'season', group: 'look', title: 'Season', about: 'Flush, bloom, spore, rest', keywords: 'spring summer autumn winter bloom time of year', modes: 'all', build: from(look, 'season') })
addPanel({ id: 'camera', group: 'look', title: 'Camera', about: 'Where you stand, and through which lens', keywords: 'view angle front side above below close zoom turn rotate blur depth of field cinema', build: from(look, 'camera') })
addPanel({ id: 'detail', group: 'look', title: 'Detail', about: 'How finely it is built and drawn', keywords: 'quality triangles hero game performance clay outline speed', modes: 'all', build: from(look, 'detail') })
addPanel({ id: 'alive', group: 'look', title: 'Effects', about: 'Spores, pollen and its voice', keywords: 'effects particles spores pollen embers sound voice audio music', build: from(look, 'alive') })

addPanel({ id: 'planet', group: 'world', title: 'Planet', about: 'Grow what lives on another world', keywords: 'planets worlds ice lava ocean desert moon random', modes: 'all', build: from(world, 'planet') })
addPanel({ id: 'sky', group: 'world', title: 'Sky', about: 'Day, night, under water', keywords: 'scene scenes night day dark dusk reef underwater studio background light microscope', modes: 'all', build: from(world, 'sky') })
addPanel({ id: 'wind', group: 'world', title: 'Wind', about: 'Wind, water and the pace of time', keywords: 'wind current storm speed slow pause play step time ground', modes: 'all', build: from(world, 'wind') })
addPanel({ id: 'size', group: 'world', title: 'Scale', about: 'A person beside it, for size', keywords: 'person human figure scale compare size', build: from(world, 'scale') })
addPanel({ id: 'forest', group: 'world', title: 'Forest', about: 'Walk among millions of them', keywords: 'field walk fly landscape explore', modes: 'all', build: from(world, 'forest') })

addPanel({ id: 'export', group: 'share', title: '3D file', about: 'GLB, FBX, USDZ, print, game engines', keywords: 'export download glb gltf fbx obj usdz stl ply unity unreal godot blender 3d print', build: from(share, 'model') })
addPanel({ id: 'link', group: 'share', title: 'Link', about: 'Send this exact plant to someone', keywords: 'share copy url send friend code three.js javascript', modes: 'all', build: from(share, 'link') })
addPanel({ id: 'picture', group: 'share', title: 'Picture', about: 'Save what you see', keywords: 'image photo png screenshot save wallpaper', modes: 'all', build: from(share, 'picture') })
addPanel({ id: 'inside', group: 'share', title: 'Inside', about: 'Bones, colliders and figures', keywords: 'bones skeleton rig colliders collision hud debug triangles', build: from(share, 'inside') })
