const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
   const date='2030-12-01';
   for(let i=0;i<5;i++)st.put({type:'event',date,end:date,title:'Akışkanlar mekaniği '+i,start:'12:00',stop:'13:00'});
   Object.assign(ui.S,{view:'cal',calv:'month',cur:date,sel:date});
   st.setConf('weekNo',true);ui.render();await document.fonts.ready
  });
  for(const [width,height] of [[320,568],[360,800],[412,915],[740,360],[768,1024],[820,760],[1250,760],[1366,860]]){
   await p.setViewportSize({width,height});
   for(const style of ['mist','classic','glass','neon']){
    const metrics=await p.evaluate(async style=>{
     st.setConf('look',{style});ui.A._theme();ui.render();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const one=s=>document.querySelector(s),size=s=>parseFloat(getComputedStyle(one(s)).fontSize);
     const overflow=[...document.querySelectorAll('.cb,.mg,.wk,.cal .cm,.mday .dh')].filter(el=>el.scrollWidth>el.clientWidth+2).map(e=>e.className);
     const clipped=[...document.querySelectorAll('.nn,.dayMarks')].filter(el=>{
      const day=el.closest('.dc').getBoundingClientRect(),r=el.getBoundingClientRect();
      return day.top>r.top+1||day.bottom<r.bottom-1||day.left>r.left+1||day.right<r.right-1
     });
     return [size('.cb h1 button'),size('.nn'),!!one('.mg.withDots'),overflow,clipped.length,one('.cb h1 button').textContent]
    },style);
    const narrow=width<820;
    assert.deepEqual(metrics.slice(0,5),[narrow?16:18,narrow?12.5:13,narrow,[],0],width+' '+style+' '+JSON.stringify(metrics))
   }
   console.log(width,'default size and day alignment OK')
  }
  await p.setViewportSize({width:390,height:820});await p.click('[data-a=calvmenu]');
  await p.getByRole('menuitem',{name:'Yazı boyutu ve görünüm'}).click();
  await p.click('[data-value=large]');await p.click('[data-value=titles]');
  await p.click('.calPreferences footer [data-x]');
  await p.waitForSelector('.mg .pl');await p.evaluate(()=>window.flushAll());await p.reload();
  await p.waitForFunction(()=>window.yaprakReady);
  assert.equal(await p.locator('.nn').first().evaluate(e=>getComputedStyle(e).fontSize),'17px');
  assert.equal(await p.locator('.mg.withDots').count(),0);
  assert.deepEqual(errors,[]);console.log('Saved typography and item display OK')
 }finally{await b.close()}
})();
