// Gizli günlük: her kayıt tarihiyle birlikte şifreli. Kilit açılmadan takvimde, aramada ve widget'ta izi olmaz.
import {$,$$,esc,ic,today,addD,addM,fmt,rel,pd,norm,deb} from './util.js';
import {S,A,render,sheet,toast,ask,askText,menu,val,sw} from './ui.js';
import {finishWrites,flush,trackWrite,db,get,put,patch,all,purge,conf,setConf,onChange} from './store.js';
import {And} from './native.js';
const enc=new TextEncoder(),dec=new TextDecoder(),s8=u=>{const a=new Uint8Array(u);let t='';for(let i=0;i<a.length;i+=8192)t+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(t)},u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),KID='dia:key',MOOD=['😄','🙂','😐','😔','😢','😡','😴','🤒'];
let K=null,raw=null,M=new Map(),hid=0,fails=0;
export const open1=()=>!!K;export const diaDay=d=>K?[...M.values()].filter(e=>!e.privateFolder&&e.date===d).sort((a,b)=>a.at-b.at):[];
const pk=async(p,s)=>crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:600000,hash:'SHA-256'},await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const seal=async(k,b)=>{const iv=crypto.getRandomValues(new Uint8Array(12));return{iv:s8(iv),d:s8(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,b))}},open0=(k,o)=>crypto.subtle.decrypt({name:'AES-GCM',iv:u8(o.iv)},k,u8(o.d));
const wrap=async(p,r)=>{const s=crypto.getRandomValues(new Uint8Array(16));return{s:s8(s),...await seal(await pk(p,s),r)}};
async function use(r){const k=await crypto.subtle.importKey('raw',r,'AES-GCM',false,['encrypt','decrypt']);const m=new Map();let ok=0,n=0;for(const e of all('dia'))if(!e.key){n++;try{m.set(e.id,{...JSON.parse(dec.decode(await open0(k,e))),id:e.id,u:e.updated});ok++}catch{}}if(n&&!ok)return false;K=k;raw=r;M=m;hid=0;And?.secure?.(true);render();return true}
export function flushPrivate(){for(const el of $$('.ov.gz'))el.savePrivate?.flush()}
export function lock(quiet){if(!K)return;$$('.ov.gz').forEach(e=>e.close());K=raw=null;M=new Map();And?.secure?.(false);render();if(!quiet)toast('Günlük kilitlendi')}
A.dialock=()=>lock();
// uygulama bir dakikadan uzun arkada kalırsa kendiliğinden kilitlenir
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hid=Date.now();else if(K&&hid&&Date.now()-hid>60000)lock(1);else hid=0});setInterval(()=>{if(K&&hid&&Date.now()-hid>60000)lock(1)},15000);
onChange(async ids=>{if(!K)return;const L=ids.length?ids.map(i=>db[i]).filter(r=>r?.type==='dia'):all('dia');let ch=0;for(const e of L){if(e.key)continue;if(e.gone){if(M.delete(e.id))ch=1;continue}if(M.get(e.id)?.u===e.updated)continue;try{M.set(e.id,{...JSON.parse(dec.decode(await open0(K,e))),id:e.id,u:e.updated});ch=1}catch{}}if(ch)render._soft?.()});
/** PIN tuş takımı; klavyeyle de yazılır */
const pin=(title,hint)=>new Promise(ok=>{let v='',r=null;const el=sheet(title,`<p class="hint c">${esc(hint)}</p><div class="pnd" aria-live="polite"></div><div class="pnk">${[1,2,3,4,5,6,7,8,9,'',0,'<'].map(k=>k===''?'<span></span>':`<button type="button" data-n="${k}" aria-label="${k==='<'?'Sil':k}">${k==='<'?ic('chevron-left'):k}</button>`).join('')}</div>`,{cls:'small gz',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok disabled>Tamam</button>',onclose:()=>ok(r)});
  const d=()=>{$('.pnd',el).innerHTML=Array.from({length:Math.max(4,v.length)},(_,i)=>`<i class="${i<v.length?'on':''}"></i>`).join('');$('.pnd',el).setAttribute('aria-label',v.length+' rakam');$('[data-ok]',el).disabled=v.length<4},add=k=>{v=k==='<'?v.slice(0,-1):(v+k).slice(0,12);d()};d();const done=()=>{if(v.length>=4){r=v;el.close()}};$('.pnk',el).onclick=e=>{const b=e.target.closest('[data-n]');if(b)add(b.dataset.n)};el.addEventListener('keydown',e=>{if(/^\d$/.test(e.key))add(e.key);if(e.key==='Backspace')add('<');if(e.key==='Enter'){e.preventDefault();done()}});$('[data-ok]',el).onclick=done});
let bcb=null;export const bioIn=j=>{const f=bcb;bcb=null;f?.(j)};const bio=(op,k)=>new Promise(ok=>{bcb=ok;And.bio(op,k||'')});const canBio=()=>!!And?.bio&&And.bioOk?.();
A.diaopen=async()=>{const k=get(KID);if(!k){const a=await pin('PIN belirle','En az 4 rakam. PIN unutulursa günlük açılamaz, kurtarma yolu yoktur.');if(!a)return;const b=await pin('PIN’i yeniden gir','Aynı PIN’i bir daha yaz.');if(b==null)return;if(a!==b)return toast('PIN’ler aynı değil, yeniden dene');const r=crypto.getRandomValues(new Uint8Array(32));put({id:KID,type:'dia',key:1,...await wrap(a,r)});await use(r);if(canBio()&&await ask('Parmak izi','Günlüğü bu telefonda parmak iziyle de açmak ister misin?','Parmak izini aç'))await bioSet();return}
  if(conf('dbio',false)&&canBio()){const r=await bio('open');if(r?.key&&await use(u8(r.key)))return;if(r?.gone)setConf('dbio',false)}return A.diapin()};
A.diapin=async()=>{const k=get(KID);if(!k)return A.diaopen();const p=await pin('Günlüğü aç','PIN’ini gir.');if(!p)return;if(fails>2)await new Promise(r=>setTimeout(r,Math.min(30,2**(fails-2))*1000));toast('Açılıyor…');try{const r=new Uint8Array(await open0(await pk(p,u8(k.s)),k));fails=0;$('#toast').className='';if(!await use(r))toast('Günlük bu anahtarla açılamadı')}catch{fails++;toast('PIN yanlış')}};
const bioSet=async()=>{const r=await bio('save',s8(raw));setConf('dbio',!!r?.ok);toast(r?.ok?'Parmak izi açıldı':'Parmak izi açılamadı')};
A.diaset=el=>menu(el,[{t:'PIN’i değiştir',icon:'lock',async f(){const a=await pin('Yeni PIN','En az 4 rakam.');if(!a)return;const b=await pin('PIN’i yeniden gir','Aynı PIN’i bir daha yaz.');if(a!==b)return toast('PIN’ler aynı değil');patch(KID,await wrap(a,raw));toast('PIN değişti')}},canBio()&&{t:conf('dbio',false)?'Parmak izini kapat':'Parmak iziyle aç',icon:'fingerprint',async f(){if(conf('dbio',false)){await bio('del');setConf('dbio',false);toast('Parmak izi kapatıldı')}else bioSet()}},{t:conf('dremind',false)?'Akşam hatırlatmasını kapat':'Her akşam hatırlat',icon:'bell',async f(){const on=!conf('dremind',false);if(on){const v=await askText('Her akşam hatırlat','Saat',conf('dhour','21:30'),{type:'time',hint:'Bildirimde yalnız “Bugünü yaz” görünür.'});if(!v)return;setConf('dhour',v)}setConf('dremind',on);A._heavy();toast(on?'Her akşam hatırlatılacak':'Kapatıldı')}},'-',{t:'Günlüğü tamamen sil',icon:'trash-2',danger:1,async f(){if(await ask('Günlüğü sil','Bütün günlük yazıların ve PIN kalıcı olarak silinir, geri getirilemez.','Hepsini sil',true)){const L=all('dia').map(r=>r.id);lock(1);L.forEach(purge);toast('Günlük silindi')}}}]);
export function diaryView(root){const has=!!get(KID);if(!K){root.innerHTML=`<div class="col wide"><div class="hb1"><h1>Günlük</h1></div><div class="blank">${ic('book-lock')}<p>${has?'Günlük kilitli.':'Yalnız senin okuyabileceğin bir defter. PIN veya parmak iziyle açılır; kilitliyken takvimde görünmez.'}</p><button class="btn pri" data-a="diaopen">${has?conf('dbio',false)&&canBio()?ic('fingerprint')+'Kilidi aç':ic('lock')+'Kilidi aç':'Günlük başlat'}</button>${has&&conf('dbio',false)&&canBio()?'<button class="lk" data-a="diapin">PIN ile aç</button>':''}</div></div>`;return}
  const q=norm(S.dq||''),L=[...M.values()].filter(e=>!e.privateFolder&&(!q||norm(e.text).includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at),T=today();let m='';
  root.innerHTML=`<div class="col wide dv"><div class="hb1"><h1>Günlük</h1><label class="srch">${ic('search')}<input id="dq" type="search" placeholder="Günlükte ara" aria-label="Günlükte ara" value="${esc(S.dq||'')}"></label><button class="ib" data-a="diaset" aria-label="Günlük ayarları">${ic('ellipsis-vertical')}</button><button class="btn sm" data-a="dialock">${ic('lock')}Kilitle</button></div>${diaDay(T).length||q?'':`<button class="dnew" data-a="dianew" data-d="${T}"><b>Bugün nasıl geçti?</b><small>${fmt(T,'g')}</small></button>`}${L.map(e=>{const h=e.date.slice(0,7)!==m?`<h4>${new Date(pd(e.date)).toLocaleDateString('tr-TR',{month:'long',year:'numeric'})}</h4>`:'';m=e.date.slice(0,7);return h+card(e)}).join('')||(q?'<p class="empty">Sonuç yok.</p>':'')}</div>`;
  $('#dq',root).oninput=e=>{S.dq=e.target.value;const c=e.target.selectionStart;clearTimeout(diaryView.t);diaryView.t=setTimeout(()=>{render();const i=$('#dq');i?.focus();i?.setSelectionRange(c,c)},180)}}
const card=e=>`<button class="dcard" data-a="diaedit" data-id="${e.id}"><time><b>${pd(e.date).getDate()}</b>${pd(e.date).toLocaleDateString('tr-TR',{weekday:'short'})}</time><p>${e.mood?`<em>${e.mood}</em> `:''}${esc(e.text.slice(0,320))}</p></button>`;
export const diaBlock=d=>{if(!K)return '';const L=diaDay(d);return `<h4>Günlük</h4>${L.map(e=>`<button class="dn" data-a="diaedit" data-id="${e.id}">${e.mood||''} ${esc(e.text.slice(0,200))}</button>`).join('')}${L.length?'':`<button class="btn sm" data-a="dianew" data-d="${d}">${ic('book-heart')}Bu günü yaz</button>`}`};
A.dianew=el=>edit({date:el?.dataset?.d||today(),text:'',mood:''});A.diaedit=el=>edit(M.get(el.dataset.id));
function edit(e){if(!K||!e)return;let id=e.id,mood=e.mood||'',done=0;const old=[1,2,3,4,5].map(y=>[y,diaDay(addM(e.date,-12*y)).filter(x=>x.date.slice(5)===e.date.slice(5))[0]]).filter(x=>x[1]);
  const el=sheet(fmt(e.date,'g'),`<div class="stg">${MOOD.map(m=>`<button type="button" data-md="${m}" class="${m===mood?'on':''}" aria-label="Ruh hali ${m}">${m}</button>`).join('')}</div><textarea name="t" class="dtx" rows="12" autofocus placeholder="Aklından geçenler" aria-label="Günlük yazısı">${esc(e.text)}</textarea><label class="f"><span>Gün</span><input type="date" name="d" value="${e.date}" max="${today()}"></label>${old.map(([y,x])=>`<div class="dn old"><small>${y} yıl önce</small>${esc(x.text.slice(0,260))}</div>`).join('')}`,{cls:'gz',foot:`${id?'<button class="btn danger" data-del>Sil</button>':''}<button class="btn pri" data-ok>Tamam</button>`,onclose:()=>{sv.flush();done=1}});
  // yazdıkça şifreli kaydedilir
  const sv=deb(async()=>{if(!K||done===2)return;const o={date:val(el,'d')||e.date,text:$('[name=t]',el).value,mood,at:e.at||(e.at=Date.now())};if(!o.text.trim()&&!mood&&!id)return;const k=K;if(!id)id='dia:'+crypto.randomUUID();const r=await seal(k,enc.encode(JSON.stringify(o)));put({...(db[id]||{}),id,type:'dia',...r})},700);
  el.addEventListener('input',()=>sv());el.addEventListener('click',x=>{const b=x.target.closest('[data-md]');if(b){mood=mood===b.dataset.md?'':b.dataset.md;$$('[data-md]',el).forEach(y=>y.classList.toggle('on',y.dataset.md===mood));sv()}});$('[data-ok]',el).onclick=()=>el.close();const D=$('[data-del]',el);if(D)D.onclick=async()=>{if(await ask('Yazıyı sil','Bu günlük yazısı kalıcı olarak silinir.','Sil',true)){done=2;el.close();purge(id);render()}}}

// Özel klasör adı ve metin aynı şifreli kayıtta saklanır.
A.privateNotes=async()=>{
 if(!K)await A.diaopen();
 if(!K)return;
 const box=sheet('Özel klasörler','<div class="privateList"></div>',{cls:'gz',foot:'<button class="btn" data-a="dialock">Kilitle</button><button class="btn pri" data-private>Yeni özel not</button>'});
 const draw=()=>{
   const notes=[...M.values()].filter(n=>n.privateFolder).sort((a,b)=>b.at-a.at);
   const folders=[...new Set(notes.map(n=>n.privateFolder))];
   $('.privateList',box).innerHTML=folders.map(name=>`<details open><summary>${esc(name)}</summary>${notes.filter(n=>n.privateFolder===name).map(n=>`<button class="li" data-private="${esc(n.id)}">${esc(n.text.slice(0,90))}</button>`).join('')}</details>`).join('')||'<p class="hint">Özel metin notların Günlük ile aynı PIN ve parmak izi ayarlarını kullanır. Klasör adları da şifrelenir.</p>'
 };
 draw();
 box.addEventListener('click',e=>{
   const button=e.target.closest('[data-private]');if(!button||!K)return;
   const note=M.get(button.dataset.private);
   const el=sheet('Özel not',`<label class="f"><span>Klasör</span><input name="folder" maxlength="80" value="${esc(note?.privateFolder||'Özel')}"></label><textarea class="dtx" name="body" autofocus rows="10" aria-label="Özel not">${esc(note?.text||'')}</textarea>`,{cls:'gz',foot:`${note?'<button class="btn danger" data-remove>Sil</button>':''}<button class="btn pri" data-save>Kaydet</button>`});
   const id=note?.id||'dia:'+crypto.randomUUID(),key=K;
   let seq=0,removed=false,dirty=false;
   const save=async()=>{
     if(removed||K!==key||!dirty)return true;
     const text=val(el,'body');
     if(!text?.trim())return false;
     const version=++seq;
     const data={privateFolder:val(el,'folder').trim()||'Özel',text,at:Date.now(),date:today()};
     const cipher=await seal(key,enc.encode(JSON.stringify(data)));
     if(removed||version!==seq)return true;
     const r=put({type:'dia',id,...cipher});
     if(K===key){M.set(id,{...data,id,u:r.updated});if(box.isConnected)draw()}
     const ok=await flush();
     if(version===seq&&ok!==false)dirty=false;
     return ok!==false
   };
   el.savePrivate=deb(()=>trackWrite(save()),450);
   el.addEventListener('input',()=>{dirty=true;seq++;el.savePrivate()});
   const close=el.close;
   el.close=()=>{el.savePrivate.flush();close()};
   if(note)$('[data-remove]',el).onclick=async()=>{if(await ask('Özel notu sil','Bu işlem geri alınamaz.','Sil',true)&&K===key){removed=true;purge(id);el.close();draw()}};
   $('[data-save]',el).onclick=async ev=>{
     if(!val(el,'body'))return toast('Bir metin yaz');
     const button=ev.currentTarget;button.disabled=true;if(dirty)el.savePrivate();el.savePrivate.flush();
     if(await finishWrites()&&!dirty)el.close();
     else button.disabled=false
   }
 })
}
