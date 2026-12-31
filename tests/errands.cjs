// Combined countdown, grocery checkout and recurring subscriptions on Today.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:390,height:850},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:3000/')&&/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(12000);
  async function ready(page){
   await page.waitForFunction(()=>window.yaprakReady);
   await page.evaluate(async()=>{
    window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
    window.app=await import('./js/app.js');window.util=await import('./js/util.js');
    window.when=await import('./js/when.js')
   })
  }
  await p.goto('http://127.0.0.1:3000/');await ready(p);
  await p.evaluate(()=>{
   st.put({type:'event',date:util.addD(util.today(),2),title:'Tatil',count:true});
   st.put({type:'pay',date:util.today(),title:'Müzik',kind:'sub',rep:{f:'m',i:1},amount:99,cur:'TRY'});
   ui.A.showToday()
  });
  assert.match(await p.innerText('.countPanel'),/2 gün/);
  assert.equal(await p.locator('.weekPanel').count(),1);
  await p.click('[data-a=basket]');
  await p.fill('[name=product]','Süt');
  await p.fill('[name=qty]','2');
  await p.fill('[name=price]','34,95');
  await p.click('.basket button');
  await p.check('.basketLine input');
  await p.click('[data-transfer]');
  await p.click('[data-ok]');
  await p.waitForSelector('.basketLine',{state:'detached'});
  assert.equal(await p.evaluate(()=>st.all('exp')[0].amount),69.9);
  await p.click('.ov [data-x]');
  await p.click('[data-a=renewals]');
  assert.match(await p.innerText('[data-sub]'),/Müzik/);
  assert.match(await p.innerText('[data-sub]'),/1[.]?188/);
  await p.click('[data-sub]');
  assert.deepEqual(errors,[]);
  console.log('Errands OK')
 }finally{await browser.close()}
})()
