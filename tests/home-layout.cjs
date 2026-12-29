const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({viewport:{width:390,height:830},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:3000/');
  await page.waitForFunction(()=>window.yaprakReady);
  const state=await page.evaluate(async()=>{
   const {homeLayout}=await import('./js/home.js'),{put,setConf,conf}=await import('./js/store.js'),{A,render}=await import('./js/ui.js');
   const defaults=homeLayout().keys;
   setConf('homeOrder',{wrong:true});setConf('homeHidden',null);setConf('readRecent',false);
   put({id:'valid',type:'note',title:'Açık',kind:'ink',pages:[{o:[]}]});
   put({id:'locked',type:'note',title:'Özel',lock:true});
   A.showToday();
   const fallback=homeLayout().keys,first=document.querySelector('.homeResume button')?.dataset.id;
   setConf('homeOrder',['resume','unknown','resume',null,'next','__proto__']);
   setConf('homeHidden',['agenda','next','unknown','next']);
   setConf('readRecent',['locked','missing','valid']);
   setConf('readPage:valid',-3);
   render();
   const {keys,hidden}=homeLayout();
   return {defaults,fallback,keys,hidden:[...hidden],first,unchanged:conf('homeOrder').length}
  });
  assert.deepEqual(state.fallback,state.defaults);
  assert.deepEqual(state.keys,['resume','next',...state.defaults.filter(k=>!['resume','next'].includes(k))]);
  assert.deepEqual(state.hidden,['next']);assert.equal(state.unchanged,6);
  assert.equal(state.first,'valid');
  assert.equal(await page.locator('.homeResume button').getAttribute('data-id'),'valid');
  assert.equal(await page.locator('.homeResume button').getAttribute('data-page'),'1');
  assert.equal(await page.locator('.homeAgenda').count(),1);
  assert.equal(await page.locator('.nextUp').count(),0);
  await page.click('[data-a=homeSettings]');
  assert(await page.locator('[name=agenda]').isChecked());
  assert(await page.locator('[name=agenda]').isDisabled());
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1366,height:850});
  await page.evaluate(async()=>{
   const {put,setConf,merge}=await import('./js/store.js');
   const {A}=await import('./js/ui.js');
   put({id:'course',type:'folder',name:'Ders'});
   for(const updated of [1,4,3,2,5])merge([{type:'note',kind:'text',id:'n'+updated,title:'Not '+updated,updated,created:1,folder:'course'}]);
   setConf('studyFolder','course');setConf('reading:course','n2');
   setConf('readRecent',['locked','valid','valid']);
   A.deskPanel()
  });
  await page.waitForSelector('#deskPanel');
  assert.deepEqual(await page.locator('#deskPanel [data-id]').evaluateAll(items=>items.map(x=>x.dataset.id)),['valid','n2','n5','n4']);
  assert.deepEqual(errors,[]);
  console.log('Home order, fallbacks, agenda and note privacy OK')
 }finally{await browser.close()}
})()
