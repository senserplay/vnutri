import {cellSteps} from '../src/cell-journey.js';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {campaigns} from '../src/quest-data.js';
import {createQuest,chooseAction,advanceQuest} from '../src/quest-engine.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.TEST_BASE_URL||'http://localhost:4173';
const save=()=>page.evaluate(()=>localStorage.getItem('nutrient-quest-v1'));
await mkdir('docs/qa/revision',{recursive:true});
try {
 await page.goto(base);await page.locator('[data-action="start"]').waitFor();
 assert.match(await page.locator('[data-action="start"]').innerText(),/Начать с крахмала/);
 for(const c of campaigns){
  let q=createQuest(c.id);
  q=chooseAction(q,c,c.scenes[0].choices.find(x=>!x.correct).id);
  q=advanceQuest(chooseAction(q,c,c.scenes[0].choices.find(x=>x.correct).id),c);
  await page.evaluate(({q,c})=>{localStorage.setItem('nutrient-quest-v1',JSON.stringify(q));localStorage.setItem('nutrient-theory-v1',JSON.stringify(['intro:'+c.id,...c.scenes.map(s=>s.id)]));},{q,c});
  await page.goto(base+'/?resume=1');await page.locator('[data-action="previous-step"]').waitFor();
  const before=await save();await page.locator('[data-action="previous-step"]').click();
  assert.equal(await page.locator('.q-game-board').getAttribute('data-stage'),c.scenes[0].id);
  assert.equal(await page.locator('[data-choice]').count(),0);assert.equal(await page.locator('[data-action="next"]').count(),0);
  await page.keyboard.press('1');assert.equal(await save(),before);
  await page.locator('[data-action="review-theory"]').click();await page.locator('#theory-dialog[open]').waitFor();
  await page.keyboard.press('Escape');assert.equal(await save(),before);
  await page.locator('[data-action="return-current"]').click();
  assert.equal(await page.locator('.q-game-board').getAttribute('data-stage'),c.scenes[1].id);assert.equal(await save(),before);
  await page.reload();await page.locator('.q-game-board').waitFor();assert.equal(await save(),before);
  for(const ending of c.scenes.at(-1).choices.filter(x=>x.correct)){
   // Previous release: the last food decision completed the journey.
   let legacy=createQuest(c.id);
   for(const s of c.scenes.slice(0,-1))legacy=advanceQuest(chooseAction(legacy,c,s.choices.find(x=>x.correct).id),c);
   legacy={...chooseAction(legacy,c,ending.id),status:'complete'};
   await page.evaluate(q=>localStorage.setItem('nutrient-quest-v1',JSON.stringify(q)),legacy);
   await page.goto(base+'/?resume=1');
   await page.locator('[data-action="continue-cell"]').click();
   await page.locator('#theory-dialog[open]').waitFor({timeout:4000});
   assert.equal(await page.locator('.q-game-board').getAttribute('data-stage'),cellSteps(c.id,ending.ending.id)[0].id);
   assert.equal(JSON.parse(await save()).score,legacy.score);
   assert.equal(JSON.parse(await save()).index,c.scenes.length);
   await page.reload();await page.locator('.q-game-board').waitFor();
   assert.equal(JSON.parse(await save()).ending.id,ending.ending.id);
   let done=createQuest(c.id);const path=[...c.scenes,...cellSteps(c.id,ending.ending.id)];for(const s of path)done=advanceQuest(chooseAction(done,c,s===c.scenes.at(-1)?ending.id:s.choices.find(x=>x.correct).id),c);
   await page.evaluate(q=>localStorage.setItem('nutrient-quest-v1',JSON.stringify(q)),done);
   await page.goto(base+'/?resume=1');await page.locator('.q-cell-fate').waitFor();
   assert(await page.locator('.q-cell-fate li').count()>=2);
   const completed=await save();await page.locator('[data-action="last-step"]').click();
   assert.equal(await page.locator('.q-game-board').getAttribute('data-stage'),path.at(-1).id);
   assert.equal(await page.locator('[data-action="next"]').count(),0);await page.locator('[data-action="return-current"]').click();assert.equal(await save(),completed);
   if(c.id==='protein'&&ending.ending.id==='energy')for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});await page.screenshot({path:`docs/qa/revision/final-${width}.png`,fullPage:true});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }
  }
  console.log('PASS history, reload, two finales',c.id);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
