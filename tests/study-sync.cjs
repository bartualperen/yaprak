// Serve web/ locally, then run with Node and Playwright installed.
// CHROME=/usr/bin/chromium node tests/study-sync.cjs http://127.0.0.1:3000/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:3000/';
const errors=[];
async function open(browser,width){
  const p=await browser.newPage({viewport:{width,height:800},hasTouch:width<820});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  await p.goto(url);
  await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');
    window.store=await import('./js/store.js');
    window.sync=await import('./js/sync.js')
  });
  return p
}
async function study(browser,width){
  const p=await open(browser,width);
  await p.evaluate(()=>{
    store.put({type:'lesson',title:'Akışkanlar Mekaniği',slots:[{d:2,s:'08:00',e:'09:30'}]});
    ui.S.ft='prog';ui.A.go({dataset:{v:'focus'}})
  });
  await p.click('[data-a=lessonFiles]');
  await p.click('.pick button');
  await p.click('.fcb [data-a=focgo]');
  const end=await p.evaluate(()=>store.conf('fo').end);
  const pdf=await p.evaluate(async()=>{
    await (await import('./js/util.js')).script('lib/pdf-lib.min.js');
    const doc=await PDFLib.PDFDocument.create();
    for(let i=0;i<4;i++)doc.addPage();
    return [...await doc.save()]
  });
  const picker=p.waitForEvent('filechooser');
  await p.click('[data-a=studyAdd]');
  await (await picker).setFiles([10,2,1].map(n=>({name:'Bölüm '+n+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdf)})));
  await p.waitForFunction(()=>document.querySelectorAll('.study-list button').length===3);
  assert.deepEqual(await p.locator('.study-list span').allTextContents(),['Bölüm 1','Bölüm 2','Bölüm 10']);
  await p.locator('.study-list button').first().click();
  await p.waitForSelector('.page .ip');
  await p.locator('.page .is').evaluate(e=>e.scrollTo({top:e.scrollHeight,behavior:'instant'}));
  await p.click('.page [aria-label="Sonraki dosya"]');
  await p.waitForFunction(()=>document.querySelector('.page .et')?.value==='Bölüm 2');
  assert.equal(await p.evaluate(()=>store.conf('fo').end),end);
  await p.click('.page [aria-label="Önceki dosya"]');
  await p.waitForFunction(()=>document.querySelector('.page .is')?.scrollTop>250);
  await p.click('.page .study-clock');
  assert(await p.evaluate(()=>store.conf('fo').rem>0));
  await p.click('.page [data-i=close]');
  await p.click('[data-a=studyNotes]');
  assert.equal(await p.locator('.nc').count(),3);
  await p.click('.study-here');
  await p.click('[data-a=studyNew]');
  await p.fill('.page .et','Deneme');
  await p.click('.page [data-e=close]');
  await p.waitForFunction(()=>document.querySelectorAll('.study-list button').length===4);
  await p.close();
  console.log('study OK',width)
}
async function syncTest(browser){
  const host=await open(browser,1366),client=await open(browser,360);
  const pair=await host.evaluate(async()=>{
    const code=sync.newCode();store.setConf('pairCode',code);
    store.put({id:'trip1',type:'trip',from:'ist',to:'rom',date:'2026-12-30',end:'2027-01-02',
      title:'İstanbul → Roma',mode:'plane',allDay:true,pack:[{text:'Bilet',done:false}]});
    store.put({id:'note1',type:'note',title:'Başlangıç'});
    await store.addFile(new Blob([new Uint8Array(2100001).fill(37)]),'masaüstü.pdf');
    return {hosts:['127.0.0.1:47811'],code}
  });
  let requests=0,interrupt=true;
  await client.route('**/y',async route=>{
    const data=route.request().postDataBuffer();
    assert(data.byteLength<1100000);
    if(++requests===4&&interrupt)return route.abort();
    const body=await host.evaluate(async data=>{
      const r=await sync.serve(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
      return (await import('./js/util.js')).b64(new Blob([r]))
    },data.toString('base64'));
    await route.fulfill({body:Buffer.from(body,'base64')})
  });
  await client.evaluate(async()=>{
    Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
    await store.addFile(new Blob([new Uint8Array(2100001).fill(74)]),'telefon.pdf')
  });
  assert.equal(await client.evaluate(pair=>sync.syncNow(false,pair),pair),false);
  assert(await client.evaluate(()=>!!store.conf('pair')&&!sync.st.at));
  interrupt=false;
  assert(await client.evaluate(()=>sync.syncNow()));
  for(const p of [client,host]){
    assert(await p.evaluate(async()=>{
      for(const f of store.all('file')){
        const blob=await store.getBlob(f.id);
        if(!blob||blob.size!==2100001||!new Uint8Array(await blob.arrayBuffer()).every(x=>x===(f.name==='telefon.pdf'?74:37)))return false
      }
      return store.all('file').length===2
    }))
  }
  await client.evaluate(()=>{
    const t=store.get('trip1');
    store.patch(t.id,{pack:[{...t.pack[0],done:true}]})
  });
  assert(await client.evaluate(()=>sync.syncNow()));
  assert(await host.evaluate(()=>store.get('trip1').pack[0].done));
  await host.evaluate(()=>store.trash('trip1'));
  assert(await client.evaluate(()=>sync.syncNow()));
  assert.equal(await client.evaluate(()=>store.all('trip').length),0);
  // Deliberately put both edits in the same millisecond.
  const stamp=Date.now()+10;
  for(const p of [host,client])await p.evaluate(({stamp,title})=>{
    const original=Date.now;
    try{Date.now=()=>stamp;store.patch('note1',{title})}finally{Date.now=original}
  },{stamp,title:p===host?'Bilgisayar':'Telefon'});
  await client.evaluate(()=>sync.syncNow());
  await client.evaluate(()=>sync.syncNow());
  for(const p of [host,client])assert(await p.evaluate(()=>store.all('note').some(n=>n.dup==='note1')));
  await host.evaluate(()=>store.put({type:'file',id:'missing',size:1}));
  assert.equal(await client.evaluate(()=>sync.syncNow()),false);
  assert.equal(await client.evaluate(()=>sync.st.state),'Eksik dosya var');
  await host.evaluate(()=>store.putBlob('missing',new Blob(['x'])));
  assert(await client.evaluate(()=>sync.syncNow()));
  console.log('sync OK',requests)
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    await syncTest(browser);
    for(const width of [320,1366])await study(browser,width);
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})()
