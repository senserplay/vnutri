// Shared renderer for the website and the single-file preview.
export function registerAtlas({assets,routes,css,unlocked=routes.map(r=>r.id),initialId,storage=null}){
const available=routes.filter(r=>unlocked.includes(r.id));
const limited=available.length<routes.length;
const saveKey='nutrient-atlas-v1';
const color={starch:'#ffca69',lactose:'#86ddff',sucrose:'#ff9475',protein:'#d0b1ff',fat:'#93e8ac'};
const hue={g:'#ffd17c',l:'#86ddff',s:'#ff9275',p:'#d5b5ff',f:'#9ce9a8',n:'#fff3d4',v:'#ffb6a4'};
const routeShapes={
 starch:'<path d="M5 18L13 11L21 18L28 10M13 11V4"/><circle cx="5" cy="18" r="3"/><circle cx="13" cy="11" r="3"/><circle cx="21" cy="18" r="3"/><circle cx="28" cy="10" r="3"/>',
 lactose:'<path d="M2 9l7-4 7 4v8l-7 4-7-4zM16 9l7-4 7 4v8l-7 4-7-4z"/>',
 sucrose:'<path d="M2 9l7-4 7 4v8l-7 4-7-4zM16 9l8-4 6 8-6 8-8-4z"/>',
 protein:'<path d="M3 16C6 3 19 2 19 14S5 21 12 12 30 3 29 18" stroke-width="3"/><circle cx="29" cy="18" r="2"/>',
 fat:'<path d="M6 4V22M6 5H17L21 8 28 5M6 13H18L22 16 28 13M6 21H28"/>'
};
const icons={play:'M8 5L19 12 8 19Z',pause:'M8 5V19M16 5V19',prev:'M15 5L8 12 15 19',next:'M9 5L16 12 9 19',undo:'M3 5V11H9M3 11A9 9 0 1 1 6 19',all:'M2 6L9 3 15 6 22 3V18L15 21 9 18 2 21ZM9 3V18M15 6V21',zoom:'M17 17L22 22M10 6V14M6 10H14M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10',fit:'M9 4V9H4M15 4V9H20M4 15H9V20M15 20V15H20'};
const icon=id=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
function panorama(){
 const layers={art:[],lines:[],labels:[]};
 function piece(layer,key,inside){layers[layer].push('<g data-part="'+key+'">'+inside+'</g>')}
 function art(key,inside){piece('art',key,inside)}
 function cut(key,id,path){
  const fade = ['bowel','cap','lymph','upper','gut','liver','pancreas','bile'].includes(key)?' mask="url(#fringe)"':'';
  art(key,`<clipPath id="crop-${key}"><path d="${path}"/></clipPath><g${fade} clip-path="url(#crop-${key})"><use href="#${id}"/></g>`);
 }
 function stroke(key,t,d,style=''){
  piece('lines',key,`<g style="color:${hue[t]}"><path class="rim" d="${d}"/><path class="trail ${style}" d="${d}" marker-end="url(#arrow-${t})"/></g>`);
 }
 function pin(key,x,y,t='n',r=6){
  piece('labels',key,`<circle cx="${x}" cy="${y}" r="${r+2}" fill="#08242b" stroke="${hue[t]}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r-2}" fill="${hue[t]}"/>`);
 }
 function label(key,x,y,txt,t='n',size=18,align='middle'){
  piece('labels',key,`<text class="name" x="${x}" y="${y}" fill="${hue[t]}" text-anchor="${align}" font-size="${size}">${txt}</text>`);
 }
 function beads(key,x,y,t,count=4){
  const chain=Array.from({length:count},(_,i)=>`<circle cx="${x+i*10}" cy="${y+i%2*6}" r="6" fill="${hue[t]}" stroke="#173036" stroke-width="1.7"/>`).join('');
  piece('labels',key,chain);
 }
 // Artwork lives in a fixed coordinate system. The cut lines follow the outlines of the original paintings.
 art('mouth',`<g filter="url(#paint)">
 <path d="M131 63Q151 14 216 31Q237 36 259 54C288 64 323 48 343 78Q354 89 352 131H322Q321 95 298 97C260 95 248 116 208 117Q151 120 131 63" fill="url(#warm)"/>
 <path d="M138 65C197 35 219 46 248 65S306 57 329 82Q341 93 340 130H331Q333 80 288 86C243 92 214 126 138 65" fill="#822932"/>
 <path d="M146 56Q185 45 221 52L216 66Q204 68 199 63Q182 70 177 65Q162 69 151 66Z" fill="#ffe2b7"/>
 <path d="M156 85Q211 65 254 85Q211 119 156 85" fill="#f17461"/>
 <path d="M159 86Q199 70 232 82Q190 77 165 91" fill="#ffac84"/>
 <path d="M127 63Q154 18 185 35Q207 23 244 55Q194 39 127 63M127 65Q183 124 246 98Q181 142 127 65" fill="#ed604c"/>
 <path d="M142 49Q163 30 181 38M145 83Q167 105 196 106" stroke="#ffac77" stroke-width="5" fill="none"/>
 </g>`);
 cut('upper','body','M318 128H354C351 204 378 228 406 181C444 122 540 156 517 257Q502 339 411 335C332 351 331 307 292 306L272 292Q298 271 330 281Q390 295 369 235Q316 216 318 128Z');
 cut('gut','body','M284 283L307 305Q271 311 271 353Q275 370 293 374L301 410 221 396 242 349Q240 305 284 283Z');
 cut('bowel','body','M127 473Q119 362 213 361L278 376 328 373 449 355Q507 397 480 491Q464 538 405 539Q347 534 339 560L241 558Q254 537 270 509Q191 573 127 473Z');
 cut('liver','body','M22 368C8 303 35 218 123 220C196 218 176 242 235 244Q279 244 289 271Q278 278 267 278Q242 279 230 306L182 329Q144 354 112 366Q75 379 46 403Q24 405 22 368Z');
 cut('bile','body','M159 350Q172 310 213 309L247 337 271 363 216 361Z');
 cut('pancreas','body','M270 354Q281 307 324 326L408 337Q439 330 439 340Q416 368 348 364L289 374Z');
 cut('brush','wall','M610 150H693V556H610Z');
 cut('enter','wall','M693 150H873V556H693Z');
 cut('cap','wall','M883 244H1078V353H883Z');
 cut('lymph','wall','M883 398H1078V512H883Z');
 art('tissue','<g mask="url(#cellFade)"><svg x="1111" y="130" width="452" height="420" viewBox="1170 152 344 139" preserveAspectRatio="none"><use href="#mitoArt"/></svg><use href="#mitoArt" mask="url(#details)"/></g>');
 // The arterial and portal arcs are separate. The lymphatic lane joins blood only after the thoracic duct.
 function vessel(key,d,c,w){art(key,`<g filter="url(#paint)" fill="none" stroke-linecap="round"><path d="${d}" stroke="${c[0]}" stroke-width="${w}"/><path d="${d}" stroke="${c[1]}" stroke-width="${w*.74}"/><path d="${d}" stroke="${c[2]}" stroke-width="${w*.24}" transform="translate(0,-5)"/></g>`)}
 const vein='M974 297C1044 247 1028 146 890 151C713 162 693 122 531 133S252 136 198 220Q174 258 145 280';
 const supply='M145 280Q160 167 276 126C480 53 626 88 807 78S1011 56 1077 165Q1110 222 1111 290';
 const lymph='M1009 448Q1084 451 1081 372';
 vessel('portal',vein,['#553443','#9a4c52','#cf6d66'],26);
 vessel('system',supply,['#7d2c32','#bc453b','#f68064'],27);
 vessel('venous',lymph,['#525e2c','#80953c','#b9ce66'],25);
 vessel('venous','M1081 372Q1080 328 1106 290',['#7e3036','#bc453b','#ec7e5d'],25);
 // Cell details and excretion are revealed independently of arriving at the tissue.
 cut('mito','mitoArt','M1310 447C1304 404 1348 375 1400 348C1458 316 1513 345 1518 386C1524 443 1460 467 1428 483Q1330 519 1310 447');
 cut('ribosome','mitoArt','M1198 421Q1188 405 1210 399C1224 389 1241 395 1245 416Q1278 436 1241 447L1224 435Q1193 459 1198 421');
 art('lungs','<svg x="1420" y="12" width="128" height="106" viewBox="137 0 356 265"><use href="#drain"/></svg>');
 art('kidneys','<svg x="1391" y="518" width="134" height="107" viewBox="630 0 370 318"><use href="#drain"/></svg>');
 art('drop','<circle cx="1307" cy="537" r="34" fill="url(#oil)" filter="url(#paint)"/><circle cx="1344" cy="545" r="12" fill="url(#oil)"/>');
 art('glycogen','<g filter="url(#paint)">'+Array.from({length:22},(_,i)=>`<circle cx="${1220+Math.cos(i*2.39)*Math.sqrt(i)*6}" cy="${172+Math.sin(i*2.39)*Math.sqrt(i)*5}" r="7" fill="url(#oil)"/>`).join('')+'</g>');
 // Digestion
 stroke('mouth','n','M96 72Q149 75 188 77');pin('mouth',196,77);
 label('mouth',22,28,'Ротовая полость','n',19,'start');
 label('saliva',98,148,'Слюнная амилаза','g');beads('saliva',79,83,'g',3);
 stroke('upper','n','M206 77C290 99 337 37 337 135S411 196 441 231');
 label('upper',401,175,'Пищевод');pin('upper',444,240);label('upper',453,219,'Желудок');
 label('pepsin',463,273,'Пепсин','p');beads('pepsin',424,287,'p');
 stroke('gut','n','M443 249C423 359 274 234 263 346');
 pin('duodenum',263,356);label('duodenum',174,417,'Двенадцатиперстная','n',16);label('duodenum',174,437,'кишка','n',16);
 label('pancreas',379,372,'Поджелудочная','n',16);
 stroke('pancreas','n','M416 346Q330 326 276 354','secret');
 label('amylase',388,320,'α-амилаза','g',16);
 label('protease',355,401,'Протеазы','p',16);
 label('lipase',438,401,'Липаза','f',16);
 stroke('bile','f','M174 301L187 331Q225 309 252 352','secret');
 pin('bile',187,331,'f');label('bile',113,360,'Жёлчный пузырь','f',16);
 stroke('bowel','n','M263 366C256 394 331 378 289 408S234 405 213 415Q185 435 248 433T343 435');
 pin('bowel',352,435);label('bowel',304,514,'Тонкая кишка','n',20);
 label('liver',122,252,'Печень','n',20);pin('liver',145,280);
 label('galLiver',77,291,'Галактоза','l',15);label('frLiver',75,313,'Фруктоза','s',15);
 label('brush',599,555,'Щёточная кайма','n',16);
 label('lactase',601,201,'Лактаза','l',15);
 label('sucrase',595,334,'Сахараза','s',15);
 stroke('glucose','g','M361 432C476 422 503 235 641 235');label('glucose',544,266,'Глюкоза','g');
 stroke('galactose','l','M358 427C462 371 511 193 640 224');label('galactose',535,181,'Галактоза','l',17);
 stroke('fructose','s','M362 434C490 437 501 285 642 285');label('fructose',554,304,'Фруктоза','s',17);
 stroke('peptides','p','M362 436Q460 449 522 388T641 356');label('peptides',551,377,'Ди- и трипептиды','p',16);
 stroke('peptides','p','M362 441Q467 469 537 416L640 395');label('peptides',558,433,'Аминокислоты','p',16);
 stroke('micelle','f','M360 443Q473 499 650 471L735 470');
 label('micelle',559,503,'Мицеллы','f');beads('micelle',582,469,'f',3);
 // Membrane, vessels and transport
 label('enter',757,202,'Энтероцит','n',20);
 stroke('sglt','g','M650 235H785');label('sglt',704,225,'SGLT1 + Na⁺','g',16);pin('sglt',655,235,'g');
 stroke('galIn','l','M645 224L659 235');stroke('glut5','s','M650 285H777');pin('glut5',655,285,'s');label('glut5',702,276,'GLUT5','s');
 stroke('glut2','g','M789 235C847 228 858 285 968 296');label('glut2',855,247,'GLUT2','g');pin('glut2',862,266,'g');
 stroke('frOut','s','M782 285Q815 284 858 268');
 stroke('pep','p','M650 356H750');pin('pep',655,356,'p');label('pep',704,347,'PepT1','p');
 stroke('aaIn','p','M650 395Q716 396 754 360');pin('aaIn',655,395,'p');
 stroke('aaOut','p','M758 357Q853 344 966 302');label('aaOut',846,376,'Аминокислоты','p',16);
 pin('cap',974,297,'v');label('cap',957,334,'Капилляр','v',16);
 stroke('pack','f','M742 470L839 453');label('pack',776,505,'Хиломикрон','f');pin('pack',846,453,'f',11);
 stroke('lymph','f','M861 453L1008 448');label('lymph',970,437,'Лимфа','f');
 stroke('venous','f',lymph+'Q1080 328 1106 290');label('venous',1047,502,'Грудной проток','f',16);
 label('venous',1063,362,'Кровь','v',16);pin('venous',1081,372,'v');
 label('lpl',1061,325,'ЛПЛ','f',16);pin('lpl',1106,290,'f');
 stroke('portal','v',vein);label('portal',761,125,'Воротная вена','v',18);
 stroke('system','n',supply);label('system',750,60,'Общий кровоток');
 label('muscleCell',1244,115,'Мышечная клетка','g',19);
 label('aaCell',1132,195,'Клетка ткани','p',15);
 label('adipose',1326,569,'Жировая клетка','f',16);
 stroke('remnants','f','M1097 284C1059 66 1019 27 842 24S430 15 371 66C310 139 225 115 189 177L151 264','secret');
 label('remnants',755,30,'Остатки хиломикронов → печень','f',16);
 // Satellite paths beneath the liver. None is a transport of glycogen.
 pin('liverFork',145,280,'g',8);
 stroke('hepatic','g','M145 290Q131 361 76 418Q37 455 84 515');
 beads('hepatic',86,515,'g',4);
 label('hepatic',146,493,'Гликоген печени','g',17);
 stroke('hepaticUse','g','M127 522Q182 554 229 528');
 label('hepaticUse',210,553,'Глюкоза в кровь','g',16);
 stroke('galLiver','l','M49 299C4 350 17 526 91 575H258');
 label('galLiver',269,582,'Глюкозо-1-фосфат → обмен глюкозы','l',16,'start');
 stroke('frLiver','s','M40 316C-9 395 14 619 124 619H258');
 label('frLiver',269,626,'Фруктозо-1-фосфат → триозы → гликолиз','s',16,'start');
 stroke('glut4','g','M1111 290L1195 274');label('glut4',1153,253,'GLUT4','g',17);pin('glut4',1134,285,'g');
 stroke('aaCell','p','M1111 291Q1156 330 1200 331');label('aaCell',1189,356,'Аминокислоты','p',16);
 stroke('faCell','f','M1106 290Q1097 349 1115 409');
 label('faCell',1050,399,'Жирные кислоты','f',15);
 for(const key of ['fatGoal','fatStore'])stroke(key,'f','M1115 411L1180 448');
 pin('glut4',1203,274,'g');
 stroke('glycolysis','g','M1212 274Q1312 277 1343 376');label('glycolysis',1286,269,'Гликолиз','g',17);
 label('glycolysis',1334,307,'Пируват','g',16);
 label('acetyl',1364,351,'Ацетил-КоА','g',15);
 label('krebs',1418,409,'Цикл Кребса','n',17);
 stroke('chain','g','M1387 386Q1382 339 1440 300');
 label('chain',1440,238,'Дыхательная цепь','g',15);
 label('chain',1440,258,'и АТФ-синтаза','g',15);
 stroke('glycogen','g','M1203 264Q1178 217 1211 196');label('glycogen',1295,178,'Гликоген','g',17);
 label('reserve',1293,200,'В мышце','g',15);label('loading',1274,224,'Топливо при нагрузке','g',15);
 pin('proteinGoal',1207,331,'p');stroke('ribosome','p','M1210 335Q1268 352 1230 399');
 label('ribosome',1226,390,'Рибосома','p',16);
 stroke('enzyme','p','M1226 437Q1243 501 1383 474');label('enzyme',1402,479,'Фермент','p',16);
 stroke('reuse','p','M1400 467Q1313 434 1250 420','secret');label('reuse',1290,430,'Повторный синтез','p',15);
 pin('breakdown',1207,331,'p');stroke('skeleton','p','M1216 331Q1304 334 1333 395');
 stroke('nitrogen','p','M1204 340C1168 413 1127 461 1156 560');
 art('nitrogen','<g transform="translate(1110 490) scale(.34)" clip-path="url(#crop-liver)"><use href="#body"/></g>');
 label('nitrogen',1160,634,'Печень','p',16);
 stroke('kidneys','p','M1203 591C1265 619 1340 596 1415 580');
 label('nitrogen',1154,538,'Азот','p',16);label('skeleton',1304,327,'Углерод','p',15);label('urea',1298,631,'Мочевина в крови','p',16);label('kidneys',1467,641,'Почки · моча','p',17);
 pin('fatGoal',1186,451,'f');pin('fatStore',1186,451,'f');
 stroke('oxidation','f','M1195 451Q1260 481 1341 421');label('oxidation',1401,454,'β-окисление','f',17);
 stroke('tag','f','M1186 459Q1208 515 1275 533');label('tag',1318,507,'Триглицериды','f',16);

 stroke('release','f','M1345 527Q1398 515 1430 494');label('release',1480,516,'Распад жира','f',15);
 pin('mito',1364,401,'g');label('mito',1430,380,'Митохондрия','n',17);
 stroke('atp','g','M1442 298L1468 299');label('atp',1498,306,'АТФ','g',25);
 label('atp',1464,337,'Работа клетки','g',16);
 stroke('lungs','v','M1490 361C1565 281 1522 144 1488 103');label('lungs',1452,156,'CO₂ → выдох','v',17);

 const img=(id,key,x,y,w)=>`<image id="${id}" href="${assets[key]}" x="${x}" y="${y}" width="${w}" height="${w*2/3}"/>`;
 const arrows=Object.keys(hue).map(k=>`<marker id="arrow-${k}" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L11 6 1 11 3 6Z" fill="${hue[k]}" stroke="#162b2c" stroke-width="1"/></marker>`).join('');
 return `<svg class="panorama" viewBox="0 0 1560 660" xmlns="http://www.w3.org/2000/svg" aria-label="Маршруты от полости рта до использования веществ клеткой">
 <defs>${arrows}
 ${img('body','body',-7,128,644)}${img('wall','wall',440,140,645)}${img('mitoArt','cell',906,112,657)}
 <image id="drain" width="1000" height="600" href="${assets.out}"/>
 <linearGradient id="warm" x2="0" y2="1"><stop stop-color="#ffac7c"/><stop offset="1" stop-color="#cb503d"/></linearGradient>
 <radialGradient id="oil" cx=".35" cy=".28" r=".7"><stop stop-color="#fffab4"/><stop offset=".48" stop-color="#f8bf56"/><stop offset="1" stop-color="#c25d27"/></radialGradient>
 <linearGradient id="veil" x2="0" y2="1"><stop stop-color="black"/><stop offset=".17" stop-color="white"/><stop offset=".85" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
 <filter id="paint" x="-7%" width="114%" y="-8%" height="116%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".08 .13" numOctaves="3" seed="23" result="grain"/>
 <feDisplacementMap in="SourceGraphic" in2="grain" scale="3" xChannelSelector="R" yChannelSelector="G" result="painted"/>
 <feColorMatrix in="grain" type="saturate" values="0"/><feComposite in2="painted" operator="in"/>
 <feBlend in2="painted" mode="soft-light"/></filter>
 <mask id="cellFade" maskUnits="userSpaceOnUse" x="1088" y="112" width="472" height="438">
 <rect x="1088" y="112" width="472" height="438" fill="url(#veil)"/>
 </mask><filter id="soft"><feGaussianBlur stdDeviation="7"/></filter><mask id="details" maskUnits="userSpaceOnUse" x="1088" y="112" width="472" height="438"><rect x="1088" y="112" width="472" height="438" fill="white"/><g fill="black" filter="url(#soft)"><path d="M1304 445Q1303 383 1401 341Q1482 299 1513 369Q1535 421 1420 483Q1327 526 1304 445" stroke="black" stroke-width="34"/>
 <path d="M1183 386H1269V454H1183Z" stroke="black" stroke-width="24"/></g></mask>
 <linearGradient id="taper" x2="0" y2="1"><stop offset=".86" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><linearGradient id="endVessel"><stop offset="0" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><mask id="fringe" maskUnits="userSpaceOnUse" x="0" y="0" width="1560" height="660"><rect width="1000" height="559" fill="url(#taper)"/><rect x="999" width="78" height="530" fill="url(#endVessel)"/></mask>
 <pattern id="ink" width="420" height="420" patternUnits="userSpaceOnUse"><image href="${assets.cell}" width="1536" height="1024"/></pattern>
 </defs>
 <rect x="-600" y="-400" width="2460" height="1400" fill="#062c32"/><rect x="-600" y="-400" width="2460" height="1400" opacity=".58" fill="url(#ink)"/>
 ${layers.art.join('')}${layers.lines.join('')}${layers.labels.join('')}
 <g id="cursor" pointer-events="none"><circle r="19" fill="none" stroke="#fff4dd" stroke-width="2.2" opacity=".8"/><circle r="12" stroke="#082228" stroke-width="3"/><path d="M-5 -3V3L0 6 5 3V-3L0-6Z" fill="none" stroke="#09272e" stroke-width="2"/></g>
 </svg>`;
}
const target={
 mouth:[196,77],saliva:[199,78],upper:[444,240],gut:[263,356],duodenum:[263,356],pepsin:[444,240],
 amylase:[263,356],bowel:[352,435],brush:[637,252],glucose:[627,235],fructose:[638,285],galactose:[637,222],
 sglt:[786,235],glut5:[780,285],galIn:[786,235],cap:[974,297],frOut:[974,297],liver:[145,280],system:[1111,290],
 galLiver:[253,575],frLiver:[253,619],peptides:[641,356],aaIn:[756,357],aaCell:[1207,331],
 proteinGoal:[1207,331],breakdown:[1207,331],ribosome:[1229,419],enzyme:[1380,474],reuse:[1250,420],
 bile:[263,356],micelle:[735,470],pack:[846,453],venous:[1106,290],lpl:[1106,290],faCell:[1115,409],
 fatGoal:[1186,451],fatStore:[1186,451],tag:[1275,533],drop:[1307,537],release:[1430,494],
 muscleGoal:[1203,274],stockGoal:[1203,274],glycogen:[1220,172],reserve:[1220,172],loading:[1220,172],
 liverFork:[145,280],hepatic:[105,518],hepaticUse:[229,528],remnants:[137,265],muscleCell:[1203,274],
 glycolysis:[1336,363],acetyl:[1365,380],krebs:[1364,401],chain:[1440,300],nitrogen:[1207,331],urea:[1161,587],
 mito:[1364,401],atp:[1464,292],lungs:[1488,99],kidneys:[1466,580]
};
const fontCSS=css.match(/@font-face\s*\{[^}]+\}/g);
const fontNode=document.createElement('style');fontNode.textContent=fontCSS.join('');document.head.append(fontNode);

// Include every branch, regardless of which steps the player has discovered.
function collectLayers(path,parts=new Set()){
 for(const stage of path.steps){
  for(const id of stage.parts)parts.add(id);
  for(const next of Object.values(stage.choices||{}))collectLayers(next,parts);
 }
 return parts
}
const routeLayers=new Map(routes.map(r=>[r.id,collectLayers(r)]));
const allAvailable=new Set(available.flatMap(r=>[...routeLayers.get(r.id)]));
const summaries={
 starch:'Глюкоза из крахмала может пойти на работу мышцы или пополнить запас гликогена в печени и мышцах.',
 lactose:'Лактаза разделяет лактозу на глюкозу и галактозу. Обе входят через SGLT1, а в печени их пути расходятся.',
 sucrose:'Глюкоза входит в энтероцит через SGLT1, фруктоза — через GLUT5. У обоих сахаров общий выход через GLUT2.',
 protein:'Из аминокислот клетка собирает белки или использует их углеродную часть для получения энергии. Избыток азота выводится с мочевиной.',
 fat:'Хиломикроны поступают через лимфу в кровь. Жирные кислоты могут дать мышце энергию или пополнить запас жира.'
};

class NutrientAtlas extends HTMLElement{
 constructor(){
  super();
  const view=this.attachShadow({mode:'open'});
  this.el=id=>view.getElementById(id);
  this.progress=new Map();
  const savedId=this.restore();
  this.route=available.find(r=>r.id===initialId)||available.find(r=>r.id===savedId)||available[0];this.overview=false;this.filter=null;
  const tabs=routes.map(({id,name})=>{
   if(!unlocked.includes(id))return `<button data-locked="${id}" popovertarget="lock-${id}" aria-haspopup="dialog" aria-label="${name} — маршрут закрыт. Как открыть?">
    <svg viewBox="0 0 26 26" width="24" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
     <rect x="5.5" y="11" width="15" height="12" rx="3"/><path d="M8.5 11V8a4.5 4.5 0 0 1 9 0v3M13 16v2"/>
    </svg>${name}</button>`;
   return `<button data-route="${id}" style="--tint:${color[id]}" aria-pressed="false"><svg viewBox="0 0 32 26" width="32" height="26" fill="#0a2227" stroke="currentColor" stroke-width="2" aria-hidden="true">${routeShapes[id]}</svg>${name}<span class="meter"></span></button>`
  }).join('');
  const notices=routes.filter(r=>!unlocked.includes(r.id)).map(({id,name})=>`
   <div popover id="lock-${id}" class="lock-notice" role="dialog" aria-labelledby="lock-title-${id}" aria-describedby="lock-info-${id}">
    <strong id="lock-title-${id}">Маршрут пока закрыт</strong>
    <button popovertarget="lock-${id}" popovertargetaction="hide" aria-label="Закрыть подсказку">×</button>
    <p id="lock-info-${id}">Чтобы открыть этот путь на карте, завершите экспедицию «${name}».</p>
    <a autofocus href="./?campaign=${id}">К экспедиции «${name}» <span aria-hidden="true">→</span></a>
   </div>`).join('');
  view.innerHTML=`<style>${css.replace(/@font-face\s*\{[^}]+\}/g,'')}</style>
   ${notices}
   <div class="frame">
    <header><h1>Итоговая карта</h1><nav aria-label="Вещество"><button id="allRoutes" hidden>Все</button>${tabs}</nav>
     <div class="actions"><button id="whole">${icon('all')} Вся карта</button><button id="zoom" aria-label="Увеличить" title="Увеличить">${icon('zoom')}</button><button id="reset" title="Начать заново" aria-label="Начать заново">${icon('undo')}</button></div>
    </header>
    <div class="field"><div id="viewport" tabindex="0" aria-label="Карта. При увеличении перемещайте её пальцем или мышью.">${panorama()}
      <svg id="leaders" aria-hidden="true"></svg>
      <div id="options" role="group" aria-label="Выберите продолжение на карте"></div>
     </div>
    </div>
    <footer><div id="story" aria-live="polite"><div class="heading"><span id="counter"></span><h2 id="title"></h2></div><p id="info"></p></div>
    <div class="controls">
    <div class="row"><button id="back" title="Предыдущий шаг" aria-label="Предыдущий шаг">${icon('prev')}</button>
    <button id="play" aria-label="Запустить" title="Автопоказ">${icon('play')}</button>
    <input id="seek" type="range" min="0" value="0" aria-label="Открытые шаги">
    <button id="next">Дальше ${icon('next')}</button><button id="finish">До выбора</button></div></div></footer>
   </div>`;
  this.layers=[...view.querySelectorAll('[data-part]')];
  this.tabs=[...view.querySelectorAll('[data-route]')];
  const q=this.el;
  for(const tab of view.querySelectorAll('[data-locked]')){
   const notice=q('lock-'+tab.dataset.locked);
   const place=()=>{
    if(!notice.matches(':popover-open'))return;
    const bounds=tab.getBoundingClientRect();
    if(bounds.bottom<=0||bounds.top>=innerHeight){notice.hidePopover();return}
    const center=bounds.left+bounds.width/2;
    const {width,height}=notice.getBoundingClientRect();
    const left=Math.max(12,Math.min(center-width/2,document.documentElement.clientWidth-width-12));
    const above=bounds.bottom+height+20>innerHeight && bounds.top>height+20;
    notice.classList.toggle('above',above);
    notice.style.left=left+'px';
    notice.style.top=Math.max(8,Math.min(above?bounds.top-height-10:bounds.bottom+10,innerHeight-height-8))+'px';
    notice.style.setProperty('--tip',Math.max(18,Math.min(center-left,width-18))+'px')
   };
   notice.onbeforetoggle=e=>{
    if(e.newState==='open'){
     this.stop();
     requestAnimationFrame(place);
     window.addEventListener('resize',place);
     window.addEventListener('scroll',place,true)
    }else{
     window.removeEventListener('resize',place);
     window.removeEventListener('scroll',place,true);
     if(notice.contains(view.activeElement))tab.focus({preventScroll:true})
    }
   }
  }
  for(const tab of this.tabs)tab.onclick=()=>{
   if(this.overview)this.filterBy(tab.dataset.route);
   else this.select(tab.dataset.route)
  };
  q('allRoutes').onclick=()=>this.filterBy(null);
  q('whole').onclick=()=>{this.stop();this.overview=!this.overview;this.filter=this.overview&&available.length===1?available[0]:null;this.render()};
  q('reset').title='Сбросить просмотр карты';
  q('reset').setAttribute('aria-label',q('reset').title);
  q('reset').onclick=()=>{
   if(storage&&!confirm('Начать просмотр карты заново? Пройденные экспедиции останутся открытыми.'))return;
   this.progress.clear();this.select(this.route.id)
  };
  q('next').onclick=()=>{this.stop();this.go(this.atEnd?this.previousFork():this.index+1)};
  q('back').onclick=()=>{this.stop();this.go(this.index-1)};
  q('finish').onclick=()=>{
   this.stop();
   this.go(this.atEnd?this.previousFork():this.path.length-1)
  };
  q('seek').oninput=e=>{this.stop();this.go(+e.target.value)};
  q('play').onclick=()=>this.togglePlay();
  const vp=q('viewport');
  q('zoom').onclick=()=>{
   const large=vp.classList.toggle('large');
   q('zoom').innerHTML=icon(large?'fit':'zoom');
   q('zoom').title=large?'По размеру окна':'Увеличить';
   q('zoom').setAttribute('aria-label',q('zoom').title);
   this.position()
  };
  let origin;
  vp.onpointerdown=e=>{
   if(e.target.closest('button')||e.pointerType!=='mouse'||e.button!==0)return;
   vp.setPointerCapture(e.pointerId);
   origin=[vp.scrollLeft+e.clientX,vp.scrollTop+e.clientY]
  };
  vp.onpointermove=e=>{if(origin)vp.scrollTo(origin[0]-e.clientX,origin[1]-e.clientY)};
  vp.onlostpointercapture=()=>{origin=null};
  this.observer=new ResizeObserver(()=>this.position());
 }
 connectedCallback(){
  this.observer.observe(this.el('viewport'));
  this.observer.observe(this.shadowRoot.querySelector('.panorama'));
  this.select(this.route.id);
 }
 disconnectedCallback(){this.stop();this.observer.disconnect()}
 // Persist IDs only. Reconstruct the path from the current route tree, never from saved UI.
 save(){
  if(!storage)return;
  const states={};
  for(const [id,s] of this.progress)states[id]={
   path:s.path.map(step=>step.id),index:s.index,opened:[...s.opened].map(step=>step.id)
  };
  try{storage.setItem(saveKey,JSON.stringify({active:this.route.id,states}))}catch{}
 }
 restore(){
  let saved;
  try{saved=JSON.parse(storage?.getItem(saveKey)||'null')}catch{return}
  for(const route of available){
   const raw=saved?.states?.[route.id];
   if(!Array.isArray(raw?.path)||!Array.isArray(raw.opened)||!Number.isInteger(raw.index))continue;
   const path=[...route.steps],opened=new Set(),ids=new Set(raw.opened);
   while(path.length<raw.path.length){
    const branch=Object.values(path.at(-1).choices||{}).find(b=>b.steps[0].id===raw.path[path.length]);
    if(!branch)break;
    path.push(...branch.steps)
   }
   if(raw.index<0||raw.index>=path.length||path.some((step,i)=>step.id!==raw.path[i]))continue;
   function collect(branch){
    for(const step of branch.steps){
     if(ids.has(step.id))opened.add(step);
     for(const child of Object.values(step.choices||{}))collect(child)
    }
   }
   collect(route);
   this.progress.set(route.id,{path,opened,index:raw.index})
  }
  return saved?.active
 }
 get state(){return this.progress.get(this.route.id)}
 get path(){return this.state.path}
 get index(){return this.state.index}
 get stage(){return this.path[this.index]}
 get atEnd(){return this.index===this.path.length-1}
 get fork(){return this.stage.choices}
 previousFork(){return this.path.slice(0,this.index).findLastIndex(s=>s.choices)}
 filterBy(id){
  this.filter=available.find(r=>r.id===id)??null;
  this.render()
 }
 select(id){
  if(!unlocked.includes(id))return;
  this.stop();
  this.overview=false;
  this.route=available.find(r=>r.id===id);
  if(!this.progress.has(id))this.progress.set(id,{path:this.route.steps,index:0,opened:new Set()});
  this.go(this.index)
 }
 stop(){
  clearInterval(this.clock);this.clock=null;
  const btn=this.el('play');
  btn.innerHTML=icon('play');btn.title='Автопоказ';btn.setAttribute('aria-label','Запустить')
 }
 togglePlay(){
  if(this.clock){this.stop();return}
  if(this.fork||this.atEnd)return;
  const btn=this.el('play');
  btn.innerHTML=icon('pause');btn.title='Пауза';btn.setAttribute('aria-label','Пауза');
  this.clock=setInterval(()=>this.go(this.index+1),3900);
  this.go(this.index+1)
 }
 go(index){
  const s=this.state;
  s.index=Math.min(s.path.length-1,Math.max(index,0));
  // The scrubber never skips an undecided fork, even after rewinding.
  const gate=s.path.findIndex((stage,i)=>i>=s.index&&stage.choices);
  if(gate>=0)s.path=s.path.slice(0,gate+1);
  // Looking back moves only the cursor. Every visited segment stays discovered.
  for(const stage of s.path.slice(0,s.index+1))s.opened.add(stage);
  if(this.fork||this.atEnd)this.stop();
  this.save();
  this.render();
  this.dispatchEvent(new CustomEvent('atlas-change',{detail:{
   campaign:this.route.id,current:this.stage.id,opened:[...s.opened].map(x=>x.id)
  }}))
 }
 choose(id){
  const branch=this.fork?.[id];
  if(!branch)return;
  this.state.path=[...this.path.slice(0,this.index+1),...branch.steps];
  this.go(this.index+1);
  if(!this.fork)this.el('next').focus({preventScroll:true})
 }
 choices(){
  const q=this.el,host=q('options');
  host.replaceChildren();
  if(this.overview||!this.fork)return;
  for(const [id,way] of Object.entries(this.fork)){
   const button=document.createElement('button');
   button.dataset.end=id;
   const done=way.steps.every(s=>this.state.opened.has(s));
   button.innerHTML=(done?'<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M2 10L8 16 18 4"/></svg>':'')+way.label;
   button.setAttribute('aria-label',way.label+(done?' · открыто':''));
   button.onclick=()=>this.choose(id);
   host.append(button)
  }
 }
 position(){
  const q=this.el, area=q('viewport'),svg=area.querySelector('.panorama');
  const leaders=q('leaders');
  leaders.replaceChildren();
  const labels=svg.querySelectorAll('g.lit text');
  svg.querySelectorAll('.under-choice').forEach(t=>t.classList.remove('under-choice'));
  if(!this.isConnected||!area.clientWidth)return;
  // Frame the part of the drawing already visited. A manual zoom keeps the full coordinate system.
  const early=!this.overview&&!area.classList.contains('large')&&area.clientWidth>900;
  const seen=key=>this.visible.has(key);
  const view= !early||seen('cap')||seen('lymph') ? '0 0 1560 660'
    : !seen('upper') ? '-160 -67 702 297'
    : !seen('enter') ? '-223 -16 1404 594'
    : '-123 -16 1404 594';
  svg.setAttribute('viewBox',view);
  const matrix=svg.getScreenCTM(),rect=area.getBoundingClientRect();
  const [x,y]=target[this.stage.parts.at(-1)];
  const point=new DOMPoint(x,y).matrixTransform(matrix);
  const ax=point.x-rect.left+area.scrollLeft,ay=point.y-rect.top+area.scrollTop;
  const w=svg.clientWidth,h=svg.clientHeight;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  let cx=ax,cy=ay;
  if(this.fork&&!this.overview){
   const buttons=[...q('options').children],size=Math.max(...buttons.map(b=>b.offsetWidth));
   const distance=clamp(170*matrix.a,138,238);
   const compact=area.clientWidth<500;
   const left=clamp(ax+(compact?38:distance*.52),12,w-size-17);
   const base=clamp(ay,92,h-92);
   cx=(ax+left+size)/2;cy=base;
   leaders.setAttribute('width',w);leaders.setAttribute('height',h);
   buttons.forEach((b,i)=>{
    const above=this.stage.id==='muscleFork'?b.dataset.end==='reserve':['muscle','energy'].includes(b.dataset.end);
    const yy=base+(above?-1:1)*clamp(87*matrix.a,50,118);
    b.style.left=left+'px';b.style.top=yy-b.offsetHeight/2+'px';
    const d='M'+(ax+10)+' '+ay+' C'+(ax+38)+' '+ay+' '+(left-40)+' '+yy+' '+left+' '+yy;
    // Keep prompts legible over previously visited anatomy.
    for(const text of labels){
     const t=text.getBoundingClientRect(),bx=left-area.scrollLeft+rect.left,by=yy-area.scrollTop+rect.top;
     if(t.left<bx+b.offsetWidth+6&&t.right>bx-6&&Math.abs((t.top+t.bottom)/2-by)<b.offsetHeight/2+t.height/2+5)text.classList.add('under-choice')
    }
    leaders.insertAdjacentHTML('beforeend','<path d="'+d+'" stroke="#08272c" stroke-width="5"/><path d="'+d+'" stroke="var(--current)" stroke-width="2.8" stroke-dasharray="4 5"/>');
   });
   // The duodenum label is printed on two lines. Hide both while a button covers either line.
   const caption=svg.querySelectorAll('[data-part="duodenum"] text');
   if([...caption].some(t=>t.classList.contains('under-choice')))caption.forEach(t=>t.classList.add('under-choice'));
  }
  if(!this.overview)area.scrollTo({left:cx-area.clientWidth/2,top:cy-area.clientHeight/2,behavior:'instant'})
  else if(!this.wasOverview)area.scrollTo({left:0,top:0,behavior:'instant'});
  this.wasOverview=this.overview;
 }
 render(){
  const q=this.el,stage=this.stage,r=this.route,full=this.overview;
  const shown=new Set(),active=new Set(this.path.slice(0,this.index+1).flatMap(s=>s.parts));
  const selected=full?this.filter:r;
  const filterLayers=full?selected?routeLayers.get(selected.id):allAvailable:null;
  this.style.setProperty('--current',selected?color[selected.id]:'var(--gold)');
  this.shadowRoot.querySelector('.frame').classList.toggle('overview',full);
  q('allRoutes').hidden=!full||available.length===1;
  q('allRoutes').setAttribute('aria-pressed',full&&!selected);
  q('reset').hidden=full;
  for(const c of available){
   const state=this.progress.get(c.id);
   if(state)for(const step of state.opened)for(const id of step.parts)shown.add(id);
   const tab=this.tabs.find(t=>t.dataset.route===c.id);
   tab.setAttribute('aria-pressed',c===selected);
   tab.style.setProperty('--progress',state?100*state.opened.size/c.total+'%':'0%');
  }
  this.visible=shown;
  for(const node of this.layers){
   const id=node.dataset.part;
   node.classList.toggle('lit',full?(!filterLayers||filterLayers.has(id)):shown.has(id));
   node.classList.toggle('muted',!full&&shown.has(id)&&!active.has(id))
  }
  const cursor=q('cursor');
  cursor.style.display=full?'none':'';
  const [x,y]=target[stage.parts.at(-1)];
  cursor.setAttribute('transform',`translate(${x} ${y})`);cursor.style.fill=color[r.id];
  q('whole').setAttribute('aria-pressed',full);
  q('whole').innerHTML=icon('all')+(full?'К маршруту':limited?'Обзор':'Вся карта');
  this.shadowRoot.querySelector('nav').setAttribute('aria-label',full?'Фильтр карты по веществу':'Выберите вещество');
  q('counter').textContent=full?'':r.name+'  ·  '+(this.fork?'Выбор пути':'Шаг '+(this.index+1));
  q('title').textContent=full?(selected?.name||(limited?'Открытые маршруты':'Пять веществ на одной карте')):stage.title;
  q('info').textContent=full?(selected?summaries[selected.id]:'Выберите вещество сверху, чтобы увидеть только его путь со всеми развилками.'):stage.info;
  const last=this.path.length-1,previous=this.previousFork();
  q('seek').max=last;q('seek').value=this.index;
  q('seek').style.setProperty('--fill',this.index/last*100+'%');
  q('seek').setAttribute('aria-valuetext',stage.title);
  q('back').disabled=this.index===0;
  q('play').disabled=!!this.fork||this.atEnd;
  q('next').hidden=!!this.fork;
  q('next').innerHTML=this.atEnd?'К развилке':'Дальше '+icon('next');
  q('finish').hidden=this.atEnd&&(!this.fork||previous<0);
  q('finish').textContent=this.atEnd?'К печени':this.path.at(-1).choices?'До развилки':'До конца';
  this.shadowRoot.querySelector('.controls').hidden=full;
  this.shadowRoot.querySelector('.frame').classList.toggle('choosing',!!this.fork&&!full);
  this.choices();this.position();
 }
}
customElements.define('nutrient-atlas',NutrientAtlas);
}
