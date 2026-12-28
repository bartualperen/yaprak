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
   await tap('[data-i=star]');
   const tapText=async index=>{
    const r=await p.locator('.ip[data-p="'+index+'"]').boundingBox();
    await p.touchscreen.tap(r.x+r.width*80/500,r.y+r.height*110/760);
    await p.waitForSelector('.pdfSelection')
   };
   await tapText(5);await check();
   assert.equal(await p.inputValue('.pdfSelection'),'Page 6');
   await p.fill('.pdfSelection','Deneme');await p.evaluate(()=>window.onBack());
   assert.equal(await p.locator('.pdfSelection').count(),0);
   await p.evaluate(()=>document.querySelector('.ip[data-p="2"]').scrollIntoView({block:'start',behavior:'instant'}));
   await waitPage(3);await tapText(2);
   assert.equal(await p.inputValue('.pdfSelection'),'Page 3');
   await tap('[data-cancel]');await check();
   await tap('[data-i=memo]');await p.fill('.pageMemo','Dönem sonu sınavı');await tap('[data-save-memo]');
   await p.waitForFunction(()=>document.querySelector('[data-i=memo]').classList.contains('hasMemo'));
   assert.match(await p.evaluate(async()=>(await import('./js/notes.js')).text(store.get(id))),/Dönem sonu sınavı/);
   await tap('[data-i=tools]');assert(await p.locator('.it1').isHidden());
   const hidden=await p.locator('.ip[data-p="2"]').boundingBox();
   await p.touchscreen.tap(hidden.x+hidden.width*80/500,hidden.y+hidden.height*110/760);
   await p.waitForTimeout(450);
   assert.equal(await p.locator('.pdfSelection,.pdfLoading,.pdfActive').count(),0);
   await tap('[data-i=tools]');
   await p.evaluate(async()=>{ink.closeInk();await window.flushAll();ink.openInk(store.get(id))});
   await p.waitForFunction(()=>document.querySelectorAll('.ip').length===8);
   await tap('[data-i=jump]');await tap('.pdfStars [data-num="6"]');await waitPage(6);
   await tap('[data-i=jump]');await tap('.pdfMemos [data-num="3"]');await waitPage(3);
   await p.waitForFunction(()=>!document.querySelector('.ov'));
   await p.waitForFunction(()=>{
    const sc=document.querySelector('.is'),pg=document.querySelector('.ip[data-p="2"]');
    return Math.abs(sc.scrollTop-(pg.offsetTop-Math.max(10,(sc.clientHeight-pg.clientHeight)/2)))<2
   });
   const pos=await p.locator('.ip[data-p="2"]').boundingBox();
   const x=pos.x+pos.width*80/500,y=pos.y+pos.height*110/760;
   assert(await p.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('.ip'),[x,y]));
   await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y);
   await p.waitForFunction(()=>document.querySelector('.ip').clientWidth>innerWidth);
   assert.equal(await p.locator('.pdfSelection,.pdfLoading,.pdfActive').count(),0);
   assert.deepEqual(errors,[]);console.log(width,'touch, focus, fit, navigation and saved star OK');await p.close()
  }
 }finally{await browser.close()}
})();
