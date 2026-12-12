import {cellSteps} from '../src/cell-journey.js';
/** Local regression suite. Seed only previous steps; choose actual endings in Chrome. */
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {createQuest,chooseAction,advanceQuest} from '../src/quest-engine.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname));
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try {
 const p=await browser.newPage({viewport:{width:375,height:667},reducedMotion:'reduce'});
 p.setDefaultTimeout(5000);
 await p.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 const L=s=>p.locator(s),click=s=>L(s).first().click(),wait=s=>L(s).first().waitFor();
 const save=()=>p.evaluate(()=>localStorage.getItem('nutrient-quest-v1'));
 const read=async()=>{await wait('.route-button.active');return [await L('.route-button.active').getAttribute('data-route'),await L('#branch-select').inputValue()].join(':')};
 const visible=loc=>loc.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1;});
 await p.goto(base);
 await wait('[data-action="start"]');
 async function seed(q,c){
   // A previous game's responsive rerender can persist its old quest on resize.
   await p.goto(base);
   await wait('[data-action="start"]');
   await p.evaluate(({q,c})=>{
    localStorage.clear();
    localStorage.setItem('nutrient-quest-v1',JSON.stringify(q));
    localStorage.setItem('nutrient-theory-v1',JSON.stringify(['started:'+c.id,'intro:'+c.id,...c.scenes.map(s=>s.id)]));
   },{q,c});
   await p.goto(base+'/?resume=1');
   await wait('[data-choice]');
 }
 async function explain(trigger,term,keyboard=true){
   const before=await p.evaluate(()=>JSON.stringify(localStorage));
   await trigger.focus();
   if(keyboard)await p.keyboard.press('Enter');else await trigger.click();
   const panel=L('.term-dialog[open]');
   await panel.waitFor();
   assert(await visible(panel));
   assert(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth));
   assert((await panel.locator('h3').allTextContents()).includes(term));
   if(term==='SGLT1')assert.match(await panel.innerText(),/Белок в мембране.+глюкозу.+внутрь клетки.+натрия/);
   await p.keyboard.press('1'); // dialog must not trigger the game's answer shortcut
   if(keyboard)await p.keyboard.press('Escape');else await panel.locator('button').click();
   await L('.term-dialog').waitFor({state:'detached'});
   assert(await trigger.evaluate(b=>document.activeElement===b));
   assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 }
 for(const [width,height] of [[375,667],[1366,768]]){
  await p.setViewportSize({width,height});
  const c=campaigns[0];let q=createQuest(c.id);
  for(const s of c.scenes.slice(0,2))q=advanceQuest(chooseAction(q,c,s.choices.find(x=>x.correct).id),c);
  await seed(q,c);
  await explain(L('.q-history-controls [data-terms~="SGLT1"]'),'SGLT1');
  assert.equal(await L('[data-choice]').count(),3);
  assert.equal(await L('.q-error-toast,.qmap-resolved').count(),0);
  await p.goto(base+'/?mode=lab&view=build&route=starch');
  await wait('.bank-card');
  const term='[data-terms~="SGLT1"]';
  await explain(L('.bank-with-help '+term),'SGLT1',false);
  assert.equal(await L('.sequence-item').count(),0);
  await L('.bank-with-help').filter({has:L(term)}).locator('[data-add]').click();
  await explain(L('.sequence-item '+term),'SGLT1');
  assert.equal(await L('.sequence-item').count(),1);
  for(const [route,ids] of [['sucrose',['GLUT5','GLUT2','GLUT4']],['protein',['PepT1']]]){
   await click('[data-route="'+route+'"]');
   for(const id of ids)await explain(L('.bank-with-help [data-terms~="'+id+'"]').first(),id);
  }
  await p.goto(base+'/?mode=lab&view=quiz');await wait('.question-block');
  assert.equal(await L('.question-block .term-help').count(),0);
  await click('[data-action="check-quiz"]');
  assert.equal(await L('.question-block .term-help,.question-block .feedback,.correct').count(),0);
  for(const row of await L('.question-block').all())await row.locator('input').first().check();
  await click('[data-action="check-quiz"]');
  await explain(L('.question-block '+term).first(),'SGLT1');
  await p.goto(base+'/?mode=starch-check');await wait('.sa-question');
  assert.equal(await L('.sa-question .term-help').count(),0);
  for(const row of await L('.sa-question').all())await row.locator('input').first().check();
  await click('[data-assess-action="check"]');
  await explain(L('.sa-question '+term).first(),'SGLT1');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS contextual definitions, inert answers and assembly, keyboard focus, quiz gating on mobile and desktop');
 let links=0;
 for(const c of campaigns){
  let q=createQuest(c.id);
  for(const s of c.scenes.slice(0,-1))q=advanceQuest(chooseAction(q,c,s.choices.find(x=>x.correct).id),c);
  for(const e of c.scenes.at(-1).choices.filter(x=>x.correct)){
   for(const sel of ['.q-primary-next a','.q-bottom-nav a']){
    await seed(q,c);
    await click('[data-choice="'+e.id+'"]');
    await click('[data-action="next"]');
    for(const s of cellSteps(c.id,e.ending.id)){
     await click('.q-theory [data-action="ready-scene"]');
     await click('[data-choice="'+s.choices.find(x=>x.correct).id+'"]');
     await click('[data-action="next"]');
    }
    await wait('.q-cell-fate');
    const raw=await save();
    assert(await visible(L('.q-primary-next a')),c.id+' CTA below fold');
    await click(sel);
    const expected=c.id+':'+e.ending.id;
    assert.equal(await read(),expected);
    await p.reload();
    assert.equal(await read(),expected);
    await p.goBack();await wait('.q-cell-fate');
    assert.equal(await save(),raw);
    links++;
   }
  }
 }
 console.log('PASS',links,'links, reloads and returns');
 for(const [width,height] of [[375,667],[390,844],[1366,768],[1440,900]]){
  await p.setViewportSize({width,height});
  await seed(createQuest('starch'),campaigns[0]);
  await L('.q-game-board').evaluate(x=>x.scrollIntoView({block:'start'}));
  const answer=width<=760?'data-choice':'data-quick';
  if(width>760){
   assert(await visible(L('.q-answer-toggle')));
   await click('.q-answer-toggle');
  }
  assert.equal(await L('['+answer+']').count(),3);
  await click('['+answer+'="pepsin"]');
  assert(await visible(L('.q-error-toast')));
  await p.keyboard.press('Escape');
  assert(await L('['+answer+'="pepsin"]').evaluate(x=>document.activeElement===x));
  await click('['+answer+'="amylase"]');
  assert(await visible(L('[data-action="next"]')));
  await p.goto(base+'/?mode=lab&view=build');
  await click('[data-action="validate"]');
  await click('[data-action="show-solution"]');await wait('.model-answer');
  await click('[data-route="fat"]');
  assert.equal(await L('.model-answer').count(),0);
  await click('[data-action="validate"]');await click('[data-action="show-solution"]');
  await L('#branch-select').selectOption('storage');
  assert.equal(await L('.model-answer').count(),0);
  await click('[data-add]');await click('[data-add]');await click('[data-add]');
  if(width<760)await click('[data-jump="assembled-steps"]');
  const ids=()=>L('.sequence-item>span:nth-child(2)').allTextContents();
  const original=await ids();
  await click('[data-move="1"][data-direction="-1"]');
  await p.reload();await wait('.sequence-item');
  assert.deepEqual(await ids(),[original[1],original[0],original[2]]);
  await click('[data-move="0"][data-direction="1"]');
  assert.deepEqual(await ids(),original);
  await p.goto(base+'/?mode=lab&view=quiz');await wait('.question-block');
  for(const row of await L('.question-block').all())await row.locator('input').last().check();
  await click('[data-action="check-quiz"]');
  assert.equal(await L('.question-block .feedback').count(),14);
  const loc=L('.question-block').nth(8).locator('input').first();
  await loc.scrollIntoViewIfNeeded();
  const y=()=>loc.evaluate(x=>x.getBoundingClientRect().top);
  const old=await y();await loc.check();
  const delta=Math.abs(await y()-old);
  console.log(width,'quiz anchor delta:',delta);
  assert(delta<=2&&await visible(loc));
  assert.deepEqual(errors,[]);
 }
 console.log('PASS answer list, error focus, solution reset, reorder, quiz anchor');
}finally{await browser.close()}
