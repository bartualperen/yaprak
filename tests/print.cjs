const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
 p.setDefaultTimeout(18000);p.on('pageerror',e=>console.log('ERROR',e.message));
 await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{
  window.ui=await import('./js/ui.js');window.store=await import('./js/store.js');
  const n=store.put({type:'note',kind:'ink',title:'Deneme',pages:Array.from({length:5},()=>({bg:'grid',o:[]}))});
  ui.A._save=async blob=>{window.count=(await PDFLib.PDFDocument.load(await blob.arrayBuffer())).getPageCount()};
  ui.A._print=()=>window.printed=true;
  await ui.A.note({dataset:{id:n.id}})
 });
 const print=async()=>{await p.keyboard.press('Control+p');await p.waitForSelector('.prView canvas')};
 await print();
 await p.selectOption('[name=num]','2');
 await p.fill('[name=range]','1-3,5');
 await p.click('[data-export]');await p.waitForFunction(()=>window.count===2);
 await p.click('[data-print]');await p.waitForFunction(()=>window.printed);
 assert.equal(await p.locator('.printJob img').count(),2);
 const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});
 assert.equal(await p.evaluate(async a=>(await PDFLib.PDFDocument.load(new Uint8Array(a))).getPageCount(),[...pdf]),2);
 await p.click('.printDialog header [data-x]');await p.click('[data-i=close]');
 await p.evaluate(async()=>{
  const n=await (await import('./js/docs.js')).importFile(new File(['Name,Value\nSample,42'],'Test.csv',{type:'text/csv'}));
  await ui.A.note({dataset:{id:n.id}})
 });
 await p.waitForSelector('.xl');await print();await p.fill('[name=cells]','A1:B2');await p.waitForSelector('.prView canvas');
 await p.click('.printDialog header [data-x]');await p.click('[data-a=closedoc]');
 await p.click('#nav .n-notes');
 const img=await p.screenshot();
 const pick=p.waitForEvent('filechooser');await p.click('.note-actions [data-a=scan]');
 await (await pick).setFiles({name:'scan.png',mimeType:'image/png',buffer:img});
 await p.click('[data-all]');await p.click('[data-rotate]');
 assert(await p.locator('.scanResult').evaluate(c=>c.width>c.height));
 await p.click('.ov [data-ok]');await p.waitForSelector('.ink .ip');await print();
 await p.click('.printDialog header [data-x]');
 await p.setViewportSize({width:1366,height:820});
 await p.evaluate(async()=>{
   ui.setSide(true);
   await ui.A.note({dataset:{id:store.put({type:'note',kind:'text',title:'Text',html:'<p>Sample</p>'}).id}})
 });
 await p.click('.tn .ed');await p.keyboard.press('Control+p');
 await p.emulateMedia({media:'print'});
 assert(await p.isVisible('.tn .ed'));
 assert(!await p.isVisible('.ink'));
 console.log('Print, range, PDF, spreadsheet, scanner OK')
 }finally{await b.close()}
})()
