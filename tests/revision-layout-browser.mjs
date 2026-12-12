import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {createQuest,chooseAction,advanceQuest} from '../src/quest-engine.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
const page=await browser.newPage({reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4173';
import {cellSteps} from '../src/cell-journey.js';
const cases=[];
for(const c of campaigns){
 let q=createQuest(c.id);
 for(const s of c.scenes){
  cases.push({s,q,c});
  if(s===c.scenes.at(-1)){
   for(const choice of s.choices.filter(x=>x.correct)){
    let live=advanceQuest(chooseAction(q,c,choice.id),c);
    for(const step of cellSteps(c.id,choice.ending.id)){
     cases.push({s:step,q:live,c});
     live=advanceQuest(chooseAction(live,c,step.choices.find(x=>x.correct).id),c);
    }
   }
  }else q=advanceQuest(chooseAction(q,c,s.choices.find(x=>x.correct).id),c);
 }
}
const failures=[];let count=0;
try{await page.goto(base);for(const [width,height] of [[375,667],[390,844],[1366,768],[1440,900],[2047,708]]){
 await page.setViewportSize({width,height});await page.goto(base);
 for(const {c,s,q} of cases){
  await page.evaluate(({q,c,s})=>{localStorage.setItem('nutrient-quest-v1',JSON.stringify(q));localStorage.setItem('nutrient-theory-v1',JSON.stringify(['started:'+c.id,'intro:'+c.id,...c.scenes.map(s=>s.id),s.id]));},{q,c,s});
  await page.goto(base+'/?resume=1');await page.locator('[data-choice]').first().waitFor({timeout:3000}).catch(async e=>{console.log(width,s.id,errors,(await page.locator('body').innerText()).slice(0,200));throw e});await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>(document.querySelector('.q-history-controls')||document.querySelector('.q-game-board')).scrollIntoView({block:'start'}));
  const problems=await page.locator('.qmap-canvas').evaluate(canvas=>{
   const r=canvas.getBoundingClientRect(),t=canvas.querySelector('.q-traveler').getBoundingClientRect();const out=[];
   const choices=[...document.querySelectorAll('[data-choice]')];
   if(canvas.closest('[data-atlas],[data-local-map]')){
    const paths=[...canvas.querySelectorAll('.qmap-option-path')];
    const pins=[...canvas.querySelectorAll('.q-route-pin')];
    if(paths.length!==3||pins.length!==3)out.push('expected 3 visible candidate routes and markers');
    for(const path of paths){
     const style=getComputedStyle(path),end=path.getPointAtLength(path.getTotalLength());
     if(style.strokeDasharray==='none'||parseFloat(style.strokeWidth)<2||style.opacity==='0')out.push('invisible path');
     const button=choices.find(x=>x.dataset.choice===path.dataset.choiceId);
     const pin=pins.find(x=>x.textContent===button.querySelector('.qmap-choice-key').textContent).getBoundingClientRect();
     const final=new DOMPoint(end.x,end.y).matrixTransform(path.getScreenCTM());
     if(Math.hypot(final.x-(pin.left+pin.width/2),final.y-(pin.top+pin.height/2))>1)out.push('path misses pin');
    }
   }
   if(choices.length!==3)out.push('expected 3 choices');
   if(choices.some(el=>el.getBoundingClientRect().bottom>innerHeight+1))out.push('bottom: '+Math.round(Math.max(...choices.map(el=>el.getBoundingClientRect().bottom))));
   if(innerWidth<=760){
    if(!choices.every(el=>el.closest('.q-compact-actions')&&el.getBoundingClientRect().bottom<=innerHeight+1))out.push('not all choices in view');
   }else if(!document.querySelector('.q-answer-toggle'))out.push('no answer shortcut');
   const labels=[...document.querySelectorAll('.qmap-organ-label,.qs-boundary,.qmap-zone,.qmap-secretion span,.anatomy-pin,.anatomy-entry,.q-blood-source,.q-blood-target'),...Array.from(canvas.querySelectorAll('.q-action-name')).filter(el=>el.offsetWidth)];
   const markers=[...document.querySelectorAll('.q-route-pin,.qmap-traveler')];
   labels.forEach((el,i)=>{
    const a=el.getBoundingClientRect();
    if(parseFloat(getComputedStyle(el).fontSize)<12)out.push('small label: '+el.textContent);
    if(canvas.contains(el)&&(a.top<r.top-1||a.bottom>r.bottom+1||a.left<r.left-1||a.right>r.right+1))out.push('clipped: '+el.textContent);
    for(const other of [...choices,...markers,...labels.slice(i+1)]){
     const b=other.getBoundingClientRect(),dx=Math.min(a.right,b.right)-Math.max(a.left,b.left),dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
     if(dx>1&&dy>1)out.push(el.textContent+' overlaps '+other.className+': '+other.textContent+' ('+Math.round(dx)+'x'+Math.round(dy)+')');
    }
   });
   for(const el of canvas.querySelectorAll('.qmap-move,.qmap-move-group')){const b=el.getBoundingClientRect();const ix=Math.min(b.right,t.right)-Math.max(b.left,t.left),iy=Math.min(b.bottom,t.bottom)-Math.max(b.top,t.top);
    if(canvas.querySelector('.qmap-absorption')&&b.right>r.left+r.width*.435&&b.left<r.left+r.width*.605&&b.bottom>r.top+r.height*.59&&b.top<r.top+r.height*.85)out.push('covers nucleus');
    if(ix>1&&iy>1)out.push('covers token: '+el.textContent.trim());
    if(b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1)out.push('outside map: '+el.textContent.trim());
   }return out;
  });
  if(s.cellStep){
   const selected=s.choices.find(x=>x.correct);
   const pin=page.locator('[data-map-choice="'+selected.id+'"]');
   const local=!s.route&&!s.organelleRoute;
   const body=page.locator('.qmap-canvas');
   const position=()=>body.locator('.qmap-traveler').evaluate(el=>[el.dataset.mapX,el.dataset.mapY]);
   const origin=await position();
   if(local){
    assert.equal(await page.locator('[data-map-choice]').count(),3);
    await pin.click({timeout:2000});
   }else await page.locator('[data-choice="'+selected.id+'"]').click();
   assert.equal(await body.locator('.qmap-option-path').count(),1);
   const path=body.locator('.qmap-option-path');
   assert.equal(await path.getAttribute('data-choice-id'),selected.id);
   assert.equal(await path.getAttribute('data-link'),local?'action':'travel');
   assert.ok(await page.locator('[data-action="next"]').evaluate(el=>el===document.activeElement));
   if(local){
    assert.deepEqual(await position(),origin);
    assert.equal(await body.locator('.q-action-link .q-route-pin').innerText(),String(s.choices.indexOf(selected)+1));
    assert.equal(await body.locator('[data-map-choice]').count(),0);
   }else assert.notDeepEqual(await position(),origin);
  }
  if(problems.length)failures.push({width,scene:s.id,problems});count++;
 }
}assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);console.log(`PASS ${count} active layouts: labels clear of answers, pins and cargo; mobile choices visible`);
}finally{await browser.close()}
