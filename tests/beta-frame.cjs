const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:830},reducedMotion:'reduce',hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  const ready=async()=>{
   await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');
    window.st=await import('./js/store.js');
    await document.fonts.ready
   })
  };
  const width=()=>p.locator('#nav').evaluate(e=>e.offsetWidth);
  const center=async sel=>{
   const r=await p.locator(sel).boundingBox();return [r.x+r.width/2,r.y+r.height/2]
  };
  const drag=async(from,to)=>{
   await p.mouse.move(...await center(from));await p.mouse.down();
   await p.mouse.move(...(Array.isArray(to)?to:await center(to)),{steps:8});await p.mouse.up()
  };
  const ss=async name=>{
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+name+'.png'})
  };
  await p.goto('http://127.0.0.1:3000/');await ready();
  const normal=await width();
  await drag('#railSize',[318,400]);assert.equal(await width(),318);
  await p.reload();await ready();assert.equal(await width(),318);
  await p.press('#railSize','ArrowRight');assert.equal(await width(),326);
  await p.press('#railSize','Enter');assert.equal(await width(),normal);
  await p.evaluate(()=>{
   st.put({type:'folder',name:'Matematik',id:'math'});
   st.put({type:'note',title:'Türev',id:'n1',folder:'math',kind:'text'});
   ui.S.nf='math';ui.A.go({dataset:{v:'notes'}})
  });
  await p.click('#trail .railToggle');
  await p.waitForSelector('.library .nav2');
  assert(!await p.isVisible('#railSize'));
  await p.click('#trail .railToggle');
  await p.waitForSelector('#nav .branch');
  await p.press('#railSize','End');
  await p.click('#nav .branch button');
  assert.equal((await p.locator('.page.tn').boundingBox()).x,await width());
  await p.keyboard.press('Escape');
  await p.waitForSelector('.page',{state:'hidden'});
  await p.evaluate(()=>ui.A.look());
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-rail-photo]')]);
  const buffer=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=200;c.height=400;
   const g=c.getContext('2d');g.fillStyle='#3395cd';g.fillRect(0,0,200,400);
   g.fillStyle='#a4ce42';g.beginPath();g.arc(0,400,145,0,7);g.fill();return c.toDataURL().split(',')[1]
  });
  await chooser.setFiles({name:'zemin.png',mimeType:'image/png',buffer:Buffer.from(buffer,'base64')});
  await p.waitForSelector('html.railPhoto');
  assert.match(await p.locator('#nav').evaluate(e=>getComputedStyle(e).backgroundImage),/data:image\/jpeg/);
  await p.keyboard.press('Escape');await ss('rail');
  await p.reload();await ready();await p.waitForSelector('html.railPhoto');
  await p.evaluate(()=>ui.A.look());await p.click('[data-clear-photo]');await p.waitForSelector('html.railPhoto',{state:'detached'});
  await p.keyboard.press('Escape');
  await p.setViewportSize({width:360,height:790});
  await p.evaluate(()=>ui.A.tabset());
  await p.click('.pinToday label');
  await ss('before');
  await drag('[data-tab=notes] .orderGrip','[data-tab=focus] .orderGrip');
  assert.deepEqual(await p.evaluate(()=>st.conf('tabs')),['cal','focus','notes']);
  await ss('order');await p.keyboard.press('Escape');
  await p.tap('#nav .navToday');
  await p.waitForSelector('.daily');
  assert.equal(await p.getAttribute('#nav [aria-current]','data-v'),'today');
  await p.tap('[data-a=jumpAgenda]');
  await p.tap('[data-a=homeSettings]');
  await drag('[data-tab=progress] .orderGrip','[data-tab=resume] .orderGrip');
  await p.tap('[data-ok]');
  assert.equal(await p.evaluate(()=>st.conf('homeOrder')[3]),'progress');
  await drag('#nav .navToday','#nav .n-cal');
  assert.equal(await p.locator('.daily').count(),0);
  await drag('#nav .n-cal','#nav .navToday');
  await p.waitForSelector('.daily');
  await p.setViewportSize({width:1200,height:790});
  await p.waitForSelector('#railSize');
  assert.equal(await p.locator('#nav [aria-current]').count(),1);
  assert.deepEqual(errors,[]);console.log('Rail, photo, drag sorting and Today OK')
 }finally{await browser.close()}
})()
