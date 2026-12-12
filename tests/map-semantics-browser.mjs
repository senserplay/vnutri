import {cellSteps} from '../src/cell-journey.js';
/** Map action semantics: run with npm start and PLAYWRIGHT_MODULE pointing to Playwright. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {campaigns} from '../src/quest-data.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://localhost:4173';
const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER_CHANNEL||'chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const page=await context.newPage();page.setDefaultTimeout(7000);
const passes=[],failures=[],errors=[],resources=[],aborted=[],screenshots=[];let checkedChoices=0,checkedScenes=0;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)resources.push(`${r.status()} ${r.url()}`)});page.on('requestfailed',r=>{const v={url:r.url(),error:r.failure()?.errorText};(v.error==='net::ERR_ABORTED'?aborted:resources).push(v)});
await mkdir('docs/qa/map-semantics',{recursive:true});
const state=()=>page.evaluate(()=>Object.values(localStorage).map(v=>{try{return JSON.parse(v)}catch{return null}}).find(v=>v&&typeof v.campaignId==='string'&&typeof v.index==='number'));
const token=()=>page.locator('.qmap-traveler').evaluate(el=>({x:Number(el.dataset.mapX),y:Number(el.dataset.mapY),compartment:el.dataset.compartment||null}));
const action=n=>page.locator(`[data-action="${n}"]`).first().click();
async function learn(){for(const n of ['ready-intro','ready-scene'])if(await page.locator(`[data-action="${n}"]`).count())await action(n)}
async function shot(name){if(process.env.SKIP_SCREENSHOTS==='1')return;await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.waitForTimeout(150);await page.evaluate(()=>scrollTo(0,0));const path=`docs/qa/map-semantics/${name}.png`;await page.screenshot({path,fullPage:true});screenshots.push(path)}
try{
for(const [device,viewport]of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
 if(process.env.MOTION_ONLY==='1')continue;await page.setViewportSize(viewport);
 for(const c of campaigns){
  try{
   await page.goto(base);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForLoadState('networkidle');await page.locator(`[data-campaign="${c.id}"]`).click();await action('start');await learn();
   for(const [i,s]of [...c.scenes,...cellSteps(c.id,c.scenes.at(-1).choices.find(x=>x.correct).ending.id)].entries()){
    await learn();const label=`${device}/${s.id}`;
    assert.equal(await page.locator('.qmap-local-actions').count(),0,`${label} local panel remains`);
    assert.equal(await page.locator('[data-choice]').count(),s.choices.length,`${label} choices count`);
    assert.equal(await page.locator('.qmap-board [data-choice]').count(),s.choices.length,`${label} outside-map choice`);

    for(const choice of s.choices){
     const button=page.locator(`[data-choice="${choice.id}"]`);

     const attached=await button.evaluate(el=>{const box=el.getBoundingClientRect(),label=el.querySelector('.qmap-choice-label')?.getBoundingClientRect();return label&&label.left>=box.left-1&&label.right<=box.right+1&&label.top>=box.top-1&&label.bottom<=box.bottom+1});
     assert.ok(attached,`${label}/${choice.id} label is outside button bounds`);
     await button.click({trial:true});
     const hit=await button.evaluate(el=>{const b=el.getBoundingClientRect(),at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {ok:at===el||el.contains(at),target:at?.outerHTML.slice(0,200)}});
     assert.ok(hit.ok,`${label}/${choice.id} center intercepted ${hit.target}`);checkedChoices++;
    }
    if((c.id==='starch'&&['st-mouth','st-exit','st-entry','st-cell','st-cell-entry'].includes(s.id))||s.id==='fa-mouth')await shot(`${device}-${s.id}`);
    const before=await state();
    for(const wrong of s.choices.filter(x=>!x.correct)){
     const button=page.locator(`[data-choice="${wrong.id}"]`);await button.scrollIntoViewIfNeeded();const oldScroll=await page.evaluate(()=>scrollY);const oldToken=await token();await button.click();const after=await state();
     assert.deepEqual(await token(),oldToken,`${label} wrong displaced token`);
     assert.ok(Math.abs(await page.evaluate(()=>scrollY)-oldScroll)<2,`${label} wrong scrolled page`);
     const toast=page.locator('.q-error-toast');assert.ok(await toast.isVisible(),`${label} error toast invisible`);
     const visible=await toast.evaluate(el=>{const b=el.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth});assert.ok(visible,`${label} error toast outside viewport`);assert.equal(after.index,before.index,`${label} wrong advanced`);assert.equal(after.form,before.form,`${label} wrong changed form`);assert.equal(after.status,'playing');if(c.id==='starch'&&i===0)await shot(`${device}-mouthwrong`);await action('close-error');
    }
    const correct=page.locator(`[data-choice="${s.choices.find(x=>x.correct).id}"]`),kind=await correct.getAttribute('data-action-kind'),beforeToken=await token();
    const target=await correct.evaluate(el=>({x:Number(el.dataset.targetX),y:Number(el.dataset.targetY)}));
    await correct.click();assert.equal((await state()).status,'resolved',`${label} correct not resolved`);const afterToken=await token();
    if(kind==='travel'){assert.equal(afterToken.x,target.x,`${label} travel x`);assert.equal(afterToken.y,target.y,`${label} travel y`)}
    else if(kind==='transform'){assert.ok(await page.locator('.qmap-changing').count());assert.equal(afterToken.x,beforeToken.x,`${label} local x`);assert.equal(afterToken.y,beforeToken.y,`${label} local y`);assert.ok(await page.locator('.qmap-outcome').isVisible());}
    else if(kind==='membrane'){assert.equal(afterToken.x,target.x);assert.equal(afterToken.y,target.y);assert.ok(afterToken.compartment&&beforeToken.compartment,`${label} compartment labels absent`);assert.notEqual(afterToken.compartment,beforeToken.compartment,`${label} membrane did not cross`)}
    else assert.fail(`${label} unsupported action kind ${kind}`);
    await action('next');checkedScenes++;
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false,`${label} overflow`);
   }
   assert.equal((await state()).status,'complete');passes.push(`${device}/${c.id}: all scene choices clickable and campaign complete`);console.log('PASS',passes.at(-1));
  }catch(e){failures.push({name:`${device}/${c.id}`,error:e.message});console.error('FAIL',device,c.id,e.message)}
 }
}
if(errors.length||resources.length)failures.push({name:'Runtime/resource errors',errors,resources});
}finally{
 await writeFile(process.env.MOTION_ONLY==='1'?'docs/qa/map-semantics/motion-results.json':'docs/qa/map-semantics/browser-results.json',JSON.stringify({date:new Date().toISOString(),baseURL:base,browser:await browser.version(),checkedScenes,checkedChoices,passes,failures,errors,resources,aborted,screenshots},null,2));await browser.close();console.log(JSON.stringify({passed:passes.length,failed:failures.length,checkedScenes,checkedChoices}));if(failures.length)process.exitCode=1;
}
