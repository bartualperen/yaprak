// Exercise the real controls, including a desktop note switch with an unsaved edit.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await browser.newPage({viewport:{width:360,height:790},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
 const start=async()=>{
  await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
   ui.A.showToday()
  })
 };
 await p.goto('http://127.0.0.1:3000/');await start();
 const click=sel=>p.click(sel),card=a=>click('.lifeCards [data-a="'+a+'"]');
 const field=(k,v)=>p.fill('.ov [name="'+k+'"]',v);
 const close=()=>click('.ov [data-x]');
 const rows=type=>p.evaluate(t=>st.all(t),type);
 await card('quickLift');
 await click('[data-kg="25"]');
 const {x,y,width,height}=await p.locator('.cord').boundingBox();
 await p.mouse.move(x+width/2,y+height/2);await p.mouse.down();
 await p.mouse.move(x+width/2,y+height/2+51,{steps:6});await p.mouse.up();
 await p.tap('.cord');
 await p.locator('.cord').press('Enter');
 await click('[data-minus]');
 await field('sets','3');await field('minutes','12');
 await click('.ov [data-save]');
 const [w]=await rows('work');
 assert.equal(w.min,12);assert.equal(w.sets[0].r,2);assert.equal(w.sets[0].s,3);assert.equal(w.sets[0].kg,25);
 await p.waitForFunction(()=>document.querySelector('.lifeCards .lilac').innerText.includes('150 kg'));
 await card('quickShake');await click('[data-mix="0"]');await close();
 assert.equal((await rows('meal')).length,0);
 await card('quickShake');
 for(const i of [0,1,2])await click('[data-mix="'+i+'"]');
 await click('[data-undo]');await click('.ov [data-save]');
 const [meal]=await rows('meal');
 assert.equal(meal.k,155);assert.equal(meal.slot,'r');assert.equal(meal.p,2);
 await card('savings');
 await field('title','Tatil');await field('target','10.000');await click('.ov [data-ok]');
 await field('amount','3.000,20');await click('[data-contribute]');
 await click('.fund .seg label:last-child');await field('amount','5.000');await click('[data-contribute]');
 assert.equal((await rows('deposit')).length,1);
 await field('amount','50,20');await click('[data-contribute]');
 assert.deepEqual((await rows('deposit')).map(x=>x.cents).sort((a,b)=>a-b),[-5020,300020]);
 assert.equal((await rows('exp')).length,0);
 await close();await card('maskCash');
 assert.doesNotMatch(await p.innerText('.lifeCards'),/₺/);
 await card('maskCash');await card('spendWeek');
 const day=await p.getAttribute('.weekBars button','data-day');
 await click('.weekBars button');await click('.ov [data-add]');
 assert.equal(await p.inputValue('.ov [name=date]'),day);
 await close();
 await p.evaluate(()=>st.finishWrites());await p.reload();await start();
 assert.match(await p.innerText('.lifeCards'),/2.950 ₺/);
 const restored=await p.evaluate(async()=>{
  const incoming=structuredClone([...st.all('saving'),...st.all('deposit')]);
  const goal=incoming[0].id;
  st.trash(goal);st.purge(goal);
  const remaining=st.all('deposit').length;
  incoming.forEach(r=>r.updated=Date.now()+1000);
  const changes=await st.restoreBackup(incoming,{});
  const duplicate=st.merge(incoming);
  return [remaining,changes,st.all('deposit').length,duplicate]
 });
 assert.deepEqual(restored,[0,3,2,0]);
 await p.evaluate(()=>{
  const folder=st.put({type:'folder',name:'Fizik',id:'lessonFolder'}).id;
  for(const id of ['first','second','secret'])st.put({type:'note',title:id,html:'<p>Deneme</p>',folder,id,kind:'text',lock:id==='secret'});
  ui.S.nf=folder;ui.A.go({dataset:{v:'notes'}})
 });
 await p.setViewportSize({width:1366,height:820});await p.waitForSelector('#nav .branch');
 assert.equal(await p.locator('#nav .branch button').count(),2);
 assert.doesNotMatch(await p.innerText('#nav'),/secret/);
 await click('#nav [data-id=first]');await p.fill('.tn .et','Yeni başlık');
 await click('#nav [data-id=second]');await p.waitForFunction(()=>document.querySelector('.tn .et')?.value==='second');
 assert.equal(await p.evaluate(()=>st.get('first').title),'Yeni başlık');
 await click('.navToday');await p.waitForSelector('.lifeCards');
 assert.equal(await p.locator('#nav [aria-current=page]').count(),1);
 assert.equal(await p.locator('.tn').count(),0);
 assert.deepEqual(errors,[]);console.log('Daily cards, transfer, persistence and note switching OK')
 }finally{await browser.close()}
})()
