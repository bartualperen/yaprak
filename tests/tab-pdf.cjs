const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await b.newPage({viewport:{width:1440,height:860}});
  const errors=[];p.on('pageerror',e=>errors.push(e.stack));
  await p.goto('http://127.0.0.1:3000/');
  await p.waitForFunction(()=>window.yaprakReady);
  const ids=await p.evaluate(async()=>{
   const {script}=await import('./js/util.js');await script('lib/pdf-lib.min.js');
   const {importFile}=await import('./js/docs.js');
   window.ui=await import('./js/ui.js');
   const st=await import('./js/store.js'),ids=[];
   for(const name of ['Fizik II','Matematik']){
    const doc=await PDFLib.PDFDocument.create();
    const pg=doc.addPage([500,760]);pg.drawText(name,{x:44,y:676,size:28});
    pg.drawText('01   /   Ders defteri',{x:44,y:635,size:14});
    for(let i=0;i<80;i++)pg.drawLine({start:{x:44+5*i,y:450+60*Math.sin(i/8)},end:{x:49+5*i,y:450+60*Math.sin((i+1)/8)},color:PDFLib.rgb(.15,.45,.65),thickness:3});
    ids.push((await importFile(new File([await doc.save()],name+'.pdf',{type:'application/pdf'}))).id)
   }
   st.put({type:'note',kind:'text',id:'text1',title:'Ders notlarım',html:'<h2>Basit harmonik hareket</h2><p>Grafikte iki tepe arasındaki süre periyodu verir.</p>'});
   ui.A.go({dataset:{v:'notes'}});await ui.A.note({dataset:{id:'text1'}});return ids
  });
  for(const id of ids){
   await p.click('.page [data-work=notes]');
   await p.evaluate(id=>ui.A.note({dataset:{id}}),id);
   await p.waitForSelector('.ink .ip')
  }
  await p.click('.page [data-work-id="'+ids[0]+'"] [data-work=open]');
  await p.waitForSelector('.ink .ip');
  await p.waitForTimeout(900);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'Tabs.png'});
  await p.click('.page [data-work-id=text1] [data-work=split]');
  await p.waitForSelector('.split .pb .ed');await p.waitForTimeout(850);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'Split.png'});
  assert.deepEqual(errors,[]);console.log('PDF tabs OK')
 }finally{await b.close()}
})()
