const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME});
try{
const host=await b.newPage(),url=process.argv[2]||'http://127.0.0.1:3000/'
await host.goto(process.argv[3]||url);await host.waitForFunction(()=>window.yaprakReady)
const code=await host.evaluate(async()=>{window.server=await import('./js/sync.js');const s=await import('./js/store.js');const c=server.newCode();s.setConf('pairCode',c);s.put({type:'note',id:'testnote',title:'Desktop'});return c})
for(const method of ['qr','manual']){
 const p=await b.newPage({viewport:{width:390,height:820}});p.setDefaultTimeout(12000)
 const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await p.exposeFunction('post',async data=>{let r=await host.evaluate(async a=>{const x=await server.serve(Uint8Array.from(a).buffer);return x?Array.from(new Uint8Array(x)):null},Array.from(Buffer.from(data,'base64')));return r})
 await p.addInitScript(()=>{
 window.scans=0
 window.Native=new Proxy({pending:()=>'[]',night:()=>false,perms:()=>'{}',scan:()=>{scans++},http:async(id,url,data)=>{
  if(url.includes('192.168.1.9:'))return fromNative('http',{id,err:'TIMEOUT'})
  if(url.endsWith('/ping'))return fromNative('http',{id,ping:true})
  const r=await post(data)
  fromNative('http',JSON.stringify(r?{id,url:URL.createObjectURL(new Blob([Uint8Array.from(r)]))}:{id,err:'HTTP 403'}))
 }},{get:(o,k)=>o[k]||(()=>{})})
 })
 await p.goto(url);await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{window.actions=(await import('./js/ui.js')).A;window.sy=await import('./js/sync.js');window.store=await import('./js/store.js')})
 await p.evaluate(()=>actions.pairform())
 await p.fill('[name=h]','192.168.1.9')
 await p.click('[data-ping]')
 await p.waitForFunction(()=>document.querySelector('[data-result]').innerText.includes('Yanıt gelmedi'))
 await p.fill('[name=h]','192.168.1.9, http://127.0.0.1:47811/ping')
 await p.click('[data-ping]')
 await p.waitForFunction(()=>document.querySelector('[data-result]').innerText.includes('bağlanıldı'))
 assert.equal(await p.inputValue('[name=h]'),'127.0.0.1:47811')
 assert(!await p.evaluate(()=>store.conf('pair')))
 await p.keyboard.press('Escape')
 await p.waitForSelector('[name=h]',{state:'detached'})
 for(const good of [false,true]){
 const k=good?code:'bad'
 if(method==='qr')await p.evaluate(k=>{fromNative('route',JSON.stringify({go:'pair',h:'127.0.0.1:47811,192.168.1.9:47811',k}))},k)
 else{await p.evaluate(()=>{actions.pairform()});await p.fill('[name=h]','127.0.0.1');await p.fill('[name=k]',k);await p.locator('[data-ok]').last().click()}
 await p.locator('[data-ok]').last().click()
 await p.waitForFunction(g=>!sy.st.busy&&(g?sy.st.at>0:sy.st.state==='Kod uyuşmuyor'),good)
 assert.equal(await p.evaluate(()=>!!store.conf('pair')),good);assert.equal(await p.evaluate(()=>scans),0)
 if(!good){
   await p.waitForSelector('.ov:not(.out) [name=h]')
   await p.keyboard.press('Escape')
   await p.waitForSelector('[name=h]',{state:'detached'})
 }
 }
 if(method==='qr'){
  const sync=async()=>assert(await p.evaluate(()=>sy.syncNow(false)));
  await p.evaluate(()=>store.put({type:'income',id:'grant',date:'2028-01-31',amount:1234,title:'Burs'}));
  await sync();
  const amount=()=>host.evaluate(async()=>(await import('./js/store.js')).get('grant')?.amount);
  assert.equal(await amount(),1234);
  await host.evaluate(async()=>{(await import('./js/store.js')).patch('grant',{amount:2500})});
  await sync();
  assert.equal(await p.evaluate(()=>store.get('grant').amount),2500);
  await p.evaluate(()=>store.trash('grant'));
  await sync();
  assert(await host.evaluate(async()=>!!(await import('./js/store.js')).get('grant').trash));
  const failed=await p.evaluate(async()=>{
   const before=sy.st.at,original=window.flushAll;window.flushAll=async()=>false;
   try{return !await sy.syncNow(false)&&before===sy.st.at&&sy.st.state==='Telefonda kayıt yapılamadı'}
   finally{window.flushAll=original}
  });
  assert(failed);
  await sync();
 }
 await p.reload();await p.waitForFunction(()=>window.yaprakReady)
 assert(await p.evaluate(async()=>{const s=await import('./js/store.js');return !!s.conf('pair')&&s.db.testnote?.title==='Desktop'}))
 assert.deepEqual(errors,[]);console.log(method,'OK: wrong code, success, retained after reload');await p.close()
}
}finally{await b.close()}})()
