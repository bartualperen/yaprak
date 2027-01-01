const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:390,height:850},locale:'tr-TR',hasTouch:true});
 p.setDefaultTimeout(10000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{
  window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');window.u=await import('./js/util.js');
  const date=u.today(),year=+date.slice(0,4);
  st.put({type:'note',date:year-1+date.slice(4),title:'Yolculuk',kind:'text'});
  st.put({type:'note',date:year-1+date.slice(4),title:'Gizli',lock:true});
  st.put({type:'grocery',title:'Süt',qty:1,cents:4100,receipt:'abc',group:'Gıda'});
  st.put({type:'doc',title:'Pasaport',date,cat:'diger'});
  st.put({type:'exam',date:u.addD(date,3),title:'Matematik',topics:[{t:'Limit'}]});
  st.put({type:'med',date,title:'Vitamin',stock:3,times:['09:00']});
  st.put({type:'income',date,amount:200,title:'Gelir'});
  st.put({type:'exp',date,amount:40,cur:'TRY'});
  for(let i=0;i<110;i++)st.put({type:'focus',date:u.addD(date,-i),min:20});
  ui.A.showToday()
 });
 await p.click('[data-a=rhythm]');
 for(const [i,match] of [[0,/Vitamin/],[1,/Yolculuk/],[2,/kayıtlı gün/],[3,/Limit|Matematik/],[4,/3 adet/],[5,/Pasaport/]]){
  await p.click('[data-rh="'+i+'"]');
  const text=await p.innerText('.rhBody');assert.match(text,match);assert(!text.includes('Gizli'));
  if(i===2&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/Yil46.png'})
 }
 await p.click('.ov header [data-x]');await p.click('[data-a=basket]');await p.click('[data-again]');
 assert.equal(await p.inputValue('[name=product]'),'Süt');
 await p.click('.ov header [data-x]');
 assert.equal(await p.evaluate(async()=> (await import('./js/finance.js')).dailyCash(u.today().slice(0,8)+'01').at(-1).balance),16000);
 await p.evaluate(()=>ui.A.calv({dataset:{v:'month'}}));
 await p.evaluate(()=>{
  const cv=document.querySelector('.cv');
  for(const [type,x] of [['touchstart',120],['touchmove',220],['touchend',0]]){
   const e=new Event(type,{bubbles:true,cancelable:true});e.touches=[{clientX:10,clientY:0},{clientX:x,clientY:0}];cv.dispatchEvent(e)
  }
 });
 assert.equal(await p.evaluate(()=>ui.S.calv),'week');
 await p.setViewportSize({width:1366,height:820});
 // Boyut değişince takvim 120 ms sonra yeniden çizilir; tutamak o sırada değişmesin
 await p.waitForTimeout(300);
 await p.evaluate(()=>{st.setConf('deskPanel',true);ui.render()});
 await p.locator('.agendaGrip').press('ArrowLeft');
 assert.equal(await p.evaluate(()=>st.conf('agendaWidth')),292);
 assert.deepEqual(errors,[]);console.log('Rhythm, cash, privacy, pinch and panel OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
