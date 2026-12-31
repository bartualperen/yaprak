// Sleep, daily mood, meal and workout reuse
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
   const date=util.today();
   st.put({type:'work',title:'Ağırlık',date,min:35,sets:[{t:'Squat',kg:20,s:3,r:10}]});
   st.put({type:'meal',date,title:'Yumurta',q:'1 adet',slot:'k',n:1,k:80,p:6,f:5,c:1});
   ui.A.go({dataset:{v:'health'}})
  });
  p.setDefaultTimeout(4500);
  await p.click('[data-a=sleepLog]');
  await p.fill('[name=hours]','7');
  await p.fill('[name=minutes]','30');
  await p.click('[data-ok]');
  await p.click('[data-m="4"][data-a=restMood]');
  assert.equal(await p.evaluate(()=>st.all('meas')[0].v),7.5);
  assert.equal(await p.evaluate(()=>st.all('hday')[0].mood),4);
  await p.click('[data-a=sleepLog]');
  await p.fill('[name=hours]','25');
  await p.click('[data-ok]');
  assert.equal(await p.evaluate(()=>st.all('meas')[0].v),7.5);
  await p.fill('[name=hours]','8');
  await p.click('[data-ok]');
  assert.deepEqual(await p.evaluate(()=>st.all('meas').map(r=>r.v)),[8.5]);
  await p.evaluate(()=>{
   for(let i=1;i<7;i++){
    const date=util.addD(util.today(),-i);
    st.put({type:'meas',kind:'uyku',date,title:'Uyku',v:[0,7,6.5,8,7.5,6,8][i]});
    st.put({type:'hday',id:'hd:'+date,date,mood:[0,3,4,5,3,2,4][i],water:6});
   }
   ui.render()
  });
  await p.click('.wellness summary');
  assert.match(await p.innerText('.wellness'),/7 günlük uyku ortalaması/);
  for(const width of [390,320,1366]){
   await p.setViewportSize({width,height:840});
   await p.locator('.wellness').evaluate(e=>e.scrollIntoView({block:'center'}));
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+width+'.png'});
   assert(await p.locator('.wellness').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
  }
  for(const type of ['meal','work']){
   await p.click('[data-a=repeatHealth][data-type='+type+']');
   await p.click('.pick [data-i="0"]');
   await p.click('[data-ok]');
   assert.equal(await p.evaluate(t=>st.all(t).length,type),2)
  }
  assert.deepEqual(errors,[]);
  console.log('Wellness OK')
 }finally{await browser.close()}
})()
