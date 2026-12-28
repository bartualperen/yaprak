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
  pg.drawText('Calculus I',{x:40,y:525,size:25,font:await doc.embedFont('Helvetica-Bold')});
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
 const wait=()=>p.waitForSelector('.pdfSelection',{state:'detached'});
 const choose=async type=>{
  const r=await p.locator('.ip').first().boundingBox();
  const [x,y]=type==='text'?[65,535]:[144,350];
  await p.mouse.click(r.x+r.width*x/450,r.y+r.height*(1-y/600));
  await p.waitForSelector('.pdfSelection.'+type)
 };
 const save=async()=>{
  await p.click('.pdfActions [data-submit]');
  await p.waitForSelector('.pdfSelection',{state:'detached'});await wait()
 };
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:'/workspace/scratch/p28'+width+name+'.png'})};
 await p.waitForSelector('.ip');await p.waitForFunction(()=>document.querySelector('.ip .c0')?.width>10);
 await shot('read');
 assert.equal(await p.locator('[data-i=objects],.pdfBar,.pdfMarks').count(),0);
 const pageTop=()=>p.locator('.is').first().evaluate(el=>el.getBoundingClientRect().top);
 const top=await pageTop();
 await choose('text');assert.equal(await pageTop(),top);
 const text=()=>p.evaluate(async()=>{await window.flushAll();const pg=pages()[0].pdf;return (await(await(await docs.pdfDoc(pg.file)).getPage(pg.n)).getTextContent()).items.map(i=>i.str).join(' ')});
 assert.equal(await p.inputValue('[name=value]'),'Calculus I');
 assert.equal(await p.inputValue('[name=font]'),'sansb');
 await p.fill('[name=value]','Türev ve eğim');await p.selectOption('[name=font]','serifb');
 await p.fill('[name=color]','#165589');
 await shot('text');
 await p.press('.pdfSelection','Enter');await wait();
 assert.match(await text(),/Türev ve eğim/);assert.doesNotMatch(await text(),/Calculus I/);
 const index=()=>p.evaluate(async()=>(await import('./js/notes.js')).text(st.get(n.id)));
 const indexed=await index();
 assert.match(indexed,/Chapter 2/);assert.doesNotMatch(indexed,/Calculus I/);assert.match(indexed,/Türev ve eğim/);
 await p.click('[data-i=undo]');assert.match(await text(),/Calculus I/);
 await p.click('[data-i=redo]');assert.match(await text(),/Türev ve eğim/);
 await choose('image');
 const target=p.locator('.pdfSelection.image'),r=await target.boundingBox();
 assert.equal(await pageTop(),top);await shot('image');
 const corner=await target.locator('[data-corner=ne]').boundingBox();
 await p.mouse.move(corner.x+14,corner.y+14);await p.mouse.down();
 await p.mouse.move(corner.x-16,corner.y+34,{steps:5});await p.mouse.up();
 await p.waitForFunction(w=>document.querySelector('.pdfSelection').offsetWidth<w-12,r.width);
 await p.press('.pdfSelection','Shift+ArrowRight');
 await p.waitForFunction(x=>document.querySelector('.pdfSelection').getBoundingClientRect().x>x+2,r.x);
 await p.evaluate(()=>{
  const transfer=new DataTransfer();
  const bin=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lxO2bgAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
  transfer.items.add(new File([bin],'sample.png',{type:'image/png'}));
  document.querySelector('.pdfSelection').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData:transfer}))
 });
 assert(await target.evaluate(el=>el.style.backgroundImage.includes('blob:')));
 await p.click('[data-cancel]');await choose('image');
 await p.mouse.move(r.x+30,r.y+30);await p.mouse.down();await p.mouse.move(r.x+46,r.y+33,{steps:5});await p.mouse.up();
 await p.waitForFunction(x=>document.querySelector('.pdfSelection').getBoundingClientRect().x>x+10,r.x);
 await p.click('[data-crop]');
 await p.click('.ov [data-preview]');await p.waitForSelector('.scanResult');
 await p.click('.ov [data-ok]');await p.waitForSelector('.scn',{state:'detached'});
 await p.waitForFunction(()=>document.querySelector('.pdfSelection.image').style.backgroundImage.includes('blob:'));
 await p.fill('[name=ratio]','85');
 await p.setInputFiles('[name=photo]',{name:'blue.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await save();
 const pixels=await p.evaluate(()=>{
  const c=document.querySelector('.ip .c0'),g=c.getContext('2d'),img=g.getImageData(0,0,c.width,c.height).data;
  let red=0,blue=0;for(let i=0;i<img.length;i+=4){if(img[i]>img[i+2]+65)red++;if(img[i+2]>img[i]+90)blue++}
  return {red,blue}
 });
 console.log('Image preview',pixels);assert(pixels.blue>8500&&pixels.red<500);
 const result=await p.evaluate(async()=>{
  const {buildPdf}=await import('./js/pdfout.js'),ink=await import('./js/ink.js');
  const pdf=await buildPdf(pages(),ink),js=await import('./lib/pdf.min.mjs');
  const d=await js.getDocument({data:await pdf.arrayBuffer()}).promise;
  const texts=[];for(let i=1;i<=d.numPages;i++)texts.push((await(await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' '));
  return texts
 });
 assert.equal(result.length,2);assert.match(result[0],/Türev ve eğim/);assert.match(result[0],/Limits/);assert.doesNotMatch(result[0],/Calculus/);assert.match(result[1],/Chapter 2/);
 await choose('image');await p.click('[data-drop]');await wait();
 assert.equal(await p.locator('.pdfTarget.image').count(),0);
 await p.waitForFunction(()=>document.querySelector('.ip .c0').width>20);
 const remaining=await p.evaluate(async()=>{
  const pg=await (await docs.pdfDoc(pages()[0].pdf.file)).getPage(1);
  const js=await import('./lib/pdf.min.mjs');
  return (await pg.getOperatorList()).fnArray.filter(code=>code===js.OPS.paintImageXObject).length
 });
 assert.equal(remaining,0);
 await p.click('.ip[data-p="0"] [data-pm]');await p.getByRole('menuitem',{name:'Özgün sayfaya dön'}).click();
 await p.click('.ov.small [data-ok]');await p.waitForFunction(()=>pages()[0].pdf.file===base);
 assert.equal(await p.evaluate(()=>pages()[0].pdf.file===base),true);assert.match(await text(),/Calculus I/);
 assert.match(await index(),/Calculus I/);assert.doesNotMatch(await index(),/Türev ve eğim/);
 await choose('text');await p.fill('.pdfSelection','unsaved');await p.press('.pdfSelection','Escape');
 assert.match(await text(),/Calculus I/);
 await p.waitForSelector('.pdfBar',{state:'detached'});
 await p.click('[data-i=star]');await p.click('[data-i=jump]');await p.fill('.ov input','2');await p.click('[data-jump]');
 await p.waitForFunction(()=>document.querySelector('[data-i=jump]').textContent==='2 / 2');
 await p.click('[data-i=jump]');await p.click('[data-num="1"]');
 await p.waitForFunction(()=>document.querySelector('[data-i=jump]').textContent==='1 / 2');
 assert.deepEqual(errors,[]);console.log(width,'PDF object edit OK');await p.close()
 }
}finally{await browser.close()}})()
