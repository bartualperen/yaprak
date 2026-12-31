const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const reducedMotion of ['reduce','no-preference']){
  const p=await b.newPage({viewport:{width:1366,height:820},reducedMotion});
  p.setDefaultTimeout(9000);const errors=[];p.on('pageerror',e=>errors.push(e.stack));
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
   st.put({type:'note',id:'a',title:'Ders',kind:'text',html:'<p>Başla</p>'});
   st.put({type:'note',id:'b',title:'Defter',kind:'ink',pages:[{o:[]}]});
   ui.A.go({dataset:{v:'notes'}});await ui.A.note({dataset:{id:'a'}})
  });
  await p.fill('.page .ed','Kalıcı içerik');
  await p.click('.current [data-work=pin]');
  await p.click('.page [data-work=notes]');
  await p.evaluate(()=>ui.A.note({dataset:{id:'b'}}));
  await p.click('.page [data-work-id=a] [data-work=open]');
  assert.match(await p.innerText('.page .ed'),/Kalıcı/);
  await p.click('.page [data-work-id=b] [data-work=split]');
  await p.waitForSelector('.split .pb');
  await p.keyboard.press('Escape');
  await p.click('.page [data-work=cal]');
  await p.waitForSelector('.cal');
  await p.evaluate(()=>{for(const v of ['health','notes','focus','cal','notes'])ui.A.go({dataset:{v}})});
  await p.waitForTimeout(reducedMotion==='reduce'?60:650);
  assert.equal(await p.locator('.pgx').count(),0);
  assert.deepEqual(errors,[]);
  console.log(reducedMotion,'OK');await p.close()
 }
 }finally{await b.close()}
})()
