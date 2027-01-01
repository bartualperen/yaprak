// Kayıtlar bellekte, IndexedDB'de kalıcı. Eşitleme: kayıt başına son yazan kazanır (updated).
import {uid,unb64} from './util.js';
export const db={};           // id -> kayıt
let idb=null;export let version=0;const subs=[];
export const onChange=f=>subs.push(f);
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const mem=new Map();
export let persistent=true;
export async function open(){
  try{
    const r=indexedDB.open('yaprak',2);
    r.onupgradeneeded=()=>{const d=r.result,h=d.objectStoreNames;h.contains('rec')||d.createObjectStore('rec',{keyPath:'id'});h.contains('blob')||d.createObjectStore('blob');h.contains('ver')||d.createObjectStore('ver')};
    idb=await req(r);idb.onversionchange=()=>idb.close();
    for(const x of await req(idb.transaction('rec').objectStore('rec').getAll()))db[x.id]=x;
    navigator.storage?.persist?.().catch(()=>{});
  }catch(e){persistent=false;console.warn('IndexedDB yok',e)}
}
let pend=new Set(),tm=0,writing=Promise.resolve();
function queue(id){pend.add(id);if(!tm)tm=setTimeout(flush,120)}
export function flush(){
  clearTimeout(tm);tm=0;const ids=[...pend];pend=new Set();
  if(!idb||!ids.length)return writing;
  let t;
  writing=new Promise((ok,no)=>{
    t=idb.transaction('rec','readwrite');
    t.oncomplete=()=>ok(true);
    t.onabort=()=>no(t.error);
    try{
      const s=t.objectStore('rec');
      ids.forEach(i=>db[i]?s.put(db[i]):s.delete(i))
    }catch(e){t.abort();no(e)}
  }).catch(e=>{
    ids.forEach(i=>pend.add(i));
    document.dispatchEvent(new CustomEvent('saveerror',{detail:e}));
    return false
  });
  return writing
}
let quiet=0;
const emit=ids=>{version++;if(!quiet)subs.forEach(f=>f(ids))};
export function batch(f){quiet++;try{f()}finally{quiet--;emit([])}}
export function put(r){
  if(!r.id&&r.space==null&&['event','task','note','folder','lesson','exam','study','focus'].includes(r.type)){
    const key=conf('space','all');
    if(key!=='all'&&!r.in&&!r.folder&&!r.lesson&&!r.exam)r.space=key
  }
  r.id||=uid();if(r.type==='note')r.rev=uid();r.created||=Date.now();r.updated=Math.max(Date.now(),(db[r.id]?.updated||0)+1);db[r.id]=r;queue(r.id);emit([r.id]);return r}
export const patch=(id,p)=>db[id]&&put({...db[id],...p});
export const get=id=>db[id]&&!db[id].gone?db[id]:null;
let cv=-1,cache={};
export function all(type){if(cv!==version){
  cache=Object.create(null);
  for(const r of Object.values(db))if(!r.trash&&!r.gone)(cache[r.type]??=[]).push(r);
  cv=version
 }
 return cache[type]??=[]}
export const trashed=()=>Object.values(db).filter(r=>r.trash&&!r.gone);
export const trash=id=>patch(id,{trash:Date.now()});
export const restore=id=>patch(id,{trash:null});
export function purge(id){const r=db[id];if(!r)return;for(const f of filesOf(r))if(!Object.values(db).some(o=>o.id!==id&&!o.gone&&filesOf(o).includes(f)))dropFile(f);dropVers(id);put({id,type:r.type,gone:1,created:r.created});for(const c of Object.values(db))if(c.in===id&&!c.gone)purge(c.id)}
export const gcFile=f=>{if(f&&db[f]&&!Object.values(db).some(o=>!o.gone&&filesOf(o).includes(f)))dropFile(f)};
export function filesOf(r){const s=new Set(r.files||[]);if(r.file)s.add(r.file);if(r.docx)s.add(r.docx);
  for(const m of String(r.html||'').matchAll(/data-file="([^"]+)"/g))s.add(m[1]);
  (r.pages||[]).forEach(p=>{p.pdf&&s.add(p.pdf.file);p.pdfBase&&s.add(p.pdfBase.file);p.img&&s.add(p.img);(p.o||[]).forEach(o=>o.file&&s.add(o.file))});(r.keep||[]).forEach(f=>s.add(f));return [...s]}
// ---- dosyalar
export async function addFile(blob,name){const id='f'+uid();await putBlob(id,blob);put({id,type:'file',name:name||blob.name||'dosya',mime:blob.type||'',size:blob.size});return id}
export async function putBlob(id,blob){
  if(!idb){mem.set(id,blob);releaseUrl(id);return}
  // Bazı WebView sürümlerinde Blob saklamak sorunlu; ArrayBuffer güvenli.
  const buf=await blob.arrayBuffer();const t=idb.transaction('blob','readwrite');t.objectStore('blob').put({buf,type:blob.type},id);
  await new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error||Error('Depolama dolu olabilir'))});
  releaseUrl(id)
}
export async function getBlob(id){if(!idb)return mem.get(id);const r=await req(idb.transaction('blob').objectStore('blob').get(id));return r&&new Blob([r.buf],{type:r.type})}
export async function blobIds(){return idb?req(idb.transaction('blob').objectStore('blob').getAllKeys()):[...mem.keys()]}
const urls=new Map(),loadingUrls=new Map();
function releaseUrl(id){
  loadingUrls.delete(id);
  if(urls.has(id)){URL.revokeObjectURL(urls.get(id));urls.delete(id)}
}
export async function fileUrl(id){
  if(urls.has(id))return urls.get(id);
  if(loadingUrls.has(id))return loadingUrls.get(id);
  const pending=getBlob(id).then(blob=>{
    if(!blob||loadingUrls.get(id)!==pending)return '';
    const url=URL.createObjectURL(blob);
    urls.set(id,url);
    return url
  }).finally(()=>{if(loadingUrls.get(id)===pending)loadingUrls.delete(id)});
  loadingUrls.set(id,pending);
  return pending
}
function dropFile(id){releaseUrl(id);if(idb)idb.transaction('blob','readwrite').objectStore('blob').delete(id);mem.delete(id);if(db[id])put({id,type:'file',gone:1})}
// ---- sürüm geçmişi: yalnız bu cihazda, eşitlenmez
const mv=new Map();
export async function getVers(id){return (idb?await req(idb.transaction('ver').objectStore('ver').get(id)):mv.get(id))||[]}
export async function addVer(id,force){const n=db[id];if(!n||n.lock||n.gone)return;const v={at:n.updated,title:n.title||'',...(n.kind==='ink'?{pages:n.pages}:{html:n.html||''})},L=await getVers(id),p=L.at(-1);
  if(p&&(p.at===v.at||!force&&v.at-p.at<6e5||JSON.stringify([p.title,p.html,p.pages])===JSON.stringify([v.title,v.html,v.pages])))return;
  L.push(v);let k=L.length,z=0;while(k>0&&L.length-k<25&&(z+=JSON.stringify(L[k-1]).length)<6e6)k--;const O=L.slice(Math.min(k,L.length-1));if(!idb){mv.set(id,O);return}if(!db[id]||db[id].lock)return;return new Promise(resolve=>{
    try{
      const tx=idb.transaction('ver','readwrite');
      tx.oncomplete=()=>resolve(true);
      tx.onabort=()=>resolve(false);
      tx.objectStore('ver').put(O,id)
    }catch{resolve(false)}
  })
}
export const dropVers=id=>{mv.delete(id);if(idb)idb.transaction('ver','readwrite').objectStore('ver').delete(id)};
// ---- birleştirme
const T=new Set(['grocery','flash','event','task','pay','note','folder','cal','list','day','habit','file','ext','med','meas','work','routine','meal','hday','dia','code','web','rule','focus','lesson','exam','study','doc','exp','income','saving','deposit','trip','dos','ent']);
// Dosyalar ve kayıtlar aynı işlemde yazılır. Başarısız işlem belleği değiştirmez.
export async function restoreBackup(recs,files){
  if(!idb||!await finishWrites())throw Error('Depolama kullanılamıyor');
  const incoming=new Map(),attachments=new Map(),now=Date.now();
  for(const r of recs){
    if(!r||typeof r.id!=='string'||!/^[\w:.-]{1,80}$/.test(r.id)||r.id in Object.prototype||
      !T.has(r.type)||!Number.isFinite(r.updated)||r.updated<=0||incoming.has(r.id))throw Error('Geçersiz kayıt');
    if(r.updated>now+864e5)r.updated=now;
    incoming.set(r.id,r)
  }
  const existing=new Set(await blobIds());
  for(const r of incoming.values()){
    if(r.type!=='file'||r.gone||existing.has(r.id))continue;
    const encoded=files[r.id];
    if(typeof encoded!=='string')throw Error('Eksik dosya');
    const buf=await unb64(encoded,r.mime).arrayBuffer();
    if(r.size!=null&&r.size!==buf.byteLength)throw Error('Eksik dosya');
    attachments.set(r.id,{buf,type:r.mime||''})
  }
  const changes=[...incoming.values()].filter(r=>!db[r.id]||r.updated>db[r.id].updated);
  const previous=changes.map(r=>db[r.id]);
  const tx=idb.transaction(['rec','blob'],'readwrite');
  await new Promise((resolve,reject)=>{
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error||Error('Yazılamadı'));
    try{
      for(const r of changes)tx.objectStore('rec').put(r);
      for(const [id,data] of attachments)tx.objectStore('blob').add(data,id)
    }catch(e){tx.abort();reject(e)}
  });
  changes.forEach((r,i)=>{if(db[r.id]===previous[i])db[r.id]=r});
  if(changes.length||attachments.size)emit([]);
  return changes.length
}
export function merge(recs){let n=0;const now=Date.now();
  for(const r of recs){if(!r||typeof r.id!=='string'||!/^[\w:.-]{1,80}$/.test(r.id)||!T.has(r.type)||!(r.updated>0))continue;
    if(r.updated>now+864e5)r.updated=now;
    const o=db[r.id];if(!o||r.updated>o.updated){db[r.id]=r;queue(r.id);n++}}
  if(n)emit([]);return n}
/** Eşitleme birleştirmesi. base: iki tarafın en son aynı olduğu andaki sürümler. Kayıt iki tarafta da değiştiyse not kopyalanır, işaret geçmişleri toplanır; yazılan hiçbir şey kaybolmaz. */
const nk=n=>JSON.stringify([n.title||'',n.html||'',n.pages||0,n.lock?.d||0]);
export function mergeSync(recs,base={}){const C=[],M=[];for(const r of recs){const o=db[r?.id],b=base[r?.id];if(!o||o.gone||r.gone||!(r.updated>o.updated)||!b||b===o.updated)continue;
    if(o.type==='note'){if(nk(o)!==nk(r))C.push(o)}else if(['med','habit','pay','hday','exam','lesson'].includes(o.type))M.push(o)}
  const n=merge(recs);C.forEach(keepCopy);M.forEach(o=>{const r=db[o.id],p={};for(const k of['log','paid','amounts'])if(o[k]&&!Array.isArray(o[k])&&JSON.stringify({...o[k],...r[k]})!==JSON.stringify(r[k]||{}))p[k]={...o[k],...r[k]};if(Object.keys(p).length)put({...r,...p})});return n}
export function keepCopy(o){const{id,created,...x}=structuredClone(o);const d=new Date(o.updated);return put({...x,...(o.lock?{}:{title:(o.title||'Adsız not')+` (diğer cihazdaki hali, ${d.toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})})`}),dup:id})}
export const dump=since=>Object.values(db).filter(r=>r.updated>(since||0));
export async function wipe(){pend.clear();if(idb){const t=idb.transaction(['rec','blob','ver'],'readwrite');t.objectStore('rec').clear();t.objectStore('blob').clear();t.objectStore('ver').clear();await new Promise(r=>t.oncomplete=r)}for(const k in db)delete db[k];emit([])}
// ---- cihaz ayarları
const L='yaprak:';
export const conf=(k,d)=>{try{const v=localStorage.getItem(L+k);return v==null?d:JSON.parse(v)}catch{return d}};
// Ignore stale or malformed list entries without overwriting the user's settings.
export function confIds(key){
 const list=conf(key,[]);
 return Array.isArray(list)?[...new Set(list.filter(id=>typeof id==='string'&&id.length))]:[]
}
export const setConf=(k,v)=>{try{localStorage.setItem(L+k,JSON.stringify(v));return true}catch(e){document.dispatchEvent(new CustomEvent("saveerror",{detail:e}));return false}};

// Şifreleme ve IndexedDB yazımı tamamlanmadan kapanışı onaylama.
const pendingWrites=new Set();
export function trackWrite(job){
  const result=Promise.resolve(job).catch(()=>{document.dispatchEvent(new CustomEvent('saveerror'));return false});
  pendingWrites.add(result);
  result.then(()=>pendingWrites.delete(result));
  return result
}
export async function finishWrites(){
  const first=flush();
  const results=await Promise.all([first,...pendingWrites]);
  return await flush()!==false&&!results.includes(false)
}

// Array key cannot collide with a note ID. Clearing the version store clears backups too.
export async function localHistory(){
 if(!idb)throw Error('Yerel depolama kullanılamıyor.');
 return await req(idb.transaction('ver').objectStore('ver').get(['snapshots']))||[]
}
export async function saveHistory(rows){
 const tx=idb.transaction('ver','readwrite');
 tx.objectStore('ver').put(rows,['snapshots']);
 return new Promise((ok,no)=>{
  tx.oncomplete=()=>ok();
  tx.onabort=()=>no(Error('Yedek kaydedilemedi. Cihazdaki boş alanı kontrol et.'))
 })
}
