const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [320,390,1180,1366]){
  const p=await b.newPage({viewport:{width,height:735},reducedMotion:'reduce',colorScheme:width<820?'dark':'light'});
  const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.setDefaultTimeout(5000);
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  const setup=async()=>p.evaluate(async()=>{
   window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
   const {today,addD}=await import('./js/util.js'),date=today();
   st.put({type:'event',title:'Sunum',date,end:date,start:'23:59',stop:'23:59'});
   st.put({type:'med',title:'Vitamin',date,times:['10:00','21:00']});
   st.put({type:'pay',kind:'bill',title:'Ev interneti',date,amount:1200,cur:'TRY'});
   st.put({type:'exam',title:'Akışkanlar',date:addD(date,1)});
   st.put({type:'task',title:'Kitap al',date});
   st.put({type:'habit',title:'Gitar',log:{}});
   st.put({type:'exp',title:'Market',date,amount:350});
   st.put({type:'note',kind:'text',title:'İş',html:'Test'});
   await document.fonts.ready
  });
  await setup();
  await p.click('.n-more');await p.fill('#settingsQuery','gorunum');
  assert(await p.isVisible('[data-a=look]'));assert(!await p.isVisible('.tls'));
  await p.fill('#settingsQuery','xyzabc');assert(await p.isVisible('.set [role=status]'));
  await p.fill('#settingsQuery','bicem');await p.click('[data-a=look]');
  const swatches=await p.locator('.tones i').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundImage));
  assert.equal(new Set(swatches).size,4);
  for(const key of ['sage','sand','lilac']){
   await p.click('[data-l=tone][data-v='+key+']');
   await p.waitForSelector('html[data-tone='+key+'] .tones [data-v='+key+'][aria-pressed=true]')
  }
  await p.click('.ov footer [data-x]');await p.reload();await p.waitForFunction(()=>window.yaprakReady);
  assert.equal(await p.getAttribute('html','data-tone'),'lilac');
  await p.keyboard.press('Control+k');await p.fill('#gq','saglik');await p.press('#gq','Enter');
  await p.waitForSelector('.hv');
  if(width>819){
   await p.click('.deskToggle');await p.waitForSelector('#deskPanel');
   await p.click('#deskPanel [data-k=exam]');await p.waitForSelector('.ov');await p.keyboard.press('Escape')
  }
  for(const v of ['cal','today','tasks','focus','pay','health','exp','files','notes','habit','more']){
   await p.evaluate(async v=>{
    const {A}=await import('./js/ui.js');
    v==='today'?A.showToday():A.go({dataset:{v}})
   },v);
   const bad=await p.evaluate(()=>{
    const rows=[...document.querySelectorAll('#main,#main .col,#main .seg,#main .hb1,#main .daily,#main .pr1,#main .row,#main .li,#main .hc1,#main .cb,#main .desk,#main button,#deskPanel')];
    // .ck::after extends the touch target by 9px on each side.
    return rows.filter(el=>!el.matches(".ck")&&el.clientWidth>0&&el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).textOverflow!=='ellipsis')
     .map(el=>[el.className,el.scrollWidth-el.clientWidth,el.innerText.slice(0,20)])
   });
   if(bad.length)errors.push({v,bad});
  }
  if(width>819){
   await p.click('#deskPanel [data-a=showToday]');
   await p.waitForSelector('.homeAgenda');
   await p.click('#deskPanel [data-a=deskPanel]');
   assert.equal(await p.locator('#deskPanel').count(),0)
  }
  await p.evaluate(async()=>{(await import('./js/ui.js')).A.look()});
  await p.click('[data-l=style][data-v=classic]');await p.waitForSelector('html[data-style=classic]');
  await p.click('[data-def]');await p.waitForSelector('html[data-style=mist][data-tone=sky]');
  console.log(width,JSON.stringify(errors));
  if(errors.length)process.exitCode=1;
  await p.close()
 }
 }finally{await b.close()}
})();
