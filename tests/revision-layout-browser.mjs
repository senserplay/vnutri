import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {createQuest,chooseAction,advanceQuest} from '../src/quest-engine.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
const page=await browser.newPage({reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
const failures=[];let count=0;
try{await page.goto(base);for(const width of [1440,390]){
 await page.setViewportSize({width,height:900});
 for(const c of campaigns){let q=createQuest(c.id);for(const s of c.scenes){
  await page.evaluate(({q,c})=>{localStorage.setItem('nutrient-quest-v1',JSON.stringify(q));localStorage.setItem('nutrient-theory-v1',JSON.stringify(['started:'+c.id,'intro:'+c.id,...c.scenes.map(s=>s.id)]));},{q,c});
  await page.goto(base+'/?resume=1');await page.locator('[data-choice]').first().waitFor();await page.evaluate(()=>document.fonts.ready);
  const problems=await page.locator('.qmap-canvas').evaluate(canvas=>{
   const r=canvas.getBoundingClientRect(),t=canvas.querySelector('.q-traveler').getBoundingClientRect();const out=[];
   for(const el of canvas.querySelectorAll('.qmap-move,.qmap-move-group')){const b=el.getBoundingClientRect();const ix=Math.min(b.right,t.right)-Math.max(b.left,t.left),iy=Math.min(b.bottom,t.bottom)-Math.max(b.top,t.top);
    if(ix>1&&iy>1)out.push('covers token: '+el.textContent.trim());
    if(b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1)out.push('outside map: '+el.textContent.trim());
   }return out;
  });
  if(problems.length)failures.push({width,scene:s.id,problems});count++;
  q=advanceQuest(chooseAction(q,c,s.choices.find(x=>x.correct).id),c);
 }}
}assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);console.log(`PASS ${count} active layouts: no choice covers cargo or leaves map after positioning change`);
}finally{await browser.close()}
