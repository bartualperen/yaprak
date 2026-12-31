const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await b.newPage({viewport:{width:360,height:780},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.setDefaultTimeout(45000);
  await p.goto('http://127.0.0.1:3000/');
  await p.waitForFunction(()=>window.yaprakReady);
  const result=await p.evaluate(async()=>{
   window.app=await import('./js/app.js');window.st=await import('./js/store.js');
   const {erasePath}=await import('./js/inline.js');
   const left=erasePath([{pts:[0,300,50,900,300,50]},{pts:[0,500,50,900,500,50]}],[450,0,50,450,410,50]);
   const {A}=await import('./js/ui.js');
   for(let i=0;i<50;i++){
    A.go({dataset:{v:['notes','focus','more','pay','cal'][i%5]}});
    await new Promise(requestAnimationFrame)
   }
   st.put({type:'income',id:'salary',title:'Burs',date:'2028-01-01',amount:500});
   const file=await st.addFile(new Blob(['yaprak']),'test.txt');
   const raw=await (await app.backupBlob()).text(),data=JSON.parse(raw);
   st.trackWrite(Promise.resolve(false));
   const failed=await app.backupBlob().then(()=>false,()=>true);
   await st.wipe();
   data.files[file]='YQ==';
   const bad=await app.restoreText(JSON.stringify(data));
   const partial=!!st.get('salary');
   const ok=await app.restoreText(raw);
   return [left.length,left[0].pts[1],failed,bad,partial,ok,st.get('salary')?.amount,await (await st.getBlob(file)).text()]
  });
  assert.deepEqual(result,[1,500,true,false,false,true,500,'yaprak']);
  await p.reload();await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   const st=await import('./js/store.js');
   if(st.get('salary')?.amount!==500)throw Error('restore');
   await (await import('./js/util.js')).script('lib/pdf-lib.min.js');
   const doc=await PDFLib.PDFDocument.create();
   for(let i=1;i<=500;i++)doc.addPage().drawText('Page '+i);
   const n=await (await import('./js/docs.js')).importFile(new File([await doc.save()],'500.pdf',{type:'application/pdf'}));
   window.st=await import('./js/store.js');window.largeId=n.id;(await import('./js/ink.js')).openInk(n)
  });
  await p.waitForSelector('.ip[data-p="499"]',{state:'attached'});
  await p.evaluate(()=>document.querySelector('.ink [data-t=pen]').click());
  for(const n of [0,30,260,499,0]){
   await p.locator('.ip[data-p="'+n+'"]').scrollIntoViewIfNeeded();
   await p.waitForFunction(i=>document.querySelector('.ip[data-p="'+i+'"] canvas').width>300,n);
   if(n===499){
    const rect=await p.locator('.ip[data-p="499"]').boundingBox();
    await p.mouse.move(rect.x+55,rect.y+95);
    await p.mouse.down();await p.mouse.move(rect.x+180,rect.y+125,{steps:8});await p.mouse.up();
   }
  }
  await p.click('.ink [data-i=close]');
  await p.waitForFunction(()=>window.st.get(window.largeId).pages[499].o.length>0);
  assert.deepEqual(errors,[]);console.log('50 tabs, backup, failed writes, restore, eraser and 500-page PDF OK')
 }finally{await b.close()}
})();
