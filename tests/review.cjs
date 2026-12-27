const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
 p.setDefaultTimeout(12000);
 p.on('pageerror',console.error);
 await p.goto('http://127.0.0.1:3000/');
 await p.waitForFunction(()=>window.yaprakReady);
 await p.click('#nav .n-focus');
 await p.click('[data-a=gradeCalc]');
 await p.fill('[name=g0]','50');
 assert.match(await p.innerText('.gradeResult'),/67/);
 await p.fill('[name=g3]','75');
 assert.match(await p.innerText('.gradeResult'),/75/);
 await p.click('.ov footer [data-x]');
 await p.evaluate(async()=>{const {A}=await import('./js/ui.js');A.pdfCard('Bernoulli','pdf',2)});
 await p.fill('[name=question]','Enerji denklemi');
 await p.click('[data-save]');
 await p.click('[data-a=review]');
 await p.click('[data-start]');
 await p.click('[data-reveal]');
 assert.match(await p.innerText('.deck'),/Bernoulli/);
 await p.click('[data-rate="0"]');await p.click('[data-reveal]');await p.click('[data-rate="2"]');
 await p.waitForSelector('[data-edit]');
 await p.reload();await p.click('[data-a=review]');await p.waitForSelector('[data-edit]');
 assert.equal(await p.locator('[data-start]').count(),0);
 console.log('Review and grade OK')
 }finally{await b.close()}
})()
