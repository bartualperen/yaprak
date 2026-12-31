const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await browser.newPage({viewport:{width:390,height:850},locale:'tr-TR',reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 const ready=async()=>{
  await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
   window.app=await import('./js/app.js');window.u=await import('./js/util.js')
  })
 };
 await p.goto('http://127.0.0.1:3000/');await ready();
 await p.evaluate(()=>{
  const date=u.today();
  st.put({type:'event',title:'Ekip toplantısı',date,end:date,start:'10:30',stop:'11:00'});
  st.put({type:'habit',title:'Yürüyüş',log:{[date]:1}});
  st.put({type:'task',title:'Kütüphaneye uğra',date:u.addD(date,1)});
  st.put({type:'grocery',title:'Elma',qty:1,cents:2300});
  st.put({type:'doc',title:'Pasaport',date:u.addD(date,12),cat:'diger'});
  ui.A.showToday()
 });
 await p.click(".weekPanel summary");await p.click("[data-metric=habit]");assert.equal(await p.innerText(".trendBars div:last-child b"),"1");await p.click('[data-week="-7"]');assert.equal(await p.innerText('.trendBars div:last-child b'),'–');
 await p.click('.briefTitle');await p.click('[data-period=am]');
 assert.match(await p.innerText('.briefBody'),/Ekip toplantısı/);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/Sabah43.png'});
 await p.click('[data-period=pm]');
 assert.match(await p.innerText('.briefBody'),/Kütüphaneye uğra/);
 assert.match(await p.innerText('.briefBody'),/1 \/ 1/);
 await p.click('[data-agenda]');
 assert(await p.evaluate(()=>ui.S.sel===u.addD(u.today(),1)));
 const file=await p.evaluate(()=>st.addFile(new Blob(['Deneme ✓'],{type:'text/plain'}),'örnek.txt'));
 await p.keyboard.press('Control+k');await p.fill('#gq','/yedek');await p.keyboard.press('Enter');
 await p.click('[name=autoHistory]',{force:true});
 await p.waitForSelector('[data-export]');
 for(let i=0;i<3;i++){
  await p.click('[data-capture]');await p.waitForSelector('[data-capture]:enabled')
 }
 assert.equal(await p.locator('[data-export]').count(),3);
 await p.reload();await ready();
 assert(await p.evaluate(async file=>{
  const rows=await st.localHistory();
  if(rows.length!==3||!st.conf('autoHistory'))return false;
  const text=await rows[0].data.text();
  await st.wipe();
  return await app.restoreText(text)&&st.all('grocery')[0]?.title==='Elma'&&await (await st.getBlob(file)).text()==='Deneme ✓'
 },file));
 await p.evaluate(()=>ui.A.passport());
 await p.waitForSelector('[data-tr-tab=pass]');
 assert.deepEqual(errors,[]);console.log('3.1 daily summary, commands, three backups, grocery recovery, passport OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
