import {anatomy as atlasArtwork} from '../atlas/anatomy.js';

const assets={};
for(const [key,file] of Object.entries({silhouette:'atlas-silhouette',micro:'atlas-micro',organs:'atlas-organs',details:'atlas-detail',enter:'enterocyte-world',cell:'cell-world'}))
 assets[key]='assets/'+file+'.webp';

const artwork=document.createElement('template');
artwork.innerHTML=atlasArtwork(assets).html;
const atlas=artwork.content.querySelector('svg');
const figure=atlas.querySelector('#silhouette').outerHTML;

export function mountExpedition(host,{scene:s,quest,name,review,submit}){
 const id=s.id;
 host.dataset.scene=id;
 host.innerHTML=`
 <header>
 <div class="brand">${name}<small>Шаг ${quest.index+1}${review?' · просмотр':''}</small></div>
 <span id="score">${quest.score} очк.</span>
 <button id="back" data-action="previous-step" aria-label="Предыдущий шаг">← <span>Назад</span></button>
 <button id="theory" data-action="review-theory"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21"/></svg>Теория</button>
</header>
<section class="prompt"><p id="place"></p><h1 tabindex="-1"></h1></section>
<div id="board"><svg id="map" role="img" viewBox="0 0 1200 560" xmlns="http://www.w3.org/2000/svg">
<defs><image id="enter" width="750" height="500" href="${assets.enter}"/><image id="cell" width="750" height="500" href="${assets.cell}"/>
<linearGradient id="light"><stop stop-color="#ffce76" stop-opacity=".26"/><stop offset="1" stop-color="#ffce76" stop-opacity=".03"/></linearGradient>
<radialGradient id="water"><stop stop-color="#195461"/><stop offset="1" stop-color="#082b31"/></radialGradient>
<clipPath id="window"><circle cx="565" cy="280" r="228"/></clipPath></defs>
<g id="scene"></g><g id="lines"></g><g id="chip"></g></svg>
<div id="answers"></div>
<div id="error" role="alert" hidden><span></span><button aria-label="Закрыть">×</button></div>
</div>
<footer><div id="status" aria-live="polite"></div><button id="next" data-action="${review?'return-current':'next'}" hidden>Дальше →</button></footer>
`;
 const q=selector=>host.querySelector(selector);
 const map=q('#map'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:760px)');
 map.prepend(atlas.querySelector('defs').cloneNode(true));
const organs=[...atlas.querySelectorAll('.organ')].filter(o=>o.parentNode.dataset.part!=='venous');
const pictures={duodenum:[2,771,28,614,665],stomach:[0,415,429,400,368],gallbladder:[2,1609,7,393,687],blood:[1,835,857,418,368],mouth:[1,36,39,363,364],pancreas:[0,828,485,416,262],villus:[1,462,7,328,400],neuron:[1,1,434,410,361],fibre:[1,415,476,422,272],fat:[1,855,432,376,365],hepatocyte:[1,14,836,394,399],mito:[1,412,860,417,353],brain:[0,14,46,403,352]};
const point={bile:[592,410],mouth:[579,130],upper:[622,206],lungs:[569,268],system:[643,293],muscleCell:[491,336],liver:[577,378],stomach:[676,378],pancreas:[652,427],duodenum:[604,432],kidneys:[548,432],bowel:[625,504],adipose:[705,558],brain:[621,68]};
// Coordinates are shared with the atlas. Each scene frames only the part in use.
const views={
 'la-mouth':[1.12,310,'mouth',['mouth','stomach','bowel'],[[315,80],[885,350],[315,493]]],
 'su-mouth':[1.12,310,'mouth',['bowel','stomach','system'],[[315,493],[885,353],[885,204]]],
 'pr-mouth':[1.42,251,'mouth',['stomach','system','mouth'],[[885,458],[885,263],[315,106]]],
 'pr-liver':[1.7,398,'liver',['liver','duodenum','muscleCell'],[[311,305],[887,415],[311,109]]],
 'cell-carbon-work':[1.63,375,'muscleCell',['lungs','kidneys','bowel'],[[322,99],[322,368],[873,493]]],
 'cell-urea':[1.64,376,'liver',['lungs','bowel','kidneys'],[[316,97],[888,479],[316,416]]],
 'fa-mouth':[1.12,310,'mouth',['liver','duodenum','system'],[[318,330],[889,465],[889,234]]],
 'fa-lymph':[1.47,387,'bowel',['liver','bowel','system'],[[315,238],[889,470],[889,130]]],
 'fa-cell':[1.35,411,'system',['muscleCell','adipose'],[[320,138],[891,453]]],
 swallow:[1.43,251,'mouth',['lungs','stomach','liver'],[[325,195],[885,432],[325,452]]],
 'st-stomach':[2.36,416,'stomach',['duodenum','stomach','liver'],[[310,391],[912,192],[310,126]]],
 'st-portal':[1.7,401,'bowel',['muscleCell','stomach','liver'],[[314,105],[900,240],[314,288]]],
 distribute:[.91,301,'liver',['muscleCell','brain','adipose','liver'],[[335,221],[861,82],[861,469],[335,419]]],
 'cell-carbon':[1.63,375,'muscleCell',['kidneys','lungs','bowel'],[[322,368],[322,99],[873,493]]],
 brainGas:[.92,295,'brain',['kidneys','lungs','bowel'],[[324,423],[324,215],[865,480]]]
};
for(const prefix of ['la','su','pr'])views[prefix+'-portal']=views['st-portal'];
const details={
 stomach:['stomach',616,277,'В полости желудка'],
 bile:['duodenum',495,335,'Желчь поступает в кишку'],
 pack:['bowel',480,245,'Внутри энтероцита'],
 blood:['muscleCell',551,270,'Капилляр мышцы'],
 fatBlood:['adipose',551,270,'Капилляр жировой ткани'],
 mouth:['mouth',480,284,'Ротовая полость'],
 pancreas:['pancreas',415,309,'Поджелудочная железа'],
 villus:['bowel',530,121,'Щёточная кайма'],
 entry:['bowel',403,275,'Просвет кишки'],exit:['bowel',472,250,'Выход к сосудам'],
 muscle:['muscleCell',378,218,'Мембрана мышцы'],cell:['muscleCell',493,235,'Мышечная клетка'],
 fibre:['muscleCell',556,292,'Мышечное волокно'],mito:['muscleCell',556,298,'Митохондрия'],
 brain:['brain',550,274,'Барьер мозга'],neuron:['brain',460,279,'Нейрон'],
 fat:['adipose',559,280,'Адипоцит'],hepatocyte:['liver',566,286,'Гепатоцит']
};
const locations={duodenum:'Начало кишки',system:'Кровоток',bile:'Жёлчный пузырь',muscleCell:'Мышца',bowel:'Тонкая кишка',brain:'Мозг',liver:'Печень',adipose:'Жировая ткань',pancreas:'Железа',mouth:'Рот',stomach:'Желудок'};

const controls=q('#answers'),next=q('#next'),statusBox=q('#status');
let resolved=quest.status==='resolved'?s.choices.findIndex(c=>c.id===quest.feedback.choiceId):null;
let paths=[],source,spots,anim=0,drag;
const textAt=(x,y,text,cls='')=>`<text class="${cls}" x="${x}" y="${y}">${text}</text>`;
const dot=(x,y,r,fill,stroke='#ffce78',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const line=(d,cls='wire')=>`<path class="${cls}" d="${d}"/>`;
const under=d=>`<path d="${d}" stroke="#05252c" stroke-width="7" stroke-opacity=".85" fill="none"/>`;
const pos=([x,y])=>x+' '+y;
const ring=([x,y],r=24)=>dot(x,y,r,'#ffd17414')+dot(x,y,r+5,'none','#ffce7866',1);
const beam=(x,y)=>`<path d="M${x} ${y} L400 110 Q302 280 400 450 Z" fill="url(#light)"/>`+line(`M400 110L${x} ${y}L400 450`,'ray');
function anatomy(scale,cy,cx,lit,show=[]){
 const transform=([x,y])=>[cx+(x-623)*scale,280+(y-cy)*scale];
 const layers=lit.includes('kidneys')?[...organs].sort((a,b)=>Number(a.dataset.inspect==='kidneys')-Number(b.dataset.inspect==='kidneys')):organs;
 const html=`<g transform="translate(${cx} 280) scale(${scale}) translate(-623 ${-cy})">${figure}${layers.map(o=>{
  const k=o.dataset.inspect;
  if(!lit.includes(k)&&!show.includes(k))return '';
  return '<g class="'+(lit.includes(k)?'lit':'fixed')+'" data-organ="'+k+'">'+o.outerHTML+'</g>';
 }).join('')}</g>`;
 return {html,pointAt:k=>transform(point[k]),transform};
}
function tissue(name,size=['pancreas','neuron'].includes(name)?418:376,cx=565,cy=280){
 if(name==='bile')return tissue('duodenum',262,566,340)+tissue('gallbladder',160,581,160);
 const [sheet,x,y,w,h]=pictures[name];
 return `<svg x="${cx-size/2}" y="${cy-size/2}" width="${size}" height="${size}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden"><use href="#plate${sheet}"/></svg>`;
}
// The same illustration is framed differently on each side of the membrane.
// Keep the full height of the lens covered and allow space for the token.
const frames={
 pack:['enter',73,1],
 entry:['enter',252,1.04],
 exit:['enter',73,1],
 muscle:['cell',174,.92],
 cell:['cell',119,.92]
};
function lens(s){
 const [focus,x,y,caption]=details[s.art], a=anatomy(.79,360,154,[focus],['upper','mouth','stomach','bowel','liver','pancreas','bile','duodenum','lungs','system','brain','muscleCell','adipose']);
 const pin=a.pointAt(focus);
 source=[x,y];
 spots=[[872,146],[872,280],[872,414]];
 const gut=['entry','exit'].includes(s.art),cell=['muscle','cell'].includes(s.art);
 const [image,left,scale]=frames[s.art]||[];
 const picture=image?`<use href="#${image}" transform="translate(${left} ${280-250*scale}) scale(${scale})"/>`:tissue(s.art==='fatBlood'?'blood':s.art);
 let field=a.html+beam(...pin)+ring(pin,17)+dot(...pin,5,'#ffce78','#09252a')+
  dot(565,280,240,'#08282e')+dot(565,280,232,'url(#water)','#89ac9c',1)+
  `<g clip-path="url(#window)">${picture}</g>`+
  '<circle cx="565" cy="280" r="236" fill="none" stroke="#92b9af" stroke-width="3" stroke-dasharray="1 9"/>'+
  textAt(565,548,caption)+textAt(Math.max(100,pin[0]),pin[1]+43,locations[focus],'mini');
 if(gut){
  if(s.art==='entry'){
   field+=textAt(649,153,'Энтероцит','mini');
   paths=[188,275,359].map(yy=>`M${pos(source)} Q493 ${yy} 570 ${yy}`);
  }else{
   paths=[`M${pos(source)} C551 247 572 213 691 213`,'',`M${pos(source)} C568 261 548 388 658 388`];
   field+=textAt(488,159,'Энтероцит','mini')+textAt(661,151,'Кровь','blood')+textAt(663,326,'Лимфа','lymph');
  }
 }else if(s.art==='muscle'){
  const inward=`M${pos(source)} Q446 207 523 232`;
  paths=[inward,'',id==='fa-entry'?'':inward];
 }else if(s.art==='bile'){
  const duct='M609 100 C692 144 637 277 511 322';
  field+=textAt(467,191,'Жёлчный пузырь','mini')+under(duct)+line(duct,'path')+
   '<circle r="7" fill="#abe9bf"><animateMotion dur="2.6s" repeatCount="indefinite" path="'+duct+'"/></circle>'+
   textAt(565,465,'Просвет кишки','mini');
 }else if(id==='fa-entry-store'){
  source=[371,282];paths=['M371 282 L489 282','',''];
 }else if(s.art==='pancreas'){
  field+=textAt(560,142,'Секрет железы','mini')+textAt(522,430,'Просвет кишки','mini');
  const enzyme='M691 270 Q560 240 423 309';
  field+=under(enzyme)+line(enzyme,'path')+'<circle r="7" fill="#abe9bf"><animateMotion dur="2.6s" repeatCount="indefinite" path="'+enzyme+'"/></circle>';
 }else if(id==='brainEntry'){
  source=[391,194];paths=Array(3).fill('M391 194 Q432 230 460 279')
 }else if(id==='fatGlucose'){
  source=[371,282];paths=Array(3).fill('M371 282 L489 282')
 }
 if(cell)field+=textAt(554,152,'Цитозоль','mini')+textAt(s.art==='cell'?641:663,279,'Митохондрия','mini');
 return field
}
function body(s){
 const [scale,cy,start,ends,buttons]=views[id];
 const a=anatomy(scale,cy,600,[start,...ends],['stomach','liver','pancreas','bile','duodenum','upper','lungs','system','bowel','brain','mouth']);
 const p=a.pointAt;source=p(start);spots=buttons;
 paths=ends.map((end,i)=>{
  const t=p(end),[x,y]=source,[tx,ty]=t;
  if(start===end)return '';
  const m='M'+pos(source);
  const curve=points=>' C'+points.map(a.transform).map(pos).join(' ');
  if(start==='mouth'&&['stomach','duodenum','bowel'].includes(end)){
   let tract=m+' Q'+pos(a.transform([623,118]))+' '+pos(a.transform([622,160]))+curve([[621,290],[616,351],point.stomach]);
   if(end!=='stomach')tract+=curve([[664,441],[604,385],point.duodenum]);
   if(end==='bowel')tract+=curve([[597,461],[688,463],point.bowel]);
   return tract;
  }
  if(id==='fa-lymph'&&end==='system')return m+curve([[641,394],[610,312],[655,226]])+curve([[688,246],[644,255],point.system]);
  if(id==='pr-liver'&&end==='muscleCell')return m+' Q'+pos(a.transform([588,340]))+' '+pos(p('system'))+' Q'+pos(a.transform([525,168]))+' '+pos(t);
  if(id==='cell-urea'&&end==='kidneys')return m+curve([[632,269],[467,267],point.kidneys]);
  if(id==='st-stomach'&&end==='duodenum')return m+' C'+[[664,441],[604,385],point.duodenum].map(a.transform).map(pos).join(' ');
  if(id==='distribute')return m+' Q'+pos(a.transform([588,340]))+' '+pos(p('system'))+' Q'+pos(a.transform([[525,168],[633,172],[756,330]][i]))+' '+pos(t);
  if((start==='muscleCell'||id==='brainGas')&&end==='lungs')return m+' Q'+pos(a.transform(start==='muscleCell'?[519,373]:[675,182]))+' '+pos(p('system'))+' Q'+pos(a.transform([617,248]))+' '+pos(t);
  return m+` Q${(x+tx)/2+(i-1)*60} ${(y+ty)/2-40} ${tx} ${ty}`
 });
 return a.html+ring(source,35)+textAt(source[0],source[1]+62,locations[start]||s.form,'mini')
}
function pin(i,x,y){
 return `<g data-pin="${i}"><circle class="pin" cx="${x}" cy="${y}" r="${narrow.matches?23:18}" fill="#08252b" stroke="#ffce78" stroke-width="2"/>${textAt(x,y+7,i+1,'num')}</g>`
}
function lines(active){
 const wide=s.art==='body';
 return s.choices.map((c,i)=>{
  const [bx,by]=spots[i],left=bx<600;
  const [tx,ty]=wide?(()=>{const [scale,cy,,ends]=views[id],p=point[ends[i]];return [600+(p[0]-623)*scale,280+(p[1]-cy)*scale]})():[[757,146],[804,280],[757,414]][i];
  const d=paths[i],local=wide&&!d,chosen=resolved===i;
  const distance=narrow.matches?71:57;
  const endX=tx+(local?(left?-distance:distance):0);
  const markerX=local?endX:tx;
  const wire=`M${markerX} ${ty} L${bx+(left?38:-38)} ${by} H${bx}`;
  const route=d&&(active===null||chosen||resolved===null)?under(d)+line(d,'path'):'';
  const lead=narrow.matches?'':under(wire)+line(wire);
  return `<g data-line="${i}" class="${active===i?'live':active!=null?'soft':''}">${route}${lead}${chosen&&d&&wide?ring([tx,ty],37):pin(i,markerX,ty)}</g>`
 }).join('')
}
function token(form){
 const sugarPair='<path d="M-19 -5L-10 -10L-1 -5V5L-10 10L-19 5ZM1 -5L10 -10L19 -5V5L10 10L1 5Z"/>';
 const drop='<path d="M0 -16Q-20 6 -9 12Q0 20 9 12Q20 6 0 -16Z"/>';
 const shape=/глюкоза и|сахара в|моносахариды/i.test(form)?sugarPair:
  /мелкие капли/i.test(form)?'<circle r="6" cx="-8" cy="-6"/><circle r="6" cx="8" cy="-6"/><circle r="6" cy="8"/>':
  /хиломикрон|мицелл/i.test(form)?'<circle r="15" stroke-dasharray="3 2"/><circle r="8"/>':
  /жировые капли|пищевой жир|триглицерид|запас жира|липид/i.test(form)?drop:
  /мочевин/i.test(form)?'<path d="M-13 9L0 0L13 9M-2 0V-12M2 0V-12"/><circle r="4" cy="-13"/><circle r="4" cx="-13" cy="9"/><circle r="4" cx="13" cy="9"/>':'';
 const glyph=[
  [/CO₂/,'CO₂'],[/АТФ/,'АТФ'],[/Гликоген|Запас мышцы/,'Гл'],[/азота/i,'N'],
  [/аминокислот/i,'АК'],[/пептид/i,'Пп'],[/жирные кислоты/i,'ЖК'],
  [/пируват/i,'Пир'],[/лактоза/i,'Лк'],[/сахароза/i,'Сх']
 ].find(([re])=>re.test(form))?.[1];
 const sign=shape?shape:glyph?textAt(0,6,glyph,'mark'):/Фрагмент|Короткие|Химус/.test(form)?'<path d="M-16 -5h11M4 6h11"/><circle cx="-16" cy="-5" r="4"/><circle cx="-5" cy="-5" r="4"/><circle cx="4" cy="6" r="4"/><circle cx="15" cy="6" r="4"/>':/Глюкоза/.test(form)?'<path d="M0 -15L13 -7V7L0 15L-13 7V-7Z"/>':'<path d="M-15 6L-5 -5L5 5L15 -6"/><circle cx="-15" cy="6" r="4"/><circle cx="-5" cy="-5" r="4"/><circle cx="5" cy="5" r="4"/><circle cx="15" cy="-6" r="4"/>';
 return `<g transform="scale(${narrow.matches?1.24:1})"><circle class="glint" r="33" fill="none" stroke="#ffda91" stroke-width="2"/>${dot(0,0,29,'#142d31','#fff1c8',2)}${dot(0,0,25,'#ffcf77','#ffdb95')}<g stroke="#12333a" stroke-width="2.6" fill="#ffcf77">${sign}</g></g>`
}
function place([x,y]){q('#chip').setAttribute('transform',`translate(${x} ${y})`)}
function endpoint(d){
 if(!d)return source;
 const path=document.createElementNS(map.namespaceURI,'path');path.setAttribute('d',d);
 const t=path.getPointAtLength(path.getTotalLength());return [t.x,t.y]
}
function buttons(){
 const box=q('#board').getBoundingClientRect(),m=map.getScreenCTM();
 for(const [i,el] of [...controls.children].entries()){
  const [bx,by]=spots[i],x=m.e+bx*m.a-box.left,y=m.f+by*m.d-box.top;
  const left=bx<600,width=Math.min(300,Math.max(252,282*m.a),left?x-8:box.width-x-8);
  el.style.cssText=`left:${left?x-width:x}px;top:${y}px;width:${width}px`
 }
}
function focusOrgans(index){
 if(!views[id])return;
 const [,,start,targets]=views[id];
 for(const el of map.querySelectorAll('[data-organ]')){
  const k=el.dataset.organ,i=targets.indexOf(k);
  if(i<0)continue;
  el.dataset.target=i;
  el.classList.toggle('highlighted',i===index);
  el.classList.toggle('dimmed',index!==null&&i!==index&&k!==start)
 }
}
function highlight(index){
 if(resolved!==null||anim)return;
 focusOrgans(index);
 for(const el of controls.children)el.classList.toggle('hot',Number(el.dataset.option)===index);
 for(const el of map.querySelectorAll('[data-line]')){
  el.classList.toggle('live',Number(el.dataset.line)===index);
  el.classList.toggle('soft',index!==null&&Number(el.dataset.line)!==index)
 }
}
function draw(){
 const wide=s.art==='body',mobile=narrow.matches;

 map.setAttribute('viewBox',mobile?(wide?'244 0 712 560':'-8 0 848 566'):'0 0 1200 560');
 map.setAttribute('aria-label',s.title+' · '+s.form);
 q('#place').innerHTML='<span>'+(wide?'Путь по телу':'Крупный план')+'</span>'+s.title;
 q('h1').textContent=s.challenge;
 q('#back').disabled=quest.index===0;
 paths=[];
 q('#scene').innerHTML=wide?body(s):lens(s);
 focusOrgans(resolved);
 q('#lines').innerHTML=lines(resolved);
 q('#chip').innerHTML=token(resolved===null||s.choices[resolved].resultForm?s.form:s.resultForm);
 place(resolved===null?source:endpoint(paths[resolved]));
 controls.innerHTML=s.choices.map((c,i)=>`<button data-option="${i}" class="choice ${resolved===i?'good':''}" ${resolved!==null?'disabled':''}><span class="key">${i+1}</span>${c.label}</button>`).join('');
 buttons();
 q('#error').hidden=true;
 if(resolved===null){
  next.hidden=true;
  const help=s.choices.filter(c=>c.correct).length>1?'Возможны разные пути. Выберите один для этой порции.':wide?'Нажмите на орган с номером или выберите его подпись.':paths.some(Boolean)?'Выберите способ перехода. Пунктир показывает путь вещества.':'Выберите действие. Реакция происходит на этом участке.';
  statusBox.innerHTML='<strong>'+s.form+'</strong>'+help
 }else feedback();
}
function feedback(){
 const answer=s.choices[resolved];
 next.hidden=false;
 next.textContent=review?'К текущему шагу':answer.next?'Дальше →':'Завершить →';
 const product=answer.resultForm||s.resultForm;
 statusBox.innerHTML='<strong>'+s.form+' → '+product+'</strong>'+answer.feedback;
}
function choose(i){
 if(review||anim||resolved!==null)return;
 const answer=s.choices[i];
 if(!answer)return;
 q('#error').hidden=true;
 const updated=submit(answer.id);
 if(!updated)return;
 q('#score').textContent=updated.score+' очк.';
 if(!answer.correct){
  controls.children[i].classList.add('wrong');

  q('#error span').textContent=answer.feedback;
  q('#error').hidden=false;
  highlight(null);q('#error').scrollIntoView({block:'nearest'});return
 }
 resolved=i;focusOrgans(i);
 for(const [j,el] of [...controls.children].entries()){el.disabled=true;el.classList.toggle('good',j===i);el.classList.remove('hot')}
 q('#lines').innerHTML=lines(i);
 const d=paths[i],path=map.querySelector('[data-line="'+i+'"] .path');
 const done=()=>{
  anim=0;place(endpoint(d));
  q('#chip').innerHTML=token(answer.resultForm?s.form:s.resultForm);
  feedback();next.focus({preventScroll:true});
  if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'nearest',behavior:reduced.matches?'auto':'smooth'})
 };
 if(!d||reduced.matches){
  done();
  if(!reduced.matches)q('#chip g').animate([{opacity:.3},{opacity:1}],{duration:480});
  return
 }
 const start=performance.now(),len=path.getTotalLength(),duration=Math.max(580,Math.min(1350,len*2.7));
 function move(time){
  const t=Math.max(0,Math.min(1,(time-start)/duration));
  const p=path.getPointAtLength(len*t*t*(3-2*t));place([p.x,p.y]);
  if(t<1)anim=requestAnimationFrame(move);else done()
 }
 anim=requestAnimationFrame(move);
}
q('#error button').onclick=()=>q('#error').hidden=true;
const indexOf=el=>{const target=el?.closest('[data-option],[data-pin],[data-target]');return target?Number(target.dataset.option??target.dataset.pin??target.dataset.target):null};
q('#board').addEventListener('click',e=>{const i=indexOf(e.target);if(i!==null)choose(i)});
for(const type of ['pointerover','focusin'])q('#board').addEventListener(type,e=>highlight(indexOf(e.target)));
for(const type of ['pointerout','focusout'])q('#board').addEventListener(type,e=>{if(indexOf(e.target)!==null)highlight(null)});
q('#chip').onpointerdown=e=>{
 if(resolved!==null||e.button!==0)return;
 drag=e.pointerId;q('#chip').setPointerCapture(e.pointerId)
};
q('#chip').onpointermove=e=>{
 if(drag!==e.pointerId)return;
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
 place([p.x,p.y]);highlight(document.elementsFromPoint(e.clientX,e.clientY).map(indexOf).find(i=>i!==null)??null)
};
q('#chip').onpointerup=e=>{
 if(drag!==e.pointerId)return;
 drag=null;place(source);
 const index=document.elementsFromPoint(e.clientX,e.clientY).map(indexOf).find(i=>i!==null);
 if(index!==undefined)choose(index)
};
q('#chip').onpointercancel=()=>{drag=null;place(source)};

const resize=new ResizeObserver(buttons);
resize.observe(map);
draw();
if(!reduced.matches)q('#scene').animate([{opacity:.4,transform:'scale('+(s.art==='body'?'1.05':'.96')+')'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'});
return {choose,closeError:()=>q('#error').hidden=true,destroy(){cancelAnimationFrame(anim);resize.disconnect()}};
}
