// ==UserScript==
// @name         Flag texture packs
// @namespace    flag-texture-packs
// @version      1.5.0
// @description  Puts texture packs and mixes from the gallery on with one press, on the game's own textures page. It never runs inside a game.
// @license      MIT
// @homepageURL  https://opentaggames.github.io/flag-texture-packs/
// @updateURL    https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js
// @downloadURL  https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js
// @match        https://tagpro.koalabeast.com/textures/
// @match        https://opentaggames.github.io/flag-texture-packs/*
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_xmlhttpRequest
// @connect      opentaggames.github.io
// ==/UserScript==

/* What this script does:
   - In the gallery: "Put it on" opens the game's textures page. There the script fills in the nine boxes and presses Import Textures for you.
     Only when that page has answered that it is saved does the script say that a pack is on. It never runs inside a game.
   - The tiles of a mix come from several packs, but the game takes one picture for them: it shows those of the pack the walls are from.
   - "Back to mine": puts the nine addresses back that stood there before the first pack.
   - On the game's textures page: a shelf with every pack of the gallery, your favorites and saved mixes. One press puts a pack on: the script fills
     in the nine boxes and presses Import Textures for you. "My packs" there is for packs of your own: save the textures you use now, paste the addresses of pictures,
     or take packs from a line of text a friend sent you.
   What it keeps, in your browser only: what is on, favorites, saved mixes, the key, your textures from before, the list of packs (in the script's own store); your own
   packs and one choice (localStorage of the textures page); the nine addresses for Undo (in the tab).
   What it loads: the list of packs from the gallery once a day (names, colors and categories, never code), and the pictures of the packs.
   It reads nothing about you and sends nothing about you. What you share, you copy and send yourself.
   This is an unofficial fan script. It is not made by the makers of the game. */
(function () {
  'use strict';

  /* ======================= ADD YOUR OWN PACKS HERE, if you like to write code =======================
     One line a pack: its name, then its nine addresses in the order of the boxes on the textures page (tiles, speed pad, red and blue
     speed pad, portal, red and blue portal, splats, gravity well). Leave an address empty, '', to use the game's own picture.
     An update of the script overwrites this place: keep a copy of your lines, or save the packs on the shelf instead. Example:
       ['My first pack', 'https://i.imgur.com/aaaaaaa.png', '', '', '', '', '', '', '', ''],
       ['My second pack', 'https://i.imgur.com/bbbbbbb.png', 'https://i.imgur.com/ccccccc.png', '', '', '', '', '', '', ''], */
  const MY_PACKS = [
  ];
  /* =================================================================================================== */

  /* The gallery: the address of the folder that holds packs/ and previews/. To use a folder of your own, change the address here and in the
     @match line above. The host must allow other sites to read the pictures (Access-Control-Allow-Origin: *). */
  const BASE = 'https://opentaggames.github.io/flag-texture-packs/', HOME = new URL(BASE).origin;
  /* the pages that may ask this script to put a pack on */
  const PAGES = [BASE];
  /* the packs: id, name, maker, looks, categories, colors, row in the sheets of small pieces. tools/build.py writes this line and docs/list.json */
  const BUILT_IN = {"made":1797996824,"categories":[["cute","Girly and cute"],["clean","Clean and flat"],["precision","Precision"],["materials","Materials"],["nature","Nature and seasons"],["neon","Dark and neon"],["food","Food and fun"],["retro","Retro"],["classic","Classic and community"]],"packs":[["mint-stripe","Mint Stripe","",["day","painted"],["food","cute"],["ace5d1","f9ecd6","b07d3b","71636d","d23c55"],0],["red-canyon","Red Canyon","",["day","painted"],["nature"],["b36c4e","ebca9b","847351","7e7485","af4c46"],1],["ice-cave","Ice Cave","",["dark","painted"],["nature"],["e2ecf5","243b4b","8a8f6c","677b8c","e44a62"],2],["log-cabin","Log Cabin","",["dark","painted"],["materials"],["70573d","495151","9c8e5f","7e808f","f06a7d"],3],["eight-bit-brick","Eight Bit Brick","",["dark","pixel","painted"],["retro"],["71718b","242438","897b39","61616f","e72727"],4],["cut-grass","Cut Grass","",["dark","painted"],["nature"],["235b34","193c35","777d3c","676d69","f06a78"],5],["night-garden","Night Garden","",["dark","painted"],["nature","neon"],["3d3b62","2b344c","9c8e5f","7e7f8e","f06a7d"],6],["pixel-temple","Pixel Temple","",["dark","pixel","painted"],["retro"],["8e9880","556050","958860","7d7f8f","f06a7d"],7],["daylight","Daylight","",["day","flat"],["clean","precision"],["9299a3","f8f9fb","a28938","9395a6","af4c46"],8],["blue-slate","Blue Slate","",["dark","flat"],["clean","precision"],["4b5878","232a3d","eacf70","b1aeba","e4445a"],9],["pixel-glacier","Pixel Glacier","",["day","pixel","painted"],["retro","nature"],["aecce3","dbe8f0","7d704a","7d7f8f","af4c46"],10],["waffle","Waffle","",["day","painted"],["food"],["c38e61","f2e3cc","85774d","838393","af4c46"],11],["amethyst","Pixel Amethyst","",["dark","pixel","painted"],["retro","materials"],["564d84","413f5f","958860","7d7f8f","f06a7d"],12],["pink-pearl","Pink Pearl","",["day","painted"],["cute","materials"],["af82a4","f0e9f0","aa8155","6f6074","d23c55"],13],["circuit-board","Circuit Board","",["dark","painted"],["materials","neon"],["25292f","0f3c28","766e31","63686c","f06c7d"],14],["sandstone","Sandstone","",["day","painted"],["materials","nature"],["ab7951","e4c496","9e7436","645b5f","c43051"],15],["key-pattern","Key Pattern","",["day","pixel","painted"],["materials"],["978a83","dcddce","7d704a","7d7f8f","af4c46"],16],["pixel-bamboo","Pixel Bamboo","",["day","pixel","painted"],["retro","nature"],["9aa864","d2d2bd","7d704a","7d7f8f","af4c46"],17],["lava-rock","Lava Rock","",["dark","painted"],["materials","nature"],["44373c","5c5559","928560","6f6e7a","f06a7d"],18],["high-contrast","High Contrast","",["dark","flat","neon"],["precision","clean","neon"],["ffffff","000000","ffe600","ba2eab","e72020"],19],["blue-reef","Blue Reef","",["day","pixel","painted"],["nature"],["6d73a0","d3e8e1","7d704a","7d7f8f","af4c46"],20],["rooftops","Rooftops","",["dark","painted"],["materials"],["93543d","27273a","7e7146","68666e","f06a7d"],21],["brass-works","Brass Works","",["dark","painted"],["materials"],["b1925e","57535d","918561","6e6e7b","f06a7d"],22],["neon-edge","Neon Edge","",["dark","painted","neon"],["neon"],["192238","0f1727","6e7a4b","606673","e9536e"],23],["plain-paper","Plain Paper","",["day","flat"],["clean","cute"],["8b8476","ebe4d6","a37807","9395a6","d74045"],24],["harbor-wall","Harbor Wall","",["day","painted"],["materials"],["65778b","d9d2c4","827346","808191","af4c46"],25],["moon-base","Moon Base","",["day","painted"],["materials","clean"],["d1d6dc","a1a3a9","978047","595c64","af4c46"],26],["graveyard","Graveyard","",["dark","pixel","painted"],["nature","neon"],["5e647c","464c5d","958860","7d7f8f","f06a7d"],27],["pebble-wall","Pebble Wall","",["day","pixel","painted"],["materials"],["7e7870","cccfb9","7d704a","7d7f8f","af4c46"],28],["red-planet","Red Planet","",["day","painted"],["nature"],["5d6379","e3c0a0","86794c","615e64","af4c46"],29],["autumn-brick","Autumn Brick","",["day","painted"],["materials","nature"],["776055","c4ac89","817346","808090","af4c46"],30],["windmill","Windmill","",["day","pixel","painted"],["materials"],["65818f","dcd7c9","7d704a","7d7f8f","af4c46"],31],["snow-field","Snow Field","",["day","pixel","painted"],["nature"],["b6c5d7","cbd6e3","7d704a","7d7f8f","af4c46"],32],["savanna","Savanna","",["day","painted"],["nature","materials"],["91633d","dbc792","987129","645a53","af4c46"],33],["slate-garden","Slate Garden","",["day","painted"],["nature","clean"],["565a6f","e2dcd4","827346","808191","af4c46"],34],["pixel-timber","Pixel Timber","",["dark","pixel","painted"],["retro","materials"],["6b523a","474f4f","958860","7d7f8f","f06a7d"],35],["iron-forge","Iron Forge","",["dark","painted"],["materials"],["493631","27201f","796431","6e6661","e3446f"],36],["midnight","Midnight","",["dark","painted"],["neon","materials"],["252f42","0f131e","705f31","545a65","c33945"],37],["bog","Bog","",["dark","painted"],["nature"],["4a5d29","132123","756930","62655d","f06a7d"],38],["old-ruins","Old Ruins","",["day","pixel","painted"],["materials"],["a8a38d","d7d1bc","7d704a","7d7f8f","af4c46"],39],["bank-lines","Bank Lines","",["dark","flat"],["precision"],["46507a","191e31","e9bd35","e6e7e9","ee626d"],40],["bright-room","Bright Room","",["day","flat"],["precision"],["000000","fcfcfc","8a5f08","1a1a1a","a10b23"],41],["clear-teams","Clear Teams","",["dark","flat"],["precision"],["55555f","1e1e22","eee697","e7e7e8","ea8962"],42],["exact-dark","Exact Dark","",["dark","flat"],["precision"],["465062","1a1d23","e9bd35","e7e7e8","ea5d66"],43],["exact-light","Exact Light","",["day","flat"],["precision"],["8d96a3","e5e7eb","a6770a","191919","b32737"],44],["exact-plain","Exact Plain","",["dark","flat"],["precision"],["566072","20242c","e9bd35","e8e8e9","ed666e"],45],["half-dots","Half Dots","",["dark","flat"],["precision"],["3f5358","151a1e","e9bd35","e6e7e7","ea5d66"],46],["late-night","Late Night","",["dark","flat"],["precision"],["25221e","0e0c0b","a08333","bab1a0","b04f52"],47],["outlines","Outlines","",["dark","flat"],["precision"],["08090b","111317","e9bc35","ffffff","ff5560"],48],["thick-marks","Thick Marks","",["dark","flat"],["precision"],["4a5569","1c1f25","eac038","dedfe0","f3757d"],49],["touch-shapes","Touch Shapes","",["dark","flat"],["precision"],["6b7586","262a31","caa639","cacbcc","e14a54"],50],["ballrings","Ball rings","",["day","painted"],["precision"],["15221c","cfdad1","8a7420","4f5659","97293e"],51],["birchply","Birch ply","",["day","painted"],["clean","materials"],["e6d1ac","e0e7ec","99874f","7b7a81","9c3448"],52],["brushedbrass","Brushed brass","",["dark","painted"],["materials"],["b59144","212d28","837234","9e9992","c96d7c"],53],["bubblebath","Bubble bath","",["day","painted"],["cute"],["73b6c6","e6eee7","879062","6d7d89","9b3246"],54],["contourwalls","Contour walls","",["dark","painted"],["precision","neon"],["0d1213","2a2f33","8a7a38","95beac","ce7987"],55],["corduroy","Corduroy","",["dark","painted"],["materials","clean"],["ae8a5d","28201b","89733b","797271","c76878"],56],["crushedvelvet","Crushed velvet","",["day","painted"],["materials","cute"],["77204e","ede4d2","9f7038","604a5c","9e3d50"],57],["distancebands","Distance bands","",["dark","painted"],["precision"],["b38b48","15262e","897c3c","c3bdad","c86c7b"],58],["dressingroom","Dressing room","",["dark","painted"],["cute","neon"],["ce778b","301c2d","8f7640","aa97a2","c86a79"],59],["duskplaster","Dusk plaster","",["dark","painted"],["clean","neon"],["677aa0","252e41","7f7753","797b86","c86b7a"],60],["enamelblossom","Enamel blossom","",["day","painted"],["cute","nature"],["b5bfc0","f2f0f0","938850","73707d","a04153"],61],["foldedsteel","Folded steel","",["dark","painted"],["materials"],["9098a0","2e2019","85723c","9e9897","cd7684"],62],["goldmended","Mended with gold","",["day","painted"],["materials","clean"],["455356","ebe3d6","776e40","696465","9a3044"],63],["hazardmarks","Hazard marks","",["dark","painted"],["precision","clean"],["a1a1a1","313131","8a7836","aabb4e","c86c7b"],64],["hydrangea","Hydrangea","",["day","painted"],["cute","nature"],["9c99b3","ebeae2","8c7d60","6c6f86","a14557"],65],["leadedglass","Leaded glass","",["day","painted"],["materials"],["a38370","e8e4da","786633","7b7472","a4485a"],66],["linen","Linen","",["day","painted"],["clean","materials"],["c5b492","f1ede3","99874d","585a61","992d42"],67],["loosepearls","Loose pearls","",["dark","painted"],["cute","materials"],["d1c8cb","18363e","837d50","7d8087","c96e7d"],68],["macaronstacks","Macaron stacks","",["day","painted"],["cute","food"],["958d93","f0eaf3","b08f5c","86788a","9b3448"],69],["middlegrey","Middle grey","",["day","painted"],["precision","clean"],["1e242a","88939d","8d8140","707070","9b3246"],70],["morningfog","Morning fog","",["day","painted"],["clean"],["c7d2db","d8e0e3","8f8456","6f7482","9b394c"],71],["paperlayers","Paper layers","",["dark","painted"],["clean","neon"],["83beb4","16282c","858a5a","93969a","c87583"],72],["paperrosettes","Paper rosettes","",["day","painted"],["cute","materials"],["c1b6b0","f4ece5","9c816b","6b606f","a34355"],73],["paperscreens","Paper screens","",["dark","painted"],["clean","materials"],["bfac86","2b211c","7e6833","a39395","ca707f"],74],["pouredconcrete","Poured concrete","",["day","painted"],["clean","materials"],["afb1b2","e9eae6","8b7946","787171","972b3f"],75],["puffyhearts","Puffy hearts","",["day","painted"],["cute"],["c57586","f6eed8","b5734b","846371","a04455"],76],["reachline","Reach line","",["dark","painted"],["precision","clean"],["525f70","20252c","897838","bac4c7","c76878"],77],["rhinestones","Rhinestones","",["dark","painted"],["cute","neon"],["ae94ac","26242c","796a3f","9f949e","cd7e8b"],78],["ribbonweave","Ribbon weave","",["day","painted"],["cute","materials"],["c5aaad","dfdaec","b18457","7e6b79","9d384b"],79],["riverstones","River stones","",["dark","painted"],["nature","clean"],["7e8581","222926","807645","828387","c86c7b"],80],["ruleredge","Ruler edge","",["day","painted"],["precision","clean"],["858e9e","e4e7ea","8c7228","575b63","9a3145"],81],["soapstone","Soapstone","",["day","painted"],["clean","materials"],["9ab1a6","e8ece2","8f864c","5b6067","982b40"],82],["terracotta","Terracotta","",["day","painted"],["materials","nature"],["b76842","d5e6e1","9b6c2c","726161","a14355"],83],["thirds","Thirds","",["dark","painted"],["precision"],["9d8dbb","282335","8d793d","afadbb","c86979"],84],["tortoiseshell","Tortoiseshell","",["day","painted"],["materials"],["de9d47","f1eadb","87601e","6b5c59","9a3044"],85],["twotonetiles","Two-tone tiles","",["day","painted"],["precision","clean"],["203a66","ddd1bc","887230","59503d","9a3346"],86],["verdigris","Verdigris","",["dark","painted"],["materials","nature"],["589584","282b31","80723c","797473","ca707e"],87],["washi","Washi","",["day","painted"],["materials","clean"],["a89b8c","eee8db","847952","86787d","9e374b"],88],["wetasphalt","Wet asphalt","",["dark","painted"],["materials","neon"],["525a62","171d23","83753e","7b766e","c96f7d"],89],["whitewalls","White walls","",["dark","painted"],["precision","clean"],["e4e9ef","15274a","887a42","b7bac0","c8717f"],90],["_classic","Classic","LuckySpammer",["day","painted"],["classic"],["787878","d0d0d0","b87d18","444444","c41919"],-1],["_plumb","Plumb","SuperTed",["day","flat"],["classic","clean"],["5c6566","bcc2c6","f0bb25","3e4546","dc4737"],-1],["_pastelpro","PastelPro","SuperTed",["day","flat"],["classic","clean","cute"],["989796","e4e4e4","f0c49d","777777","c6002b"],-1],["_musclescupog","Muscle's Cup OG","MuscleCups",["day","flat"],["classic","clean"],["4f4e55","e6e7e8","f5e58f","171618","b3413b"],-1],["_musclescupgradients","Muscle's Cup Gradients","MuscleCups",["day","flat"],["classic","clean"],["4f4e55","e1e1e5","e3d8bc","171618","b25647"],-1],["_flat","Flat","why",["day","flat"],["classic","clean"],["525252","e4e4e4","ffc016","292929","d83e3e"],-1],["_element","Element+","MagicPigeon",["day","flat"],["classic","clean"],["707070","cbcbcb","3f3f3f","393939","ce3131"],-1],["_mltplive","MLTP Live","Ron Spawnson",["day","painted"],["classic"],["565656","e1e0e4","e3d8bc","545454","eb5248"],-1],["_cmyk","CMYK","MagicPigeon",["day","flat"],["classic","clean"],["8a8a8a","e7e7e7","ffdb29","838382","cb0a0a"],-1],["_celeste","Celeste","MagicPigeon",["day","flat"],["classic","clean"],["414141","d9d9d9","ffff3b","737373","e41313"],-1],["_sniperpack","Sniper Pack","DOKE",["day","flat"],["classic","clean","precision"],["272727","d0d0d0","bcc100","696969","e21414"],-1],["_isometric","Isometric","mtbkr24",["day","painted"],["classic"],["565656","d3d3d4","e0cdb2","838382","eb5248"],-1],["_corallight","Coral Light","MagicPigeon",["day","painted"],["classic"],["555555","a6a6a6","ddad0a","1d1d1d","d71616"],-1],["_plique","Plique","Despair",["day","painted"],["classic"],["56565a","bbbbbb","7e7c65","747473","8f0000"],-1],["_starlight","Starlight","MagicPigeon",["dark","flat","neon"],["classic","neon"],["4c4c4c","444444","b6fc00","577400","dcdcdc"],-1],["_sparkle","Sparkle","MagicPigeon",["dark","flat"],["classic","neon"],["212121","272727","9b9400","7e7e7e","ea2626"],-1],["_mtbad","MTBad","mtbkr24",["day","flat"],["classic","clean"],["585b6d","afb4c5","f3c680","757681","da1f24"],-1],["_sketch","Sketch+","MagicPigeon",["day","painted"],["classic"],["adadad","d6d6d7","857619","2d2d2d","9b1120"],-1],["_crystal","Crystal","MagicPigeon",["day","flat"],["classic","clean"],["b2b2b2","e7e7e7","e8c234","9a9a9a","e13c3c"],-1],["_electric","Electric","Bug",["dark","flat","neon"],["classic","precision","neon"],["333333","37383d","fff94e","dcddde","c357aa"],-1],["_flatbug","Flat (Bug)","Bug",["day","flat"],["classic","clean","cute"],["d1d3d4","fefefe","e3d925","595959","ec008c"],-1],["_camspplight","CamsPP Light","Cam",["day","flat"],["classic","precision"],["3e3e3e","d0d0d0","c8c98e","5c5c5c","d04747"],-1],["_coral","Coral","MagicPigeon",["dark","flat","neon"],["classic","precision","neon"],["000000","020202","fff180","7b7b7b","e41c1c"],-1],["_camsppold","CamsPP Old","Cam",["day","flat"],["classic"],["3c3c3c","c8c6cd","b8ba45","575659","7a0000"],-1],["_camsppdark","CamsPP Dark","Cam",["dark","painted"],["classic","precision","neon"],["787878","060606","a1a267","7f7f7f","e26565"],-1],["_sharp","Sharp","MagicPigeon",["day","flat"],["classic","clean"],["a7a7a7","d3d3d3","f3ba00","828282","f53f38"],-1],["_mural","Mural","DaEvil1",["day","painted"],["classic","materials"],["12202e","bfad9e","cc8600","47392c","761313"],-1],["_circlejerk","Circlejerk","Bizkut and Ion",["day","painted"],["classic","food"],["797489","b7b7b7","7f6c2c","1c0707","981e1e"],-1],["_supreme","Supreme","bicycle",["day","painted"],["classic","neon"],["600096","c5c6d9","f3ba00","3e4546","dc4737"],-1],["_terminalpx","TerminalPX","pooppants",["dark","flat"],["classic","clean","neon"],["666666","262626","5e5235","808080","fa2424"],-1],["_bold","Bold","MagicPigeon",["day","flat"],["classic","clean"],["3e3e3e","e0e0e0","fffc39","087608","9e1313"],-1],["_maxima","Maxima","MagicPigeon",["day","flat"],["classic","clean"],["56565a","c8c7c4","91d033","145a2b","d82931"],-1],["_mumbo","Mumbo","MagicPigeon",["day","flat"],["classic","clean","food"],["ababab","d7d7d7","16e751","737373","efa500"],-1],["_24k","24K","MagicPigeon",["day","flat"],["classic","clean"],["6c6c6d","c7c4cb","f3ba00","2c2c2c","e51c1c"],-1],["_turbo","Turbo","Ooops",["day","painted"],["classic","materials"],["5a5c62","9eabaf","71a96e","2c292a","cb2310"],-1],["_nom","nom","anom",["dark","flat"],["classic","clean","neon"],["161616","212121","f7e836","cccccc","d64a5c"],-1],["_precisiondark","Precision Dark","Peach Fuzz",["dark","flat","neon"],["classic","precision","neon"],["0d1017","1c1c1c","fefabe","7b5f60","e18798"],-1],["_chip","Chip","anom",["day","flat"],["classic","clean"],["202020","afafaf","cdb117","cccccc","df6666"],-1],["_wave","Wave","Waterwheel",["dark","painted","neon"],["classic","neon"],["231550","0d0434","d7c40c","9d9d9d","fd4e6a"],-1],["_bowling","Bowling","_Coffee_",["day","painted"],["classic","materials","food"],["260808","b7b7b8","f7ed0b","0a0a0b","cb3935"],-1],["_xmas","Xmas","jazzz",["day","painted"],["classic","nature","food"],["51573d","b2b2b2","9f8a01","1c1c1c","d78e89"],-1],["_yinyang","Yin & Yang","_Coffee_",["day","painted"],["classic"],["3a3a3a","cccdcd","f7ec00","0f1010","c23d3a"],-1],["_twine","Twine","Flaccid Trip",["dark","flat","neon"],["classic","precision","neon"],["000000","1a1a1a","b256d1","86d29b","dc5454"],-1],["_supremeshine","Supreme Shine","Flaccid Trip",["dark","flat","neon"],["classic","neon"],["100614","505161","b256d1","30b064","e0675b"],-1],["_ancientgems","Ancient Gems","Flaccid Trip ft. jazzz",["day","painted"],["classic","materials"],["9a6740","d4b491","d5a811","645029","82231e"],-1],["_return","Return","Flaccid Trip",["dark","painted"],["classic","materials"],["c5c5c5","222222","b256d1","00bd3c","ff4032"],-1],["_spongepack","Spongepack","_Coffee_",["day","flat"],["classic","clean"],["161616","d0d0d0","f3c680","696969","912036"],-1],["_granata","Granata","_Coffee_",["day","painted"],["classic","materials"],["252525","c1c1c1","efe918","353535","945654"],-1],["_afloat","Afloat","Pingu",["day","painted"],["classic","nature"],["505050","85d6d6","f3ba00","052908","b23838"],-1],["_jello","Jello","MC Ride",["day","flat"],["classic","clean"],["3f3f3f","cecece","c2a729","616161","d62020"],-1],["_softpaint","Softpaint","Xcissors ft. anom",["day","painted"],["classic","clean","cute"],["6b6b6b","e4e4e4","ecc574","555555","da756e"],-1],["_briochedeluxe","Brioche Deluxe","Bumballbee and Brioche",["dark","flat","neon"],["classic","precision","neon"],["000000","090909","c0a64c","00b400","ff3232"],-1],["_briochelight","Brioche Light","Brioche",["day","flat"],["classic","precision"],["555555","a4a4a4","99995a","007400","250000"],-1],["_briocheextralight","Brioche Extra Light","Brioche",["day","flat"],["classic","clean"],["424242","d2d2d2","a4a027","8d8d8d","7b1515"],-1],["_funko","Funko","MC Ride",["day","flat"],["classic","clean"],["999999","e4e4e4","ebbe44","646464","d55555"],-1],["_tagpronextclassic","TagPro Next Classic","KoalaBeast, MagicPigeon, Ronding",["day","flat"],["classic"],["9a9a9a","e5e6e4","baae8e","625f65","e35d43"],-1],["_blacklight","Blacklight","MC Ride",["dark","flat"],["classic","neon"],["3f3f3f","212121","a756c3","7d8a8c","bd4138"],-1],["_purple","Purple","SuperTed & mc ride",["day","flat"],["classic","clean","cute"],["606a6b","bcc2c6","c4bfa0","3e4546","9f81ed"],-1],["_grace","Grace","Moosen",["day","painted"],["classic"],["7a8483","e5e6e6","e6ab0b","010101","ec4c31"],-1],["_classique","Classique","LuckySpammer & bash#",["day","painted"],["classic"],["787878","d0d0d0","88772d","616162","c02121"],-1]]};
/* >>> shared */
/* the pieces of a mix, in the order of the names in its link. cells: column and row in tiles.png. The order never changes, or old links break */
const PARTS = [
  { k: 'walls', name: 'Walls' },
  { k: 'floor', name: 'Floor', cells: [[13, 4]] },
  { k: 'team', name: 'Team tiles', cells: [[14, 4], [15, 4], [13, 5], [14, 5], [15, 5]] },
  { k: 'gates', name: 'Gates', cells: [[12, 3], [13, 3], [14, 3], [15, 3]] },
  { k: 'button', name: 'Buttons', cells: [[13, 6]] },
  { k: 'bomb', name: 'Bombs', cells: [[12, 1], [12, 2]] },
  { k: 'spike', name: 'Spikes', cells: [[12, 0], [13, 0]] },
  { k: 'power', name: 'Power-ups', cells: [[12, 4], [12, 5], [12, 6], [12, 7], [12, 8]] },
  { k: 'flags', name: 'Flags', cells: [[13, 1], [14, 1], [15, 1], [13, 2], [14, 2], [15, 2], [14, 6], [15, 6], [14, 7], [15, 7], [14, 8], [15, 8]] },
  { k: 'balls', name: 'Balls', cells: [[14, 0], [15, 0], [12, 9], [13, 9], [12, 10], [13, 10]] },
  { k: 'pads', name: 'Boosts', files: ['speedpad', 'speedpadred', 'speedpadblue'] },
  { k: 'portals', name: 'Portals', files: ['portal', 'portalred', 'portalblue', 'gravitywell'] },
  { k: 'splats', name: 'Splats', files: ['splats'] },
];
const IN_TILES = 10; /* the first ten lie in the tiles picture */
/* packs by other makers stay where they are: in their public repository, at one fixed state. Their names begin with _ in a link */
const THEIRS = 'https://raw.githubusercontent.com/TagPro-gg/tagpro-texture-packs/0ceb185cf4e2f404982ae79c9743f97983762ac4/';
/* only these of them have a gravity well; the others get the first one */
const WELLS = ['classic', 'briochedeluxe', 'celeste', 'flat', 'grace', 'sniperpack', 'sparkle', 'turbo'];
const pictureAt = (base, id, file) => (id[0] !== '_' ? `${base}packs/${id}/${file}.png` : `${THEIRS}${file === 'gravitywell' && !WELLS.includes(id.slice(1)) ? 'classic' : id.slice(1)}/${file}.png`);
/* a mix as text: a pack for each piece. One pack for all is written once */
const mixText = (ids) => (ids.every((id) => id === ids[0]) ? ids[0] : ids.join('.'));
function readMix(text, many = PARTS.length) {
  const ids = String(text).split('.'); if (ids.length === 1) while (ids.length < many) ids.push(ids[0]);
  return ids.length === many && ids.every((id) => /^_?[a-z0-9][a-z0-9-]{1,39}$/.test(id)) ? ids : null;
}
/* the nine addresses of a mix, each a plain address of a picture. A tiles picture out of several packs has none: then it is that of the walls' pack */
function mixAddresses(base, ids) {
  const at = { tiles: pictureAt(base, ids[0], 'tiles') };
  PARTS.slice(IN_TILES).forEach((p, i) => p.files.forEach((f) => { at[f] = pictureAt(base, ids[IN_TILES + i], f); }));
  return ['tiles', 'speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue', 'splats', 'gravitywell'].map((f) => at[f]);
}
/* wall pieces with an open half: column, row, corner of the tile and shape, in base 36. Some packs paint their own floor there and behind their gates */
const SLOPES = 'mg01 ak09 dk17 1g13 3d29 dh21 ah33 kd37 ce09 be17 9b29 9c13 b521 c533 eb37 ec01 gh37 8a09 4001 hg17 6g09 j013 7h29 fa17 fd21 ji13 df29 ij33 5j21 af37 8d33 4i01 mj37 lk17 cg01 bg13 1j29 2k09 nh21 ni17 gd33 fe13 bl29 cl37 7d21 8e01 0h33 0i09 kl37 hc13 3l29 6c01 9f21 8809 ef33 f817'.split(' ').map((s) => [...s].map((c) => parseInt(c, 36)));
const paper = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
/* a tiles picture with the pack's own floor taken out of those places, so that another floor shows there without a seam */
function withoutFloor(picture) {
  const [c, g] = paper(640, 440); g.drawImage(picture, 0, 0); const im = g.getImageData(0, 0, 640, 440), a = im.data, gone = [];
  const check = (x, y, u, v) => { const i = (y * 640 + x) * 4, f = ((160 + v) * 640 + 520 + u) * 4; if (a[i + 3] > 250 && a[f + 3] > 250 && [0, 1, 2].every((n) => Math.abs(a[i + n] - a[f + n]) <= 14)) gone.push(i + 3); };
  for (const [q, r, k, shape] of SLOPES) for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
    const u = x + (k === 1 || k === 2 ? 20 : 0), v = y + (k > 1 ? 20 : 0), s = u + v + 1;
    if (shape === 7 ? s > 40 : shape === 3 ? s < 40 : shape === 9 ? v > u : u > v) check(q * 20 + x, r * 20 + y, u, v);
  }
  for (let n = 0; n < 4; n++) for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) check(480 + n * 40 + x, 120 + y, x, y);
  /* a few packs paint their floor round a bomb or a button: there it goes away from the edge inwards, up to the piece itself */
  for (const { k, cells } of PARTS) if (['button', 'bomb', 'spike', 'power', 'flags'].includes(k)) for (const [c, r] of cells) {
    const alpha = (x, y) => a[((r * 40 + y) * 640 + c * 40 + x) * 4 + 3]; if (![[0, 0], [39, 0], [0, 39], [39, 39]].every(([x, y]) => alpha(x, y) > 250)) continue;
    const next = [], met = new Set(); for (let n = 0; n < 40; n++) next.push([n, 0], [n, 39], [0, n], [39, n]);
    while (next.length) {
      const [x, y] = next.pop(); if (x < 0 || y < 0 || x > 39 || y > 39 || met.has(y * 40 + x)) continue; met.add(y * 40 + x);
      const many = gone.length; check(c * 40 + x, r * 40 + y, x, y); if (gone.length > many) next.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  for (const i of gone) a[i] = 0;
  g.putImageData(im, 0, 0); return c;
}
/* pictures: the tiles pictures of the ten packs, in the order of PARTS */
function layTiles(pictures) {
  const [c, g] = paper(640, 440), floor = pictures[1], done = new Map();
  const clean = (p) => { if (!done.has(p)) done.set(p, withoutFloor(p)); return done.get(p); };
  PARTS.slice(0, IN_TILES).forEach((p, i) => {
    const from = ['floor', 'team', 'balls'].includes(p.k) ? pictures[i] : clean(pictures[i]);
    if (i === 0) g.drawImage(from, 0, 0, 480, 440, 0, 0, 480, 440);
    else for (const [x, y] of p.cells) {
      if (p.k === 'gates') g.drawImage(floor, 520, 160, 40, 40, x * 40, y * 40, 40, 40);
      g.drawImage(from, x * 40, y * 40, 40, 40, x * 40, y * 40, 40, 40);
    }
  });
  return c;
}
/* a picture another page may read */
const getPicture = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
/* "Surprise me": a floor, then walls and pieces whose colors suit it and can be told from it. Every pack has id, tags and tones */
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), bright = ([r, b, c]) => 0.21 * r + 0.72 * b + 0.07 * c;
function hue([r, q, b]) { const hi = Math.max(r, q, b), d = hi - Math.min(r, q, b); return { much: hi ? d / hi : 0, h: !d ? 0 : 60 * (hi === r ? ((q - b) / d + 6) % 6 : hi === q ? (b - r) / d + 2 : (r - q) / d + 4) }; }
/* 0: the colors suit each other; near 1: they do not. Gray suits all; else neighbors and opposites on the color wheel */
function clash(a, b) { const p = hue(a), q = hue(b); if (p.much < 0.14 || q.much < 0.14) return 0.12; const d = Math.abs(((p.h - q.h + 540) % 360) - 180); return Math.min(d / 60, Math.abs(d - 180) / 40, 1); }
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/* their boosts or portals bring a piece of their own floor along, so they are only taken by hand */
const OWN_FLOOR = ['_musclescupgradients', '_mltplive', '_isometric', '_briochelight', '_purple'];
function surpriseMix(packs, pool) {
  const some = (list) => list[Math.floor(Math.random() * list.length)], tone = (p, i) => rgb(p.tones[i]), kind = (p) => (p.tags.includes('neon') ? 'neon' : p.tags.includes('painted') ? 'painted' : 'flat');
  const best = (score, not = []) => { const free = pool.filter((p) => !not.includes(p)), l = (free.length ? free : pool).map((p) => [score(p), p]).sort((a, b) => a[0] - b[0]); return some(l.slice(0, Math.min(9, Math.ceil(l.length / 3))))[1]; };
  const floor = some(pool), f = tone(floor, 1), style = (p) => (kind(p) === kind(floor) ? 0 : 0.35);
  const dark = bright(f) < 115, apart = (c, need) => Math.max(0, need - far(c, f)) / 25;
  const walls = best((p) => clash(tone(p, 0), f) + Math.max(0, 38 - Math.abs(bright(tone(p, 0)) - bright(f))) / 12 + style(p) + Math.random() * 0.5, [floor]);
  const small = best((p) => clash(tone(p, 2), f) * 0.4 + apart(tone(p, 2), 90) + apart(tone(p, 3), 70) + style(p) + (p.tags.includes('dark') === dark ? 0 : 0.3) + Math.random() * 0.6, [floor, walls, ...packs.filter((p) => OWN_FLOOR.includes(p.id))]);
  const team = best((p) => apart(tone(p, 4), 110) + style(p) + (p.tags.includes('dark') === dark ? 0 : 0.4) + Math.random() * 0.8, [floor, walls, small]);
  /* team tiles and gates stay with the floor: they are painted on it */
  const from = { walls, floor, team: floor, gates: floor, button: small, bomb: small, spike: small, power: small, pads: small, portals: small, flags: team, balls: team, splats: team };
  return PARTS.map((p) => from[p.k].id);
}
/* <<< shared */

  /* the small map every pack is shown on: sheet, corner, size and place of each piece, in base 36 */
  const SCENE = `0,eg,4g,14,14,14 0,eg,4g,14,28,14 0,eg,4g,14,3c,14 0,eg,4g,14,4g,14 0,eg,4g,14,5k,14 0,eg,4g,14,6o,14 0,eg,4g,14,a0,14 0,eg,4g,14,b4,14
0,eg,4g,14,c8,14 0,eg,4g,14,dc,14 0,eg,4g,14,eg,14 0,eg,4g,14,fk,14 0,eg,4g,14,14,28 0,eg,4g,14,28,28 0,eg,4g,14,3c,28 0,eg,4g,14,4g,28
0,eg,4g,14,5k,28 0,eg,4g,14,6o,28 0,eg,4g,14,7s,28 0,eg,4g,14,8w,28 0,eg,4g,14,a0,28 0,eg,4g,14,b4,28 0,eg,4g,14,c8,28 0,eg,4g,14,dc,28
0,eg,4g,14,eg,28 0,eg,4g,14,fk,28 0,eg,4g,14,14,3c 0,eg,4g,14,28,3c 0,eg,4g,14,3c,3c 0,eg,4g,14,4g,3c 0,eg,4g,14,5k,3c 0,eg,4g,14,6o,3c
0,eg,4g,14,7s,3c 0,eg,4g,14,8w,3c 0,eg,4g,14,a0,3c 0,eg,4g,14,b4,3c 0,eg,4g,14,c8,3c 0,eg,4g,14,dc,3c 0,eg,4g,14,eg,3c 0,eg,4g,14,fk,3c
0,eg,4g,14,14,4g 0,eg,4g,14,28,4g 0,dc,0,14,28,4g 0,eg,4g,14,3c,4g 0,eg,4g,14,4g,4g 0,eg,4g,14,5k,4g 0,eg,4g,14,7s,4g 0,eg,4g,14,8w,4g
0,eg,4g,14,a0,4g 0,eg,4g,14,b4,4g 0,eg,4g,14,c8,4g 0,eg,4g,14,eg,4g 0,eg,4g,14,fk,4g 0,eg,4g,14,14,5k 0,eg,4g,14,28,5k 0,eg,4g,14,3c,5k
0,eg,4g,14,4g,5k 0,eg,4g,14,5k,5k 0,eg,4g,14,6o,5k 0,eg,4g,14,7s,5k 0,eg,4g,14,8w,5k 0,eg,4g,14,a0,5k 0,eg,4g,14,b4,5k 0,eg,4g,14,c8,5k
0,eg,4g,14,dc,5k 0,eg,4g,14,eg,5k 0,eg,4g,14,14,6o 0,eg,4g,14,28,6o 0,eg,4g,14,3c,6o 0,eg,4g,14,4g,6o 0,eg,4g,14,5k,6o 0,eg,4g,14,6o,6o
0,fk,4g,14,7s,6o 0,fk,4g,14,8w,6o 0,eg,4g,14,a0,6o 0,eg,4g,14,b4,6o 0,dc,0,14,b4,6o 0,eg,4g,14,c8,6o 0,eg,4g,14,dc,6o 0,eg,4g,14,eg,6o
0,eg,4g,14,fk,6o 0,eg,4g,14,28,7s 0,eg,4g,14,3c,7s 0,eg,4g,14,4g,7s 0,eg,4g,14,5k,7s 0,eg,4g,14,6o,7s 0,fk,4g,14,7s,7s 0,fk,4g,14,8w,7s
0,eg,4g,14,a0,7s 0,eg,4g,14,b4,7s 0,go,4g,14,c8,7s 0,go,4g,14,dc,7s 0,eg,4g,14,eg,7s 0,eg,4g,14,fk,7s 0,eg,4g,14,14,8w 0,eg,4g,14,28,8w
0,eg,4g,14,3c,8w 0,eg,4g,14,4g,8w 0,eg,4g,14,5k,8w 0,eg,4g,14,6o,8w 0,eg,4g,14,7s,8w 0,eg,4g,14,a0,8w 0,eg,4g,14,b4,8w 0,go,4g,14,dc,8w
0,eg,4g,14,eg,8w 0,eg,4g,14,fk,8w 0,0,7s,k,0,0 0,64,5k,k,k,0 0,64,64,k,k,k 0,0,64,k,0,k 0,6o,5k,k,14,0 0,64,5k,k,1o,0 0,9g,8c,k,1o,k 0,6o,64,k,14,k
0,6o,5k,k,28,0 0,64,5k,k,2s,0 0,9g,bo,k,2s,k 0,a0,8c,k,28,k 0,6o,5k,k,3c,0 0,64,5k,k,3w,0 0,9g,bo,k,3w,k 0,a0,bo,k,3c,k 0,6o,5k,k,4g,0 0,64,5k,k,50,0
0,9g,bo,k,50,k 0,a0,bo,k,4g,k 0,6o,5k,k,5k,0 0,64,5k,k,64,0 0,2s,8c,k,64,k 0,a0,bo,k,5k,k 0,6o,5k,k,6o,0 0,cs,7s,k,78,0 0,8c,ak,k,78,k 0,3c,8c,k,6o,k
0,0,7s,k,a0,0 0,64,5k,k,ak,0 0,9g,8c,k,ak,k 0,4g,ak,k,a0,k 0,6o,5k,k,b4,0 0,64,5k,k,bo,0 0,9g,bo,k,bo,k 0,a0,8c,k,b4,k 0,6o,5k,k,c8,0 0,64,5k,k,cs,0
0,9g,bo,k,cs,k 0,a0,bo,k,c8,k 0,6o,5k,k,dc,0 0,64,5k,k,dw,0 0,9g,bo,k,dw,k 0,a0,bo,k,dc,k 0,6o,5k,k,eg,0 0,64,5k,k,f0,0 0,2s,8c,k,f0,k 0,a0,bo,k,eg,k
0,6o,5k,k,fk,0 0,64,5k,k,g4,0 0,64,64,k,g4,k 0,3c,8c,k,fk,k 0,6o,5k,k,go,0 0,cs,7s,k,h8,0 0,cs,64,k,h8,k 0,6o,64,k,go,k 0,0,5k,k,0,14 0,64,6o,k,k,14
0,8c,9g,k,k,1o 0,0,64,k,0,1o 0,6o,b4,k,14,14 0,9g,8w,k,1o,14 0,8w,9g,k,14,1o 0,3c,8w,k,6o,14 0,ak,4g,k,78,14 0,1o,bo,k,78,1o 0,8w,b4,k,7s,14
0,64,5k,k,8c,14 0,9g,bo,k,8c,1o 0,28,bo,k,7s,1o 0,6o,5k,k,8w,14 0,3w,b4,k,9g,14 0,ak,bo,k,9g,1o 0,a0,bo,k,8w,1o 0,28,4g,k,a0,14 0,9g,8w,k,ak,14
0,b4,bo,k,a0,1o 0,3c,8w,k,fk,14 0,64,b4,k,g4,14 0,3w,9g,k,g4,1o 0,6o,6o,k,go,14 0,cs,5k,k,h8,14 0,cs,64,k,h8,1o 0,4g,9g,k,go,1o 0,0,5k,k,0,28
0,8c,a0,k,k,28 0,cs,64,k,k,2s 0,0,64,k,0,2s 0,4g,a0,k,go,28 0,cs,5k,k,h8,28 0,cs,64,k,h8,2s 0,0,64,k,go,2s 0,0,5k,k,0,3c 0,cs,5k,k,k,3c 0,cs,64,k,k,3w
0,0,64,k,0,3w 0,64,8w,k,78,3c 0,64,9g,k,78,3w 0,8w,78,k,6o,3w 0,6o,8w,k,7s,3c 0,cs,9g,k,8c,3w 0,6o,9g,k,7s,3w 0,4g,5k,k,b4,3c 0,8c,14,k,bo,3c
0,k,ak,k,bo,3w 0,3c,6o,k,c8,3c 0,2s,ak,k,cs,3w 0,14,50,k,c8,3w 0,0,5k,k,go,3c 0,cs,5k,k,h8,3c 0,cs,64,k,h8,3w 0,0,64,k,go,3w 0,0,5k,k,0,4g
0,cs,5k,k,k,4g 0,cs,64,k,k,50 0,0,64,k,0,50 0,8c,7s,k,64,4g 0,3w,k,k,64,50 0,8w,78,k,5k,50 0,8w,7s,k,6o,4g 0,64,6o,k,78,4g 0,ak,bo,k,78,50
0,a0,8c,k,6o,50 0,6o,b4,k,7s,4g 0,cs,a0,k,8c,4g 0,b4,bo,k,7s,50 0,14,b4,k,c8,4g 0,1o,5k,k,cs,4g 0,1o,bo,k,cs,50 0,3c,b4,k,dc,4g 0,cs,7s,k,dw,4g
0,cs,8c,k,dw,50 0,28,bo,k,dc,50 0,0,5k,k,go,4g 0,cs,5k,k,h8,4g 0,cs,64,k,h8,50 0,4g,ak,k,go,50 0,0,5k,k,0,5k 0,cs,5k,k,k,5k 0,1o,9g,k,k,64
0,0,64,k,0,64 0,8c,7s,k,50,5k 0,3w,1o,k,50,64 0,4g,78,k,4g,64 0,a0,3c,k,5k,5k 0,9g,8w,k,64,5k 0,b4,bo,k,5k,64 0,0,7s,k,fk,5k 0,3w,b4,k,g4,5k
0,64,64,k,g4,64 0,4g,3w,k,fk,64 0,4g,b4,k,go,5k 0,cs,5k,k,h8,5k 0,cs,64,k,h8,64 0,6o,64,k,go,64 0,0,5k,k,0,6o 0,1o,a0,k,k,6o 0,64,64,k,k,78
0,0,64,k,0,78 0,28,a0,k,14,6o 0,50,8c,k,1o,78 0,6o,9g,k,14,78 0,4g,4g,k,fk,6o 0,64,b4,k,g4,6o 0,3w,9g,k,g4,78 0,6o,6o,k,go,6o 0,cs,5k,k,h8,6o
0,cs,64,k,h8,78 0,4g,9g,k,go,78 0,0,5k,k,0,7s 0,64,6o,k,k,7s 0,bo,8c,k,k,8c 0,0,64,k,0,8c 0,6o,6o,k,14,7s 0,50,8w,k,1o,7s 0,cs,8c,k,1o,8c
0,c8,8c,k,14,8c 0,4g,a0,k,go,7s 0,cs,5k,k,h8,7s 0,cs,64,k,h8,8c 0,b4,9g,k,go,8c 0,0,5k,k,0,8w 0,bo,8w,k,k,8w 0,64,64,k,k,9g 0,0,64,k,0,9g
0,c8,8w,k,14,8w 0,2s,ak,k,1o,9g 0,6o,9g,k,14,9g 0,9g,6o,k,8c,8w 0,64,9g,k,8c,9g 0,a0,ak,k,7s,9g 0,a0,6o,k,8w,8w 0,cs,7s,k,9g,8w 0,8c,ak,k,9g,9g
0,6o,64,k,8w,9g 0,0,7s,k,c8,8w 0,cs,7s,k,cs,8w 0,8c,ak,k,cs,9g 0,4g,ak,k,c8,9g 0,ak,a0,k,g4,8w 0,64,9g,k,g4,9g 0,a0,ak,k,fk,9g 0,b4,a0,k,go,8w
0,cs,5k,k,h8,8w 0,cs,64,k,h8,9g 0,6o,64,k,go,9g 0,0,5k,k,0,a0 0,64,6o,k,k,a0 0,9g,bo,k,k,ak 0,0,8c,k,0,ak 0,6o,6o,k,14,a0 0,2s,b4,k,1o,a0
0,9g,bo,k,1o,ak 0,a0,bo,k,14,ak 0,3c,b4,k,28,a0 0,64,5k,k,2s,a0 0,9g,bo,k,2s,ak 0,a0,bo,k,28,ak 0,6o,5k,k,3c,a0 0,64,5k,k,3w,a0 0,9g,bo,k,3w,ak
0,a0,bo,k,3c,ak 0,6o,5k,k,4g,a0 0,64,5k,k,50,a0 0,9g,bo,k,50,ak 0,a0,bo,k,4g,ak 0,6o,5k,k,5k,a0 0,64,5k,k,64,a0 0,9g,bo,k,64,ak 0,a0,bo,k,5k,ak
0,6o,5k,k,6o,a0 0,9g,b4,k,78,a0 0,9g,bo,k,78,ak 0,a0,bo,k,6o,ak 0,a0,b4,k,7s,a0 0,64,6o,k,8c,a0 0,9g,bo,k,8c,ak 0,a0,bo,k,7s,ak 0,6o,6o,k,8w,a0
0,8c,b4,k,9g,a0 0,9g,bo,k,9g,ak 0,a0,bo,k,8w,ak 0,8w,b4,k,a0,a0 0,64,5k,k,ak,a0 0,9g,bo,k,ak,ak 0,a0,bo,k,a0,ak 0,6o,5k,k,b4,a0 0,3w,b4,k,bo,a0
0,9g,bo,k,bo,ak 0,a0,bo,k,b4,ak 0,4g,b4,k,c8,a0 0,8c,b4,k,cs,a0 0,9g,bo,k,cs,ak 0,a0,bo,k,c8,ak 0,8w,b4,k,dc,a0 0,64,5k,k,dw,a0 0,9g,bo,k,dw,ak
0,a0,bo,k,dc,ak 0,6o,5k,k,eg,a0 0,9g,b4,k,f0,a0 0,9g,bo,k,f0,ak 0,a0,bo,k,eg,ak 0,a0,b4,k,fk,a0 0,64,6o,k,g4,a0 0,9g,bo,k,g4,ak 0,a0,bo,k,fk,ak
0,6o,6o,k,go,a0 0,cs,5k,k,h8,a0 0,cs,8c,k,h8,ak 0,a0,bo,k,go,ak 7,3c,0,3c,8g,54 0,fk,14,14,3c,28 0,dc,4g,14,eg,28 1,0,0,14,fk,4g 0,dc,14,14,dc,6o
4,0,0,14,4g,7s 2,0,0,14,3c,8w 0,eg,3c,14,a0,8w 0,fk,3c,14,b4,8w 0,go,14,14,eg,8w 0,fk,0,14,7o,54 0,go,0,14,dg,1k 0,fk,14,14,dt,o`.split(/\s+/);

  /* ---------- what is kept: in the script's own store, the same for the gallery and the game ---------- */
  const own = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
  const get = (key, none) => { try { return own ? GM_getValue(key, none) : JSON.parse(localStorage.getItem(`flag-packs-${key}`)) ?? none; } catch { return none; } };
  const put = (key, value) => { try { if (own) GM_setValue(key, value); else localStorage.setItem(`flag-packs-${key}`, JSON.stringify(value)); } catch { /* it lasts until the page closes */ } };
  const words = (v, many = 60) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, many), strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  /* a list from outside is only ever read as names and colors */
  function readList(l) {
    if (!l || !Array.isArray(l.packs) || !Array.isArray(l.categories)) return null;
    const packs = l.packs.slice(0, 2000).filter((p) => Array.isArray(p) && /^_?[a-z0-9][a-z0-9-]{1,39}$/.test(p[0]) && p[1]).map(([id, name, maker, tags, kinds, tones, row]) => ({ id, name: words(name), maker: words(maker), tags: strings(tags), in: strings(kinds), tones: strings(tones).filter((t) => /^[0-9a-f]{6}$/.test(t)), row: Number(row) })).filter((p) => p.tones.length === 5);
    return packs.length ? { made: Number(l.made) || 0, packs, categories: l.categories.filter(Array.isArray).slice(0, 40).map(([id, name]) => [words(id), words(name)]) } : null;
  }
  const kept = readList(get('list', null)), first = readList(BUILT_IN), LIST = kept && kept.made > first.made ? kept : first, byId = new Map(LIST.packs.map((p) => [p.id, p]));
  /* the newest list, once a day: new packs come without a new script */
  function renewList(now = false) {
    if (typeof GM_xmlhttpRequest !== 'function' || (!now && Date.now() - get('asked', 0) < 864e5)) return; put('asked', Date.now());
    GM_xmlhttpRequest({ method: 'GET', url: `${BASE}list.json`, anonymous: true, timeout: 15000, onload: (a) => { try { const l = JSON.parse(a.responseText); if (a.status === 200 && readList(l)) put('list', l); } catch { /* the old one stays */ } } });
  }
  const whole = (ids) => ids.every((id) => id === ids[0]), titleOf = (ids) => (whole(ids) ? byId.get(ids[0])?.name ?? 'A pack' : 'Your mix');
  /* what the game's textures page has saved: { mix, name }. A pack from outside the gallery has a name only. (Before 1.4.0 the key was 'on', and nobody had asked the game) */
  const saved_ = () => { const s = get('saved', null) ?? {}; return { mix: typeof s.mix === 'string' ? s.mix : '', name: words(s.name) }; };
  const getOn = () => { const t = saved_().mix; return t ? readMix(t) : null; }, setOn = (ids, name = '') => put('saved', { mix: ids ? mixText(ids) : '', name, at: Date.now() });
  function getLiked() { const l = get('liked', null); return { sent: !!l, packs: strings(l?.packs).filter((id) => readMix(id) && !id.includes('.')).slice(0, 2000), mixes: strings(l?.mixes).filter((m) => m.includes('.') && readMix(m)).slice(0, 500) }; }
  const onChange = (then) => { if (typeof GM_addValueChangeListener === 'function') for (const key of ['saved', 'liked']) GM_addValueChangeListener(key, () => then()); };

  /* ---------- in the gallery: the page asks, the script keeps ---------- */
  function inGallery() {
    const tell = () => { const on = getOn(); window.postMessage({ flagPacks: 'script', state: JSON.stringify({ version: '1.4.0', on: on ? mixText(on) : '', name: saved_().name, liked: getLiked() }) }, location.origin); };
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.data?.flagPacks !== 'page') return; const { ask, value } = e.data;
      if (ask === 'liked') { try { const l = JSON.parse(value); put('liked', { packs: strings(l.packs), mixes: strings(l.mixes) }); } catch { return; } } else if (ask !== 'state') return;
      tell();
    });
    onChange(tell); renewList(true); document.documentElement.dataset.packScript = '1.5.0'; tell();
  }
  if (PAGES.some((page) => location.href.startsWith(page))) { inGallery(); return; }

  /* ---------- pictures of packs, drawn small ---------- */
  const once = new Map(), pictureOf = (src) => { if (!once.has(src)) { once.set(src, getPicture(src)); once.get(src).catch(() => once.delete(src)); } return once.get(src); };
  async function tilesOf(ids) { const pics = await Promise.all(ids.slice(0, IN_TILES).map((id) => pictureOf(pictureAt(BASE, id, 'tiles')))); return pics.every((p) => p === pics[0]) ? pics[0] : layTiles(pics); }
  /* a pack on the small map */
  async function sceneOf(canvas, ids) {
    canvas.width = 640; canvas.height = 400; const at = mixAddresses(BASE, ids), pics = await Promise.all([tilesOf(ids), ...at.slice(1).map(pictureOf)]), g = canvas.getContext('2d');
    g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 640, 400);
    for (const step of SCENE) { const [sheet, x, y, size, toX, toY] = step.split(',').map((n) => parseInt(n, 36)); g.drawImage(pics[sheet], x, y, size, size, toX, toY, size, size); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', texturesPage); else texturesPage();

  function texturesPage() {
  /* here the list is looked at once an hour, so that a new pack is there soon */
  renewList(Date.now() - get('asked', 0) > 36e5);
  const PACKS = LIST.packs.filter((p) => p.id[0] !== '_').map((p) => [p.id, p.name]), THEIR_PACKS = LIST.packs.filter((p) => p.id[0] === '_').map((p) => [p.id, p.name]);
  /* the boxes of the game's page, and the picture that belongs into each */
  const BOXES = { tiles: 'tiles', speedpad: 'speedpad', speedpadRed: 'speedpadred', speedpadBlue: 'speedpadblue', portal: 'portal', portalRed: 'portalred', portalBlue: 'portalblue', splats: 'splats', gravityWell: 'gravitywell' };
  const NOTE = 'flag-texture-packs', SHELF = 'flag-texture-packs-mine';
  const LABELS = ['Tiles', 'Speedpad', 'Speedpad (Red)', 'Speedpad (Blue)', 'Portal', 'Portal (Red)', 'Portal (Blue)', 'Splats', 'Gravity Well'];

  const boxes = Object.keys(BOXES).map((id) => document.getElementById(id)), whole = boxes.every(Boolean);
  const importButton = () => document.getElementById('custom-textures-btn') ?? [...document.querySelectorAll('button, input[type=submit]')].find((b) => /^\s*import textures\s*$/i.test(b.textContent || b.value));
  const valuesNow = () => boxes.map((box) => box.value), fill = (values) => boxes.forEach((box, i) => { box.value = values[i]; });
  const add = (parent, tag, props) => parent.appendChild(Object.assign(document.createElement(tag), props));

  /* the nine addresses of a pack, in the order of the boxes */
  const ofPack = (folder) => Object.values(BOXES).map((file) => `${BASE}packs/${folder}/${file}.png`);
  /* which hosted pack, or which of your own, do these nine addresses show? */
  const packOf = (values) => PACKS.find(([folder]) => ofPack(folder).join() === values.join());
  /* the addresses of a mix do not say which packs its other tiles are from, so the script remembers the mixes it has met here */
  const mixOf = new Map(), meet = (ids) => { const at = mixAddresses(BASE, ids); if (ids.some((id) => id !== ids[0])) mixOf.set(at.join(), ids); return at; }, whole9_ = (ids) => ids.slice(0, IN_TILES).every((id) => id === ids[0]);
  if (getOn()) meet(getOn());
  /* the packs behind nine addresses, if all of them are packs of the gallery */
  function idsOf(values) {
    if (mixOf.has(values.join())) return mixOf.get(values.join());
    const id = (v) => (v.startsWith(`${BASE}packs/`) ? v.slice(BASE.length + 6).split('/')[0] : v.startsWith(THEIRS) ? `_${v.slice(THEIRS.length).split('/')[0]}` : ''), [tiles, mix] = values[0].split('#mix=');
    const ids = [...(mix ? readMix(mix, IN_TILES) ?? [] : Array(IN_TILES).fill(id(tiles))), id(values[1]), id(values[4]), id(values[7])];
    return ids.length === PARTS.length && ids.every((i) => byId.has(i)) ? ids : null;
  }
  const theirOf = (values) => THEIR_PACKS.find(([id]) => mixAddresses(BASE, readMix(id)).join() === values.join());
  const isMix = (values) => values[0].includes('#mix=') || values.every((v) => v.startsWith(BASE) || v.startsWith(THEIRS));
  const mineOf = (values) => mine.find((pack) => whole9(pack.at).join() === values.join());
  const nameOf = (values) => mineOf(values)?.name ?? packOf(values)?.[1] ?? theirOf(values)?.[1] ?? (isMix(values) ? 'Your mix' : '');

  /* ---------- your own packs: { id, name, at: nine addresses, '' for the game's own picture } ---------- */
  /* Packs as text. A pack is a name and nine addresses; an empty address means the game's own picture. Everything read from a text is cleaned:
     an address is https or one of the game's own pictures, a name is plain text without line breaks or hidden signs. */
  function packText(base, packNamed) {
    function address(text) {
      const said = String(text ?? '').trim().replace(/^http:\/\/((?:i\.)?imgur\.com\/)/i, 'https://$1');
      if (/^\/textures\/[\w./-]{1,120}$/.test(said) && !said.includes('..')) return said;
      if (said.length > 600 || /[\s"'<>\\`]/.test(said)) return '';
      if (said.startsWith(base)) return said;
      try { return new URL(said).protocol === 'https:' ? said : ''; } catch { return ''; }
    }
    const cleanName = (text) => String(text ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50);
    const cleanPack = (one) => { const at = Array.from({ length: 9 }, (_, i) => address(one?.at?.[i])), name = cleanName(one?.name); return name && at.some(Boolean) ? { name, at } : null; };
    /* hosted pictures are written short; the rest is the names and addresses themselves, in letters that survive any chat */
    const shorter = (v) => (v.startsWith(base) ? `~${v.slice(base.length)}` : v), longer = (v) => (typeof v === 'string' && v[0] === '~' ? base + v.slice(1) : v);
    const shareLine = (packs) => `flag-packs:${btoa(Array.from(new TextEncoder().encode(JSON.stringify(packs.map((p) => [p.name, ...p.at.map(shorter)]))), (n) => String.fromCharCode(n)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
    /* every pack in a text: the lines of friends, and links to hosted packs */
    function readPacks(text) {
      const packs = [];
      for (const [, letters] of text.matchAll(/flag-packs:([\w-]{4,400000})/g)) try {
        const list = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(letters.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
        for (const one of Array.isArray(list) ? list.slice(0, 200) : []) { const pack = Array.isArray(one) && cleanPack({ name: one[0], at: one.slice(1, 10).map(longer) }); if (pack) packs.push(pack); }
      } catch { /* not whole: nothing is taken */ }
      for (const [, value] of text.replace(/flag-packs:[\w-]+/g, ' ').matchAll(/#(?:pack=)?([\w-]{1,40})/g)) {
        const pack = packNamed(value);
        if (pack) packs.push(pack);
      }
      return packs;
    }
    /* a file is the same line, and under it the names for a person who opens it */
    const asFile = (packs) => new Blob([`${shareLine(packs)}\n\nTexture packs in this file:\n${packs.map((p) => p.name).join('\n')}\n`], { type: 'text/plain' });
    return { address, cleanName, cleanPack, shareLine, readPacks, asFile };
  }

  const { address, cleanName, cleanPack, shareLine, readPacks, asFile } = packText(BASE, (folder) => { const pack = PACKS.find(([f]) => f === folder); return pack ? { name: pack[1], at: ofPack(folder) } : null; });
  let number = 1, saved = {};
  const numbered = (pack) => ({ ...pack, id: `own-${number++}` });
  try { saved = JSON.parse(localStorage.getItem(SHELF)) ?? {}; } catch { saved = {}; }
  const mine = [...(Array.isArray(saved.packs) ? saved.packs : []).map(cleanPack).filter(Boolean).slice(0, 200).map(numbered),
    ...MY_PACKS.map((line) => cleanPack({ name: line[0], at: line.slice(1) })).filter(Boolean).map((pack) => ({ ...numbered(pack), written: true }))];
  const choice = { surprise: saved.surprise === true };
  function store() {
    try { localStorage.setItem(SHELF, JSON.stringify({ packs: mine.filter((p) => !p.written).map(({ name, at }) => ({ name, at })), ...choice })); return true; } catch { return false; }
  }
  /* the game's own pictures, for the addresses a pack leaves empty */
  const gamePack = (name) => { try { const pack = JSON.parse(document.getElementById('texture-pack-data').textContent).find((p) => p.name === name); return Object.keys(BOXES).map((id) => pack[id] ?? ''); } catch { return Array(9).fill(''); } };
  const classic = gamePack('Classic'), whole9 = (at) => at.map((v, i) => v || classic[i]);

  /* ---------- the message at the foot of the window ---------- */
  const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
  const style = add(root, 'style', { textContent: `
    :host { all: initial; }
    .say { position: fixed; z-index: 2147483001; left: 50%; bottom: 20px; transform: translateX(-50%); box-sizing: border-box; width: max-content; max-width: calc(100vw - 24px); display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding: 15px 18px; border-radius: 9px; background: #14161b; color: #fff; border: 2px solid #fff; box-shadow: 0 8px 36px rgba(0,0,0,.5); font: 600 20px/1.3 system-ui, sans-serif; }
    .say[hidden], button[hidden] { display: none; }
    button { font: 600 17px/1.2 system-ui, sans-serif; min-height: 44px; padding: 9px 16px; border: 0; border-radius: 6px; cursor: pointer; background: #fff; color: #14161b; }
    .main { background: #ffd23f; font-size: 20px; padding: 13px 22px; }
    dialog { box-sizing: border-box; width: 620px; max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); overflow: auto; padding: 24px 26px; border: 2px solid #fff; border-radius: 9px; background: #14161b; color: #fff; font: 16px/1.4 system-ui, sans-serif; }
    dialog::backdrop { background: rgba(0,0,0,.65); }
    h2 { margin: 0 0 14px; font-size: 24px; line-height: 1.2; }
    label { display: block; margin: 0 0 11px; font-weight: 600; }
    input[hidden] { display: none !important; }
    input, textarea { display: block; box-sizing: border-box; width: 100%; margin-top: 4px; padding: 9px 10px; border: 1px solid #8b8f9a; border-radius: 5px; background: #24272f; color: #fff; font: 15px/1.4 system-ui, sans-serif; }
    p { margin: 0 0 11px; } .small { color: #c9ccd4; } .wrong { color: #ffb14a; font-weight: 600; } p:empty { display: none; }
    ul { margin: 0 0 12px; padding-left: 20px; max-height: 240px; overflow: auto; } li { overflow-wrap: anywhere; }
    .row { position: sticky; bottom: -24px; display: flex; flex-wrap: wrap; gap: 9px; margin: 14px -26px -24px; padding: 12px 26px 22px; background: #14161b; }
    .point { position: absolute; z-index: 2147482999; padding: 9px 14px; border-radius: 7px; background: #ffd23f; color: #14161b; font: 700 18px/1.25 system-ui, sans-serif; max-width: 320px; }
    :focus-visible { outline: 3px solid #6aa5ff; outline-offset: 2px; }` });
  const say = add(root, 'div', { className: 'say', hidden: true }), text = add(say, 'span', {});
  text.setAttribute('role', 'status');
  const main = add(say, 'button', { type: 'button', className: 'main', hidden: true });
  const undo = add(say, 'button', { type: 'button', textContent: 'Undo', hidden: true });
  const close = add(say, 'button', { type: 'button', textContent: 'Close' });
  function tell(words, { button = '', press = null, back = null, undone = null } = {}) {
    text.textContent = words; say.hidden = false;
    main.hidden = !button; main.textContent = button; main.onclick = press;
    undo.hidden = !back && !undone; undo.onclick = undone ?? (back && (() => apply(back, '', null))); if (undoBar) { undoBar.hidden = true; undoBar.onclick = undo.onclick; } if (undoBar) say.scrollIntoView({ block: 'nearest' });
  }
  close.onclick = () => { say.hidden = true; if (undoBar) undoBar.hidden = undo.hidden; };

  /* ---------- the note for Undo, in this tab only ---------- */
  const writeNote = (note) => { try { sessionStorage.setItem(NOTE, JSON.stringify(note)); } catch { /* then Undo ends when the page loads again */ } };
  function readNote() { try { const note = JSON.parse(sessionStorage.getItem(NOTE)); sessionStorage.removeItem(NOTE); return Array.isArray(note?.before) && note.before.length === 9 && note.before.every((v) => typeof v === 'string') ? note : null; } catch { return null; } }

  /* ---------- putting a pack on ---------- */
  const cards = new Map(); let busy = false, waiting = null, unmark = () => {};
  /* the card of the game's own pack with these nine addresses. When you never chose a pack the boxes are empty: that is its Classic pack */
  function gameCard(values) {
    try {
      const all = JSON.parse(document.getElementById('texture-pack-data').textContent), same = (pack) => Object.keys(BOXES).every((id, i) => (pack[id] ?? '') === values[i]);
      const name = values.every((v) => !v) ? 'Classic' : all.find(same)?.name;
      return name ? [...document.querySelectorAll('#texture-list .texture-choice')].find((card) => card.dataset.name === name) : null;
    } catch { return null; }
  }
  /* presses that card, as the player would, and waits until the page lights it */
  const choose = (card) => new Promise((done) => {
    const watch = new MutationObserver(() => { if (card.classList.contains('active-pack')) end('saved'); }), timer = setTimeout(() => end(''), 15000);
    const end = (answer) => { watch.disconnect(); clearTimeout(timer); done(answer); };
    card.classList.remove('active-pack'); watch.observe(card, { attributes: true, attributeFilter: ['class'] }); card.click();
  });
  function light(values) {
    const own = mineOf(values), ids = idsOf(values), key = own?.id ?? (ids ? mixText(ids) : ''), named = nameOf(values);
    if (key) document.querySelectorAll('.texture-choice.active-pack').forEach((c) => c.classList.remove('active-pack'));
    cards.forEach((card, k) => card.firstChild.setAttribute('aria-pressed', String(k === key)));
    current.textContent = named || gameCard(values)?.dataset.name || (values.some(Boolean) ? 'Textures of your own' : 'The game\'s own look');
  }
  /* fills the boxes, presses the page's own Import Textures button and waits for what the page says */
  async function apply(values, name, before) {
    if (busy) { waiting = [values, name, before]; return; }
    busy = true; unmark();
    const back = name ? before ?? valuesNow() : null, own = name ? null : gameCard(values);
    fill(values); tell(name ? `${name} is being put on.` : 'Your earlier textures are being put back.');
    if (back) writeNote({ before: back, name });
    const button = importButton(), done = own ? await choose(own) : button ? await press(button) : 'no button';
    busy = false;
    if (waiting) { const next = waiting; waiting = null; return apply(next[0], next[1], next[2] ?? back); }
    if (done === 'saved') {
      if (name && !saved_().name) put('before', back); setOn(idsOf(values), nameOf(values) || name); light(values);
      tell(name ? `${name} is on. Start a game to see it.${mixOf.has(values.join()) && !whole9_(mixOf.get(values.join())) ? ` The game takes one picture for the tiles, so you see those of ${titleOf([idsOf(values)?.[0] ?? ''])}.` : ''}` : 'Your earlier textures are back.', { back });
    } else if (mineOf(values) && /^Error with/.test(done)) {
      /* one of your own pictures is broken: nothing was saved, so the boxes get back what is on */
      const pack = mineOf(values); if (back) fill(back);
      tell(`${name} was not put on. The page says: ${done} Your textures are as they were.`, pack.written ? {} : { button: 'Change its addresses', press: () => { say.hidden = true; form(pack); } });
    } else {
      /* the page has changed, or it could not load a picture: the boxes are filled, and the player presses the button */
      document.querySelector('[data-target="#custom"]')?.click();
      if (!button) tell(`The nine boxes hold ${name || 'your earlier textures'}. Press the page's own button to save them.`, { back });
      else { unmark = mark(button, name); tell(`${done ? `The page answered: ${done} ` : ''}Press "Import Textures" to save ${name || 'your earlier textures'}.`, { button: 'Take me to Import Textures', press: () => bring(button), back }); bring(button); }
    }
  }
  function press(button) {
    const status = document.querySelector('.form-status');
    return new Promise((done) => {
      let watch, timer;
      const end = (answer) => { watch?.disconnect(); clearTimeout(timer); done(answer); };
      const read = () => { const said = status.textContent.trim(); if (/saved/i.test(said)) end('saved'); else if (/error|wrong/i.test(said)) end(said.replace(/[.\s]*$/, '.')); };
      if (status) { watch = new MutationObserver(read); watch.observe(status, { childList: true, characterData: true, subtree: true }); }
      timer = setTimeout(() => end(''), 15000);
      button.click();
    });
  }

  /* ---------- the button to press, marked: only when pressing it for the player did not work ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bring = (button) => button.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  function mark(button, name) {
    const was = button.style.cssText, words = `Press this button to save ${name || 'your earlier textures'}`, label = add(root, 'div', { className: 'point' });
    button.style.outline = '5px solid #ffd23f'; button.style.outlineOffset = '4px';
    const pulse = calm.matches ? null : button.animate([{ outlineOffset: '3px', outlineColor: '#ffd23f' }, { outlineOffset: '10px', outlineColor: '#ff7a1a' }], { duration: 650, direction: 'alternate', iterations: Infinity });
    /* beside the button where there is room, else under it: what the page says stands above */
    const place = () => {
      const r = button.getBoundingClientRect(), beside = innerWidth - r.right > 350;
      label.textContent = beside ? `\u2190 ${words}` : `\u2191 ${words}`;
      label.style.left = `${beside ? r.right + scrollX + 22 : Math.max(8, r.left + scrollX)}px`; label.style.top = `${beside ? r.top + scrollY + (r.height - label.offsetHeight) / 2 : r.bottom + scrollY + 18}px`;
    };
    const timer = setInterval(place, 300); place();
    const off = () => { clearInterval(timer); pulse?.cancel(); label.remove(); button.style.cssText = was; button.removeEventListener('click', off); unmark = () => {}; };
    button.addEventListener('click', off);
    return off;
  }

  /* The small map, piece by piece, for drawing your own packs: number of the picture, then x, y and size in it, then the place on the map
     (640 x 400), in base 36. */

  /* draws the small map from a pack's own pictures, in the same way for every pack. The game asks the same of a picture: another
     page must be allowed to read it. Gives an address of the drawing, or the names of the pictures that do not load */
  const drawings = new Map();
  function drawing(at) {
    const key = at.join();
    if (!drawings.has(key)) drawings.set(key, (async () => {
      const wrong = [], pictures = await Promise.all(whole9(at).map((src, i) => new Promise((done) => {
        if (!src) return done(null);
        const picture = new Image(); picture.crossOrigin = 'anonymous'; picture.referrerPolicy = 'no-referrer';
        picture.onload = () => done(picture); picture.onerror = () => { wrong.push(LABELS[i]); done(null); };
        picture.src = src[0] === '/' ? `https:${globalThis.tagpro?.helpers?.rebaseToCDN?.(src) ?? `//static.koalabeast.com${src}`}` : src;
      })));
      if (!pictures[0]) return { src: '', wrong };
      const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 400 }), pen = canvas.getContext('2d');
      pen.fillStyle = '#0b0d12'; pen.fillRect(0, 0, 640, 400);
      for (const step of SCENE) { const [sheet, x, y, size, toX, toY] = step.split(',').map((n) => parseInt(n, 36)); if (pictures[sheet]) try { pen.drawImage(pictures[sheet], x, y, size, size, toX, toY, size, size); } catch { /* a picture of another size */ } }
      const file = await new Promise((done) => { try { canvas.toBlob(done, 'image/webp', 0.88); } catch { done(null); } });
      return { src: file ? URL.createObjectURL(file) : '', wrong };
    })());
    return drawings.get(key);
  }

  /* ---------- the shelf: every pack in one place, above the two tabs of the page ---------- */
  const box = document.createElement('div'), shade = box.attachShadow({ mode: 'open' }), current = document.createElement('b'), grid = document.createElement('div'), groups = document.createElement('div'), none = document.createElement('p');
  /* the packs the page has among its own: they are not shown twice, only as a favorite or when you search */
  const letters_ = (t) => String(t).toLowerCase().replace(/[^a-z0-9+]/g, '');
  const offered = (() => { try { return new Set(JSON.parse(document.getElementById('texture-pack-data').textContent).map((p) => letters_(p.name))); } catch { return new Set(); } })();
  let group = 'all', all_ = [], find = null, undoBar = null;
  /* pictures load only when a card comes into view */
  const near = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); e.target.draw(); } }, { rootMargin: '200px' });
  function shelf() {
    const before = document.querySelector('ul.tab-list') ?? document.getElementById('texture-list') ?? document.getElementById('tiles')?.closest('.row') ?? document.body.firstChild; if (!before) return;
    box.id = 'flag-texture-packs'; box.style.cssText = 'display:block;clear:both;width:100%;margin:0 0 24px'; before.before(box);
    add(shade, 'style', { textContent: style.textContent }); add(shade, 'style', { textContent: `
      .shelf { box-sizing: border-box; width: 100%; padding: 14px 16px 16px; border: 1px solid #5a5a5a; border-radius: 9px; background: #14161b; color: #fff; font: 16px/1.4 system-ui, sans-serif; } .shelf * { box-sizing: border-box; } [hidden] { display: none !important; }
      .top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 10px; } .top h2 { margin: 0; font-size: 22px; } .now { flex: 1 1 200px; min-width: 0; overflow-wrap: anywhere; }
      button { font-size: 15px; min-height: 40px; padding: 7px 12px; background: #2c313b; color: #fff; border: 1px solid #596070; } button:hover { background: #3a4150; }
      .shelf input[type=search] { width: min(260px, 100%); margin: 0; min-height: 40px; }
      .groups { display: flex; gap: 7px; overflow-x: auto; padding: 3px 3px 9px; } .groups button { flex: none; } .groups [aria-pressed=true] { background: #fff; color: #14161b; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(210px, calc(50% - 6px)), 1fr)); gap: 12px; max-height: min(480px, 54vh); overflow-y: auto; padding: 3px; align-items: start; }
      .card { position: relative; min-width: 0; content-visibility: auto; contain-intrinsic-size: auto 190px; } .pick { display: block; width: 100%; padding: 5px; text-align: left; background: #1e2129; } .pick[aria-pressed=true] { border-color: #ffd23f; box-shadow: 0 0 0 2px #ffd23f; }
      .pick img, .pick canvas { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; border-radius: 4px; background: #0b0d12; } .pick span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin: 6px 3px 0; } .pick .by { margin: 1px 3px 2px; color: #b6bcc8; font-weight: 400; font-size: 14px; }
      .star { position: absolute; top: 9px; right: 9px; width: 40px; padding: 0; font-size: 21px; background: #14161be0; } .star[aria-pressed=true] { color: #ffd23f; }
      .tools { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; } .tools button { flex: 1 1 auto; padding: 5px 8px; font-size: 14px; }
      .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; } .foot a { color: #ffd23f; } .foot label { display: flex; align-items: center; gap: 8px; margin: 0; font-weight: 400; min-height: 40px; cursor: pointer; } .foot input { width: 20px; height: 20px; margin: 0; } .foot .small { flex: 1 0 100%; margin: 0; font-size: 14px; }
      .say { scroll-margin: 12px; position: static; transform: none; width: 100%; max-width: 100%; margin: 0 0 10px; padding: 10px 12px; font-size: 17px; box-shadow: none; background: #232733; border-color: #ffd23f; } .say .main { background: #ffd23f; color: #14161b; font-size: 16px; padding: 8px 14px; }` });
    const in_ = add(shade, 'section', { className: 'shelf' }); in_.setAttribute('aria-label', 'Flag texture packs'); const top = add(in_, 'div', { className: 'top' });
    add(top, 'h2', { textContent: 'Flag texture packs' }); const now = add(top, 'span', { className: 'now', textContent: 'On now: ' }); now.append(current);
    undoBar = add(top, 'button', { type: 'button', textContent: 'Undo', hidden: true });
    add(top, 'button', { type: 'button', textContent: '\u2190 Previous', onclick: () => swap(-1) }); add(top, 'button', { type: 'button', textContent: 'Next \u2192', onclick: () => swap(1) });
    find = add(top, 'input', { type: 'search', placeholder: 'Pack or maker', oninput: sift }); find.setAttribute('aria-label', 'Find a pack or its maker');
    in_.append(say); groups.className = 'groups'; groups.setAttribute('role', 'group'); groups.setAttribute('aria-label', 'Group'); grid.className = 'grid'; in_.append(groups, grid, none);
    const foot = add(in_, 'div', { className: 'foot' }), does = (textContent, onclick) => add(foot, 'button', { type: 'button', textContent, onclick });
    does('Save the textures I use now', () => form(null, valuesNow(), true)); does('Paste addresses', () => form(null)); does('Import', () => fromLink());
    exportAll = does('Export my packs', () => { const a = document.createElement('a'), u = URL.createObjectURL(asFile(mine)); a.href = u; a.download = 'my-texture-packs.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); });
    copyAll = does('Copy my packs for a friend', () => copy(shareLine(mine), `${mine.length === 1 ? 'Your pack is' : `Your ${mine.length} packs are`} copied as one line. A friend with this script pastes it under "Import".`));
    add(foot, 'a', { href: `${BASE}#my`, target: '_blank', rel: 'noopener', textContent: 'Upload pictures or make a mix in the gallery' });
    const label = add(foot, 'label', {}), tick = add(label, 'input', { type: 'checkbox', checked: choice.surprise }); label.append('Put on a different pack every time I open this page'); tick.addEventListener('change', () => { choice.surprise = tick.checked; store(); });
    add(foot, 'p', { className: 'small', textContent: 'Press a pack to put it on. It shows from your next game: a game you are in keeps its look. The left and right arrow keys go through the packs you see here.' });
    build(); if (typeof GM_addValueChangeListener === 'function') GM_addValueChangeListener('liked', () => build());
    addEventListener('keydown', (e) => {
      const at = e.composedPath()[0], writing = /^(TEXTAREA|SELECT)$/.test(at.tagName) || (at.tagName === 'INPUT' && at.type !== 'checkbox') || at.isContentEditable;
      if (!/^Arrow(Left|Right)$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || root.querySelector('dialog[open]') || writing) return;
      e.preventDefault(); swap(e.key === 'ArrowLeft' ? -1 : 1);
    });
  }
  let exportAll = null, copyAll = null;
  /* one card for each pack: { key, name, by, in, values, liked, draw }. My packs first, then saved mixes, then the gallery */
  function build() {
    if (!box.isConnected) return; const liked = getLiked(), mixes = liked.mixes.map((text, i) => [text, readMix(text), `Mix ${liked.mixes.length - i}`]).filter(([, ids]) => ids?.every((id) => byId.has(id)));
    const list = [...mine.map((p) => ({ key: p.id, name: p.name, by: 'My packs', in: ['my'], values: whole9(p.at), own: p })), ...mixes.map(([key, ids, name]) => ({ key, name, by: 'Saved mix', in: ['my'], values: meet(ids), ids, star: true })),
      ...LIST.packs.map((p) => ({ key: p.id, name: p.name, by: p.maker || 'Flag texture packs', in: p.in, values: mixAddresses(BASE, PARTS.map(() => p.id)), pack: p, star: true, twice: p.id[0] === '_' && offered.has(letters_(p.name)) }))];
    const top = grid.scrollTop; near.disconnect(); cards.clear(); all_ = list;
    grid.replaceChildren(...list.map((p) => {
      const c = document.createElement('div'), pick = add(c, 'button', { type: 'button', className: 'pick', title: `${p.name}, ${p.by}`, onclick: () => apply(p.values, p.name, null) }); c.className = 'card'; pick.setAttribute('aria-label', `Use ${p.name}`);
      const pic = p.pack?.row >= 0 || p.own ? add(pick, 'img', { alt: '', width: 640, height: 400, referrerPolicy: 'no-referrer' }) : add(pick, 'canvas', { width: 640, height: 400 }); add(pick, 'span', { textContent: p.name }); const by = add(pick, 'span', { className: 'by', textContent: p.by });
      c.draw = () => {
        if (p.own) drawing(p.own.at).then(({ src, wrong }) => { if (src) pic.src = src; if (wrong.length) by.textContent = wrong.length > 4 ? 'Most of its pictures do not load' : `Does not load: ${wrong.join(', ')}`; });
        else if (p.pack?.row >= 0) pic.src = `${BASE}previews/${p.key}.webp`; else sceneOf(pic, p.ids ?? PARTS.map(() => p.key)).catch(() => { by.textContent = 'Its pictures do not load'; });
      };
      if (p.star) { const s = add(c, 'button', { type: 'button', className: 'star', onclick: () => like_(p.key) }), on = p.ids || liked.packs.includes(p.key); s.textContent = on ? '\u2605' : '\u2606'; s.setAttribute('aria-pressed', String(!!on)); s.setAttribute('aria-label', `Favorite: ${p.name}`); p.liked = !!on; }
      if (p.own && !p.own.written) { const tools = add(c, 'div', { className: 'tools' }), tool = (textContent, words, onclick) => { const b = add(tools, 'button', { type: 'button', textContent, onclick }); b.setAttribute('aria-label', `${words} ${p.name}`); b.title = words; }; tool('\u2190', 'Move earlier', () => move(p.own, -1)); tool('\u2192', 'Move later', () => move(p.own, 1)); tool('Change', 'Change', () => form(p.own)); tool('Remove', 'Remove', () => remove(p.own)); p.tools = tools; }
      p.card = c; cards.set(p.key, c); near.observe(c); return c;
    }));
    exportAll.hidden = copyAll.hidden = !mine.length; sift(); light(valuesNow()); grid.scrollTop = top;
  }
  function like_(key) { const l = getLiked(), kind = key.includes('.') ? 'mixes' : 'packs'; l[kind] = l[kind].includes(key) ? l[kind].filter((x) => x !== key) : [key, ...l[kind]]; put('liked', { packs: l.packs, mixes: l.mixes }); build(); cards.get(key)?.querySelector('.star')?.focus({ preventScroll: true }); }
  const inGroup = (p, g, searched) => (g === 'liked' ? p.liked : (g === 'all' || p.in.includes(g)) && (!p.twice || searched));
  function sift() {
    const words_ = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), fits = (p) => { const t = `${p.name} ${p.by}`.toLowerCase(); return words_.every((w) => t.includes(w)); }, found = all_.filter(fits);
    let n = 0; for (const p of all_) { const yes = found.includes(p) && inGroup(p, group, !!words_.length); p.card.hidden = !yes; n += yes; if (p.tools) p.tools.hidden = group !== 'my'; }
    const list = [['liked', 'Favorites'], ['all', 'All packs'], ['my', 'My packs'], ...LIST.categories], focus = shade.activeElement?.dataset.group;
    groups.replaceChildren(...list.map(([id, name]) => { const many = found.filter((p) => inGroup(p, id, !!words_.length)).length, b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${name} (${many})`, onclick: () => { group = id; grid.scrollTop = 0; sift(); } }); b.dataset.group = id; b.setAttribute('aria-pressed', String(id === group)); return b; }));
    if (focus) groups.querySelector(`[data-group="${focus}"]`)?.focus({ preventScroll: true });
    none.hidden = n > 0; none.textContent = words_.length ? 'No pack fits. Try another word or group.' : group === 'liked' ? 'No favorites yet. Press the star on a pack.' : 'No packs of your own yet. Press "Paste addresses" or "Import".';
  }

  /* ---------- "My packs" ---------- */
  function keep(words, more) { const ok = store(); build(); tell(ok ? words : 'This browser did not let the script keep the change. It lasts until you leave the page.', more); }
  function move(pack, by) {
    const at = mine.indexOf(pack), to = at + by; if (to < 0 || to >= mine.length || mine[to].written) return;
    mine.splice(at, 1); mine.splice(to, 0, pack); store(); build(); cards.get(pack.id).querySelector(`[title="${by < 0 ? 'Move earlier' : 'Move later'}"]`)?.focus({ preventScroll: true });
  }
  function remove(pack) { const at = mine.indexOf(pack); mine.splice(at, 1); keep(`${pack.name} is removed from My packs.`, { undone: () => { mine.splice(at, 0, pack); keep(`${pack.name} is back.`); } }); }
  function takeIn(packs) {
    const before = [...mine], end = mine.findIndex((p) => p.written), news = packs.map(numbered); mine.splice(end < 0 ? mine.length : end, 0, ...news);
    keep(news.length === 1 ? `${news[0].name} is in My packs.` : `${news.length} packs are in My packs.`, { button: news.length === 1 ? `Use ${news[0].name} now` : '', press: () => apply(whole9(news[0].at), news[0].name, null), undone: () => { mine.splice(0, mine.length, ...before); keep('They are taken out again.'); } });
    showCard(news[0].id);
  }
  /* scrolls inside the shelf only */
  function showCard(key) { const c = cards.get(key); if (c && !c.hidden) grid.scrollTop = Math.max(0, c.offsetTop - grid.offsetTop - 40); }

  /* ---------- Previous and Next: through the packs you see ---------- */
  let last = null;
  const line = () => all_.filter((p) => !p.card.hidden).map((p) => [p.values, p.name, p.key]);
  function swap(by) {
    const all = line(); if (!all.length) return tell('There is no pack to go through in this group.');
    /* from the pack asked for last, so that quick presses count */
    const now = (busy && last ? last : valuesNow()).join(), at = all.findIndex(([values]) => values.join() === now), next = all[at < 0 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length];
    last = next[0]; if (next[0].join() === now) return tell(`${next[1]} is the only pack to go through.`);
    showCard(next[2]); apply(next[0], next[1], null);
  }
  function surprise() {
    const now = valuesNow().join(), others = line().filter(([values]) => values.join() !== now); if (!others.length) return false;
    const [values, name] = others[Math.floor(Math.random() * others.length)]; apply(values, name, null); return true;
  }

  /* ---------- the small windows ---------- */
  function sheet(title) {
    const box = add(root, 'dialog', {}); add(box, 'h2', { textContent: title }); box.addEventListener('close', () => box.remove());
    const said = document.createElement('p'); said.className = 'wrong'; said.setAttribute('role', 'alert');
    return { box, said, row: () => add(box, 'div', { className: 'row' }), button: (to, textContent, onclick, className = '') => add(to, 'button', { type: 'button', textContent, onclick, className }) };
  }
  const NAMES = [['speedpadred', 2], ['speedpadblue', 3], ['speedpad', 1], ['portalred', 5], ['portalblue', 6], ['portal', 4], ['gravitywell', 8], ['splats', 7], ['tiles', 0]];
  /* a pasted block, sorted into the nine boxes: by the words before an address or its file name, the rest in order. Also reads a SharePack */
  function sortOut(text) {
    const at = Array(9).fill(''), rest = [], short = text.trim();
    if (/^[\w-]{1,12}(\|[\w-]{1,12}){7,8}$/.test(short)) { short.split('|').forEach((code, i) => { if (code !== '-') at[i] = `https://i.imgur.com/${code}.png`; }); return { at, found: 9, guessed: 0 }; }
    const letters = (t) => t.toLowerCase().replace(/[^a-z]/g, ''), is = (t) => NAMES.find(([word]) => letters(t).includes(word))?.[1]; let end = 0;
    for (const found of text.matchAll(/https?:\/\/[^\s"'<>|]+/g)) {
      const words = text.slice(end, found.index).split(/[\n|]/).pop(), src = address(found[0].replace(/[,;)]+$/, '')); end = found.index + found[0].length; if (!src) continue;
      const box = is(words) ?? is(src.split(/[?#]/)[0].split('/').pop());
      if (box !== undefined && !at[box]) at[box] = src; else rest.push(src);
    }
    const guessed = rest.length; for (const src of rest) { const free = at.indexOf(''); if (free >= 0) at[free] = src; }
    return { at, found: at.filter(Boolean).length, guessed };
  }
  /* a new pack, or a change to one of yours */
  function form(pack, values = null, nameOnly = false) {
    const { box, said, row, button } = sheet(pack ? 'Change this pack' : nameOnly ? 'Save the textures you use now' : 'Add a pack from addresses');
    const label = (words, input) => { const l = add(box, 'label', {}); l.append(words, input); return input; };
    const name = document.createElement('input'); name.maxLength = 50; name.value = pack?.name ?? (nameOnly ? nameOf(values) : '');
    const inputs = LABELS.map((_, i) => Object.assign(document.createElement('input'), { value: (pack?.at ?? values ?? [])[i] ?? '', spellcheck: false, placeholder: i ? 'Empty: the game\'s own picture' : 'https://' }));
    if (!pack && !nameOnly) {
      const block = label('Paste the addresses here, all in one go. The script sorts them by their file names.', Object.assign(document.createElement('textarea'), { rows: 4, spellcheck: false }));
      const sorted = add(box, 'p', { className: 'small' });
      block.addEventListener('input', () => { const r = sortOut(block.value); inputs.forEach((input, i) => { input.value = r.at[i]; }); sorted.textContent = r.found ? `${r.found} of 9 found.${r.guessed ? ' The file names do not tell which picture is which, so they stand in the order of the game\'s page. Look whether that is right.' : ''}` : block.value.trim() ? 'There is no address in this text that begins with https.' : ''; });
    }
    label('What is the pack called?', name);
    if (nameOnly) add(box, 'p', { className: 'small', textContent: 'The nine addresses in the boxes of this page are saved with it.' }); else LABELS.forEach((words, i) => label(words, inputs[i]));
    box.append(said);
    const foot = row();
    button(foot, pack ? 'Save the change' : 'Add the pack', () => {
      const wrong = inputs.findIndex((input) => input.value.trim() && !address(input.value)); if (wrong >= 0) { said.textContent = `The address of ${LABELS[wrong]} must begin with https and have no spaces.`; inputs[wrong].focus(); return; }
      const made = cleanPack({ name: name.value, at: inputs.map((input) => input.value) });
      if (!cleanName(name.value)) { said.textContent = 'Give the pack a name.'; name.focus(); return; }
      if (!made) { said.textContent = 'Paste at least one address.'; return; }
      box.close();
      if (pack) { const was = { name: pack.name, at: pack.at }; Object.assign(pack, made); keep(`${pack.name} is changed.`, { undone: () => { Object.assign(pack, was); keep(`${pack.name} is as it was.`); } }); } else takeIn([made]);
    }, 'main');
    if (pack) button(foot, 'Copy this pack for a friend', () => copy(shareLine([pack]), `${pack.name} is copied as one line. A friend with this script pastes it under "Import".`));
    button(foot, 'Close', () => box.close());
    box.showModal(); (nameOnly || pack ? name : box.querySelector('textarea')).focus();
  }

  /* ---------- sharing: one line of text ---------- */
  function fromLink(given = '') {
    const { box, said, row, button } = sheet('Import packs'), l = add(box, 'label', { textContent: 'Paste the line a friend sent you. A saved file works too.' });
    const text = add(l, 'textarea', { rows: 4, spellcheck: false }), list = add(box, 'ul', {}); box.append(said);
    const foot = row(), go = button(foot, 'Add them', () => { box.close(); takeIn(packs); }, 'main'); go.hidden = true;
    const file = add(box, 'input', { type: 'file', accept: '.txt,text/plain', hidden: true });
    file.addEventListener('change', async () => { const one = file.files[0]; if (one && one.size < 2e6) { text.value = (await one.text()).split('\n')[0]; text.dispatchEvent(new Event('input')); } });
    button(foot, 'Open a file', () => file.click()); button(foot, 'Close', () => box.close());
    let packs = [];
    text.addEventListener('input', () => {
      const all = readPacks(text.value), have = new Set(mine.map((p) => p.at.join())); packs = all.filter((p) => !have.has(p.at.join()) && have.add(p.at.join())).slice(0, Math.max(0, 200 - mine.length));
      list.replaceChildren(...packs.map((p) => { const hosts = [...new Set(p.at.filter(Boolean).map((v) => (v[0] === '/' ? 'the game' : new URL(v).host)))]; return Object.assign(document.createElement('li'), { textContent: `${p.name}: ${p.at.filter(Boolean).length} of 9 pictures, from ${hosts.join(', ')}` }); }));
      go.hidden = !packs.length; go.textContent = packs.length === 1 ? `Add ${packs[0].name}` : `Add these ${packs.length} packs`;
      said.textContent = packs.length || !text.value.trim() ? '' : all.length ? 'You have these packs already.' : 'There is no pack in this text. Copy the whole line or link and paste it again.';
    });
    if (given) { text.value = given; text.dispatchEvent(new Event('input')); }
    box.showModal(); text.focus();
  }
  async function copy(words, done) {
    try { await navigator.clipboard.writeText(words); tell(done); }
    catch { const { box, row, button } = sheet('Copy this line'), t = add(box, 'textarea', { rows: 5, readOnly: true, value: words }); button(row(), 'Close', () => box.close()); box.showModal(); t.select(); }
  }

  /* ---------- coming here with a pack behind the # ---------- */
  function arrive(first) {
    /* packs brought along in the address are shown first and only added when you say so */
    const brought = /^#take=(flag-packs:[\w-]+)$/.exec(location.hash);
    if (brought) { history.replaceState(history.state, '', location.pathname + location.search); fromLink(brought[1]); return true; }
    let from = ''; try { from = new URL(document.referrer).origin; } catch { /* no page sent the player */ }
    /* only the gallery's own button acts at once: a link on any other page has to ask */
    const mayAct = first && from === HOME;
    if (location.hash === '#back') {
      history.replaceState(history.state, '', location.pathname + location.search); const before = get('before', null), good = Array.isArray(before) && before.length === 9 && before.every((v) => typeof v === 'string');
      const back = () => (good ? apply(before, '', null) : tell('The script has no earlier textures of yours. Choose one of the game\'s own packs on this page.'));
      if (mayAct || !good) back(); else tell('Do you want your earlier textures back?', { button: 'Put them back', press: back }); return true;
    }
    /* a pack of your own from the gallery: a name and nine addresses. It also goes on the shelf here */
    const brings = /^#own=(flag-packs:[\w-]+)$/.exec(location.hash);
    if (brings) {
      history.replaceState(history.state, '', location.pathname + location.search); const [pack] = readPacks(brings[1]); if (!pack) { tell('This pack could not be read. Go back to the gallery and press Put it on again.'); return true; }
      const wear = () => { const there = mine.find((p) => p.at.join() === pack.at.join()); if (!there) takeIn([pack]); else if (!there.written && there.name !== pack.name) { there.name = pack.name; keep(`${pack.name} is in My packs.`); } apply(whole9(pack.at), pack.name, null); };
      if (mayAct) wear(); else tell(`A link brought you here with the texture pack ${pack.name}.`, { button: `Use ${pack.name} now`, press: wear }); return true;
    }
    const asked = /^#(pack|mix)=([\w.-]{1,600})$/.exec(location.hash);
    if (!asked) return false;
    /* out of the address, so that loading the page again does not do it again */
    history.replaceState(history.state, '', location.pathname + location.search);
    const [, kind, value] = asked, ids = kind === 'mix' ? readMix(value) : null, known = [...PACKS, ...THEIR_PACKS].map(([id]) => id);
    const mixed = ids?.every((id) => known.includes(id)) ? meet(ids) : null, name = mixed ? nameOf(mixed) : PACKS.find(([folder]) => folder === value)?.[1];
    if (!name) { tell('This script does not know that pack. Install its newest version from the gallery.'); return true; }
    const values = mixed ?? ofPack(value);
    showCard(value);
    if (mayAct) apply(values, name, null);
    else tell(`A link brought you here with ${name === 'Your mix' ? 'a mix of texture packs' : `the texture pack ${name}`}.`, { button: name === 'Your mix' ? 'Use this mix now' : `Use ${name} now`, press: () => apply(values, name, null) });
    return true;
  }

  function start() {
    document.body.append(host);
    if (!whole) { if (/^#(pack|mix)=/.test(location.hash)) tell('The game has changed its textures page, and this script cannot fill it in any more. Copy the addresses of the pack by hand.'); return; }
    /* a pack chosen by hand among the game's own ends what the script has on */
    document.addEventListener('click', (e) => { if (e.isTrusted && (e.target.closest?.('#texture-list .texture-choice') || e.target.closest?.('#custom-textures-btn'))) setOn(null); }, true);
    shelf(); light(valuesNow()); const note = readNote(), on = nameOf(valuesNow());
    if (arrive(true)) return;
    if (choice.surprise && !note && surprise()) return;
    if (on) tell(`${on} is on. Start a game to see it.`, { back: note?.before ?? null });
  }
  /* the page writes your present textures into the boxes while it loads: wait until it has */
  if (document.readyState === 'complete') setTimeout(start); else addEventListener('load', () => setTimeout(start));
  addEventListener('hashchange', () => { if (whole) arrive(false); });
  }
})();
