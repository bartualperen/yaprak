const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [320,390,1024,1366]){
   const p=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce',hasTouch:width<820});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
   const open=async()=>{
    await p.waitForFunction(()=>window.yaprakReady);
    await p.evaluate(async()=>{
     window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
     ui.A.go({dataset:{v:'focus'}})
    })
   };
   await p.goto('http://127.0.0.1:3000/');await open();
   await p.fill('#foct','Konu anlatımı');
   await p.click('.timeControls [data-min="45"]');
   assert.equal(await p.inputValue('#foct'),'Konu anlatımı');
   assert.equal(await p.textContent('#foc b'),'45:00');
   await p.click('.fcb [data-a=focgo]');
   const state=()=>p.evaluate(()=>st.conf('fo')),start=await state();
   await p.click('[data-a=extendFocus]');
   assert.equal((await state()).end,start.end+300000);
   await p.click('.fcb [data-a=focgo]');
   const paused=await state();
   assert(!paused.end&&paused.rem>49*60000&&paused.rem<=50*60000);
   await p.click('[data-a=extendFocus]');assert.equal((await state()).rem,paused.rem+300000);
   await p.reload();await open();assert.equal((await state()).rem,paused.rem+300000);
   await p.click('#foc');await p.fill('.ov [name=w]','65');await p.click('.ov [data-ok]');
   assert.equal((await state()).rem,paused.rem+900000);
   await p.click('.fcb [data-a=focgo]');
   await p.evaluate(async()=>{
    const {focTick}=await import('./js/odak.js');
    st.setConf('fo',{...st.conf('fo'),end:Date.now()-100});focTick();focTick()
   });
   assert.equal((await state()).p,'b');
   assert.deepEqual(await p.evaluate(()=>st.all('focus').map(f=>[f.title,f.min])),[['Konu anlatımı',65]]);
   await p.click('.timeControls [data-min="10"]');
   assert.equal(await p.textContent('#foc b'),'10:00');
   await p.click('[data-a=focskip]');
   await p.evaluate(async()=>{
    st.put({type:'study',id:'next',date:(await import('./js/util.js')).today(),time:'12:00',title:'Diferansiyel denklemler ve Fourier analizi',min:30});ui.render()
   });
   assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.fcg,.fcm,.fcb,.timeControls,.nextSession,.fcv .hb1,#foc b')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName)),[]);
   await p.click('.nextSession [data-a=studygo]');
   assert.equal((await state()).sid,'next');
   assert.deepEqual(errors,[]);console.log(width,'presets, pause, adjustments, resume, single completion and planned session OK');await p.close()
  }
 }finally{await browser.close()}
})();
