// Coordinates refer to a single, fixed front view. A lens is a change of
// scale at the highlighted site, never another leg of a nutrient's route.
export function anatomy(assets,renderDetail,routeLayers){
 const sprites={
  upper:[2,244,6,239,707],duodenum:[2,771,28,614,665],bile:[2,1609,7,393,687],
  brain:[0,14,46,403,352],lungs:[0,436,8,376,396],heart:[0,891,10,306,404],
  liver:[0,9,478,403,298],stomach:[0,415,429,400,368],pancreas:[0,828,485,416,262],
  bowel:[0,9,834,399,401],kidneys:[0,414,844,411,377],muscle:[0,936,814,210,432],
  mouth:[1,36,39,363,364],villus:[1,462,7,328,400],enterocyte:[1,922,8,252,401],
  neuron:[1,1,434,410,361],fibre:[1,415,476,422,272],fat:[1,855,432,376,365],
  hepatocyte:[1,14,836,394,399],mito:[1,412,860,417,353],blood:[1,835,857,418,368]
 };
 const picture=(id,x,y,w,h,mode='none')=>{
  const [sheet,left,top,width,height]=sprites[id];
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden" viewBox="${left} ${top} ${width} ${height}" preserveAspectRatio="${mode}"><use href="#plate${sheet}"/></svg>`
 };
 // id, label, focal point, label ordinate, artwork, name of enlarged detail.
 const sites=[
  ['brain','Головной мозг',621,68,53,'brain','Головной мозг'],
  ['mouth','Ротовая полость',573,129,111,'mouth','Полость рта'],
  ['upper','Пищевод',621,189,168,'upper','Пищевод'],
  ['lungs','Лёгкие',566,286,225,'lungs','Лёгкие'],
  ['system','Кровоток',643,293,279,'blood','Кровеносный сосуд'],
  ['muscleCell','Скелетная мышца',491,336,332,'fibre','Мышечное волокно'],
  ['liver','Печень',577,384,385,'liver','Печень'],
  ['stomach','Желудок',677,382,435,'stomach','Желудок'],
  ['pancreas','Поджелудочная железа',646,431,489,'pancreas','Поджелудочная железа'],
  ['kidneys','Почки',545,445,543,'kidneys','Почки'],
  ['bowel','Тонкая кишка',625,504,596,'villus','Кишечная ворсинка'],
  ['adipose','Жировая ткань',705,558,651,'fat','Адипоцит']
 ];
 const byId=new Map(sites.map(s=>[s[0],s]));
 // Secondary zooms reuse the parent pin; only discovered features are available.
 const features={
  brain:'brain barrier neuron neuronATP brainGas',
  mouth:'mouth saliva',upper:'upper',stomach:'pepsin',
  pancreas:'pancreas amylase protease lipase',
  bowel:'gut duodenum bowel brush glucose galactose fructose peptides lactase sucrase enter sglt glut2 galIn glut5 frOut pep aaIn aaOut micelle pack cap lymph',
  system:'system venous lpl faCell sugarFat',lungs:'lungs',kidneys:'kidneys',
  liver:'portal liver bile galLiver frLiver liverFork hepatic hepaticUse nitrogen hepatocyte urea remnants',
  muscleCell:'muscleCell glut4 muscleGas aaCell proteinGoal ribosome enzyme reuse breakdown skeleton fatGoal oxidation mito glycolysis acetyl krebs chain atp glycogen reserve loading',
  adipose:'adipose fatGLUT backbone fatStore tag drop release'
 };
 const owner=new Map(Object.entries(features).flatMap(([site,keys])=>keys.split(' ').map(k=>[k,site])));
 const detail={
  neuron:['neuron','Нейрон'],enter:['enterocyte','Энтероцит'],mito:['mito','Митохондрия'],
  hepatocyte:['hepatocyte','Гепатоцит'],cap:['blood','Капилляр ворсинки'],
  bile:['bile','Жёлчный пузырь'],duodenum:['duodenum','Двенадцатиперстная кишка']
 };
 const closeups={
  barrier:'brain',neuronATP:'neuron',galIn:'enter',sglt:'enter',glut5:'enter',pep:'enter',aaIn:'enter',
  aaOut:'cap',frOut:'cap',glut2:'cap',pack:'enter',micelle:'enter',lymph:'bowel',
  acetyl:'mito',krebs:'mito',chain:'mito',oxidation:'mito',urea:'hepatocyte',hepatic:'hepatocyte',
  hepaticUse:'hepatocyte',galLiver:'hepatocyte',frLiver:'hepatocyte',gut:'duodenum'
 };
 const siteOf=key=>owner.get(key)??key;
 const part=(key,inside)=>`<g data-part="${key}">${inside}</g>`;
 const organ=(key,inside,site=key)=>part(key,`<g class="organ" data-inspect="${site}">${inside}</g>`);
 const path=(key,d,tint='#ffe19a')=>part(key,`<path d="${d}" class="rim"/><path d="${d}" class="trail" style="color:${tint}" marker-end="url(#flowArrow)"/>`);
 const tube='<path d="M615 139Q623 163 621 216T633 319Q639 344 655 360" fill="none" stroke-linecap="round"';
 const mouth=picture('mouth',549,111,76,43);
 const organs=[
  organ('brain',picture('brain',556,24,112,89)),
  organ('mouth',mouth),
  organ('upper',tube+' stroke="#962e31" stroke-width="16"/>'+tube+' stroke="#fc8966" stroke-width="11"/>'),
  organ('kidneys',picture('kidneys',533,395,180,118)),
  organ('lungs',picture('lungs',530,198,188,156)),
  organ('system',picture('heart',609,251,68,85)),
  organ('venous',picture('heart',609,251,68,85),'system'),
  organ('upper',picture('stomach',626,343,94,83),'stomach'),
  organ('liver',`<g clip-path="url(#liverOnly)">${picture('liver',531,344,120,87)}</g>`),
  organ('bile',picture('bile',582,392,17,29),'bile'),
  organ('gut',picture('duodenum',590,403,48,53),'duodenum'),
  organ('pancreas',picture('pancreas',591,404,103,54)),
  organ('bowel',picture('bowel',549,448,146,142)),
  organ('muscleCell','<g transform="rotate(10 491 330)">'+picture('muscle',470,274,42,123)+'</g>'),
  organ('adipose',[[692,547,16],[705,558,17],[691,563,12],[708,539,13],[704,575,12]].map(([x,y,d])=>picture('fat',x-d/2,y-d/2,d,d)).join('')),
  path('upper','M556 129L598 129Q619 127 620 153L624 240Q623 311 653 359L675 380'),
  path('gut','M675 386Q671 413 634 410Q603 405 602 429Q600 446 633 446'),
  path('bowel','M632 449Q653 470 635 478T597 494T623 505'),
  path('pancreas','M684 426Q636 419 609 430','#ffbe71'),
  path('bile','M593 389L590 408Q590 428 603 430','#b0e886'),
  path('portal','M627 501C680 468 557 459 577 384','#ffc1b3'),
  path('system','M579 379Q591 343 635 299','#ffa38c'),
  path('lymph','M626 505C698 478 694 421 689 351Q678 260 667 229','#a6f097'),
  path('venous','M667 229Q638 239 641 283','#ffa38c'),
  path('remnants','M639 302Q621 353 585 378','#a6f097'),
  path('brain','M642 287C587 216 644 181 642 134L626 77'),
  path('muscleCell','M634 286Q545 170 491 333','#ffebc5'),
  path('adipose','M650 302C732 349 672 468 705 555','#ffc492'),
  path('muscleGas','M492 335Q516 230 560 281','#91def0'),
  path('brainGas','M627 77Q583 147 604 191L566 281','#91def0'),
  path('nitrogen','M491 341Q512 381 567 386','#e8bdff'),
  path('kidneys','M570 392Q531 399 545 442','#d5b5ff')
 ].join('');
 // Keep the focus target tight around the caption. The long leader line
 // must not contribute to the button's accessibility bounds.
 const labels=sites.map(([id,text,x,y,ly])=>`<g transform="translate(0 ${ly})">
  <g data-inspect="${id}" data-label="${id}" class="locator" role="button" aria-label="Рассмотреть: ${text}" tabindex="-1">
   <rect rx="7"/>
   <text x="322" y="5" text-anchor="end">${text}</text>
   <text class="outcome" x="322" y="25" text-anchor="end"></text>
  </g>
  <g class="guide" aria-hidden="true">
   <path d="M345 0 H395 L${Math.min(x-33,470)} ${y-ly} H${x}"/>
   <circle data-inspect="${id}" cx="${x}" cy="${y-ly}" r="5"/>
  </g>
 </g>`).join('');
 // The lens edge and origin ring form one optical callout, separate from the dotted routes.
 const lensOrder=['mouth','upper','stomach','duodenum','pancreas','bile','bowel','enter','cap','liver','hepatocyte','system','brain','neuron','muscleCell','mito','adipose','lungs','kidneys'];
 const points={bile:[592,410],duodenum:[602,429],enter:[612,495],cap:[637,489],hepatocyte:[577,384],mito:[491,336],neuron:[621,68]};
 const pointFor=id=>points[id]??byId.get(siteOf(id)).slice(2,4);
 const getLens=key=>closeups[key]??(detail[key]?key:siteOf(key));
 const allParts=Object.values(features).join(' ').split(' ');
 const markers=allParts.filter(id=>!organs.includes('data-part="'+id+'"')).map(id=>`<circle class="metabolic-site" data-part="${id}" cx="${pointFor(getLens(id))[0]}" cy="${pointFor(getLens(id))[1]}" r="3.5"/>`).join('');
 const html=`<svg class="panorama" viewBox="0 0 1460 720" xmlns="http://www.w3.org/2000/svg" aria-label="Органы человека и увеличенный фрагмент справа">
 <defs>
  <image id="plate0" width="1254" height="1254" href="${assets.organs}"/>
  <image id="plate2" width="2172" height="724" href="${assets.details}"/>
  <image id="plate1" width="1254" height="1254" href="${assets.micro}"/>
  <marker id="flowArrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L11 6 1 11 3 6Z" fill="#ffdc95" stroke="#10262a"/></marker>
  <linearGradient id="bodyTint"><stop stop-color="black"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="black"/></linearGradient>
  <mask id="bodyFade"><rect x="383" y="0" width="480" height="720" fill="url(#bodyTint)"/></mask>
  <radialGradient id="lensFill"><stop stop-color="#17525a"/><stop offset="1" stop-color="#082c32"/></radialGradient>
  <linearGradient id="beam"><stop stop-color="var(--current)" stop-opacity=".36"/><stop offset="1" stop-color="var(--current)" stop-opacity=".04"/></linearGradient>
  <clipPath id="liverOnly"><path d="M531 344H651V378L616 390L595 396L586 398L575 409L566 415L530 435Z"/></clipPath>
  <clipPath id="liverZoom"><path d="M-160 -150H160V-25L58 0L-19 26L-47 25L-70 58L-161 134Z"/></clipPath>
  <clipPath id="scope"><circle r="193"/></clipPath>
 </defs>
 <image id="silhouette" x="383" width="480" height="720" href="${assets.silhouette}" mask="url(#bodyFade)"/>
 ${organs}
 ${markers}
 <g id="labels">${labels}</g>
 <g id="focusBeam" pointer-events="none">
  <path id="cone" fill="url(#beam)"/><path id="rays" stroke="var(--current)" fill="none" stroke-width="1.7" opacity=".8"/>
  <circle id="origin" r="20" fill="none" stroke="var(--current)" stroke-width="3"/>
 </g>
 <g id="cursor" pointer-events="none"><circle r="14" stroke-width="2" fill="none" stroke="#ffedd0"/><circle r="8" fill="var(--current)" stroke="#0c2024" stroke-width="3"/></g>
 <g id="loupe" transform="translate(1160 300)">
   <circle id="lensEdge" r="206" fill="#062329" stroke="var(--current)" stroke-width="2"/>
   <circle r="197" fill="url(#lensFill)" stroke="#5d8581" stroke-width="1"/>
   <circle r="201" fill="none" stroke="#90aaa0" stroke-dasharray="1 9.525" stroke-width="4"/>
   <g id="specimen" clip-path="url(#scope)"></g>
 </g>
 </svg>
 <div id="magnification" aria-live="polite">
   <div id="lensPlace"></div>
   <div class="detail-title"><button id="prevSite" aria-label="Предыдущий фрагмент">‹</button><h3 id="lensTitle"></h3><button id="nextSite" aria-label="Следующий фрагмент">›</button></div>
   <div id="detailFacts"></div>
 </div>`;

 // A projection of all open reactions for the chosen site. Labels only appear
 // after the matching part is reached, even if another nutrient uses this organ.
 function facts(id,has){
  const show=(key,text)=>has(key)?text:null;
  switch(id){
   case 'mouth':return [show('saliva','Крахмал → короткие цепи сахаров')||'Жевание и смачивание пищи'];
   case 'upper':return ['Продвижение пищи к желудку'];
   case 'stomach':return [show('pepsin','Пепсин · Белки → пептиды')||'Перемешивание пищи'];
   case 'duodenum':return ['Начальный отдел тонкой кишки',show('bile','Жёлчь эмульгирует жиры')];
   case 'pancreas':return [show('amylase','α-амилаза · Крахмал'),show('lipase','Липаза · Жиры'),show('protease','Протеазы · Белки')];
   case 'bowel':return [show('cap','Капилляр → воротная вена'),show('lymph','Лимфа → грудной проток'),
    show('lactase','Лактаза')||show('sucrase','Сахараза')||show('brush','Щёточная кайма')];
   case 'enter':return [show('sglt',has('galIn')?'SGLT1 · Глюкоза и галактоза':'SGLT1 · Глюкоза'),show('glut5','GLUT5 · Фруктоза'),show('pep','PepT1 · Ди- и трипептиды'),show('pack','Сборка хиломикронов')];
   case 'cap':return [show('glut2','GLUT2 · Выход моносахаридов'),show('aaOut','Аминокислоты в крови')];
   case 'bile':return ['Запас желчи под печенью','Выделение в тонкую кишку'];
   case 'liver':return [show('portal','Приток крови по воротной вене'),show('hepatic','Запас гликогена'),show('remnants','Захват остатков хиломикронов')];
   case 'hepatocyte':return [show('urea','Азот → мочевина'),show('hepatic','Глюкоза → гликоген'),show('galLiver','Галактоза → глюкозо-1-фосфат'),show('frLiver','Фруктоза → триозы')];
   case 'system':return [show('venous','Лимфа → венозная кровь'),show('lpl','ЛПЛ · Выход жирных кислот'),show('system','Доставка веществ к тканям')];
   case 'brain':return [show('barrier','GLUT1 · Через барьер из крови')||'Капилляры головного мозга'];
   case 'neuron':return ['GLUT3 · Вход глюкозы',show('neuronATP','АТФ для ионных насосов')];
   case 'muscleCell':return [show('glut4','GLUT4 · Вход глюкозы'),show('glycogen','Гликоген · Запас мышцы'),show('enzyme','Рибосома → новый белок')||show('aaCell','Приём аминокислот'),show('atp','АТФ для сокращения')||show('fatGoal','Жирные кислоты')];
   case 'mito':return [show('oxidation','β-окисление жирных кислот'),show('acetyl','Ацетил-КоА'),show('krebs','Цикл Кребса'),show('chain','Дыхательная цепь → АТФ')];
   case 'adipose':return [show('fatGLUT','GLUT4 · Вход глюкозы'),show('fatStore','Поступление жирных кислот'),show('tag','Сборка триглицеридов'),show('drop','Запас в липидной капле')];
   case 'lungs':return ['CO₂ из крови → выдох'];
   case 'kidneys':return ['Мочевина из крови → моча'];
  }
 }

 const coverage={stomach:'upper',hepatocyte:'hepatocyte hepatic galLiver frLiver',system:'system venous'};
 let opened=[],focus,travelSite,inspecting=false;
 function init(view,onInspect){
  const q=id=>view.getElementById(id);
  const cycle=direction=>{
   if(opened.length<2)return;
   inspect(opened[(opened.indexOf(focus)+direction+opened.length)%opened.length])
  };
  function inspect(id){
   if(!opened.includes(id))return;
   onInspect();inspecting=true;
   display(id)
  }
  q('prevSite').onclick=()=>cycle(-1);
  q('nextSite').onclick=()=>cycle(1);
  view.querySelectorAll('[data-inspect]').forEach(node=>{
   node.addEventListener('click',()=>inspect(node.dataset.inspect));
   node.addEventListener('keydown',e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();inspect(node.dataset.inspect)}
   })
  });
  let visible=new Set(),fork=false,comparing=false;
  function display(id){
   focus=id;
   const source=siteOf(id);
   const [,title,,,,graphic,caption]=byId.get(source);
   const [artwork,name]=detail[id]??[graphic,caption];
   for(const node of view.querySelectorAll('[data-label]')){
    node.classList.toggle('picked',node.dataset.label===source);
    node.setAttribute('aria-pressed',String(node.dataset.label===source))
   }
   q('lensPlace').textContent=(name===title||id==='mouth'?'Крупный план':title)+'  ·  '+(opened.indexOf(id)+1)+' / '+opened.length;
   q('lensTitle').textContent=name;
   q('detailFacts').replaceChildren(...facts(id,k=>visible.has(k)).filter(Boolean).map(line=>{
    const row=document.createElement('span');row.textContent=line;return row
   }));
   for(const key of ['prevSite','nextSite'])q(key).disabled=opened.length<2;
   const size=['pancreas','fibre','blood','neuron'].includes(artwork)?306:285;
   let graphicHTML=picture(artwork,-size/2,-size/2,size,size,'xMidYMid meet');
   if(id==='liver'&&!visible.has('bile'))graphicHTML='<g clip-path="url(#liverZoom)">'+graphicHTML+'</g>';
   q('specimen').innerHTML=graphicHTML;
   q('origin').setAttribute('cx',pointFor(id)[0]);
   q('origin').setAttribute('cy',pointFor(id)[1]);
   q('cursor').style.visibility=inspecting&&focus!==travelSite?'hidden':'';
   renderDetail?.(view,id,comparing?{
    routeLayers,inspect,
    sites:opened.map(key=>[key,detail[key]?.[1]??byId.get(key)[6]])
   }:null);
   layout()
  }
  const svg=view.querySelector('.panorama');
  function fitLabels(){
   for(const node of view.querySelectorAll('.locator.open')){
    const name=node.querySelector('text'),extra=node.querySelector('.outcome');
    const width=Math.ceil(Math.max(name.getComputedTextLength(),extra.getComputedTextLength()));
    const rect=node.querySelector('rect');
    rect.setAttribute('x',310-width);
    rect.setAttribute('width',width+24);
    rect.setAttribute('y',-19);
    rect.setAttribute('height',extra.textContent?49:34);
   }
  }
  document.fonts.ready.then(fitLabels);
  function layout(){
   if(!focus||!svg.isConnected)return;
   const area=q('viewport');
   fitLabels();
   const narrow=area.clientWidth<=700&&!area.classList.contains('large');
   svg.setAttribute('viewBox',narrow?'369 0 1034 720':'0 0 1460 720');
   const [x,y]=pointFor(focus);
   const comparing=view.querySelector('.canvas').classList.contains('comparing')&&!narrow;
   const compact=comparing&&view.querySelectorAll('[data-food]').length<=3;
   const lx=narrow?1120:comparing?1150:1160;
   const ly=narrow?244:compact?217:comparing?170:287;
   const scale=narrow?1.14:compact?0.94:comparing?0.71:1,r=206*scale;
   q('loupe').setAttribute('transform',`translate(${lx} ${ly}) scale(${scale})`);
   // External tangents meet both circles exactly, even when the source is above the lens.
   const dx=lx-x,dy=ly-y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),b=Math.acos((20-r)/d);
   const from=(angle,u,v,rad)=>[u+Math.cos(angle)*rad,v+Math.sin(angle)*rad].join(' ');
   const [s1,s2]=[a-b,a+b].map(v=>from(v,x,y,20));
   // The comparison includes a title below the lens. End on its lower left rim.
   const [e1,e2]=[a-b,comparing?2.36:a+b].map(v=>from(v,lx,ly,r));
   q('rays').setAttribute('d',`M${s1}L${e1}M${s2}L${e2}`);
   q('cone').setAttribute('d',`M${s1}L${e1}L${e2}L${s2}Z`);
   const graphic=svg.getBoundingClientRect(),matrix=svg.getScreenCTM();
   const map=(px,py)=>{
    const pt=new DOMPoint(px,py).matrixTransform(matrix);return [pt.x-graphic.left,pt.y-graphic.top]
   };
   const [left,top]=map(lx,ly+r+17);
   if(comparing){
    const canvas=view.querySelector('.canvas');
    canvas.style.setProperty('--diagram-center',left+'px');
    canvas.style.setProperty('--diagram-width',Math.min(570*matrix.a,(graphic.width-left-9)*2)+'px')
   }
   const cap=q('magnification');
   cap.style.left=left+'px';cap.style.top=top+'px';
   cap.style.width=Math.min(graphic.width-left-6,matrix.a*301)*2+'px';
   const leaders=q('leaders');
   leaders.replaceChildren();
   if(!fork)return;
   const buttons=[...q('options').children];
   leaders.setAttribute('width',graphic.width);leaders.setAttribute('height',graphic.height);
   const [ax,ay]=map(...pointFor(travelSite));
   const gap=Math.min(88,(graphic.height-12)/buttons.length);
   const bx=narrow?graphic.width-10:Math.min(map(347,0)[0],ax-50);
   buttons.forEach((button,i)=>{
    const yy=graphic.height/2+(i-(buttons.length-1)/2)*gap;
    const width=button.offsetWidth;
    button.style.left=bx-width+'px';button.style.top=yy-button.offsetHeight/2+'px';
    const end=narrow?bx-width:bx;
    const distance=(end-ax)*.52;
    const curve=`M${ax} ${ay} C${ax+distance} ${ay} ${end-distance} ${yy} ${end} ${yy}`;
    leaders.insertAdjacentHTML('beforeend',`<path d="${curve}" stroke="#08272c" stroke-width="5"/><path d="${curve}" stroke="var(--current)" stroke-width="2.5" stroke-dasharray="4 5"/>`)
   })
  }
  function update(parts,stage,overview,choosing){
   const lastFocus=comparing?focus:null;
   comparing=Boolean(overview&&renderDetail);
   visible=parts;fork=choosing;inspecting=false;
   const last=stage.parts.at(-1);
   travelSite=last==='upper'?'stomach':getLens(last);
   opened=lensOrder.filter(id=>(coverage[id]??id).split(' ').some(k=>visible.has(k)));
   if(!opened.includes(travelSite)&&!overview)opened.push(travelSite);
   const result={
     brain:'Нейрон · Энергия для сигналов',lungs:'Выведение CO₂',system:'Перенос веществ',
     muscleCell:[parts.has('atp')&&'АТФ',parts.has('glycogen')&&'Гликоген',parts.has('enzyme')&&'Синтез белка'].filter(Boolean).join(' · '),
     liver:[parts.has('hepatic')&&'Гликоген',parts.has('urea')&&'Мочевина',parts.has('bile')&&'Жёлчь'].filter(Boolean).join(' · '),
     kidneys:'Выведение мочевины',bowel:[parts.has('cap')&&'В кровь',parts.has('lymph')&&'В лимфу'].filter(Boolean).join(' · '),
     adipose:'Адипоцит · Запас жира'
    };
   for(const node of view.querySelectorAll('[data-label]')){
    const show=opened.includes(node.dataset.label)&&!fork;
    node.classList.toggle('open',show);
    node.setAttribute('tabindex',show?'0':'-1');
    node.querySelector('.outcome').textContent=overview&&!comparing?result[node.dataset.label]??'':'';
   }
   q('cursor').style.display=overview?'none':'';
   q('cursor').setAttribute('transform',`translate(${pointFor(travelSite).join(' ')})`);
   const primary=overview?(opened.includes(lastFocus)?lastFocus:'bowel'):travelSite;
   display(opened.includes(primary)?primary:opened[0])
  }
  return {update,layout}
 }
 return {html,init}
}
