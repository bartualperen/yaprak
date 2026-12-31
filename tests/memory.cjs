const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  const p=await b.newPage({viewport:{width:390,height:850},reducedMotion:'no-preference'});
  const s=await p.context().newCDPSession(p);
  await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{window.ui=await import('./js/ui.js')});
  for(const total of [20,120,220]){
   await p.evaluate(async total=>{
    for(let i=0;i<(total===20?20:100);i++){
     ui.A.go({dataset:{v:['notes','focus','more','pay','cal'][i%5]}});
     await new Promise(requestAnimationFrame)
    }
   },total);
   await p.waitForTimeout(1000);
   await s.send('HeapProfiler.collectGarbage');
   console.log(total,Math.round((await s.send('Runtime.getHeapUsage')).usedSize/1024),'KiB',await s.send('Memory.getDOMCounters'))
  }
 }finally{await b.close()}
})()
