const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [1366,360]){
  const p=await b.newPage({viewport:{width,height:800},reducedMotion:'reduce'});
  p.setDefaultTimeout(20000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:3000/');
  await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
    const {A}=await import('./js/ui.js');window.st=await import('./js/store.js');
    await (await import('./js/util.js')).script('lib/pdf-lib.min.js');
    const doc=await PDFLib.PDFDocument.create();
    doc.addPage().drawText('Fluid Mechanics',{x:60,y:700});
    const f=st.put({type:'folder',name:'Akışkanlar'});
    st.setConf('studyFolder',f.id);
    for(const name of ['01.pdf','02.pdf'])await (await import('./js/docs.js')).importFile(new File([await doc.save()],name,{type:'application/pdf'}),f.id);
    A.go({dataset:{v:'focus'}})
  });
  await p.click('.study-actions [data-a=studyDesk]');
  if(width<820)await p.click('.ink [data-a=studyDesk]');
  await p.fill('.tn .ed','Ders denemesi');
  if(width>820){
    assert(await p.isVisible('.split .spl'));
    await p.click('[aria-label="Sonraki dosya"]');
    await p.waitForSelector('.desk-return');
    assert.equal(await p.locator('.tn .ed').innerText(),'Ders denemesi')
  }
  await p.click('.desk-return button:first-child');
  await p.waitForSelector('.ink .study-bar');
  await p.click('.ink .study-bar [data-a=studyJump]');await p.fill('[aria-label="Kaynak ara"]','01');
  assert.equal(await p.locator('[data-resource]').count(),1);await p.click('.ov header [data-x]');
  await p.click('.ink [data-a=studyDesk]');
  assert.equal(await p.locator('.tn .ed').innerText(),'Ders denemesi');
  assert.deepEqual(errors,[]);
  console.log('Desk OK',width);await p.close()
 }
 }finally{await b.close()}
})()
