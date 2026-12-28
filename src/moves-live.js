// What the families of the living world do by themselves (see moves.js). Each line says it in words, then in numbers.
import { move } from './moves.js'

// ---- Half alive
move('singularityvine', 'The vine winds and unwinds, very slowly, as if each bead pulled at the next.', 0.15, { twist: 0.16, up: 0.7, rate: 0.07 }, { lean: 0.016, up: 1.1, rate: 0.11 })
move('opticstalk', 'The stalks sway in a slow circle and look round; a swallow climbs each.', 0.1, { lean: 0.027, up: 0.35, out: 0.8, rate: 0.13 }, { girth: 0.3, up: 2.4, rate: 0.55, sharp: 0.7 })
move('axonweb', 'A thought crosses it: one short jolt from the middle to the rim, then nothing for a while.', 0.12, { girth: 0.45, swell: 0.012, out: 2.6, rate: 0.42, sharp: 1 }, { swell: 0.035, rate: 0.11 })
move('heartplexus', 'It beats, and the beat runs down every vessel after it.', 0.12, { swell: 0.07, out: 0.5, up: 0.3, rate: 0.85, sharp: 0.85 }, { girth: 0.22, up: -1.6, rate: 0.85, sharp: 0.6 })
move('dendritespire', 'Signals climb it in quick trains and the crown shudders when they arrive.', 0.12, { girth: 0.25, up: 3.2, rate: 1.1, sharp: 0.8 }, { lean: 0.018, up: 0.4, rate: 0.16 })
move('lymphcluster', 'It squeezes itself, ring after ring, from the foot up.', 0.12, { swell: 0.075, up: 1.6, rate: 0.24 }, { lift: 0.008, out: 0.9, rate: 0.17 })
move('ganglionbush', 'Clusters twitch in turn, round and round.', 0.12, { swell: 0.06, round: 3, rate: 0.36, sharp: 0.8 }, { lean: 0.014, up: 0.6, rate: 0.12 })
move('arteryarch', 'A pulse goes up one leg of the arch and down the other.', 0.1, { girth: 0.3, swell: 0.02, round: 1, up: 0.8, rate: 0.62, sharp: 0.7 }, { lift: 0.012, rate: 0.16 })
move('brainmound', 'The folds swell and sink in slow waves from the crown outwards.', 0.18, { lift: 0.03, out: 1.7, rate: 0.17 }, { swell: 0.045, rate: 0.1 })
move('intestinevine', 'Peristalsis: a fat ring climbs it, and another follows.', 0.1, { girth: 0.32, up: 2.3, rate: 0.33, sharp: 0.45 }, { lean: 0.02, up: 1.2, rate: 0.12 })
move('craniumcap', 'The plates part a little along their seams and close, as if it were thinking of hatching.', 0.18, { swell: 0.05, round: 4, rate: 0.14 }, { lift: 0.022, out: 0.8, rate: 0.1 })
move('coswormhole', 'Both chalices turn against each other, slowly.', 0.1, { twist: 0.14, up: 0.9, rate: 0.06 }, { swell: 0.035, up: -1.2, rate: 0.16 })
move('cosnebula', 'It billows, like smoke that has decided to stay.', 0.1, { swell: 0.07, up: 0.9, rate: 0.11 }, { lean: 0.028, up: 1.3, out: 0.7, rate: 0.09 })
move('cosringplanet', 'The rings tip and right themselves on their stem.', 0.1, { lift: 0.035, round: 1, rate: 0.12 }, { lean: 0.018, rate: 0.08 })
move('surbelfry', 'The tower rocks as bells rock a tower, hardly at all, and never stops.', 0.1, { lean: 0.026, up: 0.2, rate: 0.34 }, { twist: 0.035, up: 0.6, rate: 0.17 })
move('surhourglass', 'The glass draws a breath at the top as the bottom lets one go.', 0.08, { swell: 0.07, up: 0.95, rate: 0.13 }, { twist: 0.05, rate: 0.05 })
move('abychrysalis', 'Something in there turns over.', 0.08, { swell: 0.07, up: 1.1, round: 1, rate: 0.19, sharp: 0.75 }, { twist: 0.07, up: 0.5, rate: 0.09 })
move('kinxmobius', 'The band rolls through itself: a wave with no beginning goes round it, once for each side.', 0.1, { lift: 0.022, swell: 0.05, round: 2, rate: 0.17 }, { twist: 0.06, rate: 0.07 })
move('bmironjaw', 'The jaws gape by a finger and close again, one after another.', 0.14, { swell: 0.06, lift: 0.012, round: 2, rate: 0.18, sharp: 0.5 }, { lean: 0.02, up: 0.5, rate: 0.13 })

// ---- Bloom
move('surampoule', 'The ampoules swing on their arms and chime without a sound.', 0.12, { lean: 0.03, out: 1.4, rate: 0.27 }, { twist: 0.06, rate: 0.09 })
move('surtiffany', 'The dome opens like a parasol, a little at a time, and thinks better of it.', 0.4, { swell: 0.06, lift: 0.01, rate: 0.12 }, { twist: 0.08, up: 0.6, rate: 0.07 })
move('surstainedcup', 'The panes open and close round the light.', 0.25, { swell: 0.085, up: 0.35, rate: 0.14 }, { pulse: 0, lift: 0.008, round: 5, rate: 0.3 })
move('kinxrosewindow', 'The window turns a few degrees, waits, and turns back; its stems ease under it.', 0.1, { twist: 0.11, rate: 0.08, sharp: 0.4 }, { swell: 0.06, lift: 0.012, up: 0.5, rate: 0.16 })
move('phylensbloom', 'Its lenses tip in turn, to keep a star in focus that we cannot see.', 0.15, { lift: 0.028, round: 1, rate: 0.16 }, { swell: 0.035, round: 3, rate: 0.23 })

// ---- Canopy
move('russianforest', 'Every tree on the tree sways, and the tree with them, each scale a little later.', 0.15, { lean: 0.034, up: 0.5, rate: 0.12 }, { lean: 0.008, up: 5, out: 5, rate: 0.5 })
move('stranglercage', 'It tightens. You would have to watch for a while.', 0.12, { swell: -0.085, up: 0.7, rate: 0.09 }, { twist: 0.09, up: 0.8, rate: 0.07 })
move('veinumbrella', 'The canopy pumps like a slow bell and the stalk swallows.', 0.3, { lift: 0.028, out: 0.9, rate: 0.17 }, { girth: 0.3, up: 2.2, rate: 0.5, sharp: 0.7 })
move('kinxgothic', 'The vault breathes in, and the stones do not come apart.', 0.12, { swell: 0.05, lift: 0.008, up: 0.25, rate: 0.1 }, { pulse: 0, lift: 0.006, round: 4, rate: 0.21 })
move('kinxbuttress', 'It leans on each buttress in turn.', 0.12, { lean: 0.03, rate: 0.09 }, { swell: 0.04, round: 3, rate: 0.13 })
move('bmbeardmoss', 'The tassels stir along their length long after there was any wind.', 0.1, { lean: 0.03, up: -1.1, out: 0.6, rate: 0.17 }, { swell: 0.03, up: -1.8, rate: 0.23 })
move('bmstaghorn', 'The antlers spread and draw in, tips last.', 0.2, { swell: 0.055, out: 0.7, rate: 0.12 }, { lean: 0.016, up: 0.4, out: 0.8, rate: 0.19 })
move('bmscaletree', 'A tremor climbs the scales to the crown.', 0.1, { girth: 0.16, up: 3, rate: 0.4, sharp: 0.6 }, { lean: 0.03, up: 0.3, rate: 0.08 })

// ---- Dryland
move('pumiceball', 'The stones settle and rise on their stalks, as something hot does.', 0.12, { lift: 0.018, out: 1.3, rate: 0.13 }, { swell: 0.05, up: 0.8, rate: 0.17 })
move('padcactus', 'Water goes up it, pad by pad.', 0.12, { swell: 0.045, up: 1.5, rate: 0.22, sharp: 0.5 }, { lean: 0.024, up: 0.3, rate: 0.08 })
move('marrowtree', 'The lanterns nod, the bones hold still.', 0.35, { lean: 0.03, up: 0.8, out: 0.8, rate: 0.16 }, { lift: 0.009, round: 2, rate: 0.24 })
move('lichenrosette', 'Its frills lift one ring at a time, from the middle out.', 0.08, { lift: 0.026, out: 1.8, rate: 0.13 }, { swell: 0.035, round: 5, rate: 0.09 })
move('frilllichen', 'A ripple runs round the frill, against the clock.', 0.08, { lift: 0.022, round: -4, rate: 0.19 }, { swell: 0.045, rate: 0.1 })
move('kinxcathedral', 'The spires bow to each other, about once in ten seconds.', 0.15, { lean: 0.026, out: 0.9, rate: 0.1 }, { swell: 0.025, up: 0.6, rate: 0.16 })
move('sfprismtree', 'It turns its tips to the light, and the rainbows on the ground turn too.', 0.15, { twist: 0.13, up: 0.35, rate: 0.06 }, { lean: 0.014, out: 0.8, rate: 0.13 })
move('phyferrospire', 'The spikes stand up as the field comes round, and lie down behind it.', 0.05, { swell: 0.09, round: 1, up: 0.5, rate: 0.28 }, { girth: 0.15, up: 3.5, rate: 0.7 })
move('bmwelwitschia', 'Two leaves, a thousand years old, still feel about for more desert.', 0.06, { lift: 0.022, out: 1.2, rate: 0.09 }, { swell: 0.035, round: 2, rate: 0.12 })
move('bmcaudex', 'The belly fills and empties; the crown rides on it.', 0.1, { swell: 0.075, lift: 0.01, up: 0.4, rate: 0.14 }, { lean: 0.018, up: 0.5, rate: 0.1 })
move('bmpricklypear', 'The pads flex like hands in a pocket, each in its turn.', 0.14, { swell: 0.05, round: 2, up: 0.8, rate: 0.17 }, { lean: 0.018, up: 0.6, rate: 0.11 })
move('twinpads', 'The small trees of light in the pads sway, and the pads with them.', 0.14, { lean: 0.028, up: 0.7, out: 0.5, rate: 0.12 }, { swell: 0.02, up: 2, rate: 0.3 })
move('twinforge', 'The scales open on the heat, blow, and close.', 0.18, { swell: 0.07, up: 0.5, rate: 0.23, sharp: 0.55 }, { lift: 0.009, round: 3, rate: 0.12 })

// ---- Kitchen garden
move('candyfloss', 'The threads billow and settle, as light as they are.', 0.2, { swell: 0.065, up: 0.6, rate: 0.15 }, { lean: 0.026, up: 0.9, rate: 0.2 })
move('eggclutch', 'Now and then one of the eggs rocks.', 0.08, { lean: 0.026, round: 3, rate: 0.24, sharp: 0.7 }, { swell: 0.03, rate: 0.12 })
move('icecreamcone', 'The scoops slump by a hair and pull themselves together.', 0.25, { swell: 0.06, lift: -0.012, rate: 0.11 }, { lean: 0.018, up: 0.4, rate: 0.08 })
move('sausagegourd', 'The links fill one after another down the string.', 0.12, { girth: 0.2, up: -1.8, rate: 0.25, sharp: 0.4 }, { lean: 0.026, up: 0.3, rate: 0.17 })
move('doughnutfungus', 'A shiver goes round the rings, and the glaze takes a while to calm.', 0.1, { swell: 0.05, round: 2, rate: 0.18 }, { lean: 0.02, up: 0.8, rate: 0.12 })
move('pretzelroot', 'The knot pulls itself tighter, eases, and pulls again.', 0.12, { swell: -0.06, twist: 0.06, up: 0.4, rate: 0.11 }, { girth: 0.16, up: 1.6, rate: 0.3 })
move('caviargrape', 'The berries tremble, all of them, all the time, waiting to be picked.', 0.15, { lean: 0.006, up: 4, out: 5, rate: 1.3 }, { swell: 0.05, up: 0.5, rate: 0.13 })

// ---- Larder: they lie on a table, and still
move('roefig', 'The eggs in it are nearly ready.', 0.12, { swell: 0.035, round: 2, up: 1, rate: 0.5, sharp: 0.7 }, { lift: 0.008, rate: 0.13 })
move('mazenut', 'It frowns, and thinks on.', 0.12, { swell: 0.03, up: 0.8, rate: 0.12 }, { lift: 0.008, round: 2, rate: 0.17 })
move('tempestkin', 'Thunder: a shudder, some way off, then another.', 0.08, { swell: 0.03, up: 0.4, rate: 0.27, sharp: 1 }, { lean: 0.0035, up: 3, out: 3, rate: 1.7 })
move('argusspud', 'Its eyes blink one after another round the whole of it.', 0.1, { swell: 0.05, round: 3, up: 1.2, rate: 0.33, sharp: 0.7 }, { swell: 0.02, rate: 0.12 })

// ---- Meadow
move('glassgrass', 'The blades lean together and apart, in rows, like something combed.', 0.1, { lean: 0.032, out: 1.1, up: 0.3, rate: 0.19 }, { lean: 0.006, up: 3, rate: 0.7 })
move('vegcabbage', 'It opens a leaf at a time to see what the weather is doing.', 0.08, { swell: 0.055, lift: 0.014, round: 2, rate: 0.12 }, { swell: 0.03, up: 0.8, rate: 0.17 })
move('vegcauliflower', 'The curds rise like dough, in the middle first.', 0.12, { lift: 0.024, out: 1.2, rate: 0.12 }, { swell: 0.045, up: 0.5, rate: 0.15 })
move('vegpumpkin', 'The pumpkins fill, the great leaves tip to make room.', 0.1, { swell: 0.03, lift: 0.028, out: 1.1, rate: 0.13 }, { lean: 0.016, out: 0.9, rate: 0.19 })
move('runnerberry', 'A runner feels ahead, and the tuft behind it follows.', 0.08, { lift: 0.04, out: 1.9, rate: 0.21 }, { lean: 0.05, out: 1, rate: 0.14 })
move('bmadderstongue', 'The spears rise out of their leaves and sink back, as tongues do.', 0.12, { lift: 0.026, out: 0.8, rate: 0.15 }, { lean: 0.02, up: 0.5, rate: 0.11 })
move('bmdillumbel', 'The umbels tilt like dishes, each after its own bee.', 0.2, { lift: 0.022, round: 1, out: 0.5, rate: 0.18 }, { lean: 0.026, up: 0.3, rate: 0.12 })
move('bmsporemint', 'Its whorls turn against one another, storey by storey.', 0.1, { twist: 0.13, up: 1.9, rate: 0.13 }, { lean: 0.018, up: 0.4, rate: 0.16 })

// ---- Mire
move('bronchifern', 'Air goes in at the tips and comes out at the foot. All its sacs fill at once.', 0.12, { swell: 0.09, up: -0.5, rate: 0.19 }, { lift: 0.01, rate: 0.19 })
move('membraneveil', 'Long folds travel along the veil.', 0.06, { lean: 0.034, out: 1.7, up: 0.6, rate: 0.17 }, { swell: 0.03, round: 3, rate: 0.12 })
move('suralembic', 'It comes to the boil, bumps, and simmers.', 0.12, { lift: 0.007, up: 1, rate: 0.75, sharp: 0.7 }, { swell: 0.055, up: 0.5, rate: 0.16 })
move('sursiphonflask', 'One flask fills as the other empties.', 0.1, { swell: 0.05, lift: 0.014, round: 1, rate: 0.13 }, { lean: 0.012, up: 0.7, rate: 0.21 })
move('kinxribbonknot', 'The ribbon creeps through its own knot.', 0.1, { swell: 0.055, round: 3, up: 0.6, rate: 0.14 }, { twist: 0.09, rate: 0.06 })
move('bmhornwort', 'The horns part at the tip and wind about each other.', 0.12, { twist: 0.09, up: 0.9, rate: 0.12 }, { lean: 0.022, up: 0.5, out: 0.9, rate: 0.17 })
move('bmliverwort', 'The small umbrellas nod in a wave that crosses the mat.', 0.1, { lean: 0.03, out: 1.6, rate: 0.2 }, { lift: 0.012, out: 1.6, rate: 0.2 })
move('bmcapmoss', 'The lamps on their wires quiver whenever a drop falls somewhere.', 0.15, { lean: 0.011, up: 0.6, out: 3, rate: 0.9 }, { swell: 0.03, rate: 0.12 })
move('bmcorkscrew', 'The screws turn, and so what went in goes on in.', 0.1, { twist: 0.13, up: 1.6, rate: 0.16 }, { girth: 0.2, up: 2.6, rate: 0.4 })
move('bmfilmyfern', 'One cell thick, it answers the warmth of your hand from across the room.', 0.08, { lift: 0.018, out: 1.3, rate: 0.2 }, { lean: 0.026, up: 0.6, rate: 0.14 })
move('bmsamphire', 'Brine is drawn up joint by joint.', 0.1, { girth: 0.28, up: 2.6, rate: 0.3, sharp: 0.5 }, { lean: 0.03, up: 0.4, rate: 0.12 })

// ---- Reef
move('synapsefan', 'A spark crosses the fan, and the whole of it leans after.', 0.1, { lean: 0.028, up: 0.5, out: 0.4, rate: 0.12 }, { girth: 0.2, up: 3, rate: 0.9, sharp: 0.9 })
move('braincoral', 'The ridges breathe out of step, valley by valley.', 0.18, { lift: 0.022, out: 2.4, round: 1, rate: 0.15 }, { swell: 0.04, rate: 0.09 })
move('lettucecoral', 'The leaves curl to the current and uncurl, outermost first.', 0.08, { swell: 0.055, out: -0.9, up: 0.4, rate: 0.14 }, { lift: 0.014, round: 3, rate: 0.19 })

// ---- Underglow
move('brackets', 'The shelves dip and rise from the lowest up.', 0.12, { lift: 0.014, swell: 0.045, up: 1.3, rate: 0.13 }, { swell: 0.025, round: 3, rate: 0.17 })
move('lichenrock', 'The rock does not move. The crust on it creeps.', 0.12, { swell: 0.02, up: 1.6, out: 1.2, rate: 0.16 }, { lift: 0.016, out: 1.4, rate: 0.1 })
move('netcarpet', 'The whole net pulses towards wherever the food was last.', 0.1, { lift: 0.02, out: 2.2, rate: 0.24 }, { swell: 0.03, out: 1, rate: 0.13 })
move('ringfairy', 'The caps bob in a ring, one after the other, like a dance somebody else can hear.', 0.12, { lift: 0.045, round: 3, rate: 0.32 }, { lean: 0.03, round: 1, rate: 0.16 })
move('myceliumcrown', 'It gropes: slow, blind, many ways at once.', 0.12, { lean: 0.026, up: 0.9, out: 1.3, rate: 0.11 }, { girth: 0.3, up: -2, rate: 0.35, sharp: 0.5 })
move('rootlantern', 'The cage lets the light out and draws it in again.', 0.1, { swell: 0.085, up: 0.5, rate: 0.16 }, { twist: 0.06, up: 0.4, rate: 0.08 })
move('earfungus', 'The ears turn towards you.', 0.08, { twist: 0.07, up: 0.3, rate: 0.09 }, { swell: 0.05, round: 2, rate: 0.15 })
move('gillfan', 'The gills ripple from the hinge outwards.', 0.08, { swell: 0.05, out: 2, rate: 0.24 }, { lift: 0.016, out: 1, rate: 0.13 })
move('ribbongill', 'It swims on the spot.', 0.06, { lean: 0.034, up: 0.8, out: 1.4, rate: 0.23 }, { swell: 0.03, up: 1.4, rate: 0.17 })
move('surretort', 'The necks sway over their cups and something in them comes to a simmer.', 0.12, { lean: 0.024, up: 0.4, out: 0.8, rate: 0.14 }, { swell: 0.05, up: 1.2, rate: 0.3 })
move('surhoneycomb', 'The cells fan themselves, tier by tier, as bees do in a hot June.', 0.1, { swell: 0.05, up: 2, rate: 0.34 }, { twist: 0.04, rate: 0.07 })
move('abycordyceps', 'The antlers grope upwards; what they grew from twitches.', 0.08, { lean: 0.032, up: 0.5, rate: 0.11 }, { swell: 0.05, up: -0.8, rate: 0.4, sharp: 0.95 })
move('abyhuskantler', 'It lowers its antlers and lifts them, as a stag does that has heard something.', 0.1, { lean: 0.036, rate: 0.13, sharp: 0.45 }, { lift: 0.01, out: 0.9, rate: 0.13 })
move('bmbolete', 'The caps swell with the damp and sink on their stalks.', 0.12, { swell: 0.055, lift: 0.014, out: 0.6, rate: 0.12 }, { lean: 0.012, out: 1, rate: 0.17 })
move('bmcupfungus', 'The dew in the cups trembles, and the cups hold still for it.', 0.1, { lean: 0.004, up: 5, out: 6, rate: 1.5 }, { swell: 0.055, up: 0.4, rate: 0.15 })
move('bmrusthorn', 'The horns soften and stand up again, all round the gall.', 0.12, { swell: 0.075, round: 2, up: 0.4, rate: 0.15 }, { lift: 0.008, round: 3, rate: 0.21 })
move('bmmilkcap', 'The funnels tighten and the milk comes.', 0.15, { swell: -0.065, up: 0.4, rate: 0.19, sharp: 0.4 }, { lean: 0.016, out: 0.9, rate: 0.12 })
move('bmelfinsaddle', 'The saddles rock, as if something had just got down from them.', 0.15, { lift: 0.016, round: 1, rate: 0.27 }, { lean: 0.026, up: 0.3, out: 0.7, rate: 0.16 })
move('twinvault', 'It breathes through the crack, and the light comes and goes with it.', 0.1, { swell: 0.07, lift: 0.008, up: 0.3, rate: 0.12 }, { pulse: 0, lift: 0.006, round: 3, rate: 0.19 })
move('waxcathedral', 'It softens in its own heat: the towers lean by a hair and set again.', 0.15, { lean: 0.026, up: 0.4, out: 0.9, rate: 0.07 }, { swell: 0.025, up: -1, rate: 0.12 })

// ---- Sky
move('prismpod', 'It turns to show another face, and turns back.', 0.1, { twist: 0.09, up: 0.2, rate: 0.07 }, { swell: 0.05, round: 4, rate: 0.13 })
move('surkaleidoscope', 'Its panes trade places, or seem to: ring turns against ring.', 0.1, { twist: 0.12, up: 1.5, rate: 0.1 }, { swell: 0.05, up: 1.5, rate: 0.15 })
move('phycatenoid', 'A soap film holds this shape and no other, so it keeps falling back into it.', 0.08, { swell: 0.085, up: 1.2, rate: 0.21 }, { lean: 0.012, up: 0.6, rate: 0.3 })

// ---- Thicket
move('hedgewall', 'A breeze nobody else feels goes along the top of it.', 0.12, { lean: 0.024, out: 1.8, rate: 0.17 }, { swell: 0.028, up: 0.7, rate: 0.1 })
move('kinxgearbush', 'Wound up, it ticks: a small turn, a stop, a small turn.', 0.12, { twist: 0.09, up: 0.25, rate: 0.5, sharp: 0.9 }, { swell: 0.03, round: 6, rate: 0.5 })
move('bmwhiskfern', 'The forks open and shut, wide ones first.', 0.12, { swell: 0.065, up: 0.4, rate: 0.13 }, { lean: 0.018, up: 1, rate: 0.19 })
move('silkloom', 'The hoops work against each other and the threads tighten and give.', 0.12, { twist: 0.12, up: 1, rate: 0.14 }, { swell: 0.04, up: 1.5, rate: 0.2 })
