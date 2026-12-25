import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
assert(['127.0.0.1','localhost','vnutri.abelyanin.ru'].includes(new URL(base).hostname));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(4500);
 const click=async selector=>page.locator(selector).click();
 const seen=async part=>page.locator('.lit[data-part="'+part+'"]').count();
 const check=async (expected,absent=[])=>{
  for(const key of expected)assert(await seen(key),'missing '+key);
  for(const key of absent)assert.equal(await seen(key),0,'unexpected '+key)
 };
 const shot=async label=>{
  if(process.env.ATLAS_SCREENSHOTS)await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+label+'.png',fullPage:true})
 };
 const url=base+'/?mode=atlas&demo=1';
 await page.goto(url+'&overview=1');
 await page.locator('#whole[aria-pressed=true]').waitFor();await page.evaluate(()=>document.fonts.ready);
 await shot('cells');
 const sugar=['brain','neuron','barrier','neuronATP','muscleCell','adipose','fatGLUT','backbone','lungs','hepatic'];
 for(const id of ['starch','lactose','sucrose','fat','protein']){
  await click('[data-route='+id+']');
  if(id==='fat')await check(['fatStore','adipose','lymph','muscleCell','lungs'],['neuron','kidneys','fatGLUT']);
  else if(id==='protein')await check(['aaCell','muscleCell','hepatocyte','kidneys','lungs','enzyme'],['neuron','adipose']);
  else await check(sugar,['lymph','hepatocyte','aaCell','kidneys']);
  if(['starch','protein'].includes(id))await shot('cells-'+id)
 }
 const branches={starch:{brain:'brainGas',adipose:'backbone',liver:'hepaticUse',muscle:'glycolysis'},protein:{synthesis:'enzyme',energy:'urea'},fat:{energy:'oxidation',storage:'release'}};
 for(const [id,paths] of Object.entries(branches)){
  await page.goto(url+'&route='+id);
  await click('#finish');
  if(id==='starch')await shot('cells-fork');
  for(const [branch,last] of Object.entries(paths)){
   await click('[data-end='+branch+']');
   if(branch==='muscle'){await click('#next');await click('[data-end=energy]')}
   if(branch==='brain'){await click('#next');await click('#next');await click('#next');await shot('cells-neuron')}
   await click('#finish');
   await check([last]);
   assert.deepEqual(errors,[]);
   await click('#next')
  }
 }
 for(const width of [320,390,768,1280]){
  await page.setViewportSize({width,height:width===320?640:800});
  await page.goto(url+'&overview=0');await click('#finish');
  if(width===390)await shot('cells-phone');
  const box=await page.locator('#viewport').boundingBox();
  const buttons=await page.locator('#options button').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()));
  assert.equal(buttons.length,4);
  for(const [i,b] of buttons.entries()){
   assert(b.x>=box.x&&b.right<=box.x+box.width+1&&b.y>=box.y&&b.bottom<=box.y+box.height+1,JSON.stringify({width,b,box}));
   if(i)assert(buttons[i-1].bottom<b.top)
  }
  await click('[data-end=brain]');await click('#next');await click('#next');await click('#next');
  assert.equal(await page.locator('#lensTitle').innerText(),'Нейрон');
  for(const key of ['#silhouette','#magnification','#lensTitle','#lensEdge']){
   const title=await page.locator(key).boundingBox();
   assert(title.x>=box.x-1&&title.x+title.width<=box.x+box.width+1,key+' outside view');
  }
  if(width===390)await shot('cells-phone-brain');
  await click('#finish');await check(['neuron','lungs'],['muscleCell','muscleGas','lymph','adipose'])
 }
 assert.equal(await page.evaluate(()=>localStorage.length),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: cell routes, filters, brain, adipose, protein and fat outcomes, fork bounds')
}finally{await browser.close()}
