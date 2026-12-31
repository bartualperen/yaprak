const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:390,height:850},reducedMotion:'reduce'});
 p.setDefaultTimeout(9000);
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{
  window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
  st.put({type:'note',fav:true,title:'Plan',kind:'text'});
  st.put({type:'note',fav:true,title:'Özel',lock:true});
  ui.A.showToday()
 });
 assert.equal(await p.locator('.dayFav button').count(),1);
 for(const size of ['large','mini','normal']){
  await p.click('[data-a=homeSettings]');
  await p.click('label:has([name=cardSize][value='+size+'])');
  await p.click('.tabPrefs [data-ok]');
  await p.waitForSelector('.daily[data-cards='+size+']');
  for(const width of [320,390,768,820,960,1366]){
   await p.setViewportSize({width,height:680});await p.waitForTimeout(175);
   assert(await p.evaluate(()=>[...document.querySelectorAll('.daily,.lifeTile,.homeAgenda,.dayFav')].every(e=>e.clientWidth+2>=e.scrollWidth)),size+' '+width);
  }
 }
 await p.evaluate(()=>ui.A._quick({}));
 await p.fill('#qtext','yarın kira 12.500 TL');await p.click('.quick [data-add]');
 assert.equal(await p.inputValue('[name=amount]'),'12500');
 assert.equal(await p.evaluate(()=>st.all('pay').length),0);
 assert.deepEqual(errors,[]);console.log('Cards, privacy and payments OK')
 }finally{await b.close()}
})()
