const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yaprak-test-'));
 const env={...process.env,PORT:'0',YAPRAK_DATA:dir,YAPRAK_TEST_ORIGIN:'http://127.0.0.1:3000'};
 const secret=cp.execFileSync(process.execPath,['server/yaprak.mjs','--init'],{env,encoding:'utf8'}).trim();
 const server=cp.spawn(process.execPath,['server/yaprak.mjs'],{env});
 let b;
 try{
 const url='http://127.0.0.1:'+await new Promise(ok=>server.stdout.once('data',r=>ok(String(r).trim().split(' ')[1])));
 b=await chromium.launch({executablePath:process.env.CHROME});
 const make=async()=>{
  const p=await b.newPage();
  await p.goto(env.YAPRAK_TEST_ORIGIN+'/');await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async options=>{
   window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
   const {exchange}=await import('./js/remote.js'),{backupBlob}=await import('./js/app.js');
   window.sync=(override={})=>exchange({...options,...override},backupBlob)
  },{url,secret});
  return p
 };
 const a=await make(),c=await make();
 const id=await a.evaluate(async()=>{
  const f=await st.addFile(new Blob(['attachment!']),'note.txt');
  return st.put({type:'note',kind:'text',title:'secret title',html:'v1',files:[f]}).id
 });
 await a.evaluate(()=>sync());
 const raw=()=>fs.readFileSync(path.join(dir,'snapshot'));
 assert(!raw().includes('secret title'));
 await assert.rejects(c.evaluate(()=>sync({secret:'0'.repeat(64)})),/kabul edilmedi/);
 await c.evaluate(()=>sync());
 assert.equal(await c.evaluate(async id=>await (await st.getBlob(st.get(id).files[0])).text(),id),'attachment!');
 await a.evaluate(id=>st.patch(id,{html:'A'}),id);
 await c.evaluate(id=>st.patch(id,{html:'B'}),id);
 await a.evaluate(()=>sync());await c.evaluate(()=>sync());await a.evaluate(()=>sync());
 for(const page of [a,c])assert.deepEqual(await page.evaluate(id=>st.all('note').filter(r=>r.id===id||r.dup===id).map(r=>r.html).sort(),id),['A','B']);
 await a.route(url+'/**',route=>route.abort());
 await assert.rejects(a.evaluate(()=>sync()));
 await a.unroute(url+'/**');
 await a.evaluate(()=>sync());
 const saved=raw();saved[22]^=1;
 await a.route(url+'/**',r=>r.fulfill({status:200,headers:{etag:'"'+('0'.repeat(64))+'"','access-control-allow-origin':'*','access-control-expose-headers':'etag'},body:saved}));
 await assert.rejects(a.evaluate(()=>sync()));
 assert.notDeepEqual(raw(),saved);
 const auth='Bearer '+require('node:crypto').createHash('sha256').update(Buffer.from(secret,'hex')).digest('hex');
 const res=await fetch(url+'/v1/snapshot',{method:'PUT',headers:{Authorization:auth,'If-Match':'"empty"'},body:Buffer.alloc(60)});
 assert.equal(res.status,412);console.log('Encrypted sync, auth, attachment, concurrent edits, reconnect, corruption and stale write OK')
 }finally{await b?.close();server.kill();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
