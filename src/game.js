import {mountExpedition} from './expedition/view.js';
import {stepRange} from './expedition/routes.js';
import {termHelp} from './terms.js';
import {navigation,brand} from './navigation.js';
import {renderQuestMap,mapActions,getTokenPosition,renderFormGlyph} from './quest-map.js';
import {introductions,lessons} from './quest-theory.js';
import {campaigns} from './quest-data.js';
import {cellSceneIds} from './cell-journey.js';
import {questCampaign,questLength,isClassicFinish,continueClassic,createQuest,chooseAction,advanceQuest,loadQuest,saveQuest,questSummary,reviewQuest} from './quest-engine.js';
import {getCellFate} from './metabolism.js';
const $=s=>document.querySelector(s);
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storage;try{storage=localStorage}catch{storage=null}
let toast=null, listOpen=false;
const compactMap=matchMedia('(max-width:760px)');
compactMap.addEventListener('change',()=>{
 if(mode!=='play'||$('#quest-dialog')?.open)return;
 listOpen=false;render();
});

function practiceUrl(){
 const params=new URLSearchParams({mode:'lab',view:'build',route:quest.campaignId});
 if(getCellFate(quest.campaignId,quest.ending?.id))params.set('branch',quest.ending.id);
 return '?'+params.toString();
}
function answerList(){
 if(!listOpen || quest.status!=='playing' || reviewIndex!==null || learning())return '';
 const kinds={transform:'На месте',travel:'Переход',membrane:'Через мембрану'};
 return `<section class="q-answer-list" id="answer-list" aria-label="Варианты ответа">${mapActions(scene(),landmarks).map(({index,choice,kind})=>
  `<button class="qmap-choice ${choice.id===quest.feedback?.choiceId?'qmap-tried':''}" data-quick="${escape(choice.id)}"><span class="qmap-choice-key">${index+1}</span><span class="qmap-choice-label"><small>${kinds[kind]}</small><strong>${escape(choice.label)}</strong></span></button>`).join('')}</section>`;
}
function closeError(){
 const button=choiceButton(quest.feedback?.choiceId);
 toast=null;
 $('.q-error-toast')?.remove();
 button?.focus({preventScroll:true});
 button?.scrollIntoView({block:'nearest'});
}
function choiceButton(id){
 return id && $(`[data-${listOpen?'quick':'choice'}="${CSS.escape(id)}"]`);
}
// Put the message in the document, never over a target. Prefer a free
// part of the current view, moving with the map as the user scrolls.
function displayError(){
 const box=$('.q-error-toast'), board=$('.q-game-board');
 if(!box||!board)return;
 const chosen=choiceButton(quest.feedback?.choiceId);
 const holder=listOpen?$('.q-answer-list'):chosen?.closest('.qmap-reaction-tools')||$('.q-compact-actions')||$('.qmap-canvas');
 holder?.before(box);
 if(!listOpen && holder){
  box.classList.add('q-error-float');
  const r=board.getBoundingClientRect(), left=box.getBoundingClientRect().left;
  const h=box.offsetHeight, right=left+box.offsetWidth;
  const avoid=[...board.querySelectorAll('[data-choice],.q-traveler,.q-answer-toggle')].map(e=>e.getBoundingClientRect()).filter(b=>b.right>left&&b.left<right);
  const ceiling=Math.max(8,($('.q-history-controls')?.getBoundingClientRect().bottom||0)+4,r.top+4),bottom=Math.min(innerHeight-8,r.bottom-4);
  const y=[...avoid.map(b=>b.top-h-10),ceiling,...avoid.map(b=>b.bottom+10)].find(t=>t>=ceiling&&t+h<=bottom&&avoid.every(b=>t+h<=b.top-4||t>=b.bottom+4));
  if(y!==undefined)box.style.top=(y-r.top)+'px';else box.classList.remove('q-error-float');
 }
 box.querySelector('button').focus({preventScroll:true});
 box.scrollIntoView({block:'nearest'});
}
function toggleAnswers(){
 listOpen=!listOpen;toast=null;render();
 const toggle=$('.q-answer-toggle');
 toggle?.focus({preventScroll:true});
 if(listOpen)$('.q-answer-list')?.scrollIntoView({block:'nearest'});
}

let quest=loadQuest(storage), selected=quest?.campaignId||'starch', mode='menu', hint=false, sound=false, travel=false, drag=false;
const landmarks={mouth:{x:54,y:9,name:'Рот и пищевод'},stomach:{x:69,y:29,name:'Желудок'},intestine:{x:44,y:60,name:'Тонкая кишка'},enterocyte:{x:65,y:77,name:'Энтероцит'},blood:{x:78,y:60,name:'Кровь'},liver:{x:24,y:40,name:'Печень'},lymph:{x:81,y:77,name:'Лимфа'},cell:{x:91,y:88,name:'Клетка ткани'}};
const campaign=()=>{
 const base=campaigns.find(c=>c.id===(mode==='menu'?selected:quest?.campaignId))||campaigns[0];
 return mode==='menu'?base:questCampaign(base,quest);
};
let reviewIndex=null;
const displayedQuest=()=>reviewIndex===null?quest:(reviewQuest(quest,campaign(),reviewIndex)||quest);
const scene=()=>campaign().scenes[displayedQuest()?.index||0];
let activeBoard,autoTheory=true;
try{autoTheory=storage?.getItem('nutrient-auto-theory')!=='off'}catch{}
let theoryRead=new Set(),reviewTheory=false;
try{const saved=JSON.parse(storage?.getItem('nutrient-theory-v1')||'[]');if(Array.isArray(saved))theoryRead=new Set(saved.filter(x=>typeof x==='string'))}catch{}
function markRead(id){theoryRead.add(id);try{storage?.setItem('nutrient-theory-v1',JSON.stringify([...theoryRead]))}catch{}}
const learning=()=>reviewTheory||((quest.version!==2||autoTheory)&&reviewIndex===null&&quest.status==='playing'&&!theoryRead.has(scene().id));
function lessonBody(data){
 if(!data.chain.length)return `<div class="q-lesson-prose">${data.paragraphs.map(p=>`<p>${escape(p)}</p>`).join('')}</div>${termHelp(data.paragraphs)}`;
 return `<div class="q-lesson-prose">${data.paragraphs.map(p=>`<p>${escape(p)}</p>`).join('')}</div><ol class="q-lesson-chain">${data.chain.map(p=>`<li>${escape(p)}</li>`).join('')}</ol>${termHelp([...data.paragraphs,...data.chain])}<details class="q-glossary"><summary>Слова, которые пригодятся</summary><dl>${data.terms.map(t=>`<div><dt>${escape(t.term)}</dt><dd>${escape(t.definition)}</dd></div>`).join('')}</dl></details>`}
function briefing(){const data=introductions[campaign().id];return `<main id="main" class="q-briefing"><div class="q-briefing-art"><img src="assets/game-world-v2.webp" alt="Карта предстоящего путешествия"></div><article class="q-briefing-copy"><p class="q-location">Перед экспедицией · ${escape(campaign().name)}</p><h1 id="scene-title" tabindex="-1">${escape(data.title)}</h1><p class="q-lesson-lead">Пищеварение → Всасывание → Транспорт → Работа клетки</p>${lessonBody(data)}<div class="q-learning-actions">${action('Отправиться в путь','ready-intro','q-start')}${action('К выбору вещества','menu','q-text-button')}</div><p class="q-science-note">Перед каждым испытанием будет короткое объяснение. Его можно перечитать без потери очков.</p></article></main>`}
function theoryView(){const data=scene().lesson||lessons[scene().id];return `<section class="q-theory" aria-labelledby="theory-title"><div class="q-location"><span>${quest.version===2?(scene().art==='body'?'Путь по телу':'Крупный план'):scene().cellStep?'Клеточный финал · '+scene().cellStep+'/3':escape(landmarks[scene().location].name)+' · сначала разберёмся'}</span><span>Этап ${displayedQuest().index+1}${quest.version===2?'':' / '+questLength(campaign(),quest)}</span></div><h2 id="theory-title" class="q-scene-title" tabindex="-1">${escape(data.title)}</h2>${lessonBody(data)}${quest.version===2?`<label class="lesson-toggle"><input type="checkbox" id="auto-theory" ${autoTheory?'checked':''}>Показывать теорию перед каждым шагом</label>`:''}<div class="q-learning-actions">${action(reviewTheory?'Вернуться к испытанию':'Понятно, попробую','ready-scene','q-next')}</div></section>`}
function cargoKind(){const f=quest?.form||'';if(/хиломикрон/i.test(f))return 'chylomicron';if(/аминокислот/i.test(f))return 'amino';if(/гликоген/i.test(f))return 'glycogen';if(/глюкоз|моносахарид/i.test(f))return 'glucose';return campaign().id}

const symbol=(kind='starch',size=32)=>`<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${kind==='chylomicron'?'<circle cx="24" cy="24" r="18"/><circle cx="19" cy="19" r="4"/><circle cx="30" cy="22" r="4"/><circle cx="23" cy="31" r="4"/>':kind==='amino'?'<circle cx="13" cy="16" r="6"/><circle cx="34" cy="17" r="5"/><circle cx="23" cy="35" r="6"/>':kind==='glycogen'?'<path d="M7 24h34M15 24V12h12M25 24v13h13"/><circle cx="7" cy="24" r="3"/><circle cx="27" cy="12" r="3"/><circle cx="38" cy="37" r="3"/><circle cx="41" cy="24" r="3"/>':kind==='fat'?'<path d="M10 10v28M10 12h23M10 24h28M10 36h21"/><circle cx="35" cy="12" r="4" fill="currentColor"/><circle cx="38" cy="24" r="4" fill="currentColor"/><circle cx="33" cy="36" r="4" fill="currentColor"/>':kind==='protein'?'<path d="m6 31 11-16 11 16 13-16"/><circle cx="6" cy="31" r="4"/><circle cx="17" cy="15" r="4"/><circle cx="28" cy="31" r="4"/><circle cx="41" cy="15" r="4"/>':kind==='glucose'?'<path d="m24 7 15 9v17l-15 8-15-8V16z"/>':'<path d="m15 7 10 6v12l-10 6-10-6V13zm10 18 10-6 10 6v12l-10 6-10-6z"/>'}</g></svg>`;
const icon=(type)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{sound:'m4 9 5 0 5-4v14l-5-4H4zM18 8a7 7 0 0 1 0 8',help:'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17h.01',book:'M12 5v15M3 4c4-1 6 0 9 1 3-1 5-2 9-1v15c-4-1-6 0-9 1-3-1-5-2-9-1z',check:'m5 12 4 4 10-10',close:'m6 6 12 12M18 6 6 18',menu:'M4 6h16M4 12h16M4 18h16',restart:'M3 10a9 9 0 1 1 2 9M3 4v6h6'}[type]||'M5 12h14'}"/></svg>`;
function action(text,name,cls='q-button',attrs=''){return `<button class="${cls}" data-action="${name}" ${attrs}>${text}</button>`}
function persist(){return saveQuest(storage,quest)}
function topbar(){return `<header class="q-topbar"><button class="q-brand" data-action="menu" aria-label="В главное меню">${brand()}</button><div class="q-top-actions">${action(icon('sound'),'sound',`q-icon-button ${sound?'active':''}`,`aria-label="${sound?'Выключить':'Включить'} звук" aria-pressed="${sound}"`)}${action(icon('help'),'help','q-icon-button','aria-label="Как играть"')}${mode!=='menu'?action(icon('book')+' Журнал','journal','q-top-link'):''}</div></header>`}
function menuActions(saved,c){
 const active=campaigns.find(x=>x.id===quest.campaignId);
 const resumeFirst=saved&&selected===active.id;
 const startLabel=resumeFirst?'Начать заново':selected==='starch'?'Начать с крахмала':'Начать: '+escape(c.name);
 const startButton=action(startLabel,'start',resumeFirst?'q-continue':'q-start');
 if(!saved)return startButton;
 const resumeLabel=quest.status==='complete'?'Итог: '+escape(active.name):'Продолжить: '+escape(active.name)+' · '+'шаг '+(quest.index+1);
 const resumeButton=action(resumeLabel,'continue',resumeFirst?'q-start':'q-continue');
 return resumeFirst?resumeButton+startButton:startButton+resumeButton;
}
function menu(){const c=campaign();const saved=theoryRead.has('started:'+quest.campaignId)||quest?.attempts?.length||quest?.index>0||quest?.status==='resolved';return `<main class="q-intro" id="main"><div class="q-intro-art"><img src="assets/game-world-v2.webp" alt="Рисованная условная карта пищеварительной системы" fetchpriority="high"></div><div class="q-intro-content"><h1>ВНУТРИ</h1><p class="q-intro-subtitle">Большой путь<br>маленького вещества.</p><p class="q-intro-description">Проведите питательное вещество от еды до работы в клетке.</p><div class="q-intro-missions" aria-label="Выбор экспедиции">${campaigns.map((x,i)=>`<button class="q-campaign ${selected===x.id?'active':''}" data-campaign="${x.id}" aria-pressed="${selected===x.id}"><span class="q-campaign-symbol">${symbol(x.id,25)}</span><span class="q-campaign-name">${escape(x.name)}</span></button>`).join('')}</div><p class="q-study-path" aria-label="Порядок занятий">Экспедиция <span>→</span> Практикум <span>→</span> Проверка знаний <span>→</span> Итоговая карта</p><div class="q-intro-actions">${menuActions(saved,c)}</div><div class="q-mission-brief"><strong>${escape(c.subtitle)}</strong><p>${escape(c.description)}</p><span>Этапов — ${stepRange(c.id)} · самостоятельный темп</span></div></div><div class="q-art-caption"><span>Карта внутреннего мира</span><small>Условная игровая схема · не анатомический масштаб</small></div></main>`}
function rail(){const c=campaign();return `<aside class="q-rail"><div class="q-rail-title">Ваша экспедиция</div><div class="q-current-campaign">${symbol(c.id,30)}<h2>${escape(c.name)}</h2></div><ol class="q-stops">${Array.from({length:questLength(c,quest)},(_,i)=>c.scenes[i]).map((s,i)=>`<li class="${i===(reviewIndex??quest.index)?'current':i<quest.index||quest.completed.includes(s?.id)?'visited':''}"><button data-scene="${i}" ${i>quest.index?'disabled':''}><span class="q-stop-marker">${i<quest.index||quest.completed.includes(s?.id)?icon('check'):i+1}</span><span>${i>quest.index?'Неизведанный участок':escape(s.title)}</span></button></li>`).join('')}</ol><div class="q-rail-bottom"><p>Фишка обозначает порцию вещества. Её состав меняется по пути.</p>${action('Другая экспедиция','menu','q-text-button')}</div></aside>`}
function board(){return renderQuestMap({compact:compactMap.matches,answerList:answerList(),campaign:campaign(),quest:displayedQuest(),review:reviewIndex!==null,learning:learning(),landmarks,symbol,escape})}
function sceneHelp(){
 const s=scene();
 return termHelp([s.challenge,s.narrative,...s.choices.map(c=>c.label),toast||'',hint?s.hint:'']);
}
function historyControls(){const index=reviewIndex??quest.index;if(!index&&reviewIndex===null)return '';return `<nav class="q-history-controls" aria-label="Просмотр пройденных шагов">${index>0?action('← Предыдущий шаг','previous-step','q-text-button','title="Посмотреть пройденный шаг без изменения результата"'):''}${reviewIndex===null&&quest.status==='playing'?sceneHelp():''}${reviewIndex!==null?`<span>Просмотр ${index+1}/${campaign().scenes.length}</span>${action(quest.status==='complete'?'К результату':'К текущему шагу','return-current','q-continue')}`:''}</nav>`}
function consoleView(){const s=scene();return `<section class="q-console q-console-compact" aria-label="Пояснение к этапу"><h2 class="q-scene-title" id="scene-title" tabindex="-1">${escape(s.title)}</h2><p class="q-narrative">${escape(s.narrative)}</p><div class="q-console-tools">${action('Теория этого этапа','review-theory','q-text-button q-theory-link')}${reviewIndex===null&&quest.status==='playing'?action(hint?'Скрыть подсказку':'Нужна подсказка?','hint','q-text-button'):''}</div>${hint&&reviewIndex===null?`<p class="q-hint">${escape(s.hint||hintText(s))}</p>`:''}</section>`}
function fateView(){const fate=getCellFate(campaign().id,quest.ending?.id);if(!fate)return '';const list=fate.flow==='parallel'?'ul':'ol';return `<section class="q-cell-fate" aria-label="Судьба вещества"><h2>${escape(fate.title)}</h2><p>${escape(fate.cell)}</p><${list} class="q-fate-${fate.flow}">${fate.steps.map(step=>`<li><strong>${escape(step.title)}</strong><span>${escape(step.text)}</span></li>`).join('')}</${list}><p class="q-science-note">${escape(fate.note)}</p>${termHelp([fate.title,fate.cell,...fate.steps.map(step=>step.text),fate.note])}<a href="?mode=lab&view=learn#cell-fates">Что ещё образуется в клетке</a></section>`}
function hintText(s){return {mouth:'Подумайте, какой фермент действует во рту и на какое вещество. Не все питательные вещества начинают перевариваться здесь.',stomach:'Кислая среда помогает одним процессам и подавляет другие. Пепсин действует на белки, а не на крахмал.',intestine:'Пищеварительные ферменты расщепляют вещества в просвете и на щёточной кайме. Перенос через мембрану — следующий процесс.',enterocyte:'Сначала проверьте форму груза, затем переносчик. Глюкоза и галактоза используют SGLT1, фруктоза — GLUT5. Жиры здесь переупаковываются.',blood:'У водорастворимых продуктов кишечный кровоток сначала проходит печень. Длинноцепочечные жиры приходят в кровь через лимфу.',liver:'Печень может использовать или запасать часть глюкозы. Остальная часть продолжает движение к тканям.',lymph:'Хиломикрон — транспортная частица. Через лимфатические сосуды и грудной проток он поступает в кровь.',cell:'Пищеварение уже закончено. Клетка может получать энергию, синтезировать молекулы или делать запасы.'}[s.location]}
function complete(){const c=campaign(),sum=questSummary(quest,c);return `<main class="q-complete" id="main"><div class="q-complete-art"><img src="assets/game-world-v2.webp" alt="Клетки — конечный пункт экспедиции"></div><div class="q-complete-content"><div class="q-finish-symbol">${symbol(c.id,64)}</div><p class="q-finish-label">Экспедиция завершена</p><h1 tabindex="-1">${escape(sum.title||c.finale.title)}</h1><div class="q-finish-actions q-primary-next">${isClassicFinish(quest)?action('Пройти клеточный финал · 3 шага','continue-cell','q-start'):''}<a href="${practiceUrl()}" class="q-start">Далее: собрать маршрут</a></div><p class="q-finish-text">${escape(sum.text||c.finale.text)}</p>${termHelp(sum.text||c.finale.text)}<div class="q-final-stats"><div><strong>${quest.score}</strong><span>очков пути</span></div><div><strong>${quest.completed.length}/${c.scenes.length}</strong><span>испытаний пройдено</span></div><div><strong>${quest.mistakes}</strong><span>ошибок разобрано</span></div></div><div class="q-final-cargo"><span>Ваш результат</span><strong>${escape(isClassicFinish(quest)?sum.title:quest.form)}</strong></div>${fateView()}${quest.mistakes?`<details class="q-review-errors"><summary>Что стоит повторить</summary>${errorReview()}</details>`:'<p class="q-clean-run">Вы прошли все препятствия с первой попытки.</p>'}<div class="q-finish-actions"><a class="q-continue" href="?mode=atlas&amp;route=${c.id}">Итоговая карта · ${escape(c.name)}</a>${action('Посмотреть пройденные шаги','last-step','q-continue')}${action('Выбрать другую экспедицию','other','q-continue')}${action('Пройти другим путём','restart','q-continue')}</div><p class="q-science-note">Очки — игровая обратная связь, а не физиологические показатели. Разные порции вещества могут идти разными путями.</p></div></main>`}
function errorReview(){const c=campaign();return quest.attempts.filter(a=>!a.correct).map(a=>{const s=c.scenes.find(x=>x.id===a.sceneId),ch=s?.choices.find(x=>x.id===a.choiceId);return `<p><strong>${escape(s?.title)}</strong><br>${escape(ch?.feedback)}</p>`}).join('')}
function layoutMapChoices(){
 const canvas=$('.qmap-canvas');if(!canvas)return;const cr=canvas.getBoundingClientRect(),els=[...canvas.querySelectorAll('.qmap-move,.qmap-move-group')];
 const obstacles=[...canvas.querySelectorAll('.q-traveler,.qmap-zone,.qs-boundary,.q-score,.qmap-organ-label,.qmap-secretion span')].map(el=>{const r=el.getBoundingClientRect();return {x:r.left-cr.left-6,y:r.top-cr.top-6,w:r.width+12,h:r.height+12,weight:el.matches('.q-traveler')?100:2}});
 // Keep the painted nucleus clear as well as its caption.
 if(canvas.querySelector('.qmap-absorption'))obstacles.push({x:cr.width*.435,y:cr.height*.59,w:cr.width*.17,h:cr.height*.26,weight:1});
 // Try progressively longer leader lines. Keeping all candidates within the
 // surface avoids trading one type of overlap for a clipped action.
 const candidates=els.map(el=>{
  const x=parseFloat(el.style.getPropertyValue('--x'))*cr.width/100;
  const y=parseFloat(el.style.getPropertyValue('--y'))*cr.height/100;
  const w=el.offsetWidth,h=el.offsetHeight,out=[];
  const preferLeft=x>=cr.width/2;
  for(const left of [preferLeft,!preferLeft]){
   const bx=left?x-w+22:x-22;
   if(bx<3||bx+w>cr.width-3)continue;
   for(const offset of [0,36,56,80,108,140,176]){
    for(const side of offset?['above','below']:['center']){
     const by=side==='center'?y-h/2:side==='above'?y-h-offset:y+offset;
     if(by<4||by+h>cr.height-5)continue;
     const c={left,side,x:bx,y:by,w,h,dx:bx-x,dy:by-y,offset,cost:offset+(left===preferLeft?0:12)};
     for(const p of obstacles)c.cost+=intersection(c,p)*p.weight;
     out.push(c);
    }
   }
  }
  return out.sort((a,b)=>a.cost-b.cost);
 });
 function intersection(a,b,padding=0){
  const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)+padding;
  const h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)+padding;
  return Math.max(w,0)*Math.max(h,0);
 }
 let best=null;
 function visit(i,chosen,cost){
  if(best&&cost>=best.cost)return;
  if(i===els.length){best={chosen,cost};return}
  for(const c of candidates[i]){
   if(best&&cost+c.cost>=best.cost)break;
   const overlap=chosen.reduce((n,p)=>n+intersection(c,p,5),0);
   visit(i+1,[...chosen,c],cost+c.cost+overlap*100);
  }
 }
 visit(0,[],0);
 best?.chosen.forEach((c,i)=>{
  const el=els[i];
  el.dataset.placement=c.side;
  el.classList.toggle('qmap-left',c.left);
  el.classList.toggle('qmap-right',!c.left);
  el.style.setProperty('--leader-length',Math.max(0,c.offset-12)+'px');
  el.style.setProperty('transform',`translate(${c.dx}px,${c.dy}px)`,'important');
 });
}
window.addEventListener('resize',()=>requestAnimationFrame(()=>{
 layoutMapChoices();
 if(toast){$('.q-error-toast')?.classList.remove('q-error-float');}
}));
function submitExpedition(id){
 if(reviewIndex!==null||learning()||quest.status!=='playing')return;
 const updated=chooseAction(quest,campaign(),id);
 if(updated===quest)return;
 quest=updated;
 $('#q-save-status').textContent=persist()?'Путь сохранён':'Игра на вашем устройстве';
 playNote(quest.feedback.correct);
 return quest;
}
function render(focus=false){
 activeBoard?.destroy();
 activeBoard=null;
 // A refresh in an active journey should reopen that journey. The bare URL stays a menu.
 const url=new URL(location.href);
 if(mode!=='menu')url.searchParams.delete('campaign');
 else if(url.searchParams.has('campaign'))url.searchParams.set('campaign',selected);
 if(mode==='play')url.searchParams.set('resume','1');
 else url.searchParams.delete('resume');
 if(url.href!==location.href)history.replaceState(history.state,'',url);
 if(mode!=='play'||reviewIndex!==null||quest.status!=='playing'||learning()){listOpen=false;toast=null}
 document.body.classList.add('quest-mode');const active=document.activeElement;const actionName=active?.dataset?.action,choiceId=active?.dataset?.choice;$('#app').innerHTML=`<div id="quest-app" class="q-shell">${topbar()}${navigation('game',mode==='menu'?'?mode=lab&view=build':practiceUrl())}${toast?`<aside class="q-error-toast" role="alert"><button data-action="close-error" aria-label="Закрыть объяснение">×</button><strong>Этот ход не сработал</strong><p>${escape(toast)}</p></aside>`:''}${mode==='menu'?menu():mode==='briefing'?briefing():quest.status==='complete'&&reviewIndex===null?complete():quest.version===2?'<main id="main" class="expedition"></main>':`<div class="q-layout">${rail()}<main class="q-main" id="main">${historyControls()}${board()}${consoleView()}</main></div>`}<footer class="q-bottom-nav"><span>Научный квест для старших классов</span><a href="${practiceUrl()}">После экспедиции — собрать маршрут</a><span id="q-save-status">${quest&&persist()?'Путь сохранён':'Игра на вашем устройстве'}</span></footer>${mode==='play'&&(quest.status!=='complete'||reviewIndex!==null)&&learning()?`<dialog id="theory-dialog" class="q-theory-modal" aria-labelledby="theory-title"><button class="q-theory-close" data-action="ready-scene" aria-label="Закрыть теорию и перейти к карте">${icon('close')}</button>${theoryView()}</dialog>`:''}<dialog class="q-modal" id="quest-dialog" aria-labelledby="dialog-title"><div id="dialog-content"></div><form method="dialog"><button class="q-next">Продолжить</button></form></dialog></div>`;
 const host=$('.expedition');
 if(host){
  activeBoard=mountExpedition(host,{quest:displayedQuest(),scene:scene(),name:campaign().name,review:reviewIndex!==null,submit:submitExpedition});
  if(focus){
   window.scrollTo(0,0);
   host.querySelector('h1').focus({preventScroll:true});
  }
 }
 layoutMapChoices();if(focus){$('#scene-title')?.focus({preventScroll:true})}else if(choiceId)$(`[data-choice="${CSS.escape(choiceId)}"]`)?.focus({preventScroll:true});else if(actionName)$(`[data-action="${actionName}"]`)?.focus({preventScroll:true});const lessonDialog=$('#theory-dialog');if(lessonDialog){lessonDialog.addEventListener('cancel',e=>{e.preventDefault();dismissTheory()});lessonDialog.showModal();$('#theory-title')?.focus({preventScroll:true})}
 if(toast)displayError();
 if(focus && $('.q-game-board')&&!lessonDialog && !$('.qmap-resolved'))($('.q-history-controls')||$('.q-game-board')).scrollIntoView({block:'start'});
 if(focus && $('.q-complete h1')){window.scrollTo(0,0);$('.q-complete h1').focus({preventScroll:true})}
}
function showDialog(html){$('#dialog-content').innerHTML=html;$('#dialog-content h2')?.setAttribute('id','dialog-title');$('#quest-dialog').showModal()}
function showJournal(){showDialog(`<h2>Журнал экспедиции</h2><p>Ваш путь: ${escape(campaign().name)}. Каждое решение ниже — пройденное испытание.</p><ol class="q-journal-list">${campaign().scenes.slice(0,quest.index+(['resolved','complete'].includes(quest.status)?1:0)).map((s,i)=>{const a=quest.attempts.find(a=>a.sceneId===s.id&&a.correct);const choice=s.choices.find(x=>x.id===a?.choiceId);return `<li>${quest.version===2?`<button class="q-text-button" data-scene="${i}">${escape(s.title)} ↗</button>`:`<strong>${escape(s.title)}</strong>`}<p>${escape(choice?.feedback||s.success)}</p><span>${escape(choice?.resultForm||s.resultForm)}</span></li>`}).join('')||'<li>Первое испытание ещё впереди.</li>'}</ol>${quest.mistakes?'<h3>Разобранные ошибки</h3>'+errorReview():''}`)}
let audioContext;function playNote(correct=true){if(!sound)return;try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();audioContext.resume();const t=audioContext.currentTime;for(let i=0;i<(correct?2:1);i++){const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type='sine';osc.frequency.value=correct?(i?660:440):180;gain.gain.setValueAtTime(.045,t+i*.09);gain.gain.exponentialRampToValueAtTime(.001,t+i*.09+.18);osc.connect(gain).connect(audioContext.destination);osc.start(t+i*.09);osc.stop(t+i*.09+.2)}}catch{}}
function tokenSnapshot(){return {...getTokenPosition(campaign(),quest,landmarks),width:$('.qmap-canvas')?.clientWidth||0,height:$('.qmap-canvas')?.clientHeight||0,surface:$('.q-game-board')?.dataset.surface}}
let motionVersion=0;
function animateToken(old){const token=$('.q-traveler'),board=$('.qmap-canvas');const now=getTokenPosition(campaign(),quest,landmarks);const version=++motionVersion;travel=false;if(!token||!board||old.surface!==$('.q-game-board')?.dataset.surface||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const height=board.clientHeight;const dx=(old.x*(old.width||board.clientWidth)-now.x*board.clientWidth)/100,dy=(old.y*(old.height||height)-now.y*height)/100;if(Math.abs(dx)+Math.abs(dy)<1)return;travel=true;const frames=old.route?old.route.map(p=>({transform:`translate(calc(-50% + ${(p.x-now.x)*board.clientWidth/100}px),calc(-50% + ${(p.y-now.y)*height/100}px))`})):[{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`},{transform:'translate(-50%,-50%)'}];token.animate(frames,{duration:700,easing:'cubic-bezier(.22,1,.36,1)'}).finished.catch(()=>{}).finally(()=>{if(version===motionVersion)travel=false})}
function dismissTheory(){
 const toggle=$('#auto-theory');
 if(toggle){
  autoTheory=toggle.checked;
  try{storage?.setItem('nutrient-auto-theory',autoTheory?'on':'off')}catch{}
 }
 const reviewing=reviewTheory;if(reviewIndex===null)markRead(scene().id);reviewTheory=false;
 if(activeBoard){
  $('#theory-dialog').close();
  $('#theory-dialog').remove();
  (reviewing?$('#theory'):$('.expedition h1')).focus({preventScroll:true});
  return;
 }
 render();const target=reviewing?$('.q-theory-link'):($('[data-choice]')||$('.q-theory-link'));target?.focus({preventScroll:true});if(!reviewing)($('.q-history-controls')||$('.q-game-board'))?.scrollIntoView({block:'start'})}
function choose(id){if(mode!=='play'||reviewIndex!==null||quest.status!=='playing'||travel||learning())return;const old=tokenSnapshot();const path=$(`.qmap-option-path[data-choice-id="${CSS.escape(id)}"]`);if(path&&path.dataset.link!=='action'&&$(`[data-choice="${CSS.escape(id)}"]`)?.dataset.actionKind!=='transform'){const length=path.getTotalLength();old.route=Array.from({length:31},(_,i)=>{const p=path.getPointAtLength(length*i/30);return {x:p.x/10,y:p.y/6}})}quest=chooseAction(quest,campaign(),id);toast=quest.feedback&&!quest.feedback.correct?quest.feedback.text:null;hint=false;playNote(quest.feedback?.correct);render();if(quest.feedback?.correct)animateToken(old);if(quest.status==='resolved'){
 const next=$('[data-action="next"]');
 next?.focus({preventScroll:true});
 const outcome=$('.qmap-outcome');
 if(outcome && outcome.offsetHeight<=innerHeight-16)outcome.scrollIntoView({block:'nearest'});
 else next?.scrollIntoView({block:'nearest'});
}}
function openReview(index){if(!reviewQuest(quest,campaign(),index)){if(index===quest.index){reviewIndex=null;render(true)}return;}reviewIndex=index;reviewTheory=false;hint=false;toast=null;travel=false;render(true);$('.q-history-controls')?.scrollIntoView({block:'start'});}
function start(id){reviewIndex=null;toast=null;quest=createQuest(id,2);theoryRead.clear();selected=id;mode='briefing';hint=false;reviewTheory=false;markRead('started:'+id);render(true);window.scrollTo(0,0)}
document.addEventListener('click',event=>{const el=event.target.closest('button');if(!el)return;if(el.dataset.campaign){selected=el.dataset.campaign;render();$(`[data-campaign="${selected}"]`)?.focus({preventScroll:true});return}if(el.dataset.quick){choose(el.dataset.quick);return}
 if(el.dataset.choice||el.dataset.mapChoice){listOpen=false;choose(el.dataset.choice||el.dataset.mapChoice);return}if(el.dataset.node){const point=landmarks[el.dataset.node];const encountered=campaign().scenes.filter((s,i)=>s.location===el.dataset.node&&i<=quest.index);showDialog(`<h2>${point.name}</h2>${encountered.length?encountered.map(s=>`<p><strong>${escape(s.title)}</strong><br>${escape(s.narrative)}</p>`).join(''):'<p>Этот участок ещё впереди. Сначала решите текущее испытание, чтобы открыть путь.</p>'}`);return}if(el.dataset.scene!==undefined){$('#quest-dialog')?.close();openReview(Number(el.dataset.scene));return}switch(el.dataset.action){case 'continue-cell':
 if(isClassicFinish(quest)&&reviewIndex===null){
  for(const id of cellSceneIds)theoryRead.delete(id);
  quest=continueClassic(quest);render(true);
 }
 break;
case 'previous-step':openReview((reviewIndex??quest.index)-1);break;case 'last-step':openReview(quest.index);break;case 'return-current':reviewIndex=null;reviewTheory=false;hint=false;render(true);break;case 'close-error':closeError();break;case 'answers':toggleAnswers();break;case 'start':toast=null;if(quest&&quest.status!=='complete'&&(quest.index>0||quest.attempts.length)){showDialog(`<h2>Начать новую экспедицию?</h2><p>Текущий незавершённый путь будет заменён. Прогресс полевого справочника сохранится.</p>${action('Да, начать заново','confirm-start','q-start')}`)}else start(selected);break;case 'confirm-start':$('#quest-dialog').close();start(selected);break;case 'ready-intro':markRead('intro:'+quest.campaignId);mode='play';render(true);break;case 'ready-scene':dismissTheory();break;case 'review-theory':reviewTheory=true;render(true);break;case 'continue':reviewIndex=null;mode=theoryRead.has('intro:'+quest.campaignId)?'play':'briefing';reviewTheory=false;selected=quest.campaignId;render(true);break;case 'menu':reviewIndex=null;reviewTheory=false;toast=null;mode='menu';render();window.scrollTo(0,0);$('.q-intro-actions button')?.focus({preventScroll:true});break;case 'other':reviewIndex=null;selected=campaigns[(campaigns.findIndex(c=>c.id===quest.campaignId)+1)%campaigns.length].id;mode='menu';render();window.scrollTo(0,0);$('.q-intro-actions button')?.focus({preventScroll:true});break;case 'restart':start(quest.campaignId);break;case 'next':{if(reviewIndex!==null)break;
 if(activeBoard){quest=advanceQuest(quest,campaign());reviewTheory=false;render(true);break}
 toast=null;const old=tokenSnapshot();quest=advanceQuest(quest,campaign());hint=false;reviewTheory=false;render(true);if(quest.status!=='complete'&&!scene().cellStep)animateToken(old);break}case 'hint':hint=!hint;render();break;case 'journal':showJournal();break;case 'sound':sound=!sound;render();playNote();break;case 'help':showDialog('<h2>Как играть</h2><p>Вы ведёте порцию питательного вещества. На каждом участке выберите подходящее действие — нажмите кнопку или перетащите на неё груз.</p><ol><li>Прочитайте короткую теорию этапа и нажмите «Понятно, попробую». Теорию можно открыть снова в любой момент.</li><li>Выберите действие по номеру на карте, кнопкой или клавишами 1–4.</li><li>Посмотрите, как изменился груз. Нажмите кнопку под картой.</li></ol><p>Правильное решение приносит до 100 очков. Ошибка уменьшает награду за испытание на 20, но путь можно продолжить. Это игровые очки, не энергия и не число молекул.</p><p>Кнопка «Предыдущий шаг» открывает уже пройденную сцену без изменения очков. Вернуться можно кнопкой «К текущему шагу». Журнал хранит пройденные этапы. Справочник, сборка маршрутов и эксперименты доступны в любой момент.</p>');break}});
document.addEventListener('keydown',event=>{if(document.querySelector('.term-dialog[open]')||event.repeat||($('#quest-dialog')?.open||$('#theory-dialog')?.open)||event.target.matches('input,textarea,select'))return;if(event.key==='Escape'&&(toast||listOpen)){event.preventDefault();if(toast)closeError();else toggleAnswers();return}
 if(activeBoard){
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.key==='Escape')activeBoard.closeError();
  if(/^[1-4]$/.test(event.key)){event.preventDefault();activeBoard.choose(Number(event.key)-1)}
  return;
 }
 if(mode==='play'&&quest.status==='playing'&&['1','2','3'].includes(event.key)){event.preventDefault();const choice=scene().choices[Number(event.key)-1];if(choice)choose(choice.id)}});
document.addEventListener('dragstart',event=>{if(event.target.closest('.q-cargo,.q-traveler[draggable="true"]')){drag=true;event.dataTransfer.setData('text/plain','nutrient-cargo');event.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',event=>{if(drag&&event.target.closest('[data-choice],[data-map-choice]')){event.preventDefault();event.target.closest('[data-choice],[data-map-choice]').classList.add('drop-target')}});
document.addEventListener('dragleave',event=>event.target.closest('[data-choice],[data-map-choice]')?.classList.remove('drop-target'));
document.addEventListener('drop',event=>{const el=event.target.closest('[data-choice],[data-map-choice]');if(el&&drag){event.preventDefault();drag=false;choose(el.dataset.choice||el.dataset.mapChoice)}});
document.addEventListener('dragend',()=>{drag=false;document.querySelectorAll('.drop-target').forEach(el=>el.classList.remove('drop-target'))});
// Links from locked map routes only preselect a mission. Starting it still requires confirmation.
const entry=new URLSearchParams(location.search);
if(entry.has('resume') && (theoryRead.has('started:'+quest.campaignId)||quest.attempts.length||quest.index>0||quest.status==='complete')) mode=theoryRead.has('intro:'+quest.campaignId)?'play':'briefing';
else if(campaigns.some(c=>c.id===entry.get('campaign')))selected=entry.get('campaign');
render(mode==='play');
if(mode==='play'&&quest.status==='resolved'){
 const next=$('[data-action="next"]');
 next?.focus({preventScroll:true});next?.scrollIntoView({block:'nearest'});
}

// Re-measure labels after the local font has settled on a cold first load.
document.fonts?.ready.then(layoutMapChoices);
