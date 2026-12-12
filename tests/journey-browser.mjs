import {cellSteps} from '../src/cell-journey.js';
/** Fresh-profile journey. No saved state is seeded; grader answers come from the app data. */
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {routes,experiments,quiz} from '../src/content.js';
import {starchQuestions} from '../src/starch-assessment-data.js';
import {getRouteSteps} from '../src/engine.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const [width,height] of [[375,667],[390,844],[768,1024],[1366,768]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];
  page.setDefaultTimeout(5000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s).first(),click=async s=>{
   const node=el(s);
   if(width===1366){await node.focus();await page.keyboard.press('Enter')}
   else await node.click();
  };
  const act=id=>click('[data-action="'+id+'"]');
  const screen=async (s,full=true)=>{
   await el(s).waitFor();await page.evaluate(()=>document.fonts.ready);
   const box=await el(s).boundingBox();
   assert(box&&box.x>=-1&&box.x+box.width<=width+1&&box.y>=-1&&(full?box.y+box.height<=height+1:box.y<height),width+' '+s+': '+JSON.stringify(box));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow: '+s);
   return Math.round(box.y);
  };
  const save=()=>page.evaluate(()=>localStorage.getItem('nutrient-quest-v1'));
  const campaign=campaigns.find(c=>c.id==='starch');
  const metrics={};
  await page.goto(base);
  await screen('[data-action=start]');
  await act('start');metrics.intro=await screen('[data-action=ready-intro]');
  await act('ready-intro');
  for(const [i,scene] of [...campaign.scenes,...cellSteps(campaign.id,'energy')].entries()){
   await click('.q-theory [data-action=ready-scene]');
   if(i===2){
    const unchanged=await save();
    await page.reload();await screen('.q-history-controls [data-terms~="SGLT1"]');
    assert.equal(await save(),unchanged);
    await act('previous-step');assert.equal(await page.locator('[data-choice]').count(),0);
    await act('return-current');await act('menu');
    await screen('[data-action=continue]');await act('continue');
    assert.equal(await save(),unchanged);
   }
   const idx=scene.choices.findIndex(c=>c.correct);
   if(width===1366)await page.keyboard.press(String(idx+1));
   else await click('[data-choice="'+scene.choices[idx].id+'"]');
   await screen('[data-action=next]');await act('next');
  }
  await screen('.q-primary-next a');await click('.q-primary-next a');
  metrics.card=await screen('[data-add]',false);
  const branch=await el('#branch-select').inputValue();
  const steps=getRouteSteps(routes.find(r=>r.id==='starch'),branch);
  for(const step of steps)await click('[data-add="'+step.id+'"]');
  metrics.validate=await screen('[data-action=validate]');await act('validate');
  await screen('.build-feedback [href*="checks"]');
  await act('clear-build');await page.keyboard.press('Escape');
  assert.equal(await page.locator('.sequence-item').count(),steps.length);
  await act('to-experiments');
  const example=experiments.find(e=>e.id==='amylase');
  assert.equal(await el('.experiment-scenario h2').innerText(),example.name);
  await el('.prediction input[value="'+example.answer+'"]').check();await act('run-experiment');
  metrics.checks=await screen('.practice-next [href*="checks"]');
  await page.reload();await el('.experiment-scenario .feedback.success').waitFor();
  assert.equal(await el('.experiment-scenario h2').innerText(),example.name);
  await page.goBack();await el('.build-feedback.success').waitFor();
  await page.goForward();await el('.experiment-scenario .feedback.success').waitFor();
  await click('.practice-next [href*="checks"]');
  await click('[href*="starch-check"]');await el('#starch-writing').fill('Черновик');
  assert(await el('[data-assess-action=writing-check]').isDisabled());
  assert.equal(await page.locator('.sa-sequence').count(),0);
  for(const [i,q] of starchQuestions.entries()){
   const value=i?q.answer:(q.answer+1)%q.options.length;
   await el('[data-assess-question="'+q.id+'"][value="'+value+'"]').check();
  }
  await click('[data-assess-action=check]');await screen('.sa-results [data-focus-question]');
  await click('.sa-results [data-focus-question]');await screen('.sa-question legend');
  await click('.sa-question [href="#sa-results"]');await screen('#sa-results h2');
  assert.equal(await el('#starch-writing').inputValue(),'Черновик');
  await click('.sa-results [href*="checks"]');await click('[href*="view=quiz"]');
  await el('[data-question]').check();await act('check-quiz');
  assert.equal(await page.locator('.question-block .feedback,.correct,.term-help').count(),0);
  await click('[data-view=results]');assert.equal(await page.locator('.review-list,.result-score').count(),0);
  await act('resume-quiz');assert.equal(await page.evaluate(()=>document.activeElement.dataset.question),quiz[1].id);
  for(const [i,q] of quiz.entries()){
   const value=i?q.answer:(q.answer+1)%q.options.length;
   await el('[data-question="'+q.id+'"][value="'+value+'"]').check();
  }
  await act('check-quiz');await page.reload();await el('.quiz-summary [role=status]').waitFor();
  await act('to-results');await click('[data-review-question]');await el('[data-question="'+quiz[0].id+'"][value="'+quiz[0].answer+'"]').check();
  await act('check-quiz');assert.match(await el('.quiz-summary [role=status]').innerText(),/100%/);
  assert.deepEqual(errors,[]);
  console.log('PASS',width+'x'+height,steps.length,'cards, controls y:',JSON.stringify(metrics));
  await page.close();
 }
}finally{await browser.close()}
