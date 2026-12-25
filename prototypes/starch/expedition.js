const q=s=>document.querySelector(s), map=q('#map'), pane=q('#dialog'), reduced=matchMedia('(prefers-reduced-motion: reduce)'), narrow=matchMedia('(max-width:760px)');
const atlas=q('#atlas').content.querySelector('svg');
map.prepend(atlas.querySelector('defs'));
const figure=atlas.querySelector('#silhouette').outerHTML;
const organs=[...atlas.querySelectorAll('.organ')].filter(o=>o.parentNode.dataset.part!=='venous');
const pictures={mouth:[1,36,39,363,364],pancreas:[0,828,485,416,262],villus:[1,462,7,328,400],neuron:[1,1,434,410,361],fibre:[1,415,476,422,272],fat:[1,855,432,376,365],hepatocyte:[1,14,836,394,399],mito:[1,412,860,417,353],brain:[0,14,46,403,352]};
const point={mouth:[579,130],upper:[622,206],lungs:[569,268],system:[643,293],muscleCell:[491,336],liver:[577,378],stomach:[676,378],pancreas:[652,427],duodenum:[604,432],kidneys:[548,432],bowel:[625,504],adipose:[705,558],brain:[621,68]};
// Coordinates are shared with the atlas. Each scene frames only the part in use.
const views={
 swallow:[1.43,251,'mouth',['lungs','stomach','liver'],[[325,195],[885,432],[325,452]]],
 'st-stomach':[2.36,416,'stomach',['duodenum','stomach','liver'],[[310,391],[912,192],[310,126]]],
 'st-portal':[1.7,401,'bowel',['muscleCell','stomach','liver'],[[314,105],[900,240],[314,288]]],
 distribute:[.91,301,'liver',['muscleCell','brain','adipose','liver'],[[335,221],[861,82],[861,469],[335,419]]],
 'cell-carbon':[1.63,375,'muscleCell',['kidneys','lungs','bowel'],[[322,368],[322,99],[873,493]]],
 brainGas:[.92,295,'brain',['kidneys','lungs','bowel'],[[324,423],[324,215],[865,480]]]
};
const details={
 mouth:['mouth',480,284,'Ротовая полость'],
 pancreas:['pancreas',415,309,'Поджелудочная железа'],
 villus:['bowel',530,121,'Щёточная кайма'],
 entry:['bowel',403,275,'Просвет кишки'],exit:['bowel',472,250,'Выход к сосудам'],
 muscle:['muscleCell',378,218,'Мембрана мышцы'],cell:['muscleCell',493,235,'Мышечная клетка'],
 fibre:['muscleCell',556,292,'Мышечное волокно'],mito:['muscleCell',556,298,'Митохондрия'],
 brain:['brain',550,274,'Барьер мозга'],neuron:['brain',460,279,'Нейрон'],
 fat:['adipose',559,280,'Адипоцит'],hepatocyte:['liver',566,286,'Гепатоцит']
};
const locations={muscleCell:'Мышца',bowel:'Тонкая кишка',brain:'Мозг',liver:'Печень',adipose:'Жировая ткань',pancreas:'Железа',mouth:'Рот',stomach:'Желудок'};
const jumpGroups=[
 ['Пищеварение',['st-mouth','swallow','st-stomach','st-amylase','st-brush']],
 ['Всасывание и транспорт',['st-entry','st-exit','st-portal','distribute']],
 ['Мышца · энергия',['st-cell','cell-glycolysis','respiration','cell-work','cell-carbon']],
 ['Мышца · запас',['cell-sugar-units','cell-sugar-reserve','cell-muscle-use']],
 ['Мозг',['brainBarrier','brainEntry','brainEnergy','brainGas']],
 ['Печень',['liverStore','liverRelease']],['Жировая ткань',['fatGlucose','fatBackbone','fatDrop']]
];
const controls=q('#answers'),next=q('#next'),statusBox=q('#status');
let id=Object.hasOwn(scenes,location.hash.slice(1))?location.hash.slice(1):'st-mouth';
let historySteps=[],resolved=null,mistakes=0,auto=true,paths=[],source,spots,anim=0,misses=new Set(),drag;
const textAt=(x,y,text,cls='')=>`<text class="${cls}" x="${x}" y="${y}">${text}</text>`;
const dot=(x,y,r,fill,stroke='#ffce78',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const line=(d,cls='wire')=>`<path class="${cls}" d="${d}"/>`;
const under=d=>`<path d="${d}" stroke="#05252c" stroke-width="7" stroke-opacity=".85" fill="none"/>`;
const pos=([x,y])=>x+' '+y;
const ring=([x,y],r=24)=>dot(x,y,r,'#ffd17414')+dot(x,y,r+5,'none','#ffce7866',1);
const beam=(x,y)=>`<path d="M${x} ${y} L400 110 Q302 280 400 450 Z" fill="url(#light)"/>`+line(`M400 110L${x} ${y}L400 450`,'ray');
function anatomy(scale,cy,cx,lit,show=[]){
 const transform=([x,y])=>[cx+(x-623)*scale,280+(y-cy)*scale];
 const html=`<g transform="translate(${cx} 280) scale(${scale}) translate(-623 ${-cy})">${figure}${organs.map(o=>{
  const k=o.dataset.inspect;
  if(!lit.includes(k)&&!show.includes(k))return '';
  return '<g class="'+(lit.includes(k)?'lit':'fixed')+'" data-organ="'+k+'">'+o.outerHTML+'</g>';
 }).join('')}</g>`;
 return {html,pointAt:k=>transform(point[k]),transform};
}
function tissue(name){
 const [sheet,x,y,w,h]=pictures[name];
 const size=name==='pancreas'?418:name==='neuron'?418:376;
 return `<svg x="${565-size/2}" y="${280-size/2}" width="${size}" height="${size}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden"><use href="#plate${sheet}"/></svg>`;
}
// The same illustration is framed differently on each side of the membrane.
// Keep the full height of the lens covered and allow space for the token.
const frames={
 entry:['enter',252,1.04],
 exit:['enter',73,1],
 muscle:['cell',174,.92],
 cell:['cell',119,.92]
};
function lens(s){
 const [focus,x,y,caption]=details[s.art], a=anatomy(.79,360,154,[focus],['upper','mouth','stomach','bowel','liver','pancreas','duodenum','lungs','system','brain','muscleCell','adipose']);
 const pin=a.pointAt(focus);
 source=[x,y];
 spots=[[872,146],[872,280],[872,414]];
 const gut=['entry','exit'].includes(s.art),cell=['muscle','cell'].includes(s.art);
 const [image,left,scale]=frames[s.art]||[];
 const picture=image?`<use href="#${image}" transform="translate(${left} ${280-250*scale}) scale(${scale})"/>`:tissue(s.art);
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
  paths=[inward,'',inward];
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
 const a=anatomy(scale,cy,600,[start,...ends],['stomach','liver','pancreas','duodenum','upper','lungs','system','bowel','brain','mouth']);
 const p=a.pointAt;source=p(start);spots=buttons;
 paths=ends.map((end,i)=>{
  const t=p(end),[x,y]=source,[tx,ty]=t;
  if(start===end)return '';
  const m='M'+pos(source);
  if(id==='swallow'&&end==='stomach')return m+' Q'+pos(a.transform([623,118]))+' '+pos(a.transform([622,160]))+' C'+[[621,290],[616,351],point.stomach].map(a.transform).map(pos).join(' ');
  if(id==='st-stomach'&&end==='duodenum')return m+' C'+[[664,441],[604,385],point.duodenum].map(a.transform).map(pos).join(' ');
  if(id==='distribute')return m+' Q'+pos(a.transform([588,340]))+' '+pos(p('system'))+' Q'+pos(a.transform([[525,168],[633,172],[756,330]][i]))+' '+pos(t);
  if((id==='cell-carbon'||id==='brainGas')&&end==='lungs')return m+' Q'+pos(a.transform(id==='cell-carbon'?[519,373]:[675,182]))+' '+pos(p('system'))+' Q'+pos(a.transform([617,248]))+' '+pos(t);
  return m+` Q${(x+tx)/2+(i-1)*60} ${(y+ty)/2-40} ${tx} ${ty}`
 });
 return a.html+ring(source,35)+textAt(source[0],source[1]+62,locations[start]||s.cargo,'mini')
}
function pin(i,x,y){
 return `<g data-pin="${i}"><circle class="pin" cx="${x}" cy="${y}" r="${narrow.matches?23:18}" fill="#08252b" stroke="#ffce78" stroke-width="2"/>${textAt(x,y+7,i+1,'num')}</g>`
}
function lines(active){
 const s=scenes[id],wide=s.art==='body';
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
 const glyph=/CO₂/.test(form)?'CO₂':/АТФ/.test(form)?'АТФ':/Гликоген|Запас/.test(form)?'Гл':/Глюкоза/.test(form)?'':'';
 const sign=glyph?textAt(0,6,glyph,'mark'):/Фрагмент|Короткие|Химус/.test(form)?'<path d="M-16 -5h11M4 6h11"/><circle cx="-16" cy="-5" r="4"/><circle cx="-5" cy="-5" r="4"/><circle cx="4" cy="6" r="4"/><circle cx="15" cy="6" r="4"/>':/Глюкоза/.test(form)?'<path d="M0 -15L13 -7V7L0 15L-13 7V-7Z"/>':'<path d="M-15 6L-5 -5L5 5L15 -6"/><circle cx="-15" cy="6" r="4"/><circle cx="-5" cy="-5" r="4"/><circle cx="5" cy="5" r="4"/><circle cx="15" cy="-6" r="4"/>';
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
  const left=bx<600,width=Math.min(300,Math.max(180,282*m.a),left?x-8:box.width-x-8);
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
 for(const el of controls.children)el.classList.toggle('hot',Number(el.dataset.choice)===index);
 for(const el of map.querySelectorAll('[data-line]')){
  el.classList.toggle('live',Number(el.dataset.line)===index);
  el.classList.toggle('soft',index!==null&&Number(el.dataset.line)!==index)
 }
}
function draw(){
 const s=scenes[id],wide=s.art==='body',mobile=narrow.matches;
 document.body.dataset.scene=id;
 map.setAttribute('viewBox',mobile?(wide?'244 0 712 560':'-8 0 848 566'):'0 0 1200 560');
 map.setAttribute('aria-label',s.site+' · '+s.cargo);
 q('#place').innerHTML='<span>'+(wide?'Путь по телу':'Крупный план')+'</span>'+s.site;
 q('h1').textContent=s.question;
 q('#back').disabled=!historySteps.length;
 paths=[];
 q('#scene').innerHTML=wide?body(s):lens(s);
 focusOrgans(resolved);
 q('#lines').innerHTML=lines(resolved);
 q('#chip').innerHTML=token(resolved===null?s.cargo:s.product);
 place(resolved===null?source:endpoint(paths[resolved]));
 controls.innerHTML=s.choices.map((c,i)=>`<button data-choice="${i}" class="choice ${resolved===i?'good':''}" ${resolved!==null?'disabled':''}><span class="key">${i+1}</span>${c.label}</button>`).join('');
 buttons();
 q('#error').hidden=true;
 if(resolved===null){
  next.hidden=true;
  const help=s.fork?'Все четыре пути возможны. Выберите один для этой порции.':wide?'Нажмите на орган с номером или выберите его подпись.':paths.some(Boolean)?'Выберите способ перехода. Пунктир показывает путь вещества.':'Выберите действие. Реакция происходит на этом участке.';
  statusBox.innerHTML='<strong>'+s.cargo+'</strong>'+help
 }else feedback();
}
function feedback(){
 const s=scenes[id],answer=s.choices[resolved];
 next.hidden=false;
 next.textContent=answer.next?'Дальше →':'Завершить →';
 const product=s.fork?answer.label:s.product;
 statusBox.innerHTML='<strong>'+s.cargo+' → '+product+'</strong>'+answer.info;
}
function choose(i){
 if(pane.open||anim||resolved!==null)return;
 const s=scenes[id],answer=s.choices[i];
 if(!answer)return;
 q('#error').hidden=true;
 if(!answer.ok){
  controls.children[i].classList.add('wrong');
  if(!misses.has(i))mistakes++;
  misses.add(i);
  q('#error span').textContent=answer.info;
  q('#error').hidden=false;
  highlight(null);return
 }
 resolved=i;focusOrgans(i);
 for(const [j,el] of [...controls.children].entries()){el.disabled=true;el.classList.toggle('good',j===i);el.classList.remove('hot')}
 q('#lines').innerHTML=lines(i);
 const d=paths[i],path=map.querySelector('[data-line="'+i+'"] .path');
 const done=()=>{
  anim=0;place(endpoint(d));
  q('#chip').innerHTML=token(s.product);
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
function openDialog(html,close=true){
 q('#content').innerHTML=(close?'<button class="close" aria-label="Закрыть" data-close>×</button>':'')+html;
 pane.showModal();pane.scrollTop=0
}
function theory(){
 const s=scenes[id];
 openDialog('<h2>'+s.site+'</h2>'+s.lesson.map(p=>'<p>'+p+'</p>').join('')+
 '<label><input id="auto" type="checkbox" '+(auto?'checked':'')+'>Показывать теорию перед каждым шагом</label><button class="go" data-close>К заданию →</button>');
 q('#auto').onchange=e=>auto=e.target.checked
}
function enter(key,lesson=false){
 if(!Object.hasOwn(scenes,key))return;
 cancelAnimationFrame(anim);anim=0;
 if(pane.open)pane.close();
 const from=scenes[id].art;
 id=key;resolved=null;misses.clear();
 history.replaceState(null,'','#'+key);
 draw();
 window.scrollTo(0,0);
 if(!reduced.matches&&from!==scenes[key].art){
  q('#scene').animate([{opacity:.3,transform:'scale('+ (scenes[key].art==='body'?'1.07':'.94')+')'},{opacity:1,transform:'scale(1)'}],{duration:480,easing:'ease-out'})
 }
 if(lesson&&auto)theory();
}
function jump(){
 openDialog('<h2>Перейти к этапу</h2>'+jumpGroups.map(([name,keys])=>'<h3>'+name+'</h3><div class="items">'+keys.map(k=>'<button data-go="'+k+'" class="'+(k===id?'active':'')+'">'+(k==='brainGas'?'От мозга к лёгким':k==='cell-carbon'?'От мышцы к лёгким':scenes[k].site)+'</button>').join('')+'</div>').join(''))
}
function finish(){
 const s=scenes[id],result={'cell-carbon':'Мышца получила энергию',brainGas:'Нейрон получил энергию',liverRelease:'Печень пополнила запас глюкозы в крови',fatDrop:'Жир отложен в запас','cell-muscle-use':'Мышца использовала гликоген'}[id];
 const recap={'cell-carbon':'Глюкоза дала энергию для синтеза АТФ. Мышца использовала её при сокращении. Углерод окисленной глюкозы вышел с выдохом в составе CO₂.',brainGas:'В нейроне энергия АТФ поддерживает работу ионных насосов. Образовавшийся CO₂ выводится через лёгкие.'};
 openDialog('<h2>'+result+'</h2><p>'+(recap[id]||s.choices[resolved].info)+'</p><p>Пройдено этапов — '+(historySteps.length+1)+'. Ошибок — '+mistakes+'.</p><div class="finish"><button data-go="distribute">К развилке в печени</button><button data-go="st-mouth">Сначала</button></div>')
}
next.onclick=()=>{
 if(resolved===null||anim)return;
 const answer=scenes[id].choices[resolved];
 if(!answer.next){finish();return}
 historySteps.push({id,mistakes});enter(answer.next,true)
};
q('#back').onclick=()=>{const prev=historySteps.pop();if(prev){mistakes=prev.mistakes;enter(prev.id)}};
q('#jump').onclick=jump;q('#theory').onclick=theory;
q('#error button').onclick=()=>q('#error').hidden=true;
pane.onclick=e=>{
 const btn=e.target.closest('button');
 if(btn?.hasAttribute('data-close'))pane.close();
 if(btn?.dataset.go){historySteps=[];mistakes=0;enter(btn.dataset.go)}
 if(e.target===pane){const r=pane.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pane.close()}
};
const indexOf=el=>{const target=el?.closest('[data-choice],[data-pin],[data-target]');return target?Number(target.dataset.choice??target.dataset.pin??target.dataset.target):null};
q('#board').addEventListener('click',e=>{const i=indexOf(e.target);if(i!==null)choose(i)});
for(const type of ['pointerover','focusin'])q('#board').addEventListener(type,e=>highlight(indexOf(e.target)));
for(const type of ['pointerout','focusout'])q('#board').addEventListener(type,e=>{if(indexOf(e.target)!==null)highlight(null)});
document.addEventListener('keydown',e=>{
 if(pane.open||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
 if(/^[1-4]$/.test(e.key))choose(Number(e.key)-1);
 if(e.key==='Escape')q('#error').hidden=true
});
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
new ResizeObserver(buttons).observe(map);
narrow.onchange=()=>{cancelAnimationFrame(anim);anim=0;draw()};
draw();
if(!location.hash)theory();
