const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [360,1366]){
   const p=await b.newPage({viewport:{width,height:820},reducedMotion:'reduce',hasTouch:width<820});
   const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.setDefaultTimeout(15500);await p.goto('http://127.0.0.1:3000');await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
    const {script}=await import('./js/util.js');await script('lib/pdf-lib.min.js');
    const doc=await PDFLib.PDFDocument.create();
    for(let n=1;n<=7;n++){
     const pg=doc.addPage([500,700]);
     pg.drawText('Chapter '+n,{x:50,y:650,size:19});
     pg.drawRectangle({x:60,y:300,width:380,height:250,color:PDFLib.rgb(.28,.45,.63)})
    }
    window.pdf=(await st.addFile(new Blob([await doc.save()],{type:'application/pdf'}),'Termodinamik.pdf'));
    ui.A.go({dataset:{v:'notes'}});await ui.A.file({dataset:{id:pdf}});
    window.source=st.all('note').find(n=>n.pdfSource===pdf).id
   });
   const waitPage=n=>p.waitForFunction(i=>document.querySelector('[data-i=jump]')?.textContent===i+' / 7',n);
   const jump=async n=>{await p.click('[data-i=jump]');await p.fill('.ov input',String(n));await p.click('[data-jump]');await waitPage(n)};
   await waitPage(1);await jump(4);
   if(width<540){
    await p.click('[data-i=extra]');await p.getByRole('menuitem',{name:'Şekil'}).click();
    assert(await p.locator('.opt [data-sh]').isVisible());await p.click('[data-t=ha]')
   }
   await p.click('[data-i=memo]');await p.fill('.pageMemo','Özgül ısı ve entalpi');await p.click('[data-card-memo]');
   assert.equal(await p.inputValue('[name=answer]'),'Özgül ısı ve entalpi');
   await p.fill('[name=question]','Tekrar konuları');await p.click('.ov [data-save]');
   assert(await p.evaluate(()=>st.all('flash').some(c=>c.page===4&&c.source===source)));
   await jump(6);await p.click('[data-i=close]');
   await p.waitForSelector('.recentReading');
   assert.equal(await p.getAttribute('.recentReading [data-page]','data-page'),'6');
   await p.click('.recentReading [data-page]');await waitPage(6);await p.click('[data-i=close]');
   await p.keyboard.press('Control+k');await p.fill('#gq','entalpi');
   await p.click('.res [data-a=note][data-page="4"]');await waitPage(4);
   await jump(6);await p.click('[data-i=close]');
   await p.fill('#nq','entalpi');await p.waitForSelector('.memoResult');
   assert(await p.isHidden('.recentReading'));
   await p.click('.memoResult');await waitPage(4);
   await p.click('[data-i=close]');await p.fill('#nq','');
   await p.evaluate(()=>ui.A.file({dataset:{id:pdf}}));await waitPage(4);
   assert.equal(await p.evaluate(()=>st.all('note').filter(n=>n.pdfSource===pdf).length),1);
   await p.click('[data-i=menu]');await p.getByRole('menuitem',{name:'Sayfadan kesit al'}).click();
   const stage=p.locator('.snipStage');
   await stage.waitFor();const r=await stage.boundingBox();
   await p.mouse.move(r.x+r.width*.05,r.y+r.height*.12);
   await p.mouse.down();await p.mouse.move(r.x+r.width*.85,r.y+r.height*.60,{steps:5});await p.mouse.up();
   await stage.press('ArrowRight');
   const size=await p.textContent('.snipDim output');
   if(process.env.SHOTS)await p.screenshot({path:'/workspace/scratch/clip'+width+'.png'});
   await p.click('.snip footer [data-note]');await p.click('.ov .mk2 [data-v=text]');
   await p.waitForFunction(()=>document.querySelector('.ed figure img')?.naturalWidth>0);
   const image=await p.evaluate(()=>{
    const img=document.querySelector('.ed figure img');
    return [img.naturalWidth+' × '+img.naturalHeight+' px',document.querySelector('.ed a').getAttribute('href')==='#note:'+source+'/4']
   });
   assert.deepEqual(image,[size,true]);
   await p.evaluate(()=>window.flushAll());
   assert(await p.evaluate(()=>st.all('note').some(n=>n.html?.includes('data-kind="image"')&&n.html.includes('#note:'+source+'/4'))));
   assert.deepEqual(errors,[]);console.log(width,'attachment, history, memo, flashcard, direct search and linked PDF snippet OK');await p.close()
  }
 }finally{await b.close()}
})();
