// How alien a family is built, judged from its grey outline alone: colour does not count.
//   3  nobody could put an Earth name to it         2  strange, but it leans on something we know (a mushroom, a coral, a jellyfish)
//   1  kin of an Earth plant, however odd its colours: fern, palm, reed, ivy, agave, daisy, broadleaf, grass
// Every family of the land and the reefs that docs/REVIEW.json rates well was looked at as an outline (December 2026); what is not named here counts as 1.
import { FAMILIES } from '../families/registry.js'

const words = s => s.split(/\s+/).filter(Boolean)
const BUILD = [[3, words(`sacling sporemother gutvine skybell skerry veilcage orbweaver ribvault backbone moult pockback chrysalis beckoner lurewort glassdome toothfall huskrider cupmaw ringtower threadcity hoodlamp tankstar batveil
  pipelure fractalhead maw spiralhead rootlode sailcap hookthorn spinegourd cubebloom toruswort coilspire tetrabush blackhole mobius klein toroid lunger gravitywell holefruit singularityvine tidalcage basaltpipe slagvine trapspiral gallstar petaljelly
  axonweb geodeegg prismpod lanternshell nebulaegg cosaccretion cosquasar cosringplanet suralembic surretort abyribcage abyhuskantler kinxtensegrity kinxgothic kinxcathedral sfwoodsprite sfwalkerhunter sftelvanni phylensbloom twinpearls stairvine knotwort
  puppetvine weatherjar potiongourd ambercradle liquoriceknot thymecarpet laurelcrown indigoline tarbubbler goofountain waxcathedral mouldcity mucusnet silkloom meltglass splashcrown retorttree athanor mercuryreed ouroborosvine triaprima philosophersfruit homunculuspod
  dewcatcher caduceus sandglass dtghostline boantler bovertevine boribnave bosuture bojawtrap bohornspiral bobaleengate bochimebone boscrimshaw dmcage dmthorn dmvine dmhopf dmpitcher dmknot dmlantern dmmaze dmwhirl dmtwin folantern
  chainlord starcreep planktide flutedanemone frilledcolumn gyroidsponge abyctenophore abyprismbell abyanglerlure abyzooidveil abychandelier abynectobell sfseaspirit sfcovetree heartcage ruffmast twinbuoy medusatree spawncurtain spongepump dttribrachidium dtarchaeocyath moonwell heartbulb pumiceball`)],
[2, words(`hosttower netwood gillcap ringwalk bleedgill inkveil geyserhorn bubblegrass carrionstar pelt combtree gridwood geodome jawtree eyebloom prismbloom furlionmane furcaterpillar fursilklantern sfprismtree sfsporetower sfsporeglo sfpuppetorchid surhoneycomb abycordyceps doorwaytree chimetree worldpear mandrake
  clockthorn leafbook runecap featherbeet phasecabbage fusevine honeytree lathertree puddingstack slushspire frostgel salamandercactus sigillichen bohipchalice botoothdaisy boshieldparasol dmhead dmmorel dmring dmtile dmcactus dmcross smokewillow
  staghorn organpipe anemone softree seapen veilcorals raftfern hyperleaf coralbloom lacecrown surgespire mazevault jellygarden slimereef dtcharnia dtdickinsonia dtprototaxites shardplant brainjelly foxfirecap flamecoral quillbush dtamberwood starbriar`)]]
const score = new Map(BUILD.flatMap(([n, list]) => list.map(id => [id, n])))
/** 1 kin of Earth, 2 strange, 3 nothing on Earth, for a family's id. Stones and shells are not plants: 3. */
export const alienOf = id => score.get(id) ?? (['stone', 'shell'].includes(FAMILIES.get(id)?.habitat) ? 3 : 1)

/** Who may carry a landscape, by what it does there and the climate it stands in. Nothing in these lists scores 1. */
export const ALIENS = Object.fromEntries(Object.entries({
  canopy: {
    lush: 'ringtower sailcap coilspire sacling gallstar suralembic surretort sftelvanni pipelure chrysalis mucusnet silkloom caduceus triaprima stairvine ambercradle bochimebone sfcovetree medusatree heartcage mazevault abychandelier phylensbloom ruffmast',
    dry: 'backbone cubebloom kinxcathedral bohornspiral bobaleengate bovertevine sandglass tetrabush abyribcage phylensbloom toroid boantler surhoneycomb frilledcolumn gyroidsponge sfprismtree boscrimshaw ouroborosvine',
    cold: 'chrysalis kinxtensegrity dtghostline bochimebone coilspire meltglass klein boantler bovertevine cosringplanet abynectobell abyanglerlure stairvine lunger ruffmast splashcrown',
    fire: 'kinxgothic kinxcathedral basaltpipe hookthorn tarbubbler athanor retorttree bohornspiral abyribcage slagvine toothfall waxcathedral sfprismtree abyhuskantler bobaleengate',
    sky: 'splashcrown coilspire caduceus sacling dewcatcher stairvine silkloom abychandelier abyzooidveil flutedanemone medusatree cosringplanet abyanglerlure bochimebone klein mazevault',
  },
  shrub: {
    lush: 'orbweaver beckoner cupmaw gutvine moult pockback batveil fractalhead toruswort mobius klein axonweb knotwort potiongourd puppetvine weatherjar homunculuspod dewcatcher tarbubbler bojawtrap dmpitcher dmknot dmlantern sfwalkerhunter abyanglerlure sfseaspirit petaljelly spongepump veilcage hoodlamp lurewort rootlode',
    dry: 'spinegourd bohornspiral boantler boribnave toroid tetrabush cubebloom pockback bosuture dmthorn dmcage bubblegrass orbweaver mobius liquoriceknot dtarchaeocyath prismpod laurelcrown lanternshell sfwalkerhunter',
    cold: 'axonweb lanternshell nebulaegg boribnave bojawtrap dmvine klein orbweaver prismpod cubebloom dtghostline bubblegrass veilcage abyprismbell folantern twinbuoy',
    fire: 'slagvine gutvine tarbubbler threadcity hookthorn maw basaltpipe bohornspiral ribvault athanor pumiceball geyserhorn rootlode moult',
    sky: 'petaljelly sfwoodsprite batveil klein trapspiral toruswort dmlantern nebulaegg skybell folantern starcreep orbweaver abyprismbell mobius veilcage',
  },
  herb: {
    lush: 'heartbulb lurewort spiralhead bubblegrass twinpearls thymecarpet pockback orbweaver lanternshell veilcage moonwell flutedanemone coralbloom prismpod toruswort ringwalk eyebloom dttribrachidium',
    dry: 'geodeegg spinegourd bosuture bubblegrass thymecarpet pockback lanternshell prismpod shardplant spiralhead carrionstar mobius',
    cold: 'lanternshell bubblegrass prismpod pelt axonweb orbweaver spiralhead veilcage bosuture frostgel geodeegg',
    fire: 'pumiceball spinegourd geodeegg lanternshell geyserhorn thymecarpet spiralhead maw shardplant furcaterpillar',
    sky: 'bubblegrass coralbloom veilcage orbweaver twinpearls klein lanternshell starcreep softree prismpod',
  },
  shore: {
    lush: 'pipelure lurewort hoodlamp trapspiral twinpearls puppetvine beckoner cupmaw abyanglerlure sfseaspirit spawncurtain softree anemone goofountain', dry: 'twinpearls bubblegrass hoodlamp coralbloom prismpod dtarchaeocyath', cold: 'twinpearls bubblegrass prismpod axonweb coralbloom abyprismbell',
    fire: 'slagvine pumiceball threadcity tarbubbler basaltpipe geyserhorn', sky: 'twinpearls trapspiral petaljelly coralbloom softree',
  },
}).map(([role, by]) => [role, Object.fromEntries(Object.entries(by).map(([k, v]) => [k, words(v)]))]))
