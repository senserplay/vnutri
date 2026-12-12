import {questCampaign,questLength} from './quest-engine.js';
import {termHelp} from './terms.js';
import {actionSpecs,sceneCompartments} from './quest-actions.js';
import {sceneSurface,anatomyLegend} from './quest-scenes.js';
// Spatial quest presentation. Anchors describe where an action happens;
// destinations are used only when the action actually moves the selected portion.
const specsFor=scene=>scene.specs||actionSpecs[scene.id];
const sideFor=scene=>scene.cellStep&&!scene.route?'tissue-cytosol':sceneCompartments[scene.id];
function choiceDestination(scene,choice){return specsFor(scene)?.[choice.id]?.destination||null}
export function mapContext(scene,quest={}){
  const view=sceneSurface(scene,quest);return view;
}
const compartmentNames={'intestinal-lumen':'Просвет кишки','enterocyte-cytosol':'Внутри энтероцита','villus-blood':'Кровь ворсинки','villus-lymph':'Лимфа','tissue-exterior':'Снаружи клетки','tissue-cytosol':'Внутри клетки'};
const siteName={mouth:'Во рту',stomach:'В желудке',intestine:'В тонкой кишке',enterocyte:'В энтероците',blood:'У капилляра ткани',liver:'В печени',lymph:'В лимфе',cell:'В клетке ткани'};
function compartmentPoint(side,view){if(view.kind==='body')return null;const coords=view.kind==='cell'?{'tissue-exterior':[20,50],'tissue-cytosol':[60,50]}:{'intestinal-lumen':[20,50],'enterocyte-cytosol':[50,50],'villus-blood':[80,35],'villus-lymph':[80,75]};const p=coords[side];return p?{x:p[0],y:p[1],name:compartmentNames[side]}:null}
function initialPoint(scene,landmarks){const view=mapContext(scene);if(scene.route)return view.landmarks.blood;if(scene.organelleRoute)return {x:62,y:49,name:'Цитозоль'};return compartmentPoint(sideFor(scene),view)||points(landmarks)[scene.location]}
export function tokenCompartment(campaign,quest){const s=sceneOf(campaign,quest),spec=specsFor(s)?.[quest.feedback?.choiceId];return (quest.status==='resolved'&&quest.feedback?.correct?(spec?.sideAfter||spec?.destination):null)||sideFor(s)||s.location}
function targetPoint(scene,choice,landmarks){const view=mapContext(scene),spec=specsFor(scene)[choice.id],index=scene.choices.indexOf(choice);const point=compartmentPoint(spec.sideAfter,view)||(view.landmarks||points(landmarks))[spec.destination]||initialPoint(scene,landmarks);return spec.kind==='membrane'&&view.kind!=='body'&&['enterocyte-cytosol','tissue-cytosol'].includes(spec.sideAfter)?(view.kind==='absorption'?{...point,x:40,y:35+index*15}:{...point,y:30+index*20}):point}
function points(landmarks){return {...landmarks,pancreas:{x:56,y:51,name:'Поджелудочная железа'}};}
function sceneOf(campaign,quest){return questCampaign(campaign,quest).scenes[quest.index]}
function resultPoint(campaign,quest,landmarks){const scene=sceneOf(campaign,quest),choice=scene.choices.find(c=>c.id===quest.feedback?.choiceId);if(quest.status==='resolved'&&choice?.correct&&specsFor(scene)[choice.id].kind!=='transform')return targetPoint(scene,choice,landmarks);return initialPoint(scene,landmarks)}
export function getTokenPosition(campaign,quest,landmarks){return resultPoint(campaign,quest,landmarks);}
export function renderFormGlyph(campaign,form,symbol,size=30){
 if(/^(CO₂|Мочевина)/.test(form))return `<b class="q-product-symbol">${form.startsWith('CO₂')?'CO₂':'N'}</b>`;
 if(/^(Энергия для работы|Работа клетки|Топливо для самой)/.test(form))return renderFormGlyph(campaign,'АТФ',symbol,size);
 if(/(Фермент работает|белковая цепь|Материал для нового белка)/.test(form))return symbol('protein',size);
 if(/Триглицерид|липидной капле/.test(form))return symbol('fat',size);
  let kind=campaign.id;
  if(/АТФ/i.test(form))kind='atp';
 else if(/Пируват|Ацетил-КоА|Углеродный скелет|Продукты окисления/i.test(form))kind='fragments';
  else if(/гликоген/i.test(form))kind='glycogen';
  else if(/хиломикрон/i.test(form))kind='chylomicron';
  else if(/собственный белок/i.test(form))kind='protein';
  else if(/аминокислот/i.test(form))kind='amino';
  else if(/пептид/i.test(form))kind='peptide';
  else if(/глюкоз/i.test(form))kind='glucose';
  else if(/фрагмент|мальтоз|декстрин/i.test(form))kind='fragments';
  else if(/жирные кислоты|липидные компоненты/i.test(form))kind='fatty-acids';
  const shapes={
    fragments:'<path d="M4 12h9m8 8h7"/><circle cx="4" cy="12" r="3"/><circle cx="13" cy="12" r="3"/><circle cx="21" cy="20" r="3"/><circle cx="28" cy="20" r="3"/>',
    peptide:'<path d="m5 22 7-11 8 9 7-10"/><circle cx="5" cy="22" r="3"/><circle cx="12" cy="11" r="3"/><circle cx="20" cy="20" r="3"/><circle cx="27" cy="10" r="3"/>',
    'fatty-acids':'<circle cx="5" cy="9" r="3"/><circle cx="5" cy="22" r="3"/><path d="m8 9 5-4 5 4 5-4 5 4M8 22l5-4 5 4 5-4 5 4"/>',
    atp:'<path d="m18 3-12 16h9l-1 10 12-17h-9z"/>'
  };
  return shapes[kind]?`<svg data-form-glyph="${kind}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[kind]}</svg>`:symbol(kind,size);
}
function routeHistory(campaign,quest,landmarks){
  const all=points(landmarks),out=[];
  function add(id){if(all[id]&&out.at(-1)!==id)out.push(id)}
  for(let i=0;i<=Math.min(quest.index,campaign.scenes.length-1);i++){
    const scene=campaign.scenes[i];add(scene.location);
    const success=quest.attempts?.find(a=>a.sceneId===scene.id&&a.correct);
    if(success){const choice=scene.choices.find(c=>c.id===success.choiceId);const to=choice&&choiceDestination(scene,choice);
      // Intestinal destinations from the mouth include normal transit through the stomach.
      if(scene.location==='mouth'&&to==='intestine')add('stomach');
      if(to)add(to);
    }
  }
  return out;
}
function pathMarkup(history,landmarks){
  const all=points(landmarks);
  const d=history.length>1?history.slice(1).map((id,i)=>routeCurve(history[i],id,all,all[id])).join(' '):history.length?`M ${all[history[0]].x*10} ${all[history[0]].y*6}`:'';
  return `<svg class="qmap-trail" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
function effectFor(campaign,quest){
  const s=sceneOf(campaign,quest),id=s.id;
  if(quest.status!=='resolved'&&quest.status!=='complete')return null;
  if(id==='fa-lpl')return {kind:'delivery',title:'Разгрузка у ткани',text:'Жирные кислоты направляются к клеткам. Остатки хиломикронов — преимущественно к печени.',products:[['Жирные кислоты','cell'],['Остаток хиломикрона','liver']]};
  if(id.endsWith('-cell')){
    if(quest.ending?.id==='energy')return {kind:'energy',title:'Клеточное использование',text:'Энергия сохраняется в АТФ внутри клетки. Фишка не превращается целиком в одну молекулу АТФ.',products:[['АТФ',null],['Продукты обмена',null]]};
    if(quest.ending?.id==='muscle')return {kind:'store',title:'Запас остаётся в клетке',text:'Глюкозные остатки включаются в мышечный гликоген.',products:[['Гликоген',null]]};
    if(quest.ending?.id==='storage')return {kind:'store',title:'Запас в адипоците',text:'Триглицериды собираются в липидной капле.',products:[['Триглицериды',null]]};
    if(quest.ending?.id==='synthesis')return {kind:'assemble',title:'Новый белок',text:'Аминокислоты соединяются в собственный белок клетки.',products:[['Собственный белок',null]]};
  }
  if(id==='la-split')return {kind:'split',title:'Дисахарид разделился',text:'Из лактозы образовались два разных моносахарида.',products:[['Глюкоза',null],['Галактоза',null]]};
  if(id==='su-split')return {kind:'split',title:'Дисахарид разделился',text:'Из сахарозы образовались два разных моносахарида.',products:[['Глюкоза',null],['Фруктоза',null]]};
  if(id==='st-mouth'||id==='st-amylase')return {kind:'split',title:'Цепь стала короче',text:'Появились фрагменты крахмала. Завершающий гидролиз ещё впереди.',products:[['Короткие фрагменты',null]]};
  if(id==='st-brush')return {kind:'split',title:'Гидролиз завершён',text:'У поверхности энтероцита появилась глюкоза.',products:[['Глюкоза',null]]};
  if(id==='fa-bile')return {kind:'emulsify',title:'Капли стали мельче',text:'Эмульгирование увеличило доступную поверхность. Химический гидролиз здесь ещё не показан.',products:[['Капли триглицеридов',null]]};
  if(id==='fa-lipase')return {kind:'split',title:'Триглицериды расщеплены',text:'Липаза образовала жирные кислоты и 2-моноацилглицеролы.',products:[['Жирные кислоты',null],['2-моноацилглицеролы',null]]};
  if(id==='fa-pack')return {kind:'assemble',title:'Упаковка готова',text:'Ресинтезированные триглицериды включены в хиломикрон.',products:[['Хиломикрон',null]]};
  if(id==='pr-stomach')return {kind:'split',title:'Белковая цепь разобрана',text:'Из белка получились более короткие пептиды.',products:[['Пептиды',null]]};
  if(id==='pr-intestine')return {kind:'split',title:'Доступные продукты',text:'К всасыванию подготовлены аминокислоты, ди- и трипептиды.',products:[['Аминокислоты',null],['Малые пептиды',null]]};
  return null;
}
function effects(campaign,quest,landmarks,escape){
  const effect=effectFor(campaign,quest);if(!effect)return '';
  const p=resultPoint(campaign,quest,landmarks),all=points(landmarks);
  return `<div class="qmap-effects qmap-effect-${effect.kind}" aria-hidden="true">${effect.products.map(([name,target],i)=>{const end=target?all[target]:{x:Math.min(84,Math.max(18,p.x+(i?14:-14))),y:Math.min(85,Math.max(22,p.y+15))};return `<span class="qmap-product" style="--sx:${p.x}%;--sy:${p.y}%;--ex:${end.x}%;--ey:${end.y}%;--delay:${i*.25}s"><i></i><b>${escape(name)}</b></span>`}).join('')}</div><div class="qmap-effect-caption"><strong>${escape(effect.title)}</strong><span>${escape(effect.text)}</span></div>`;
}
export function mapActions(scene,landmarks){return scene.choices.map((choice,index)=>{const spec=specsFor(scene)[choice.id];return {choice,index,...spec,point:spec.kind==='transform'?initialPoint(scene,landmarks):targetPoint(scene,choice,landmarks)}})}
export function choicePath(scene,choice,landmarks,target){const all=points(landmarks),spec=specsFor(scene)[choice.id];if(spec.kind==='transform')return '';const view=mapContext(scene),from=initialPoint(scene,landmarks),to=target||targetPoint(scene,choice,landmarks);if(scene.organelleRoute){
 const bend={ribosome:'547 286 541 377',bile:'518 200 345 221',gut:'445 289 450 449',nucleus:'606 178 548 222',drop:'704 289 707 191'}[spec.destination];
 return `M ${from.x*10} ${from.y*6} C ${bend} ${to.x*10} ${to.y*6}`;
}if(scene.route){
 const control={lungs:'289 289 286 136',kidneys:'385 364 552 221',intestine:'290 409 410 458'}[spec.destination];
 return `M ${from.x*10} ${from.y*6} C ${control} ${to.x*10} ${to.y*6}`;
}if(view.kind!=='body')return `M ${from.x*10} ${from.y*6} C ${(from.x+to.x)*5} ${from.y*6} ${(from.x+to.x)*5} ${to.y*6} ${to.x*10} ${to.y*6}`;return routeCurve(scene.location,spec.destination,all,to)}
function routeCurve(location,destination,all,to){
 const from=all[location],pt=p=>`${p.x*10} ${p.y*6}`;
 if(from.x===to.x&&from.y===to.y)return `M ${pt(from)}`;
 // Every curve ends at the actual selected anchor; no baked-in final coordinate.
 if(location==='mouth'&&destination==='intestine')return `M ${pt(from)} C ${from.x*10} 96 740 72 ${pt(all.stomach)} C 710 300 380 280 ${pt(to)}`;
 if(location==='mouth'&&destination==='stomach')return `M ${pt(from)} C 580 96 740 72 ${pt(to)}`;
 if(location==='stomach'&&destination==='intestine')return `M ${pt(from)} C 710 280 340 240 ${pt(to)}`;
 if(location==='blood'&&destination==='liver')return `M ${pt(from)} C 580 470 320 480 295 365 C 285 330 235 320 ${pt(to)}`;
 return `M ${pt(from)} C ${from.x*10} ${(from.y+12)*6} ${to.x*10} ${(to.y-12)*6} ${pt(to)}`;
}
function moveButton(n,quest,escape,grouped=false){return `<button class="qmap-choice ${grouped?'qmap-group-choice':'qmap-move'} ${n.point.x>=50?'qmap-left':'qmap-right'} ${quest.feedback?.choiceId===n.choice.id?'qmap-tried':''}" data-choice="${escape(n.choice.id)}" data-action-kind="${n.kind}" data-target-x="${n.point.x}" data-target-y="${n.point.y}" style="--x:${n.point.x}%;--y:${n.point.y}%" aria-label="${n.index+1}. ${escape(n.choice.label)}"><span class="qmap-choice-key">${n.index+1}</span><span class="qmap-choice-label"><small>${n.kind==='membrane'?'Через мембрану':escape(n.point.name||'Переход')}</small><strong>${escape(n.choice.label)}</strong></span></button>`}
function movingChoices(moves,quest,escape){const groups=Object.values(moves.reduce((all,n)=>{const key=n.point.x+','+n.point.y;(all[key]??=[]).push(n);return all},{}));return groups.map(group=>{if(group.length===1)return moveButton(group[0],quest,escape);const n=group[0];return `<div class="qmap-move-group ${n.point.x>=50?'qmap-left':'qmap-right'} ${n.point.y>70?'qmap-bottom':''}" style="--x:${n.point.x}%;--y:${n.point.y}%" aria-label="Варианты пути к одной точке">${group.map(n=>moveButton(n,quest,escape,true)).join('')}</div>`}).join('')}
// Choice connectors are not transport. Their anchors live on the diagram,
// not in the model's compartments: choosing one never moves the molecule.
const actionNames={
 'cell-glycolysis':['Просвет кишки','Цитозоль','Митохондрия'],
 'cell-oxidation':['Ацетил-КоА и переносчики','Желчные кислоты','Хиломикрон'],
 'cell-work':['В кровь','В запас','На работу'],
 'cell-sugar-units':['Аминокислоты','Жирные кислоты','Остатки глюкозы'],
 'cell-sugar-reserve':['В мышце','В плазме крови','В печени'],
 'cell-muscle-use':['Выпустить в кровь','Использовать в мышце','Вывести с мочой'],
 'cell-lipid-assembly':['Белковая цепь','Глицерольный остов','Крахмал'],
 'cell-lipid-release':['Расщепить запас','Перенести в лимфу','Вывести с мочой'],
 'cell-enzyme':['Хранить информацию','Ускорить реакцию','Выйти из клетки'],
 'cell-reuse':['Вывести с мочой','Вернуть в желудок','Собрать новый белок'],
 'cell-separate':['Пищевой белок','Азот','Углеродный скелет']
};
function actionConnections(scene,actions){
 // Only the two place questions point to physical sites. Other markers form
 // a fan of numbered options in the cytosol, away from the organelles.
 const layout=scene.id==='cell-glycolysis'?
   [[18,56,'458 316 386 381'],[79,39,'685 307 713 230'],[78,69,'667 314 647 418']]:
  scene.id==='cell-sugar-reserve'?
   [[82,39,'700 309 728 224'],[17,49,'455 239 294 299'],[17,76,'384 302 421 484']]:
   [[43,32,'533 291 516 177'],[84,39,'692 313 754 213'],[40,66,'514 303 505 408']];
 return actions.map(n=>{
  const [x,y,bend]=layout[n.index];
  return {...n,point:{x,y},name:actionNames[scene.id][n.index],
    curve:`M ${n.point.x*10} ${n.point.y*6} C ${bend} ${x*10} ${y*6}`};
 });
}
function actionMarkers(actions,resolved,escape){
 return actions.map(({choice,index,point:{x,y},name})=>{
  const tag=resolved?'span':'button';
  const props=resolved?'role="img"':`type="button" data-map-choice="${escape(choice.id)}"`;
  return `<${tag} class="q-action-link${x===40?' is-side':''}" ${props} aria-label="${index+1}. ${escape(choice.label)}" style="left:${x}%;top:${y}%">
   <span class="q-route-pin">${index+1}</span><span class="q-action-name">${escape(name)}</span>
  </${tag}>`;
 }).join('');
}
function drawOptions(scene,paths,landmarks,escape){
 return paths.map(n=>{
  const d=n.curve||choicePath(scene,n.choice,landmarks,n.point);
  return `<path class="qmap-option-shadow" d="${d}"/><path class="qmap-option-path" data-link="${n.curve?'action':'travel'}" data-choice-id="${escape(n.choice.id)}" d="${d}"/>`;
 }).join('');
}
function mapPins(moves){
 const groups=new Map();
 for(const {point,index} of moves){
  const key=point.x+':'+point.y;
  if(!groups.has(key))groups.set(key,{...point,numbers:[]});
  groups.get(key).numbers.push(index+1);
 }
 return [...groups.values()].map(({x,y,numbers})=>
  `<span aria-hidden="true" class="q-route-pin" style="left:${x}%;top:${y}%">${numbers.join(' · ')}</span>`).join('');
}
function compactActions(nodes,quest,token,escape){
 const labels={transform:'На месте',travel:'Переход',membrane:'Через мембрану'};
 return `<section class="q-compact-actions" aria-label="Варианты ответа">${nodes.map(({choice,index,point,kind})=>{
  const target=kind==='transform'?token:point;
  return `<button class="qmap-choice ${choice.id===quest.feedback?.choiceId?'qmap-tried':''}" data-choice="${escape(choice.id)}" data-action-kind="${kind}" data-target-x="${target.x}" data-target-y="${target.y}"><span class="qmap-choice-key">${index+1}</span><span class="qmap-choice-label"><small>${labels[kind]}</small><strong>${escape(choice.label)}</strong></span></button>`;
 }).join('')}</section>`;
}
export function renderQuestMap({campaign,quest,compact=false,answerList='',learning=false,review=false,landmarks,symbol,escape}){
 campaign=questCampaign(campaign,quest);
 const total=questLength(campaign,quest);
 const scene=sceneOf(campaign,quest),view=sceneSurface(scene,quest,compact),token=resultPoint(campaign,quest,landmarks),resolved=quest.status==='resolved',show=!learning&&!resolved&&!review;
 const nodes=show?mapActions(scene,landmarks):[],moves=nodes.filter(n=>n.kind!=='transform'),local=nodes.filter(n=>n.kind==='transform');
 const spec=resolved?specsFor(scene)[quest.feedback.choiceId]:null,form=quest.form||scene.form;
 const numbered=compact||scene.route||scene.organelleRoute;
 const localMap=!!scene.cellStep&&!scene.route&&!scene.organelleRoute;
 const chosen=scene.cellStep&&resolved?mapActions(scene,landmarks).filter(n=>n.choice.id===quest.feedback.choiceId):null;
 const paths=localMap?actionConnections(scene,chosen||local):chosen||moves;
 const heading=`<div class="q-board-heading">${scene.cellStep?`<strong class="q-cell-track">Клеточный финал · ${scene.cellStep}/3 · ${localMap?(resolved?'Действие здесь':'Выбор на месте'):(resolved?'Путь пройден':'Выбор пути')}</strong>`:''}<span>${escape(campaign.name)} · ${view.kind==='body'?'маршрут':'увеличенная схема'}</span><h1>${escape(view.kind==='body'?token.name:scene.title)}</h1>${show?`<p class="qmap-question">${escape(scene.challenge)}</p>`:''}</div>`;
 return `<div data-stage="${scene.id}" data-cell-step="${scene.cellStep||0}" ${localMap?'data-local-map':''} ${scene.route||scene.organelleRoute?'data-atlas':''} data-surface="${view.kind}" class="q-game-board qmap-board qmap-precise ${compact?'q-compact-map':''} ${resolved?'qmap-resolved':''}"><div class="qmap-detail-header">${heading}${compact?`<span class="compact-score">${quest.score} очк.</span>`:''}${show&&!compact?`<button type="button" class="q-answer-toggle" data-action="answers" aria-expanded="${!!answerList}">${answerList?'Скрыть варианты':'Все '+nodes.length+' варианта'} <span aria-hidden="true">${answerList?'↑':'↓'}</span></button>`:''}</div>${answerList}<div class="qmap-canvas">
 ${view.html}
 ${view.kind==='body'?pathMarkup(routeHistory(campaign,quest,landmarks),landmarks)+[...new Set(routeHistory(campaign,quest,landmarks))].map(id=>{const p=points(landmarks)[id];return `<button class="qmap-visited" data-node="${id}" style="--x:${p.x}%;--y:${p.y}%" aria-label="${escape(p.name)}"><span></span></button>`}).join(''):''}
 <svg class="qmap-options" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${drawOptions(scene,paths,landmarks,escape)}</svg>

 <div class="q-score"><strong>${quest.score}</strong><span>очки пути</span></div>
 ${localMap?actionMarkers(paths,resolved,escape):numbered?mapPins(moves):movingChoices(moves,quest,escape)}
 <div class="q-traveler qmap-traveler ${resolved&&spec?.kind==='transform'?'qmap-changing':''}" ${scene.cellStep&&(local.length||spec?.kind==='transform')?'data-local':''} draggable="${show}"  data-map-x="${token.x}" data-map-y="${token.y}" data-compartment="${tokenCompartment(campaign,quest)}" style="--x:${token.x}%;--y:${token.y}%" aria-label="Ваш груз: ${escape(form)}${show?'. Можно перетащить на действие':''}"><span class="q-token">${renderFormGlyph(campaign,form,symbol,30)}</span>${resolved&&!localMap&&spec?.kind==='transform'?'<span class="qmap-change-badge">Действие здесь</span>':''}</div>
 ${resolved&&effectFor(campaign,quest)?.kind==='delivery'?effects(campaign,quest,landmarks,escape).split('<div class="qmap-effect-caption">')[0]:''}<p class="q-map-caption">${localMap?'Пунктир — выбор действия, не перенос':scene.organelleRoute?(resolved?'Выбранный путь':'Пунктир — варианты перехода'):view.kind==='body'||scene.route?'Условная карта органов':'Схема увеличена · не анатомический масштаб'}${moves.length&&!scene.organelleRoute?' · пунктир обозначает предлагаемые переходы':''}</p>
 </div>
 ${view.kind==='body'?anatomyLegend(scene,compact):''}
 ${numbered&&show?compactActions(nodes,quest,token,escape):''}
 ${!compact&&local.length?`<section class="qmap-reaction-tools" aria-label="Действия с веществом на месте"><div class="qmap-reaction-heading">${symbol('glucose',23)}<div><strong>Действие здесь</strong><span>${escape(compartmentNames[sceneCompartments[scene.id]]||siteName[scene.location])}. Вещество остаётся на этом участке.</span></div></div><div class="qmap-reaction-choices">${local.map(n=>`<button class="qmap-choice qmap-reaction ${quest.feedback?.choiceId===n.choice.id?'qmap-tried':''}" data-choice="${escape(n.choice.id)}" data-action-kind="transform" data-target-x="${token.x}" data-target-y="${token.y}"><span class="qmap-choice-key">${n.index+1}</span><span class="qmap-choice-label"><strong>${escape(n.choice.label)}</strong></span></button>`).join('')}</div></section>`:''}
 ${resolved?`<div class="qmap-outcome" role="status"><strong>${review?'Ранее выбранное действие':scene.id.endsWith('-cell')?'Цель выбрана':scene.cellStep?'Решение принято':spec?.kind==='transform'?'Вещество изменилось здесь':spec?.kind==='membrane'?'Мембрана пройдена':'Прибыли в выбранную точку'}</strong><div class="qmap-before-after"><span>${renderFormGlyph(campaign,scene.form,symbol,28)}${escape(scene.form)}</span><span aria-hidden="true">→</span><span>${renderFormGlyph(campaign,form,symbol,28)}${escape(form)}</span></div><p>${escape(quest.feedback.text)}</p>${termHelp([quest.feedback.text,scene.form,form])}${review?'':`<button class="q-next" data-action="next">${quest.index===total-1?'Завершить экспедицию':scene.id.endsWith('-cell')?'К клеточному финалу':'Двигаться дальше'}</button>`}</div>`:''}
 <div class="q-progress" aria-label="Пройдено ${quest.completed.length} из ${total}">${Array.from({length:total},(_,i)=>`<span class="${quest.completed.includes(campaign.scenes[i]?.id)?'done':''}"></span>`).join('')}</div></div>`;
}
