const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const ctx=await browser.newContext({viewport:{width:360,height:820},reducedMotion:'reduce'});
 const open=async()=>{
  const p=await ctx.newPage();
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{window.st=await import('./js/store.js');window.ui=await import('./js/ui.js')});
  return p
 };
 let p=await open();
 await p.evaluate(async()=>{
  st.put({id:'survive',type:'note',title:'Kaydedildi',kind:'text'});
  await st.finishWrites();
  await st.saveHistory([{day:'2026-01-01',at:1,data:new Blob(['prior'])}]);
  const old=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...params){
   const req=old.apply(this,params);
   if(this.name==='ver')this.transaction.abort();
   return req
  };
  try{
   await st.saveHistory([{day:'2026-01-02',at:2,data:new Blob(['bad'])}]);
   throw Error('abort was ignored')
  }catch(e){if(e.message==='abort was ignored')throw e}
  finally{IDBObjectStore.prototype.put=old}
 });
 assert.equal(await p.evaluate(async()=>(await st.localHistory())[0].at),1);
 await p.evaluate(()=>{
  const old=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   const request=old.apply(this,args);
   this.transaction.abort();
   return request
  };
  st.patch('survive',{title:'Uncommitted'});
  st.flush()
 });
 await p.close();p=await open();
 assert.equal(await p.evaluate(()=>st.get('survive').title),'Kaydedildi');
 for(const width of [320,390,820,1366]){
  await p.setViewportSize({width,height:820});
  await p.evaluate(()=>{
   document.documentElement.style.fontSize='22px';
   ui.A.rhythm()
  });
  for(const i of [0,1,2,3,4,5]){
   await p.click('[data-rh="'+i+'"]');
   assert(await p.evaluate(()=>document.querySelector('.rhBody').scrollWidth<=document.querySelector('.rhBody').clientWidth+1))
  }
  await p.click('.ov header [data-x]')
 }
 console.log('Interrupted write, previous snapshot, large root font checks OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
