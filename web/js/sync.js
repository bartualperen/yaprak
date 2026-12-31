// Yerel ağ eşitlemesi: Windows sunucu, telefon istemci. Her ileti AES-GCM ile şifreli; anahtar eşleştirme kodundan türetilir.
import {$,esc,ic,b64,unb64,script,hm,fmt,today,uid} from './util.js';
import {A,S,toast,sheet,ask,render} from './ui.js';
import {persistent,db,get,patch,version,merge,mergeSync,putBlob,getBlob,blobIds,filesOf,conf,setConf,onChange,flush} from './store.js';
import {And,Desk,Art,http} from './native.js';
const te=new TextEncoder(),td=new TextDecoder();
export const st={state:'',at:conf('syncAt',0),busy:false};
async function key(code){const k=await crypto.subtle.importKey('raw',te.encode('yaprak:'+code.replace(/[^A-Z0-9]/gi,'').toUpperCase()),'HKDF',false,['deriveKey','deriveBits']);return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:te.encode('yaprak-sync-1'),info:te.encode('aes')},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function pack(k,head,body){const h=te.encode(JSON.stringify(head)),b=body?new Uint8Array(body):new Uint8Array(0),p=new Uint8Array(4+h.length+b.length);new DataView(p.buffer).setUint32(0,h.length);p.set(h,4);p.set(b,4+h.length);const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,p)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o}
async function unpack(k,buf){const a=new Uint8Array(buf),p=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},k,a.slice(12))),n=new DataView(p.buffer).getUint32(0);return{h:JSON.parse(td.decode(p.slice(4,4+n))),b:p.slice(4+n)}}
const man=()=>{const o={};for(const i in db)o[i]=db[i].updated;return o};
// İki cihaz aynı milisaniyede bir notu değiştirmiş olabilir.
const revisions=()=>Object.fromEntries(Object.values(db).filter(r=>r.type==='note'&&r.rev).map(r=>[r.id,r.rev]));
const wantBlobs=async()=>{const h=new Set(await blobIds());return Object.values(db).filter(r=>r.type==='file'&&!r.gone&&!h.has(r.id)).map(r=>r.id)};
// ---- sunucu tarafı (Windows penceresi)
// Android köprüsünden tek seferde büyük bir Base64 metni geçirme.
const CHUNK=1024*1024, transfers=new Map();
function release(dev){const t=transfers.get(dev);clearTimeout(t?.timer);transfers.delete(dev)}
function hold(dev,t){
  release(dev);t.timer=setTimeout(()=>release(dev),120000);transfers.set(dev,t)
}
function complete(peer){
  st.at=Date.now();setConf('syncAt',st.at);st.peer=peer;st.state='';ui()
}
const SB=Object.create(null),WT=new Set();const wake=()=>{const L=[...WT];WT.clear();L.forEach(f=>f())};
export async function serve(buf){const k=await key(conf('pairCode'));let m;try{m=await unpack(k,buf)}catch{return null}const {h,b}=m;const re=(o,x)=>pack(k,{...o,n:h.n},x);
  if(Math.abs(Date.now()-h.t)>36e5*26)return re({err:'Telefon ve bilgisayarın saati çok farklı'});
  if(h.op==='man'){
    if(!persistent||await window.flushAll?.()===false)return re({err:'Bilgisayarda kayıt yapılamadı'});
    for(const [id,rev] of Object.entries(h.rev||{})){
      const r=get(id);
      if(r?.type==='note'&&r.rev&&r.updated===h.man[id]&&r.rev!==rev)patch(id,{})
    }
    const mine=man(),want=[],base={...h.man},recs=Object.values(db).filter(r=>!(h.man[r.id]>=r.updated));
    for(const i in h.man)if(!(mine[i]>=h.man[i])){want.push(i);delete base[i]}
    for(const r of recs)base[r.id]=r.updated;
    SB[h.dev]={base,version,token:h.n};
    return re({recs,want,chunk:CHUNK})
  }
  if(h.op==='recs'){
    const q=SB[h.dev];
    if(h.token&&q?.token!==h.token)return re({err:'Oturum değişti'});
    if(!persistent||await window.flushAll?.()===false)return re({err:'Bilgisayarda kayıt yapılamadı'});
    const changed=q?.version!==version;
    const n=mergeSync(h.recs,conf('base:'+h.dev,{})),ver=version;
    if(await flush()===false)return re({err:'Bilgisayarda kayıt yapılamadı'});
    if(q){
      for(const r of h.recs)q.base[r.id]=r.updated;
      if(!setConf('base:'+h.dev,q.base))return re({err:'Bilgisayarda kayıt yapılamadı'});
      if(SB[h.dev]===q)delete SB[h.dev]
    }
    const blobs=await wantBlobs();
    if(!h.token&&!blobs.length)complete(h.dev);
    return re({n,ver,changed,blobs})
  }
  if(h.op==='done'){complete(h.dev);return re({ver:version})}
  // telefon açıkken bekler; burada bir şey değişince hemen yanıt alır
  if(h.op==='wait'){st.live=Date.now();if(version===h.ver)await new Promise(ok=>{const finish=()=>{clearTimeout(t);WT.delete(finish);ok()};const t=setTimeout(finish,45000);WT.add(finish)});st.live=Date.now();return re({ver:version})}
  if(h.op==='get'){
    const t=transfers.get(h.dev);
    const f=t?.id===h.id&&t.file||await getBlob(h.id);
    if(!f)return re({none:1});
    if(h.offset==null)return re({type:f.type},await f.arrayBuffer());
    const end=Math.min(h.offset+CHUNK,f.size);
    if(end<f.size)hold(h.dev,{id:h.id,file:f});else release(h.dev);
    return re({type:f.type,size:f.size},await f.slice(h.offset,end).arrayBuffer())
  }
  if(h.op==='put'){
    const meta=get(h.id);if(meta?.type!=='file')return re({none:1});
    let parts=[b];
    if(h.offset!=null){
      const t=h.offset===0?{id:h.id,parts:[],size:0}:transfers.get(h.dev);
      if(!t?.parts||t.id!==h.id||t.size!==h.offset||b.length>CHUNK||t.size+b.length>meta.size||meta.size>4e8)return re({err:'Dosya boyutu uyuşmuyor'});
      t.parts.push(b);t.size+=b.length;
      if(t.size<meta.size){hold(h.dev,t);return re({next:t.size})}
      release(h.dev);parts=t.parts
    }
    try{await putBlob(h.id,new Blob(parts,{type:h.type}))}catch{return re({err:'Bilgisayarda kayıt yapılamadı'})}
    return re({ok:1})
  }
  return re({err:'?'})}
export function newCode(){const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(16));return [...r].map(x=>a[x%a.length]).join('').replace(/(.{4})(?=.)/g,'$1-')}
// ---- istemci tarafı (telefon)
async function call(host,k,h,body){const n=uid();const r=await unpack(k,await http(`http://${host}/y`,await pack(k,{...h,n,t:Date.now(),dev:conf('dev')},body)));if(r.h.n!==n)throw Error('Geçersiz yanıt');if(r.h.err)throw Error(r.h.err);return r}
let again=0,retry,failures=0,session=0;
function retryLater(){
  if(!conf('pair'))return;
  clearTimeout(retry);
  retry=setTimeout(()=>{if(document.visibilityState==='visible')syncNow()},Math.min(60000,3000*2**Math.min(failures++,5)))
}
function disconnect(){
  session++;lv=null;ver=null;again=failures=0;clearTimeout(retry);
  setConf('pair',null);setConf('base',{});setConf('syncAt',0);st.at=0;st.state='';ui()
}
async function transfer(send,ids,chunk){
  const missing=[],downloads=await wantBlobs();
  let i=0;
  const progress=()=>{st.state='Dosyalar eşitleniyor · '+(++i)+' / '+(ids.length+downloads.length);ui()};
  for(const id of ids){
    progress();const f=await getBlob(id);
    if(!f){missing.push(id);continue}
    let offset=0;
    do{
      const end=chunk?Math.min(offset+CHUNK,f.size):f.size;
      const {h}=await send({op:'put',id,type:f.type,offset:chunk?offset:undefined},await f.slice(offset,end).arrayBuffer());
      if(h.none){missing.push(id);break}
      if(end===f.size?!h.ok:h.next!==end)throw Error('Dosya boyutu uyuşmuyor');
      offset=end
    }while(offset<f.size)
  }
  for(const id of downloads){
    progress();const parts=[];let offset=0;
    for(;;){
      const {h,b}=await send({op:'get',id,offset:chunk?offset:undefined});
      if(h.none){missing.push(id);break}
      parts.push(b);offset+=b.length;
      if(chunk&&offset<h.size){if(!b.length)throw Error('Dosya boyutu uyuşmuyor');continue}
      const meta=get(id);
      if(meta){
        if(meta.size!=null&&meta.size!==offset)throw Error('Dosya boyutu uyuşmuyor');
        await putBlob(id,new Blob(parts,{type:h.type}))
      }
      break
    }
  }
  if(missing.length)throw Error('Eksik dosya var')
}
const networkErrors={
  ADDRESS:'Adres geçersiz. Bilgisayarda görünen IP adresini ve portu kontrol et.',
  DENIED:'Android ağ erişimine izin vermedi. Yaprak için yerel ağ iznini kontrol et.',
  ROUTE:'Bu adrese ağ yolu yok. Telefon ve bilgisayar aynı yerel ağda olmalı.',
  REFUSED:'Bağlantı reddedildi. Windows’ta Telefonla eşitle’yi aç ve portu kontrol et.',
  TIMEOUT:'Yanıt gelmedi. Aynı yerel ağda olduğunu ve Windows güvenlik duvarında Yaprak’a özel ağ izni verildiğini kontrol et.',
  NETWORK:'Bağlantı kesildi. Wi-Fi bağlantısını kontrol edip yeniden dene.',
  NOT_YAPRAK:'Bu adreste Yaprak yanıt vermedi. Windows’taki adresi ve portu kontrol et.',
  READ:'Eşitleme yanıtı telefonda okunamadı. Boş alanı kontrol edip tekrar dene.',
  'HTTP 503':'Windows’ta Yaprak henüz hazır değil. Biraz sonra tekrar dene.',
  'HTTP 504':'Bilgisayar zamanında yanıt vermedi. Windows’ta Yaprak’ı açıp tekrar dene.',
  'HTTP 413':'Aktarım Windows’un boyut sınırını aşıyor.'
};
function explain(e){
  const msg=e?.message;
  if(msg==='HTTP 403'||e?.name==='OperationError')return 'Kod uyuşmuyor';
  if(e?.name==='QuotaExceededError')return 'Depolama alanı yetersiz';
  if(Object.hasOwn(networkErrors,msg))return networkErrors[msg];
  if(['Telefonda kayıt yapılamadı','Bilgisayarda kayıt yapılamadı','Eksik dosya var','Dosya boyutu uyuşmuyor','Telefon ve bilgisayarın saati çok farklı','Ağ erişimine izin verilmedi','Eşleştirme kaydedilemedi','Eşitleme yanıtı okunamadı','Oturum değişti','Geçersiz yanıt'].includes(msg))return msg;
  return 'Eşitleme tamamlanamadı. Bağlantıyı test edip yeniden dene.'
}
function addresses(input){
  const hosts=new Set();
  for(const item of String(input||'').split(/[\n,]+/)){
    const h=item.trim().replace(/^http:\/\//i,'').replace(/\/(?:ping|y)?$/,'').trim();
    const m=/^([a-z0-9._-]+)(?:\s*:\s*(\d{1,5}))?$/i.exec(h);
    if(!m||m[2]&&(+m[2]<1||+m[2]>65535))continue;
    if(/^[\d.]+$/.test(m[1])&&(!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(m[1])||m[1].split('.').some(x=>+x>255)))continue;
    hosts.add(m[1]+':'+(m[2]||47811))
  }
  return [...hosts].slice(0,5)
}
let lastAddresses=[];
const priority=e=>e?.name==='OperationError'||e?.message==='HTTP 403'?4:
  ['ROUTE','REFUSED','TIMEOUT','NETWORK','ADDRESS'].includes(e?.message)?1:
  e?.message==='NOT_YAPRAK'?2:3;
export async function syncNow(loud,candidate){const p=candidate||conf('pair');if(!p)return false;if(st.busy){if(candidate)toast('Eşitleme sürüyor. Bitince tekrar dene.');else again=1;return false}const run=session;clearTimeout(retry);lv=null;st.busy=true;st.state='Eşitleniyor…';ui();
  let host=null;try{
    if(!persistent||await window.flushAll?.()===false)throw Error('Telefonda kayıt yapılamadı');
    const k=await key(p.code);let first,last;
    const tryHosts=async hosts=>{
      for(const h of hosts){
        if(session!==run)return;
        try{
          const m=man();
          first=await call(h,k,{op:'man',man:m,rev:revisions()});
          first.man=m;host=h;return
        }catch(e){if(!last||priority(e)>priority(last))last=e}
      }
    };
    await tryHosts(p.hosts);
    if(run!==session)return false;
    if(!host&&!candidate&&priority(last)===1&&And?.scan){
      const found=await new Promise(ok=>{
        const timer=setTimeout(()=>finish('[]'),9000);
        function finish(value){clearTimeout(timer);delete window._scan;ok(JSON.parse(value))}
        window._scan=finish;And.scan(+p.hosts[0].split(':')[1])
      });
      await tryHosts(found.filter(h=>!p.hosts.includes(h)))
    }
    if(run!==session)return false;
    if(!host)throw last||Error('Bilgisayar bulunamadı');
    // Yeni bağlantıyı ilk doğrulanmış yanıttan sonra, dosya aktarımından önce sakla.
    if(candidate||p.hosts[0]!==host){
      setConf('pair',{...p,hosts:[host,...p.hosts.filter(x=>x!==host)].slice(0,5)});
      const saved=conf('pair');
      if(saved?.code!==p.code||saved.hosts[0]!==host)throw Error('Eşleştirme kaydedilemedi')
    }
    if(candidate||host!==p.hosts[0]){lv=null;ver=null}
    const send=async(h,body)=>{
      if(session!==run)throw Error('Bağlantı kesildi');
      const r=await call(host,k,h,body);
      if(session!==run)throw Error('Bağlantı kesildi');
      return r
    };
    if(!persistent||await window.flushAll?.()===false)throw Error('Telefonda kayıt yapılamadı');
    if(session!==run)return false;
    const sent={...first.man},n=mergeSync(first.h.recs,conf('base',{}));const out=first.h.want.map(i=>db[i]).filter(Boolean);for(const r of [...first.h.recs,...out])sent[r.id]=r.updated;const r=await send({op:'recs',recs:out,token:first.h.n});
    if(await flush()===false)throw Error('Telefonda kayıt yapılamadı');
    if(session!==run)return false;
    if(!setConf('base',sent))throw Error('Telefonda kayıt yapılamadı');
    ver=r.h.ver;
    if(r.h.changed)again=1;
    await transfer(send,r.h.blobs||[],first.h.chunk===CHUNK);
    if(first.h.chunk){
      const done=await send({op:'done'});
      if(done.h.ver!==ver)again=1
    }
    if(session!==run)return false;
    failures=0;complete(host);
    if(loud)toast('Eşitleme tamam');if(n)render._soft?.();if(!again)live(host,k);return true}
  catch(e){
    if(session!==run)return false;
    console.warn('eşitleme',e);
    st.state=explain(e);
    if((!candidate||host)&&priority(e)!==4&&!['DENIED','ADDRESS','HTTP 413','Dosya boyutu uyuşmuyor','Telefon ve bilgisayarın saati çok farklı'].includes(e?.message))retryLater();
    if(loud)toast(st.state);
    return false
  }
  finally{st.busy=false;ui();if(again){again=0;setTimeout(syncNow,300)}}}
// Uygulama ekrandayken bilgisayardaki değişiklikler beklenmeden gelir
let ver,lv;
async function live(host,k){
  if(lv||ver==null||document.visibilityState!=='visible')return;
  const token=lv={};
  try{
    const r=await call(host,k,{op:'wait',ver});
    if(lv!==token||st.busy||document.visibilityState!=='visible')return;
    if(r.h.ver!==ver)setTimeout(syncNow,250);
    else setTimeout(()=>{if(conf('pair')?.hosts[0]===host)live(host,k)},0)
  }catch{if(lv===token&&!st.busy)retryLater()}
  finally{if(lv===token)lv=null}
}
const ui=()=>{const e=$('#syncst');if(e)e.textContent=stText();const b=$('#syncb');if(b){b.classList.toggle('spin',!!st.busy);b.classList.toggle('bad',!!st.state&&!st.busy);b.title=stText()}};
export const stText=()=>st.state||(st.at?`Son eşitleme ${fmt(new Date(st.at).toLocaleDateString('sv'),'k')} ${hm(st.at)}`:'Henüz eşitlenmedi');
A.syncnow=()=>syncNow(true);
A._pair=async(h,code)=>{
  const hosts=addresses(h);
  if(!hosts.length||!code)return toast('Adres veya kod eksik');
  if(!await ask('Bilgisayarla eşleştir',hosts.join(', ')+' adresindeki Yaprak ile kayıtlar birleştirilsin mi?','Eşleştir'))return;
  lastAddresses=hosts;
  const ok=await syncNow(true,{hosts,code});
  render();
  if(!ok&&!st.busy&&!conf('pair'))A.pairform()
};
A.pairform=()=>{
  const p=conf('pair'),hosts=p?.hosts||lastAddresses;
  const el=sheet('Bilgisayarla eşleştir',`<ol class="steps"><li>Windows’ta Yaprak → Diğer → Telefonla eşitle’yi aç.</li><li>Kare kodu okut veya aşağıya adres ve kodu yaz. Bağlantıyı kod girmeden de test edebilirsin.</li></ol>
    <label class="f"><span>Adres</span><input name="h" value="${esc(hosts.join(', '))}" placeholder="192.168.1.20:47811" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <button class="btn" type="button" data-ping>Bağlantıyı test et</button>
    <p class="hint" role="status" data-result style="white-space:pre-line;overflow-wrap:anywhere">${esc(st.state)}</p>
    <label class="f"><span>Kod</span><input name="k" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters"></label>`,
    {foot:`${p?'<button class="btn danger" data-un>Bağlantıyı kes</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Eşleştir</button>`});
  const input=$('[name=h]',el),status=$('[data-result]',el),test=$('[data-ping]',el);
  input.oninput=()=>status.textContent='';
  test.onclick=async()=>{
    const list=addresses(input.value);
    if(!list.length){status.textContent=networkErrors.ADDRESS;return}
    const before=input.value;
    test.disabled=true;status.textContent='Bağlantı kontrol ediliyor…';
    const results=await Promise.all(list.map(async h=>{
      try{await http('http://'+h+'/ping');return {h,ok:true}}
      catch(e){return {h,error:explain(e)}}
    }));
    test.disabled=false;
    if(!el.isConnected||el.inert||before!==input.value)return;
    const good=results.find(r=>r.ok);
    if(good)input.value=good.h;
    status.textContent=results.map(r=>r.h+' — '+(r.ok?'Yaprak’a bağlanıldı.':r.error)).join('\n')
  };
  $('[data-ok]',el).onclick=()=>{
    const h=input.value,k=$('[name=k]',el).value.trim();
    if(!addresses(h).length){status.textContent=networkErrors.ADDRESS;return}
    if(!k){status.textContent='Windows’taki eşleştirme kodunu yaz.';return}
    el.close();A._pair(h,k)
  };
  const u=$('[data-un]',el);if(u)u.onclick=()=>{disconnect();lastAddresses=[];el.close();render()}
};
A.pairshow=async()=>{if(!conf('pairCode'))setConf('pairCode',newCode());const i=await Desk.server(true);setConf('server',true);if(i.err)return toast('Eşitleme açılamadı: '+i.err);await script('lib/qrcode.js');const code=conf('pairCode'),hosts=i.ips.map(x=>x+':'+i.port);const q=qrcode(0,'M');q.addData(`yaprak://esle?h=${encodeURIComponent(hosts.join(','))}&k=${code}`);q.make();
  const el=sheet('Telefonla eşitle',`<div class="qr">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div><p>Telefonun kamerasıyla okut. Açılmazsa telefonda Diğer → Eşitleme’ye şunları yaz:</p><p class="big">${hosts.map(esc).join('<br>')||'Ağ bağlantısı yok'}</p><p class="big code">${code}</p><p class="hint">İkisi aynı Wi-Fi’da olmalı. Windows ilk seferde güvenlik duvarı izni sorar, “Özel ağlar”a izin ver. Kod parola gibidir, paylaşma.</p>`,{foot:`<button class="btn" data-nc>Kodu yenile</button><button class="btn pri" data-x>Tamam</button>`});
  $('[data-nc]',el).onclick=async()=>{setConf('pairCode',newCode());el.close();A.pairshow()}};
export function start(){if(!conf('dev'))setConf('dev',uid());
  if(Desk){Desk.onSync(async b=>{const r=await serve(b);return r});onChange(()=>wake());if(conf('server')&&conf('pairCode'))Desk.server(true)}
  if(conf('pair')||And){
    let pending;
    const schedule=(delay=1500)=>{
      clearTimeout(pending);
      if(!conf('pair')||document.hidden)return;
      pending=setTimeout(()=>{if(!document.hidden)syncNow()},delay)
    };
    const resume=()=>{clearTimeout(retry);failures=0;schedule(450)};
    onChange(()=>schedule());
    document.addEventListener('resume',resume);
    window.addEventListener('online',resume);
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)return resume();
      clearTimeout(pending);clearTimeout(retry);lv=null
    });
    setInterval(()=>schedule(0),3e5);schedule()
  }
  if(Art)cloud()}
// ---- claude.ai üzerindeki web sürümü: kayıtlar kişiye özel veri alanında tutulur
let col=null;const sent={};export let cloudOn=false;
async function cloud(){try{const [d,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!d||!u)return;const id=await u.id();col=d.collection('data/users/'+id);const s=await col.get();const recs=[];for(const x of s.docs)try{const r=JSON.parse(x.data().j);sent[r.id]=r.updated;recs.push(r)}catch{}merge(recs);cloudOn=true;render();
    let q=Promise.resolve(),tm;const up=()=>{clearTimeout(tm);tm=setTimeout(()=>{q=q.then(async()=>{for(const r of Object.values(db))if(!(sent[r.id]>=r.updated)){try{await col.doc(r.id.replace(/[^\w-]/g,'_')).set({j:JSON.stringify(r)});sent[r.id]=r.updated}catch(e){console.warn(e);st.state='Bazı kayıtlar buluta yazılamadı';ui();return}}st.at=Date.now();st.state='';ui()})},700)};onChange(up);up()}catch(e){console.warn('bulut',e)}}
