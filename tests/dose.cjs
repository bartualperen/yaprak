const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{for(const width of [320,390,1366]){
  const p=await b.newPage({viewport:{width,height:830},reducedMotion:'reduce',colorScheme:width===390?'light':'dark'});
  const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.setDefaultTimeout(7500);
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
   window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
   const {today,addD}=await import('./js/util.js');window.day=today();window.tomorrow=addD(day,1);
   for(const id of ['a','b'])st.put({type:'med',id,title:id==='a'?'Omega 3':'Uzun bir ilaç başlığı örneği',dose:'1 kapsül',date:addD(day,-8),stock:id==='a'?1:6,per:2,times:['10:00','19:00']});
   window.state=()=>['a','b'].map(id=>{const r=st.get(id);return [r.stock,Math.sign(r.log?.[day+'T10:00']||0)]});
   ui.S.ht='ilac';ui.A.go({dataset:{v:'health'}})
  });
  const check=async expected=>assert.deepEqual(await p.evaluate(()=>state()),expected);
  const gap=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.doseTray button,.dosePack button,.doseTools,.doseCell,.medLayout,.pillChoice,.ov .sb')].filter(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.innerText.slice(0,20),x.scrollWidth-x.clientWidth])),[]);
  await p.waitForSelector('.weeklyCase');
  await p.click('[data-a=doseWeek]');assert.equal(await p.locator('.bin').count(),0);
  await p.click('[data-a=doseWeek]');await p.waitForSelector('.bin');
  await p.click('.drawer[data-half="1"]:nth-child(8)');
  assert.deepEqual(await p.locator('.packTop b').allTextContents(),['19:00']);
  await p.click('.caseKey button');await p.click('[data-a=hdt]');
  await check([[1,0],[6,0]]);
  assert.equal(await p.locator('.bin').count(),14);await gap();
  await p.click('[data-a=hdn][data-n="7"]');await p.waitForSelector('.doseCell');
  assert.equal(await p.locator('.dosePack [data-a=med],.dosePack [data-a=doseGroup]').count(),0);
  await p.click('[data-a=hdt]');await p.click('[data-a=doseGroup][data-t="10:00"]');
  await p.click('.ov footer [data-x]');await check([[1,0],[6,0]]);
  await p.click('[data-a=doseGroup][data-t="10:00"]');await p.click('.ov [data-ok]');
  await p.waitForSelector('.fullPack');await check([[0,1],[4,1]]);await gap();
  await p.click('#toast button');await check([[1,0],[6,0]]);
  await p.click('.doseFace[data-id=a][data-t="10:00"]');await p.click('[data-skip]');
  await check([[1,-1],[6,0]]);
  await p.click('.doseFace[data-id=a][data-t="10:00"]');await p.click('[data-reset]');
  await p.click('.dosePack [data-a=med][data-id=a][data-t="10:00"]');
  await check([[0,1],[6,0]]);
  await p.click('.n-cal');await p.waitForSelector('.dl [data-id=a][data-a=med][aria-pressed=true]');
  await p.click('.dl [data-id=a][data-a=med][aria-pressed=true]');await check([[1,0],[6,0]]);
  await p.evaluate(()=>ui.A.go({dataset:{v:'health'}}));
  await p.click('[data-a=hadd]');await p.fill('.ov [name=title]','Deneme');
  await p.check('[name=shape][value=bottle]');await gap();
  await p.fill('input[name=stock]','30');await p.click('.ov [data-ok]');
  await p.waitForSelector('.mch .bottle');
  await p.evaluate(()=>window.flushAll());await p.reload();await p.waitForFunction(()=>window.yaprakReady);
  assert(await p.evaluate(async()=>(await import('./js/store.js')).all('med').some(x=>x.shape==='bottle'&&x.stockMax===30)));
  assert.deepEqual(errors,[]);console.log(width,'medication OK');await p.close()
 }}finally{await b.close()}
})();
