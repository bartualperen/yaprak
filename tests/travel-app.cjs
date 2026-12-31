// Real application flow, without loading the standalone sample journeys.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:390,height:850},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:3000/')&&/^https?:/.test(r.url()))errors.push(r.url())});
  p.setDefaultTimeout(12000);
  async function ready(page){
   await page.waitForFunction(()=>window.yaprakReady);
   await page.evaluate(async()=>{
    window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
    window.app=await import('./js/app.js');window.util=await import('./js/util.js');
    window.when=await import('./js/when.js')
   })
  }
  await p.goto('http://127.0.0.1:3000/');await ready(p);
  const day=await p.evaluate(()=>util.today()),year=day.slice(0,4),end=await p.evaluate(()=>util.addD(util.today(),3));
  const tap=s=>p.tap(s),save=()=>tap('.trForm [data-ok]');
  const trips=()=>p.evaluate(()=>st.all('trip'));
  await tap('#nav .n-more');await tap('.tls [data-v=travel]');
  assert.equal(await p.locator('.trTicket').count(),0);
  await tap('.trPage [data-a=newTrip]');
  assert.equal(await p.locator('[name=to] optgroup').first().locator('option').count(),81);
  await p.selectOption('[name=to]','rom');
  await p.fill('[name=end]',end);await tap('[data-suggest]');
  await p.fill('[name=notes]','Rezervasyon <örnek>');await save();
  await p.waitForSelector('.trTicket');
  assert.equal((await trips()).length,1);
  await tap('.trTicket');await p.check('.trPack [data-index="0"]');
  await tap('.trDetail [data-x]');
  await tap('.trPage [data-a=newTrip]');await p.selectOption('[name=to]','par');await save();
  assert.match(await p.innerText('#toast'),/başka bir seyahat/);
  await tap('.trForm [data-x]');
  assert.equal((await trips()).length,1);
  await p.evaluate(()=>st.finishWrites());await p.reload();await ready(p);
  assert((await trips())[0].pack[0].done);
  await p.evaluate(()=>ui.A.showToday());
  await tap('.homeAgenda [data-k=trip]');
  assert.equal(await p.innerText('.trNotes'),'Rezervasyon <örnek>');
  await tap('[data-edit]');await p.selectOption('[name=to]','par');await save();
  assert.match(await p.innerText('.homeAgenda'),/Paris/);
  await p.evaluate(()=>ui.A.go({dataset:{v:'cal'}}));
  assert.equal(await p.evaluate(({day,end})=>{
   const items=when.days(day,end);
   return Object.values(items).flat().filter(x=>x.k==='trip'&&x.r.title.endsWith('Paris')).length
  },{day,end}),4);
  await tap('.dl [data-a=newat]');await tap('.quick-types [data-k=trip]');
  assert.equal(await p.inputValue('[name=start]'),day);await tap('.trForm [data-x]');
  await p.evaluate(()=>{ui.A.search()});await p.fill('#gq','rezervasyon');
  await tap('.res [data-k=trip]');await tap('[data-route]');
  await p.waitForSelector('.trReset');assert.equal(await p.locator('.ov').count(),0);
  await tap('.trReset');
  async function png(kind,h){
   const pending=p.waitForEvent('download');await tap('[data-png="'+kind+'"]');
   const download=await pending,buf=fs.readFileSync(await download.path());
   assert.equal(buf.readUInt32BE(16),1080);assert.equal(buf.readUInt32BE(20),h)
  }
  await png('pass',1260);
  await tap('[data-tr-tab=year]');await png('year',1350);
  await p.check('[name=home]');
  assert.equal(await p.locator('.trAnnual img').count(),new Date(Date.UTC(+year,1,29)).getUTCMonth()===1?366:365);
  await tap('[data-month="'+(Number(day.slice(5,7))-1)+'"]');
  await tap('[data-day="'+day+'"]');
  const backup=await p.evaluate(async()=>await (await app.backupBlob()).text());
  const other=await browser.newPage({viewport:{width:1366,height:800},reducedMotion:'reduce'});
  await other.goto('http://127.0.0.1:3000/');await ready(other);
  assert(await other.evaluate(text=>app.restoreText(text),backup));
  await other.evaluate(()=>ui.A.go({dataset:{v:'travel'}}));
  assert.equal(await other.locator('.trTicket').count(),1);
  assert.match(await other.innerText('.trTicket'),/Paris/);
  await tap('[data-remove]');await tap('.ov [data-ok]');await p.waitForSelector('.trEmpty');
  assert.equal((await trips()).length,0);
  await tap('#toast button');
  await p.waitForSelector('.trTicket');
  assert.equal((await trips()).length,1);
  assert.deepEqual(errors,[]);
  console.log('Travel integration OK: create, overlap, edit, packing, search, Today, calendar, PNG, backup, delete, undo')
 }finally{await browser.close()}
})()
