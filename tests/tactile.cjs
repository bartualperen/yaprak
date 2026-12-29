const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{for(const width of [390,1366]){
  const reduce=width===1366;
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:!reduce,reducedMotion:reduce?'reduce':'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  const ready=async()=>{
   await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
    window.go=v=>ui.A.go({dataset:{v}})
   })
  };
  await p.goto('http://127.0.0.1:3000/');await ready();
  await p.evaluate(()=>go('focus'));
  assert.equal(await p.evaluate(()=>ui.calm()),reduce);
  await p.click('.fcb [data-a=focgo]');
  const end=await p.evaluate(()=>st.conf('fo').end);
  assert(end>Date.now());
  await p.click('[data-blend="1"]');
  assert.equal(await p.evaluate(()=>st.conf('infusion')),1);
  if(reduce)assert.equal(await p.locator('.sachet').evaluate(b=>b.getAnimations().length),0);
  async function center(sel){
   const b=await p.locator(sel).boundingBox();return [b.x+b.width/2,b.y+b.height/2]
  }
  const cup=await center('.brew');
  await p.mouse.move(...await center('[data-blend="2"]'));await p.mouse.down();
  await p.mouse.move(...cup,{steps:8});
  assert.equal(await p.locator('.teaDrag').count(),1);
  await p.mouse.up();
  assert.equal(await p.locator('.teaDrag').count(),0);
  assert.equal(await p.evaluate(()=>st.conf('infusion')),2);
  await p.mouse.down();await p.mouse.move(cup[0]+40,cup[1],{steps:5});await p.mouse.up();
  await p.waitForFunction(()=>{const r=document.querySelector('.sachet').getBoundingClientRect();const cup=document.querySelector('.brew').getBoundingClientRect();return r.x+r.width/2>cup.x+cup.width/2+12});
  assert.equal(await p.evaluate(()=>st.conf('fo').end),end);
  await p.click('.fcb [data-a=focgo]');
  const remaining=await p.evaluate(()=>st.conf('fo').rem);
  if(!reduce)await p.tap('[data-blend="0"]');else await p.locator('[data-blend="0"]').press('Enter');
  assert.equal(await p.evaluate(()=>st.conf('infusion')),0);
  assert.equal(await p.evaluate(()=>st.conf('fo').rem),remaining);
  await p.evaluate(()=>{ui.S.ht='bugun';go('health')});
  await p.click('[data-a=water][data-n="5"]');await p.waitForSelector('.wtr .on[data-n="5"]');
  assert.equal(await p.locator('.wtr .on').count(),5);
  await p.click('[data-a=water][data-n="5"]');await p.waitForSelector('.wtr .on[data-n="5"]',{state:'detached'});
  assert.equal(await p.locator('.wtr .on').count(),4);
  await p.evaluate(()=>go('more'));
  for(const name of ['motion','tactile'])await p.locator('.tg:has([name='+name+']) i').click();
  await p.reload();await ready();
  assert.deepEqual(await p.evaluate(()=>[ui.calm(),document.documentElement.hasAttribute('data-tactile')]),[true,false]);
  await p.evaluate(()=>go('focus'));assert.equal(await p.locator('.teaSet').count(),0);
  assert(await p.locator('#foc svg').isVisible());
  await p.evaluate(()=>go('more'));await p.locator('.tg:has([name=tactile]) i').click();
  await p.evaluate(()=>go('focus'));await p.click('[data-blend="1"]');
  assert.equal(await p.locator('.sachet').evaluate(b=>b.getAnimations().length),0);
  assert.deepEqual(errors,[]);await p.close();console.log('tactile OK',width)
 }}finally{await browser.close()}
})()
