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
   assert.equal(moves.size,48);
   await p.click('button[data-zone="0"]');
   await p.click('[data-pick="Şınav"]');
   await p.click('[data-pick="Şınav"]');
   assert.ok(await p.isDisabled('[data-transfer]'));
   await p.click('[data-gear="2"]');
   await p.click('[data-pick]');
   await p.click('path[data-zone="5"]');
   assert.equal(await p.locator('[data-pick]').count(),2);
   await p.click('[data-pick="Tek kol çekiş"]');
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/gym'+width+'.png'});
   assert.ok(await p.locator('.gym .sb,.gym button').evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
   await p.click('[data-transfer]');
   assert.equal(await p.locator('[data-k=t]').count(),2);
   await p.click('.ov [data-ok]');
   assert.ok(await p.evaluate(()=>st.all('work').some(w=>w.sets?.map(s=>s.t).join()==='Yerde göğüs press,Tek kol çekiş')));
   await p.waitForFunction(()=>document.querySelectorAll('.muscle li').length===2);
   // program → canlı antrenman → yeniden açılış → kayıt
   await p.click('[data-a=readyRoutine][data-n="1"]');
   await p.fill('.ov [name=title]','Salı');await p.click('.ov [data-ok]');
   await p.waitForSelector('.ov',{state:'detached'});
   await p.click('[data-a=runRoutine]');
   assert.equal(await p.locator('.liveMove').count(),6);
   await p.fill('.live [data-m="0"][data-s="0"][data-k=kg]','12,5');
   assert.equal(await p.inputValue('.live [data-m="0"][data-s="2"][data-k=kg]'),'12,5');
   await p.click('.setOk >> nth=0');await p.click('.setOk >> nth=1');
   assert.ok(await p.isVisible('.liveRest'));
   assert.ok(await p.locator('.live .sb,.live footer .btn').evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/live'+width+'.png'});
   await p.evaluate(()=>st.finishWrites());await p.reload();
   await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{window.st=await import('./js/store.js');const {S,A}=await import('./js/ui.js');S.ht='spor';A.go({dataset:{v:'health'}})});
   await p.click('[data-a=liveOpen]');
   assert.equal(await p.locator('.setRow.on').count(),2);
   await p.click('[data-skip]');await p.click('[data-end]');
   const done=await p.evaluate(()=>st.all('work').find(w=>w.notes==='Salı'));
   assert.deepEqual(done.sets,[{t:'Goblet squat',s:2,r:12,kg:12.5}]);
   assert.equal(await p.evaluate(()=>st.conf('live',null)),null);
   await p.click('.ov [data-x]');
   await p.waitForSelector('.ov',{state:'detached'});
   await p.click('[data-a=liftLog]');await p.click('.ov [data-x]');
   assert.deepEqual(errors,[]);
   await p.close()
  }
  console.log('Gym OK')
 }finally{await browser.close()}
})();
