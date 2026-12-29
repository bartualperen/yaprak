const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'travel-'));
const output=path.join(folder,'Seyahat.html');
execFileSync(process.execPath,[path.resolve(__dirname,'../prototypes/travel/build.cjs'),output]);
const html=fs.readFileSync(output,'utf8');
fs.unlinkSync(output);fs.rmdirSync(folder);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  await p.setContent(html);await p.evaluate(()=>painting);
  const counts=()=>p.evaluate(()=>[data.countries.length,data.cities.length,data.days.size,data.flights]);
  assert.deepEqual(await counts(),[12,12,93,22]);
  await p.evaluate(async()=>{
   await Promise.all(Object.keys(flags).map(loadFlag));
   const t={start:'2024-02-28',end:'2024-03-01',from:'ist',to:'rom',mode:'train'};
   const all=summary([t,{...t,start:'2024-04-07',end:'2024-04-07',to:'mil',mode:'car'}],2024);
   if(all.days.size!==4||all.countries.length!==1||all.cities.length!==2||all.flights||all.distance)throw Error('leap day and duplicate countries');
   if(!validate({...t,to:'ist'},[])||!validate(t,[t])||!validate({...t,end:'2023-01-02'},[]))throw Error('invalid trips');
   if(Math.abs(km('ist','lon')-2500)>50)throw Error('great circle')
  });
  async function download(selector,h){
   const result=p.waitForEvent('download');
   await p.click(selector);
   const dl=await result;
   const file=await dl.path(),buf=fs.readFileSync(file);
   assert.equal(buf.readUInt32BE(16),1080);assert.equal(buf.readUInt32BE(20),h);
   if(process.env.PREVIEW)await dl.saveAs(path.join(process.env.PREVIEW,dl.suggestedFilename()))
  }
  await download('.passport [data-save]',1260);
  await p.tap('[data-tab=year]');
  await download('[data-save=year]',1350);
  await p.check('#home');assert.deepEqual(await counts(),[12,12,93,22]);
  assert.equal(await p.locator('.annual .flag').count(),365);
  await p.click('[data-month="0"]');await p.click('[data-day="2026-01-09"]');
  await p.click('[data-route]');
  assert(await p.locator('.resetRoute').isVisible());await p.click('.resetRoute');
  await p.click('[data-clear]');await p.click('[data-empty]');assert.deepEqual(await counts(),[0,0,0,0]);
  await p.click('[data-add]');await p.fill('[name=start]','2026-12-30');await p.fill('[name=end]','2027-01-02');await p.click('form button');
  assert.deepEqual(await counts(),[1,1,2,1]);
  await p.click('[data-move="1"]');assert.deepEqual(await counts(),[1,1,2,1]);
  await p.click('[data-add]');await p.click('form button');
  assert.match(await p.locator('.error').textContent(),/başka/);
  await p.keyboard.press('Escape');
  await p.click('.trip');await p.click('[data-edit]');await p.selectOption('[name=mode]','train');await p.click('form button');
  assert.deepEqual(await counts(),[1,1,2,0]);
  assert.equal(await p.locator('.year b').textContent(),'2027');
  await p.click('.trip');await p.click('[data-remove]');await p.click('[data-delete]');
  assert.deepEqual(await counts(),[0,0,0,0]);
  await p.click('[data-clear]');await p.click('[data-samples]');
  for(const width of [320,360,390,768,850,1024,1366,1920]){
   await p.setViewportSize({width,height:840});
   if(width<850)await p.click('[data-tab=year]');
   const overflow=await p.evaluate(()=>[...document.querySelectorAll('html,.annual,.days,.trip,.tools,.heading,.yearView')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className));
   assert.deepEqual(overflow,[],String(width)+' '+overflow)
  }
  assert.deepEqual(errors,[]);
  console.log('Travel OK: 8 widths, all flags, 2 PNG downloads, year rollover, leap day, editing, overlap, offline')
 }finally{await browser.close()}
})()
