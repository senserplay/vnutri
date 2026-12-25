import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {cellSteps} from '../src/cell-journey.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
assert(['127.0.0.1','localhost','vnutri.abelyanin.ru'].includes(new URL(base).hostname));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 const page=await context.newPage();
 page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 const click=async selector=>page.locator(selector).first().click();
 const saved=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 const atlas='/?mode=atlas';
 const inspect=async name=>{
  await page.evaluate(()=>document.fonts.ready);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+name+'.png',fullPage:true});
 };
 const seen=async part=>page.locator('.lit[data-part="'+part+'"]').count();
 await page.goto(base+atlas+'&route=fat');await page.locator('.atlas-welcome').waitFor();
 await inspect('welcome');
 const clean=await saved();
 await click('.atlas-demo');await page.locator('#sitePicker').waitFor();
 assert.equal(await page.locator('#sitePicker option').count(),19);
 await click('#whole');await page.locator('nutrient-atlas #finish').waitFor();
 assert.equal(await page.locator('[data-route]:enabled').count(),5);
 assert.equal(await page.locator('[data-locked]').count(),0);
 await click('#finish');await click('[data-end=muscle]');await click('#next');await inspect('demo');
 await click('[data-end=energy]');await click('#finish');await click('#next');await click('[data-end=reserve]');await click('#finish');
 assert(await seen('glycogen')&&await seen('atp'));
 await click('#whole');await click('[data-route=fat]');assert(await seen('lymph'));assert.equal(await seen('glucose'),0);
 assert.equal(await saved(),clean,'demo wrote browser storage');
 await click('.atlas-status a');await page.locator('.atlas-welcome').waitFor();
 await click('.atlas-links .q-start');
 for(const [n,id] of ['starch','fat','lactose','sucrose','protein'].entries()){
  const campaign=campaigns.find(c=>c.id===id);
  await click('[data-campaign="'+id+'"]');await click('[data-action=start]');await click('[data-action=ready-intro]');
  const ending=campaign.scenes.at(-1).choices.find(c=>c.ending).ending.id;
  for(const scene of [...campaign.scenes,...cellSteps(id,ending)]){
   await click('.q-theory [data-action=ready-scene]');
   const idx=scene.choices.findIndex(c=>c.correct);
   await page.keyboard.press(String(idx+1));
   await page.locator('[data-action=next]').waitFor();
   if(n===0 && scene===campaign.scenes[0]){
    const other=await page.context().newPage();
    await other.goto(base+atlas);
    await other.locator('.atlas-welcome').waitFor({timeout:4000});
    await other.close()
   }
   await click('[data-action=next]');
  }
  await click('.q-complete a[href*="mode=atlas"]');
  await page.locator('nutrient-atlas #finish').waitFor();
  assert.equal(await page.locator('[data-route]:enabled').count(),n+1);
  assert.equal(await page.locator('[data-locked]').count(),4-n);
  assert.equal(await page.locator('[data-route][aria-pressed=true]').getAttribute('data-route'),id);
  if(n===0){
   await click('#finish');await click('[data-end=muscle]');await click('#next');await inspect('unlocked');
   const before=await saved();
   await page.setViewportSize({width:390,height:844});
   const hint=page.locator('.atlas-hint');
   assert(await hint.isVisible());
   assert.match(await hint.innerText(),/пройдите его экспедицию/);
   const popup=page.locator('.lock-notice:visible');
   const checkPopup=async (id,name)=>{
    await popup.waitFor();
    assert((await popup.innerText()).includes('экспедицию «'+name+'»'));
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
    const box=await popup.boundingBox();
    const button=await page.locator('[data-locked='+id+']').boundingBox();
    assert(box.x>=0&&box.x+box.width<=page.viewportSize().width);
    assert(box.y>=0&&box.y+box.height<=page.viewportSize().height);
    assert(Math.abs(box.y-button.y-button.height-10)<2);
    assert(box.x<button.x+button.width/2&&box.x+box.width>button.x+button.width/2)
   };
   await click('[data-locked=lactose]');
   await checkPopup('lactose','Лактоза');
   await click('.lock-notice:visible button');
   assert.equal(await popup.count(),0);
   await click('[data-locked=sucrose]');
   await checkPopup('sucrose','Сахароза');
   await click('.atlas-status strong');
   assert.equal(await popup.count(),0);
   await click('[data-locked=fat]');
   await checkPopup('fat','Жиры');
   assert.equal(await seen('lymph'),0);
   await inspect('locked-phone');
   assert.equal(await saved(),before);
   await click('.lock-notice:visible a');
   await page.locator('.q-campaign.active[data-campaign=fat]').waitFor();
   assert.equal(await saved(),before);
   await page.setViewportSize({width:1366,height:768});
   await page.goBack();
   await page.reload();await page.locator('[data-end=reserve]').waitFor();
   await click('#whole');assert.equal(await seen('lymph'),0);assert(await seen('hepatic'));
   await page.locator('[data-locked=protein]').press('Enter');
   await checkPopup('protein','Белки');
   assert.equal(await seen('pepsin'),0);assert(await seen('hepatic'));
   await inspect('locked');
   await page.keyboard.press('Escape');
   assert.equal(await popup.count(),0);
   assert(await page.locator('[data-locked=protein]').evaluate(el=>el.matches(':focus')));
   const state=await saved();
   await page.goto(base+atlas+'&demo=1');await click('[data-route=fat]');assert(await seen('lymph'));assert.equal(await saved(),state);
   await click('.atlas-status a');await page.locator('#sitePicker').waitFor();
   assert.equal(await page.locator('[data-food]').count(),1);
   assert.equal(await page.locator('[data-food]').getAttribute('data-food'),'starch');
   assert.equal(await page.locator('#sitePicker option[value=kidneys], #sitePicker option[value=bile]').count(),0);
   await click('#whole');await page.locator('[data-end=reserve]').waitFor();
  }
  if(n===1){
   await click('#whole');assert(await seen('lymph')&&await seen('hepatic'));assert.equal(await seen('pepsin'),0);
   assert.deepEqual(await page.locator('[data-food]').evaluateAll(nodes=>nodes.map(el=>el.dataset.food)),['starch','fat']);
   await click('[data-route=starch]');assert.equal(await seen('lymph'),0)
  }
  console.log('Unlocked',id,n+1);
  if(n<4)await page.goto(base+'/');
 }
 await click('#whole');assert(await seen('pepsin')&&await seen('lymph')&&await seen('hepatic'));
 await inspect('complete');
 await page.setViewportSize({width:390,height:844});await page.goto(base+atlas+'&demo=1&overview=0');
 await click('#finish');await inspect('phone');await click('[data-end=muscle]');await click('#next');await click('[data-end=reserve]');
 await click('#finish');assert(await seen('glycogen'));
 assert.deepEqual(errors,[]);
 console.log('PASS: independent demo, all five real campaigns, cumulative access, filters, return, reload and mobile');
}finally{await browser.close()}
