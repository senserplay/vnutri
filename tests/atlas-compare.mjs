import assert from 'node:assert/strict';
import {comparisons} from '../prototypes/atlas/comparisons.js';
import {campaigns} from '../src/quest-data.js';
import {routeTree} from '../src/atlas/segments.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.COMPARE_URL||new URL('../../Сравнение веществ — 19 участков.html',import.meta.url).href;
const br=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const sites=Object.keys(comparisons);
const parts=path=>path.steps.flatMap(s=>s.parts.concat(...Object.values(s.choices||{}).map(parts)));
const coverage={stomach:['upper'],hepatocyte:['hepatocyte','hepatic','galLiver','frLiver'],system:['system','venous']};
const routes=campaigns.map(routeTree);
assert.equal(sites.length,19);
for(const route of routes){
 const visited=new Set(parts(route));
 for(const site of sites)assert.equal(!!comparisons[site][2][route.id],(coverage[site]||[site]).some(x=>visited.has(x)),route.id+' / '+site)
}
try{
 const page=await br.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(4000);
 const q=selector=>page.locator(selector);
 const res=await page.goto(url);
 assert(res.ok());
 await q('#sitePicker').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 const jump=site=>q('#sitePicker').selectOption(site);
 assert.equal(await q('#sitePicker option').count(),19);
 let total=0;
 for(const site of sites){
  await jump(site);
  const rows=comparisons[site][2];
  assert.equal(await q('[data-food]').count(),Object.keys(rows).length);
  for(const [id,[,,detail]] of Object.entries(rows)){
   const row=q('[data-food="'+id+'"]');
   await row.click();
   assert.equal(await row.getAttribute('aria-pressed'),'true');
   assert((await q('#info').innerText()).includes(detail));
   assert(await q('.trail.traced').count()>0);
   total++;
  }
 }
 console.log(total,'route/site combinations');
 await jump('muscleCell');
 for(const route of routes){
  await q('[data-route='+route.id+']').click();
  assert.equal(await q('#sitePicker').inputValue(),'muscleCell');
  const expected=sites.filter(site=>comparisons[site][2][route.id]);
  assert.equal(await q('#sitePicker option').count(),expected.length);
  for(const site of expected){
   await jump(site);
   assert.equal(await q('[data-food]').count(),1);
   assert.equal(await q('[data-food]').getAttribute('data-food'),route.id);
  }
  await jump('muscleCell')
 }
 await q('#allRoutes').click();
 await q('[data-label=bowel]').press('Enter');
 await q('[data-food=fat]').click();
 assert.equal(await q('#vesselMarks .blood').evaluate(el=>el.style.opacity),'0.22');
 await q('#nextSite').click();
 assert.equal(await q('#sitePicker').inputValue(),'enter');
 await q('#whole').click();
 assert.equal(await q('[data-food]').count(),0);
 await q('#finish').click();await q('[data-end=brain]').click();
 await q('#next').click();
 assert.equal(await q('#lensTitle').innerText(),'Головной мозг');
 await q('#whole').click();
 if(process.env.CHECK_LAYOUT){
  const issues={};
  for(const [width,height] of [[1440,900],[1366,768],[1024,768],[768,1024],[390,844],[320,640],[701,900],[1920,1080]]){
   await page.setViewportSize({width,height});
   for(const site of sites){
    await jump(site);
    const bad=await q('.canvas').evaluate(canvas=>{
     const get=s=>canvas.querySelector(s).getBoundingClientRect();
     const m=get('#magnification'),b=get('#absorption'),c=get('.panorama');
     const bad=[];
     if(m.bottom>b.top+1)bad.push('gap '+Math.round(b.top-m.bottom));
     if(b.right>c.right+1||b.left<c.left-1||m.right>c.right+1)bad.push('width');
     for(const el of canvas.querySelectorAll('[data-food] span,[data-food] strong')){
      if(el.scrollWidth>el.clientWidth+1||el.offsetHeight>el.parentElement.offsetHeight)bad.push(el.textContent);
     }
     return bad
    });
    if(bad.length)issues[width+'-'+site]=bad;
    if(process.env.ATLAS_SCREENSHOTS&&({1440:['muscleCell'],1366:['bowel','bile'],390:['pancreas','hepatocyte'],768:['duodenum']}[width]||[]).includes(site)){
     if(site==='muscleCell')await q('[data-food=protein]').click();
     await page.screenshot({path:process.env.ATLAS_SCREENSHOTS+site+'.png',fullPage:true})
    }
   }
  }
  console.log('layout',JSON.stringify(issues));
  assert.deepEqual(issues,{})
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: 19 sites, five filters, selection, vessels, step mode')
}finally{await br.close()}
