const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME});try{
 for(const width of [1366,360]){
 const p=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce',colorScheme:width===360?'dark':'light'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(16000);
 await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
 const image=await p.evaluate(async()=>{
  const util=await import('./js/util.js');window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
  window.docs=await import('./js/docs.js');
  await util.script('lib/pdf-lib.min.js');
  const doc=await PDFLib.PDFDocument.create(),pg=doc.addPage([450,600]);
  pg.drawText('Calculus I',{x:40,y:525,size:25});
  pg.drawText('Limits and derivatives',{x:40,y:475,size:16});
  const c=document.createElement('canvas');c.width=120;c.height=80;
  const ctx=c.getContext('2d');ctx.fillStyle='#af3832';ctx.fillRect(0,0,120,80);
  ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(60,140,120,0);ctx.stroke();
  const jpg=await doc.embedPng(c.toDataURL());pg.drawImage(jpg,{x:40,y:268,width:240,height:160});
  doc.addPage().drawText('Chapter 2',{x:50,y:600});
  window.n=await docs.importFile(new File([await doc.save()],'Analiz.pdf',{type:'application/pdf'}));
  window.pages=()=>st.get(n.id).pages;window.base=pages()[0].pdf.file;
  await ui.A.note({dataset:{id:n.id}});
  ctx.fillStyle='#164bdf';ctx.fillRect(0,0,120,80);return c.toDataURL().split(',')[1]
 });
 const edit=async()=>{await p.click('[data-i=objects]');await p.waitForSelector('.marks .chosen')};
 const preview=async()=>{
  await p.click('[data-submit]');
  await p.waitForFunction(()=>document.querySelector('.confirmEdit')||document.querySelector('.pdfProps [role=status]')?.innerText.includes('oluşturulamadı'));
  assert(await p.isVisible('.result'),await p.innerText('.pdfProps [role=status]'))
 };
 const save=async()=>{await p.click('[data-submit]');await p.waitForSelector('.pdfObjectSheet',{state:'detached'})};
 const text=()=>p.evaluate(async()=>{await window.flushAll();const pg=pages()[0].pdf;return (await(await(await docs.pdfDoc(pg.file)).getPage(pg.n)).getTextContent()).items.map(i=>i.str).join(' ')});
 await edit();assert.equal(await p.inputValue('[name=value]'),'Calculus I');
 await p.fill('[name=value]','Türev ve eğim');await p.selectOption('[name=font]','serifb');
 await p.fill('[name=color]','#165589');
 if(process.env.SHOTS)await p.screenshot({path:'/tmp/p27'+width+'text.png'});
 await preview();await save();
 assert.match(await text(),/Türev ve eğim/);assert.doesNotMatch(await text(),/Calculus I/);
 const index=()=>p.evaluate(async()=>(await import('./js/notes.js')).text(st.get(n.id)));
 const indexed=await index();
 assert.match(indexed,/Chapter 2/);assert.doesNotMatch(indexed,/Calculus I/);assert.match(indexed,/Türev ve eğim/);
 await p.click('[data-i=undo]');assert.match(await text(),/Calculus I/);
 await p.click('[data-i=redo]');assert.match(await text(),/Türev ve eğim/);
 await edit();await p.click('[data-mode=image]');
 const target=p.locator('.chosen.image'),r=await target.boundingBox();
 if(process.env.SHOTS)await p.screenshot({path:'/tmp/p27'+width+'image.png'});
 await p.mouse.move(r.x+8,r.y+9);await p.mouse.down();await p.mouse.move(r.x+24,r.y+12,{steps:5});await p.mouse.up();
 assert((await target.boundingBox()).x>r.x+10);
 await p.click('[data-crop]');
 await p.click('.ov [data-preview]');await p.waitForSelector('.scanResult');
 await p.click('.ov [data-ok]');await p.waitForSelector('.scn',{state:'detached'});
 await p.waitForFunction(()=>document.querySelector('.chosen.image').style.backgroundImage.includes('blob:'));
 await p.fill('[name=ratio]','85');
 await p.setInputFiles('[name=photo]',{name:'blue.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await preview();
 const pixels=await p.evaluate(()=>{
  const c=document.querySelector('.result'),g=c.getContext('2d'),img=g.getImageData(0,0,c.width,c.height).data;
  let red=0,blue=0;for(let i=0;i<img.length;i+=4){if(img[i]>img[i+2]+65)red++;if(img[i+2]>img[i]+90)blue++}
  return {red,blue}
 });
 console.log('Image preview',pixels);assert(pixels.blue>25000&&pixels.red<500);
 await save();
 const result=await p.evaluate(async()=>{
  const {buildPdf}=await import('./js/pdfout.js'),ink=await import('./js/ink.js');
  const pdf=await buildPdf(pages(),ink),js=await import('./lib/pdf.min.mjs');
  const d=await js.getDocument({data:await pdf.arrayBuffer()}).promise;
  const texts=[];for(let i=1;i<=d.numPages;i++)texts.push((await(await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' '));
  return texts
 });
 assert.equal(result.length,2);assert.match(result[0],/Türev ve eğim/);assert.match(result[0],/Limits/);assert.doesNotMatch(result[0],/Calculus/);assert.match(result[1],/Chapter 2/);
 await edit();await p.click('[data-mode=image]');await p.click('[data-drop]');await p.waitForSelector('.confirmEdit');await save();
 await edit();await p.click('[data-mode=image]');assert.equal(await p.locator('.marks button').count(),0);
 await p.click('[data-base]');await p.click('.ov.small [data-ok]');await p.waitForSelector('.pdfObjectSheet',{state:'detached'});
 assert.equal(await p.evaluate(()=>pages()[0].pdf.file===base),true);assert.match(await text(),/Calculus I/);
 assert.match(await index(),/Calculus I/);assert.doesNotMatch(await index(),/Türev ve eğim/);
 assert.deepEqual(errors,[]);console.log(width,'PDF object edit OK');await p.close()
 }
}finally{await browser.close()}})()
