const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'everyday-'));
const output=path.join(dir,'preview.html');
execFileSync(process.execPath,[path.resolve(__dirname,'../prototypes/everyday/build.cjs'),output]);
const html=fs.readFileSync(output,'utf8');
fs.unlinkSync(output);fs.rmdirSync(dir);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Network '+req.url())});
  await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('article').count(),3);
  await p.click('.paper [data-task="1"]');
  assert.equal(await p.locator('[data-task="1"][aria-pressed=true]').count(),3);
  await p.click('.natural [data-screen=finance]');
  assert.equal(await p.locator('.crystal .balance strong').textContent(),'4.700 ₺');
  await p.click('.crystal .bill');assert.equal(await p.locator('.paper .balance strong').textContent(),'5.150 ₺');
  await p.click('.paper [data-screen=notes]');await p.click('.natural [data-folder="1"]');
  assert.equal(await p.locator('.book').count(),3);
  await p.click('.crystal .book');await p.keyboard.press('Escape');
  await p.click('.natural [data-screen=today]');
  assert.equal(await p.locator('.paper .reading b').textContent(),'Haftalık plan');
  await p.click('.crystal [data-add]');await p.fill('dialog input','<em>Yeni görev</em>');await p.click('dialog .action');
  assert.equal(await p.locator('.job em').count(),0);assert.equal(await p.locator('.job').count(),12);
  await p.click('[data-reset]');
  await p.click('[data-mode=paper]');await p.click('[data-drink="6"]');
  assert.equal(await p.locator('.water [aria-pressed=true]').count(),6);
  await p.click('[data-week="2026-06-18"]');assert(await p.locator('.back').isVisible());
  await p.click('.back');await p.click('[data-shift="1"]');assert.equal(await p.locator('.grid button').count(),31);
  await p.click('[data-reset]');
  const problems=[];
  for(const width of [320,360,390,768,781,820,1060,1366,1920]){
   await p.setViewportSize({width,height:800});
   const issues=await p.evaluate(async()=>{
    const issues=[];
    for(const style of innerWidth>=1060?['all','crystal']:['natural','crystal','paper']){
     document.querySelector('[data-mode='+style+']').click();
     for(const screen of ['calendar','notes','finance','today']){
      document.querySelector('[data-screen='+screen+']').click();
      const scope=' '+style+' '+screen;
      if(document.documentElement.scrollWidth>innerWidth+1)issues.push('root'+scope);
      for(const el of document.querySelectorAll('.screen,.content,.tile,.job,.folders,.month,.grid,nav,nav button,.caption,.meta,.copy,.week>div,.water>div,.greeting h1')){
       if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)issues.push(el.className+scope+' '+el.scrollWidth+'/'+el.clientWidth)
      }
     }
    }
    return issues
   });
   if(issues.length)problems.push([width,issues])
  }
  assert.deepEqual(problems,[]);assert.deepEqual(errors,[]);
  console.log('Everyday: 9 widths, 4 sections, linked data, folders, dialogs, no network OK')
 }finally{await browser.close()}
})()
