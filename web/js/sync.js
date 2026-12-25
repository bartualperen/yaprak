// Yerel ağ eşitlemesi: Windows sunucu, telefon istemci. Her ileti AES-GCM ile şifreli; anahtar eşleştirme kodundan türetilir.
import {$,esc,ic,b64,unb64,script,hm,fmt,today,uid} from './util.js';
import {A,S,toast,sheet,ask,render} from './ui.js';
import {db,version,merge,mergeSync,putBlob,getBlob,blobIds,filesOf,conf,setConf,onChange,flush} from './store.js';
import {And,Desk,Art,http} from './native.js';
const te=new TextEncoder(),td=new TextDecoder();
export const st={state:'',at:conf('syncAt',0),busy:false};
async function key(code){const k=await crypto.subtle.importKey('raw',te.encode('yaprak:'+code.replace(/[^A-Z0-9]/gi,'').toUpperCase()),'HKDF',false,['deriveKey','deriveBits']);return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:te.encode('yaprak-sync-1'),info:te.encode('aes')},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function pack(k,head,body){const h=te.encode(JSON.stringify(head)),b=body?new Uint8Array(body):new Uint8Array(0),p=new Uint8Array(4+h.length+b.length);new DataView(p.buffer).setUint32(0,h.length);p.set(h,4);p.set(b,4+h.length);const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,p)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o}
async function unpack(k,buf){const a=new Uint8Array(buf),p=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},k,a.slice(12))),n=new DataView(p.buffer).getUint32(0);return{h:JSON.parse(td.decode(p.slice(4,4+n))),b:p.slice(4+n)}}
const man=()=>{const o={};for(const i in db)o[i]=db[i].updated;return o};
const wantBlobs=async()=>{const h=new Set(await blobIds());return Object.values(db).filter(r=>r.type==='file'&&!r.gone&&!h.has(r.id)).map(r=>r.id)};
// ---- sunucu tarafı (Windows penceresi)
const SB={},WT=new Set();const wake=()=>{const L=[...WT];WT.clear();L.forEach(f=>f())};
export async function serve(buf){const k=await key(conf('pairCode'));let m;try{m=await unpack(k,buf)}catch{return null}const {h,b}=m;const re=(o,x)=>pack(k,{...o,n:h.n},x);
  if(Math.abs(Date.now()-h.t)>36e5*26)return re({err:'Telefon ve bilgisayarın saati çok farklı'});
  if(h.op==='man'){const mine=man(),want=[],b={...h.man},recs=Object.values(db).filter(r=>!(h.man[r.id]>=r.updated));for(const i in h.man)if(!(mine[i]>=h.man[i])){want.push(i);delete b[i]}for(const r of recs)b[r.id]=r.updated;SB[h.dev]=[b,want];if(!want.length)setConf('base:'+h.dev,b);st.at=Date.now();setConf('syncAt',st.at);st.peer=h.dev;ui();return re({recs,want})}
  if(h.op==='recs'){const n=mergeSync(h.recs,conf('base:'+h.dev,{})),q=SB[h.dev];if(q){for(const r of h.recs)q[0][r.id]=r.updated;if(q[1].length)setConf('base:'+h.dev,q[0]);delete SB[h.dev]}await flush();return re({n,ver:version,blobs:await wantBlobs()})}
  // telefon açıkken bekler; burada bir şey değişince hemen yanıt alır
  if(h.op==='wait'){st.live=Date.now();if(version===h.ver)await new Promise(ok=>{const t=setTimeout(ok,45000);WT.add(()=>{clearTimeout(t);setTimeout(ok,500)})});st.live=Date.now();return re({ver:version})}
  if(h.op==='get'){const f=await getBlob(h.id);return f?re({type:f.type},await f.arrayBuffer()):re({none:1})}
  if(h.op==='put'){if(!db[h.id])return re({none:1});await putBlob(h.id,new Blob([b],{type:h.type}));return re({ok:1})}
  return re({err:'?'})}
export function newCode(){const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(16));return [...r].map(x=>a[x%a.length]).join('').replace(/(.{4})(?=.)/g,'$1-')}
// ---- istemci tarafı (telefon)
async function call(host,k,h,body){const n=uid();const r=await unpack(k,await http(`http://${host}/y`,await pack(k,{...h,n,t:Date.now(),dev:conf('dev')},body)));if(r.h.n!==n)throw Error('Geçersiz yanıt');if(r.h.err)throw Error(r.h.err);return r}
let again=0;
export async function syncNow(loud,candidate){const p=candidate||conf('pair');if(!p)return false;if(st.busy){if(candidate)toast('Eşitleme sürüyor. Bitince tekrar dene.');else again=1;return false}st.busy=true;st.state='Eşitleniyor…';ui();
  try{const k=await key(p.code);let host=null,first,last;
    for(const h of p.hosts){try{const m=man();first=await call(h,k,{op:'man',man:m});first.man=m;host=h;break}catch(e){last=e}}
    if(!host&&!candidate&&And?.scan){const f=JSON.parse(await new Promise(ok=>{window._scan=ok;And.scan(+p.hosts[0].split(':')[1]);setTimeout(()=>ok('[]'),9000)}));for(const h of f)try{const m=man();first=await call(h,k,{op:'man',man:m});first.man=m;host=h;break}catch(e){last=e}}
    if(!host)throw last||Error('Bilgisayar bulunamadı');
    // Yeni bağlantıyı ilk doğrulanmış yanıttan sonra, dosya aktarımından önce sakla.
    if(candidate||p.hosts[0]!==host){
      setConf('pair',{...p,hosts:[host,...p.hosts.filter(x=>x!==host)].slice(0,5)});
      const saved=conf('pair');
      if(saved?.code!==p.code||saved.hosts[0]!==host)throw Error('Eşleştirme kaydedilemedi')
    }
    const sent={...first.man},n=mergeSync(first.h.recs,conf('base',{}));const out=first.h.want.map(i=>db[i]).filter(Boolean);for(const r of [...first.h.recs,...out])sent[r.id]=r.updated;const r=await call(host,k,{op:'recs',recs:out});setConf('base',sent);ver=r.h.ver;
    for(const id of r.h.blobs||[]){const f=await getBlob(id);if(f)await call(host,k,{op:'put',id,type:f.type},await f.arrayBuffer())}
    for(const id of await wantBlobs()){const f=await call(host,k,{op:'get',id});if(!f.h.none)await putBlob(id,new Blob([f.b],{type:f.h.type}))}
    await flush();st.at=Date.now();setConf('syncAt',st.at);st.state='';if(loud)toast('Eşitleme tamam');if(n)render._soft?.();live(host,k);return true}
  catch(e){
    console.warn('eşitleme',e);
    st.state=e?.message==='HTTP 403'||e?.name==='OperationError'?'Kod uyuşmuyor':
      ['Ağ erişimine izin verilmedi','Eşleştirme kaydedilemedi','Eşitleme yanıtı okunamadı'].includes(e?.message)?e.message:'Bilgisayara ulaşılamadı';
    if(loud)toast(st.state==='Bilgisayara ulaşılamadı'?st.state+'. İkisi aynı Wi-Fi’da ve Yaprak açık olmalı.':st.state);
    return false
  }
  finally{st.busy=false;ui();if(again){again=0;setTimeout(syncNow,300)}}}
// Uygulama ekrandayken bilgisayardaki değişiklikler beklenmeden gelir
let ver,lv=0;async function live(host,k){if(lv||ver==null||document.visibilityState!=='visible')return;lv=1;let ok=0;try{const r=await call(host,k,{op:'wait',ver});ok=1;if(r.h.ver!==ver)setTimeout(syncNow,0);else setTimeout(()=>live(host,k),0)}catch{setTimeout(syncNow,20000)}finally{lv=0}}
const ui=()=>{const e=$('#syncst');if(e)e.textContent=stText();const b=$('#syncb');if(b){b.classList.toggle('spin',!!st.busy);b.classList.toggle('bad',!!st.state&&!st.busy);b.title=stText()}};
export const stText=()=>st.state||(st.at?`Son eşitleme ${fmt(new Date(st.at).toLocaleDateString('sv'),'k')} ${hm(st.at)}`:'Henüz eşitlenmedi');
A.syncnow=()=>syncNow(true);
A._pair=async(h,code)=>{const hosts=String(h||'').split(',').map(x=>x.trim()).filter(x=>/^[\w.:-]+:\d+$/.test(x));if(!hosts.length||!code)return toast('Adres veya kod eksik');if(!await ask('Bilgisayarla eşleştir',`${hosts[0]} adresindeki Yaprak ile eşitlensin mi? İki taraftaki kayıtlar birleşir, hiçbiri silinmez.`,'Eşleştir'))return;await syncNow(true,{hosts,code});render()};
A.pairform=()=>{const p=conf('pair');const el=sheet('Bilgisayarla eşleştir',`<ol class="steps"><li>Bilgisayarda Yaprak’ı aç, Diğer → Eşitleme’ye gir.</li><li>Telefonun kamerasıyla oradaki kare kodu okut. Olmazsa aşağıya yaz.</li></ol><label class="f"><span>Adres</span><input name="h" value="${esc(p?.hosts?.[0]||'')}" placeholder="192.168.1.20:47811" autocomplete="off"></label><label class="f"><span>Kod</span><input name="k" value="" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters"></label>`,{foot:`${p?'<button class="btn danger" data-un>Bağlantıyı kes</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Eşleştir</button>`});
  $('[data-ok]',el).onclick=()=>{const h=$('[name=h]',el).value.trim(),k=$('[name=k]',el).value.trim();el.close();A._pair(/:\d+$/.test(h)?h:h+':47811',k)};const u=$('[data-un]',el);if(u)u.onclick=()=>{setConf('pair',null);el.close();render()}};
A.pairshow=async()=>{if(!conf('pairCode'))setConf('pairCode',newCode());const i=await Desk.server(true);setConf('server',true);if(i.err)return toast('Eşitleme açılamadı: '+i.err);await script('lib/qrcode.js');const code=conf('pairCode'),hosts=i.ips.map(x=>x+':'+i.port);const q=qrcode(0,'M');q.addData(`yaprak://esle?h=${encodeURIComponent(hosts.join(','))}&k=${code}`);q.make();
  const el=sheet('Telefonla eşitle',`<div class="qr">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div><p>Telefonun kamerasıyla okut. Açılmazsa telefonda Diğer → Eşitleme’ye şunları yaz:</p><p class="big">${hosts.map(esc).join('<br>')||'Ağ bağlantısı yok'}</p><p class="big code">${code}</p><p class="hint">İkisi aynı Wi-Fi’da olmalı. Windows ilk seferde güvenlik duvarı izni sorar, “Özel ağlar”a izin ver. Kod parola gibidir, paylaşma.</p>`,{foot:`<button class="btn" data-nc>Kodu yenile</button><button class="btn pri" data-x>Tamam</button>`});
  $('[data-nc]',el).onclick=async()=>{setConf('pairCode',newCode());el.close();A.pairshow()}};
export function start(){if(!conf('dev'))setConf('dev',uid());
  if(Desk){Desk.onSync(async b=>{const r=await serve(b);return r});onChange(()=>wake());if(conf('server')&&conf('pairCode'))Desk.server(true)}
  if(conf('pair')||And){let t;const go=()=>{clearTimeout(t);t=setTimeout(()=>syncNow(),1500)};onChange(go);document.addEventListener('resume',()=>syncNow());setInterval(()=>document.visibilityState==='visible'&&syncNow(),3e5);setTimeout(syncNow,1500)}
  if(Art)cloud()}
// ---- claude.ai üzerindeki web sürümü: kayıtlar kişiye özel veri alanında tutulur
let col=null;const sent={};export let cloudOn=false;
async function cloud(){try{const [d,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!d||!u)return;const id=await u.id();col=d.collection('data/users/'+id);const s=await col.get();const recs=[];for(const x of s.docs)try{const r=JSON.parse(x.data().j);sent[r.id]=r.updated;recs.push(r)}catch{}merge(recs);cloudOn=true;render();
    let q=Promise.resolve(),tm;const up=()=>{clearTimeout(tm);tm=setTimeout(()=>{q=q.then(async()=>{for(const r of Object.values(db))if(!(sent[r.id]>=r.updated)){try{await col.doc(r.id.replace(/[^\w-]/g,'_')).set({j:JSON.stringify(r)});sent[r.id]=r.updated}catch(e){console.warn(e);st.state='Bazı kayıtlar buluta yazılamadı';ui();return}}st.at=Date.now();st.state='';ui()})},700)};onChange(up);up()}catch(e){console.warn('bulut',e)}}
