import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await mkdir('docs/qa/service-design',{recursive:true});
const base='http://localhost:4173/';
const surfaces=[['game',''],['checks','?mode=checks'],['starch','?mode=starch-check'],...['learn','build','experiments','compare','quiz','results'].map(v=>[v,'?mode=lab&view='+v])];
for(const width of [1440,390]){
 await page.setViewportSize({width,height:950});
 let brand;
 for(const [name,url] of surfaces){
  await page.goto(base+url);await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.endsWith('service-theme.css')));await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>getComputedStyle(document.querySelector('.q-logo')).color==='rgb(255, 146, 109)');
  const current=await page.locator('.q-brand').innerHTML();if(!brand)brand=current;assert.equal(current,brand,name+' logo differs');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+width);
  assert.equal(await page.getByText('О проекте',{exact:true}).count(),0);
  await page.screenshot({path:`docs/qa/service-design/${name}-${width}.png`,fullPage:false});
 }
 await page.goto(base);await page.locator('[data-action="start"]').click();
 const art=await page.locator('.q-briefing-art').boundingBox();await page.locator('.q-glossary summary').click();
 const expanded=await page.locator('.q-briefing-art').boundingBox();assert.equal(art.height,expanded.height,'glossary changes image height');assert.equal(art.width,expanded.width);
 await page.screenshot({path:`docs/qa/service-design/glossary-${width}.png`,fullPage:true});
 await page.evaluate(()=>localStorage.clear());
}
await page.goto(base+'?mode=lab&view=build');await page.locator('[data-add]').first().click();assert.equal(await page.locator('.sequence-item').count(),1);
await page.locator('[data-action="validate"]').click();await page.locator('.feedback').waitFor();
await page.locator('[data-view="experiments"]').click();await page.locator('[data-action="condition-changed"]').click();await page.locator('input[name="prediction"]').first().check();await page.locator('[data-action="run-experiment"]').click();await page.locator('.changed-stage').waitFor();
await page.locator('[data-view="quiz"]').click();await page.locator('[data-question]').first().check();await page.locator('[data-action="check-quiz"]').click();assert(await page.locator('.feedback').count()>0);
assert.deepEqual(errors,[]);console.log('PASS 18 screen checks; shared brand, mobile overflow, glossary dimensions, builder, experiment, quiz; zero JS errors');await browser.close();
