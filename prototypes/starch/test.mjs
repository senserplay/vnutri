import {scenes} from './scenes.mjs';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.STARCH_URL||new URL('../../output/starch/index.html',import.meta.url).href;
const br=await chromium.launch({channel:'chrome',headless:true});
try{
 const p=await br.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 p.setDefaultTimeout(2800);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const q=s=>p.locator(s);
 await p.goto(url);
 // Check the automatic theory dialog before switching to manual review.
 await q('.go').click();
 await q('[data-choice="1"]').click();
 await q('#next').click();
 assert.match(await q('dialog[open]').innerText(),/перистальтикой/);
 await q('#auto').uncheck();
 await q('.go').click();
 await p.evaluate(()=>document.fonts.ready);
 const jump=async k=>{await q('#jump').click();await q('[data-go="'+k+'"]').click()};
 const chosen=new Set();
 const walk=async (start,route)=>{
  let id=start;
  await jump(id);
  while(id){
   const s=scenes[id];
   assert.equal(await q('body').getAttribute('data-scene'),id);
   let i=s.choices.findIndex(c=>c.ok);
   if(id==='distribute'||id==='st-cell')i=route.shift();
   if(!chosen.has(id)){
    await q('#theory').click();
    assert.deepEqual(await q('dialog[open] p').allTextContents(),s.lesson,id);
    for(const text of [...s.lesson,...s.choices.map(c=>c.info)])assert.match(text,/[а-яё]/iu,id);
    await q('.go').click();
    for(const [wrong,choice] of s.choices.entries()){
     if(choice.ok)continue;
     const before=await q('#chip').getAttribute('transform');
     await q('[data-choice="'+wrong+'"]').click();assert(await q('#error').isVisible());
     assert.equal(await q('#error span').innerText(),choice.info);
     assert.equal(await q('#chip').getAttribute('transform'),before);
     await q('#error button').click();
    }
   }
   chosen.add(id);
   await q('[data-choice="'+i+'"]').click();await q('#next').waitFor();
   assert((await q('#status').innerText()).includes(s.choices[i].info),id);
   assert(await q('[data-choice="'+i+'"]').isDisabled());
   await q('#next').click();id=s.choices[i].next
  }
  await q('dialog[open] .finish').waitFor();await p.keyboard.press('Escape');
 };
 await walk('st-mouth',[0,0]);await walk('distribute',[0,2]);for(const i of [1,2,3])await walk('distribute',[i]);
 assert.equal(chosen.size,26);
 console.log('5 endings, 26 scenes, wrong answers OK');
 if(process.env.SHOTS){
 for(const [w,h] of [[1366,768],[390,844],[768,850],[320,640],[1440,900]]){
  await p.setViewportSize({width:w,height:h});
  for(const key of Object.keys(scenes)){
   await p.evaluate(k=>enter(k),key);
   const fails=await p.evaluate(()=>{
    const rect=n=>n.getBoundingClientRect();
    const arr=[...document.querySelectorAll('.choice')].map(rect);
    const bad=arr.some((b,i)=>b.x<0||b.right>innerWidth+1||arr.slice(i+1).some(c=>b.x<c.right&&b.right>c.x&&b.y<c.bottom&&b.bottom>c.y));
    const area=rect(document.querySelector('#map'));
    return [bad,document.body.scrollWidth>innerWidth,[...document.querySelectorAll('[data-pin],#chip')].some(n=>{const r=rect(n);return r.left<area.left-1||r.top<area.top-1||r.bottom>area.bottom+1||r.right>area.right+1})]
   });
   if(fails.some(Boolean))errors.push([key,w,fails]);
   if((w===1366&&['st-mouth','swallow','st-stomach','distribute','cell-carbon','st-entry','st-exit','st-amylase','st-portal','st-cell','brainGas','brainEntry','cell-glycolysis'].includes(key))||(w===390&&['st-entry','distribute','cell-carbon','st-mouth'].includes(key))){
    await p.screenshot({path:'output/playwright/starch-'+w+'-'+key+'.png',fullPage:true})
   }
  }
 }
 }
 await p.setViewportSize({width:1280,height:800});
 await jump('distribute');
 await q('[data-organ=brain]').click({position:{x:28,y:24}});
 await q('#next').click();
 assert.equal(await q('body').getAttribute('data-scene'),'brainBarrier');
 await jump('st-mouth');
 await q('#chip').dragTo(q('[data-choice="1"]'));
 await q('#next').waitFor();
 await jump('st-entry');
 await p.keyboard.press('2');await q('#next').click();
 assert.equal(await q('body').getAttribute('data-scene'),'st-exit');
 // Both vessels must be visible deep inside the lens. Express the target
 // zones in the original 750 x 500 illustration, independent of screen size.
 const checkExit=async()=>{
  await jump('st-exit');
  const targets=await p.evaluate(()=>{
   const image=document.querySelector('#scene use[href="#enter"]').transform.baseVal.consolidate().matrix;
   const lens=document.querySelector('#window circle');
   return [0,2].map(i=>{
    const d=document.querySelector('[data-line="'+i+'"] .path');
    const end=d.getPointAtLength(d.getTotalLength());
    const local=end.matrixTransform(image.inverse());
    const margin=lens.r.baseVal.value-Math.hypot(end.x-lens.cx.baseVal.value,end.y-lens.cy.baseVal.value);
    return {x:local.x,y:local.y,margin}
   })
  });
  for(const [i,t] of targets.entries()){
   assert(t.margin>60,'Target near the lens edge');
   assert(t.x>563&&t.x<698&&Math.abs(t.y-[180,360][i])<24,'Path outside the vessel');
  }
  await q('[data-choice="0"]').click();await q('#next').waitFor();
  assert(await p.evaluate(()=>{
   const d=document.querySelector('[data-line="0"] .path'),end=d.getPointAtLength(d.getTotalLength());
   const m=document.querySelector('#chip').transform.baseVal.consolidate().matrix;
   return Math.hypot(m.e-end.x,m.f-end.y)<1
  }));
 };
 await p.setViewportSize({width:390,height:844});await checkExit();
 await p.setViewportSize({width:1280,height:800});
 await p.emulateMedia({reducedMotion:'no-preference'});
 await checkExit();
 await jump('cell-carbon');
 await q('[data-pin="1"] circle').click();await q('#next').waitFor();
 assert(await p.evaluate(()=>{const path=document.querySelector('[data-line="1"] .path'),t=path.getPointAtLength(path.getTotalLength()),m=document.querySelector('#chip').transform.baseVal.consolidate().matrix;return Math.hypot(m.e-t.x,m.f-t.y)<1}));
 await jump('st-portal');await q('[data-choice="2"]').click();await q('#next').waitFor();await q('#next').click();await q('#back').click();
 assert.equal(await q('body').getAttribute('data-scene'),'st-portal');
 assert.deepEqual(errors,[]);
 console.log('PASS: movement, errors, history, layout')
}finally{await br.close()}
