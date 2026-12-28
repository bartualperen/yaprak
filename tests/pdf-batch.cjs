// More simultaneously open files than cache slots. Keep page numbers and sizes in order.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 let timer;
 try{
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  const result=await Promise.race([p.evaluate(async()=>{
   const {script}=await import('./js/util.js');await script('lib/pdf-lib.min.js');
   const {pdfPages}=await import('./js/docs.js'),{addFile}=await import('./js/store.js');
   const doc=await PDFLib.PDFDocument.create();
   for(let i=1;i<=120;i++){
    const page=doc.addPage(i%2?[600,820]:[820,600]);page.drawText('Chapter '+i,{x:70,y:240})
   }
   const data=new Blob([await doc.save()],{type:'application/pdf'});
   const ids=[];for(let i=1;i<=6;i++)ids.push(await addFile(data,'PDF '+i+'.pdf'));
   const batch=await Promise.all(ids.map(id=>pdfPages(id)));
   return batch.map((item,i)=>item?.pages.length===120&&item.text.includes('Chapter 120')&&
    item.pages.every((page,n)=>page.pdf.file===ids[i]&&page.pdf.n===n+1&&page.h===(n%2?732:1367)))
  }),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Parallel PDF imports stalled')),45000))]);
  assert.deepEqual(result,Array(6).fill(true));
  assert.deepEqual(errors,[]);console.log('6 × 120 pages, parallel imports, page order, size and text OK')
 }finally{clearTimeout(timer);await b.close()}
})();
