import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
assert(['127.0.0.1','localhost','vnutri.abelyanin.ru'].includes(new URL(base).hostname));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.setDefaultTimeout(3500);
 const click=selector=>page.locator(selector).click();
 const demo=base+'/?mode=atlas&demo=1';
 const inspect=async name=>{
  await page.evaluate(()=>document.fonts.ready);
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+name+'.png',fullPage:true});
 };
 const title=()=>page.locator('#lensTitle').innerText();
 await page.goto(demo+'&overview=0');
 await page.locator('#lensTitle').waitFor();
 await inspect('sil-start');
 assert.equal(await title(),'Полость рта');
 const fixed=await page.locator('#silhouette').boundingBox();
 await click('#next');
 await inspect('sil-stomach');
 await click('#next');await click('#next');await click('#next');
 await inspect('sil-enter');
 assert.equal(await title(),'Энтероцит');
 assert.deepEqual(await page.locator('#silhouette').boundingBox(),fixed);
 await click('#finish');await inspect('sil-fork');
 await click('[data-end=brain]');await click('#next');await click('#next');await click('#next');
 await inspect('sil-brain');
 await click('#whole');await inspect('sil-all');
 assert.equal(await page.locator('#leaders path').count(),0);
 assert.equal(await page.locator('[data-label].open').count(),12);
 const label=page.locator('[data-label="bowel"]');
 await label.hover();
 await label.press('Enter');
 assert.equal(await title(),'Кишечная ворсинка');
 const box=await label.boundingBox(),text=await label.locator('text').first().boundingBox();
 assert(box.width<=text.width+30&&box.height<42,'focus includes a leader or a neighbouring label');
 await inspect('sil-label');
 await page.locator('[data-label="brain"]').press('Enter');
 assert.equal(await title(),'Головной мозг');
 await click('#nextSite');
 assert.equal(await title(),'Нейрон');
 await inspect('sil-neuron');
 await click('#zoom');await click('#zoom');
 for(const w of [390,320,768,1440]){
  await page.setViewportSize({width:w,height:w===320?640:844});
  await page.goto(demo+'&overview=1');
  await page.locator('#whole[aria-pressed=true]').waitFor();
  await inspect('sil-full-'+w);
  await click('#nextSite');
  assert.equal(await title(),'Энтероцит');
  await inspect('sil-zoom-'+w);
 }
 for(const route of ['lactose','sucrose','protein','fat']){
  await page.goto(demo+'&route='+route);
  await page.locator('#lensTitle').waitFor();
  assert.equal(await title(),'Полость рта');
  assert.equal(await page.locator('.open[data-label]').count(),1);
  await click('#next');
  assert.equal(await title(),'Желудок')
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: fixed silhouette, connected lens, direct and keyboard-accessible inspection, mobile')
}finally{await browser.close()}
