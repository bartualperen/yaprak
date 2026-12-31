// Atlas, private attachments and future stops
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
  await p.selectOption('[name=to]','ank');
  await p.fill('[name=start]',day);await p.fill('[name=end]',day);
  const buffer=await p.screenshot();
  await p.setInputFiles('[data-photo]',{name:'private.png',mimeType:'image/png',buffer});
  await save();
  await p.waitForSelector('.trTicket');
  const [t]=await trips();
  assert.equal(t.files[0],t.photos[0]);
  await p.evaluate(()=>{
   const t=st.all('trip')[0],date=util.addD(util.today(),1);
   st.patch(t.id,{end:date,stops:[{date,to:'par',mode:'plane'}]});
   ui.render()
  });
  await tap('[data-atlas]');
  await tap('[data-turkey]');
  assert.equal(await p.locator('[data-stamp=par]').count(),0);
  assert.equal(await p.innerText('.atlasNumbers span:nth-child(3) b'),'1');
  await tap('[data-stamp=ank]');
  assert.match(await p.innerText('.atlasFocus'),/Ankara/);
  const [dl]=await Promise.all([p.waitForEvent('download'),tap('[data-recap]')]);
  assert.match(dl.suggestedFilename(),/Pasaport.png/);
  assert(!fs.readFileSync(await dl.path()).includes(buffer));
  await tap('[data-visit]');
  await p.waitForFunction(()=>document.querySelector('.trMemories img')?.naturalWidth>0);
  assert.deepEqual(errors,[]);
  console.log('Atlas OK')
 }finally{await browser.close()}
})()
