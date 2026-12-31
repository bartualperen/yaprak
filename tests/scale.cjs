const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await b.newPage({viewport:{width:390,height:840},reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
 const out=await p.evaluate(async()=>{
 const st=await import('./js/store.js'),ui=await import('./js/ui.js'),u=await import('./js/util.js');
 const now=Date.now(),date=u.today(),rows=[];
 for(let i=0;i<15000;i++){
 const d=u.addD(date,i%730-365);
 rows.push({id:'seed'+i,type:i<10000?'event':'note',date:d,end:d,allDay:true,title:'Ders '+i,kind:'text',created:now,updated:now})
 }
 st.merge(rows);await st.finishWrites();
 const measure=f=>{const t=performance.now();f();document.body.offsetHeight;return Math.round(performance.now()-t)};
 const search=measure(()=>{ui.A.search();const q=document.querySelector('#gq');q.value='Ders';q.oninput()});
 document.querySelector('.ov').close();
 const times=[];
 for(let i=0;i<100;i++){
 times.push(measure(()=>ui.A.go({dataset:{v:i%2?'cal':'notes'}})));
 if(i%5===0)await new Promise(requestAnimationFrame)
 }
 times.sort((a,b)=>a-b);
 return {search,median:times[50],p95:times[95],events:st.all('event').length,notes:st.all('note').length}
 });
 console.log(out);assert.equal(out.events,10000);assert.equal(out.notes,5000);assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
