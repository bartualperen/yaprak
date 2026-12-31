const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await browser.newPage({viewport:{width:1360,height:810},locale:'tr-TR'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{
  window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
  window.nat=await import('./js/native.js');
  const date=(await import('./js/util.js')).today();
  st.put({type:'meal',date,title:'Yoğurt',q:'1 kase',slot:'k',n:1,k:120,p:7,f:4,c:14});
  st.put({type:'med',date,title:'Test',times:['11:00']});
  ui.A.showToday()
 });
 const btn=p.locator('#trail .railToggle');
 await btn.click();
 const bounds=await p.locator('#main').boundingBox();
 await p.mouse.move(700,600);await btn.hover();
 await p.waitForSelector('.peek #nav');await p.waitForTimeout(260);
 assert.deepEqual(await p.locator('#main').boundingBox(),bounds);
 await p.locator('#nav').hover();await p.waitForTimeout(340);
 assert(await p.locator('#nav').isVisible());
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/Panel40.png'});
 await p.mouse.move(800,440);await p.waitForSelector('#nav',{state:'hidden'});
 await btn.hover();await p.waitForSelector('.peek');await btn.click();
 assert.equal(await p.evaluate(()=>st.conf('hideRail')),false);
 assert.equal(await p.evaluate(async()=> (await nat.widgetData()).waiting),1);
 await p.evaluate(()=>nat.route({go:'doses'}));
 assert.equal(await p.evaluate(()=>ui.S.ht),'ilac');
 await p.setViewportSize({width:390,height:860});
 await p.click('[data-a=ht][data-v=yemek]');
 assert.equal(await p.locator('.foodDays button').count(),7);
 assert.match(await p.innerText('.foodMean'),/120 kcal/);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/Beslenme40.png'});
 for(const width of [320,390,820,1360]){
  await p.setViewportSize({width,height:800});
  for(const i of [0,6,2,3])await p.locator('.foodDays button').nth(i).click();
  assert.equal(await p.evaluate(()=>document.querySelector('.foodDays [aria-pressed=true]').dataset.d===ui.S.hd&&document.documentElement.scrollWidth<=innerWidth),true)
 }
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.click('.foodDays button');
 assert.equal(await p.evaluate(()=>document.querySelector('.foodDays').getAnimations({subtree:true}).length),0);
 const picked=await p.evaluate(()=>ui.S.hd);
 assert.equal(await p.getAttribute('.foodBody [data-a=quickShake]','data-d'),picked);
 await p.click('.foodBody [data-a=water][data-n="2"]');
 await p.waitForFunction(day=>st.get('hd:'+day)?.water===2,picked);
 await p.click('.foodDays button:nth-child(2)');
 assert.equal(await p.locator('.foodBody [data-a=water][aria-pressed=true]').count(),0);
 await p.click('.foodDays button:first-child');
 assert.equal(await p.locator('.foodBody [data-a=water][aria-pressed=true]').count(),2);
 await p.setViewportSize({width:390,height:860});
 await p.evaluate(async()=> (await import('./js/forms.js')).eventForm({title:'Seyahat',date:'2028-02-10',end:'2028-02-10',allDay:true}));
 await p.click('.rangePanel summary');
 await p.click('[data-date="2028-02-28"]');
 await p.click('.rangeHead [data-shift="1"]');
 await p.click('[data-date="2028-03-03"]');
 assert.match(await p.innerText('.rangeInfo'),/5 gün/);
 assert.equal(await p.inputValue('[name=date]'),'2028-02-28');
 assert.equal(await p.inputValue('[name=end]'),'2028-03-03');
 await p.click('[data-date="2028-03-18"]');
 await p.click('[data-date="2028-03-06"]');
 assert.equal(await p.locator('.rangeDays [aria-pressed=true]').count(),13);
 assert(await p.locator(".rangeDays button").evaluateAll(list=>list.every(b=>{const r=document.createRange();r.selectNodeContents(b);const t=r.getBoundingClientRect(),c=b.getBoundingClientRect();return Math.abs(t.x+t.width/2-c.x-c.width/2)<2})));
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/Tarih40.png'});
 await p.click('[data-ok]');
 await p.waitForFunction(()=>st.all('event').some(e=>e.title==='Seyahat'&&e.date==='2028-03-06'&&e.end==='2028-03-18'));
 assert.deepEqual(errors,[]);console.log('Release interactions OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
