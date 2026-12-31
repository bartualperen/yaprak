// Run against a local web/ server with Playwright and Chromium.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const views=['cal','tasks','notes','pay','exp','health','habit','diary','docs','files','codes','travel','more','focus','prog','plan','sinav'];
const widths=[320,360,412,820,930,1024,1366];
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const p=await b.newPage({hasTouch:true,colorScheme:'dark',reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.argv[2]||'http://127.0.0.1:3000/');
    await p.waitForFunction(()=>window.yaprakReady);
    await p.evaluate(async()=>{
      window.ui=await import('./js/ui.js');
      const store=await import('./js/store.js');
      const lesson=store.put({type:'lesson',title:'Akışkanlar Mekaniği',slots:[{d:2,s:'08:00',e:'09:30'}]});
      const folder=store.put({type:'folder',lesson:lesson.id,name:lesson.title});
      store.setConf('studyFolder',folder.id);
      for(const title of ['Bölüm 10','Bölüm 2','Bölüm 1'])store.put({type:'note',kind:'text',folder:folder.id,title});
      await document.fonts.ready
    });
    for(const width of widths){
      await p.setViewportSize({width,height:800});
      for(const view of views){
        const overflow=await p.evaluate(v=>{
          const tab=['prog','plan','sinav'].includes(v);
          ui.S.ft=tab?v:'sayac';
          ui.A.go({dataset:{v:tab?'focus':v}});
          const elements=document.querySelectorAll('#main button,#main .col,#main h1,#nav button,#main .hb1,#main .seg,#main .row');
          return [...elements].filter(x=>x.clientWidth>0&&x.scrollWidth>x.clientWidth+2&&getComputedStyle(x).textOverflow!=='ellipsis')
            .map(x=>[x.className,x.innerText.slice(0,30),x.scrollWidth-x.clientWidth])
        },view);
        if(overflow.length)errors.push({width,view,overflow})
      }
    }
    assert.deepEqual(errors,[]);
    console.log(widths.length*views.length,'layout checks OK')
  }finally{await b.close()}
})()
