const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [320,390,768,1280]){
   const p=await browser.newPage({viewport:{width,height:820},hasTouch:true,isMobile:width<820,reducedMotion:width===320?'reduce':'no-preference'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000);
   await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    const {script}=await import('./js/util.js');await script('lib/pdf-lib.min.js');
    const doc=await PDFLib.PDFDocument.create();
    for(let i=1;i<=8;i++){
     const pg=doc.addPage([500,760]);
     pg.drawText('Page '+i,{x:60,y:645,size:20});
    }
    const n=await (await import('./js/docs.js')).importFile(new File([await doc.save()],'Mekanik dersinin ünite notları.pdf',{type:'application/pdf'}));
    window.ink=await import('./js/ink.js');window.store=await import('./js/store.js');window.id=n.id;ink.openInk(n)
   });
   const tap=selector=>p.locator(selector).first().tap();
   const check=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.ink .ph1,.ink .it1,.pdfFields,.pdfBar,.pdfNav,.pdfActions')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+2).map(b=>[b.className,b.scrollWidth,b.clientWidth])),[]);
   const waitPage=i=>p.waitForFunction(n=>document.querySelector('[data-i=jump]').textContent===n+' / 8',i);
   await p.waitForFunction(()=>document.querySelector('.ip .c0')?.width>10);
   await check();await tap('[data-i=fit]');
   assert(await p.evaluate(()=>document.querySelector('.ip').clientHeight<=document.querySelector('.is').clientHeight));
   await tap('[data-i=zi]');await p.waitForFunction(()=>!document.querySelector('.pz'));
   await tap('[data-i=z1]');await p.waitForFunction(()=>!document.querySelector('.pz'));
   await tap('[data-i=jump]');await p.fill('.ov input','6');await tap('[data-jump]');await waitPage(6);
   await tap('[data-i=star]');await tap('[data-i=objects]');
   await tap('.pdfTarget.text');await check();
   assert.equal(await p.inputValue('.pdfSelection'),'Page 6');
   await p.fill('.pdfSelection','Deneme');await p.evaluate(()=>window.onBack());
   assert.equal(await p.locator('.pdfSelection').count(),0);
   await p.evaluate(()=>document.querySelector('.ip[data-p="2"]').scrollIntoView({block:'start',behavior:'instant'}));
   await p.waitForSelector('.ip[data-p="2"] .pdfTarget');await tap('.pdfTarget.text');
   assert.equal(await p.inputValue('.pdfSelection'),'Page 3');
   await tap('[data-cancel]');await tap('[data-done]');await check();
   await tap('[data-i=tools]');assert(await p.locator('.it1').isHidden());await tap('[data-i=tools]');
   await p.evaluate(async()=>{ink.closeInk();await window.flushAll();ink.openInk(store.get(id))});
   await p.waitForFunction(()=>document.querySelectorAll('.ip').length===8);
   await tap('[data-i=jump]');await tap('[data-num="6"]');await waitPage(6);
   assert.deepEqual(errors,[]);console.log(width,'touch, focus, fit, navigation and saved star OK');await p.close()
  }
 }finally{await browser.close()}
})();
