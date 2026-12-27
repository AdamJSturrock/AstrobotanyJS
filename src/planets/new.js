// Thirty-one more planets, as numbers. The physics (star, heat, gravity, air, what the rock is made of) works on plants the way it does for the
// first eleven. `look` is what a painter would add: this world's own colours, who lives there, and what its plants are made of.
//   body, body2   the two leaf colours · wood: stems · accent, accent2: flowers, rims, throats · glow, glow2: its own light
//   sky, low, ground   the air overhead, the air at the horizon's foot, and the ground
//   lives { habitat: weight } · cast: families that make this world's skyline, commonest first · matter, stuff, finish, lit: as worldOf() returns them
//   light { color, power }   what falls from the sky, when a star's heat alone does not say it (no star, two stars, a black hole's disc)
// Nothing here is read for a planet without a `look`, so the first eleven and every planet made from a seed are as they always were.
export const NEW_PLANETS = {
  // ---- strange suns
  'Twilight ring': {
    seed: 31, surface: 'earth', temperature: 284, gravity: 1.15, starTemperature: 3000, makeup: { Mn: 0.004, Fe: 0.36 }, air: { pressure: 1.4, mix: [{ name: 'N2', share: 0.86 }, { name: 'CO2', share: 0.12 }] },
    look: { body: '#4a0f2b', body2: '#7d1d2c', wood: '#1d1424', accent: '#ff8b3a', accent2: '#ffc27a', glow: '#2fe3c8', glow2: '#ff6a4a', sky: '#8e4a5e', low: '#2b1a3a', ground: '#4b3034', lit: 1.35, light: { color: '#ff9b5e', power: 0.85 },
      lives: { canopy: 3, thicket: 2, meadow: 1.5, dryland: 1, bloom: 1 }, cast: 'oneleaf wingseed fanwood fanleaf inkpalm paddlefire sunwheel sailcap eyebloom bladefan', matter: { wet: 0.2 } },
  },
  'Sunless world': {
    seed: 32, surface: 'rock', temperature: 276, gravity: 1.25, starTemperature: 2500, makeup: { P: 0.006, Fe: 0.34 }, air: { pressure: 60, mix: [{ name: 'H2', share: 0.88 }, { name: 'He', share: 0.1 }] },
    look: { body: '#0d1224', body2: '#1a0f2e', wood: '#07090f', accent: '#ff2fa8', accent2: '#20d6ff', glow: '#28e0ff', glow2: '#ff4fc3', sky: '#05070f', low: '#0b0a18', ground: '#0d0f16', lit: 2, light: { color: '#7fa4ff', power: 0.07 },
      lives: { rot: 4, between: 1.5, thicket: 0.5 }, cast: 'xenohatch furfiberoptic fursilklantern lanternshell rootlantern sfcrystalroot sporecannon foxfirecap lanternhusk alveolisac', matter: { crystal: 0.1 }, finish: { frost: 0, dust: 0, soot: 0.1, ember: 0, gloss: 0.5, pearl: 0.2, salt: 0 } },
  },
  'Double-star meadow': {
    seed: 33, surface: 'earth', temperature: 291, gravity: 0.85, starTemperature: 8200, makeup: { V: 6e-4, S: 0.02 }, air: { pressure: 1.1, mix: [{ name: 'N2', share: 0.77 }, { name: 'O2', share: 0.22 }] },
    look: { body: '#d79a12', body2: '#5b2aa0', wood: '#2f1c57', accent: '#f6d53d', accent2: '#8f5bff', glow: '#ffe27a', glow2: '#b38bff', sky: '#a9a2d8', low: '#6a4f86', ground: '#7d6a4a', light: { color: '#ffe9c4', power: 1.1 },
      lives: { meadow: 3.5, bloom: 3.5, canopy: 1.5 }, cast: 'sunwheel spirograph pinwheel dandelionclock spiralrose birch clubtower starbloom combgrass spiretower' },
  },
  'Pulsar planet': {
    seed: 34, surface: 'rock', temperature: 236, gravity: 1.7, starTemperature: 12000, makeup: { Ti: 0.004, Ni: 0.06 }, air: { pressure: 0.4, mix: [{ name: 'CO2', share: 0.7 }, { name: 'Ar', share: 0.25 }] },
    look: { body: '#3c424c', body2: '#23262f', wood: '#14161c', accent: '#8d5cff', accent2: '#e8ecff', glow: '#b48cff', glow2: '#f0f4ff', sky: '#1a1430', low: '#0a0916', ground: '#2b2c33', lit: 1.8, light: { color: '#c9c2ff', power: 0.4 },
      lives: { sky: 2, dryland: 2, between: 1 }, cast: 'phylightning phyferrospire phycoronatree cospulsar phydipolebush phyplasmabush phyferrocrown cosmonolith phymagnetarch cosprismslice', matter: { frost: 0, crystal: 0.1, iridescence: 0.25, wet: 0 }, finish: { frost: 0.1, dust: 0.1, soot: 0, ember: 0, gloss: 0.8, pearl: 0.3, salt: 0 } },
  },
  'Ring-shadow world': {
    seed: 35, surface: 'earth', temperature: 286, gravity: 1, starTemperature: 6000, makeup: { Cu: 4e-4, Ca: 0.03 }, air: { pressure: 1.2, mix: [{ name: 'N2', share: 0.79 }, { name: 'O2', share: 0.2 }] },
    look: { body: '#0f6f63', body2: '#e9e2c4', wood: '#3c2a24', accent: '#ff6f59', accent2: '#fff1c9', glow: '#7dffdc', glow2: '#ffb59c', sky: '#7fc0c4', low: '#3c6f7c', ground: '#5d5a44',
      lives: { canopy: 3.5, meadow: 2, thicket: 1.5, sky: 1 }, cast: 'stairtree cypress wheelwood norfolk surpagoda shellfan petalfungus surterrace combgrass umbelcage' },
  },
  'Slow-time shore': {
    seed: 36, surface: 'earth', temperature: 281, gravity: 1.3, starTemperature: 4600, makeup: { Fe: 0.37, Ti: 0.003 }, air: { pressure: 1.6, mix: [{ name: 'N2', share: 0.9 }, { name: 'CO2', share: 0.08 }] },
    look: { body: '#1b2a55', body2: '#0e1430', wood: '#120d14', accent: '#ffb14a', accent2: '#fff0c8', glow: '#ffa33a', glow2: '#7db4ff', sky: '#2a2036', low: '#120c1a', ground: '#2a2630', lit: 1.4, light: { color: '#ffc47d', power: 0.6 }, speed: 0.3,
      lives: { between: 3, sky: 1, rot: 0.8 }, cast: 'blackhole singularityvine cosaccretion gravitywell cochleaspire surhourglass holefruit tidalcage swellstar coilspire', matter: { iridescence: 0.2 } },
  },
  'Ultraviolet coast': {
    seed: 37, surface: 'earth', temperature: 297, gravity: 0.95, starTemperature: 9400, makeup: { P: 0.005, Ca: 0.04 }, air: { pressure: 0.8, mix: [{ name: 'N2', share: 0.88 }, { name: 'O2', share: 0.1 }] },
    look: { body: '#c6f000', body2: '#ff2e93', wood: '#f4efe6', accent: '#ff7a00', accent2: '#00d9ff', glow: '#d4ff3a', glow2: '#ff5fb0', sky: '#b9d4ff', low: '#7f8fe0', ground: '#d8d2c4', light: { color: '#cfdcff', power: 1.25 },
      lives: { bloom: 3, reef: 2, dryland: 1.5, between: 1 }, cast: 'clawbloom coralbloom prismbloom anemoneflower beckoner flutedanemone polybloom sfprismtree knuckleflame bmcoralline', matter: { wet: 0.25, crystal: 0 }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 0.6, pearl: 0.15, salt: 0.1 } },
  },
  // ---- strange seas
  'Ammonia sea': {
    seed: 41, surface: 'ocean', temperature: 218, gravity: 0.9, starTemperature: 4900, makeup: { Na: 0.02, Co: 0.004 }, layers: { water: 0.4 }, air: { pressure: 6, mix: [{ name: 'N2', share: 0.7 }, { name: 'NH3', share: 0.25 }] },
    look: { body: '#0a1f7a', body2: '#132a4f', wood: '#8a5a24', accent: '#d08a3c', accent2: '#ffd9a0', glow: '#4a7dff', glow2: '#ffb45e', sky: '#8f8ba6', low: '#3a3a72', ground: '#4d4238', light: { color: '#ffe0b8', power: 0.8 },
      lives: { reef: 3, mire: 2, between: 1, adrift: 0.6 }, cast: 'organpipe hexacoral anemone sfcovetree bowlcoral seafan chromebloom siphoncolony discspire helixshell', matter: { frost: 0.1, wet: 0.6, bubbly: 0.2, crystal: 0, iridescence: 0.35 }, finish: { frost: 0.1, dust: 0, soot: 0, ember: 0, gloss: 0.9, pearl: 0.4, salt: 0 } },
  },
  'Tar moon': {
    seed: 42, surface: 'rock', temperature: 118, gravity: 0.16, starTemperature: 5600, makeup: { C: 0.03, Fe: 0.2 }, air: { pressure: 1.5, mix: [{ name: 'N2', share: 0.94 }, { name: 'CH4', share: 0.055 }] },
    look: { body: '#17120f', body2: '#2a1b10', wood: '#0c0a0a', accent: '#ffab1f', accent2: '#c65a12', glow: '#ffb52e', glow2: '#ff7a2a', sky: '#c57a22', low: '#6b3a12', ground: '#2a1d14', light: { color: '#ffc06a', power: 0.55 }, height: 0.8,
      lives: { rot: 2, between: 2, mire: 1.5 }, cast: 'sfbiowheel murmur abyskullcup opticstalk fingerdark deeptrumpet abyhuskantler sfwalkerhunter sporeurchin chromebloom', matter: { frost: 0, crystal: 0, wet: 0.7, iridescence: 0.3, bubbly: 0.2 }, finish: { frost: 0, dust: 0, soot: 0.5, ember: 0, gloss: 1, pearl: 0.25, salt: 0 } },
  },
  'Metal-hydrogen shore': {
    seed: 43, surface: 'ice', temperature: 88, gravity: 2.6, starTemperature: 7400, makeup: { Ti: 0.005, Cr: 0.02 }, air: { pressure: 12, mix: [{ name: 'H2', share: 0.9 }, { name: 'Ne', share: 0.09 }] },
    look: { body: '#c3ccd6', body2: '#8f9bb0', wood: '#5a6476', accent: '#ff5a86', accent2: '#ffe3ea', glow: '#ff7aa8', glow2: '#a9d8ff', sky: '#94a3c0', low: '#4d587a', ground: '#7d8798', light: { color: '#eaf1ff', power: 0.95 }, height: 1.1,
      lives: { between: 2, dryland: 2, sky: 1 }, cast: 'phygyroid phycausticcup linkwreath phycatenoid cosmonolith phychladni toruswort surmercury phyprismaltar mobius', matter: { frost: 0, crystal: 0, wet: 0, bubbly: 0.1, iridescence: 0.6 }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 1, pearl: 0.7, salt: 0 } },
  },
  'Dust ocean': {
    seed: 44, surface: 'desert', temperature: 301, gravity: 0.45, starTemperature: 5100, makeup: { Fe: 0.36, Cu: 5e-4 }, air: { pressure: 0.12, mix: [{ name: 'CO2', share: 0.8 }, { name: 'Ar', share: 0.15 }] },
    look: { body: '#d9a183', body2: '#b87a68', wood: '#6e4138', accent: '#1fb8ad', accent2: '#bff3e6', glow: '#58f0dc', glow2: '#ffd2a6', sky: '#dcae94', low: '#a06a5a', ground: '#b98a72', light: { color: '#ffe2c2', power: 1 }, height: 0.75,
      lives: { adrift: 2.5, dryland: 2, thicket: 1 }, cast: 'kite thermalsail raftfern flockweed tumbler veinumbrella whirligig gyrotower flocktree strapling', matter: { crystal: 0, wet: 0 }, finish: { frost: 0, dust: 0.8, soot: 0, ember: 0, gloss: 0, pearl: 0, salt: 0 } },
  },
  'Midnight abyss': {
    seed: 45, surface: 'ocean', temperature: 277, gravity: 0.8, starTemperature: 4400, layers: { water: 0.8 }, makeup: { Mn: 0.004, S: 0.015 }, air: { pressure: 900, mix: [{ name: 'H2O', share: 1 }] },
    look: { body: '#0b2a3d', body2: '#24103f', wood: '#050b16', accent: '#35f2c1', accent2: '#ff5a4a', glow: '#3df5d0', glow2: '#7a6bff', sky: '#03131f', low: '#01060d', ground: '#0c1820', lit: 2, light: { color: '#3f86b8', power: 0.12 },
      lives: { reef: 4, adrift: 2, between: 0.5 }, cast: 'abyanglerlure abycombjelly abychandelier abyciliacrown abysiphon abyzooidveil abyprismbell abynectobell abyfangbasket abyctenophore', matter: { wet: 0, bubbly: 0.4, crystal: 0 } },
  },
  'Salt-mirror world': {
    seed: 46, surface: 'desert', temperature: 308, gravity: 0.8, starTemperature: 6500, makeup: { Na: 0.03, Cl: 0.004 }, air: { pressure: 0.9, mix: [{ name: 'N2', share: 0.95 }, { name: 'CO2', share: 0.04 }] },
    look: { body: '#ff8fa6', body2: '#ffd0d4', wood: '#c04a6a', accent: '#ffffff', accent2: '#ff4f7c', glow: '#ffb3c4', glow2: '#9be7ff', sky: '#a8d8f5', low: '#e8c3d6', ground: '#eee6e4', light: { color: '#fff6ea', power: 1.2 },
      lives: { dryland: 3, mire: 1, bloom: 0.8 }, cast: 'cubebloom flamecoral crystalturf vacuolepad penrose rosette edelweissstar frilllichen cosvoxel livingstone', matter: { crystal: 0.45, wet: 0.1 }, stuff: { gem: '#ffe4ea', habit: 'cube' }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 0.6, pearl: 0.2, salt: 0.7 } },
  },
  'Acid rainforest': {
    seed: 47, surface: 'jungle', temperature: 334, gravity: 0.9, starTemperature: 6900, makeup: { S: 0.04, Cl: 0.002 }, air: { pressure: 3, mix: [{ name: 'CO2', share: 0.8 }, { name: 'SO2', share: 0.12 }] },
    look: { body: '#9fc400', body2: '#5f7d0a', wood: '#3b1650', accent: '#b82be0', accent2: '#f4ff7a', glow: '#e4ff2a', glow2: '#d86bff', sky: '#cfc54a', low: '#7b7a1c', ground: '#5a5a22', light: { color: '#fff29a', power: 0.9 },
      lives: { mire: 3.5, canopy: 2, bloom: 1.5, between: 1 }, cast: 'pitcher snapjaw bottlewood callalily pipelure waxbloom triskelpod honeymorel abygullettrap flytrap', matter: { wet: 0.8, bubbly: 0.3, crystal: 0 }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 0.9, pearl: 0.1, salt: 0 } },
  },
  // ---- strange ground
  'Glass-rain world': {
    seed: 51, surface: 'desert', temperature: 352, gravity: 1.3, starTemperature: 6700, makeup: { Co: 0.006, Si: 0.3 }, air: { pressure: 5, mix: [{ name: 'CO2', share: 0.9 }, { name: 'Na', share: 0.02 }] },
    look: { body: '#1746d6', body2: '#1fb5e8', wood: '#0a1c5c', accent: '#ff9a3a', accent2: '#c9f4ff', glow: '#7fe6ff', glow2: '#ff9d4a', sky: '#2e63b8', low: '#13285e', ground: '#a8b4bd', light: { color: '#fff4dc', power: 1.1 },
      lives: { dryland: 2.5, sky: 2, thicket: 1.5 }, cast: 'glassbriar bladefan phyfresnel crystalegg phycatenoid sporegem coscometbloom glassgrass shatterfern phylensbloom', matter: { crystal: 0.6, wet: 0.2, iridescence: 0.25 }, stuff: { gem: '#5cc7ff', habit: 'blade' }, finish: { frost: 0, dust: 0.1, soot: 0, ember: 0, gloss: 1, pearl: 0.2, salt: 0 } },
  },
  'Diamond world': {
    seed: 52, surface: 'rock', temperature: 296, gravity: 1.9, starTemperature: 5400, carbide: 1, makeup: { C: 0.4, Ti: 0.003 }, air: { pressure: 0.6, mix: [{ name: 'CO', share: 0.6 }, { name: 'N2', share: 0.38 }] },
    look: { body: '#eef4ff', body2: '#bcd0ea', wood: '#0b0b10', accent: '#a8f0ff', accent2: '#ffd6f2', glow: '#ffffff', glow2: '#9be2ff', sky: '#5c6478', low: '#23262f', ground: '#17181d', light: { color: '#ffffff', power: 1.2 }, height: 1.1,
      lives: { dryland: 3, between: 1.5, bloom: 1 }, cast: 'cherry crystalturf sfcrystalroot tetrabush edelweissstar cosprismslice prismreed prismpod cliffordine rimewood', matter: { crystal: 0.9, wet: 0, iridescence: 0.75, frost: 0 }, stuff: { gem: '#e8f6ff', habit: 'prism' }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 1, pearl: 0.8, salt: 0 } },
  },
  'Crystal caves': {
    seed: 53, surface: 'rock', temperature: 316, gravity: 1.05, starTemperature: 5300, makeup: { V: 6e-4, Mn: 0.003 }, air: { pressure: 1.8, mix: [{ name: 'N2', share: 0.8 }, { name: 'H2O', share: 0.12 }] },
    look: { body: '#6a24c4', body2: '#a45be8', wood: '#2c1048', accent: '#ffc21f', accent2: '#fff0b0', glow: '#ffcf3a', glow2: '#d58bff', sky: '#1d1030', low: '#0e0718', ground: '#33204a', lit: 1.7, light: { color: '#d7b0ff', power: 0.3 },
      lives: { rot: 3, dryland: 2, sky: 0.8 }, cast: 'shardplant geodeegg geodepod tuftglow prismpod wisteriadrape inkveil hedgewall sporelamp glassdome', matter: { crystal: 0.7, wet: 0.35, iridescence: 0.3 }, stuff: { gem: '#b06bff', habit: 'prism' }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 0.8, pearl: 0.3, salt: 0 } },
  },
  'Floating-stone world': {
    seed: 54, surface: 'jungle', temperature: 294, gravity: 0.7, starTemperature: 5900, makeup: { Ni: 0.05, Fe: 0.42, Cu: 5e-4 }, air: { pressure: 1.3, mix: [{ name: 'N2', share: 0.75 }, { name: 'O2', share: 0.23 }] },
    look: { body: '#0f8a4a', body2: '#0a5a57', wood: '#2a2630', accent: '#ff7b1c', accent2: '#8ff0c0', glow: '#5cffb0', glow2: '#ffa04a', sky: '#86c7b8', low: '#3d7a86', ground: '#3f3a35',
      lives: { sky: 4, adrift: 1.5, canopy: 2 }, cast: 'skerry beardmoss ruinvine phymagnetarch maglevshard netvine banyan airtillandsia wallvine stranglercage', matter: { wet: 0.4, crystal: 0 }, height: 1.1 },
  },
  'Hollow world': {
    seed: 55, surface: 'jungle', temperature: 298, gravity: 0.3, starTemperature: 5200, makeup: { Mn: 0.003, Ca: 0.03 }, air: { pressure: 2.2, mix: [{ name: 'N2', share: 0.68 }, { name: 'O2', share: 0.3 }] },
    look: { body: '#8a9a14', body2: '#c9b62a', wood: '#7a3a1c', accent: '#ff9d6b', accent2: '#fff3c4', glow: '#ffe68a', glow2: '#ffb072', sky: '#d9b45a', low: '#8b6a2c', ground: '#6b4a2a', light: { color: '#ffdf9a', power: 1.05 }, height: 1.15,
      lives: { canopy: 5, sky: 1.5, bloom: 1, thicket: 1 }, cast: 'parasol sftelvanni combtree lungtree surcitadel sfsporetower paddlefire hosttower plumepalm surbelltower' , matter: { wet: 0.35 } },
  },
  'Shattered planet': {
    seed: 56, surface: 'lava', temperature: 268, gravity: 0.22, starTemperature: 5000, makeup: { Fe: 0.42, Ni: 0.05 }, air: { pressure: 0.05, mix: [{ name: 'SO2', share: 0.5 }, { name: 'CO2', share: 0.4 }] },
    look: { body: '#5b6f8f', body2: '#39465f', wood: '#20222b', accent: '#ff4a1c', accent2: '#ffc08a', glow: '#ff5a24', glow2: '#ffb347', sky: '#3a3350', low: '#6b2a20', ground: '#2f2f38', light: { color: '#ffd9b8', power: 0.8 }, height: 0.7,
      lives: { dryland: 2.5, between: 1.5, sky: 1 }, cast: 'pumiceball ribvault basaltpipe ironbark wyrmroot stonebloom sporeshell lichenrock slagvine marrowtree', matter: { molten: 0.35, frost: 0, crystal: 0.1, bubbly: 0 }, stuff: { lava: '#ff4a14' }, finish: { frost: 0.1, dust: 0.3, soot: 0.3, ember: 0.35, gloss: 0, pearl: 0, salt: 0 } },
  },
  // ---- strange skies
  'Storm-eye world': {
    seed: 61, surface: 'earth', temperature: 287, gravity: 1.4, starTemperature: 5700, makeup: { S: 0.02, Zn: 4e-4 }, air: { pressure: 4, mix: [{ name: 'N2', share: 0.7 }, { name: 'H2O', share: 0.2 }] },
    look: { body: '#42645c', body2: '#5f7670', wood: '#26302f', accent: '#fff02e', accent2: '#cfe9e4', glow: '#fff34a', glow2: '#a4f0ff', sky: '#5d6f70', low: '#2c3a40', ground: '#3c4642', light: { color: '#e9f2e4', power: 0.7 }, height: 0.9,
      lives: { thicket: 2.5, meadow: 2.5, sky: 1.5 }, cast: 'coilfern sfwhipspiral octaveharp corkrush lasher springblade ribbonbush phylightning gyrotower knotvine', matter: { wet: 0.5, crystal: 0 } },
  },
  'Spore-fog world': {
    seed: 62, surface: 'jungle', temperature: 289, gravity: 0.8, starTemperature: 5000, makeup: { Ca: 0.04, Mn: 0.002 }, air: { pressure: 2.4, mix: [{ name: 'N2', share: 0.72 }, { name: 'O2', share: 0.18 }] },
    look: { body: '#a7c4ae', body2: '#e6b8a2', wood: '#7d8f86', accent: '#ff9f86', accent2: '#fff4e6', glow: '#ffd2b8', glow2: '#bff5dc', sky: '#d9d3c6', low: '#a9aca3', ground: '#8c8a7c', light: { color: '#fff0e0', power: 0.6 },
      lives: { rot: 3, meadow: 2, adrift: 1 }, cast: 'cloudhead sfsporeglo puffbush sporeglobe fleeceboll furwoollycloud mitosispod sporenebuloid gillcap honeymorel', matter: { wet: 0.4, bubbly: 0.2, crystal: 0 }, finish: { frost: 0, dust: 0.35, soot: 0, ember: 0, gloss: 0, pearl: 0.1, salt: 0 } },
  },
  'Reef sky': {
    seed: 63, surface: 'cloud', temperature: 302, gravity: 0.6, starTemperature: 6200, makeup: { Ca: 0.05, Cr: 0.01 }, air: { pressure: 90, mix: [{ name: 'SF6', share: 0.6 }, { name: 'N2', share: 0.38 }] },
    look: { body: '#ff5f4a', body2: '#ff9a2f', wood: '#c42a5a', accent: '#19c8c0', accent2: '#ffe45e', glow: '#5ff5e6', glow2: '#ffcf5a', sky: '#4fc3e0', low: '#2a86b0', ground: '#e6c9a8', light: { color: '#fff3d6', power: 1.1 },
      lives: { reef: 5, adrift: 2 }, cast: 'gyroidsponge staghorn frilledcolumn tubesponge hyperleaf foldsponge coralbloom softree cupcolony lettucecoral', matter: { wet: 0, bubbly: 0.4, crystal: 0, iridescence: 0.1 } },
  },
  'Paper-air highland': {
    seed: 64, surface: 'rock', temperature: 263, gravity: 0.38, starTemperature: 6100, makeup: { Ca: 0.05, Fe: 0.35 }, air: { pressure: 0.06, mix: [{ name: 'CO2', share: 0.95 }, { name: 'N2', share: 0.03 }] },
    look: { body: '#f4ecdc', body2: '#e8dcc6', wood: '#2b2a33', accent: '#e0321c', accent2: '#1f3f8f', glow: '#ffd9a8', glow2: '#ff8a6a', sky: '#4a5f9a', low: '#c9b7a6', ground: '#c8b69c', light: { color: '#fffaf0', power: 1.3 }, height: 0.8,
      lives: { sky: 2, meadow: 2, thicket: 1.5, dryland: 1 }, cast: 'foldfern veilfern leafhand leaftower lichenrosette earfold umbrellawort surtiffany ringtower membraneveil', matter: { frost: 0.1, crystal: 0, wet: 0 }, finish: { frost: 0.15, dust: 0.1, soot: 0, ember: 0, gloss: 0, pearl: 0, salt: 0 } },
  },
  'Ring garden': {
    seed: 65, surface: 'ice', temperature: 172, gravity: 0.02, starTemperature: 5800, makeup: { Ca: 0.03, S: 0.012 }, layers: { water: 0.6 }, air: { pressure: 0.001, mix: [{ name: 'H2O', share: 1 }] },
    look: { body: '#d9b25a', body2: '#6f9a7a', wood: '#7b6440', accent: '#fff2cc', accent2: '#e07a4a', glow: '#ffe6a0', glow2: '#a6ffd6', sky: '#15120f', low: '#4a3820', ground: '#cfd4d2', light: { color: '#ffe2ae', power: 1.1 }, height: 0.5,
      lives: { adrift: 5, sky: 1 }, cast: 'orbitring radiolaria volvox sporesphere aetherpod diatomstar nebulaegg paraseed planktide allways', matter: { frost: 0.3, crystal: 0.1, wet: 0, bubbly: 0.4 } },
  },
  'Comet garden': {
    seed: 66, surface: 'ice', temperature: 196, gravity: 0.01, starTemperature: 6600, makeup: { C: 0.02, V: 5e-4 }, layers: { water: 0.5 }, air: { pressure: 0.0001, mix: [{ name: 'H2O', share: 0.8 }, { name: 'CO2', share: 0.15 }] },
    look: { body: '#5fd6ff', body2: '#7a6cf0', wood: '#15141c', accent: '#e8fbff', accent2: '#8affea', glow: '#8ef0ff', glow2: '#a99bff', sky: '#0a0e1f', low: '#16243f', ground: '#1a1a20', lit: 1.5, light: { color: '#eef6ff', power: 1.1 }, height: 0.6,
      lives: { dryland: 2, sky: 2, meadow: 1 }, cast: 'coscometbloom cosfrostplume coscryogeyser fountainbush flamecoral starburst geyserhorn spearplume starfall coscaldera', matter: { frost: 0.75, crystal: 0.25, wet: 0, bubbly: 0.1 }, stuff: { gem: '#bdf3ff', habit: 'blade' } },
  },
  // ---- strange life
  'Fungus world': {
    seed: 71, surface: 'jungle', temperature: 290, gravity: 1, starTemperature: 3600, makeup: { Mn: 0.003, Fe: 0.36 }, air: { pressure: 1.7, mix: [{ name: 'N2', share: 0.6 }, { name: 'CO2', share: 0.35 }] },
    look: { body: '#b5542a', body2: '#e2c49a', wood: '#efe0c4', accent: '#8d3bb0', accent2: '#ffe9c2', glow: '#b9ff3a', glow2: '#ff9a4a', sky: '#8a7a68', low: '#4a3a34', ground: '#4a3626', lit: 1.4, light: { color: '#ffd2a0', power: 0.6 },
      lives: { rot: 6 }, cast: 'sfsporetower porecap ringtower brackets surhoneycomb sfshelfstair bmbolete cupmaw weeptooth sporemother', matter: { wet: 0.3, crystal: 0 }, finish: { frost: 0, dust: 0.2, soot: 0, ember: 0, gloss: 0.2, pearl: 0, salt: 0 } },
  },
  'Living planet': {
    seed: 72, surface: 'jungle', temperature: 310, gravity: 0.95, starTemperature: 4700, makeup: { Fe: 0.4, P: 0.004 }, air: { pressure: 1.5, mix: [{ name: 'CO2', share: 0.5 }, { name: 'O2', share: 0.2 }] },
    look: { body: '#c23a48', body2: '#e98a86', wood: '#6e1426', accent: '#4a5fd0', accent2: '#fbe6d2', glow: '#ff5a5a', glow2: '#ffb08a', sky: '#c98a84', low: '#7a2f3c', ground: '#9a3d44', light: { color: '#ffd8c8', power: 0.85 }, speed: 0.8,
      lives: { between: 6, mire: 1 }, cast: 'arteryarch vasculartree heartplexus alveolisac lobecoat pockback intestinevine placentaflora ovumclutch villusmat', matter: { wet: 0.75, bubbly: 0.1, crystal: 0 }, finish: { frost: 0, dust: 0, soot: 0, ember: 0, gloss: 0.8, pearl: 0.1, salt: 0 } },
  },
  'Overgrown machine': {
    seed: 73, surface: 'earth', temperature: 292, gravity: 1.05, starTemperature: 5500, makeup: { Cu: 0.004, Zn: 0.003 }, air: { pressure: 1, mix: [{ name: 'N2', share: 0.8 }, { name: 'O2', share: 0.17 }] },
    look: { body: '#4aa88c', body2: '#7fc4a8', wood: '#8a5a22', accent: '#d99a2b', accent2: '#e2482e', glow: '#ffb03a', glow2: '#ff5038', sky: '#a9b0a2', low: '#5f6a64', ground: '#5a544a',
      lives: { canopy: 1, thicket: 2, sky: 2, between: 0.5 }, cast: 'surcondenser surbelfry floatstrut surmarimba surfrenchhorn suralembic phynodewheel kinxgearbush geodome gridwood', matter: { wet: 0.2, crystal: 0, iridescence: 0.15 }, finish: { frost: 0, dust: 0.25, soot: 0.15, ember: 0, gloss: 0.6, pearl: 0, salt: 0 } },
  },
  'Mirror-life world': {
    seed: 74, surface: 'earth', temperature: 288, gravity: 1, starTemperature: 5772, makeup: { Mn: 0.004, Cr: 0.01 }, air: { pressure: 1, mix: [{ name: 'N2', share: 0.78 }, { name: 'O2', share: 0.21 }] },
    look: { body: '#b0128c', body2: '#e04ab8', wood: '#3a7a8a', accent: '#2fe07a', accent2: '#c8ffe0', glow: '#4affa0', glow2: '#ff7ae0', sky: '#d7a06a', low: '#a8663a', ground: '#4a6f8f', light: { color: '#ffffff', power: 1 },
      lives: { canopy: 3, meadow: 3, bloom: 3, thicket: 1 }, cast: 'maple oak helixwood toruswort octaveharp weeper spiralhead snapdragon ribbonsteppe klein' },
  },
  'Eternal autumn': {
    seed: 75, surface: 'earth', temperature: 281, gravity: 0.9, starTemperature: 5400, makeup: { Fe: 0.38, Mn: 0.003 }, air: { pressure: 1.1, mix: [{ name: 'N2', share: 0.76 }, { name: 'O2', share: 0.23 }] },
    look: { body: '#c4301a', body2: '#ef8a14', wood: '#33222a', accent: '#ffcf33', accent2: '#7a1430', glow: '#ffb84a', glow2: '#ff7a3a', sky: '#8fa9ad', low: '#8a6a52', ground: '#7a4a24', light: { color: '#ffe0b0', power: 0.95 },
      lives: { canopy: 6, thicket: 2, rot: 1.5 }, cast: 'silktree cordwood snowgum birch wingseed cherrybush spirewood beetleleaf emberbush briarrose', matter: { wet: 0.2, crystal: 0 } },
  },
}
