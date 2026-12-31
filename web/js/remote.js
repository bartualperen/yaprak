// Optional, single-account, encrypted snapshot sync. No endpoint until explicitly configured.
import {$,esc} from './util.js';
import {A,sheet,sw,toast,ask,render} from './ui.js';
import {db,version,conf,setConf,restoreBackup,keepCopy,finishWrites} from './store.js';
import {st as local} from './sync.js';
const max=48*1024*1024;
let running=false;
const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
function endpoint(raw){
 const url=new URL(raw);
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&url.hostname==='127.0.0.1'))throw Error('HTTPS adresi gerekli.');
 if(url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('Yalnızca sunucu kök adresini yaz.');
 return url.origin+'/v1/snapshot'
}
async function request(url,token,body,tag){
 const headers={Authorization:'Bearer '+token};
 if(!body&&tag)headers["If-None-Match"]=tag;
 if(body)Object.assign(headers,{'If-Match':tag,'Content-Type':'application/octet-stream'});
 const response=window.Desk?.remoteStore?await window.Desk.remoteStore(url,token,body,tag):
  await fetch(url,{method:body?'PUT':'GET',body,headers,redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(90000)});
 const status=response.status;
 if(status===304&&!body&&tag)return {etag:tag,data:null};
 if(status===412)throw Error('Diğer cihaz kaydetti. Tekrar eşitle.');
 if(status===401)throw Error('Anahtar kabul edilmedi.');
 if(status!==200&&status!==204)throw Error('Sunucu hatası · '+status);
 const etag=response.tag||response.headers?.get('ETag');
 if(!/^"(empty|[a-f0-9]{64})"$/.test(etag))throw Error('Sunucu sürümü okunamadı.');
 if(+response.headers?.get('Content-Length')>max+32)throw Error('Arşiv çok büyük.');
 const data=status===200?(response.data||await response.arrayBuffer()):null;
 if(data?.byteLength>max+32||(!body&&Boolean(data)===(etag==='"empty"')))throw Error('Geçersiz yanıt.');
 return {data,etag}
}
const stamp=r=>r.updated+':'+(r.rev||'');
const manifest=()=>Object.fromEntries(Object.values(db).map(r=>[r.id,stamp(r)]));
export async function exchange(options,make){
 if(running||local.busy)throw Error('Eşitleme sürüyor.');
 running=true;
 try{
  const url=endpoint(options.url);
  if(!/^[a-f0-9]{64}$/i.test(options.secret))throw Error('64 karakterlik kurulum anahtarını kontrol et.');
  const bytes=Uint8Array.from(options.secret.match(/../g),p=>parseInt(p,16));
  const token=hex(await crypto.subtle.digest('SHA-256',bytes));
  const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
  const prior=conf('remoteBase',{}),base=prior.url===url&&prior.account===token.slice(0,16)?prior:null;
  const remote=await request(url,token,null,base?.tag);
  if(local.busy||$('.page')||await window.flushAll?.()===false)throw Error('Önce açık düzenleyiciyi kapat ve kaydı tamamla.');
  if(base&&remote.etag==='"empty"')throw Error('Sunucu boşaldı. Yedekleri kontrol et.');
  if(remote.data&&remote.etag!==base?.tag){
   const arr=new Uint8Array(remote.data);
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:arr.slice(0,12)},key,arr.subarray(12));
   const j=JSON.parse(new TextDecoder().decode(clear));
   if(j.app!=='yaprak'||j.v!==1||!Array.isArray(j.recs)||!j.files)throw Error('Arşiv açılamadı.');
   const copies=[];
   for(const r of j.recs){
    const here=db[r.id];
    if(!here||r.type!=='note'||here.type!=='note'||stamp(here)===stamp(r))continue;
    const common=base?.records?.[r.id];
    if(stamp(here)!==common&&stamp(r)!==common){
     const other=r.updated>here.updated?here:r;
     if(!other.gone&&!other.trash)copies.push(other)
    }
   }
   if($('.page')||local.busy)throw Error('Düzenleme bitince tekrar dene.');
   await restoreBackup(j.recs,j.files);
   for(const copy of copies){
    if(!Object.values(db).some(r=>r.dup===copy.id&&r.sourceStamp===stamp(copy)))keepCopy({...copy,sourceStamp:stamp(copy)})
   }
   if(!await finishWrites())throw Error('Kayıt tamamlanamadı.');
   render()
  }
  const records=manifest();
  if(remote.etag===base?.tag&&JSON.stringify(records)===JSON.stringify(base.records))return;
  if(Object.values(db).reduce((s,r)=>s+(r.type==='file'&&!r.gone?+r.size||0:0),0)>max*.75)throw Error('Ekler sunucu sınırını aşıyor.');
  const rev=version,blob=await make();
  if(blob.size>max)throw Error('Arşiv 48 MB sınırını aşıyor.');
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await blob.arrayBuffer());
  const body=new Uint8Array(12+encrypted.byteLength);body.set(iv);body.set(new Uint8Array(encrypted),12);
  if(version!==rev||local.busy)throw Error('Yerel değişiklik var. Tekrar eşitle.');
  const saved=await request(url,token,body.buffer,remote.etag);
  if(!setConf('remoteBase',{url,account:token.slice(0,16),tag:saved.etag,records}))throw Error('Eşitleme geçmişi saklanamadı.')
 }finally{running=false}
}
export function remoteSetup(make){
 const run=async options=>{
  try{
   await exchange(options,make);
   const status='Son eşitleme · '+new Date().toLocaleString('tr-TR');
   setConf('remoteStatus',status);return status
  }catch(e){
   const message=e.name==='OperationError'?'Şifreli arşiv açılamadı.':e.name==='TypeError'?'Adres veya bağlantıyı kontrol et.':e.message;
   setConf('remoteStatus',message);throw Error(message)
  }
 };
 const auto=()=>{
  const c=conf('remoteOptions');
  if(c?.auto&&!running&&!local.busy&&!document.hidden&&!$('.page,.ov'))run(c).catch(()=>{})
 };
 setTimeout(auto,10000);setInterval(auto,300000);
 window.addEventListener('online',()=>setTimeout(auto,2000));
 A.remoteSetup=()=>{
  const saved=conf('remoteOptions',{});
  const box=sheet('Kendi sunucun',`<p class="hint">Kişisel sunucunu kurduktan sonra aynı anahtarı iki cihazda kullan. Takvim, notlar, sağlık kayıtları ve dosyalar dahil tüm arşiv cihazda şifrelenir ve birleştirilir.</p>
   <label class="f"><span>Sunucu adresi</span><input type="url" name="host" placeholder="https://alanadim.com" value="${esc(saved.url||'')}"></label>
   <label class="f"><span>Kurulum anahtarı</span><input type="password" name="secret" autocomplete="off" placeholder="${saved.secret?'Kayıtlı anahtar':'64 karakter'}"></label>
   ${sw('auto',!!saved.auto,'Otomatik eşitle','Uygulama ön plandayken 5 dakikada bir')}
   <p class="hint">Anahtar bu cihazda saklanır. Ayrı bir kopyasını güvenli yerde tut. Arşiv sınırı 48 MB.</p>
   <p role="status">${esc(conf('remoteStatus','Henüz bağlanmadı.'))}</p>`,
   {cls:'small',foot:'<button class="btn danger" data-forget>Bağlantıyı kaldır</button><button class="btn pri" data-run>Eşitle</button>'});
  const status=$('[role=status]',box),btn=$('[data-run]',box),forget=$('[data-forget]',box);
  btn.onclick=async()=>{
   const url=$('[name=host]',box).value.trim(),secret=$('[name=secret]',box).value.trim()||(url===saved.url?saved.secret:'');
   const options={url,secret,auto:$('[name=auto]',box).checked};
   btn.disabled=forget.disabled=true;status.textContent='Eşitleniyor…';
   try{
    const message=await run(options);
    if(!setConf('remoteOptions',options))throw Error('Bağlantı kaydedilemedi.');
    Object.assign(saved,options);status.textContent=message;toast('Sunucuyla eşitlendi')
   }catch(e){status.textContent=e.message}
   finally{btn.disabled=forget.disabled=false}
  };
  forget.onclick=async()=>{
   if(running||!await ask('Bağlantıyı kaldır','Cihazdaki bağlantı ayarları silinir. Sunucudaki arşiv korunur.','Kaldır'))return;
   for(const k of ['remoteOptions','remoteBase','remoteStatus'])localStorage.removeItem('yaprak:'+k);
   box.close()
  }
 }
}
