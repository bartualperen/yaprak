const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [320,390,1366]){
   const p=await browser.newPage({viewport:{width,height:800},reducedMotion:width===320?'reduce':'no-preference'});
   p.setDefaultTimeout(4500);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:3000/');
   await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async width=>{
    window.st=await import('./js/store.js');
    const {S,A}=await import('./js/ui.js');
    st.setConf('theme',width===390?'dark':'light');
    (await import('./js/app.js')).theme();
    S.ht='spor';A.go({dataset:{v:'health'}})
   },width);
   await p.click('[data-a=gym]');
   const moves=new Set();
   for(let z=0;z<8;z++){
    await p.click('button[data-zone="'+z+'"]');
    assert.ok(await p.locator('path[aria-pressed=true]').count()>=2);
    for(const name of await p.locator('[data-pick] b').allTextContents())moves.add(name)
   }
   assert.equal(moves.size,24);
   await p.click('button[data-zone="0"]');
   await p.click('[data-pick="Şınav"]');
   await p.click('[data-pick="Şınav"]');
   assert.ok(await p.isDisabled('[data-transfer]'));
   await p.click('[data-gear="2"]');
   await p.click('[data-pick]');
   await p.click('path[data-zone="5"]');
   assert.equal(await p.locator('[data-pick]').count(),1);
   await p.click('[data-pick="Tek kol çekiş"]');
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/gym'+width+'.png'});
   assert.ok(await p.locator('.gym .sb,.gym button').evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
   await p.click('[data-transfer]');
   assert.equal(await p.locator('[data-k=t]').count(),2);
   await p.click('.ov [data-ok]');
   assert.ok(await p.evaluate(()=>st.all('work').some(w=>w.sets?.map(s=>s.t).join()==='Yerde göğüs press,Tek kol çekiş')));
   assert.deepEqual(errors,[]);
   await p.close()
  }
  console.log('Gym OK')
 }finally{await browser.close()}
})();
