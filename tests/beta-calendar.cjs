// Check multi-day clipping, repeat exclusions, cache refresh and the desktop theme bridge.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const p=await b.newPage({viewport:{width:1300,height:820},reducedMotion:'reduce'});
  p.setDefaultTimeout(16000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.Desk=new Proxy({theme:async(t,material)=>{window.effect=material;return material!=='none'}},
    {get:(obj,k)=>obj[k]||(()=>{})})
  });
  await p.goto('http://127.0.0.1:3000/');
  await p.waitForFunction(()=>window.yaprakReady);
  await p.waitForSelector('html.nativeRail');
  assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgba(0, 0, 0, 0)');
  await p.evaluate(async()=>{window.ui=await import('./js/ui.js');ui.A.look()});
  await p.click('.railLook label:has([value=mica])');
  await p.waitForFunction(()=>window.effect==='mica');
  await p.click('.railLook label:has([value=none])');
  await p.waitForSelector('html.nativeRail',{state:'detached'});
  await p.keyboard.press('Escape');
  const info=await p.evaluate(async()=>{
   const st=await import('./js/store.js'),{days}=await import('./js/when.js');
   const a='2026-02-05',z='2026-02-08';
   const items=Array.from({length:5000},()=>({t:'Arşiv',d:'2024-04-01',e:'2024-04-03'}));
   const ext=st.put({type:'ext',items:[...items,{t:'Gezi',d:'2026-02-02',e:'2026-02-06'}]});
   const event=st.put({type:'event',title:'Ders',date:'2026-02-01',end:'2026-02-08'});
   st.put({type:'event',title:'Kurs',date:'2026-02-01',end:'2026-02-03',rep:{f:'d',i:3},ex:['2026-02-07']});
   const first=days(a,z),count=Object.values(first).flat().length;
   days(a,a);days(a,'2026-03-01');
   const reused=first===days(a,z);
   st.patch(ext.id,{hidden:true});st.patch(event.id,{end:'2026-02-05'});
   return {count,reused,visible:Object.values(days(a,z)).flat().length,all:Object.values(days(a,z,true)).flat().length,
    offsets:first[a].map(x=>x.i)}
  });
  assert.deepEqual(info,{count:8,reused:true,visible:3,all:5,offsets:[4,3,1]});
  assert.deepEqual(errors,[]);console.log('Calendar cache, recurrence and theme bridge OK')
 }finally{await b.close()}
})()
