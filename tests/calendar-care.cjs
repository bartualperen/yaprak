const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,colorScheme:'dark',reducedMotion:'reduce'});
  p.setDefaultTimeout(4000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||'http://127.0.0.1:3000/');
  await p.waitForFunction(()=>window.yaprakReady);
  const next=await p.evaluate(async()=>{
   window.store=await import('./js/store.js');
   window.ui=await import('./js/ui.js');
   const {today,addD}=await import('./js/util.js');
   const date=today();
   Object.assign(ui.S,{view:'cal',calv:'month',cur:date,sel:date});
   store.put({id:'m1',type:'med',date,title:'D vitamini',times:['08:00','19:00'],dose:'1 damla',stock:20,per:2});
   store.put({id:'p1',type:'pay',date,title:'Elektrik faturası',amount:390,kind:'bill'});
   store.put({type:'event',date,end:date,title:'Ders',start:'12:00',stop:'13:00'});
   ui.render();
   await document.fonts.ready;
   window.tomorrow=addD(date,1);return window.tomorrow
  });
  await p.waitForSelector('.dl .care');
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
  assert.deepEqual(await p.locator('.dl .row .rb b').allTextContents(),['Elektrik faturası','D vitamini','Ders','D vitamini']);
  for(const stock of [18,20]){
   await p.locator('.dl [data-a=med]').first().click();
   await p.waitForFunction(n=>store.get('m1').stock===n,stock);
  }
  for(const paid of [true,false]){
   await p.locator('.dl [data-a=paid]').click();
   await p.waitForFunction(v=>!!store.get('p1').paid?.[ui.S.sel]===v,paid);
  }
  for(const width of [320,820,1366,360]){
   await p.setViewportSize({width,height:800});
   await p.evaluate(()=>ui.render());
   assert(await p.locator('.dl .care').evaluateAll(rows=>rows.length===3&&rows.every(r=>r.scrollWidth<=r.clientWidth+1)));
  }
  for(const calv of ['agenda','day','week','month']){
   await p.evaluate(v=>{Object.assign(ui.S,{sel:v==='month'?window.tomorrow:ui.S.sel,calv:v});ui.render()},calv);
   if(calv==='agenda')assert(await p.locator('.agl [data-a=med]').count()>=2);
   if(calv==='day'||calv==='week')assert(await p.locator('.tc [data-a=editmed]').count()>=2);
  }
  assert.equal(await p.locator('.dl .dose').count(),2);
  assert.equal(await p.locator('.dl .empty').count(),0);
  await p.locator('.dl [data-a=newat]').click();
  await p.locator('.quick-types [data-k=med]').click();
  assert.equal(await p.locator('input[name=date]').inputValue(),next);
  await p.locator('.sheet [data-x]').first().click();
  await p.locator('.dl [data-a=newat]').click();
  await p.locator('.quick-types [data-k=pay]').click();
  assert.equal(await p.locator('input[name=date]').inputValue(),next);
  assert.deepEqual(errors,[]);
  console.log('Calendar care OK');
 }finally{await browser.close()}
})()
