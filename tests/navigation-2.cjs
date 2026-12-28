const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [320,390,768,820,1210,1366]){
   const p=await b.newPage({viewport:{width,height:780},hasTouch:width<820,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
   await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
    st.put({id:'school',type:'folder',name:'Mukavemet ve malzeme bilimi'});
    st.put({id:'book',type:'note',kind:'text',folder:'school',title:'Örnekler',tags:['final']});
    st.put({id:'locked',type:'note',kind:'ink',title:'Özel belge',lock:{},pages:[{pdf:{file:'missing'},memo:'Gizli'}]});
    st.setConf('readRecent',['locked']);ui.A.go({dataset:{v:'notes'}});await document.fonts.ready
   });
   assert.equal(await p.locator('.recentReading').count(),0);
   assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.library .nav2,.library main,.note-actions,.nav2 button:not([hidden]),#nav')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(el=>el.className)),[]);
   if(width<820){
    const pick='.nav2 button.libraryPick';
    await p.click(pick);await p.click('.folderPicker [data-f=school]');
    await p.waitForSelector('[data-a=studyHere]');assert.equal(await p.locator('.ng .nc').count(),1);
    await p.click(pick);await p.click('.folderPicker [data-f="#final"]');
    assert.equal(await p.evaluate(()=>ui.S.nf),'#final');await p.click('.nav2 [data-f=all]')
   }
   await p.keyboard.press('Control+k');await p.fill('#gq','/bos');await p.press('#gq','Enter');
   await p.waitForSelector('.slotSheet');await p.click('.slotSheet header [data-x]');
   await p.keyboard.press('Control+k');await p.fill('#gq','/kart');await p.press('#gq','Enter');
   await p.waitForSelector('.deck');
   assert.deepEqual(errors,[]);console.log(width,'navigation, library privacy, commands OK');await p.close()
  }
 }finally{await b.close()}
})();
