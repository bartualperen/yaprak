const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [360,1366]){
  const p=await b.newPage({viewport:{width,height:830},reducedMotion:'reduce',colorScheme:width===360?'dark':'light'});
  const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  p.setDefaultTimeout(12000);
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
   window.util=await import('./js/util.js');
   const {today,dow,addD}=util,date=today();
   st.setConf('dersHol',false);
   st.put({type:'lesson',id:'class1',title:'Analiz',space:'school',slots:[{d:dow(addD(date,1)),s:'10:00',e:'11:00'}]});
   st.put({type:'event',id:'meeting',title:'Sunum',date,end:date,start:'17:00',stop:'18:00',space:'work'});
   st.put({type:'med',title:'Vitamin',date,times:['10:00','21:00']});
   st.put({type:'pay',kind:'bill',title:'Ev interneti',date,amount:1200,cur:'TRY'});
   st.put({type:'task',id:'job',title:'Kitap al',date,space:'school'});
   st.put({type:'note',id:'book',kind:'text',title:'Formüller',html:'Test',space:'school'});
   st.put({type:'note',id:'secret',kind:'text',title:'Gizli başlık',lock:{}});
   st.put({type:'note',id:'work',kind:'text',title:'Toplantı',space:'work'});
   ui.A.showToday()
  });
  await p.waitForSelector('.nextUp');
  assert.equal(await p.locator('.nextEntry').count(),4);
  await p.click('.nextEntry[data-k=task]');
  await p.click('.ov [data-a=connections]');
  assert.equal(await p.locator('[data-connect=secret]').count(),0);
  await p.click('[data-connect=book]');
  await p.keyboard.press('Escape');
  await p.selectOption('[name=space]','school');await p.click('.ov [data-ok]');
  await p.waitForSelector('.homeAgenda .linkedRow');
  await p.click('.linkedRow');
  await p.click('.tn [data-em]');await p.locator('.menu button').filter({hasText:'Bağlantılar'}).click();
  await p.click('[data-connect=meeting]');await p.click('[data-connect=class1]');
  await p.click('[data-connect=work]');await p.click('[data-unlink=work]');
  assert.deepEqual(await p.evaluate(()=>st.get('book').links),['job','meeting','class1']);
  await p.click('[data-follow=class1]');await p.waitForSelector('.ov [name=teacher]');
  await p.keyboard.press('Escape');await p.click('.tn [data-e=close]');
  await p.evaluate(()=>ui.A.showToday());
  await p.click('.nextEntry[data-k=lesson]');
  await p.waitForSelector('.tn .et');
  assert.equal(await p.inputValue('.tn .et'),'Formüller');
  await p.click('.tn [data-e=close]');
  await p.click('.n-more');await p.click('[data-a=spaces]');await p.click('[data-space=school]');
  await p.click('.n-notes');await p.waitForSelector('.nc [data-id=book]');
  assert.equal(await p.locator('.nc [data-id=work]').count(),0);
  await p.click('.n-cal');await p.waitForSelector('.cal .activeSpace');
  assert.equal(await p.locator('.cal [data-id=meeting]').count(),0);
  assert(await p.isVisible('.cal .linkedRow'));
  assert.equal(await p.evaluate(async()=>!!(await import('./js/when.js')).days(util.today(),util.today())[util.today()].find(x=>x.r.id==='meeting')),true);
  await p.keyboard.press('Control+k');await p.fill('#gq','/not Özet');await p.press('#gq','Enter');
  await p.waitForSelector('.tn .et');
  assert.equal(await p.inputValue('.tn .et'),'Özet');
  assert.equal(await p.evaluate(()=>st.get(document.querySelector('.tn')._id).space),'school');
  await p.click('.tn [data-e=close]');
  await p.keyboard.press('Control+k');await p.fill('#gq','/odeme Kira');await p.press('#gq','Enter');
  assert.equal(await p.inputValue('.ov [name=title]'),'Kira');await p.keyboard.press('Escape');
  await p.keyboard.press('Control+k');await p.fill('#gq','/etkinlik yarın 15:00 Proje');await p.press('#gq','Enter');
  assert.match(await p.inputValue('#qtext'),/Proje/);await p.click('[data-add]');
  await p.keyboard.press('Control+k');await p.fill('#gq','/alan');await p.press('#gq','Enter');
  await p.click('[data-space=all]');
  await p.evaluate(()=>ui.A.look());
  await p.click('input[name=dynamic][value=wall]');
  await p.click('[data-l=bg][data-v="3"]');
  await p.waitForSelector('html[data-tone=sage]');
  await p.click('input[name=dynamic][value=clock]');
  assert.deepEqual(await p.evaluate(async()=>{
   const {palette}=await import('./js/palette.js');
   return [6,7,11,17,20].map(h=>palette(st.conf('look'),'auto',h).scheme)
  }),['dark','light','light','light','dark']);
  assert.equal(await p.evaluate(async()=>{
   const c=document.createElement('canvas'),g=c.getContext('2d');
   g.fillStyle='#22bb44';g.fillRect(0,0,c.width,c.height);
   return (await import('./js/palette.js')).sampleTone(await new Promise(resolve=>c.toBlob(resolve)))
  }),'sage');
  await p.click('.ov footer [data-x]');
  await p.evaluate(async()=>{
   await util.script('lib/pdf-lib.min.js');
   const doc=await PDFLib.PDFDocument.create();
   doc.addPage().drawText('Calculus I',{x:70,y:720});
   const f=st.put({type:'folder',name:'Analiz',lesson:'class1'});st.setConf('studyFolder',f.id);
   await (await import('./js/docs.js')).importFile(new File([await doc.save()],'01.pdf',{type:'application/pdf'}),f.id);
   ui.A.go({dataset:{v:'focus'}})
  });
  await p.click('[data-a=focusDesk]');
  await p.waitForSelector('.split .ink.quietDesk .study-clock');
  await p.fill('.split .tn .ed','Limit ve türev');
  await p.click('.ink .study-clock');await p.waitForSelector('.study-clock[data-mode=pause]');
  await p.click('.ink .study-clock');await p.waitForSelector('.study-clock[data-mode=play]');
  assert(await p.isHidden('.ink .ph1'));
  await p.click('.quietToggle');assert(await p.isVisible('.ink .ph1'));
  await p.click('.quietToggle');
  const bounds=await p.evaluate(()=>['.ink .is','.tn .es2','.ink .study-clock','.quietToggle'].map(s=>{
   const e=document.querySelector(s),r=e.getBoundingClientRect();
   return r.width>30&&r.height>15&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+2
  }));
  assert.deepEqual(bounds,[true,true,true,true]);
  await p.click('.desk-return button:first-child');await p.waitForSelector('.ink .ph1');
  await p.click('.ink [data-i=close]');
  await p.evaluate(()=>window.flushAll());await p.reload();await p.waitForFunction(()=>window.yaprakReady);
  assert(await p.evaluate(async()=>{
   const st=await import('./js/store.js');
   return st.get('book').links.includes('class1')&&st.all('note').some(n=>n.html?.includes('Limit ve türev'))
  }));
  assert.deepEqual(errors,[]);console.log(width,'daylight OK');await p.close()
 }
 }finally{await b.close()}
})();
