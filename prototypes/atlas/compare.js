// Isolated demo, enabled only by node prototypes/atlas/build.mjs --compare.
function compareVillus(view,site){
 const q=id=>view.getElementById(id);
 const old=q('absorption');
 if(old){
  if(q('title').textContent===old.dataset.lastTitle){
   q('title').textContent=old.dataset.heading;
   q('info').textContent=old.dataset.info
  }
  old.remove()
 }
 q('vesselMarks')?.remove();
 const compare=site==='bowel'&&view.querySelector('.overview')!==null;
 const canvas=view.querySelector('.canvas');
 canvas.classList.toggle('comparing',compare);
 if(!compare)return;
 const items=[
  ['starch','Глюкоза','Ферменты расщепляют крахмал до глюкозы. Она входит в энтероцит через SGLT1 и выходит через GLUT2 к кровеносному капилляру.'],
  ['lactose','Глюкоза и галактоза','Лактаза расщепляет лактозу на глюкозу и галактозу. Обе входят через SGLT1 и выходят через GLUT2 в сторону крови.'],
  ['sucrose','Глюкоза и фруктоза','Сахараза расщепляет сахарозу. Глюкоза входит через SGLT1, фруктоза — через GLUT5. Обе выходят через GLUT2 в сторону крови.'],
  ['protein','Аминокислоты','Аминокислоты и короткие пептиды поступают в энтероцит. Большинство пептидов там расщепляется, и в кровь выходят аминокислоты.'],
  ['fat','Хиломикроны','Из длинноцепочечных жирных кислот и моноацилглицеролов клетка вновь собирает триглицериды. В составе хиломикронов они идут через лимфу в венозную кровь.']
 ];
 const ns='http://www.w3.org/2000/svg';
 const block=document.createElement('section');
 block.dataset.heading=q('title').textContent;block.dataset.info=q('info').textContent;
 block.id='absorption';block.setAttribute('aria-label','Пути всасывания веществ');
 const tabs=[...view.querySelectorAll('nav [data-route]')];
 const visible=items.filter(([id])=>tabs.some(tab=>tab.dataset.route===id));
 const marks=document.createElementNS(ns,'g');
 marks.id='vesselMarks';
 for(const [type,x,y,tx,ty,text] of [['blood',-19,-38,-129,-81,'Кровь'],['lymph',1,40,138,74,'Лимфа']]){
  marks.insertAdjacentHTML('beforeend',`<g class="${type}"><path d="M${x} ${y} L${tx*.73} ${ty+13} H${tx}" stroke="#06272e" stroke-width="8" fill="none"/><path d="M${x} ${y} L${tx*.73} ${ty+13} H${tx}" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="${x}" cy="${y}" r="8" stroke="#092327" stroke-width="3" fill="currentColor"/><text x="${tx}" y="${ty}" text-anchor="middle" fill="currentColor" font-size="26" font-weight="700">${text}</text></g>`)
 }
 q('loupe').append(marks);
 const line='<svg viewBox="0 0 25 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 6H22M17 1L23 6 17 11"/></svg>';
 block.innerHTML=visible.map(([id,product])=>{
  const tab=tabs.find(t=>t.dataset.route===id);
  const fat=id==='fat';
  return `<button data-food="${id}" style="--food:${tab.style.getPropertyValue('--tint')}" aria-pressed="false">
   ${tab.querySelector('svg').outerHTML}<strong>${tab.textContent.trim()}</strong>${line}<span>${product}</span>
   <span class="exit ${fat?'lymph':'blood'}">${line}${fat?'Лимфа':'Кровь'}</span>
  </button>`
 }).join('');
 canvas.append(block);
 q('lensPlace').textContent='Тонкая кишка';
 q('lensTitle').textContent='Ворсинка';
 const reset=()=>{
  q('title').textContent='Куда поступают вещества после всасывания?';
  q('info').textContent='Выберите строку, чтобы увидеть путь вещества. Красным отмечен кровеносный капилляр, зелёным — лимфатический.'
 };
 const buttons=[...block.querySelectorAll('button')];
 function select(id){
  const item=items.find(r=>r[0]===id);
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.food===id));
  for(const node of marks.children)node.style.opacity=!id||node.classList.contains(id==='fat'?'lymph':'blood')?1:.22;
  if(!item){reset();block.dataset.lastTitle=q('title').textContent;return}
  q('title').textContent=tabs.find(t=>t.dataset.route===id).textContent.trim()+(id==='fat'?' · Сначала в лимфу':' · В кровь через капилляр');
  block.dataset.lastTitle=q('title').textContent;
  q('info').textContent=item[2]
 }
 for(const button of buttons)button.onclick=()=>select(button.getAttribute('aria-pressed')==='true'?null:button.dataset.food);
 select(tabs.find(t=>t.getAttribute('aria-pressed')==='true')?.dataset.route);
}
