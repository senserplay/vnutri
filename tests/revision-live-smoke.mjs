import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
try{
 await page.goto(base);await page.locator('[data-action="start"]').waitFor();assert.match(await page.locator('[data-action="start"]').innerText(),/Начать с крахмала/);
 await page.locator('.q-intro-art img').evaluate(img=>img.decode());
 assert(await page.locator('.q-intro-art img').evaluate(img=>img.complete&&img.naturalWidth>0&&img.src.includes('v2')));
 await page.locator('[data-action="start"]').click();await page.locator('[data-action="ready-intro"]').click();await page.locator('#theory-dialog [data-action="ready-scene"]').last().click();
 await page.locator('[data-choice="pepsin"]').click();await page.locator('.q-error-toast').waitFor();await page.locator('[data-action="close-error"]').click();
 await page.locator('[data-choice="amylase"]').click();await page.locator('[data-action="next"]').click();await page.locator('#theory-dialog [data-action="ready-scene"]').last().click();
 const progress=await page.evaluate(()=>localStorage.getItem('nutrient-quest-v1'));await page.locator('[data-action="previous-step"]').click();await page.locator('[data-action="return-current"]').click();assert.equal(await page.evaluate(()=>localStorage.getItem('nutrient-quest-v1')),progress);
 await page.goto(base+'/?mode=lab&view=build&route=fat');await page.locator('[data-route="fat"][aria-pressed="true"]').waitFor();
 await page.locator('[data-view="experiments"]').click();assert.equal(await page.locator('[data-experiment]').count(),7);assert.equal(await page.locator('.experiment-scenario details').count(),0);
 await page.goto(base+'/?mode=lab&view=learn#cell-fates');await page.locator('#cell-fates').waitFor();assert.equal(await page.locator('[data-product]').count(),7);
 await page.goto(base+'/?mode=lab&view=quiz');await page.locator('input[data-question="q14"]').first().waitFor();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('PASS live smoke: new map/start/error/history/fat handoff/7 experiments/7 products/14 questions; no HTTP or JS errors');
}finally{await browser.close()}
