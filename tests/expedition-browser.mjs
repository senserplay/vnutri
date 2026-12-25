import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {expeditionGraph} from '../src/expedition/routes.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try{
 for(const width of (process.env.MOBILE_ONLY?[390]:[1366,390])){
  const page=await browser.newPage({viewport:{width,height:width===390?844:768},reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  const click=selector=>page.locator(selector).first().click();
  const shot=async key=>{
   if(process.env.SHOTS&&['fa-mouth','pr-stomach','distribute','fa-bile','pr-liver','fa-lymph','fa-exit','fa-lpl','su-entry','pr-entry','cell-urea','brainGas','fa-cell'].includes(key)){
    await page.screenshot({path:'output/playwright/exp-'+width+'-'+key+'.png',fullPage:true});
   }
  };
  let n=0;
  for(const campaign of campaigns){
   const {scenes,first}=expeditionGraph(campaign.id);
   const paths=[];
   function collect(key,path){
    if(!key){paths.push(path);return}
    scenes[key].choices.forEach((c,i)=>{if(c.correct)collect(c.next,[...path,[key,i]])});
   }
   collect(first,[]);
   const seen=new Set();
   for(const path of paths){
    await page.goto(base+'/?campaign='+campaign.id);
    await click('[data-action=start]');
    await click('[data-action=ready-intro]');
    if(!n){
     await page.locator('#auto-theory').uncheck();
     await click('.q-theory [data-action=ready-scene]');
     await click('#answers .choice');
     await page.locator('#error:visible').waitFor();
     await page.keyboard.press('Escape');
     assert.equal(await page.locator('#error').isVisible(),false);
    }
    for(const [key,i] of path){
     await page.locator('.expedition[data-scene="'+key+'"]').waitFor();
     if(!seen.has(key)){
      seen.add(key);
      await shot(key);
      const issues=await page.evaluate(()=>{
       const rects=Array.from(document.querySelectorAll('.choice'),b=>b.getBoundingClientRect());
       const overlap=rects.some((r,i)=>rects.slice(i+1).some(t=>t.right>r.left+1&&t.left<r.right-1&&t.top<r.bottom-1&&t.bottom>r.top+1));
       return {overlap,overflow:document.documentElement.scrollWidth>innerWidth+1,clipped:rects.some(r=>r.x<0||r.right>innerWidth+1),count:rects.length};
      });
      assert.deepEqual(issues,{overlap:false,overflow:false,clipped:false,count:scenes[key].choices.length},key+' '+width+' '+JSON.stringify(issues));
     }
     if(!n&&key==='swallow'){
      await click('#back');
      await page.locator('[data-action=return-current]').waitFor();
      await click('#theory');await click('.q-theory [data-action=ready-scene]');
      await click('[data-action=return-current]');
      await page.reload();await page.locator('.expedition[data-scene=swallow]').waitFor();
      await click('[data-action=journal]');await click('.q-journal-list button');
      await page.locator('.expedition[data-scene=st-mouth]').waitFor();
      await click('[data-action=return-current]');
     }
     if(key==='distribute')await page.locator('[data-pin="'+i+'"] .pin').click();
     else await page.locator('[data-option="'+i+'"]').click();
     await page.locator('#next:visible').waitFor();
     if(key==='fa-exit'){await page.reload();await page.locator('#next:visible').waitFor()}
     await click('#next');
    }
    await page.locator('.q-complete').waitFor();
    const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('nutrient-quest-v1')));
    assert.equal(result.ending.id,scenes[path.at(-1)[0]].choices[path.at(-1)[1]].ending.id);
    assert.equal(result.mistakes,n?0:1);
    assert.equal(result.score,path.length*100-(n?0:20));
    await click('.q-complete .q-primary-next a');
    await page.locator('#branch-select').waitFor();
    assert.equal(await page.locator('#branch-select').inputValue(),result.ending.id);
    assert.equal(new URL(page.url()).searchParams.get('route'),campaign.id);
    n++;
   }
   console.log(width,campaign.id,paths.length,'routes',seen.size,'scenes');
  }
  assert.equal(n,19);
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
