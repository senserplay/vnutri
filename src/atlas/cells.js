// The blood vessel ends at (1111,290). Each labelled recipient is a distinct
// cell, revealed separately from the organ, substrate, and metabolic outcome.
export function drawCells({art,stroke,pin,label}){
 const painted=(id,x,y,body)=>art(id,`<g transform="translate(${x} ${y})" filter="url(#paint)">${body}</g>`);
 const title=(key,x,y,text)=>label(key,x,y,text,'n',21,'start');
 const at=(key,x,y,text,t='n',size=17)=>label(key,x,y,text,t,size,'start');

 // Cerebral capillary, GLUT1 across the barrier and GLUT3 on the neuron.
 stroke('brain','g','M1109 281C1109 159 1115 92 1185 89');
 painted('brain',1183,39,`
 <path d="M56 74Q71 77 80 103L94 103Q85 81 101 77" fill="#d47958"/>
 <path d="M69 62C70 99 132 94 118 54Z" fill="#b84a3b"/>
 <path d="M82 75q14 6 33-5M91 80q10 1 19-4" stroke="#f69967" stroke-width="3" fill="none"/>
 <path d="M3 47Q2 35 13 30Q17 16 31 16Q38 6 51 9Q67-1 80 8Q97 5 103 20Q116 23 119 35Q134 42 129 59Q126 74 105 67Q91 62 77 72Q68 83 48 78Q36 77 33 65Q9 72 3 55Z" fill="url(#warm)" stroke="#ffac84" stroke-width="2"/>
 <g fill="none" stroke="#aa3b36" stroke-width="4" stroke-linecap="round">
 <path d="M13 30q12 1 12 11t16 5m-8 19q8-11 20-10t23-10q10-8 16-2m-42-34q11 6 7 15t5 16m17-31q-11 9-5 17t-1 10m31-15q-16-3-15 9t12 6q14-5 15 11m-65 8q-8 16 11 15m10-6q7-11 21-9t9-8m-70-31q-2 10 5 13t1 11m-21 7q-8 7 3 10"/></g>
 <path d="M20 26q6-10 15-7M41 16q12-2 10 10M66 11q-7 11 0 18M99 24q12 0 12 6M10 40q9-4 9 2M42 61q14-5 23-5" fill="none" stroke="#ffcb98" stroke-width="4" stroke-linecap="round"/>`);
 title('brain',1184,32,'Головной мозг');
 pin('brain',1186,89,'g');
 stroke('barrier','g','M1304 90H1354');label('barrier',1330,73,'GLUT1','g');
 painted('neuron',1404,89,`
 <g fill="none" stroke="#ffb267" stroke-linejoin="round" stroke-linecap="round">
 <path d="M0 0L-15-17-19-38M-16-20L-35-23-44-35M-9-10L-35 5-57 2M-22-2L-46-7M0 0L-19 24-23 45M-19 24L-43 35M2 3L13 28 8 50M13 28L32 46M1-1L22-25 43-30M22-25L19-44M18-19L42-13M8 0Q35 13 58 2T99 6L116-4M98 5L110 22" stroke-width="4"/>
 <path d="M-20-35l6-14M-23 41l-12 10M-42 34l-12-5M30 43l18-1M42-30l6-12M-41-32l-11 1M-35 5l-13 12M-16-32l-14-14M-19 24l-13-3M114-3l1-12" stroke-width="2.3"/></g>
 <path d="M-18-20Q0 1 22-24Q5-3 32 6Q10 1 13 28Q0 10-19 24Q-7 6-35 5Q-4 0-18-20" fill="url(#oil)"/>
 <circle r="8" fill="#963342" stroke="#ffdf94" stroke-width="2"/><circle cx="-2" cy="-2" r="3" fill="#ffd7a4"/>
 <path d="M38 6l12-1m14-4l11-2m9 0l11 4" stroke="#ffe494" stroke-width="8" stroke-linecap="round"/>`);
 title('neuron',1380,32,'Нейрон');
 label('neuron',1340,125,'GLUT3','g');stroke('neuron','g','M1358 90H1386');
 stroke('neuronATP','g','M1434 86Q1493 68 1537 84');
 at('neuronATP',1565,90,'АТФ','g',24);
 at('neuronATP',1498,137,'Ионные насосы','g',17);
 stroke('brainGas','v','M1448 54C1565 25 1652 29 1652 306','secret');

 // Skeletal muscle fibre. Three inputs can converge on the same mitochondrion.
 painted('muscleCell',1244,232,`
 <defs><linearGradient id="fibre" x2="0" y2="1"><stop stop-color="#fa9a73"/><stop offset=".48" stop-color="#cc5449"/><stop offset="1" stop-color="#7f2930"/></linearGradient></defs>
 <path d="M0 1Q80-7 169 4C224 11 237-5 281 5L268 80Q217 94 162 79Q78 69 0 83Z" fill="url(#fibre)"/>
 ${Array.from({length:28},(_,i)=>`<path d="M${8+i*9} 5l-3 71" stroke="${i%2?'#ffb48b':'#742334'}" stroke-width="4" opacity=".42"/>`).join('')}
 <path d="M1 12Q86 3 192 14T268 11M-3 36Q59 25 165 38T269 34M0 64Q76 51 159 62T266 64" stroke="#ffb789" fill="none" stroke-width="2.5" opacity=".75"/>
 <ellipse rx="23" ry="41" cy="42" fill="#982d39" stroke="#ffac7e" stroke-width="4"/>
 ${Array.from({length:12},(_,i)=>`<ellipse cx="${i%3*12-12}" cy="${(i/3|0)*14+20}" rx="4" ry="6" fill="#f9835a"/>`).join('')}
 <ellipse cx="70" cy="5" rx="14" ry="5" fill="#682446"/><ellipse cx="128" cy="77" rx="15" ry="5" fill="#682446"/>`);
 title('muscleCell',1186,182,'Мышечное волокно');
 stroke('glut4','g','M1116 279Q1140 218 1235 231');
 label('glut4',1172,213,'GLUT4','g');pin('glut4',1245,231,'g');
 stroke('glycogen','g','M1255 231Q1320 212 1409 191');
 painted('glycogen',1437,183,Array.from({length:23},(_,i)=>`<circle cx="${Math.cos(i*2.39)*Math.sqrt(i)*6}" cy="${Math.sin(i*2.39)*Math.sqrt(i)*5}" r="7" fill="url(#oil)"/>`).join(''));
 at('glycogen',1473,180,'Гликоген','g',18);
 at('reserve',1473,201,'Запас мышцы','g',16);
 pin('loading',1437,183,'g');
 stroke('glycolysis','g','M1254 234Q1345 240 1436 265');
 label('glycolysis',1354,224,'Гликолиз','g',17);
 at('acetyl',1408,244,'Ацетил-КоА','g',15);
 stroke('aaCell','p','M1119 290Q1163 289 1246 285');
 label('aaCell',1183,266,'Аминокислоты','p',16);
 pin('aaCell',1253,285,'p');
 stroke('ribosome','p','M1261 290Q1325 339 1394 337');
 pin('proteinGoal',1253,285,'p');
 art('ribosome','<g transform="translate(431 0) scale(.8)"><clipPath id="ribosomeEdge"><path d="M1198 421Q1188 405 1210 399C1224 389 1241 395 1245 416Q1278 436 1241 447L1224 435Q1193 459 1198 421"/></clipPath><use href="#mitoArt" clip-path="url(#ribosomeEdge)"/></g>');
 at('ribosome',1364,379,'Рибосома','p');
 stroke('enzyme','p','M1445 339Q1480 360 1529 350');
 at('enzyme',1535,355,'Белок','p',20);
 stroke('reuse','p','M1552 365Q1524 396 1457 357','secret');
 pin('breakdown',1253,285,'p');
 stroke('skeleton','p','M1262 281Q1330 271 1437 280');
 label('skeleton',1346,268,'Углерод','p',16);
 stroke('fatGoal','f','M1151 353Q1182 335 1258 313');
 pin('fatGoal',1263,313,'f');
 stroke('oxidation','f','M1272 312Q1360 294 1433 295');
 label('oxidation',1359,314,'β-окисление','f',16);
 art('mito','<g transform="translate(852 95) scale(.455)"><clipPath id="mitoEdge"><path d="M1310 447C1304 404 1348 375 1400 348C1458 316 1513 345 1518 386C1524 443 1460 467 1428 483Q1330 519 1310 447"/></clipPath><use href="#mitoArt" clip-path="url(#mitoEdge)"/></g>');
 label('krebs',1489,325,'Цикл Кребса','n',16);
 stroke('chain','g','M1539 278H1578');
 at('atp',1589,285,'АТФ','g',23);
 label('atp',1575,255,'Сокращение','g',16);
 stroke('muscleGas','v','M1513 305Q1647 337 1652 306','secret');

 // Adipocytes receive both glucose and fatty acids. Only the latter travel in chylomicrons.
 stroke('faCell','f','M1113 299L1147 353');
 at('faCell',1134,376,'Жирные кислоты','f',16);
 stroke('fatStore','f','M1148 360Q1164 436 1271 452');
 stroke('sugarFat','g','M1102 303C1107 400 1120 480 1188 488');
 stroke('fatGLUT','g','M1190 488Q1215 495 1275 484');
 label('fatGLUT',1228,518,'GLUT4','g',17);
 title('adipose',1254,414,'Жировая клетка');
 painted('adipose',1324,475,`
 <path d="M-50-14Q-42-59 13-48Q62-40 51 18Q38 64-12 52Q-67 42-50-14" fill="#df8546" stroke="#ffd681" stroke-width="4"/>
 <path d="M-41-14C-32-53 40-57 43 2C40 59-57 57-41-14" fill="url(#oil)"/>
 <ellipse cx="22" cy="40" rx="14" ry="5" transform="rotate(-24 22 40)" fill="#8c3d53"/>
 <path d="M-31-16q9-17 26-15" fill="none" stroke="#fff1bc" stroke-width="5" stroke-linecap="round"/>`);
 pin('fatStore',1274,451,'f');pin('fatGLUT',1277,484,'g');
 stroke('backbone','g','M1287 486Q1352 506 1433 469');
 at('backbone',1372,518,'Глицерольный остов','g',16);
 stroke('tag','n','M1285 452Q1370 430 1437 452');
 at('tag',1425,432,'Триглицериды','n',17);
 painted('drop',1462,461,'<circle r="23" fill="url(#oil)"/><circle cx="23" cy="20" r="10" fill="url(#oil)"/>');
 at('drop',1498,468,'Запас жира','f',18);
 stroke('release','f','M1477 485Q1552 506 1608 481','secret');
 at('release',1575,519,'Распад','f',15);

 // Nitrogen travels in compounds such as alanine, not as a free atom.
 stroke('nitrogen','p','M1249 294C1184 361 1112 358 1147 501Q1166 581 1256 596','secret');
 label('nitrogen',1109,557,'Перенос азота','p',17);
 painted('hepatocyte',1316,602,`
 <path d="M-54-17Q-49-33-19-40Q13-55 51-19Q58-9 49 24Q44 35 13 43Q-6 47-42 31Q-59 24-54-17" fill="url(#warm)" stroke="#ffb982" stroke-width="3"/>
 <ellipse cx="-3" cy="3" rx="21" ry="19" fill="#893e55" stroke="#ffb499" stroke-width="3"/>
 <circle cx="-6" cy="0" r="8" fill="#ca7481"/>
 <path d="M-42-3q-1-19 20-21m-16 30q8 18 23 23M21-18q19 15 9 31M27-23q22 15 12 35" fill="none" stroke="#a5393d" stroke-width="4" stroke-linecap="round"/>
 <path d="M-34-5q1-12 15-12M-29 12q6 10 13 9M6-27l9 1M9 29l13-5" fill="none" stroke="#ffbc91" stroke-width="4" stroke-linecap="round"/>`);
 title('hepatocyte',1392,580,'Клетка печени');
 at('hepatocyte',1392,605,'Гепатоцит','p',18);
 at('urea',1392,633,'Синтез мочевины','p',17);
 stroke('urea','p','M1272 623Q1163 659 997 626');
 label('urea',1125,627,'Мочевина в крови','p',17);
 art('kidneys','<svg x="871" y="554" width="130" height="101" viewBox="630 0 370 318"><use href="#drain"/></svg>');
 label('kidneys',935,667,'Почки · моча','p',18);
 art('lungs','<svg x="626" y="566" width="117" height="93" viewBox="137 0 356 265"><use href="#drain"/></svg>');
 stroke('lungs','v','M1652 306V601Q1652 698 1554 698H744Q686 698 686 642','secret');
 label('lungs',684,573,'Лёгкие','n',18);
 label('lungs',808,690,'CO₂ → выдох','v',18);
 label('lungs',1335,688,'Перенос CO₂ с кровью','v',17);
}
