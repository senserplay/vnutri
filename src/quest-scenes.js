// Painted surfaces share the same 0–100 coordinate space as paths and tokens.
// Labels remain selectable HTML; the artwork never supplies scientific wording.
const point=(x,y,name)=>({x,y,name});
const absorptionLandmarks={
  mouth:point(20,50,'Просвет кишки'),stomach:point(20,50,'Просвет кишки'),
  intestine:point(20,50,'Просвет кишки'),enterocyte:point(50,50,'Энтероцит'),
  blood:point(80,35,'Кровеносный капилляр'),lymph:point(80,75,'Лимфатический капилляр'),
  liver:point(88,20,'Печень · далее по крови'),cell:point(88,50,'Клетка ткани · далее')
};
const cellLandmarks={
  blood:point(20,50,'Внеклеточная среда'),cell:point(60,50,'Внутри клетки'),
  liver:point(15,25,'Печень · вне этой схемы'),intestine:point(15,75,'Кишка · вне этой схемы'),
  enterocyte:point(20,50,'Внеклеточная среда'),lymph:point(20,75,'Вне клетки')
};
const organs={
  mouth:[54,4,'Пищевод'],stomach:[75,18,'Желудок'],liver:[20,33,'Печень'],
  gallbladder:[30,49,'Жёлчный пузырь'],pancreas:[59,51,'Поджелудочная железа'],
  duodenum:[16,56,'Двенадцатиперстная кишка'],jejunum:[14,71,'Тощая кишка'],
  ileum:[58,88,'Подвздошная кишка'],colon:[14,87,'Толстая кишка'],
  portal:[28,61,'Воротная вена'],blood:[86,58,'Кровь'],lymph:[85,75,'Лимфа']
};
const intestineOrder=['duodenum','jejunum','ileum','colon'];
const anatomyKeys={duodenum:'А',jejunum:'Б',ileum:'В',colon:'Г',pancreas:'П',gallbladder:'Ж',liver:'Л'};
const mapKeys={duodenum:[27,55],jejunum:[43,75],ileum:[58,84],colon:[24,80],pancreas:[67,49],gallbladder:[30,46],liver:[19,27]};
function bodyLabels(scene,compact){
  // Only structures needed for this part of the journey are named at once.
  let ids=['mouth','stomach'];
  if(scene.location==='intestine')ids=[...intestineOrder,'pancreas'];
  if(scene.id==='fa-bile')ids.push('liver','gallbladder');
  if(compact&&scene.location==='intestine'){
    return `<div class="qmap-organ-labels" aria-hidden="true">${ids.map(id=>{
      const [x,y]=mapKeys[id];
      return `<span class="anatomy-pin" style="left:${x}%;top:${y}%">${anatomyKeys[id]}</span>`;
    }).join('')}</div>`;
  }
  if(scene.id==='st-stomach')ids=['stomach','duodenum'];
  if(scene.location==='blood')ids=scene.id==='fa-lpl'?['blood','liver']:['portal','liver'];
  if(scene.location==='liver')ids=['liver','portal'];
  if(scene.location==='lymph')ids=['lymph','blood'];
  const anchors={duodenum:[43,57],jejunum:[49,73],colon:[24,80]};
  const leaders=ids.filter(id=>anchors[id]).map(id=>{const [x,y]=organs[id],[ax,ay]=anchors[id];return `<path d="M ${x*10} ${y*6} L ${ax*10} ${ay*6}"/><circle cx="${ax*10}" cy="${ay*6}" r="3"/>`}).join('');
  return `<div class="qmap-organ-labels" aria-label="Ориентиры на карте"><svg class="qmap-organ-leaders" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${leaders}</svg>${ids.map(id=>{const [x,y,name]=organs[id];return `<span class="qmap-organ-label" data-organ="${id}" style="--ox:${x}%;--oy:${y}%">${name}</span>`}).join('')}</div>`;
}
export function anatomyLegend(scene,compact){
 if(scene.location!=='intestine')return '';
 const glands=scene.id==='fa-bile'?['liver','gallbladder','pancreas']:['pancreas'];
 const legendLabel=id=>`<span class="anatomy-entry" data-organ-key="${id}">${compact?`<b aria-hidden="true">${anatomyKeys[id]}</b>`:''}${organs[id][2]}</span>`;
 return `<section class="anatomy-key" aria-label="Порядок отделов кишечника">
  ${compact?`<div class="anatomy-glands">${glands.map(legendLabel).join('')}</div>`:''}
  <div class="anatomy-order"><strong>Отделы по порядку:</strong> ${intestineOrder.map(legendLabel).join('<span class="anatomy-arrow" aria-hidden="true"> → </span>')}</div>
 </section>`;
}
function secretion(scene,quest){
  const pancreatic=['st-amylase','pr-intestine','fa-lipase'].includes(scene.id);
  const bile=scene.id==='fa-bile';
  if(!pancreatic&&!bile)return '';
  const active=quest?.status==='resolved'&&quest.feedback?.correct;
  const path=pancreatic?'M 590 306 C 550 306 485 300 425 321':'M 300 294 C 335 271 382 285 425 321';
  return `<div class="qmap-secretion ${active?'is-flowing':''}" data-secretion="${bile?'bile':'pancreatic'}" aria-label="${bile?'Желчь поступает из желчного пузыря в двенадцатиперстную кишку':'Панкреатический секрет поступает из поджелудочной железы в двенадцатиперстную кишку'}"><svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path d="${path}"/><circle r="4"><animateMotion dur="2s" repeatCount="1" path="${path}" fill="freeze"/></circle></svg><span>${bile?'Желчь: печень → пузырь → кишка':'Ферменты и бикарбонат → кишка'}</span></div>`;
}
function absorption(){return `<div class="q-world-map qmap-scene-surface qmap-absorption" role="img" aria-label="Увеличенная схема всасывания. Слева просвет кишки, затем щёточная кайма и одна клетка кишечного эпителия — энтероцит с ядром. Справа за базолатеральной мембраной — тканевая среда, кровеносный и лимфатический капилляры. Направление всасывания слева направо.">
<img src="assets/enterocyte-world.webp" alt="" decoding="async">
<span class="qmap-zone qs-lumen">Просвет кишки</span><span class="qmap-zone qs-enterocyte">Энтероцит<small>клетка кишечного эпителия</small></span><span class="qmap-zone qs-blood">Кровь</span><span class="qmap-zone qs-lymph">Лимфа</span>
<span class="qs-boundary qs-apical">Щёточная кайма<br>апикальная мембрана</span><span class="qs-boundary qs-basolateral">Базолатеральная<br>мембрана</span><span class="qmap-zone qs-nucleus-label">Ядро</span>
</div>`;}
function siteDetails(scene){
 if(scene.id==='cell-ribosome')return `
  <span class="qmap-zone qs-bile-out">За картой:<br>жёлчный пузырь</span>
  <span class="qmap-zone qs-gut-out">За картой:<br>просвет кишки</span>`;
 if(scene.id==='cell-lipid-drop')return `
  <span class="qs-drop-art"></span><span class="qs-nucleus-art"></span>
  <span class="qmap-zone qs-drop-key">Липидная капля</span>
  <span class="qmap-zone qs-nucleus-key">Ядро</span>`;
 return '';
}
function cell(scene){return `<div class="q-world-map qmap-scene-surface qmap-cell-surface" role="img" aria-label="Увеличенный фрагмент клетки ткани. Слева внеклеточная среда, на границе клеточная мембрана, справа цитозоль, рибосомы и митохондрия. Это не энтероцит.">
<img src="assets/cell-world.webp" alt="">${siteDetails(scene)}${scene.id==='cell-ribosome'?'':'<span class="qmap-zone qs-extracellular">Внеклеточная<br>среда</span>'}<span class="qmap-zone qs-cytosol">Цитозоль<small>внутри клетки ткани</small></span><span class="qmap-zone qs-mito-label">Митохондрия</span><span class="qmap-zone qs-ribosome-label">Рибосомы</span><span class="qs-boundary qs-apical">Клеточная<br>мембрана</span></div>`;}
export function sceneSurface(scene,quest,compact=false){
  if(scene.route)return circulation(scene);
  if(scene.location==='cell')return {kind:'cell',html:cell(scene),landmarks:{...cellLandmarks,
   ribosome:point(49,70,'Рибосомы'),bile:point(22,43,'К жёлчному пузырю'),gut:point(22,72,'К просвету кишки'),
   nucleus:point(48,31,'Ядро'),drop:point(80,34,'Липидная капля')
  }};
  if(scene.location==='enterocyte'||scene.id==='fa-micelle')return {kind:'absorption',html:absorption(),landmarks:{...absorptionLandmarks}};
  return {kind:'body',html:`<div class="q-world-map qmap-scene-surface qmap-body-surface"><img src="assets/game-world-v2.webp" alt="Рисованная карта: печень с желчным пузырём, желудок, поджелудочная железа, тонкая и толстая кишка, сосуды и клетки ткани"></div>${bodyLabels(scene,compact)}${secretion(scene,quest)}`};
}

// The same geography is used for both products. Neither organ is privileged
// until the player selects a destination.
function circulation(scene){
 const landmarks={
  blood:point(22,52,'Кровь'),lungs:point(41,24,'Лёгкие'),
  intestine:point(58,74,'Кишечник'),kidneys:point(72,34,'Почки')
 };
 const html=`<div class="q-world-map qmap-scene-surface q-blood-map" role="img" aria-label="Условная карта переноса кровью. Слева сосуд, вверху лёгкие и почки, внизу кишечник.">
  <img src="assets/circulation-atlas.svg" alt="">
  <span class="q-atlas-capillary"></span><span class="q-atlas-bowel"></span>
  <span class="q-blood-source">${scene.form}</span>
  <span class="q-blood-target" data-organ="lungs">Лёгкие</span>
  <span class="q-blood-target" data-organ="kidneys">Почки</span>
  <span class="q-blood-target" data-organ="intestine">Кишечник</span>
 </div>`;
 return {kind:'circulation',html,landmarks};
}
