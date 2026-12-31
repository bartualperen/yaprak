const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:360,height:790},locale:'tr-TR',reducedMotion:'reduce'});
 p.setDefaultTimeout(10000);
 await p.goto('http://127.0.0.1:3000/');
 await p.waitForFunction(()=>window.yaprakReady);
 const end=await p.evaluate(async()=>{
  window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
  const {today,addD}=await import('./js/util.js');ui.A.showToday();return addD(today(),2)
 });
 await p.click('[data-a=savings]');
 await p.fill('[name=title]','Yaz tatili');
 await p.fill('[name=target]','10.000');
 await p.fill('[name=goalDate]',end);
 await p.click('.ov [data-ok]');
 await p.click('.fund .seg label:last-child');
 await p.click('[data-fill]');
 assert.equal(await p.inputValue('[name=amount]'),'3333,34');
 assert.equal(await p.isChecked('[name=direction][value=in]'),true);
 assert.equal(await p.evaluate(()=>st.all('deposit').length),0);
 await p.click('[data-contribute]');
 assert.equal(await p.locator('[data-fill]').count(),0);
 assert.match(await p.innerText('.savingPlan'),/3.333,33/);
 await p.locator('.fund img').evaluate(i=>i.decode());
 for(const [width,theme] of [[390,'light'],[320,'dark']]){
  await p.setViewportSize({width,height:820});
  await p.evaluate(async t=>{st.setConf('theme',t);(await import('./js/app.js')).theme()},theme);
  assert(await p.locator('.fund').evaluate(e=>e.scrollWidth<=e.clientWidth));
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/Birikim-'+theme+'.png'})
 }
 await p.fill('[name=amount]','6666,66');await p.click('[data-contribute]');
 assert.equal(await p.locator('.savingPlan').count(),0);
 assert.equal(await p.evaluate(()=>st.all('deposit').reduce((s,m)=>s+m.cents,0)),1000000);
 console.log('Savings plan OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
