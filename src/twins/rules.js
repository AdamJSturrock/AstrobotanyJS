// Which of our families answers to which Earth plant, by hand. A family here is the one a gardener would point at.
// Every line: family[:dial=value,form=name,...] | genera | common words, longest match wins (- stands for a space) | forms of the table (kind/form).
// Trees are not here unless one family is plainly theirs: src/twins/index.js finds a tree's nearest kin by leaf, habit and size.
export const RULES = `
fruitapple|Malus|apple crab-apple|produce/apple
fruitpear|Pyrus|pear|produce/pear
fruitcitrus|Citrus Fortunella Poncirus|orange lemon lime citrus grapefruit mandarin tangerine clementine satsuma pomelo yuzu kumquat bergamot citron|produce/orange produce/lemon produce/lime
fruitpeach||peach plum apricot nectarine damson sloe greengage mirabelle|produce/peach
fruitcherry||cherry sour-cherry sweet-cherry|
fruitmango|Mangifera|mango|produce/mango
fruitavocado|Persea|avocado|produce/avocado
fruitbanana|Musa Ensete|banana plantain|produce/banana tropical/banana
fruitfig||fig|produce/fig
fruitlychee|Litchi Nephelium Dimocarpus|lychee rambutan longan|produce/lychee
fruitdurian|Durio|durian|
fruitjackfruit|Artocarpus|jackfruit breadfruit|
fruitpapaya|Carica|papaya pawpaw|
fruitstarfruit|Averrhoa|starfruit star-fruit carambola|
fruitcoconut||coconut|produce/coconut
fruitpomegranate|Punica|pomegranate|produce/pomegranate
fruitpineapple|Ananas|pineapple|produce/pineapple
fruitdragonfruit|Selenicereus Hylocereus|dragonfruit dragon-fruit pitaya|produce/dragon
fruitgrape|Vitis|grape grapevine vine-grape|climber/grape produce/grapes
fruitkiwi|Actinidia|kiwi kiwifruit|produce/kiwi flower/kiwi
fruitpassionfruit||passionfruit passion-fruit|
passiontrap|Passiflora|passionflower passion-flower|
fruitstrawberry|Fragaria|strawberry|produce/strawberry crop/strawberry berry/woodberry
fruitraspberry|Rubus|raspberry blackberry bramble dewberry cloudberry loganberry tayberry|berry/raspberry berry/blackberry berry/cloudberry
fruitblueberry|Vaccinium Gaylussacia|blueberry bilberry cranberry lingonberry huckleberry whortleberry|berry/cranberry
glimmercane|Ribes|currant gooseberry redcurrant blackcurrant whitecurrant|berry/redcurrant berry/blackcurrant berry/gooseberry
fruitwatermelon|Citrullus|watermelon|produce/watermelon crop/watermelon
ribbedmelon||melon cantaloupe honeydew kiwano|
vegcucumber|Cucumis|cucumber gherkin|crop/cucumber produce/cucumber
vegpumpkin|Cucurbita|pumpkin squash courgette zucchini marrow butternut-squash|crop/pumpkin crop/courgette
flutegourd|Lagenaria Luffa Momordica|gourd calabash loofah luffa bitter-melon|
nutwalnut|Juglans|walnut almond pecan hickory butternut|
nutcashew|Anacardium|cashew|
twinbrew:brew=0|Coffea|coffee arabica-coffee|plantation/coffee
twinbrew:brew=1||tea tea-bush tea-plant|plantation/tea
twinbrew:brew=2|Theobroma|cacao cocoa chocolate|plantation/cocoa
flcamellia|Camellia Stewartia|camellia|
twincane|Saccharum|sugarcane sugar-cane|plantation/cane
fleeceboll|Gossypium|cotton|plantation/cotton
cropwheat|Triticum Hordeum Secale Aegilops|wheat barley rye spelt|crop/wheat crop/barley crop/rye
croprice|Oryza Zizania|rice wild-rice|crop/rice
vegcorn|Zea|maize corn sweetcorn sweet-corn|crop/maize produce/maize
grainfield|Sorghum Pennisetum Avena Panicum Eleusine Setaria|oat oats sorghum millet|crop/oats crop/sorghum crop/millet
cropsunflower|Helianthus Tithonia Heliopsis Silphium|sunflower|crop/sunflower
vegtomato|Lycopersicon|tomato|crop/tomato produce/tomato
vegaubergine||aubergine eggplant|crop/eggplant
vegchilli|Capsicum|chilli chili pepper-plant jalapeno habanero|produce/chilli
emberpod||bell-pepper sweet-pepper paprika capsicum|crop/pepper produce/pepper
vegpotato||potato|crop/potato
vegyam|Dioscorea|yam sweet-potato|
vegcassava|Manihot|cassava manioc tapioca|
vegcarrot|Daucus Pastinaca|carrot parsnip skirret|crop/carrot produce/carrot
vegbeetroot|Beta|beetroot beet|crop/beet produce/beetroot
vegradish|Raphanus Armoracia Eutrema|radish horseradish wasabi daikon mooli|crop/radish crop/horseradish
vegturnip||turnip swede rutabaga kohlrabi|
vegonion||onion shallot|crop/onion produce/onion
veggarlic||garlic|produce/garlic
vegleek||leek spring-onion|crop/leek
vegcabbage|Brassica Crambe|cabbage cavolo|crop/cabbage
rufflehead|Spinacia|kale chard swiss-chard spinach bok-choy pak-choi collard|
vegcauliflower||cauliflower romanesco|
vegbroccoli||broccoli calabrese|
vegbrussels||brussels-sprout brussels-sprouts sprouts|
veglettuce|Lactuca Eruca Valerianella|lettuce rocket arugula lambs-lettuce|crop/lettuce
vegasparagus|Asparagus|asparagus|crop/asparagus
vegcelery|Apium|celery celeriac|
vegrhubarb|Rheum|rhubarb|crop/rhubarb
fanleaf|Gunnera Rumex Petasites Oxyria|gunnera dock sorrel butterbur|herb/dock flower/sorrel flower/acetosa
vegartichoke|Cynara|artichoke cardoon|crop/artichoke crop/cardoon
vegpeapod|Pisum|pea garden-pea snap-pea mangetout|crop/pea
vegsoybean|Glycine Vigna Lens Cicer|soybean soya edamame lentil chickpea mung-bean|crop/soy crop/lentil crop/chickpea
podrattle|Phaseolus Vicia Ceratonia Gleditsia Entada Tamarindus|bean broad-bean runner-bean french-bean carob tamarind locust-bean|crop/bean climber/liana produce/beanpod
nutpeanut|Arachis|peanut groundnut|crop/peanut
vegokra|Abelmoschus|okra|
vegfennel|Foeniculum|fennel|
bmdillumbel|Anethum Coriandrum Petroselinum Carum Cuminum Levisticum Pimpinella|dill coriander cilantro parsley caraway cumin lovage anise chervil|herb/dill herb/parsley herb/coriander
umbelcage|Heracleum Angelica Anthriscus Conium Ammi Myrrhis Aegopodium Zizia Conopodium Chaerophyllum Torilis Silaum Bupleurum Orlaya Sium Sanicula|hogweed cow-parsley hemlock angelica ground-elder|flower/umbel flower/saxifraga crop/umbel
vegtaro|Colocasia Alocasia Caladium Xanthosoma Typhonodorum Montrichardia|taro elephant-ear caladium|tropical/ear tropical/taro tropical/caladium
veglotusroot||lotus-root|
crophops|Humulus Cannabis|hop hops hemp|flower/hop
herbbasil|Ocimum Stachys Betonica Clinopodium Origanum Nepeta Melissa Lamium Ballota Leonurus Glechoma Teucrium Galeopsis Marrubium Urtica Phlomis|basil oregano marjoram catmint catnip lemon-balm nettle stinging-nettle dead-nettle woundwort|herb/basil herb/nettle flower/deadNettle flower/groundIvy flower/balm flower/basil flower/betony flower/woodSage crop/stachys
bmsporemint|Mentha Agastache Lycopus Monarda Pycnanthemum Prunella Ajuga|mint spearmint peppermint bergamot selfheal bugle|herb/mint flower/hyssop flower/selfheal flower/bugle flower/whorlTube
herblavender|Lavandula Perovskia|lavender|ornamental/lavender
herbrosemary|Thymus Satureja Rosmarinus Hyssopus Westringia|rosemary thyme savory|herb/thyme
vegginger|Zingiber|ginger galangal|
knuckleflame|Curcuma Elettaria|turmeric cardamom|
flginger|Etlingera Alpinia Hedychium Costus|torch-ginger ginger-lily|tropical/ginger tropical/costus
spicevanilla|Vanilla|vanilla|
spicesaffron||saffron|
spicepepper|Piper|black-pepper pepper-vine|
starpod|Illicium|star-anise|
clawbloom|Anigozanthos Tradescantia|kangaroo-paw spiderwort|
bladefan|Vellozia Linum Phormium Dianella Libertia Sisyrinchium Astelia|flax harakeke|crop/flax herb/harakeke herb/wharariki
flbleedpoppy|Papaver Meconopsis Eschscholzia Glaucium Hylomecon Romneya Limnanthes|poppy opium-poppy california-poppy|flower/cup flower/woodPoppy flower/meadowfoam
flbluebell|Hyacinthoides Muscari Scilla Chionodoxa Camassia|bluebell grape-hyacinth squill|flower/bells
trumpetcrown:trumpet=1|Narcissus Hippeastrum Pancratium Lycoris|daffodil narcissus jonquil|flower/corona
flsnowdrop|Galanthus Leucojum Convallaria|snowdrop snowflake lily-of-the-valley|flower/snowdrop flower/snowflake flower/convallaria flower/vernum
fltulip|Tulipa Colchicum Sternbergia|tulip|ornamental/tulip flower/goblet flower/colchicum
flanemone|Anemone Pulsatilla Hepatica Anemonoides Eriocapitella Eremalche Geum Dryas Helianthemum Potentilla Fallugia|anemone windflower pasqueflower avens hellebore|flower/anemone flower/pasque flower/hepatica flower/yellowAnemone flower/fiveSpot flower/pratensis herb/avens flower/tormentil flower/cinquefoil
nightbloom|Adenium|desert-rose|
velvetface|Viola|violet pansy viola heartsease dog-violet|flower/sweet flower/dog flower/earlyViolet
fliris|Iris Moraea|iris flag-iris|flower/iris
flgladiolus|Gladiolus Watsonia Crocosmia|gladiolus montbretia|flower/gladiolus
flfreesia|Freesia|freesia|
flamaryllis||amaryllis|flower/chalice
flfritillary|Fritillaria|fritillary|flower/fritillary
fltigerlily|Lilium Erythronium Hemerocallis Alstroemeria Arthropodium Tricyrtis|lily martagon day-lily tiger-lily|flower/lily flower/trout flower/lilyStar
flstargazer||stargazer stargazer-lily|
lilytower|Cardiocrinum Eucomis Kniphofia Asphodelus Eremurus Bulbinella Dactylanthus|red-hot-poker foxtail-lily asphodel|flower/torch
callalily|Zantedeschia Spathiphyllum|calla arum-lily peace-lily|tropical/peace
hoodlamp|Arum Arisaema Anthurium Symplocarpus Lysichiton Dieffenbachia Aglaonema|arum lords-and-ladies cuckoo-pint jack-in-the-pulpit flamingo-lily skunk-cabbage|tropical/anthurium tropical/seguine
maw|Amorphophallus|corpse-flower titan-arum|
rafflesiacrater|Rafflesia|rafflesia|
carrionstar|Stapelia Huernia Orbea|carrion-flower starfish-flower|
batveil|Tacca|bat-flower|
spiralrose|Rosa|rose|ornamental/rose climber/climbingRose
briarrose||dog-rose wild-rose sweetbriar briar field-rose burnet-rose|
flpeony|Paeonia|peony|ornamental/peony
flranunculus|Ranunculus Caltha Trollius Ficaria|buttercup ranunculus celandine marsh-marigold kingcup globeflower|flower/buttercup flower/marsh flower/globe flower/celandine flower/repens
fldahlia|Dahlia|dahlia|ornamental/dahlia flower/dahlia
flchrysanthemum|Chrysanthemum Aster Symphyotrichum Callistephus Eurybia Erigeron Felicia Brachyscome Olearia Doellingeria Pulicaria Senecio Packera Celmisia Pachystegia|chrysanthemum aster michaelmas-daisy fleabane|flower/spartan flower/rayBand flower/fleabane flower/swan flower/felicia flower/doellingeria scrub/alpineInsignis herb/alpineSemicordata
flmarigold|Tagetes Calendula Hypochaeris Leontodon Pilosella Hieracium Tussilago Sonchus Crepis Scorzonera Tragopogon Scorzoneroides Inula|marigold hawkweed hawkbit coltsfoot catsear|ornamental/marigold flower/calendula flower/pilosella flower/leontodon flower/scorzoneroides flower/tragopogon flower/hypochaeris flower/coltsfoot crop/scorzonera
dandelionclock|Taraxacum|dandelion|herb/dandelion
flzinnia|Zinnia Gerbera Gaillardia Leucanthemum Bellis Rudbeckia Echinacea Ratibida Helenium Coreopsis Layia Gazania Dimorphotheca Osteospermum Arctotis Encelia Baileya Rhodanthe Leucochrysum Carpobrotus Xerochrysum Lecocarpus|zinnia daisy ox-eye-daisy gerbera coneflower black-eyed-susan strawflower coreopsis tickseed|flower/zinnia flower/daisy flower/gerbera flower/cone flower/tickseed flower/hat flower/bellis flower/helenium flower/strawflower shrub/rays
flcosmos|Cosmos Bidens|cosmos|flower/eye
bmchamomile|Matricaria Chamaemelum Tanacetum Anthemis Achillea|chamomile camomile feverfew tansy yarrow|flower/chamomile
edelweissstar|Leontopodium Leucogenes|edelweiss|flower/wool herb/alpineGrandiceps
spiralhead|Cirsium Carduus Carlina Centaurea Arctium Onopordum Silybum Echinops Cichorium Serratula Stokesia|thistle knapweed cornflower burdock chicory globe-thistle|herb/thistle flower/fringe flower/jacea flower/arctium flower/palustre flower/chicory
combhead|Dipsacus Scabiosa Knautia Succisa Eryngium Astrantia Sanguisorba Poterium|teasel scabious sea-holly burnet masterwort|flower/teasel flower/knautia flower/succisa flower/scabiosa flower/ochroleuca flower/burnet marsh/eryngium flower/campestre
sporeglobe|Allium Agapanthus Tulbaghia Armeria Trifolium Globularia|allium chive chives thrift clover agapanthus ramsons wild-garlic|flower/starGlobe flower/lilyGlobe flower/drumstick herb/chives flower/pratense flower/arvense herb/clover flower/ball
foxglovetower|Digitalis Verbascum Echium Acanthus Penstemon Isoplexis|foxglove mullein vipers-bugloss acanthus bears-breeches|flower/foxglove flower/digitalis flower/mullein flower/nigrum flower/echium
snapdragon|Antirrhinum Linaria Mimulus Diplacus Scrophularia Rhinanthus Chelone Nemesia|snapdragon toadflax monkeyflower figwort yellow-rattle|flower/snapdragon flower/toadflax flower/figwort flower/rattle
fldelphinium|Delphinium Consolida Aconitum Campanula Lobelia Polemonium Adenophora|delphinium larkspur monkshood lobelia wolfsbane|flower/larkspur flower/lip
spiretower|Salvia Lythrum Chamaenerion Epilobium Veronica Veronicastrum Liatris Agrimonia Reseda Physostegia Persicaria Bistorta Lysimachia Hesperis Isatis Lepidium Matthiola Celosia Actaea Plantago|sage loosestrife fireweed willowherb speedwell bistort stock plantain|flower/spire flower/raceme flower/loosestrife flower/bistort flower/willowherb flower/clary flower/spike flower/lanceolata herb/sage flower/axillary flower/bugloss
fllupine|Lupinus Thermopsis Baptisia|lupin lupine|
flhyacinth|Hyacinthus Matthiola|hyacinth|
flsweetpea|Lathyrus Swainsona Clianthus Lotus Medicago Ononis Anthyllis Hippocrepis Hedysarum|sweet-pea vetch trefoil birds-foot-trefoil|flower/sweetPea flower/vetch flower/vetchling flower/trefoil flower/greaterTrefoil flower/medick flower/everlasting flower/springPea scrub/desertPea scrub/kakabeak
wisteriadrape|Wisteria Laburnum|wisteria|climber/wisteria
flforgetmenot|Primula Ludwigia Oenothera Myosotis Brunnera Cynoglossum Omphalodes Myosotidium Anchusa Borago Pulmonaria Mertensia Lithodora|primrose cowslip oxlip primula polyanthus auricula forget-me-not borage lungwort|flower/primrose flower/candelabra flower/veris flower/elatior flower/forget flower/scorpioid flower/hound flower/borage flower/obscura flower/speedwell herb/alpineHortensia
coilspray|Symphytum Phacelia Heliotropium Cerinthe Hydrophyllum Tiquilia|comfrey phacelia heliotrope honeywort|flower/comfrey flower/officinale flower/honey
pinwheel|Gentiana Vinca Catharanthus Phlox Dianthus Silene Saponaria Lychnis Gypsophila Stellaria Cerastium Oxalis Centaurium Gentianella Plumbago Claytonia Wahlenbergia Verbena|gentian periwinkle phlox pink carnation sweet-william campion stitchwort wood-sorrel plumbago|flower/gentian flower/periwinkle flower/dianthus flower/campion flower/ragged flower/stitchwort flower/oxalis flower/woodSorrel flower/carthusian flower/maiden flower/centaury flower/verbena flower/white flower/alba flower/star
cranebill|Geranium Erodium Pelargonium|cranesbill geranium pelargonium herb-robert storksbill|flower/cranesbill flower/robert
flhibiscus|Hibiscus Fremontodendron|hibiscus rose-of-sharon|
columnbloom|Alcea Malva Althaea Lavatera Abutilon Sidalcea|hollyhock mallow marshmallow|flower/mallow
flmorningglory|Ipomoea Convolvulus Calystegia Petunia Ruellia Calibrachoa|morning-glory bindweed petunia convolvulus|herb/bindweed flower/petunia herb/pesCaprae
flmoonflower||moonflower|
fldatura|Datura Brugmansia Nicotiana Mandragora|datura angels-trumpet thornapple jimsonweed tobacco mandrake|plantation/tobacco
columbinespur|Aquilegia|columbine granny's-bonnet|flower/spur flower/columbine
soapbloom|Clematis|clematis old-mans-beard travellers-joy|flower/clematis climber/nzClematis
fuchsiadancer|Fuchsia Cyclamen|fuchsia cyclamen sowbread|shrub/pendant flower/reflex
bleedingheart|Dicentra Lamprocapnos Corydalis Fumaria Epimedium|bleeding-heart dutchmans-breeches corydalis fumitory|flower/hollowroot flower/barren
bellvine|Platycodon Codonopsis Lapageria Kalanchoe Ourisia Uvularia Polygonatum Maianthemum|bellflower harebell canterbury-bell solomons-seal balloon-flower|flower/harebell flower/bells flower/nettle flower/patula flower/peach flower/cluster flower/seal shrub/bells
lanternhusk|Physalis Solanum Atropa Nicandra|physalis chinese-lantern nightshade tomatillo belladonna cape-gooseberry goji|
ghostpipe|Monotropa Orobanche Lathraea|ghost-pipe broomrape toothwort|
orchidmask|Phalaenopsis Cattleya Angraecum Aerangis Oncidium Miltoniopsis Lycaste Brassia Gongora Dracula Epidendrum Bletilla Vanda Paphiopedilum Phragmipedium|orchid moth-orchid slipper-orchid|epiphyte/moth epiphyte/cattleya epiphyte/oncidium epiphyte/cooktown flower/orchid
maskflower|Dendrobium Cymbidium Orchis Dactylorhiza Ophrys Anacamptis Sobralia|spotted-orchid marsh-orchid bee-orchid early-purple-orchid|flower/spottedOrchid flower/marshOrchid herb/sobralia
flprotea|Protea Leucadendron Serruria Leucospermum Chuquiraga|protea sugarbush|shrub/protea shrub/pincushion
flbanksia|Banksia Melaleuca Callistemon Grevillea Dryandra|banksia bottlebrush|shrub/cylinder shrub/candle
flheliconia|Heliconia|heliconia lobster-claw|flower/bract tropical/stricta tropical/rostrata tropical/chartacea
birdofparadise|Strelitzia|bird-of-paradise|tropical/paradise
tankstar|Guzmania Aechmea Neoregelia Vriesea Alcantarea Billbergia Bromelia Neoglaziovia Puya Nidularium|bromeliad urn-plant|tropical/bromeliad tropical/vase tropical/imperialis epiphyte/carolinae epiphyte/carinata
airtillandsia|Tillandsia Wallisia|air-plant|epiphyte/xeric epiphyte/blush epiphyte/quill
beardmoss|Usnea|spanish-moss old-mans-beard-lichen beard-lichen|epiphyte/spanish
flplumeria|Plumeria|frangipani plumeria|
fljasmine|Jasminum Trachelospermum Murraya|jasmine|
flgardenia|Gardenia|gardenia|
flbougainvillea|Bougainvillea|bougainvillea poinsettia|shrub/bracts
flmagnolia||magnolia-shrub|
cloudhead|Hydrangea|hydrangea|shrub/globe shrub/lacecap
cloudhead|Viburnum Ceanothus Syringa Spiraea Sambucus Ligustrum Buddleja Filipendula Astilbe|viburnum lilac spirea elder elderberry elderflower buddleia butterfly-bush privet meadowsweet astilbe guelder-rose|shrub/panicle shrub/flat flower/plume shrub/sphere
puffbush|Cotinus Calliandra Mimosa Thalictrum Tamarix Galium Gypsophila|smoke-bush mimosa bedstraw gypsophila tamarisk meadow-rue|flower/panicle flower/cyme flower/meadowRue
fountainbush|Cytisus Genista Spartium Ulex Forsythia Kerria Sesbania|broom gorse furze forsythia|shrub/spire shrub/forsythia scrub/trimera
emberbush|Erica Calluna Daboecia Epacris Empetrum Arctostaphylos Andromeda Cassiope Gaultheria Coprosma|heather heath ling crowberry bearberry|herb/crowberry
waxbloom|Rhododendron Azalea Kalmia Pieris Skimmia Daphne Nerium Myrtus Escallonia Philadelphus Pittosporum Leptospermum Cistus Chaenomeles|rhododendron azalea oleander myrtle mock-orange manuka quince-blossom|shrub/single shrub/cluster shrub/trumpets
thornknot|Berberis Pyracantha Crataegus Hippophae Elaeagnus Lycium Ziziphus Discaria Rhamnus Capparis|barberry firethorn hawthorn blackthorn sea-buckthorn caper|shrub/berries scrub/matagouri
hedgewall|Buxus Lonicera-nitida|box box-hedge hedge topiary|shrub/oval
pencilbush|Ephedra Leptadenia|pencil-tree ephedra|shrub/needle
bmsamphire|Salicornia Crithmum Sesuvium Suaeda|samphire glasswort|marsh/glasswort marsh/purslane
antlerbush|Rhus|sumac sumach|
oneleaf||giant-rhubarb|
leafhand|Hosta Bergenia Heuchera Maranta Goeppertia Calathea Begonia Aspidistra Ligularia Hydrocotyle Asarum Podophyllum Paris Trillium Tiarella|hosta plantain-lily bergenia elephants-ears prayer-plant begonia aspidistra|tropical/prayer tropical/veitchiana tropical/maculata tropical/albivenis flower/asarum flower/paris flower/whorl flower/mantle
beetleleaf|Codiaeum Coleus Ficus-elastica Peperomia|croton coleus|tropical/croton
wallvine|Hedera Parthenocissus|ivy virginia-creeper boston-ivy|climber/ivy
skyvine|Lonicera Bryonia Cobaea Thunbergia Bignonia Campsis Tecomaria Ampelopsis|honeysuckle vine trumpet-vine bryony liana|flower/woodbine flower/bryony
pipelure|Aristolochia|dutchmans-pipe pipevine birthwort|
twinpane|Monstera Epipremnum Philodendron Thaumatophyllum Rhaphidophora Scindapsus Freycinetia|monstera swiss-cheese-plant cheese-plant philodendron pothos devils-ivy|tropical/monstera tropical/split climber/pothos climber/nzKiekie tropical/mamei tropical/verrucosum
parasite|Viscum Loranthus Phoradendron|mistletoe|
gutvine|Cuscuta|dodder|
glassgrass|Festuca Poa Deschampsia Agrostis Stipa Nassella Molinia Eragrostis Muhlenbergia Danthonia Koeleria Lolium Holcus Dactylis Anthoxanthum Milium Avenella Aristida|grass meadow-grass fescue ryegrass bent|grass/fine grass/mist grass/cloud grass/bent grass/fescue
whiskergrass|Festuca-glauca Nardus Heteropogon Triodia|blue-fescue needle-grass spinifex|grass/needleFan grass/awn grass/hummock grass/featherAwn grass/trident
bubblegrass|Briza Melica|quaking-grass|grass/pendant
combgrass|Bouteloua Chloris Cynosurus Digitaria Elymus Bromus Brachypodium|grama brome couch|grass/comb grass/pennant grass/spokes grass/rye grass/brome grass/crest
featherreed|Miscanthus Cortaderia Austroderia Calamagrostis|pampas pampas-grass silver-grass|grass/plume grass/fan grass/toetoe
sporeplume|Cenchrus Alopecurus Phleum Lagurus|foxtail timothy hares-tail fountain-grass|grass/brush grass/bunny grass/foxtail grass/spike
tussockcrown|Chionochloa Themeda Andropogon Schizachyrium Cymbopogon Chrysopogon|tussock lemongrass lemon-grass vetiver|grass/cascade grass/hardTussock grass/redTussock grass/silverTussock grass/forked
sawgrass|Cladium Ammophila|sawgrass marram|
lanternreed|Typha Cyperus|cattail reedmace papyrus bulrush|aquatic/cattail marsh/papyrus marsh/giganteus aquatic/umbrellaSedge
chimegrass|Phragmites Arundo Glyceria Schoenoplectus|reed|grass/reed aquatic/mauritianus aquatic/bulrush
corkrush|Juncus|rush corkscrew-rush|marsh/rush grass/matRush
fenplume|Carex Scirpus Luzula Eleocharis|sedge woodrush|marsh/pendula grass/digits
wooltuft|Eriophorum|cottongrass cotton-grass bog-cotton|herb/cottonGrass
bamboogrove|Phyllostachys Bambusa Dendrocalamus Fargesia Sasa Chusquea Guadua|bamboo|bamboo/moso bamboo/giant
twingap|Equisetum|horsetail mares-tail scouring-rush|marsh/horsetail
coilfern:form=bracken|Pteridium|bracken|fern/bracken
coilfern:form=shuttle,arms=8,spread=0.6|Dryopteris Polystichum Athyrium Osmunda Osmundastrum Blechnum Onoclea Nephrolepis Rumohra Davallia Lophosoria Leptopteris|fern male-fern lady-fern royal-fern|fern/sword fern/lady fern/boston fern/royal
opalfern|Adiantum Matteuccia|maidenhair maidenhair-fern ostrich-fern|fern/delta fern/pedatum fern/ostrich
tonguebed|Asplenium Microsorum Phlebodium|harts-tongue birds-nest-fern spleenwort|fern/tongue fern/nest fern/paw fern/blue
bmfilmyfern|Hymenophyllum Trichomanes|filmy-fern|herb/nzKidney
bmstaghorn|Platycerium|staghorn-fern elkhorn-fern|
bmwhiskfern|Psilotum|whisk-fern|
bmadderstongue|Ophioglossum Botrychium|adders-tongue moonwort|
clubtower|Lycopodium Lepidodendron|clubmoss|
stonebloom|Selaginella Anastatica|resurrection-plant rose-of-jericho spikemoss|
cushionmoss|Leucobryum Bryum Thuidium Hypnum Grimmia|moss cushion-moss|moss/cushion moss/bryum moss/feather
bmcapmoss|Polytrichum|haircap haircap-moss|moss/haircap
bmsphagnum|Sphagnum|sphagnum peat-moss bog-moss|moss/sphagnum
umbrellawort|Marchantia Lunularia Conocephalum|liverwort|liverwort/marchantia
sporespike|Anthoceros|land-hornwort|
gillcap|Laccaria Agaricus Russula Mycena Cortinarius|mushroom field-mushroom button-mushroom deceiver toadstool|fungus/deceiver produce/mushroom
ringwalk|Amanita Marasmius|fly-agaric death-cap destroying-angel fairy-ring|fungus/agaric
sailcap|Macrolepiota Chlorophyllum|parasol-mushroom|
tuftglow|Armillaria Hypholoma Flammulina|honey-fungus enoki sulphur-tuft|
twinpores|Boletus Leccinum Suillus Imleria|porcini cep bolete penny-bun|fungus/bolete
deeptrumpet|Cantharellus Craterellus|chanterelle girolle horn-of-plenty|fungus/chanterelle
twinink|Coprinus Coprinopsis|ink-cap inkcap shaggy-mane lawyers-wig|fungus/ink
shellfan|Pleurotus|oyster-mushroom|fungus/oyster
sporemother|Lycoperdon Calvatia Bovista|puffball|fungus/puff
sporeurchin|Geastrum Astraeus|earthstar|fungus/earthstar
veilcage|Phallus Clathrus Mutinus|stinkhorn|
honeymorel|Morchella Gyromitra|morel|fungus/morel
twinvault|Tuber|truffle|
bmcupfungus|Sarcoscypha Peziza Aleuria|elf-cup cup-fungus|fungus/elfcup
sporelamp|Cyathus Crucibulum|birds-nest-fungus|fungus/nest
earfold|Auricularia|wood-ear jelly-ear|
brainjelly|Tremella|witchs-butter jelly-fungus|
flamecoral|Clavulinopsis Clavaria Ramaria|coral-fungus golden-spindles fairy-club|fungus/spindle fungus/violet
toothfall|Hericium Hydnum|lions-mane hedgehog-mushroom|fungus/mane
brackets|Trametes Laetiporus Ganoderma Fomes Fistulina|turkey-tail bracket-fungus chicken-of-the-woods reishi beefsteak-fungus|fungus/shelf fungus/sulphur
fingerdark|Xylaria|dead-mans-fingers|
huskrider|Cordyceps Ophiocordyceps|cordyceps|
bleedgill|Lactarius|milkcap saffron-milkcap|
foxfirecap|Panellus Omphalotus|foxfire jack-o-lantern-mushroom|
frilllichen|Cladonia Lobaria|reindeer-lichen reindeer-moss|lichen/reindeer lichen/soldiers lichen/lungwort
lichenrosette|Xanthoria Parmelia|lichen|lichen/shield
pathmold|Physarum Fuligo|slime-mould slime-mold|
ribcolumn|Carnegiea Stenocereus Cereus Cephalocereus Cleistocactus Pilosocereus Pachycereus Jasminocereus Brachycereus Alluaudia Didierea Trichocereus|cactus saguaro organ-pipe-cactus|cactus/saguaro cactus/pipe cactus/cereus cactus/wool cactus/torch cactus/mandacaru
stellacactus|Echinocactus Ferocactus Mammillaria Echinopsis Melocactus Gymnocalycium Rebutia Parodia|barrel-cactus golden-barrel|cactus/barrel cactus/fishhook cactus/finger cactus/globose cactus/melocactus
cactusstar|Astrophytum Lophophora|star-cactus peyote|
twinpads|Opuntia Tacinga Consolea|prickly-pear bunny-ears-cactus|cactus/pear cactus/ears cactus/beavertail cactus/galapageia
spongecactus|Schlumbergera Rhipsalis Epiphyllum|christmas-cactus night-blooming-cactus|epiphyte/baccifera
kinsilvertreefern|Cyathea Lophosoria Alsophila Sphaeropteris|tree-fern|
kintasmaniantreefern|Dicksonia||
catkinwood|||shrub/catkin herb/arctic
rosette:form=rosetteSingle|Espeletia Agave Aloe Haworthiopsis Haworthia Gasteria Furcraea|agave aloe aloe-vera century-plant|succulent/agave succulent/aloe succulent/zebra
penrose|Echeveria Sempervivum Aeonium Graptopetalum|echeveria houseleek hens-and-chicks|succulent/echeveria succulent/chicks succulent/aeonium
mosscarpet|Sedum Hylotelephium Saxifraga Chrysosplenium Sagina|stonecrop sedum saxifrage orpine|flower/orpine herb/saxifrage flower/saxifrage flower/granulata
bmlivingstone|Lithops Conophytum|living-stones living-stone lithops|succulent/lithops
twinpearls|Curio Ceropegia|string-of-pearls string-of-hearts burros-tail|succulent/pearls succulent/sedum
caudextree|Crassula Pachypodium Jatropha Fockea|jade-plant money-tree|succulent/jade succulent/lamerei succulent/geayi
hookthorn|Euphorbia-milii Decarya|crown-of-thorns|succulent/milii succulent/decarya succulent/didierea
bmwelwitschia|Welwitschia|welwitschia|
caltrop|Tribulus|caltrop puncture-vine|
tumbler|Salsola Spinifex|tumbleweed|
pitcher:form=pitcherClump|Sarracenia Heliamphora Cephalotus|pitcher-plant|carnivorous/pitcher
pitcher:form=pitcherLiana|Nepenthes|monkey-cup|carnivorous/yellowPitcher carnivorous/redPitcher
lunger|Darlingtonia|cobra-lily|
flytrap|Dionaea|venus-flytrap venus-fly-trap flytrap|carnivorous/flytrap
dewlash|Drosera Drosophyllum Byblis|sundew|carnivorous/sundew carnivorous/islandSundew
twingulp|Utricularia|bladderwort|
twinbutter|Pinguicula|butterwort|
twincork|Genlisea|corkscrew-plant|
crownlotus|Nymphaea Nuphar Nymphoides Hydrocleys Hydrocharis|water-lily waterlily|aquatic/lily flower/nuphar aquatic/hydrocleys flower/frogbit flower/fringeLily
mirelotus|Nelumbo|lotus|aquatic/lotus
twinplatter|Victoria Euryale|giant-water-lily victoria-lily amazon-water-lily|aquatic/victoria
twinraft|Lemna Pistia Azolla Salvinia Wolffia Spirodela|duckweed water-lettuce water-fern|aquatic/duckweed aquatic/waterLettuce
twinbuoy|Pontederia Eichhornia|water-hyacinth pickerelweed|aquatic/hyacinth aquatic/pontederia
twinwhirl|Ceratophyllum Myriophyllum Elodea Potamogeton Hottonia Callitriche Aponogeton|hornwort pondweed water-milfoil waterweed|aquatic/hornwort flower/milfoil flower/natans flower/crispus flower/starwort aquatic/lacePlant
twinseam|Zostera Posidonia Thalassia Cymodocea|seagrass eelgrass|marine/eelgrass
kelp|Macrocystis Nereocystis Laminaria Ecklonia Saccharina|kelp giant-kelp bull-kelp|marine/kelp
bmblisterwrack|Fucus Ascophyllum Pelvetia Himanthalia|bladderwrack bladder-wrack wrack rockweed|marine/wrack
bmsealettuce|Ulva Enteromorpha|sea-lettuce seaweed|marine/lettuce
bmsargassum|Sargassum|sargassum gulfweed|
veilcorals|Porphyra Pyropia|nori laver red-seaweed|
bmdulse|Palmaria Chondrus|dulse irish-moss carrageen|
bmcoralline|Corallina|coralweed coralline|
jadefrill|Codium|velvet-horn|
staghorn|Acropora|staghorn-coral coral table-coral|reef/staghorn reef/table
braindome|Diploria|brain-coral|reef/brain
lettucecoral|Agaricia|lettuce-coral|reef/lettuceCoral
seafan|Gorgonia|sea-fan|reef/fan
tubesponge|Xestospongia|sponge|reef/tube reef/barrelSponge
frothcoral|Plerogyra|bubble-coral|reef/bubble
anemone|Actinia Heteractis|sea-anemone|
domescrub|Azorella Raoulia Bolax|yareta cushion-plant vegetable-sheep|herb/alpineEximia herb/pycnophylla herb/rigidaMat
runnerweed|Chlorophytum Linnaea|spider-plant twinflower|flower/twin
dragonblood|Dracaena|dragon-tree snake-plant mother-in-laws-tongue|shrub/lance
kincabbagetree|Cordyline|ti-plant cabbage-tree cabbage-palm|tropical/ti
stiltcrown|Pandanus|screw-pine screwpine|tropical/pandanus
twinyew|Taxus Podocarpus Afrocarpus Torreya Dacrydium Dacrycarpus Prumnopitys Halocarpus Manoao Phyllocladus Cephalotaxus Pectinopitys|yew rimu|
twinyew:spire=0.95|Juniperus|juniper|
twinlarch|Larix Pseudolarix|larch tamarack|
twinforge|Cycas Zamia Encephalartos Dioon Macrozamia|cycad sago-palm|
sacling|Asclepias Calotropis|milkweed|shrub/calotropis
quillbush|Xanthorrhoea|grass-tree|scrub/grasstree
kinquivertree|Aloidendron|quiver-tree|succulent/vaombe
kinjoshuatree|Yucca|joshua-tree yucca|
herbrosemary|Artemisia Atriplex Helichrysum Santolina|sagebrush wormwood tarragon saltbush|scrub/saltbush
`
/** Names people use that the table spells another way: common name -> name in the table or in MORE. */
export const ALSO = {
  oak: 'English Oak', pine: 'Scots Pine', beech: 'European Beech', birch: 'Silver Birch', ash: 'Golden Ash', maple: 'Sugar Maple', willow: 'Weeping Willow', spruce: 'Norway Spruce', fir: 'Douglas Fir', cedar: 'Cedar of Lebanon', elm: 'Wych Elm', lime: 'Lime', palm: 'Coconut Palm', eucalyptus: 'River Red Gum', acacia: 'Flat-top Acacia', baobab: 'African Baobab', mangrove: 'Red Mangrove', banyan: 'Indian Banyan', olive: 'Mediterranean Olive', redwood: 'Coast Redwood', cypress: 'Italian Cypress', poplar: 'Lombardy', aspen: 'Quaking Aspen',
  'horse chestnut': 'Horse Chestnut', conker: 'Horse Chestnut', 'conker tree': 'Horse Chestnut', sakura: 'Cherry Bloom', 'cherry blossom': 'Cherry Bloom', 'cherry tree': 'Cherry', 'date palm': 'Date Palm', 'holly tree': 'Holly', bluebell: 'English Bluebell', daffodil: 'Daffodil', snowdrop: 'Common Snowdrop', poppy: 'Common Poppy', daisy: 'Daisy', foxglove: 'Foxglove', primrose: 'Primrose', heather: 'Common Heather', dandelion: 'Dandelion', thistle: 'Spear Thistle', nettle: 'Stinging Nettle', clover: 'White Clover', buttercup: 'Meadow Buttercup', honeysuckle: 'Wild Honeysuckle', bramble: 'Blackberry Bramble', blackberry: 'Blackberry Bramble', ivy: 'English Ivy', rose: 'Garden Rose', tulip: 'Garden Tulip', peony: 'Chinese Peony', dahlia: 'Garden Dahlia', marigold: 'African Marigold', lavender: 'English Lavender', wisteria: 'Japanese Wisteria', sunflower: 'Common Sunflower', orchid: 'White Moth Orchid', cactus: 'Saguaro', aloe: 'Aloe Vera', fern: 'Lady Fern', bracken: 'Bracken', moss: 'Cushion Moss', mushroom: 'White Mushroom', toadstool: 'Fly Agaric', lichen: 'Golden Shield Lichen', seaweed: 'Bladderwrack', kelp: 'Giant Kelp', coral: 'Staghorn Coral', grass: 'Meadow Fescue', wheat: 'Bread Wheat', corn: 'Maize', eggplant: 'Aubergine', zucchini: 'Courgette', cocoa: 'Cocoa Tree', cacao: 'Cocoa Tree', chocolate: 'Cocoa Tree', coffee: 'Arabica Coffee', tea: 'Tea Bush', cotton: 'Upland Cotton', 'sugar cane': 'Sugarcane', bamboo: 'Moso Bamboo', banana: 'Banana', grape: 'Grapevine', 'water lily': 'White Water Lily', lotus: 'Sacred Lotus', duckweed: 'Common Duckweed', 'victoria lily': 'Amazon Water Lily', 'giant water lily': 'Amazon Water Lily', 'swiss cheese plant': 'Monstera', 'pitcher plant': 'Trumpet Pitcher Plant', sundew: 'Round-leaved Sundew', 'fly trap': 'Venus Flytrap', 'venus fly trap': 'Venus Flytrap', flytrap: 'Venus Flytrap', porcini: 'Porcini', cep: 'Porcini', 'penny bun': 'Porcini', 'ink cap': 'Shaggy Ink Cap', chanterelle: 'Golden Chanterelle', morel: 'Common Morel', puffball: 'Common Puffball', horsetail: 'Water Horsetail', eelgrass: 'Eelgrass', seagrass: 'Eelgrass', larch: 'European Larch', yew: 'English Yew', juniper: 'Common Juniper', monkey: 'Monkey Puzzle', apple: 'Apple Tree', pear: 'Pear', mango: 'Mango', orange: 'Sweet Orange', lemon: 'Lemon', strawberry: 'Garden Strawberry', raspberry: 'Red Raspberry', potato: 'Potato', tomato: 'Tomato', carrot: 'Carrot', onion: 'Onion', 'pampas grass': 'Pampas Grass', reed: 'Common Reed', cattail: 'Broadleaf Cattail', bulrush: 'Broadleaf Cattail', gorse: 'Gorse', lily: 'Martagon Lily', iris: 'Yellow Flag Iris', violet: 'Sweet Violet', cornflower: 'Cornflower', hydrangea: 'Bigleaf Hydrangea', camellia: 'Camellia', hazel: 'Common Hazel', elder: 'Elder', hawthorn: 'Hawthorn', chestnut: 'Sweet Chestnut', sycamore: 'Sycamore', 'plane tree': 'London Plane', ginkgo: 'Ginkgo', magnolia: 'Southern Magnolia', jacaranda: 'Jacaranda', avocado: 'Avocado', coconut: 'Coconut Palm', papyrus: 'Papyrus Sedge', 'string of pearls': 'String of Pearls', 'jade plant': 'Jade Plant', 'prickly pear': 'Prickly Pear', mistletoe: 'Mistletoe', 'christmas tree': 'Norway Spruce', 'joshua tree': 'Joshua Tree', 'pea plant': 'Garden Pea', pea: 'Garden Pea', bean: 'Common Bean', vine: 'Grapevine', 'red hot poker': 'Red Hot Poker', shamrock: 'White Clover', 'rubber plant': 'Rubber Plant', 'forget me not': 'Wood Forget-Me-Not', pansy: 'Pansy', geranium: 'Meadow Cranesbill', chilli: 'Chilli', 'chili pepper': 'Chilli', pepper: 'Bell Pepper', 'cape gooseberry': 'Cape Gooseberry', mint: 'Spearmint', sage: 'Common Sage', thyme: 'Common Thyme', basil: 'Sweet Basil', 'spider plant': 'Spider Plant',
}
/** Earth plants the table lacks: name|botanical name|kind|height|leaf|flower or fruit|middle|traits. Colours #rgb, by eye. */
export const MORE = `
Lime|Citrus × aurantiifolia|tree|4|362|9c4||EY
Hawthorn|Crataegus monogyna|tree|7|463|fee||DKS
Cherry|Prunus avium|tree|12|463|b12||DY
Plum|Prunus domestica|tree|8|463|74a||DY
Damson|Prunus insititia|tree|6|463|438||DY
Peach|Prunus persica|tree|5|583|fa7||DY
Apricot|Prunus armeniaca|tree|6|583|f93||DY
Nectarine|Prunus persica var. nucipersica|tree|5|583|e52||DY
Almond|Prunus dulcis|tree|6|694|fcd||DY
Papaya|Carica papaya|tree|5|473|f83||EYt
Rubber Plant|Ficus elastica|tree|10|243|932||Et
Elder|Sambucus nigra|shrub|5|463|ffd||D
Holly|Ilex aquifolium|tree|9|243|d22||EK
Dogwood|Cornus sanguinea|shrub|3|573|c22||D
Lilac|Syringa vulgaris|shrub|4|473|b8d||DF
Buddleia|Buddleja davidii|shrub|3|586|84b|f93|DW
Privet|Ligustrum vulgare|shrub|2.5|363|ffe||E
Hawkweed|Hieracium umbellatum|flower|0.6|473|fc2||
Chilli|Capsicum annuum|crop|0.8|473|d21||Y
Sweet Potato|Ipomoea batatas|crop|0.5|473|c63||Y
Parsnip|Pastinaca sativa|crop|1|583|eda||Y
Turnip|Brassica rapa|crop|0.45|583|c5a||Y
Swede|Brassica napus|crop|0.5|586|a68||Y
Garlic|Allium sativum|crop|0.6|586|edd||Y
Celery|Apium graveolens|crop|0.6|7a4|cd8||Y
Spinach|Spinacia oleracea|crop|0.3|363|484||Y
Kale|Brassica oleracea acephala|crop|0.7|466|586||Y
Broccoli|Brassica oleracea italica|crop|0.6|575|475||Y
Cauliflower|Brassica oleracea botrytis|crop|0.6|685|ffe||Y
Brussels Sprout|Brassica oleracea gemmifera|crop|0.9|686|7a4||Y
Sweet Pepper|Capsicum annuum grossum|crop|0.8|473|e32||Y
Okra|Abelmoschus esculentus|crop|1.6|573|ff9|a24|Y
Taro|Colocasia esculenta|tropical|1.4|474|9b6||Yt
Yam|Dioscorea alata|crop|1.5|473|a63||Yt
Cassava|Manihot esculenta|crop|2.2|473|c96||Yt
Ginger|Zingiber officinale|herb|1|583|e94||Yt
Turmeric|Curcuma longa|herb|1|584|fa2||Yt
Black Pepper|Piper nigrum|climber|3|363|a22||Yt
Vanilla|Vanilla planifolia|climber|3|573|ee9||Yt
Saffron Crocus|Crocus sativus|flower|0.2|475|a6d|e42|
Star Anise|Illicium verum|shrub|4|363|c84||EYt
Almond Blossom|Prunus dulcis|tree|6|694|fcd||D
Lily of the Nile|Agapanthus africanus|flower|0.9|473|67d||
Daffodil|Narcissus × hybridus|flower|0.45|475|fd2|f91|
Hyacinth|Hyacinthus orientalis|flower|0.3|473|76c||F
Grape Hyacinth|Muscari armeniacum|flower|0.2|574|54b||
Amaryllis|Hippeastrum hybridum|flower|0.6|473|d22|ffd|
Gladiolus|Gladiolus hortulanus|flower|1.1|574|e57||
Freesia|Freesia refracta|flower|0.4|574|fc4||F
Stargazer Lily|Lilium 'Stargazer'|flower|0.9|473|e48|fdd|F
Tiger Lily|Lilium lancifolium|flower|1.2|473|f72|521|
Day Lily|Hemerocallis fulva|flower|0.9|573|f83|fc4|
Hollyhock|Alcea rosea|flower|2|573|d47|fe9|C
Hosta|Hosta sieboldiana|flower|0.6|587|dcf||L
Pansy|Viola × wittrockiana|flower|0.2|473|63b|fd3|
Carnation|Dianthus caryophyllus|flower|0.5|687|e58||F
Sweet William|Dianthus barbatus|flower|0.45|473|c25|fdd|
Hellebore|Helleborus orientalis|flower|0.4|363|b79|dd8|
Delphinium|Delphinium elatum|flower|1.7|473|44c|ffe|C
Monkshood|Aconitum napellus|flower|1.3|363|438||C
Zinnia|Zinnia elegans|flower|0.7|573|e36|fc3|
Aster|Aster amellus|flower|0.5|473|86c|fd3|
Chrysanthemum|Chrysanthemum × morifolium|flower|0.7|473|fb3||
Petunia|Petunia × atkinsiana|flower|0.3|573|a3a||
Geranium Pelargonium|Pelargonium × hortorum|flower|0.5|573|e33||
Bleeding Heart|Lamprocapnos spectabilis|flower|0.7|584|e47|fff|
Morning Glory|Ipomoea purpurea|climber|2.5|473|54c|fef|V
Passionflower|Passiflora caerulea|climber|3|363|dde|53a|V
Clematis|Clematis 'Jackmanii'|climber|3|473|64a||V
Jasmine|Jasminum officinale|climber|3|473|ffe||VF
Bougainvillea|Bougainvillea spectabilis|climber|4|473|d2a||VKt
Hibiscus|Hibiscus rosa-sinensis|shrub|2|363|d23|fc3|Et
Camellia|Camellia japonica|shrub|3|243|d35|fc4|E
Gardenia|Gardenia jasminoides|shrub|1.5|243|ffe||EF
Frangipani|Plumeria rubra|shrub|4|474|ffe|fc3|DFt
Azalea|Rhododendron simsii|shrub|1.3|363|e47||E
Gorse|Ulex europaeus|shrub|1.8|453|fc1||EK
Calla Lily|Zantedeschia aethiopica|flower|0.8|363|fff|fc3|
Lords-and-ladies|Arum maculatum|flower|0.3|363|be8|638|
Titan Arum|Amorphophallus titanum|flower|2.6|473|713|eda|t
Rafflesia|Rafflesia arnoldii|flower|0.5|633|b42|fca|t
Bird's-foot Violet|Viola pedata|flower|0.12|473|86c|fb3|
Red Hot Poker Lily|Kniphofia uvaria|flower|1.2|574|f52|fc3|
Mistletoe|Viscum album|epiphyte|0.7|9a4|ffd||E
Spider Plant|Chlorophytum comosum|tropical|0.4|7a4|ffd||
Aspidistra|Aspidistra elatior|tropical|0.6|363|746||E
Snake Plant|Dracaena trifasciata|succulent|0.8|475|dd7||
Bird's Nest Fungus|Cyathus striatus|fungus|0.015|764|ccb||
Black Truffle|Tuber melanosporum|fungus|0.06|322|432||Y
White Truffle|Tuber magnatum|fungus|0.07|cb8|edb||Y
Common Ink Cap|Coprinopsis atramentaria|fungus|0.12|998|766||
Bay Bolete|Imleria badia|fungus|0.12|a64|842||Y
Death Cap|Amanita phalloides|fungus|0.13|dda|ab5||
Common Stinkhorn|Phallus impudicus|fungus|0.2|eed|564||
Honey Fungus|Armillaria mellea|fungus|0.12|ca6|c93||
Truffle|Tuber aestivum|fungus|0.06|432|a86||Y
Common Butterwort|Pinguicula vulgaris|carnivorous|0.14|9b4|75c|fff|b
Greater Bladderwort|Utricularia vulgaris|carnivorous|0.25|574|fc2|c61|w
Corkscrew Plant|Genlisea aurea|carnivorous|0.2|7a4|fc2|c72|b
Cobra Lily|Darlingtonia californica|carnivorous|0.7|8b4|b53||b
Sago Palm|Cycas revoluta|tree|2.4|363|da6|754|E
Common Juniper|Juniperus communis|tree|4|475|348|865|EC
Tamarack|Larix laricina|tree|14|594|eb4|865|DP
Azolla|Azolla filiculoides|aquatic|0.03|694|b43||w
Floating Fern|Salvinia natans|aquatic|0.04|583|9b6||w
Canadian Waterweed|Elodea canadensis|aquatic|0.6|363|583||w
Tape Grass|Vallisneria spiralis|aquatic|0.6|584|7a5||w
Neptune Grass|Posidonia oceanica|marine|0.8|363|795||wc
Bull Kelp|Nereocystis luetkeana|marine|9|763|ca4||wc
Dulse|Palmaria palmata|marine|0.3|823|b35||wc
Nori|Porphyra umbilicalis|marine|0.2|624|947||wc
Sargassum|Sargassum natans|marine|0.4|973|db4||w
Welwitschia|Welwitschia mirabilis|succulent|0.7|675|b53||d
Christmas Cactus|Schlumbergera × buckleyi|epiphyte|0.3|474|e37||
String of Hearts|Ceropegia woodii|succulent|0.8|586|b8a||
Rose of Jericho|Selaginella lepidophylla|herb|0.1|663|a84||d
Bougainvillea Vine|Bougainvillea glabra|climber|4|473|c3b||VKt
Hop|Humulus lupulus|climber|5|573|bd6||V
Flamingo Plant|Anthurium andraeanum|tropical|0.6|363|e23|fd4|Et
Cape Gooseberry|Physalis peruviana|crop|1|583|fa2||Y
Chinese Lantern|Physalis alkekengi|flower|0.6|583|f62||
Physalis|Physalis philadelphica|crop|0.9|583|ac5||Y
Lemongrass|Cymbopogon citratus|grass|1.1|7a5|bc7||FY
Starfruit|Averrhoa carambola|tree|6|473|fd3||EYt
Dragon Fruit|Selenicereus undatus|cactus|2.5|475|e26|fff|Yt
Passion Fruit|Passiflora edulis|climber|3|473|63a|fc3|VYt
Star Jasmine|Trachelospermum jasminoides|climber|3|243|fff||VEF
Pumpkin Vine|Cucurbita maxima|crop|0.6|473|f82||Y
Hemlock|Conium maculatum|flower|1.8|573|fff||
Giant Hogweed|Heracleum mantegazzianum|flower|3.2|573|fff||
Queen Anne's Lace|Daucus carota|flower|0.9|573|fff|524|
Giant Rhubarb|Gunnera manicata|flower|2.4|463|a53||L
Lungwort|Pulmonaria officinalis|flower|0.25|586|76c||
Sweet Alyssum|Lobularia maritima|flower|0.15|586|fff||L
Spanish Bluebell|Hyacinthoides hispanica|flower|0.4|473|78d||
Rubber Tree|Hevea brasiliensis|tree|22|363|7a4||Dt
`
/** Colours to know a plant by that the table does not carry: its stalks, its cap. { accent } takes the place of flower or fruit. */
export const KNOWN = { Rhubarb: '#d5304a', 'Fly Agaric': '#d3281a', Banana: '#f2c832', 'English Lavender': '#8f74d6', 'Mango': '#f0862e', 'Mediterranean Olive': '#5b5a2e', 'Beetroot': '#a3174f', 'Radish': '#e02d5c', 'Aubergine': '#5a2a86' }
/** Botanical families and a few orders, for names like "Rosaceae" or "a kind of legume": the Earth plant that stands for them. */
export const CLANS = { rosaceae: 'Garden Rose', asteraceae: 'Common Sunflower', compositae: 'Common Sunflower', fabaceae: 'Garden Pea', leguminosae: 'Garden Pea', orchidaceae: 'White Moth Orchid', poaceae: 'Meadow Fescue', gramineae: 'Meadow Fescue', liliaceae: 'Martagon Lily', lamiaceae: 'Spearmint', labiatae: 'Spearmint', brassicaceae: 'Cabbage', cruciferae: 'Cabbage', solanaceae: 'Tomato', apiaceae: 'Carrot', umbelliferae: 'Carrot', cucurbitaceae: 'Pumpkin', cactaceae: 'Saguaro', arecaceae: 'Coconut Palm', palmae: 'Coconut Palm', fagaceae: 'English Oak', betulaceae: 'Silver Birch', sapindaceae: 'Sugar Maple', pinaceae: 'Scots Pine', cupressaceae: 'Italian Cypress', taxaceae: 'English Yew', araucariaceae: 'Monkey Puzzle', myrtaceae: 'River Red Gum', malvaceae: 'Hibiscus', moraceae: 'Indian Banyan', rutaceae: 'Sweet Orange', ericaceae: 'Common Heather', ranunculaceae: 'Meadow Buttercup', papaveraceae: 'Common Poppy', iridaceae: 'Yellow Flag Iris', amaryllidaceae: 'Wild Daffodil', asparagaceae: 'English Bluebell', araceae: 'Lords-and-ladies', bromeliaceae: 'Scarlet Bromeliad', musaceae: 'Banana', zingiberaceae: 'Ginger', cyperaceae: 'Papyrus Sedge', juncaceae: 'Soft Rush', nymphaeaceae: 'White Water Lily', droseraceae: 'Venus Flytrap', lentibulariaceae: 'Greater Bladderwort', crassulaceae: 'Jade Plant', euphorbiaceae: 'Poinsettia', geraniaceae: 'Meadow Cranesbill', violaceae: 'Sweet Violet', caryophyllaceae: 'Carnation', campanulaceae: 'Harebell', boraginaceae: 'Borage', oleaceae: 'Mediterranean Olive', rubiaceae: 'Arabica Coffee', salicaceae: 'Weeping Willow', proteaceae: 'King Protea', passifloraceae: 'Passionflower', cycadaceae: 'Sago Palm', equisetaceae: 'Water Horsetail', fucaceae: 'Bladderwrack', boletaceae: 'Porcini' }
/** Plain kinds of plant as a last resort: a word anywhere in the name -> an Earth plant of that sort. */
export const SORTS = { tree: 'English Oak', wood: 'English Oak', shrub: 'Bigleaf Hydrangea', bush: 'Bigleaf Hydrangea', flower: 'Oxeye Daisy', blossom: 'Cherry Bloom', weed: 'Dandelion', herb: 'Sweet Basil', wort: 'Selfheal', climber: 'English Ivy', creeper: 'English Ivy', vine: 'Grapevine', berry: 'Red Raspberry', nut: 'Walnut', fruit: 'Apple Tree', vegetable: 'Cabbage', root: 'Carrot', bean: 'Common Bean', grass: 'Meadow Fescue', reed: 'Common Reed', sedge: 'Pendulous Sedge', palm: 'Coconut Palm', fern: 'Lady Fern', moss: 'Cushion Moss', lichen: 'Golden Shield Lichen', fungus: 'White Mushroom', mushroom: 'White Mushroom', seaweed: 'Bladderwrack', alga: 'Sea Lettuce', coral: 'Staghorn Coral', cactus: 'Saguaro', succulent: 'Mexican Snowball', pondweed: 'Hornwort', orchid: 'White Moth Orchid', lily: 'Martagon Lily', pine: 'Scots Pine', gum: 'River Red Gum' }
