const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({headless:true,channel:'chrome'});
for(const doc of ['solution','userflow']){
 const page=await browser.newPage({viewport:{width:1200,height:1000}});
 const response=await page.goto(`http://localhost:4173/docs/${doc}.html`);
 if(response.status()!==200)throw Error('Document unavailable');
 await page.evaluate(()=>document.fonts.ready);
 await page.pdf({path:`docs/${doc}.pdf`,format:'A4',printBackground:true,preferCSSPageSize:true});
 console.log(doc,await page.title());await page.close();
}
await browser.close();
