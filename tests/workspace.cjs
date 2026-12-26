const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  await p.goto(process.argv[2]||'http://127.0.0.1:3000/');
  await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
    await (await import('./js/util.js')).script('lib/pdf-lib.min.js');
    const doc=await PDFLib.PDFDocument.create();
    doc.addPage();doc.addPage().drawText('Example fifteen',{x:50,y:450});
    const f=st.put({type:'folder',name:'Fluid Mechanics'});
    st.setConf('studyFolder',f.id);
    const file=new File([await doc.save()],'Chapter.pdf',{type:'application/pdf'});
    await (await import('./js/docs.js')).importFile(file,f.id);
    ui.A.go({dataset:{v:'focus'}})
  });
  await p.click('.fcb [data-a=focgo]');
  await p.waitForSelector('.study-clock');
  assert.equal(await p.locator('.ip').count(),2);
  await p.click('[data-i=close]');
  await p.keyboard.press('Control+k');
  await p.fill('#gq','fifteen');
  await p.click('.res [data-page="2"]');
  await p.waitForSelector('.ip');
  await p.waitForFunction(()=>document.querySelector('.is').scrollTop>100);
  await p.click('[data-i=close]');
  await p.evaluate(async()=>{
    const note=st.put({type:'note',kind:'ink',title:'Sketch',pages:[{o:[{t:'t',txt:'Sketch',x:10,y:10,s:20,c:'#222222'}]}]});
    await ui.A.note({dataset:{id:note.id}})
  });
  await p.click('[data-i=endless]');
  await p.waitForFunction(()=>document.querySelectorAll('.ip').length===2);
  await p.click('[data-i=close]');
  await p.evaluate(async()=>{
    const c=document.createElement('canvas');c.width=400;c.height=200;
    const b=await new Promise(ok=>c.toBlob(ok));
    const id=await st.addFile(b,'sample.png');
    const n=st.put({type:'note',kind:'text',title:'Resim',html:`<figure contenteditable="false" data-kind="image" data-file="${id}"></figure><p>Metin</p>`});
    await ui.A.note({dataset:{id:n.id}})
  });
  const resize=p.locator('.ed [data-imgop=resize]');
  await resize.waitFor();
  const r=await resize.boundingBox();
  await p.mouse.move(r.x+15,r.y+15);await p.mouse.down();
  await p.mouse.move(r.x-165,r.y+15,{steps:6});await p.mouse.up();
  assert(await p.locator('.ed figure').evaluate(f=>parseInt(f.style.width)<100));
  const move=await p.locator('.ed [data-imgop=move]').boundingBox();
  const line=await p.locator('.ed p').last().boundingBox();
  await p.mouse.move(move.x+15,move.y+15);await p.mouse.down();
  await p.mouse.move(line.x+50,line.y+line.height+5,{steps:10});await p.mouse.up();
  assert(await p.locator('.ed figure').evaluate(f=>f.previousElementSibling?.textContent.includes('Metin')));
  assert.deepEqual(errors,[]);
  console.log('PDF search, focus, continuous canvas OK')
 }finally{await browser.close()}
})()
