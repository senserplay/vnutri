import {termHelp} from './terms.js';
import {experimentArt} from './experiment-art.js';
document.body.classList.add('guide-mode');
import {navigation,header} from './navigation.js';
import {routes,quiz,experiments,comparison,sources} from './content.js';
import {metabolicProducts,metabolismSources} from './metabolism.js';
import {getRouteSteps,validateSequence,scoreQuiz,loadState,saveState,createInitialState,shuffle} from './engine.js';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storage;try{storage=localStorage}catch{storage=null}
let state=loadState(storage), feedback=null, experimentId=experiments[0]?.id, condition=false, prediction=null, experimentShown=false, quizChecked=state.quizChecked&&scoreQuiz(quiz,state.answers).answered===quiz.length, quizNotice=false, resetConfirm=false;
const bankOrders={};
let showSolution=false, metabolicProductId=metabolicProducts[0]?.id;
function experimentRecords(){return experiments.filter(e=>state.experimentResults[e.id]).map(e=>{const r=state.experimentResults[e.id];return `<div class="result-row experiment-review"><h3>${esc(e.name)} — ${r.correct?'прогноз верен':'повторите объяснение'}</h3><p>Ваш прогноз: ${esc(e.options[r.answer])}</p><p>${esc(e.reason)}</p><button class="btn btn-quiet" data-repeat-experiment="${esc(e.id)}">Повторить опыт</button></div>`}).join('')}
function experimentalStage(e){const n=e.name.toLowerCase();if(n.includes('лакт'))return 'Щёточная кайма · гидролиз лактозы';if(n.includes('амилаз'))return 'Просвет тонкой кишки · амилолиз';if(n.includes('липаз'))return 'Просвет тонкой кишки · липолиз';if(n.includes('хиломик'))return 'Энтероцит · упаковка и выход липидов';if(n.includes('белк')||n.includes('протеаз'))return 'Желудок и тонкая кишка · протеолиз';if(n.includes('желч'))return 'Тонкая кишка · эмульгирование и мицеллы';return 'Митохондрия · дыхательная цепь'}
const viewGroups={guide:[['learn','Пути веществ'],['compare','Сравнение'],['about','Источники']],practice:[['build','Сборка маршрута'],['experiments','Эксперименты']],check:[['quiz','Общий тест'],['results','Результаты теста']]};
const views=Object.values(viewGroups).flat();
const viewGroup=()=>Object.keys(viewGroups).find(key=>viewGroups[key].some(([id])=>id===state.view))||'guide';
const requestedView=new URLSearchParams(location.search).get('view');
function readPracticeRoute(params){
 const selected=routes.find(r=>r.id===params.get('route'));
 if(!selected)return;
 const requested=selected.branches.find(b=>b.id===params.get('branch'));
 const next=requested?.id||(selected.id===state.routeId?branch().id:selected.branches[0].id);
 if(state.routeId!==selected.id||state.branchId!==next)state.stepIndex=0;
 state.routeId=selected.id;
 state.branchId=next;
}
readPracticeRoute(new URLSearchParams(location.search));
if(views.some(([v])=>v===requestedView))state.view=requestedView;else state.view=['matching','practice-results'].includes(requestedView)?'build':'learn';
const phases={digestion:['Пищеварение','#b45336'],absorption:['Всасывание','#976a24'],transport:['Транспорт','#356b82'],cell:['В клетке','#54754c']};
const icon=(name,size=20)=>{const paths={plus:'M12 5v14M5 12h14',close:'m6 6 12 12M18 6 6 18',up:'m6 14 6-6 6 6',down:'m6 10 6 6 6-6',check:'m5 12 4 4L19 6',reset:'M3 10a9 9 0 1 1 2 9M3 4v6h6',book:'M12 5v15M3 4c4-1 6 0 9 1 3-1 5-2 9-1v15c-4-1-6 0-9 1-3-1-5-2-9-1z',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4'};return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.book}"/></svg>`};
function route(){return routes.find(r=>r.id===state.routeId)||routes[0]}
function branch(){return route().branches.find(b=>b.id===state.branchId)||route().branches[0]}
function steps(){return getRouteSteps(route(),branch().id)}
function key(){return `${route().id}:${branch().id}`}
function persist(){state.quizChecked=quizChecked;const ok=saveState(storage,state);const el=$('#save-state');if(el)el.textContent=ok?'Прогресс сохранён на устройстве':'Прогресс только в этой вкладке';}
function btn(text,action,cls='btn',attrs=''){return `<button class="${cls}" data-action="${action}" ${attrs}>${text}</button>`}
function heading(title,text){return `<header class="page-heading"><h1 tabindex="-1">${title}</h1><p>${text}</p></header>`}
function sidebar(){return `<aside class="route-sidebar" aria-label="Выбор вещества"><h2>Выберите вещество</h2>${routes.map(r=>`<button class="route-button ${r.id===route().id?'active':''}" data-route="${r.id}" aria-pressed="${r.id===route().id}" style="--route-color:${r.color}"><span class="molecule-icon">${molecule(r.id)}</span><span><strong>${esc(r.name)}</strong><small>${esc(r.food)}</small></span>${r.id===route().id?'<span class="route-selected">'+icon('check',16)+'</span>':''}</button>`).join('')}</aside>`}
function molecule(id){return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.6">${id==='fat'?'<path d="M9 8v24M9 10h20M9 20h24M9 30h17"/><circle cx="29" cy="10" r="3"/><circle cx="33" cy="20" r="3"/><circle cx="26" cy="30" r="3"/>':id==='protein'?'<path d="m6 27 9-15 10 15 9-15"/><circle cx="6" cy="27" r="3"/><circle cx="15" cy="12" r="3"/><circle cx="25" cy="27" r="3"/><circle cx="34" cy="12" r="3"/>':'<path d="m8 13 9-5 9 5v10l-9 5-9-5zM26 23l7 5M8 13 3 9"/><circle cx="33" cy="28" r="4"/>'}</g></svg>`}
function branchSelect(){return `<label class="branch-select">Судьба вещества<select id="branch-select">${route().branches.map(b=>`<option value="${b.id}" ${b.id===branch().id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label>`}
function diagram(){const all=steps();let points=all.map((s,i)=>({x:80+(i%4)*142,y:90+Math.floor(i/4)*100,s,i}));let height=155+Math.floor((all.length-1)/4)*100;return `<div class="diagram"><svg viewBox="0 0 600 ${height}" role="group" aria-label="Интерактивная схема: ${esc(route().name)}. Нажмите этап для описания."><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 6 3 0 6" fill="none" stroke="#aaa89d" stroke-width="1"/></marker></defs>${points.slice(1).map((p,i)=>{const q=points[i];return i%4===3?`<path d="M${q.x+22} ${q.y}H560v70H${p.x}v8" fill="none" stroke="#c6c8ba" stroke-width="1.5" stroke-dasharray="4 5" marker-end="url(#arrow)"/>`:`<path d="M${q.x+20} ${q.y}H${p.x-25}" stroke="#c6c8ba" stroke-width="1.5" marker-end="url(#arrow)"/>`}).join('')}${points.map(p=>{const active=p.i===state.stepIndex;const [name,color]=phases[p.s.phase]||phases.digestion;return `<g class="diagram-node ${active?'active':''}" role="button" tabindex="0" aria-label="Этап ${p.i+1}: ${esc(p.s.title)}" aria-pressed="${active}" data-step="${p.i}"><circle cx="${p.x}" cy="${p.y}" r="${active?27:20}" fill="${active?color:'#173a40'}" stroke="${color}" stroke-width="${active?2:1.5}"/><text x="${p.x}" y="${p.y+5}" text-anchor="middle" fill="${active?'#fff':'#f4eee1'}" font-size="14" font-weight="600">${p.i+1}</text><text x="${p.x}" y="${p.y+44}" text-anchor="middle" fill="#c0d1cd" font-size="12">${placeLines(p.s.place).map((line,j)=>`<tspan x="${p.x}" dy="${j?14:0}">${esc(line)}</tspan>`).join('')}</text>${active?`<circle cx="${p.x}" cy="${p.y}" r="33" fill="none" stroke="${color}" stroke-opacity=".2"/>`:''}</g>`}).join('')}<text x="25" y="25" font-size="13" fill="#c0d1cd">${esc(route().name)} · ${all.length} этапов</text></svg></div>`}
function placeLines(place){const names={'Поверхность энтероцита':'Щёточная кайма','Апикальная мембрана':'Вход в энтероцит','Базолатеральная мембрана':'Выход из энтероцита','Внутренняя мембрана митохондрии':'Внутренняя мембрана митохондрии','Базолатеральная сторона → лимфатический капилляр':'Лимфатический капилляр'};const text=names[place]||place;const words=text.split(' '), lines=[''];for(const w of words){if((lines[lines.length-1]+' '+w).trim().length>18&&lines[lines.length-1])lines.push(w);else lines[lines.length-1]+=(lines[lines.length-1]?' ':'')+w}return lines.length>2?[lines[0],lines[1].slice(0,16)+'…']:lines;}
function cellInset(){const sucrose=route().id==='sucrose',lactose=route().id==='lactose';return `<details class="cell-inset"><summary>Крупный план: две мембраны энтероцита</summary><div class="membrane-diagram"><span>Просвет кишки<br><b>${lactose?'глюкоза + галактоза':sucrose?'глюкоза + фруктоза':'глюкоза'}</b></span><span class="membrane">SGLT1 + Na⁺${sucrose?'<br>GLUT5 для фруктозы':''}<br><small>Апикальный вход</small></span><span class="enterocyte">Энтероцит</span><span class="membrane">GLUT2<br><small>Базолатеральный выход</small></span><span>Ткань ворсинки<br>→ капилляр</span></div><p>Щёточная кайма обращена в просвет. Кровеносный капилляр находится под эпителием, а не внутри энтероцита. SGLT1 переносит глюкозу и галактозу совместно с Na⁺; GLUT5 — фруктозу.</p>${termHelp('SGLT1 GLUT5 GLUT2')}</details>`}
function organMap(){const all=steps();const groups=[['Рот',s=>/Ротовая|Пища/.test(s.place)],['Желудок',s=>/желудок|Желудок/.test(s.place)],['Тонкая кишка',s=>s.phase==='digestion'&&/киш|кайм/.test(s.place)],['Энтероцит',s=>s.phase==='absorption'],[route().id==='fat'?'Лимфа и кровь':'Кровь и печень',s=>s.phase==='transport'],['Клетка ткани',s=>s.phase==='cell']];return `<div class="organ-overview" aria-label="Общий путь: от пищи до клетки">${groups.map(([name,test])=>{const i=all.findIndex(test);return i<0?`<span>${name}<small>Продвижение пищи</small></span>`:`<button data-step="${i}">${name}</button>`}).join('')}</div>`}
function routeRecords(){return Object.entries(state.routeResults).map(([k,r])=>{const [rid,bid]=k.split(':'),route=routes.find(x=>x.id===rid),b=route?.branches.find(x=>x.id===bid);if(!route||!b)return '';return `<div class="result-row experiment-review"><h3>${esc(route.name)} · ${esc(b.name)}</h3><p>${r.ok?'Маршрут верен':esc(r.message)}</p><button class="btn btn-quiet" data-repeat-route="${esc(k)}">Повторить эту ветвь</button></div>`}).join('')}

function cellProducts(){const product=metabolicProducts.find(p=>p.id===metabolicProductId)||metabolicProducts[0];if(!product)return '';return `<section class="cell-products" id="cell-fates" tabindex="-1" aria-labelledby="cell-products-title"><header><h2 id="cell-products-title">Что получается в клетке</h2><p>Выберите продукт: как он образуется, для чего нужен и куда направляется.</p></header><div class="product-selector" role="group" aria-label="Продукты клеточного обмена">${metabolicProducts.map(p=>`<button data-product="${esc(p.id)}" aria-pressed="${p.id===product.id}" aria-controls="cell-product-detail">${esc(p.title)}</button>`).join('')}</div><article id="cell-product-detail" class="cell-product-detail" aria-live="polite" aria-atomic="true"><h3>${esc(product.title)}</h3><dl><dt>Как образуется</dt><dd>${esc(product.formed)}</dd><dt>Для чего нужен</dt><dd>${esc(product.use)}</dd><dt>Куда направляется</dt><dd>${esc(product.destination)}</dd></dl>${termHelp([product.title,product.formed,product.use,product.destination])}</article></section>`}
function learn(){const all=steps();state.stepIndex=Math.max(0,Math.min(state.stepIndex,all.length-1));const s=all[state.stepIndex];return heading('Пути веществ','Выберите вещество и нажмите этап на схеме.')+`<a class="guide-jump" href="#cell-fates">Что получается в клетке</a><div class="workspace">${sidebar()}<section class="stage"><div class="route-meta"><div><span class="route-tag">${esc(route().group)}</span><h2>${esc(route().name)}</h2></div>${branchSelect()}</div><p class="route-intro">${esc(route().summary)}</p>${organMap()}<div class="atlas-layout"><div class="atlas-map">${diagram()}<p class="diagram-hint">Нажмите номер этапа.<span class="diagram-mobile-hint"> Схему можно прокручивать вбок.</span></p><div class="phase-legend">${Object.entries(phases).map(([id,[n,c]])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}</div></div><article class="step-panel" aria-live="polite" tabindex="-1"><span class="step-count">Этап ${state.stepIndex+1} из ${all.length}</span><h3 class="step-title">${esc(s.title)}</h3><p class="step-place">${esc(s.place)}</p><div class="step-detail"><dl><dt>Вещество</dt><dd>${esc(s.substance)}</dd><dt>Процесс</dt><dd>${esc(s.process)}</dd><dt>Результат</dt><dd>${esc(s.result)}</dd></dl></div><p class="step-explanation">${esc(s.explanation)}</p>${termHelp([s.title,s.place,s.substance,s.process,s.result,s.explanation])}<div class="step-controls">${btn('Назад','prev','btn btn-quiet',state.stepIndex===0?'disabled':'')}${btn('Следующий этап','next','btn btn-primary',state.stepIndex===all.length-1?'disabled':'')}${btn('К схеме ↑','back-to-map','btn btn-quiet')}</div></article></div>${['starch','lactose','sucrose'].includes(route().id)?cellInset():''}</section></div>${cellProducts()}`}
function bankCard(s){
 const help=termHelp(s.title);
 const add=`<button class="bank-card" data-add="${s.id}"><span>${esc(s.title)}</span>${icon('plus')}</button>`;
 return help?`<div class="bank-with-help">${add}${help}</div>`:add;
}
function recommendedExperiment(){
 // Sucrose has no dedicated experiment. Compare two disaccharides explicitly.
 const id={starch:'amylase',fat:'lipase',lactose:'lactase',protein:'proteases',sucrose:'lactase'}[route().id];
 return experiments.find(e=>e.id===id)||experiments[0];
}
function restoreExperiment(id){
 const current=experiments.find(e=>e.id===id)||recommendedExperiment();
 experimentId=current.id;
 const previous=state.experimentResults[current.id]?.answer;
 prediction=Number.isInteger(previous)&&previous>=0&&previous<current.options.length?previous:null;
 experimentShown=prediction!==null;
 condition=false;
}
function focusInView(el,block='nearest'){
 if(!el)return;
 el.focus({preventScroll:true});
 el.scrollIntoView({block,behavior:'instant'});
}
function build(){const all=steps(),ids=state.sequences[key()]||[];
 // Recalculate rather than trusting a stored message or a success flag alone.
 if(!feedback&&state.routeResults[key()]?.ok===true){
  const checked=validateSequence(route(),branch().id,ids);
  if(checked.ok)feedback=checked;
 }
 if(!bankOrders[key()])bankOrders[key()]=shuffle(all.map(s=>s.id));return heading('Сборка маршрута','Добавляйте этапы по порядку. Стрелки меняют их местами.')+`<div class="workspace build-workspace">${sidebar()}<section class="stage"><div class="route-meta"><h2>${esc(route().name)}</h2>${branchSelect()}</div><div class="builder-layout"><section class="card-bank" id="available-steps" tabindex="-1">
 <div class="build-summary"><span role="status">Добавлено: ${ids.length} из ${all.length}</span><button type="button" data-jump="assembled-steps">К сборке ↓</button></div><div class="section-heading"><h3>Доступные этапы</h3><span>${all.length-ids.length}</span></div>${bankOrders[key()].filter(id=>!ids.includes(id)).map(id=>{const s=all.find(x=>x.id===id);return bankCard(s)}).join('')||'<p class="empty-state">Все этапы выбраны. Проверьте последовательность.</p>'}</section><section class="sequence-panel" id="assembled-steps" tabindex="-1"><button class="build-return" type="button" data-jump="available-steps">К этапам ↑</button><div class="section-heading"><h3>Ваша последовательность</h3><span>${ids.length} / ${all.length}</span></div><ol class="sequence-list">${ids.map((id,i)=>{const s=all.find(x=>x.id===id);return `<li class="sequence-item" draggable="true" tabindex="0" aria-label="Этап ${i+1}: ${esc(s?.title||id)}. Alt и стрелки вверх или вниз меняют порядок." data-drag-index="${i}"><span class="sequence-number">${i+1}</span><span>${esc(s?.title||id)}${termHelp(s?.title||id)}</span><div class="sequence-actions">
 <button data-move="${i}" data-direction="-1" aria-label="Поднять этап ${i+1}" ${i===0?'disabled':''}>${icon('up')}</button>
 <button data-move="${i}" data-direction="1" aria-label="Опустить этап ${i+1}" ${i===ids.length-1?'disabled':''}>${icon('down')}</button>
 <button data-remove="${i}" aria-label="Удалить этап ${i+1}">${icon('close',16)}</button></div></li>`}).join('')}</ol>${ids.length?'':'<div class="empty-state"><span class="empty-orbit">'+molecule(route().id)+'</span><h4>С чего начинается путь?</h4><p>Выберите первый этап в списке «Доступные этапы». Затем добавьте следующие.</p></div>'}<div class="builder-controls">${btn('Проверить маршрут','validate','btn btn-primary')}${btn('Очистить сборку','clear-build','btn btn-quiet',ids.length?'':'disabled')}</div>${feedback?`<div tabindex="-1" class="feedback build-feedback ${feedback.ok?'success':'error'}" role="status"><strong>${feedback.ok?'Маршрут собран верно':'Разберём этот шаг'}</strong><p>${esc(feedback.message)}</p>${feedback.ok?`<div class="practice-next">${btn((route().id==='sucrose'?'Сравнить с лактозой: ':'Опыт: ')+esc(recommendedExperiment().name),'to-experiments','btn btn-primary')}<a class="btn btn-quiet" href="?mode=checks">Перейти к проверке знаний</a></div>`:btn('Вернуться к схеме','to-learn','btn btn-quiet')}</div>`:''}${feedback?btn(showSolution?'Скрыть правильный порядок':'Показать правильный порядок','show-solution','btn btn-quiet'):''}${showSolution?`<details open class="model-answer"><summary>Правильная последовательность</summary><ol>${all.map(s=>`<li>${esc(s.title)} ${termHelp(s.title)}</li>`).join('')}</ol><p>Просмотр ответа не засчитывается как самостоятельная сборка.</p></details>`:''}</section></div></section></div>`}
function experimentsView(){const e=experiments.find(x=>x.id===experimentId)||experiments[0];return heading('Эксперименты','Выберите условие и предскажите, что изменится.')+`<section class="experiment-simple"><div class="experiment-grid" id="experiment-picker" role="group" aria-label="Выбор опыта">${experiments.map(x=>`<button class="experiment-cell" data-experiment="${x.id}" aria-pressed="${x.id===e.id}" aria-controls="experiment-scenario">${experimentArt(x.id)}<span>${esc(x.name)}</span></button>`).join('')}</div><div class="experiment-scenario" id="experiment-scenario"><h2 tabindex="-1">${esc(e.name)}</h2><div class="experiment-baseline"><h3>В норме</h3><p>${esc(e.normal)}</p></div><div class="experiment-condition"><h3>Изменим условие</h3><p>${esc(e.condition)}</p>${termHelp([e.name,e.normal,e.condition,e.prediction,...e.options,experimentShown?[e.changed,e.reason]:''])}</div><fieldset class="prediction"><legend>${esc(e.prediction)}</legend>${e.options.map((o,i)=>`<label class="answer-option ${prediction===i?'selected':''}"><input type="radio" name="prediction" value="${i}" ${prediction===i?'checked':''}>${esc(o)}</label>`).join('')}</fieldset>${!experimentShown?btn('Проверить прогноз','run-experiment','btn btn-primary',prediction===null?'disabled':''):`<div class="feedback ${prediction===e.answer?'success':'error'}" role="status" tabindex="-1"><strong>${prediction===e.answer?'Верно':'Разберём результат'}</strong><p>${esc(e.changed)}</p><p>${esc(e.reason)}</p></div><div class="practice-next">${btn('Повторить опыт','reset-experiment','btn btn-quiet')}<a class="btn btn-quiet" href="#experiment-picker">Выбрать другой опыт</a><a class="btn btn-primary" href="?mode=checks">Проверить знания</a></div>`}<div class="experiment-limitation"><h3>Ограничения модели</h3><p>${esc(e.limitation)}</p></div></div></section>`}

function compare(){return heading('Сравнение веществ','Сравните, что проходит через кишечный эпителий и каким путём попадает к тканям.')+`<div class="table-wrap"><table class="comparison-table"><caption class="sr-only">Сравнение трёх групп питательных веществ</caption><thead><tr><th scope="col">Группа</th><th scope="col">После пищеварения</th><th scope="col">Вход в энтероцит</th><th scope="col">Транспорт</th><th scope="col">В клетке</th></tr></thead><tbody>${comparison.map(c=>`<tr><th scope="row">${esc(c.group)}</th><td>${esc(c.products)}</td><td>${esc(c.entry)}${termHelp(c.entry)}</td><td>${esc(c.transport)}</td><td>${esc(c.use)}${termHelp(c.use)}</td></tr>`).join('')}</tbody></table></div><div class="comparison-takeaway"><h2>Кровь или лимфа?</h2><p>Моносахариды и аминокислоты идут через воротную вену к печени. Длинноцепочечные жиры упаковываются в хиломикроны и сначала поступают в лимфу, затем — в кровь. Коротко- и среднецепочечные жирные кислоты могут идти другим путём.</p></div>`}
function quizTarget(score){
 const missing=score.errors.find(e=>e.unanswered);
 if(missing)return btn('К вопросу '+(quiz.findIndex(q=>q.id===missing.id)+1),'resume-quiz','btn btn-primary');
 if(quizChecked)return btn('К итогам и разбору','to-results','btn btn-primary');
 return btn('Проверить ответы','resume-quiz','btn btn-primary');
}
function quizView(){
 const score=scoreQuiz(quiz,state.answers),missing=score.errors.find(e=>e.unanswered);
 const progress='Отвечено: '+score.answered+' из '+score.total;
 const jump=missing?quizTarget(score):quizChecked?btn('К итогам и разбору','to-results','btn btn-primary'):btn('К проверке ↓','quiz-summary','btn btn-quiet');
 return heading('Общий тест','Путь веществ от пищеварения до работы клетки.')+`
 <div class="quiz-route"><span>${progress}</span>${jump}</div>
 <div class="quiz-layout"><section class="quiz-list">${quiz.map((q,qi)=>`
  <fieldset class="question-block" id="question-${q.id}">
   <legend><span class="question-number">${qi+1}</span>${esc(q.question)}</legend>
   ${q.options.map((o,i)=>`<label class="answer-option ${state.answers[q.id]===i?'selected':''} ${quizChecked&&i===q.answer?'correct':''} ${quizChecked&&state.answers[q.id]===i&&i!==q.answer?'incorrect':''}"><input type="radio" name="${q.id}" data-question="${q.id}" value="${i}" ${state.answers[q.id]===i?'checked':''}>${esc(o)}</label>`).join('')}
   ${quizChecked?`<div class="feedback ${state.answers[q.id]===q.answer?'success':'notice'}"><strong>${state.answers[q.id]===q.answer?'Верно':'Нужно уточнить'}</strong><p>${esc(q.explanation)}</p>${termHelp([q.question,...q.options,q.explanation])}</div>`:''}
  </fieldset>`).join('')}</section>
  <aside class="quiz-summary" tabindex="-1" aria-label="Проверка ответов">
   <h2>Проверка ответов</h2><p class="quiz-progress">${score.answered} <span>из ${score.total}</span></p>
   <progress aria-label="Выбрано ответов" value="${score.answered}" max="${score.total}"></progress>
   ${quizChecked?`<p class="feedback success" role="status">Результат: ${score.correct} из ${score.total} (${score.percent}%).</p>${quizTarget(score)}`:`
    ${quizNotice&&missing?`<p role="status" class="feedback notice">${progress}. Сначала ответьте на пропущенные вопросы.</p>${quizTarget(score)}`:''}
    ${btn('Проверить ответы','check-quiz','btn btn-primary')}`}
   ${score.answered?btn('Начать заново','reset-quiz','btn btn-quiet'):''}
   <p class="small-note">После изменения ответа проверьте тест ещё раз.</p>
  </aside>
 </div>`;
}
function openQuizQuestion(id){
 if(state.view!=='quiz')go('quiz');
 const field=document.getElementById('question-'+id);
 if(!field)return;
 field.scrollIntoView({block:'center',behavior:'instant'});
 (field.querySelector('input:checked')||field.querySelector('input')).focus({preventScroll:true});
}
function requestReset(scope){
 const build=scope==='build';
 const savedKey=key();
 const dialog=document.createElement('dialog');
 dialog.className='term-dialog quiz-reset';
 dialog.setAttribute('aria-labelledby','reset-title');
 dialog.innerHTML=build?'<header><h2 id="reset-title">Очистить сборку?</h2></header><p>Карточки выбранного маршрута вернутся в список доступных этапов. Другие маршруты останутся без изменений.</p><form method="dialog"><button value="cancel" autofocus>Отмена</button><button value="reset">Очистить сборку</button></form>':'<header><h2 id="reset-title">Начать общий тест заново?</h2></header><p>Ответы на вопросы общего теста будут удалены. Ваше объяснение, экспедиция и практикум сохранятся.</p><form method="dialog"><button value="cancel" autofocus>Отмена</button><button value="reset">Очистить ответы</button></form>';
 document.body.append(dialog);
 dialog.addEventListener('close',()=>{
   dialog.remove();
   if(dialog.returnValue!=='reset')return;
   if(build){
    if(state.view==='build'&&key()===savedKey){editSequence(()=>[]);focusInView($('.bank-card'),'center')}
   }else if(state.view==='quiz'||state.view==='results'){
    state.answers={};quizChecked=false;quizNotice=false;go('quiz');
   }
 },{once:true});
 dialog.showModal();
}
function results(){const score=scoreQuiz(quiz,state.answers);if(!quizChecked)return heading('Ваши результаты','Общий тест пока не проверен.')+`<section class="quiz-pending"><h2>Отвечено: ${score.answered} из ${score.total}</h2><p>${score.answered===score.total?'Все ответы выбраны. Проверьте их, чтобы увидеть разбор.':'Продолжите с первого пропущенного вопроса.'}</p>${quizTarget(score)}</section>`;return heading('Ваши результаты','Общий тест и разбор ответов.')+`<div class="results-layout"><section><div class="result-score"><strong>${score.correct}<span> / ${score.total}</span></strong><div><h2>верных ответов</h2><p>${score.answered===score.total?'Все вопросы отвечены':`Отвечено ${score.answered} из ${score.total}. Завершите проверку знаний.`}</p></div></div><h2>Ваш следующий шаг</h2>${score.errors.length?`<ul class="review-list">${score.errors.map(e=>`<li><strong>${esc(e.question)}</strong><p>${esc(e.explanation)}</p>${termHelp([e.question,e.explanation])}<button class="btn btn-quiet" data-review-question="${e.id}">Вернуться к вопросу ${quiz.findIndex(q=>q.id===e.id)+1}</button></li>`).join('')}</ul>`:'<p>Ошибок среди выбранных ответов нет. Сравните транспорт трёх групп и объясните его своими словами.</p>'}<div class="step-controls">${btn('Посмотреть ответы','to-quiz','btn btn-primary')}${btn('Начать заново','reset-quiz','btn btn-quiet')}</div><section class="reflection"><h2>Объясните своими словами</h2><label for="reflection">Почему моносахариды и аминокислоты преимущественно поступают в кровь кишечных ворсинок, а большая часть длинноцепочечных пищевых жиров сначала транспортируется через лимфу?</label><textarea id="reflection" rows="5" placeholder="Назовите форму вещества, путь через энтероцит и транспортную систему…">${esc(state.reflection)}</textarea>${btn('Сравнить с ориентиром','reflection-check','btn',state.reflection.trim().length<15?'disabled':'')}${state.reflectionChecked?`<div class="feedback notice"><strong>Ориентир для самопроверки</strong><p>Моносахариды и аминокислоты выходят из энтероцита в кровь ворсинки и идут по воротной вене к печени. Длинноцепочечные жирные кислоты участвуют в ресинтезе триглицеридов; те упаковываются в хиломикроны, поступают в лимфу и затем в кровь. Проверьте, объяснили ли вы форму груза, упаковку и обе транспортные системы. Свободный ответ автоматически не оценивается.</p></div>`:''}</section><a href="?mode=atlas" class="btn btn-primary">Перейти к итоговой карте</a> ${btn(icon('download')+' Скачать мой результат','export','btn')}</section><aside class="key-insights"><h2>Главные выводы</h2><ol><li>Пищеварение расщепляет, переносчики перемещают.</li><li>Поступление в энтероцит и выход из него — разные этапы.</li><li>Путь по крови и путь через лимфу различаются.</li><li>Клетка получает энергию, строит молекулы и создаёт запасы.</li></ol><h3>Что означает результат</h3><p>Это текущие ответы и проверки на вашем устройстве, а не школьная отметка. Модель качественная: она не рассчитывает гликемию или выход АТФ.</p></aside></div>`}
function about(){return heading('Источники','Материалы о пищеварении и клеточном обмене.')+`<ul class="source-list">${[...new Map([...sources,...Object.values(metabolismSources)].map(s=>[s.url,s])).values()].map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><p>${esc(s.note)}</p></li>`).join('')}</ul>`}
function render(focus=false){const previous=document.activeElement;let restore=null;if(previous&&previous!==document.body){for(const attr of ['data-question','data-add','data-remove','data-move','data-action','data-step','data-route','data-experiment','data-product','data-match','id','name']){if(previous.hasAttribute(attr)){restore=`[${attr}="${CSS.escape(previous.getAttribute(attr))}"]`;if(previous.matches('input'))restore+=`[value="${CSS.escape(previous.value)}"]`;if(previous.hasAttribute('data-direction'))restore+=`[data-direction="${previous.dataset.direction}"]`;break}}}if(!views.some(([v])=>v===state.view)&&state.view!=='about')state.view='learn';const content=({learn,build,experiments:experimentsView,compare,quiz:quizView,results,about})[state.view]();$('#app').innerHTML=`${header()}${navigation(viewGroup())}<nav class="app-nav" aria-label="Подразделы">${viewGroups[viewGroup()].map(([v,n])=>`<button data-view="${v}" class="${state.view===v?'active':''}" ${state.view===v?'aria-current="page"':''}>${n}</button>`).join('')}</nav><main id="main">${content}</main><footer class="app-footer"><span id="save-state"></span><button data-action="about">Источники</button></footer>`;persist();if(!focus&&restore){const next=$(restore);if(next&&!next.disabled)next.focus({preventScroll:true});else if(state.view==='build')($('.bank-card')||$('[data-action="validate"]'))?.focus({preventScroll:true})}if(focus){$('h1')?.focus({preventScroll:true});window.scrollTo(0,0)}}
function syncViewUrl(replace=false){const url=new URL(location.href);url.searchParams.set('mode','lab');url.searchParams.set('view',state.view);url.searchParams.set('route',state.routeId);url.searchParams.set('branch',branch().id);
 if(state.view==='experiments')url.searchParams.set('experiment',experimentId);
 else url.searchParams.delete('experiment');
 if(url.href!==location.href)history[replace?'replaceState':'pushState'](null,'',url)}
function go(view){showSolution=false;state.view=views.some(([id])=>id===view)?view:'learn';feedback=null;syncViewUrl();render(true)}
window.addEventListener('popstate',()=>{const params=new URLSearchParams(location.search);const view=params.get('view');readPracticeRoute(params);showSolution=false;state.view=views.some(([id])=>id===view)?view:'learn';feedback=null;
 if(state.view==='experiments')restoreExperiment(params.get('experiment'));
 render(true)});
if(state.view==='experiments')restoreExperiment(new URLSearchParams(location.search).get('experiment'));
syncViewUrl(true);
function editSequence(fn){showSolution=false;const ids=state.sequences[key()]||[];state.sequences[key()]=fn(ids);delete state.routeResults[key()];feedback=null;render()}
document.addEventListener('click',e=>{const el=e.target.closest('button,[data-step],[data-home]');if(!el)return;if(el.hasAttribute('data-home')){e.preventDefault();go('learn');return}if(el.dataset.reviewQuestion){openQuizQuestion(el.dataset.reviewQuestion);return}if(el.dataset.repeatRoute){[state.routeId,state.branchId]=el.dataset.repeatRoute.split(':');go('build');return}if(el.dataset.repeatExperiment){experimentId=el.dataset.repeatExperiment;condition=false;prediction=null;experimentShown=false;go('experiments');return}if(el.dataset.view){if(el.dataset.view==='experiments'&&state.view!=='experiments')restoreExperiment(recommendedExperiment().id);go(el.dataset.view);return}if(el.dataset.route){showSolution=false;state.routeId=el.dataset.route;state.branchId=route().branches[0].id;state.stepIndex=0;feedback=null;syncViewUrl(true);render();return}if(el.dataset.step!==undefined){state.stepIndex=Number(el.dataset.step);render();focusInView($('.step-panel'),'start');return}if(el.dataset.jump){
 const target=document.getElementById(el.dataset.jump);
 target?.focus({preventScroll:true});target?.scrollIntoView({block:'start'});return;
}
if(el.dataset.add){
 const i=[...document.querySelectorAll('[data-add]')].indexOf(el);
 editSequence(ids=>[...ids,el.dataset.add]);
 const cards=document.querySelectorAll('[data-add]');
 const next=cards[Math.min(i,cards.length-1)];
 if(next)focusInView(next);
 else focusInView($('[data-action="validate"]'),'center');
 return;
}if(el.dataset.remove!==undefined){editSequence(ids=>ids.filter((_,i)=>i!==Number(el.dataset.remove)));return}if(el.dataset.move!==undefined){
 const i=Number(el.dataset.move),j=i+Number(el.dataset.direction);
 if(j<0||j>=(state.sequences[key()]||[]).length)return;
 editSequence(ids=>{const copy=[...ids];[copy[i],copy[j]]=[copy[j],copy[i]];return copy});
 const row=$(`[data-drag-index="${j}"]`);
 const button=row.querySelector(`[data-direction="${el.dataset.direction}"]:not(:disabled)`);
 (button||row).focus({preventScroll:true});row.scrollIntoView({block:'nearest'});return;
}if(el.dataset.product){metabolicProductId=el.dataset.product;render();return}if(el.dataset.experiment){restoreExperiment(el.dataset.experiment);syncViewUrl(true);render();const title=$('.experiment-scenario h2');title?.focus({preventScroll:true});title?.scrollIntoView({block:'start'});return}const a=el.dataset.action;if(a==='to-experiments'){
 restoreExperiment(recommendedExperiment().id);
 go('experiments');focusInView($('.experiment-scenario h2'),'start');return;
}
if(a?.startsWith('to-')){go(a.slice(3));return}switch(a){case 'back-to-map':focusInView($('.organ-overview [data-step="'+state.stepIndex+'"]')||$('.organ-overview button'),'start');break;
case 'next':case 'prev':state.stepIndex+=a==='next'?1:-1;render();focusInView($('.step-panel'),'start');break;case 'validate':feedback=validateSequence(route(),branch().id,state.sequences[key()]||[]);state.routeResults[key()]={...feedback};render();focusInView($('.build-feedback'),'center');break;case 'clear-build':requestReset('build');break;case 'condition-normal':condition=false;experimentShown=false;render();break;case 'condition-changed':condition=true;render();break;case 'run-experiment':{const ex=experiments.find(x=>x.id===experimentId);if(prediction!==null){state.experimentResults[ex.id]={answer:prediction,correct:prediction===ex.answer};experimentShown=true;render();const result=$('.experiment-scenario .feedback');focusInView(result,'center')}break}case 'reset-experiment':condition=false;prediction=null;experimentShown=false;delete state.experimentResults[experimentId];render();break;case 'show-solution':showSolution=!showSolution;render();if(showSolution)focusInView($('.model-answer summary'),'center');break;case 'resume-quiz':{
 const pending=scoreQuiz(quiz,state.answers).errors.find(e=>e.unanswered);
 if(pending){openQuizQuestion(pending.id);break}
 if(state.view!=='quiz')go('quiz');
}
case 'check-quiz':
 quizChecked=scoreQuiz(quiz,state.answers).answered===quiz.length;
 quizNotice=!quizChecked;
 render();focusInView($('.quiz-summary'),'center');break;
case 'quiz-summary':focusInView($('.quiz-summary'),'center');break;
case 'reset-quiz':requestReset('quiz');break;case 'reflection-check':state.reflectionChecked=true;render();break;case 'about':go('about');break;case 'ask-reset':resetConfirm=true;render();break;case 'cancel-reset':resetConfirm=false;render();break;case 'confirm-reset':state=createInitialState();quizChecked=false;resetConfirm=false;condition=false;prediction=null;experimentShown=false;feedback=null;showSolution=false;dragIndex=null;render(true);break;case 'export':{const data={title:'Путь вещества — результат',date:new Date().toLocaleDateString('ru-RU'),quiz:scoreQuiz(quiz,state.answers),routes:state.routeResults,experiments:state.experimentResults,reflection:state.reflection};const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));link.download='nutrient-lab-result.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);break}}});
document.addEventListener('change',e=>{if(e.target.id==='experiment-select'){experimentId=e.target.value;condition=false;prediction=null;experimentShown=false;render()}if(e.target.id==='branch-select'){showSolution=false;state.branchId=e.target.value;state.stepIndex=0;feedback=null;syncViewUrl(true);render()}if(e.target.dataset.question){state.answers[e.target.dataset.question]=Number(e.target.value);quizChecked=false;quizNotice=false;
 // Removing explanations changes the height of every previous question.
 const anchor=e.target.getBoundingClientRect().top;
 render();
 const input=document.activeElement;
 if(input?.matches('[data-question]')){
   window.scrollBy({top:input.getBoundingClientRect().top-anchor,behavior:'instant'});
   input.scrollIntoView({block:'nearest',behavior:'instant'});
 }}if(e.target.name==='prediction'){prediction=Number(e.target.value);experimentShown=false;delete state.experimentResults[experimentId];render()}});
document.addEventListener('input',e=>{if(e.target.id==='reflection'){state.reflection=e.target.value;state.reflectionChecked=false;persist();const b=$('[data-action="reflection-check"]');if(b)b.disabled=state.reflection.trim().length<15;}});
document.addEventListener('keydown',e=>{const row=e.target.closest('[data-drag-index]');if(row&&e.target===row&&e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const from=Number(row.dataset.dragIndex),to=from+(e.key==='ArrowUp'?-1:1);if(to>=0&&to<(state.sequences[key()]||[]).length){editSequence(ids=>{const copy=[...ids];copy.splice(to,0,copy.splice(from,1)[0]);return copy});$(`[data-drag-index="${to}"]`)?.focus()}return}const node=e.target.closest('[data-step]');if(node&&(e.key==='Enter'||e.key===' ')){e.preventDefault();state.stepIndex=Number(node.dataset.step);render();focusInView($('.step-panel'),'start')}});
let dragIndex=null;document.addEventListener('dragstart',e=>{const row=e.target.closest('[data-drag-index]');if(row){dragIndex=Number(row.dataset.dragIndex);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragIndex))}});document.addEventListener('dragover',e=>{if(e.target.closest('[data-drag-index]'))e.preventDefault()});document.addEventListener('drop',e=>{const row=e.target.closest('[data-drag-index]');if(row&&dragIndex!==null){e.preventDefault();const from=dragIndex,to=Number(row.dataset.dragIndex);editSequence(ids=>{const copy=[...ids];copy.splice(to,0,copy.splice(from,1)[0]);return copy});dragIndex=null}});
render();

if(['#cell-fates','#cell-products'].includes(location.hash))requestAnimationFrame(()=>{const section=$('#cell-fates');section?.focus({preventScroll:true});section?.scrollIntoView({block:'start'});});
