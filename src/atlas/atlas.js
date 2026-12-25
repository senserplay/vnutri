import {anatomy} from './anatomy.js';
// Shared renderer for the website and the single-file preview.
export function registerAtlas({assets,routes,css,unlocked=routes.map(r=>r.id),initialId,storage=null,startOverview=false,renderDetail}){
const available=routes.filter(r=>unlocked.includes(r.id));
const limited=available.length<routes.length;
const saveKey='nutrient-atlas-v1';
const color={starch:'#ffca69',lactose:'#86ddff',sucrose:'#ff9475',protein:'#d0b1ff',fat:'#93e8ac'};
const routeShapes={
 starch:'<path d="M5 18L13 11L21 18L28 10M13 11V4"/><circle cx="5" cy="18" r="3"/><circle cx="13" cy="11" r="3"/><circle cx="21" cy="18" r="3"/><circle cx="28" cy="10" r="3"/>',
 lactose:'<path d="M2 9l7-4 7 4v8l-7 4-7-4zM16 9l7-4 7 4v8l-7 4-7-4z"/>',
 sucrose:'<path d="M2 9l7-4 7 4v8l-7 4-7-4zM16 9l8-4 6 8-6 8-8-4z"/>',
 protein:'<path d="M3 16C6 3 19 2 19 14S5 21 12 12 30 3 29 18" stroke-width="3"/><circle cx="29" cy="18" r="2"/>',
 fat:'<path d="M6 4V22M6 5H17L21 8 28 5M6 13H18L22 16 28 13M6 21H28"/>'
};
const icons={play:'M8 5L19 12 8 19Z',pause:'M8 5V19M16 5V19',prev:'M15 5L8 12 15 19',next:'M9 5L16 12 9 19',undo:'M3 5V11H9M3 11A9 9 0 1 1 6 19',all:'M2 6L9 3 15 6 22 3V18L15 21 9 18 2 21ZM9 3V18M15 6V21',zoom:'M17 17L22 22M10 6V14M6 10H14M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10',fit:'M9 4V9H4M15 4V9H20M4 15H9V20M15 20V15H20'};
const icon=id=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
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
 starch:'Глюкоза питает мозг и мышцы, пополняет запас гликогена в печени и мышцах и участвует в сборке жира.',
 lactose:'Лактаза разделяет лактозу на глюкозу и галактозу. Обе входят через SGLT1, а в печени их пути расходятся.',
 sucrose:'Глюкоза входит в энтероцит через SGLT1, фруктоза — через GLUT5. У обоих сахаров общий выход через GLUT2.',
 protein:'В нашем примере из аминокислот мышечное волокно собирает белки или использует их углеродную часть для получения энергии. Избыток азота выводится с мочевиной.',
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
  const drawing=anatomy(assets,renderDetail,routeLayers);
  view.innerHTML=`<style>${css.replace(/@font-face\s*\{[^}]+\}/g,'')}</style>
   ${notices}
   <div class="frame">
    <header><h1>Итоговая карта</h1><nav aria-label="Вещество"><button id="allRoutes" hidden>Все</button>${tabs}</nav>
     <div class="actions"><button id="whole">${icon('all')} Вся карта</button><button id="zoom" aria-label="Увеличить" title="Увеличить">${icon('zoom')}</button><button id="reset" title="Начать заново" aria-label="Начать заново">${icon('undo')}</button></div>
    </header>
    <div class="field"><div id="viewport" tabindex="0" aria-label="Карта. При увеличении перемещайте её пальцем или мышью."><div class="canvas">${drawing.html}
      <svg id="leaders" aria-hidden="true"></svg>
      <div id="options" role="group" aria-label="Выберите продолжение на карте"></div></div>
     </div>
    </div>
    <footer><div id="story" aria-live="polite"><div class="heading"><span id="counter"></span><h2 id="title"></h2></div><p id="info"></p></div>
    <div class="controls">
    <div class="row"><button id="back" title="Предыдущий шаг" aria-label="Предыдущий шаг">${icon('prev')}</button>
    <button id="play" aria-label="Запустить" title="Автопоказ">${icon('play')}</button>
    <input id="seek" type="range" min="0" value="0" aria-label="Открытые шаги">
    <button id="next">Дальше ${icon('next')}</button><button id="finish">До выбора</button></div></div></footer>
   </div>`;
  this.drawing=drawing.init(view,()=>this.stop());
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
  q('whole').onclick=()=>{
   this.stop();
   if(renderDetail&&this.overview&&this.filter)return this.select(this.filter.id);
   this.overview=!this.overview;
   this.filter=this.overview&&available.length===1?available[0]:null;
   this.render()
  };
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
   if(e.target.closest('button,[data-inspect]')||e.pointerType!=='mouse'||e.button!==0)return;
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
  if(startOverview){this.overview=true;this.filter=available.length===1?available[0]:null;this.render()}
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
   // Previous saves started with a combined mouth / stomach / intestine step.
   const offset=route.steps.findIndex(step=>step.id===raw.path[0]);
   if(offset>0&&route.steps[0].id==='firstMouth'&&route.steps[offset].id.endsWith('-mouth')&&raw.index>=0){
    const prelude=route.steps.slice(0,offset).map(step=>step.id);
    raw.path=[...prelude,...raw.path];raw.opened=[...prelude,...raw.opened];raw.index+=offset
   }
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
 position(){this.drawing.layout()}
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
  q('whole').setAttribute('aria-pressed',full);
  q('whole').innerHTML=icon('all')+(full?'К маршруту':limited?'Обзор':'Вся карта');
  this.shadowRoot.querySelector('nav').setAttribute('aria-label',full?'Фильтр карты по веществу':'Выберите вещество');
  q('counter').textContent=full?'':r.name+'  ·  '+(this.fork?'Выбор пути':'Шаг '+(this.index+1));
  q('title').textContent=full?(selected?.name||(limited?'Открытые маршруты':'Пять веществ на одной карте')):stage.title;
  q('info').textContent=full?(selected?summaries[selected.id]:'Нажмите на орган, чтобы рассмотреть его справа. Стрелки под увеличением переключают открытые фрагменты.'):stage.info;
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
  this.choices();
  this.drawing.update(full?filterLayers:shown,stage,full,Boolean(this.fork&&!full));
 }
}
customElements.define('nutrient-atlas',NutrientAtlas);
}
