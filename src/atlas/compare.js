import {comparisons,sugarSource} from './comparisons.js';

// The overview owns this panel. Walkthroughs keep the original step narrative.
export function compareSites(view,site,context){
 const q=id=>view.getElementById(id);
 const canvas=view.querySelector('.canvas');
 const trails=[...view.querySelectorAll('[data-part] .trail')];
 const clear=()=>{
  canvas.style.removeProperty('--current');
  for(const trail of trails)trail.classList.remove('traced','faded');
 };
 clear();
 q('absorption')?.remove();
 q('vesselMarks')?.remove();
 canvas.classList.toggle('comparing',!!context);
 if(!context)return;

 const {sites,inspect,routeLayers}=context;
 const [title,summary,rows]=comparisons[site];
 const tabs=[...view.querySelectorAll('nav [data-route]')];
 const filter=tabs.find(tab=>tab.getAttribute('aria-pressed')==='true');
 const visible=tabs.filter(tab=>(!filter||filter===tab)&&rows[tab.dataset.route]);
 const block=document.createElement('section');
 block.id='absorption';
 block.dataset.site=site;
 block.setAttribute('aria-label',title);
 const picker=document.createElement('select');
 picker.id='sitePicker';
 picker.setAttribute('aria-label','Выбрать участок карты');
 for(const [key,name] of sites)picker.add(new Option(name,key,false,key===site));
 picker.onchange=()=>{
  inspect(picker.value);
  q('sitePicker').focus({preventScroll:true})
 };
 const place=q('lensPlace');
 place.innerHTML='<span>'+place.textContent+'</span><svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1L6 6 11 1" stroke="currentColor" fill="none" stroke-width="2"/></svg>';
 place.append(picker);

 const marks=document.createElementNS('http://www.w3.org/2000/svg','g');
 marks.id='vesselMarks';
 if(site==='bowel'){
  const paths=[['blood',-19,-38,-129,-81,'Кровь'],['lymph',1,40,138,74,'Лимфа']];
  for(const [kind,x,y,tx,ty,text] of paths){
   if(!visible.some(tab=>rows[tab.dataset.route][1]===text))continue;
   marks.insertAdjacentHTML('beforeend',`<g class="${kind}"><path d="M${x} ${y}L${tx*.73} ${ty+13}H${tx}" stroke="#06272e" stroke-width="8" fill="none"/><path d="M${x} ${y}L${tx*.73} ${ty+13}H${tx}" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="${x}" cy="${y}" r="8" fill="currentColor" stroke="#092327" stroke-width="3"/><text x="${tx}" y="${ty}" text-anchor="middle" fill="currentColor" font-size="26" font-weight="700">${text}</text></g>`)
  }
  q('loupe').append(marks)
 }

 const arrow='<svg viewBox="0 0 25 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 6H22M17 1L23 6 17 11"/></svg>';
 for(const tab of visible){
  const id=tab.dataset.route;
  const [middle,end]=rows[id];
  const button=document.createElement('button');
  button.setAttribute('aria-label',[tab.textContent.trim(),middle,end].join(' → '));
  button.dataset.food=id;
  button.style.setProperty('--food',tab.style.getPropertyValue('--tint'));
  const vessel=site==='bowel'?(id==='fat'?'lymph':'blood'):'';
  button.innerHTML=tab.querySelector('svg').outerHTML+'<strong>'+tab.textContent.trim()+'</strong>'+arrow+'<span>'+middle+'</span>'+arrow+'<span class="exit '+vessel+'">'+end+'</span>';
  button.onclick=()=>select(visible.length>1&&button.getAttribute('aria-pressed')==='true'?null:id);
  block.append(button)
 }
 canvas.append(block);
 const single=visible.length===1;
 function select(id){
  clear();
  for(const button of block.children)button.setAttribute('aria-pressed',String(button.dataset.food===id));
  for(const node of marks.children)node.style.opacity=!id||node.classList.contains(id==='fat'?'lymph':'blood')?1:.22;
  if(!id){
   q('title').textContent=title;
   q('info').textContent=visible.length===Object.keys(rows).length
    ?summary
    :'Выберите вещество под рисунком, чтобы увидеть его путь. Здесь показаны только открытые маршруты.';
   return
  }
  const tab=visible.find(t=>t.dataset.route===id);
  canvas.style.setProperty('--current',tab.style.getPropertyValue('--tint'));
  for(const trail of trails){
   const part=trail.closest('[data-part]').dataset.part;
   trail.classList.add(routeLayers.get(id).has(part)?'traced':'faded')
  }
  const explanation=rows[id][2];
  const source=['system','brain','neuron','muscleCell','mito','adipose','lungs'].includes(site)?sugarSource[id]:'';
  q('title').textContent=single?title:tab.textContent.trim()+' · '+q('lensTitle').textContent;
  q('info').textContent=[source,explanation].filter(Boolean).join(' ')
 }
 select(single?visible[0].dataset.route:null)
}
