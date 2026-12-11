import assert from 'node:assert/strict';
import {quiz} from '../src/content.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto((process.env.TEST_BASE_URL||'http://127.0.0.1:4173')+'/?mode=lab&view=quiz');
 await page.locator('[data-action="check-quiz"]').click();
 assert.match(await page.locator('.quiz-summary [role="status"]').innerText(),/0 из/);
 for(const q of quiz)await page.locator(`input[data-question="${q.id}"][value="${q.answer}"]`).check();
 await page.locator('[data-action="check-quiz"]').click();assert.match(await page.locator('.quiz-summary [role="status"]').innerText(),/100%/);
 const q=quiz.find(q=>q.id==='q14');await page.locator(`input[data-question="${q.id}"][value="${(q.answer+1)%q.options.length}"]`).check();
 await page.locator('[data-action="check-quiz"]').click();assert.match(await page.locator('.quiz-summary [role="status"]').innerText(),new RegExp(`${quiz.length-1} из ${quiz.length}`));
 await page.reload();assert(await page.locator(`input[data-question="${q.id}"][value="${(q.answer+1)%q.options.length}"]`).isChecked());
 await page.locator('[data-action="reset-quiz"]').click();assert.equal(await page.locator('input[data-question]:checked').count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
 console.log(`PASS ${quiz.length} questions: incomplete/all correct/wrong kidney answer/reload/reset on mobile`);
}finally{await browser.close()}
