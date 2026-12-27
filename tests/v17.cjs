const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [360,1366]){
  const p=await b.newPage({viewport:{width,height:800},reducedMotion:'reduce',colorScheme:'dark'});
  p.setDefaultTimeout(4000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto('http://127.0.0.1:3000/');
  const ready=async()=>{
   await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{window.ui=await import('./js/ui.js');window.st=await import('./js/store.js')})
  };
  await ready();
  await p.evaluate(()=>ui.A.homeSettings());
  await p.locator('[name=start]').evaluate(x=>x.click());
  await p.click('[data-tab=progress] [data-dir="1"]');
  await p.click('[data-ok]');
  await p.reload();await ready();
  await p.waitForSelector('.daily');
  assert.equal(await p.evaluate(()=>st.conf('homeOrder')[1]),'progress');
  if(width>1200){
   await p.click('[data-a=compactNav]');await p.click('[data-a=deskPanel]');
   await p.waitForSelector('#deskPanel');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await p.evaluate(async()=>{
   st.put({type:'folder',id:'f',name:'Fizik'});st.setConf('studyFolder','f');
   st.put({type:'focus',folder:'f',date:(await import('./js/util.js')).today(),min:25});
   st.put({type:'note',id:'n',folder:'f',title:'Ders',kind:'text',html:'<p>Kuvvet</p>'});
   ui.A.go({dataset:{v:'focus'}})
  });
  await p.click('.weekGoal');await p.fill('#asktext','80');await p.click('[data-ok]');
  await p.waitForSelector('.courseProgress progress[value="25"][max="80"]');
  await p.click('[data-a=resourceProgress]');await p.selectOption('[data-stage]','2');
  assert.equal(await p.evaluate(()=>st.get('n').studyStage),2);
  await p.keyboard.press('Escape');
  await p.evaluate(()=>ui.A.note({dataset:{id:'n'}}));
  await p.click('.tn .ed');await p.keyboard.press('End');
  await p.click('[data-mode=file]');await p.getByText('Satır içi çizim',{exact:true}).click();
  await p.waitForSelector('.inlinePad canvas');
  const box=await p.locator('.inlinePad canvas').boundingBox();
  const stroke=async()=>{
   await p.mouse.move(box.x+30,box.y+25);await p.mouse.down();await p.mouse.move(box.x+120,box.y+60,{steps:12});await p.mouse.up()
  };
  await stroke();await stroke();await p.locator('.inlinePad').getByText('Geri al').click();
  const cdp=await p.context().newCDPSession(p);
  const pen=(type,x,y)=>cdp.send('Input.dispatchMouseEvent',{
   type,pointerType:'pen',button:'left',buttons:type==='mouseReleased'?0:1,
   x:box.x+x,y:box.y+y,clickCount:1
  });
  const side=detail=>p.evaluate(detail=>document.dispatchEvent(new CustomEvent('penButton',{detail})),detail);
  const count=()=>p.evaluate(()=>st.get(document.querySelector('.ed figure').dataset.note).pages[0].o.length);
  await pen('mousePressed',25,20);await side(true);
  await pen('mouseMoved',30,25);await pen('mouseReleased',120,60);await side(false);
  assert.equal(await count(),0);
  await pen('mousePressed',30,25);await pen('mouseMoved',90,50);await pen('mouseReleased',120,60);
  assert.equal(await count(),1);
  await p.locator('.inlinePad').getByText('Bitti').click();
  await p.click('[data-e=close]');await p.waitForTimeout(350);
  await p.reload();await ready();
  await p.evaluate(()=>ui.A.note({dataset:{id:'n'}}));
  await p.waitForSelector('.inlineEdit');
  assert.match(await p.innerText('.ed'),/Kuvvet/);
  assert.equal(await p.evaluate(()=>st.get(document.querySelector('.ed figure').dataset.note).pages[0].o.length),1);
  assert.deepEqual(errors,[]);console.log(width,'OK');await p.close()
 }
 }finally{await b.close()}
})();
