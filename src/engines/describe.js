// Describe it, grow it: plain English in, ranked genomes out. No network and no model: a dictionary of what words do to a plant,
// the families' own words (name, Earth cousin, nouns, tags, description), and the name algebra for made-up words. Every match says
// why it was chosen and what it could not do; every word nobody understood is handed back.
// The idea of describing a plant, with a named silhouette and separately described surfaces, comes from "Describe a tree" in
// ProcThreeTree (MIT, SamG-Coder). It uses a small trained encoder; this shares none of its code or weights.
import { FAMILY_TAGS } from '../earth/index.js'
import { ALIEN_GROUPS, EARTH_GROUPS, LEAF_SUBTYPES } from '../earth/taxonomy.js'
import { clamp, mix } from '../core/math.js'
import { hex, lin2lab, oklch, toHex } from '../core/color.js'
import { PALETTES } from '../core/palette.js'
import { Rng } from '../core/rng.js'
import { FAMILIES, HABITATS } from '../families/registry.js'
import { genesOf, resolve } from '../genome.js'
import { FRUIT_KINDS } from '../parts/fruits.js'
import { splice } from './chimera.js'
import { parseName, PREFIXES, speciesFromName } from './names.js'

const round = x => +x.toFixed(3), cap = s => s[0].toUpperCase() + s.slice(1)

// ---- what words do ----------------------------------------------------------------------------------------------------------
// g: dials wanted (0..1 or the dial's own numbers); s: shape, -1..1 across what a family can do; near: words that mark a family as one
// of these by nature; hab: where such a plant lives; pal: palettes that suit; size: steps up or down; p: how firmly it was asked for
// (a mood is 1, a plain fact 3, so "sad" dims a plant but "sad glowing" still glows); not: what the word means when it is denied.
const CONCEPTS = {}
const LEX = new Map()
const def = (id, words, as, o = {}) => { CONCEPTS[id] = { id, as, p: 1, ...o }; for (const w of words.split(',')) LEX.set(w.trim(), id) }

// Moods
def('sad', 'sad,gloomy,melancholy,melancholic,sorrowful,mournful,mourning,grieving,depressed,unhappy,crying,tearful,forlorn,blue mood,heartbroken,miserable,wistful,weary,tired,sulking,sulky', 'drooping and slow, its light low, in cool colours', { g: { restless: 0.08, tempo: 0.1, run: 0.18, spark: 0, dots: 0, beat: 0.1, breath: 0.45, wet: 0.35, curl: 1 }, s: { droop: 1, lean: 0.7, spread: -0.3, hang: 1 }, near: 'weeping willow droop hang nodding curtain', pal: ['Deep lagoon', 'Glacier vein', 'Jade smoke', 'Night orchid'], not: 'happy' })
def('happy', 'happy,cheerful,joyful,jolly,merry,sunny,bright,smiling,glad,delighted,playful,bouncy,fun,lively', 'upright and quick, in warm bright colours', { g: { restless: 0.75, tempo: 0.65, run: 0.75, spark: 0.45, wave: 0.6, shy: -0.2 }, s: { droop: -1, spread: 0.5, tipSize: 0.6 }, near: 'daisy sunflower pompom', pal: ['Mango shade', 'Coral noon', 'Hot spring', 'Sulphur vent'], not: 'sad' })
def('angry', 'angry,furious,mad,raging,rage,aggressive,fierce,violent,hostile,savage,wrathful,vicious,mean,grumpy,cross', 'spiked and fast, bristling when touched, in reds', { g: { thorns: 0.85, thornLength: 1.7, sharpness: 0.6, barbs: 0.4, bristle: 0.95, restless: 1.3, tempo: 1.1, throb: 0.7, beat: 0.6, run: 0.85, sharp: 0.9, flash: 1, snap: 0.95, shy: 0.4 }, s: { droop: -0.8 }, near: 'thorn spine claw jaw bramble', pal: ['Blood moon', 'Ember reef', 'Mango shade'], not: 'calm' })
def('scary', 'scary,creepy,terrifying,frightening,horror,horrifying,horrible,nightmare,nightmarish,monstrous,monster,menacing,threatening,spooky,sinister,evil,wicked,demonic,cursed', 'dark, toothed and watchful', { g: { thorns: 0.45, hooks: 0.6, veins: 0.7, throb: 0.5, beat: 0.45, flash: -0.8, sense: 0.9, shy: -0.6, restless: 0.5 }, near: 'jaw teeth claw eye predator horror tentacle', hab: { rot: 1, between: 0.6 }, pal: ['Blood moon', 'Void bloom', 'Royal rot', 'Ink and milk'], not: 'gentle' })
def('calm', 'calm,peaceful,serene,relaxed,relaxing,tranquil,quiet,zen,soothing,restful,meditative,patient', 'still, breathing slowly, in soft colours', { g: { restless: 0.05, tempo: 0.08, breath: 0.7, beat: 0, run: 0.45, sharp: 0.05, throb: 0, spark: 0, thorns: 0 }, near: 'lotus lily moss', pal: ['Sea glass', 'Jade smoke', 'Pearl moth'], not: 'angry' })
def('gentle', 'gentle,friendly,kind,soft,harmless,thornless,tender,harmless,sweet,loving,warm hearted,welcoming', 'without thorns, leaning towards a hand, softly lit', { g: { thorns: 0, hooks: 0, barbs: 0, shy: -0.5, breath: 0.5, tempo: 0.2, flash: 0.6, sharp: 0.1 }, anti: 'thorn spine needle bramble barb claw jaw spiny', pal: ['Sea glass', 'Salt rose', 'Pearl moth'], not: 'angry' })
def('timid', 'shy,timid,bashful,nervous,anxious,afraid,scared,frightened,sensitive,cowardly,touch me not,flinching,closes,closing,closes up,closes when touched,folds up,folds when touched,shuts,shrinks,hides', 'flinching and closing up when anyone comes near', { p: 3, g: { shy: 1.7, whole: 0.6, shut: 0.85, shrink: 1, duck: 1, coil: 0.5, snap: 0.9, recover: 8, sense: 0.95, flash: -0.5 }, near: 'sensitive mimosa', pal: ['Salt rose', 'Bruised plum'], not: 'bold' })
def('bold', 'brave,bold,fearless,confident,curious,nosy,proud', 'upright, and reaching towards whoever comes near', { g: { shy: -0.8, flash: 1, sense: 0.9, shrink: 0 }, s: { droop: -1, tipSize: 0.7 }, not: 'timid' })
def('regal', 'regal,royal,noble,majestic,elegant,graceful,stately,imperial,queenly,kingly,luxurious,fancy,beautiful,pretty,gorgeous,lovely', 'poised and richly coloured', { g: { iridescence: 0.35, run: 0.6, ring: 0.7, restless: 0.12, tempo: 0.2 }, s: { droop: 0.2, tipSize: 0.8 }, near: 'lotus lily orchid chandelier crown cathedral', pal: ['Bruised plum', 'Copper dusk', 'Night orchid'] })
def('magical', 'magical,magic,mystical,mysterious,enchanted,fairy,fairytale,fantasy,otherworldly,mystic,witchy,wizard,dreamy,dreamlike,ethereal,surreal', 'full of small moving lights, with a sheen', { g: { spark: 0.85, dots: 0.8, veins: 0.6, iridescence: 0.5, run: 0.7 }, near: 'star lantern halo spell enchanted fairy', hab: { magic: 2.5 }, pal: ['Ultraviolet', 'Night orchid', 'Void bloom'] })
def('strange', 'weird,strange,alien,bizarre,odd,unusual,unearthly,crazy,unique,impossible,extraterrestrial', 'one with no cousin on Earth', { g: { alien: 0.95 }, near: 'nothing', hab: { between: 1, adrift: 0.5 } })
def('cute', 'cute,adorable,chubby,plump,cuddly,kawaii', 'small, round and soft', { size: -1, g: { thorns: 0, bubbly: 0.2, breath: 0.6 }, s: { girth: 0.8, tipSize: 1 }, near: 'puffball pompom round', pal: ['Salt rose', 'Sea glass', 'Coral noon'] })
def('lonely', 'lonely,alone,solitary,single,lone,isolated', 'one stem and one head', { g: {}, s: { arms: -1, tiers: -1, tipCount: -1 }, near: 'solitary single' })
def('toxic', 'poisonous,poison,toxic,venomous,venom,deadly,lethal,radioactive,acid,acidic,corrosive', 'bubbling and brightly veined in warning colours', { g: { bubbly: 0.55, veins: 0.9, run: 0.8, wet: 0.4, thorns: 0.25 }, near: 'poison nightshade', pal: ['Toxic lime', 'Royal rot', 'Sulphur vent'] })
def('sick', 'sick,sickly,ill,diseased,infected,plague', 'patchy, limp and rotting', { g: { turing: 0.6, stage: 0.76, veins: 0.6, tempo: 0.1 }, s: { droop: 0.7 }, near: 'rot parasite', hab: { rot: 1 }, pal: ['Royal rot', 'Kelp forge', 'Toxic lime'] })
def('sleepy', 'sleepy,sleeping,asleep,dozing,lazy,drowsy,dormant', 'slow, folded, barely lit', { g: { restless: 0.02, tempo: 0.05, breath: 0.85, beat: 0, run: 0.15, shut: 0.7 }, s: { droop: 0.6 }, pal: ['Jade smoke', 'Night orchid'], season: 3 })
def('holy', 'holy,sacred,angelic,heavenly,divine,angel,blessed', 'pale, haloed and glowing', { g: { ring: 1, run: 0.7, iridescence: 0.35, thorns: 0 }, near: 'halo ring star', pal: ['Pearl moth', 'Ink and milk', 'Sea glass'] })
def('ghostly', 'ghostly,ghost,haunted,phantom,spectral,spirit,eerie,wraith', 'pale and see-through', { g: { xray: 0.6, frost: 0.15, run: 0.4, tempo: 0.1 }, near: 'ghost veil glass', pal: ['Ink and milk', 'Pearl moth', 'Glacier vein'] })
def('robotic', 'robotic,robot,mechanical,machine,cyberpunk,cyber,futuristic,sci fi,electronic,digital,electric,circuit', 'straight-edged, with fast points of light', { g: { angles: 0.7, square: 0.6, facets: 0.4, dots: 0.95, run: 0.8, sharp: 1, train: 6, signal: 0.9 }, near: 'gear clock circuit machine lattice geometric', pal: ['Cobalt fire', 'Ultraviolet', 'Ink and milk'] })

// Light
def('glowing', 'glowing,glow,glows,luminous,lit,shining,shiny light,bioluminescent,radiant,lit up,luminescent,phosphorescent,glow in the dark,glowy,glimmering,lights,lamp,lights up', 'light running through it', { p: 3, g: { run: 0.95, veins: 0.85, ring: 0.6, dots: 0.35, throb: 0.3 }, near: 'lantern glow lamp lit luminous', not: 'dim' })
def('dim', 'dim,dull,unlit,faint,lightless', 'hardly any light in it', { p: 3, g: { run: 0.08, veins: 0, ring: 0, dots: 0, spark: 0 }, pal: ['Dust lily', 'Kelp forge', 'Jade smoke'], not: 'glowing' })
def('sparkly', 'sparkling,sparkly,sparkle,twinkling,glittering,glitter,glittery,starry,winking,fireflies,flickering,flashing', 'winking lights', { p: 3, g: { spark: 1, dots: 0.6, run: 0.4, iridescence: 0.3 }, near: 'star spark', pal: ['Ultraviolet', 'Void bloom', 'Cobalt fire'], not: 'dim' })
def('dark', 'dark,black hearted,shadowy,shadow,shady,murky,gothic,goth,midnight,inky', 'dark flesh with its light held in the veins', { p: 2, g: { veins: 0.55, run: 0.4 }, hab: { rot: 0.8 }, pal: ['Void bloom', 'Ink and milk', 'Blood moon', 'Night orchid'], not: 'pale' })
def('pale', 'pale,light coloured,faded,bleached,pastel,washed out,light', 'pale colours', { p: 2, pal: ['Pearl moth', 'Sea glass', 'Salt rose', 'Dust lily'], not: 'dark' })
def('vivid', 'colourful,colorful,vivid,vibrant,neon,psychedelic,garish,saturated,multicoloured,multicolored,tropical', 'loud colours that argue', { p: 2, g: { run: 0.8, iridescence: 0.3 }, pal: ['Ultraviolet', 'Toxic lime', 'Coral noon', 'Cobalt fire', 'Hot spring'], not: 'pale' })
def('nocturnal', 'nocturnal,night,night blooming,moonlit,moon,moonlight,evening', 'a thing of the night, lit from inside', { p: 2, night: true, g: { run: 0.85, veins: 0.6 }, near: 'night moon', pal: ['Night orchid', 'Void bloom', 'Deep lagoon'] })

// What it is made of
def('glassy', 'glass,glassy,transparent,see through,translucent,clear,crystal clear,jelly,jellylike,gelatinous,x ray', 'clear enough to see into', { p: 3, g: { xray: 0.7, wet: 0.3, jelly: 0.35 }, near: 'glass translucent clear jelly', pal: ['Sea glass', 'Glacier vein', 'Pearl moth'] })
def('crystal', 'crystal,crystals,crystalline,gem,gems,gemstone,jewel,jewelled,jeweled,diamond,quartz,amethyst,mineral,geode', 'cut faces and crystals growing out of it', { p: 3, g: { crystal: 0.85, facets: 0.6 }, near: 'crystal quartz geode mineral bismuth', pal: ['Ultraviolet', 'Glacier vein', 'Cobalt fire'] })
def('icy', 'ice,icy,frozen,frost,frosty,frosted,snow,snowy,rime,icicle,icicles,glacial,cold,freezing,arctic,polar,wintry,chilly', 'rimed with frost and ice', { p: 3, g: { frost: 0.85, crystal: 0.15 }, near: 'frost ice snow arctic', pal: ['Glacier vein', 'Pearl moth', 'Ink and milk'], not: 'fiery' })
def('fiery', 'fire,fiery,flame,flames,flaming,burning,burnt,lava,magma,molten,volcanic,volcano,ember,embers,hot,inferno,hell,hellish,infernal', 'a black crust split over running lava', { p: 3, g: { molten: 0.85, run: 0.8, throb: 0.4 }, near: 'lava fire ember volcanic furnace', hab: { dryland: 0.6 }, pal: ['Ember reef', 'Blood moon', 'Sulphur vent'], not: 'icy' })
def('wet', 'wet,dripping,dewy,moist,slippery,soaked,damp,glistening', 'a wet skin hung with drops', { p: 3, g: { wet: 0.9 }, near: 'dew slime wet drip', hab: { mire: 1 }, not: 'dry' })
def('dry', 'dry,dusty,parched,thirsty,arid,withering heat', 'dry and matt, from the drylands', { p: 2, g: { wet: 0 }, hab: { dryland: 1.5 }, pal: ['Dust lily', 'Copper dusk', 'Kelp forge'], not: 'wet' })
def('bubbly', 'bubble,bubbles,bubbly,foamy,foam,frothy,fizzy,soapy', 'covered in bubbles', { p: 3, g: { bubbly: 0.9 }, near: 'bubble foam froth', pal: ['Sea glass', 'Hot spring', 'Deep lagoon'] })
def('pearly', 'iridescent,pearl,pearly,opal,opalescent,opaline,rainbow,oily,holographic,shimmering,shimmery,mother of pearl,nacre,prismatic,shiny,polished,glossy', 'an oil-film sheen that turns with the light', { p: 3, g: { iridescence: 0.95, wet: 0.25 }, near: 'iridescent opal pearl rainbow', pal: ['Pearl moth', 'Sea glass', 'Ultraviolet'] })
def('metal', 'metal,metallic,steel,iron,chrome,armoured,armored,armour,armor,plated,silver plated', 'armour plates with a hard shine', { p: 3, g: { plating: 0.9, iridescence: 0.35, sharpness: 0.5 }, near: 'metal armour chrome plate', pal: ['Ink and milk', 'Copper dusk'] })
// Soft matter. A dial that this version has not got is passed over, so these words work with whichever materials are there.
def('goo', 'goo,gooey,gloopy,oozing,ooze,gunge,sticky', 'running with goo', { p: 3, g: { goo: 0.9, wet: 0.6 }, near: 'goo ooze slime glue', hab: { mire: 0.6 }, pal: ['Toxic lime', 'Royal rot', 'Hot spring'], not: 'dry' })
def('slime', 'slime,slimy', 'coated in slime', { p: 3, g: { slime: 0.9, wet: 0.9 }, near: 'slime mould', hab: { mire: 0.8, rot: 0.4 }, pal: ['Toxic lime', 'Kelp forge'], not: 'dry' })
def('honeyed', 'honeyed,honey coated,syrupy,treacly,caramel,resinous,sap covered,covered in honey,dripping with honey', 'dripping with honey', { p: 3, g: { honey: 0.9, wet: 0.5 }, near: 'honey resin nectar amber', pal: ['Mango shade', 'Sulphur vent'] })
def('waxy', 'wax,waxy,waxen,melted,melting,candle wax', 'soft wax that has run and set', { p: 3, g: { wax: 0.9 }, near: 'wax candle', pal: ['Dust lily', 'Pearl moth'] })
def('mercurial', 'mercury,quicksilver,liquid metal,molten silver', 'running with liquid metal', { p: 3, g: { mercury: 0.9, iridescence: 0.5 }, near: 'mercury chrome metal', pal: ['Ink and milk', 'Glacier vein'] })
def('webbed', 'cobwebbed,cobwebs,webbed,gauze,shrouded,draped in silk', 'wrapped in webs of silk', { p: 3, g: { gauze: 0.8, silk: 0.7 }, near: 'web silk veil', pal: ['Pearl moth', 'Ink and milk'] })
def('stony', 'stone,stony,rock,rocky,marble,granite,concrete,petrified,fossil,fossilised,fossilized', 'more stone than plant', { p: 3, g: { facets: 0.35, wet: 0 }, near: 'stone rock mineral basalt fossil', hab: { stone: 2.5, dryland: 0.6 }, pal: ['Dust lily', 'Ink and milk', 'Kelp forge'] })
def('bony', 'bone,bones,bony,skeletal,skeleton,skull,ribs,ribcage', 'bare as bone', { p: 3, g: { plating: 0.3, leafAmount: 0.1 }, near: 'bone skull rib skeleton', pal: ['Dust lily', 'Pearl moth', 'Ink and milk'] })
def('furry', 'furry,fur,hairy,fluffy,fuzzy,woolly,wooly,velvet,velvety,hair,shaggy,downy,feathery,feathers,feather,feathered,plumed', 'a coat of fur, down or plumes', { p: 3, g: { furry: 0.85 }, near: 'fur wool velvet hair fleece feather plume down', s: { coverDensity: 1, coverLength: 0.7 }, pal: ['Salt rose', 'Dust lily', 'Bruised plum'] })
def('silky', 'silk,silky,lace,lacy,delicate,fragile,paper,papery,gauzy,wispy,veil,veiled,dainty,fine', 'thin and light as cloth', { p: 2, g: { thorns: 0, plating: 0, wave: 0.7 }, s: { girth: -0.9 }, near: 'veil lace silk gossamer thread', pal: ['Pearl moth', 'Salt rose', 'Sea glass'] })
def('fleshy', 'flesh,fleshy,meat,meaty,organic,organ,organs,guts,visceral,gory,intestines,lung,lungs,heart,brain', 'more animal than plant: it breathes and beats', { p: 3, g: { beat: 0.8, throb: 0.6, breath: 0.7, wet: 0.55, veins: 0.6 }, near: 'flesh organ lung heart gut brain animal', pal: ['Blood moon', 'Salt rose', 'Ember reef'] })
def('rotten', 'rotten,rotting,rot,mouldy,moldy,decaying,decayed,decay,putrid,festering', 'far gone, patched with mould', { p: 3, g: { turing: 0.55, stage: 0.8, wet: 0.45 }, near: 'rot mould slime stinkhorn', hab: { rot: 1.5 }, pal: ['Royal rot', 'Kelp forge'] })

// Shape
def('spiky', 'spiky,spiked,spikes,spike,thorny,thorns,thorn,spines,spiny,prickly,sharp,barbed,needles,pointy,jagged', 'armed with thorns', { p: 3, g: { thorns: 0.9, thornLength: 1.5, sharpness: 0.6 }, near: 'thorn spine cactus bramble needle', not: 'smooth' })
def('hooked', 'hooks,hooked,claws,clawed,claw,talons,grasping,grabbing', 'hooked and clawed', { p: 3, g: { hooks: 0.95, barbs: 0.6, curl: 1.2 }, near: 'claw hook' })
def('smooth', 'smooth,sleek,plain,simple,bare,minimal,minimalist', 'smooth, with nothing growing on it', { p: 2, g: { thorns: 0, barbs: 0, plating: 0, hooks: 0, turing: 0, epibiont: 0 }, s: { coverDensity: -1 }, anti: 'thorn spine needle bramble barb spiny fur', not: 'spiky' })
def('drooping', 'drooping,droopy,weeping,hanging,dangling,pendulous,sagging,limp,trailing,cascading,wilting', 'hanging down', { p: 3, s: { droop: 1, hang: 1 }, near: 'weeping hang pendulous droop curtain willow', not: 'upright' })
def('upright', 'upright,erect,straight,vertical,columnar', 'straight up', { p: 3, s: { droop: -1, lean: -1, wander: -1 }, near: 'column spire mast', not: 'drooping' })
def('twisted', 'twisted,twisting,spiral,spiralling,spiraling,spirals,coiled,coiling,curly,curled,curling,corkscrew,helix,helical,gnarled,crooked,tangled,knotted,winding,swirly,swirling', 'wound and curling', { p: 3, g: { curl: 1.4, kinCoil: 0.95 }, s: { wander: 1, lean: 0.5 }, near: 'spiral helix coil corkscrew twisted knot tangle' })
def('geometric', 'geometric,angular,square,cubic,cube,cubes,crystal lattice,boxy,mathematical,fractal,right angled,polyhedral,hexagonal,hexagon', 'straight edges and exact angles', { p: 3, g: { angles: 0.85, square: 0.8, facets: 0.5 }, near: 'cube geometric polyhedra fractal torus grid hexagon' })
def('round', 'round,spherical,bulbous,ball,balls,globe,globes,orb,orbs,swollen,inflated', 'round and swollen', { p: 3, s: { girth: 0.7, tipSize: 1 }, near: 'ball sphere globe round puffball orb bulb' })
def('hollow', 'hollow,holes,holey,netted,net,lattice,cage,caged,porous,skeletonised', 'full of holes', { p: 3, g: { holes: 0.75 }, near: 'net cage lattice hollow window sponge honeycomb' })
def('bushy', 'bushy,branching,branched,branchy,many branched,dense,lush,thick crowned,full,leafy,overgrown,shaggy crowned,intricate', 'many branches, thickly covered', { p: 2, g: { leafAmount: 0.8 }, s: { arms: 1, tiers: 1, coverDensity: 1, tipCount: 1 }, near: 'bush thicket shrub', not: 'sparse' })
def('sparse', 'sparse,leafless,naked,thin leaved,barren,skinny branched', 'few branches and little on them', { p: 2, g: { leafScale: 0.45 }, s: { arms: -1, coverDensity: -1, tipCount: -0.6 }, not: 'bushy' })
def('fat', 'fat,thick,stout,chunky,stocky,heavy,bulky,massive trunked,squat', 'thick in the stem', { p: 3, s: { girth: 1, flare: 0.8 }, near: 'baobab bottle swollen barrel', not: 'slender' })
def('slender', 'slender,slim,skinny,thin,narrow,willowy,spindly,lanky,wiry', 'thin in the stem', { p: 3, s: { girth: -1, spread: -0.6 }, near: 'slender thread reed grass', not: 'fat' })
def('wide', 'wide,broad,spreading,sprawling,flat,low', 'spread wide', { p: 3, s: { spread: 1, arms: 0.5, droop: 0.2 }, near: 'spreading flat umbrella parasol sprawl', not: 'slender' })
def('eyed', 'eye,eyes,eyeball,eyeballs,watching,staring,watcher,watchful', 'eyes, or something like them', { p: 3, organ: true, g: { leafAlien: 7, sense: 1, shy: -0.6 }, near: 'eye eyeball watch' })
def('toothed', 'teeth,tooth,fangs,mouth,mouths,jaw,jaws,biting,bite,maw,fanged', 'mouths and teeth', { p: 3, organ: true, g: { shut: 0.9, snap: 0.98, barbs: 0.6 }, near: 'jaw teeth mouth trap maw fang' })
def('tentacled', 'tentacle,tentacles,tentacled,arms waving,octopus,squid,squiddy,kraken,lovecraftian,cthulhu,feelers,tendrils', 'arms that reach and curl', { p: 3, organ: true, g: { curl: 1.2, wave: 0.9, restless: 0.8, kinHang: 2 }, s: { tendrils: 1, tendrilLength: 1 }, near: 'tentacle tendril anemone arm octopus squid' })
def('spotted', 'spotted,spots,spotty,dotted,polka dot,speckled,freckled,leopard,ladybird', 'spots', { p: 3, skin: 'spotted', g: { turing: 0.6, turingForm: 0.1 }, near: 'spot speckle' })
def('striped', 'striped,stripes,stripy,stripey,banded,zebra,tiger,tigerish', 'stripes', { p: 3, skin: 'banded', g: { turing: 0.7, turingForm: 0.9 }, near: 'stripe banded tiger' })
def('patterned', 'patterned,maze,mazy,labyrinth,patterns,marbled,mottled,tattooed', 'a maze of a pattern on its skin', { p: 3, skin: 'marbled', g: { turing: 0.85, turingForm: 0.5 }, near: 'labyrinth maze pattern' })
def('scaly', 'scaly,scales,scaled,dragon,dragons,reptile,reptilian,snake,serpent,crocodile,dinosaur', 'scaled like a reptile', { p: 3, g: { plating: 0.8, sharpness: 0.4, thorns: 0.25 }, near: 'scale dragon serpent plate snake' })
def('ruffled', 'ruffled,frilly,frilled,frills,ruffles,pleated,wavy,rippling', 'ruffled edges that ripple', { p: 3, g: { wave: 0.95 }, near: 'frill ruffle pleat fold' })
def('mossy', 'mossy,moss covered,lichen covered,covered in moss,overrun,covered in plants,garden on it', 'other plants living on it', { p: 3, g: { epibiont: 0.9 }, near: 'epiphyte moss host' })

// How it behaves
def('fast', 'fast,quick,hyperactive,frantic,restless,energetic,twitchy,jittery,twitching,excited,hyper,shaking,trembling,rapid', 'quick and never still', { p: 3, g: { restless: 1.6, tempo: 1.2, signal: 1.1, spark: 0.4 }, not: 'slow' })
def('slow', 'slow,sluggish,still,motionless,unmoving,lazy moving,stiff,stationary', 'hardly moving', { p: 3, g: { restless: 0.03, tempo: 0.07, wave: 0.08, beat: 0, signal: 0.12 }, not: 'fast' })
def('dancing', 'dancing,dance,swaying,sway,waving,waltzing,flowing,wriggling,writhing,squirming', 'always swaying', { p: 3, g: { restless: 1.1, wave: 0.95, tempo: 0.45, curl: 0.9 }, near: 'sway wave ribbon' })
def('breathing', 'breathing,breathes,breathe,breath,sighing,inhaling', 'you can see it breathe', { p: 3, g: { breath: 0.95, tempo: 0.25 }, near: 'breath lung' })
def('beating', 'pulsing,pulsating,beating,heartbeat,throbbing,pulse,pulses,beats', 'a heartbeat you can see', { p: 3, g: { beat: 0.9, throb: 0.9, run: 0.7, tempo: 0.45 }, near: 'heart pulse beat' })
def('hunting', 'carnivorous,carnivore,hunting,hunter,predatory,predator,man eating,meat eating,flesh eating,hungry,eats flies,eats insects,eats people,eats meat,eats animals,trap,insect eating,bug eating,eating', 'a hunter that snaps shut', { p: 3, g: { shut: 0.95, snap: 0.98, shy: -0.7, sense: 0.9, wet: 0.4, barbs: 0.4 }, near: 'pitcher flytrap sundew carnivor trap hunter predator jaw', pal: ['Blood moon', 'Royal rot', 'Toxic lime'] })
def('floating', 'floating,floats,float,flying,flies,hovering,airborne,levitating,drifting,drifts,rootless,weightless,balloon,balloons', 'no roots: it hangs in the air', { p: 3, near: 'float drift sky balloon hover', hab: { adrift: 4, sky: 0.8 }, not: 'rooted' })
def('rooted', 'rooted,roots,rooty,grounded,anchored', 'great roots', { p: 3, s: { rootReach: 1, rootCount: 1, flare: 1 }, near: 'root buttress stilt banyan mangrove', not: 'floating' })
def('spinning', 'spinning,spins,spin,rotating,whirling,turning,twirling', 'it turns', { p: 3, g: {}, near: 'spin whirl turn wheel orbit', hab: { adrift: 1 } })
def('rolling', 'rolling,rolls,tumbling,tumbles,wandering,walking,walks,crawling,crawls,moving about', 'it gets about', { p: 3, near: 'tumbleweed roll tumble walk crawl', hab: { adrift: 1.2 } })
def('climbing', 'climbing,climbs,climber,creeping,creeper,clinging', 'it climbs', { p: 3, near: 'vine ivy climb creeper liana strangler' })
def('musical', 'singing,sings,musical,music,humming,song,songs,chiming,ringing,tuneful', 'built like an instrument', { p: 2, g: { ring: 0.9, breath: 0.5, wave: 0.5 }, near: 'chime harp marimba bell flute resonator trumpet pipe' })
def('fragrant', 'scented,fragrant,perfumed,aromatic,smelly,stinking,stinky', 'the kind of plant that smells', { near: 'aromatic herb mint jasmine stinkhorn' })

// Where it lives
def('desert', 'desert,dryland,drylands,sand,sandy,dune,dunes,savanna,savannah,wasteland,badlands', 'from the drylands', { p: 2, g: { wet: 0 }, hab: { dryland: 4 }, near: 'cactus desert succulent', pal: ['Copper dusk', 'Dust lily', 'Sulphur vent'], not: 'swampy' })
def('swampy', 'swamp,swampy,bog,boggy,marsh,marshy,mire,wetland,wetlands,mud,muddy,pond,lake,river,riverside,waterside', 'from the mires', { p: 2, g: { wet: 0.5 }, hab: { mire: 4 }, near: 'bog marsh swamp lotus mangrove pond' })
def('marine', 'underwater,sea,ocean,marine,aquatic,reef,undersea,seabed,submarine,tidal,deep sea,abyss,abyssal,under the sea,under the water,beach,tropical fish', 'from under the sea', { p: 2, water: true, hab: { reef: 5 }, near: 'coral kelp anemone sponge sea', pal: ['Deep lagoon', 'Sea glass', 'Coral noon', 'Hot spring'], not: 'desert' })
def('caves', 'cave,caves,underground,cavern,cellar,basement,shade,forest floor,undergrowth,tomb,crypt,graveyard,cemetery', 'from where the light does not reach', { p: 2, hab: { rot: 3.5 }, near: 'fungus mushroom cave shade', pal: ['Void bloom', 'Night orchid', 'Royal rot'] })
def('skies', 'sky,skies,cloud,clouds,cloudy,air,airy,high up,wind,windy', 'from the open sky', { p: 2, hab: { sky: 3.5, adrift: 2 }, near: 'cloud sky air', pal: ['Pearl moth', 'Sea glass', 'Coral noon'] })
def('alpine', 'mountain,mountains,mountainous,alpine,highland,cliff,cliffs,tundra', 'from high, cold ground', { p: 2, near: 'alpine mountain cushion bristlecone', g: { frost: 0.12 }, pal: ['Glacier vein', 'Dust lily'] })
def('jungle', 'jungle,rainforest,amazon,equatorial', 'from the rainforest', { p: 2, g: { epibiont: 0.35, wet: 0.35, leafAmount: 0.7 }, hab: { canopy: 1.2, thicket: 1 }, near: 'rainforest jungle tropical buttress banyan liana', pal: ['Toxic lime', 'Verdigris', 'Hot spring'] })
def('woodland', 'forest,woodland,woods,woodsy', 'from the woods', { hab: { canopy: 1.5, thicket: 0.8, rot: 0.5 }, near: 'woodland forest tree' })
def('garden', 'garden,meadow,field,prairie,pasture,lawn,cottage', 'from open meadow', { p: 2, hab: { meadow: 2.5, bloom: 2 }, near: 'garden meadow' })
def('cosmic', 'cosmic,space,galaxy,galactic,nebula,interstellar,planetary,universe,astral,celestial,black hole,stellar', 'from somewhere further out', { p: 3, g: { spark: 0.8, dots: 0.7, iridescence: 0.4 }, hab: { between: 0.8, adrift: 0.6 }, near: 'cosmic nebula galaxy star hole orbit event', pal: ['Void bloom', 'Ultraviolet', 'Cobalt fire'] })

// Age and time of year
def('young', 'young,baby,newborn,infant,juvenile,little sprout,sprout,sprouting,seedling,sapling,budding', 'young: thin and still filling out', { p: 3, g: { stage: 0.17 }, size: -1, not: 'old' })
def('old', 'old,ancient,aged,elderly,venerable,primeval,prehistoric,primordial,weathered,grandfather,antique', 'old: thick, cracked and past its best', { p: 3, g: { stage: 0.72 }, s: { girth: 0.7, wander: 0.4 }, near: 'ancient old', not: 'young' })
def('dead', 'dead,lifeless,withered,shrivelled,shriveled,dried up,killed,extinct,mummified,burnt out', 'dead: bleached, bare and unlit', { p: 3, g: { stage: 0.9 }, not: 'living' })
def('dying', 'dying,wilted,fading,failing,starving', 'dying: dry and drooping', { p: 3, g: { stage: 0.8 }, s: { droop: 0.8 }, not: 'living' })
def('living', 'alive,living,healthy,thriving,vigorous', 'in full health', { p: 2, g: { stage: 0.4, breath: 0.5 }, not: 'dead' })
def('fallen', 'fallen,toppled,uprooted,felled,collapsed,knocked over', 'fallen, its roots torn up', { p: 3, g: { fallen: 1, stage: 0.92 } })
def('relic', 'ruined,relic,ruin,forgotten,abandoned', 'long dead and grown over', { p: 3, g: { stage: 1 } })
def('fruiting', 'fruiting,fruit,fruits,fruity,berries,laden,ripe,harvest', 'hung with fruit', { p: 3, g: { fruit: 0.85, ripeness: 0.85, stage: 0.5, fruitSize: 1.3 }, near: 'fruit berry', not: 'barren' })
def('barren', 'fruitless', 'no fruit', { p: 3, g: { fruit: 0 } })
def('blooming', 'blooming,flowering,blossoming,in bloom,in flower,in blossom,blossom,blossoms', 'in full flower', { p: 2, season: 1, g: { stage: 0.42 }, s: { tipSize: 0.8, tipCount: 1 }, near: 'blossom bloom flower' })
def('spring', 'spring,springtime,fresh', 'at its fresh new growth', { p: 2, season: 0 })
def('summer', 'summer,summery,summertime', 'at the height of the year', { p: 2, season: 1, pal: ['Mango shade', 'Coral noon', 'Hot spring'] })
def('autumn', 'autumn,autumnal,fall leaves,leaf fall,falling leaves,october,shedding', 'turning, and dropping its leaves', { p: 3, season: 2, g: { fall: 0.85 }, near: 'maple autumn', pal: ['Copper dusk', 'Mango shade', 'Kelp forge'] })
def('winter', 'winter,wintertime,christmas,december', 'asleep under frost', { p: 3, season: 3, g: { frost: 0.6 }, near: 'pine fir spruce', pal: ['Glacier vein', 'Pearl moth'] })
def('spores', 'spore,spores,sporing,dusty with spores,pollen', 'letting its spores go', { p: 2, season: 2, near: 'spore puffball' })

// Size. A step is roughly a doubling; the family decides what it can do.
def('minute', 'minuscule,microscopic,miniature,teeny,itty bitty,tiny,wee,mini,ground hugging', 'tiny', { p: 3, size: -2, not: 'plainsize' })
def('small', 'small,little,short,petite,dwarf,compact,bonsai,smaller,shorter,pocket sized,houseplant,potted', 'small', { p: 3, size: -1, not: 'plainsize' })
def('tall', 'tall,big,large,high,lofty,bigger,taller,larger,long,grand', 'tall', { p: 3, size: 1, not: 'small' })
def('huge', 'huge,giant,enormous,massive,towering,immense,vast', 'huge', { p: 3, size: 2, not: 'plainsize' })
def('colossal', 'gigantic,colossal,titanic,titan,gargantuan,skyscraping,monumental,biggest,tallest,largest', 'as big as its kind goes, and then some', { p: 3, size: 3, not: 'plainsize' })
def('plainsize', 'medium,medium sized,normal sized,average', 'an ordinary size', { p: 2, size: 0 })

// What it loves and hates. Written in full because the two are not simple opposites.
def('lovesun', '~love light', 'open to the sky and quick to brighten', { p: 2, g: { flash: 1, shy: -0.4, run: 0.7 }, s: { droop: -0.7, spread: 0.6 }, hab: { dryland: 1.2, meadow: 1.2, sky: 1 }, near: 'sunflower sun', pal: ['Mango shade', 'Sulphur vent', 'Coral noon'] })
def('hatesun', '~hate light,shade loving,light hating,light shy,photophobic', 'a plant of the dark, that goes out when touched', { p: 2, g: { flash: -1, shut: 0.6, sense: 0.9 }, s: { droop: 0.4 }, hab: { rot: 2, mire: 0.6 }, near: 'night shade cave', pal: ['Void bloom', 'Night orchid', 'Deep lagoon'] })
def('hatewater', '~hate water', 'a plant that keeps dry', { p: 2, g: { wet: 0 }, hab: { dryland: 3 }, near: 'cactus succulent desert' })
def('lovewater', '~love water', 'a plant that wants its feet wet', { p: 2, g: { wet: 0.7 }, hab: { mire: 3, reef: 1 }, near: 'lotus mangrove willow bog' })

// Love or hate + thing -> concept
const LOVE = { light: 'lovesun', sun: 'lovesun', sunlight: 'lovesun', sunshine: 'lovesun', day: 'lovesun', daylight: 'lovesun', summer: 'lovesun', dark: 'hatesun', darkness: 'hatesun', shade: 'hatesun', night: 'hatesun', shadows: 'hatesun', water: 'lovewater', rain: 'lovewater', cold: 'icy', winter: 'icy', snow: 'icy', ice: 'icy', heat: 'fiery', fire: 'fiery', warmth: 'fiery', people: 'gentle', humans: 'gentle', touch: 'gentle', children: 'gentle', company: 'gentle', visitors: 'gentle', cuddles: 'gentle', hugs: 'gentle', music: 'musical', wind: 'skies', death: 'rotten', blood: 'hunting', meat: 'hunting', flesh: 'hunting', insects: 'hunting', flies: 'hunting', bugs: 'hunting', animals: 'hunting' }
const HATE = { light: 'hatesun', sun: 'hatesun', sunlight: 'hatesun', sunshine: 'hatesun', day: 'hatesun', daylight: 'hatesun', summer: 'icy', dark: 'lovesun', darkness: 'lovesun', shade: 'lovesun', night: 'lovesun', shadows: 'lovesun', water: 'hatewater', rain: 'hatewater', cold: 'fiery', winter: 'fiery', snow: 'fiery', ice: 'fiery', heat: 'icy', fire: 'icy', warmth: 'icy', people: 'timid', humans: 'timid', touch: 'timid', children: 'timid', company: 'timid', visitors: 'timid', cuddles: 'timid', hugs: 'timid', everyone: 'angry', everything: 'angry', you: 'angry', me: 'angry', noise: 'calm', wind: 'upright', music: 'slow' }
const LOVES = /^(loves?|likes|enjoys?|adores?|needs?|wants?|craves?|drinks?|seeks?|eats?|feeds|loving|worships)$/, HATES = /^(hates?|fears?|avoids?|dislikes?|shuns?|loathes?|hating|fearing|avoiding|despises?|flees|hides)$/

// Sizes borrowed from things, in metres: "as tall as a house", "the size of a cat".
const THINGS = { ant: 0.15, thumb: 0.15, finger: 0.15, mouse: 0.18, hand: 0.2, fist: 0.2, cup: 0.2, shoe: 0.25, cat: 0.35, football: 0.3, knee: 0.5, dog: 0.7, chair: 0.9, table: 0.9, child: 1.2, waist: 1, person: 1.75, man: 1.75, woman: 1.75, human: 1.75, me: 1.75, door: 2, car: 1.6, horse: 2.2, bus: 3.5, elephant: 3.5, giraffe: 5.5, house: 8, whale: 12, dinosaur: 12, church: 18, castle: 20, building: 20, tower: 28, mountain: 34, skyscraper: 36, cathedral: 34 }
const UNIT = { m: 1, metre: 1, metres: 1, meter: 1, meters: 1, cm: 0.01, centimetre: 0.01, centimetres: 0.01, centimeters: 0.01, mm: 0.001, ft: 0.3048, foot: 0.3048, feet: 0.3048, inch: 0.0254, inches: 0.0254, storey: 3, storeys: 3, stories: 3, story: 3 }
const NUMBER = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, half: 0.5 }

// Colours. Those that are also plants are colours unless they stand where a plant's name would.
const COLOURS = {
  red: '#d92a2a', crimson: '#b3122e', scarlet: '#ee2f1c', ruby: '#c0123f', maroon: '#6e1423', burgundy: '#6b1230', pink: '#ff82b4', magenta: '#e8279e', fuchsia: '#e52bb5', purple: '#8433cf', violet: '#7a3cf0', indigo: '#3b2bb5', lavender: '#b7a1ee', lilac: '#c9a2e6', mauve: '#b784c0', plum: '#7c2f6e',
  blue: '#2a6cf0', navy: '#16265f', azure: '#2f9bf5', cobalt: '#1546c0', sapphire: '#1450c8', cyan: '#2ad4ea', teal: '#138a8a', turquoise: '#33cdbf', aqua: '#4fe0dc', green: '#3aa63a', emerald: '#0f9d58', lime: '#a6e22b', olive: '#7f8a2c', mint: '#a5edc9', jade: '#2f9b74', yellow: '#f6d32a', gold: '#e6ac25', golden: '#e6ac25', amber: '#f39a1e', honey: '#e8a02c', orange: '#f5781d', peach: '#ffb58c', apricot: '#ffac6b', salmon: '#ff8c78', rust: '#a8461d', bronze: '#a5692f', copper: '#bf6a3c', brown: '#74492a', chocolate: '#4f2c1a', tan: '#c49a6c', beige: '#dccbaa', cream: '#f5ead0', ivory: '#f3ecdc', white: '#f6f6fa', snowwhite: '#ffffff', silver: '#c3c9d4', grey: '#838995', gray: '#838995', charcoal: '#33363f', black: '#0c0c12', ebony: '#121014', 'blood red': '#8f0d18', 'sky blue': '#7cc4fa', 'electric blue': '#1f7bff', 'hot pink': '#ff3d9a', 'lime green': '#93dc22', 'dark red': '#7a0f18', 'dark blue': '#14286e', 'dark green': '#14532d', 'dark purple': '#431a78', 'light blue': '#a5d4fb', 'pale blue': '#bcdcf5', 'pale pink': '#ffd0de', 'light green': '#a9e29a', 'pale green': '#c4ecc0', 'pale yellow': '#fbf0a8', 'coral pink': '#ff8674', 'rose pink': '#f4728f', 'rose gold': '#dba08e',
}
const ALSO_PLANTS = new Set(['orange', 'peach', 'apricot', 'plum', 'olive', 'lime', 'lavender', 'lilac', 'violet', 'mint', 'indigo', 'fuchsia'])
const METALS = new Set(['gold', 'golden', 'silver', 'bronze', 'copper'])
const PART = { stem: 'body', stems: 'body', trunk: 'body', trunks: 'body', bark: 'body', wood: 'body', branches: 'body', branch: 'body', stalk: 'body', stalks: 'body', body: 'body', skin: 'body', limbs: 'body', roots: 'body', flower: 'head', flowers: 'head', petal: 'head', petals: 'head', bloom: 'head', blooms: 'head', blossom: 'head', blossoms: 'head', head: 'head', heads: 'head', crown: 'head', crowns: 'head', tips: 'head', cap: 'head', caps: 'head', leaf: 'head', leaves: 'head', foliage: 'head', needles: 'head', fronds: 'head', fruit: 'head', fruits: 'head', berries: 'head', spines: 'head', thorns: 'head', eyes: 'head', bells: 'head', trumpets: 'head', lanterns: 'glow', light: 'glow', lights: 'glow', glow: 'glow', glowing: 'glow', veins: 'glow', sparks: 'glow', flames: 'glow', heart: 'glow', lamp: 'glow', lamps: 'glow' }

const VERY = { very: 1.45, really: 1.4, extremely: 1.7, super: 1.6, incredibly: 1.6, so: 1.3, terribly: 1.5, deeply: 1.4, intensely: 1.6, totally: 1.5, completely: 1.5, ridiculously: 1.8, too: 1.4, insanely: 1.7, most: 1.4, extra: 1.4, much: 1.3, mostly: 1.1 }
const SLIGHTLY = { slightly: 0.45, 'a bit': 0.45, 'a little': 0.45, 'a touch': 0.4, somewhat: 0.55, quite: 0.85, fairly: 0.75, rather: 0.8, 'kind of': 0.55, 'sort of': 0.55, barely: 0.25, faintly: 0.4, 'a tiny bit': 0.3, mildly: 0.4, partly: 0.5, half: 0.55, subtly: 0.4 }
const DENY = new Set(['not', 'no', 'without', 'never', 'isnt', 'arent', 'doesnt', 'dont', 'didnt', 'wont', 'cannot', 'cant', 'nor', 'lacking', 'neither', 'hardly', 'nothing'])
// Words that carry no picture of their own. They are passed over in silence; everything else that is not understood is reported.
const IDLE = new Set(('a an the of on in at to into for from by as is are was be been being it its itself that this these those which who whose what where when while and or then than also just some any one ones i im me my we you your want wants wanted would like likes looks looking look looked something somewhere thing things anything kind type sort species plant plants organism creature flora vegetation there here with has have having had grow grows growing grown live lives lived made make makes making out up down over under inside around all every each other another please give show find create generate can could should will may might do does did get gets gotten got if so such more less lot lots lots many few several about near next beside through across against along between bit little really were they them their he she his her him us our same only even still yet ever always often sometimes seems feel feels feeling felt shaped shape style looking covered full filled coloured colored colour color colours part parts own comes come came goes go going where whats id lets let see seen tries trying turn turns starts how because until toward towards away off back upon onto within very much most too').split(' '))

// ---- words, and where the families use them -------------------------------------------------------------------------------------
const clean = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`]/g, '')
const ODD = { fungi: 'fungus', cacti: 'cactus', leaves: 'leaf', teeth: 'tooth', feet: 'foot', mice: 'mouse', mosses: 'moss', grasses: 'grass', irises: 'iris', lotuses: 'lotus', tomatoes: 'tomato', potatoes: 'potato', wolves: 'wolf', shelves: 'shelf', succulents: 'succulent', octopuses: 'octopus', toadstool: 'mushroom', toadstools: 'mushroom', seaweed: 'kelp', seaweeds: 'kelp', christmas: 'fir', blossoms: 'blossom', jellyfishes: 'jellyfish', mold: 'mould', molds: 'mould', flytraps: 'flytrap', cobwebs: 'web', spiderweb: 'web' }
const root = w => {
  if (ODD[w]) return ODD[w]
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 4 && /(ch|sh|ss|x|z)es$/.test(w)) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1)
  return w
}
const wordsOf = s => clean(s).split(/[^a-z0-9]+/).filter(Boolean).map(root)
const GROUPY = new Set('tree shrub bush flower bloom fungus coral grass moss fern vine herb weed vegetable fruit succulent'.split(' ')) // a whole group is as good an answer to these as its best-known member
const DULL = new Set([...IDLE, 'tree', 'nothing', 'earth', 'family'].map(root)); for (const w of ['tree']) DULL.delete(w)
/** A family's words with how much each says about it: its Earth cousin and name most, its long description least. */
let INDEX = null
function index() {
  if (INDEX && INDEX.size === FAMILIES.size) return INDEX.map
  const map = new Map(), pairs = new Set(), groups = new Map([...EARTH_GROUPS, ...ALIEN_GROUPS].map(g => [g.id, g]))
  for (const f of FAMILIES.values()) {
    const bag = new Map(), put = (text, w, from) => { if (w > 0.45 && from !== 'noun') for (const bit of clean(text).split(/[^a-z ]+| and | or /)) { const ws = wordsOf(bit); for (let i = 1; i < ws.length; i++) pairs.add(ws[i - 1] + ' ' + ws[i]) } for (const t of wordsOf(text)) if (!DULL.has(t) && t.length > 1 && (bag.get(t)?.w ?? 0) < (GROUPY.has(t) && from.startsWith('group') ? w = 0.8 : w)) bag.set(t, { w, from }) }, tagged = new Set()
    put(f.about, 0.24, 'about')
    for (const id of FAMILY_TAGS[f.id] ?? []) {
      const s = LEAF_SUBTYPES.get(id); if (!s) continue
      const n = s.node ?? s, g = groups.get(s.group?.id)
      if (g) { put([g.id, g.short, ...(g.keywords ?? [])].join(', '), 0.42, 'group:' + g.name) }
      put(n.examples?.join(', '), 0.46, 'tag:' + n.name); put((n.keywords ?? []).join(', ') + ', ' + n.name, 0.62, 'tag:' + n.name); for (const t of wordsOf(n.name)) tagged.add(t)
    }
    put((f.nouns ?? []).join(' '), 0.5, 'noun')
    // "nothing: ..." still says what it is like, but a plant that is really a fern on Earth is more of a fern than one that is not.
    const lone = /^nothing/.test(clean(f.echo)), echo = clean(f.echo).replace(/^nothing[^:(]*[:(]?/, ''), first = echo.split(/,| and | or |\(/)[0], head = wordsOf(first).at(-1)
    if (lone) { bag.set('nothing', { w: 0.8, from: 'echo' }); put(echo, 0.55, 'echo') } else { put(echo, 0.78, 'echo'); put(first, 0.86, 'echo'); put(head, wordsOf(first).length < 3 ? 1 : 0.94, 'echo') }
    // Compounds in a name count as their halves too: Glassbells are bells.
    put(f.name.replace(/([a-z])([A-Z])/g, '$1 $2'), 0.7, 'name')
    for (const [t, e] of bag) if (GROUPY.has(t)) e.w = Math.min(e.w, 0.95); else if (t === head && wordsOf(first).length === 1 && !lone) e.w = 1.12; else if (tagged.has(t) && e.w > 0.62) e.w = Math.min(1.12, e.w + 0.12) // named twice over: a screw pine is no pine
    map.set(f.id, bag)
  }
  const seen = new Map(); for (const bag of map.values()) for (const [w, e] of bag) { const s = seen.get(w) ?? { n: 0, best: 0 }; s.n++; s.best = Math.max(s.best, e.w); seen.set(w, s) }
  INDEX = { map, seen, pairs, size: FAMILIES.size }
  return map
}

const near1 = (a, b) => { // one letter wrong, missing, added or swapped
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b
  let i = 0; while (i < a.length && a[i] === b[i]) i++
  let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y-- }
  return x - i <= 0 && y - i <= 0 || (x - i === 1 && y - i === 1 && a[i] === b[y] && a[x] === b[i])
}
function mend(w) {
  if (w.length < 5) return null
  const known = [...LEX.keys(), ...Object.keys(COLOURS), ...Object.keys(PART), ...[...INDEX.seen].filter(([, s]) => s.best >= 0.5).map(([k]) => k)]
  let best = null; for (const k of known) if (k[0] === w[0] && !k.includes(' ') && near1(w, k)) { best = k; break }
  return best
}

// ---- reading ------------------------------------------------------------------------------------------------------------------
/** Read a sentence: what it asks for, in order, and what was not understood. */
export function readDescription(text) {
  index()
  const heard = [], unknown = [], colours = [], mended = [], ask = { height: null, base: null, pair: null, night: false, seasons: null, fruit: null }
  const src = clean(text).replace(/\bbonsais?\b/g, 'small old tree').replace(/\bchristmas tree/g, 'snowy pine').replace(/\bn[o']?t\b/g, 'not').replace(/(\d+(?:\.\d+)?)\s*(m|cm|mm|ft|metres?|meters?|feet|foot|inch(?:es)?|centimetres?|storeys?|stories)\b/g, '$1 $2').replace(/[-/]/g, ' ').replace(/([,;:.!?()]+)(\s|$)/g, ' , ')
  const w = src.split(/\s+/).filter(Boolean)
  let k = 1, no = false, open = false, last = null, link = null, but = false
  const reset = () => { k = 1; no = false; open = false }
  const phrase = (i, map) => { for (let n = Math.min(4, w.length - i); n > 0; n--) { const p = w.slice(i, i + n).join(' '); if (map.has ? map.has(p) : Object.hasOwn(map, p)) return [p, n] } return null }
  const wet = (id, said) => { let c = CONCEPTS[id], deny = no, amount = k; if (deny && c.not) { c = CONCEPTS[c.not]; deny = false; amount = Math.min(1, amount) } return { said, id: c.id, as: c.as, k: amount, deny, but } }
  const add = e => { const old = heard.findIndex(h => h.id === e.id && !h.noun && !e.noun); if (old >= 0) heard.splice(old, 1); heard.push(e); last = e; k = 1; open = no; }
  const said = (i, n) => (no ? 'not ' : '') + w.slice(i, i + n).join(' ')

  for (let i = 0; i < w.length; i++) {
    const t = w[i]
    if (t === ',') { reset(); continue }
    if (t === 'but' || t === 'except' || t === 'though' || t === 'although') { reset(); but = true; continue }
    if (DENY.has(t)) { no = true; k = 1; continue }
    if (t === 'and' || t === 'with' || t === 'that' || t === 'which') { if (open) reset(); if (t === 'with') link = 'with'; continue }
    if (/^(crossed|cross|crossbreed|hybrid|mix|mixed|mixture|blend|mashup|meets|x|combined|spliced|bred|half|married)$/.test(t) && !(t === 'cross' && w[i + 1] !== 'between' && w[i + 1] !== 'of' && w[i + 1] !== 'with')) { link = 'cross'; if (t !== 'half') continue }
    // Sizes in numbers, and sizes borrowed from things.
    const num = /^\d+(\.\d+)?$/.test(t) ? +t : Object.hasOwn(NUMBER, t) ? NUMBER[t] : null
    if (num !== null && Object.hasOwn(UNIT, w[i + 1] ?? '')) { ask.height = num * UNIT[w[i + 1]]; heard.push({ said: `${t} ${w[i + 1]}`, as: `${+ask.height.toFixed(2)} m tall`, size: true, k: 1 }); i++; if (/^(tall|high|long|wide)$/.test(w[i + 1] ?? '')) i++; reset(); continue }
    if (/^(size|tall|big|high|large|bigger|taller|small|smaller|height)$/.test(t)) {
      const m = /^(of|as|than|like)( the size of)?( an?| the| my)? (\w+)( (high|tall))?/.exec(w.slice(i + 1, i + 8).join(' '))
      if (m && Object.hasOwn(THINGS, root(m[4]))) { const f = /er$/.test(t) ? t === 'smaller' ? 0.6 : 1.5 : 1; ask.height = THINGS[root(m[4])] * f * (no ? 0.6 : 1); heard.push({ said: `${t} ${m[0]}`, as: `about ${+ask.height.toFixed(1)} m`, size: true, k: 1 }); i += m[0].split(' ').length; reset(); continue }
    }
    if (Object.hasOwn(THINGS, t) && /^(high|tall|sized)$/.test(w[i + 1] ?? '')) { ask.height = THINGS[t]; heard.push({ said: `${t} ${w[i + 1]}`, as: `about ${THINGS[t]} m`, size: true, k: 1 }); i++; reset(); continue }
    // How much.
    const sl = phrase(i, SLIGHTLY); if (sl && !(sl[0] === 'half' && link === 'cross')) { k = SLIGHTLY[sl[0]]; i += sl[1] - 1; continue }
    if (Object.hasOwn(VERY, t)) { k = VERY[t]; if (no) { no = false; k = 0.35 } continue }
    // What it loves and hates.
    if ((LOVES.test(t) || HATES.test(t)) && t !== 'likes' || t === 'likes' && w[i + 1]) {
      let j = i + 1; while (['the', 'to', 'be', 'of', 'being', 'from', 'on', 'its', 'too', 'all', 'bright', 'strong', 'direct', 'in'].includes(w[j])) j++
      const hate = HATES.test(t) !== no, id = (hate ? HATE : LOVE)[w[j]] ?? (hate ? HATE : LOVE)[w[j + 1]]
      if (id) { const n = (hate ? HATE : LOVE)[w[j]] ? j : j + 1; no = false; add({ ...wet(id, w.slice(i, n + 1).join(' ')) }); i = n; reset(); continue }
      if (HATES.test(t) || !IDLE.has(t)) { if (!phrase(i, LEX)) { unknown.push(t); continue } }
    }
    // Colours, and what is that colour.
    const lx = phrase(i, LEX), col = phrase(i, COLOURS)
    if (col && !(lx && lx[1] > col[1])) {
      const [name, n] = col, next = root(w[i + n] ?? ''), plantNow = ALSO_PLANTS.has(name) && (/^(tree|bush|plant|shrub|herb)$/.test(next) || (!next || next === ',' ) && /^(an?|the|like)$/.test(w[i - 1] ?? ''))
      if (!plantNow) {
        let part = PART[w[i + n]] ?? null, skip = 0; if (!part && /^(glowing|leaved|flowered|barked)$/.test(w[i + n] ?? '')) part = w[i + n] === 'glowing' ? 'glow' : w[i + n] === 'barked' ? 'body' : 'head'
        if (!part && w[i + n] === 'and' && Object.hasOwn(COLOURS, w[i + n + 1] ?? '')) part = PART[w[i + n + 2]] ?? null
        if (part && (w[i + n] !== 'glowing') && !LEX.has(w[i + n])) skip = 1
        if (!part && last?.id === 'glowing' && !no && /^(glowing|glow|glows|lit)$/.test(w[i - 1] ?? '')) part = 'glow'
        const tone = /^(dark|deep)$/.test(w[i - 1] ?? '') ? -1 : /^(light|pale|soft)$/.test(w[i - 1] ?? '') ? 1 : 0
        if (tone && last && /^(dark|pale)$/.test(last.id)) heard.pop()
        colours.push({ name, hex: COLOURS[name], part, no, tone })
        heard.push({ said: said(i, n) + (skip ? ' ' + w[i + n] : ''), as: no ? `no ${name}` : `${name} ${{ body: 'stems', head: 'heads and leaves', glow: 'light' }[part] ?? 'colours'}`, colour: true, k: 1 })
        if (!no && /^(flowers?|petals?|blooms?|blossoms?)$/.test(w[i + n] ?? '')) heard.push({ ...wet('blooming', 'flowers'), k: 0.7, quiet: true })
        if (METALS.has(name) && !part && !no) heard.push({ ...wet('metal', name), k: 0.6, quiet: true })
        i += n - 1 + skip; open = no; k = 1; continue
      }
    }
    // The dictionary, longest phrase first; a plant's own name wins over a word for how things look ("a black hole", "spider lily").
    const two = w[i + 1] && w[i + 1] !== ',' ? [root(t), root(w[i + 1])] : null
    if (lx && lx[1] > 1) { add(wet(LEX.get(lx[0]), said(i, lx[1]))); i += lx[1] - 1; continue }
    const isIdle = IDLE.has(t) && !lx
    const pairN = two && !isIdle && !IDLE.has(w[i + 1]) && twoWord(two)
    if (pairN) { if (lx && lx[0] === t && LEX.get(t) !== 'fleshy') add(wet(LEX.get(t), t)); noun({ said: said(i, 2), words: two, both: true }); i++; continue }
    if (lx && !(t === 'full' && w[i + 1] === 'of')) { add(wet(LEX.get(t), said(i, 1))); continue }
    if (t === 'full') continue
    if (isIdle || num !== null) continue
    if (FRUIT_KINDS.includes(root(t)) && /^(with|bearing|growing|grows|of|full|and)$/.test(w[i - 1] ?? '')) { ask.fruit = no ? null : root(t); add({ ...wet('fruiting', said(i, 1)), as: no ? 'no fruit' : `hung with ${root(t)}-like fruit` }); if (!no) continue; continue }
    if (LEX.has(root(t))) { add(wet(LEX.get(root(t)), said(i, 1))); continue }
    if (/^(stems?|trunks?|bark|branch(es)?|stalks?|petals?|foliage|limbs?|body|skin|tips?|heads?)$/.test(t)) { last = null; k = 1; continue } // nothing is asked of a stalk by naming it
    const s = INDEX.seen.get(root(t))
    if (s && (s.best >= 0.4 || s.n < 40)) { noun({ said: said(i, 1), words: [root(t)] }); continue }
    if (PART[t]) { last = null; k = 1; continue } // "bark", "petals": nothing is asked of them here
    // Made-up plant names: frostlamp, emberbrush.
    const made = t.length > 5 ? parseName(t) : null
    if (made && !made.unknown.length && (made.prefixes.length || made.suffix) && !no) { heard.push({ said: t, as: made.prefixes.map(p => PREFIXES[p].about).join('; ') || `built like a ${made.suffix}`, made: t, k }); k = 1; continue }
    const fix = mend(t) ?? mend(root(t))
    if (fix && fix !== t) { w[i] = fix; i--; mended.push([t, fix]); continue }
    unknown.push(t)
  }
  function twoWord([a, b]) { return !Object.hasOwn(COLOURS, a) && INDEX.pairs.has(a + ' ' + b) }
  function noun(e) {
    const strong = e.words.every(x => (INDEX.seen.get(x)?.best ?? 0) >= 0.6)
    const h = { ...e, noun: true, k, deny: no, but, link, strong, as: no ? 'kept out' : strong ? 'a kind of plant' : 'found in what the families say about themselves' }
    heard.push(h); last = h; link = null; k = 1; open = no
  }
  ask.seasons = heard.filter(h => !h.quiet && !h.deny).map(h => CONCEPTS[h.id]?.season).find(x => x !== undefined) ?? null
  ask.night = heard.some(h => CONCEPTS[h.id]?.night && !h.deny)
  return { text: String(text), heard, unknown, colours, ask, mended }
}

// Families that keep most of their own colours whatever palette they are given (measured: the same plant in a red and in a blue palette).
const OWN_COLOURS = new Set('abyskullcup basaltpipe burntpipe burstshell chromebloom cosbasaltchimney cosescherstair cosmagmavent endlessstair geyserhorn gyroidsponge hosttower kinacaipalm kinamericansycamore kinamericantuliptree kinandeanpolylepis kinappletree kinargantree kinatlascedar kinbaldcypress kinblackspruce kinbluepaloverde kinbluespruce kincaliforniafanpalm kinchileanfirebush kinchileanwinepalm kincoastredwood kincorkoak kincubanroyalpalm kindatepalm kindeodarcedar kindouglasfir kindoumpalm kineasternredbud kineuropeanbeech kinfevertree kinflattopacacia kinghaftree kinginkgo kingoldenash kingoldenchaintree kingoldentrumpettree kingrandidiersbaobab kinguanacaste kinhimalayanrhododendron kinindianbanyan kinitaliancypress kinjacaranda kinjackpine kinjoshuatree kinkapok kinkauri kinlengabeech kinlombardy kinmediterraneanolive kinmexicanweepingpine kinmonkeypuzzle kinmontereycypress kinmoretonbayfig kinmountainbirch kinnorfolkislandpine kinnorthernredoak kinparanapine kinpohutukawa kinquivertree kinrainboweucalyptus kinredmangrove kinscotspine kinsilverbirch kinsnowgum kinsugarmaple kinsweetorange kinswissstonepine kintamarack kintravellerstree kinweepingwillow kinwindmillpalm lavagate lavaspine lichensun magmalily obsidianfrond pumiceball quickdrop ruinvine sfmandalalichen shatterfern surbelfry surmercury surpipeorgan surterrace'.split(' '))

// ---- choosing the families ----------------------------------------------------------------------------------------------------
/** How far a family is one of these by nature, 0..1, from its own words. */
const natural = (bag, near) => { let best = 0, sum = 0; for (const x of near) { const h = bag.get(x); if (!h) continue; const rare = clamp(1.25 - Math.log(1 + INDEX.seen.get(x).n) / 8, 0.5, 1), v = h.w * rare; sum += v; best = Math.max(best, v) } return clamp(best * 0.75 + sum * 0.2) }
const nearOf = c => c.words ??= (c.near ?? '').split(' ').filter(Boolean).map(root), antiOf = c => c.unlike ??= (c.anti ?? '').split(' ').filter(Boolean).map(root)

function scoreFamily(f, bag, read, wantHeight) {
  let s = 0; const hits = []
  for (const h of read.heard) {
    if (h.size || h.colour || h.made) continue
    if (h.noun) {
      const ws = h.words.map(x => bag.get(x)), w = ws.every(Boolean) ? ws.reduce((a, x) => a + x.w, 0) / ws.length : 0
      s += h.deny ? (w >= 0.4 ? -14 * w : 0) : w * (h.strong ? 11 : 6) * (h.but ? 0.8 : 1) * (h.link ? 0.8 : 1)
      if (w && !h.deny) hits.push({ h, w, from: ws[0].from }); continue
    }
    const c = CONCEPTS[h.id], own = Math.max(0, ...wordsOf(h.said).map(x => bag.get(x)?.w ?? 0)), n = clamp(natural(bag, nearOf(c)) + own * 0.45), side = h.deny ? -1 : 1, w = (c.p === 1 ? 1.6 : 2.6) * (h.quiet ? 0.3 : 1)
    s += side * n * w * Math.min(1.3, h.k)
    const against = c.anti && !h.deny ? natural(bag, antiOf(c)) : 0; s -= against * 3.5
    let place = 0; if (c.hab) { place = c.hab[f.habitat] ?? 0; s += side * place * (c.p > 1 ? 1 : 0.6) * h.k; if (Math.max(...Object.values(c.hab)) >= 2.5 && !place && !h.deny) s -= 1 }
    // A dial the family pins well away from what is asked counts against it: it will not go all the way there.
    let fit = 0, m = 0; for (const [g, want] of Object.entries(c.g ?? {})) { const r = f.genes[g]; if (!r) continue; const span = Math.max(0.25, Math.abs(want) || 1); fit += 1 - clamp(Math.abs(want - clamp(want, r[0], r[1])) / span) - 0.5; m++ }
    if (m && !h.deny) s += fit / m * 1.2
    // Shape can only be asked of a family that has the dial for it.
    if (c.s && !h.deny) { const ks = Object.keys(c.s); s += (ks.filter(x => f.genes[x]).length / ks.length - 0.5) * 1.1 }
    if (n > 0.3 || place >= 2 || against > 0.3) hits.push({ h, w: n, place, against })
  }
  if (read.colours.some(c => !c.no) && OWN_COLOURS.has(f.id)) s -= 3.2
  if (wantHeight) { const [a, b] = f.height, reach = clamp(wantHeight, a * 0.6, b * 1.4); s -= Math.min(6, Math.abs(Math.log2(wantHeight / reach)) * 2.2 + Math.abs(Math.log2(wantHeight / clamp(wantHeight, a, b))) * 0.8) }
  return { s, hits }
}

// ---- turning the dials --------------------------------------------------------------------------------------------------------
const BY_HEIGHT = { '-2': 0.3, '-1': 0.8, 1: 8, 2: 17, 3: 26 }
function sizeStep(read) { let n = 0, any = false; for (const h of read.heard) { const c = CONCEPTS[h.id]; if (c?.size === undefined || h.deny) continue; any = true; n += c.size * (h.k > 1.2 ? 1.5 : h.k < 0.6 ? 0.5 : 1) } return any ? clamp(Math.round(n), -2, 3) : null }

function dress(f, base, read, step, rng) {
  const G = genesOf(f.id ? f : FAMILIES.get(base.family)), want = {}, shape = {}
  for (const h of read.heard) {
    const c = CONCEPTS[h.id]; if (!c) continue
    const k = Math.min(1.7, h.k), w = c.p * (h.but ? 1.5 : 1)
    for (const [g, v] of Object.entries(c.g ?? {})) {
      if (!G[g]) continue
      const rest = ['leafType', 'leafAlien', 'kinHang', 'turingForm', 'train', 'recover', 'fruitKind', 'stage', 'snap'].includes(g), low = g === 'tempo' ? 0.3 : g === 'restless' ? 0.4 : g === 'sharp' || g === 'sense' ? 0.45 : g === 'curl' || g === 'thornLength' || g === 'fruitSize' || g === 'leafScale' ? 1 : 0
      // Denied: back to nothing. A bit: part of the way from an ordinary plant. Very: past the usual mark.
      const to = h.deny ? (rest ? null : v > low ? (G[g].low < 0 ? 0 : G[g].low) : null) : rest ? v : low + (v - low) * (k > 1 ? 1 + (k - 1) * 0.35 : k)
      if (to === null) continue
      const e = want[g] ??= { v: 0, w: 0 }; e.v += to * w * w; e.w += w * w
    }
    for (const [g, v] of Object.entries(c.s ?? {})) { const e = shape[g] ??= { v: 0, w: 0 }; e.v += v * (h.deny ? -0.8 : 1) * Math.min(1.4, k) * w * w; e.w += w * w }
  }
  const genes = { ...base.genes }, turned = new Set()
  for (const [g, e] of Object.entries(want)) {
    const { min, max, low, high, set } = G[g], v = clamp(e.v / e.w, low, high)
    // Inside what the family pins it goes where asked; past that only a third of the way on, so no kind loses its own anatomy.
    const to = !set ? v : v < min ? min + (v - min) * 0.35 : v > max ? max + (v - max) * 0.35 : v
    if (Math.abs(to - (genes[g] ?? 0)) > 0.02) turned.add(g); genes[g] = to
  }
  for (const [g, e] of Object.entries(shape)) {
    if (!G[g]?.set) continue
    const { min, max, low, high } = G[g], v = clamp(e.v / e.w, -1.3, 1.3), mid = (min + max) / 2, half = (max - min) / 2
    let to = mid + clamp(v, -1, 1) * half; if (Math.abs(v) >= 1) to += Math.sign(v) * 0.12 * (v > 0 ? high - max : min - low)
    genes[g] = clamp(to, low, high); turned.add(g)
  }
  const out = { ...base, genes, name: undefined }
  for (const k in genes) genes[k] = round(genes[k])
  if (read.ask.fruit && 'fruitKind' in genes) genes.fruitKind = FRUIT_KINDS.indexOf(read.ask.fruit)
  const sk = read.heard.map(h => !h.deny && CONCEPTS[h.id]?.skin).find(Boolean); if (sk) out.skin = sk
  // Height
  const [a, b] = f.height
  if (read.ask.height) out.height = +clamp(read.ask.height, a * 0.45, b * 1.6).toFixed(2)
  else if (step !== null) out.height = +({ '-2': a * 0.7, '-1': mix(a, b, 0.08), 0: mix(a, b, 0.4), 1: mix(a, b, 0.88), 2: b * 1.2, 3: b * 1.5 }[step]).toFixed(2)
  const pal = paletteFor(read, rng); if (pal) { out.palette = pal; out.hue = typeof pal === 'string' ? Math.round(rng.range(-8, 8)) || 0 : 0 }
  return { genome: out, turned }
}

// ---- colours --------------------------------------------------------------------------------------------------------------------
const lch = h => { const [L, a, b] = lin2lab(hex(h)); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360] }
const at = (L, C, h) => toHex(oklch(clamp(L, 0.02, 0.99), Math.max(0, C), h))
/** Ten colours round the ones that were named: dark at the foot, the named colour where it was asked for, one accent, and a light. */
function mixPalette(cols, rng, moodPal) {
  const tone = c => { const [L, C, h] = lch(c.hex); return [clamp(L + c.tone * 0.14, 0.05, 0.98), C * (c.tone > 0 ? 0.75 : 1), h] }
  const yes = cols.filter(c => !c.no), body0 = yes.find(c => c.part === 'body'), head0 = yes.find(c => c.part === 'head'), glow0 = yes.find(c => c.part === 'glow'), free = yes.filter(c => !c.part)
  const mood = moodPal ? PALETTES[moodPal] : null, h1 = head0 ?? (body0 ? free[0] : free[1] ?? free[0]), b1 = body0 ?? free[0]
  const same = !b1 || !h1 || b1 === h1
  const B = b1 ? tone(b1) : mood ? lch(mood.stem) : h1 ? (([, C, h]) => [0.34, Math.min(0.07, C * 0.5), h + 130])(tone(h1)) : [0.36, 0.05, rng.range(0, 360)]
  const H = h1 ? tone(h1) : mood ? lch(mood.disc) : [clamp(B[0] + 0.32, 0.6, 0.9), B[1] * 0.6 + 0.04, B[2] + rng.pick([40, -40, 150])]
  const grey = H[1] < 0.03, darkBody = B[0] < 0.3, accent = grey ? (B[1] > 0.04 ? B[2] : rng.pick([200, 330, 40])) : H[2] + rng.pick([150, 180, 205])
  const G = glow0 ? tone(glow0) : mood ? lch(mood.glow) : grey ? [0.86, H[0] < 0.4 ? 0.14 : 0.07, accent] : [0.84, Math.max(0.13, H[1]), H[2] + (same ? 18 : 0)]
  const stemL = same ? clamp(B[0] * 0.62, 0.12, 0.72) : clamp(B[0] * 0.92, 0.1, 0.85), hd = H[0] < 0.32
  return {
    base: at(stemL * 0.5, B[1] * 0.6, B[2] - 8), stem: at(stemL, B[1] * (same ? 0.85 : 1), B[2]), top: at(same ? mix(stemL, H[0], 0.45) : Math.min(0.9, stemL + 0.13), B[1], B[2] + 4),
    disc: at(H[0], H[1], H[2]), throat: at(hd ? 0.5 : grey ? 0.34 : H[0] > 0.6 ? 0.36 : 0.86, grey ? 0.05 : 0.11, accent), rim: at(hd ? H[0] + 0.24 : Math.min(0.96, H[0] + 0.13), H[1] * (hd ? 1 : 0.62), H[2] + 8),
    tip: at(hd ? 0.62 : 0.93, hd ? 0.06 : Math.min(0.06, H[1] * 0.45), H[2] + 14), thread: at(hd ? 0.72 : 0.97, 0.022, H[2] + 20), glow: at(Math.max(0.72, G[0]), G[1], G[2]), glow2: at(0.82, darkBody ? 0.12 : 0.15, glow0 ? G[2] + 40 : accent),
  }
}
function paletteFor(read, rng) {
  const votes = {}; for (const h of read.heard) { const c = CONCEPTS[h.id]; if (!c?.pal || h.deny) continue; c.pal.forEach((p, i) => votes[p] = (votes[p] ?? 0) + (1 - i * 0.12) * c.p * h.k) }
  const far = read.colours.filter(c => c.no).map(c => lch(c.hex)), ok = p => far.every(([, , h]) => ['stem', 'top', 'disc', 'rim'].every(k => { const [, C, q] = lch(PALETTES[p][k]); return C < 0.05 || Math.abs((q - h + 540) % 360 - 180) > 38 }))
  let ranked = Object.keys(votes).filter(p => PALETTES[p] && ok(p)).sort((a, b) => votes[b] - votes[a])
  if (!ranked.length && far.length) ranked = Object.keys(PALETTES).filter(ok).sort((a, b) => a < b ? -1 : 1).filter(() => rng.chance(0.5)).slice(0, 3)
  const top = ranked.length ? ranked[Math.min(ranked.length - 1, rng.weighted({ 0: 5, 1: 3, 2: 2 }) | 0)] : null
  if (read.colours.some(c => !c.no)) return mixPalette(read.colours, rng, top)
  return top
}

// ---- the answer -----------------------------------------------------------------------------------------------------------------
const FROM = { echo: f => `on Earth it answers to ${f.echo}`, name: f => `it is in the name, ${f.name}`, noun: f => `it is one of the words for ${f.name}`, about: f => `the word is in what is written about ${f.name}` }
/**
 * describe('a sad glowing willow that hates light') -> { text, heard, unknown, mended, season, night, matches: [{ genome, score, why, but, family }] }
 * heard: each word understood and what it was taken to mean. unknown: words that did nothing. mended: [typed, taken for].
 * matches: best first. why and but are plain sentences: what of the description this plant is, and what it cannot be.
 * season (0..3) and night are hints for the scene when the words ask for them; they are not in the genome.
 * seed: another draw of the same words. families: a Set of ids or a test, to keep to some (a world's, say).
 */
export function describe(text, { count = 6, seed = 0, families = null } = {}) {
  const read = readDescription(text), bags = index(), allow = !families ? () => true : typeof families === 'function' ? families : id => families.has(id)
  const heard = read.heard.filter(h => !h.quiet).map(h => ({ said: h.said, as: h.as })), step = sizeStep(read), wantH = read.ask.height ?? (step === null || step === 0 ? null : read.heard.some(h => h.noun && h.strong && !h.deny) ? null : BY_HEIGHT[step])
  const out = { text: read.text, heard, unknown: read.unknown, mended: read.mended, season: read.ask.seasons, night: read.ask.night, matches: [] }
  if (!read.heard.length && !read.colours.length) return out
  const key = wordsOf(text).join(' '), said = new Rng(`describe:${key}:${seed}`)
  const ranked = [...FAMILIES.values()].filter(f => allow(f.id)).map(f => { const r = scoreFamily(f, bags.get(f.id), read, wantH); return { f, ...r, s: r.s + new Rng(`${key}:${seed}:${f.id}`).range(0, 0.7) } }).sort((a, b) => b.s - a.s)

  // Two different plants named: a cross of the two, one's body and the other's heads.
  const nouns = read.heard.filter(h => h.noun && !h.deny && h.strong), plans = []
  const bestFor = (h, not) => ranked.map(r => { const ws = h.words.map(x => bags.get(r.f.id).get(x)?.w ?? 0); return { f: r.f, w: ws.reduce((a, x) => a + x, 0) / ws.length + r.s * 0.004 } }).filter(x => x.f.id !== not && x.w >= 0.5).sort((a, b) => b.w - a.w)
  const two = nouns.length > 1 ? [nouns[0], nouns.find(h => h !== nouns[0] && (h.link || h.but)) ?? nouns[1]] : null
  const both = two && ranked[0].hits.filter(h => h.h.noun && h.w >= 0.6).length > 1
  if (two && (!both || two[1].link)) {
    const As = bestFor(two[0]).slice(0, 3), Bs = bestFor(two[1], As[0]?.f.id).slice(0, 3)
    const n = two[1].link === 'cross' || two[0].link === 'cross' ? 4 : 3
    for (let i = 0; i < n && As.length && Bs.length; i++) { const A = As[Math.floor(i / 2) % As.length].f, B = Bs[i % Bs.length].f, turn = two[1].link === 'cross' && i % 2; if (A.id !== B.id) plans.push({ A: turn ? B : A, B: turn ? A : B, said: two.map(h => h.said) }) }
  }
  // "A tree of eyes": no such family, so the best tree carries the heads of whatever has eyes by nature.
  const wants = !plans.length && nouns.length && read.heard.find(h => CONCEPTS[h.id]?.organ && !h.deny && !ranked.slice(0, 2).some(r => r.hits.some(x => x.h === h && x.w > 0.4)))
  if (wants) { const c = CONCEPTS[wants.id], A = bestFor(nouns[0])[0]?.f, Bs = ranked.map(r => ({ f: r.f, w: natural(bags.get(r.f.id), nearOf(c)) + r.s * 0.004 })).sort((a, b) => b.w - a.w).filter(x => x.f !== A).slice(0, 2); if (A) for (const B of Bs) plans.push({ A, B: B.f, said: [nouns[0].said, wants.said] }) }
  const top = ranked[0]?.s ?? 1, scoreOf = s => round(clamp(s / Math.max(6, top), 0, 1))
  const made = (f, base, rs, extra) => {
    const rng = said.fork(base.seed + ':' + base.family), { genome, turned } = dress(f, base, read, step, rng), g = resolve(genome), why = [], but = []
    if (extra) why.push(extra)
    for (const h of read.heard) {
      if (h.quiet) continue
      const c = CONCEPTS[h.id], hit = rs?.hits.find(x => x.h === h)
      if (h.noun) { if (h.deny) why.push(`${h.said}: kept clear of it`); else if (hit) why.push(`${h.said}: ${hit.from.startsWith('tag:') ? `it is filed under ${hit.from.slice(4)}` : hit.from.startsWith('group:') ? `it is one of the ${hit.from.slice(6).toLowerCase()}` : FROM[hit.from](f)}`); else if (!extra) but.push(`${h.said}: this is not one`) }
      else if (h.size) { const got = g.height; if (Math.abs(Math.log2(got / read.ask.height)) > 0.35) but.push(`${h.said}: this kind stops at ${got} m`); else why.push(`${h.said}: ${got} m`) }
      else if (h.colour) { if (OWN_COLOURS.has(f.id) && !h.as.startsWith('no ')) but.push(`${h.said}: this kind keeps most of its own colours`); else why.push(`${h.said}: ${h.as}`) }
      else if (h.made) why.push(`${h.said}: ${h.as}`)
      else if (h.deny) why.push(`${h.said}: ${Object.keys(c.g ?? {}).length || c.s ? 'turned down' : 'families like that were passed over'}`)
      else {
        const dials = [...Object.keys(c.g ?? {}), ...Object.keys(c.s ?? {})].filter(k => turned.has(k)), own = hit && (hit.w > 0.3 || hit.place >= 2)
        if (c.size !== undefined && !dials.length) why.push(`${h.said}: ${g.height} m, where this kind runs from ${f.height[0]} to ${f.height[1]}`)
        else if (hit?.against > 0.45) but.push(`${h.said}: only partly, its spines are part of its body`)
        else if (own || dials.length) why.push(`${h.said}: ${c.as}${own ? (dials.length ? ', by nature and turned up' : ', by nature') : ''}`)
        else if (c.pal) why.push(`${h.said}: in its colours only`)
        else if (c.season !== undefined) why.push(`${h.said}: ${c.as}, once the season is set`)
        else but.push(c.hab ? `${h.said}: this kind lives elsewhere (${HABITATS[f.habitat] ?? 'a cross of two places'})` : `${h.said}: this kind has no way to be that`)
      }
    }
    return { genome: g, family: g.family, score: scoreOf(rs?.s ?? top * 0.9), why, but }
  }
  const seedFor = f => f.poster && !seed ? f.poster : new Rng(`${key}:${seed}:${f.id}:seed`).int(1, 99999)
  for (const p of plans) {
    if (out.matches.length >= count) break
    const s = new Rng(`${key}:${seed}:${p.A.id}:${p.B.id}`).int(1, 99999), g = splice(p.A.id, p.B.id, s, { slots: { skeleton: 'a', stem: 'a', covering: 'a', organ: 'b', growth: 'b', roots: 'a' }, mode: 'graft', blend: 0.4 })
    out.matches.push(made({ ...FAMILIES.get('chimera'), id: undefined, height: [Math.min(p.A.height[0], p.B.height[0]), Math.max(p.A.height[1], p.B.height[1])].map(h => clamp(h, 0.35, 14)) }, g, null, `${p.said.join(' and ')}: a cross, with the body of ${p.A.name} (${p.A.echo}) and the heads of ${p.B.name} (${p.B.echo})`))
  }
  // A made-up name grows as itself.
  const coined = read.heard.filter(h => h.made); if (coined.length) { const g = speciesFromName(coined[0].made, seed || undefined), m = made({ ...FAMILIES.get('chimera'), id: undefined, height: [0.7, 11] }, g, null, `${coined[0].made}: grown from its name`); m.genome.formula = g.formula; m.score = 1; out.matches.unshift(m) }
  // Another module may know a plant by its exact name (the alien twin of an English oak): its answer comes first, dressed like the rest.
  for (const h of nouns) for (const name of describe.names) { const g = !plans.length && name(h.said, seed), f = g && FAMILIES.get(g.family); if (f && allow(f.id) && !out.matches.some(m => m.family === f.id)) { const r = ranked.find(x => x.f === f); out.matches.unshift({ ...made(f, resolve(g), r), score: 1 }); break } }
  // No more than two of what is really one kind, so a page of answers is a page of different plants.
  const taken = new Map()
  for (const r of ranked) {
    if (out.matches.length >= count) break
    if (out.matches.some(m => m.family === r.f.id)) continue
    const kin = clean(r.f.echo).split(/[(,]/)[0]; if ((taken.get(kin) ?? 0) >= 2) continue; taken.set(kin, (taken.get(kin) ?? 0) + 1)
    out.matches.push(made(r.f, resolve({ family: r.f.id, seed: seedFor(r.f) }), r))
  }
  return out
}
/** Functions (name, seed) => genome | null that know plants by exact name. Push yours. */
describe.names = []
/** Words the dictionary knows, by what they do: for help pages and tests. */
export const describeWords = () => { const o = {}; for (const [w, id] of LEX) if (!w.startsWith('~')) (o[CONCEPTS[id].as] ??= []).push(w); return o }
