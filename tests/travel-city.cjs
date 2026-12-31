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
  await tap('.trForm .seg label:last-child');
  await p.selectOption('[name=to]','izm');
  await p.fill('[name=start]',year+'-04-08');
  await tap('[data-add-stop]');
  await p.selectOption('[name=stopCity]','ank');
  await p.fill('[name=stopDate]',year+'-04-10');
  await p.fill('[name=end]',year+'-04-12');
  await p.fill('[name=budget]','10.000,50');
  await p.setInputFiles('[data-ticket]',{name:'bilet.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-')});
  await save();
  await p.waitForSelector('.trTicket');
  const [t]=await trips();
  assert(t.oneWay && t.files.length===1);
  assert.equal(t.budget,1000050);
  await tap('[data-tr-tab=cities]');
  assert.match(await p.innerText('[data-city=ank]'),/3 gün/);
  assert.match(await p.innerText('[data-city=izm]'),/2 gün/);
  await tap('[data-city=ank]');
  await p.waitForSelector('[data-clear-city]');
  const wide={width:1366,height:800};
  await p.setViewportSize(wide);
  await p.click('#trail .railToggle');
  const visible=()=>p.isVisible('#nav');
  assert(!await visible());
  await p.reload();await ready(p);
  assert(!await visible());
  await p.setViewportSize({width:390,height:800});
  await p.waitForSelector('#nav');
  await p.setViewportSize(wide);
  await p.waitForSelector('#nav',{state:'hidden'});
  await p.keyboard.press('Control+Backslash');
  await p.waitForSelector('#nav');
  assert.deepEqual(errors,[]);
  console.log('Cities, trip and navigation OK');
 }finally{await browser.close()}
})()
