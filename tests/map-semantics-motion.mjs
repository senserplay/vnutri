/** All spatial choices: run with npm start and PLAYWRIGHT_MODULE pointing to Playwright. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {campaigns} from '../src/quest-data.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.TEST_BASE_URL||'http://localhost:4173';
const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER_CHANNEL||'chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const page=await context.newPage();page.setDefaultTimeout(7000);
const passes=[],failures=[],errors=[],resources=[],aborted=[],screenshots=[];let checkedChoices=0,checkedScenes=0;
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)resources.push(`${r.status()} ${r.url()}`)});page.on('requestfailed',r=>{const v={url:r.url(),error:r.failure()?.errorText};(v.error==='net::ERR_ABORTED'?aborted:resources).push(v)});
await mkdir('docs/qa/map-semantics-motion',{recursive:true});
const state=()=>page.evaluate(()=>Object.values(localStorage).map(v=>{try{return JSON.parse(v)}catch{return null}}).find(v=>v&&typeof v.campaignId==='string'&&typeof v.index==='number'));
const action=n=>page.locator(`[data-action="${n}"]`).first().click();
async function learn(){for(const n of ['ready-intro','ready-scene'])if(await page.locator(`[data-action="${n}"]`).count())await action(n)}
async function shot(name){if(process.env.SKIP_SCREENSHOTS==='1')return;await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.waitForTimeout(150);await page.evaluate(()=>scrollTo(0,0));const path=`docs/qa/map-semantics-motion/${name}.png`;await page.screenshot({path,fullPage:true});screenshots.push(path)}
try{
try {
 await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(base);await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForLoadState('networkidle');await action('start');await learn();await page.locator('[data-choice="amylase"]').click();await action('next');await learn();
 const route=await page.locator('.qmap-option-path[data-choice-id="move"]').evaluate(el=>{const length=el.getTotalLength();return Array.from({length:31},(_,i)=>{const p=el.getPointAtLength(length*i/30);return {x:p.x/10,y:p.y/6}})});
 await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-choice="move"]').click();
 const actual=await page.locator('.qmap-traveler').evaluate(el=>({frames:el.getAnimations().map(a=>a.effect.getKeyframes()).find(a=>a.length===31),x:Number(el.dataset.mapX),y:Number(el.dataset.mapY),w:document.querySelector('.qmap-canvas').clientWidth,h:document.querySelector('.qmap-canvas').clientHeight}));
 assert.equal(actual.frames?.length,31,'Expected sampled SVG path frames');
 const expected=await page.evaluate(({route,actual})=>route.map(p=>{const el=document.createElement('div');el.style.transform=`translate(calc(-50% + ${(p.x-actual.x)*actual.w/100}px),calc(-50% + ${(p.y-actual.y)*actual.h/100}px))`;return el.style.transform}),{route,actual});
 for(let i=0;i<31;i++)assert.equal(actual.frames[i].transform,expected[i],`SVG keyframe ${i}`);
 await page.waitForTimeout(800);assert.equal((await state()).status,'resolved');passes.push('Normal motion: 31 keyframes follow the displayed SVG route');console.log('PASS',passes.at(-1));
}catch(e){failures.push({name:'SVG route motion',error:e.message});console.error('FAIL SVG route motion',e.message)}
if(errors.length||resources.length)failures.push({name:'Runtime/resource errors',errors,resources});
}finally{
 await writeFile(process.env.MOTION_ONLY==='1'?'docs/qa/map-semantics-motion/motion-results.json':'docs/qa/map-semantics-motion/browser-results.json',JSON.stringify({date:new Date().toISOString(),baseURL:base,browser:await browser.version(),checkedScenes,checkedChoices,passes,failures,errors,resources,aborted,screenshots},null,2));await browser.close();console.log(JSON.stringify({passed:passes.length,failed:failures.length,checkedScenes,checkedChoices}));if(failures.length)process.exitCode=1;
}
