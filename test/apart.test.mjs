// Drawings of lists a to g that became families of their own (apart() in src/families/editions.js): the plant each was first drawn on grows under its old name
// again, and the drawing, under the name it has now, grows what a genome saved with edition: 2 always grew. How sound they are is asked in test/remake-a to -g.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { drawn } from '../src/families/registry.js'
import { afflict, bearsOf, cross, evolve, FAMILIES, grow, heirs, organsOf, readSeed, REMADE, resolve, rootOf, sawPlant, seedCode, tagsOf, vary } from '../src/index.js'

/** New name, old name, and prints at seed 7, detail 0.2, of the old and the new drawing as they were when both stood under the old name (main at 44b97476, Node 22). */
const ROWS = `
nestedgate cosmonolith 7eb2d28f35c2 35b600236456
thornburr caltrop 5e78994c34de d41b79e3bb1d
stripewing thermalsail 2186eed2111d f493a2c84548
cloudglobe sporenebuloid 14a32fda5a13 a27a69ff59e2
arteryfan capillaryfan 214aaab6e761 966ff1b67326
ladderhelix nervecoral 1b20e9e824d6 0bcd7ca0cff5
glassheart bleedingheart 7fbc006b29a5 d19b9cd7cc82
shapeshoot orbfield d701061be43d 31cdcca4b56f
tigerturban fltigerlily 097a2a91769c e72e28b4136c
vinehalo orbitring 09dad28a3102 bcf4b7130793
passionarch fruitpassionfruit 93bdcdf59b07 a552c858e8bc
cradlecup placentaflora bbb7ad674632 b407affcda71
curlblue flforgetmenot fe6269dc6965 875a5dbbea73
starcushion bmsphagnum c7c4af69f4ec 8cc186b7e01d
burntpipe surpipeorgan abdb872dedec cb7f7d54b342
scrollharp octaveharp 206e27468bb6 6ecec27323e6
wingburr gyrotower ece99587e779 cfb86f668cb3
obsidianfrond shatterfern c6c66b99794e 7a7c66399258
scalefruit fruitdragonfruit 6284da9ef4ed 7ec85b7e9f42
conedaisy bmchamomile 84b80bf37b2d c223362f0313
windowstone bmlivingstone ece31a5e1017 ca8142e37731
furlspathe callalily 763124c1a850 332d8ed66107
ripplestrap rufflekelp 3bad84198565 d87d853a3641
cloudflask cosnebula d24e066c344a 11681e7f0651
endlessstair cosescherstair 56ca2d285c37 26435186ca5f
windowcube cosvoxel ed3d2cf966b9 0d84ea548482
quickdrop surmercury c08abc4cc98a a53e50a6a162
sparkhorn phyplasmabush 92ad1acabf51 3de6f9b243c2
sparkfern phyarcfern 91aa176d9224 ea8e762b060b
nodalwheel phynodewheel fa9201e4f480 3cc864c0c5e2
stormcrown phycoronatree 023d441ed76a 2ad1190d64aa
springnest orbcluster 25d85607d997 5f7dc56723af
polypdome hexacoral 86000956f613 a426bbba1797
tipcone sfbulbbush 5af5ce7a47a4 228834d57903
kelplantern sfanchorpod 1e83eeabffff 31716c14b88b
lipclam bivalveflora 93e53916699c 1131bfe53e41
bloomrosette rosette 0797a4c7295d 8d6f119a4d4c
twistbell surbelltower 97f8432d4557 8c13bc7594bd
brewbag sfslimevat 5397e16f2d65 bbd9f1522c11
glassfountain splashbloom 3630d682ef62 a76f35d38920
boltsheet phylightning 8a86d9f85ead 57534d8e7b07
glitchbloom cosglitchtree fbf869615b01 9451bbb89fec
pleatstair kinxorigami baaa7fa96227 d4b4975a0427
frothhead foambush df49b0345b26 153a00d36dcd
ribstar cactusstar 1adc6c42cf42 14fa09389172
sandplate phychladni 5f382f5a2f51 3a4f6e39fead
bloodwrack sfbloodoil c52560e7fe03 bed5170662e0
spinecrown crownurchin 7639557249dc 3ae1c6b30ae3
pendulumhook kinxpendulum a1f9d6833531 554e41d8d631
impossiblewreath cospenrose 21756966a531 225f7d179bef
ferroarch phyferrocrown fc3334f2a7ab ff2db3ab8115
songfork phytuningfork 5d741df46ac5 98b4478a4f63
cageballoon zeppelincanopy 1ab61928ca1a c227153641d5
carapacechain shelltotem 080c42ca48eb 206756a95bc2
urchinhead starurchin 170343fe5243 cf45349d7a2a
slicegourd gourdstar b2eec2e7194a 3f5a3f201255
lichensun sfmandalalichen 3949590aa872 75df7056d29d
miurafan kinxmiurafan 61a7e03b4e87 49f1692fd6cf
seamlantern ribbedmelon f080adbf2a0b 9c7e80a95356
polehorn phyferrospire e2986f3b5401 c6bdce34a2b7
stringhorn surlyrebloom 5e3be0a78f33 f08dd1c15a8e
sievedisc diatomstar b857edd3b4df bec274b774d6
fieldshard maglevshard a36632b2aa0c e41d5d582351
basketspawn eggbed 82c7c36ebac2 a957647aeac6
opalplume opalfern 29f14c71872e 8b39d38f0127
dartsphere sfvenomquill 5a3b8fccdbfb 54ae6e34401d
slicefruit starfruitpod a2c369b47432 3d486ed43ccf
chambershell ammonitebud fa1b7ada7329 51603e3ce2a6
tonebar surmarimba 335c2850fa43 63c38f825162
puffthistle sporeurchin 0a29ef702d4e ca9d68ed71e4
trapbladder vacuole e057fbbf7ce3 26f2196b67e2
drumwheel phycymaticfan 574285d790f5 9549f7ca9135
lavagate cosmagmavent 0c1d6a6f2e90 817f5dfb0227
vanewheel sfbiowheel 502508886905 d2867a43f084
gearsun kinxorrery 7883c8404b63 f3cf74c68e79
venuschord chordbloom 5966ebbcbecb 314c2c78d40f
burstshell chromebloom 72d292589ff4 27e7a65f4bb5
twistlotus sflotusvine 300fd1ed88f9 8adf91415f74
foldoutbloom polybloom 8d17cd72a3c4 fddec8917f38
beadlink linkwreath 6a6e7fe013f6 5596075c000c
fieldbow phymagnetarch 46f5dcd65c7d 2ee25e86bed5
lanternspire surcitadel 0c59be320c32 c38bf50c05c9
clappergourd flutegourd 3184162d5ec6 036ea54e63cb
globepile orbstack 068eefbce7a4 cad673a54d40
straptongue tonguebed afcc76b27656 b4698efa625e
filingball phydipolebush 684c5cbfa1c8 6631121f2549
windowarch kinxbuttress b34174df31f8 80fef7648c3e
latticelantern sporesphere c6f32fea64f4 de98dbbea3b1
soapwall phygyroid c3a6798afe73 0d2b73088433
bellbridge spanbridge be396fdd32b0 e51ef79045b1
raywheel cosprismslice 24fa307cbec1 fa571ebd67bd
strungspine kinxfloatstrut 4d6f0095b14f 1d96d9b1f578
triplescroll triskelpod 4844e9365e91 14bd39314686
tiledcube spongecube dd782046161a 36fb78aad5cb
coilstill surcondenser e97b6981eebe 161d79f0a976
blossomharp kinxcabletree 2db06f2c65aa 6dffffa221c5
skyring kinxastrolabe c7215ac5bced b699e2f8042f
cellchain cytospire f1b7b998baed 19ba88711037
`.trim().split('\n').map(l => l.split(' '))
const print = d => { const h = createHash('sha256'); for (const k of ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'index']) h.update(new Uint8Array(d[k].buffer, d[k].byteOffset, d[k].byteLength)); return h.digest('hex').slice(0, 12) }

test('old and new both grow, byte for byte, each under its own name', { skip: !process.version.startsWith('v22.') }, () => {
  for (const [id, old, was, is] of ROWS) { assert.equal(print(grow({ family: old, seed: 7 }, { detail: 0.2 })), was, old); assert.equal(print(grow({ family: id, seed: 7 }, { detail: 0.2 })), is, id); assert.equal(print(grow({ family: old, seed: 7, edition: 2 }, { detail: 0.2 })), is, `${old}, second edition`) }
})
test('each says what it is, and no seed lands on it unasked', () => {
  const names = new Map(); for (const f of FAMILIES.values()) names.set(f.name.toLowerCase(), (names.get(f.name.toLowerCase()) ?? 0) + 1); const wild = new Set(drawn())
  for (const [id, old] of ROWS) {
    const f = FAMILIES.get(id), o = FAMILIES.get(old); assert.ok(f && o && !REMADE.has(old), id); assert.equal(f.was, old); assert.equal(heirs().get(old), id); assert.equal(rootOf(id), old); assert.ok(f.late && !wild.has(id), id); assert.equal(names.get(f.name.toLowerCase()), 1, f.name)
    for (const k of ['name', 'about', 'echo']) assert.ok(f[k]?.length > 3 && (k === 'echo' || f[k] !== o[k]), `${id} ${k}`); assert.ok(f.nouns.length >= 4 && tagsOf(id).length, id); assert.equal(bearsOf(id).what, bearsOf(old).what, id); assert.deepEqual(organsOf(id)[0].organ, 'fruit')
  }
})
test('what was saved in between opens as what it was: links, codes, children', () => {
  for (const [id, old] of ROWS.filter((_, i) => i % 9 === 0)) {
    const g = resolve({ family: old, seed: 12, edition: 2 }); assert.equal(g.family, id); assert.ok(!('edition' in g)); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g); assert.deepEqual(readSeed(seedCode(g)), g); assert.equal(evolve(g, 5, ['structure']).family, id); assert.equal(vary(g, 5).family, id); assert.equal(cross(g, resolve({ family: id, seed: 4 }), 9).family, id)
    const first = resolve({ family: old, seed: 12 }); assert.equal(first.family, old); assert.deepEqual([first.palette, first.hue], [g.palette, g.hue], `${id} keeps the colours of its seed`)
  }
  // Two codes and a link as the library of 28 December 2026 wrote them.
  assert.equal(print(grow(readSeed('caltrop.5.eyJlZGl0aW9uIjoyLCJoZWlnaHQiOjAuNzUsInBhbGV0dGUiOiJUb3hpYyBsaW1lIiwiaHVlIjo0LjU2MjYyNTM5NTU2NjIyNiwiZ2VuZXMiOiJxNHJoLHF6MCw2aDhqLHB5cGUsd2MydCxuMDgyLH53aG9sZX5mNyw3dGd4LH5mbGFzaH4tcWIsMzJtNSxka3hhLDdyMCxneWNmLGpua2csY2tpeSx0MzAsaWMwLHVzMCx0MGNuLHllMXh5LHk2bTksMmVwcix-ZnJ1aXRLaW5kfmVxMCxjNTd2LGJ0bmksfnJ1bm5lcnN-NnMyLHlqeW0sbTNqMSx-YnVycnN-amosNTJnaix5NDY1In0.b42d'), { detail: 0.1 })), '5c672afae92f'); assert.equal(readSeed('caltrop.5.eyJlZGl0aW9uIjoyLCJoZWlnaHQiOjAuNzUsInBhbGV0dGUiOiJUb3hpYyBsaW1lIiwiaHVlIjo0LjU2MjYyNTM5NTU2NjIyNiwiZ2VuZXMiOiJxNHJoLHF6MCw2aDhqLHB5cGUsd2MydCxuMDgyLH53aG9sZX5mNyw3dGd4LH5mbGFzaH4tcWIsMzJtNSxka3hhLDdyMCxneWNmLGpua2csY2tpeSx0MzAsaWMwLHVzMCx0MGNuLHllMXh5LHk2bTksMmVwcix-ZnJ1aXRLaW5kfmVxMCxjNTd2LGJ0bmksfnJ1bm5lcnN-NnMyLHlqeW0sbTNqMSx-YnVycnN-amosNTJnaix5NDY1In0.b42d').family, 'thornburr')
  assert.equal(print(grow(readSeed('polybloom.5.eyJlZGl0aW9uIjoyLCJoZWlnaHQiOjAuMzUsInBhbGV0dGUiOiJNYW5nbyBzaGFkZSIsImh1ZSI6NC41MTE1MDE0Njc5NTA2NDEsImdlbmVzIjoicXoyZSw2aGRhLHB5bXEsd2M1NSxuMGJiLH5mbGFzaH4tZDksMzJjNyxka3ZnLDdyMCxneWY1LGNrZmQsdDNlbixpYzh3LHVzYmEsdDBmNSx5ZTFqNSx5Nml1LDJlOXgsNnM3c3EsYzVjcyxidDE1YSx-Zmxvd2Vyc342MXcseDIwLGVndWQsempucyJ9.tzzj'), { detail: 0.1 })), '82e637d15878'); assert.equal(readSeed('polybloom.5.eyJlZGl0aW9uIjoyLCJoZWlnaHQiOjAuMzUsInBhbGV0dGUiOiJNYW5nbyBzaGFkZSIsImh1ZSI6NC41MTE1MDE0Njc5NTA2NDEsImdlbmVzIjoicXoyZSw2aGRhLHB5bXEsd2M1NSxuMGJiLH5mbGFzaH4tZDksMzJjNyxka3ZnLDdyMCxneWY1LGNrZmQsdDNlbixpYzh3LHVzYmEsdDBmNSx5ZTFqNSx5Nml1LDJlOXgsNnM3c3EsYzVjcyxidDE1YSx-Zmxvd2Vyc342MXcseDIwLGVndWQsempucyJ9.tzzj').family, 'foldoutbloom')
})
test('it is cut and it sickens as it did, too: every chance is still drawn under the id its seeds were dealt under', { skip: !process.version.startsWith('v22.') }, () => {
  const hash = (...l) => { const h = createHash('sha256'); for (const x of l) h.update(new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); return h.digest('hex').slice(0, 12) }
  for (const [id, seed, cut, ill] of [['sporeurchin', 6, '746774f1266a', '67bab3427092'], ['cosmonolith', 7, '6add5862318b', 'c00f4ec439ce']]) { // as main at b489eed3 did it
    const d = grow({ family: id, seed, edition: 2 }, { detail: 0.2 }), e = sawPlant(d, { share: 0.4, angle: 0.25, keep: 'both', detail: 0.2 }); assert.equal(hash(e.position, e.ink), cut, id); assert.equal(hash(afflict(d, { kind: 'blight', amount: 0.6 }).ink), ill, id)
  }
})
test('one new drawing is only there for those who ask for it', () => {
  const g = resolve({ family: 'furangora', seed: 7 }), two = resolve({ family: 'furangora', seed: 7, edition: 2 }); assert.ok(!('edition' in g)); assert.equal(two.edition, 2); assert.equal(two.family, 'furangora')
  if (process.version.startsWith('v22.')) { assert.equal(print(grow(g, { detail: 0.2 })), 'a602f20f312c'); assert.equal(print(grow(two, { detail: 0.2 })), '099dc4888ddb') }
})
