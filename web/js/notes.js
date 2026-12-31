import {railButton} from './deskFrame.js';
import {unfoldNotes} from './tactile.js';
import {visible} from './spaces.js';
import {importMarkdown,exportMarkdown,focusMode,reorder,formula,showMath} from './writing.js';
import {board,previewBoard} from './board.js';
import {library} from './library.js';
import {sketch} from './inline.js';
import {pastedImages,readImage} from './clipboard.js';
import {newPage,stylePaper,pickPaper} from './paper.js';
import {$,$$,esc,ic,color,ds,today,fmt,rel,size,norm,plain,clean,deb,uid,b64,unb64,script} from './util.js';
import {Desk} from './native.js';
import {S,A,render,menu,askText,toast,sheet,ask,choose,COLORS,mount,unmount,pages,isSide} from './ui.js';
import {flush,trackWrite,db,get,put,patch,all,trash,addFile,getBlob,fileUrl,conf,setConf,batch,addVer,dropVers,gcFile,onChange,keepCopy} from './store.js';
import {undoTrash} from './forms.js';
import {small} from './calendar.js';
import {openInk,thumb,crop} from './ink.js';
import {importFile,kindOf,openDoc,imgPage} from './docs.js';
import {dictate,canDictate,canTranscribe,trFile,paras} from './yazi.js';
import {info,versions} from './side.js';
const NC=['','#fde7e4','#fdf0cf','#e0f2dc','#dceefb','#ebe4fa','#f3e4d6'];
export function text(n){
  if(n.lock)return '';
  if(n.kind==='text'||!n.kind)return plain(n.html);
  // Older imports store a single search string for the whole document.
  let original=n.text||'';
  const additions=[];
  for(const p of n.pages||[]){
    if(p.memo)additions.push(p.memo);
    if(p.pdfBase){
      if(p.pdfBaseText)original=original.replace(p.pdfBaseText,' ');
      additions.push(p.pdfSearch)
    }
    for(const o of p.o||[])if(o.txt)additions.push(o.txt)
  }
  return [original,...additions].filter(Boolean).join(' ')
}
const isDoc=n=>n.kind==='doc'||n.paper||n.pages?.some(p=>p.pdf);
const searchText=new WeakMap();
export function indexedNote(n){
  let item=searchText.get(n);
  if(!item||item.rev!==n.rev||item.updated!==n.updated){
    item={rev:n.rev,updated:n.updated,value:norm([n.title,text(n),(n.tags||[]).join(' ')].join(' '))};
    if(item.value.length<=32768)searchText.set(n,item)
  }
  return item.value
}
export function notesView(root){const f=S.nf||='all',so=conf('nsort','upd'),gr=conf('ngrid',true);
  const previous=$('.ng',root),restore=previous?.dataset.folder===f?previous.childElementCount:0;
  const items=visible('note').filter(n=>!n.in),counts=new Map();
  for(const n of items)if(n.folder)counts.set(n.folder,1+(counts.get(n.folder)||0));
  const tags=[...new Set(items.flatMap(n=>n.tags||[]))].sort();
  let L=items.filter(n=>f==='all'||f==='fav'&&n.fav||f==='doc'&&isDoc(n)||f===n.folder||f==='#'+(n.tags||[]).find(t=>'#'+t===f));
  L.sort((a,b)=>(b.pin||0)-(a.pin||0)||(so==='upd'?b.updated-a.updated:so==='new'?b.created-a.created:(a.title||'').localeCompare(b.title||'','tr')));
  const N=(k,i,t)=>`<button data-a="nf" data-f="${esc(k)}" class="${k===f?'on':''}">${ic(i)}<span>${esc(t)}</span></button>`;
  root.innerHTML=`<div class="two"><aside class="nav2">${N('all','notebook-pen','Tüm notlar')}${N('fav','star','Favoriler')}${N('doc','file-text','Belgeler')}<button class="libraryPick ${['all','fav','doc'].includes(f)?'':'on'}" data-a="libraryPick" aria-label="Klasörler, etiketler ve özel notlar">${ic('folder')}<span>Klasörler</span></button><button data-a="privateNotes">${ic("lock")}<span>Özel klasörler</span></button><h4>Klasörler</h4>${visible('folder').sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(x=>`<button data-a="nf" data-f="${x.id}" class="${x.id===f?'on':''}"><i class="dotc" style="background:${color(x.color)}"></i><span>${esc(x.name)}</span><b>${counts.get(x.id)||''}</b></button>`).join('')}<button data-a="newfolder">${ic('plus')}<span>Yeni klasör</span></button>${tags.length?`<h4>Etiketler</h4>${tags.map(t=>N('#'+t,'tag',t)).join('')}`:''}</aside>
  <main class="col wide"><div class="hb1"><h1>${esc({all:'Notlar',fav:'Favoriler',doc:'Belgeler'}[f]||get(f)?.name||f)}</h1>${get(f)?`<button class="ib" data-a="foldermenu" data-id="${f}" aria-label="Klasör seçenekleri">${ic('ellipsis-vertical')}</button>`:''}<label class="srch">${ic('search')}<input id="nq" type="search" value="${esc(S.nq||'')}" placeholder="Notlarda ara" aria-label="Notlarda ara"></label>${conf('pair',null)?`<button class="ib" id="syncb" data-a="syncnow" aria-label="Şimdi eşitle">${ic('refresh-cw')}</button>`:''}<button class="ib" data-a="nsort" aria-label="Sıralama ve görünüm">${ic(gr?'layout-grid':'rows-3')}</button></div>
  <div class="mk note-actions"><button data-a="newnote">${ic('notebook-pen')}Yeni not</button><button data-a="scan">${ic("camera")}Tara</button><button data-a="importdoc">${ic('file-plus-2')}İçe aktar</button><button data-a="noteExtras">${ic('ellipsis-vertical')}Diğer</button></div>
  ${get(f)?.type==='folder'?`<button class="study-here btn" data-a="studyHere" data-id="${f}">${ic('timer')}Bu klasörle çalış</button>`:''}
  <div class="ng ${gr?'':'ls'}"></div><button class="btn more-notes" hidden>Daha fazla göster</button><div class="blank" hidden>${ic('notebook-pen')}<p></p></div></main></div>`;
  const input=$('#nq',root),grid=$('.ng',root),more=$('.more-notes',root),empty=$('.blank',root);
  grid.dataset.folder=f;
  library(root,f,L);
  let results=[],shown=0,run=0;
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)&&more.isConnected&&!more.hidden)append()
  },{rootMargin:'400px'});
  function append(){
    observer.unobserve(more);
    const items=results.slice(shown,run===1&&!shown?Math.max(48,restore):shown+48),fragment=document.createElement('template');
    const query=norm(input.value);
    fragment.innerHTML=items.map(n=>card(n,query)).join('');
    const canvases=$$('[data-th]',fragment.content),images=$$('[data-im]',fragment.content);
    grid.append(fragment.content);shown+=items.length;
    more.hidden=shown>=results.length;
    if(!more.hidden)observer.observe(more);
    canvases.forEach(e=>thumb(get(e.dataset.th),e));
    images.forEach(async e=>{
      try{const u=await fileUrl(e.dataset.im);if(u&&e.isConnected)e.src=u}
      catch{e.remove()}
    })
  }
  more.onclick=append;
  function show(list){
    results=list;shown=0;grid.replaceChildren();
    empty.hidden=!!list.length;
    $('p',empty).textContent=S.nq?'Eşleşen not yok.':'Burada henüz not yok.';
    grid.removeAttribute('aria-busy');append()
  }
  // Büyük aramalarda ana iş parçacığını serbest bırak. Yeni sorgu eskisini iptal eder.
  function search(){
    const id=++run,query=norm(input.value);
    for(const shelf of $$('.shelf,.recentReading',root))shelf.hidden=!!query;
    if(!query)return show(L);
    grid.setAttribute('aria-busy','true');
    const matches=[];let index=0;
    function step(){
      if(id!==run||!input.isConnected)return;
      const until=performance.now()+6;
      while(index<L.length){
        const n=L[index++];
        if(!n.lock&&indexedNote(n).includes(query))matches.push(n);
        if(index<L.length&&performance.now()>until)return setTimeout(step,0)
      }
      show(matches)
    }
    step()
  }
  input.oninput=()=>{S.nq=input.value;grid.parentElement.scrollTop=0;search()};
  search()
}
export function memoPage(n,query){
  return query&&!n.lock&&n.pages?n.pages.findIndex(p=>p.memo&&norm(p.memo).includes(query))+1:0
}
function card(n,query){
  const page=memoPage(n,query);
  const t=n.kind==='ink'?'':text(n),im=(n.html||'').match(/data-kind="image" data-file="([^"]+)"|data-file="([^"]+)" data-kind="image"/),D=n.kind==='doc'&&kindOf(db[n.file]||{});
  return `<article class="nc ${n.color?'cl':''}" ${n.color?`style="--nc:${color(n.color)}"`:''}><button data-a="note" data-id="${n.id}"${page?` data-page="${page}"`:''}>${n.lock?`<span class="lk1">${ic('lock')}</span>`:n.kind==='ink'?`<canvas data-th="${n.id}" width="300" height="200"></canvas>`:n.paper?`<span class="di d-word">${ic('file-type')}<b>WORD</b></span>`:D?`<span class="di d-${D}">${ic(D==='sheet'?'file-spreadsheet':D==='slides'?'presentation':'file-text')}<b>${esc((db[n.file]?.name||'').split('.').pop().toUpperCase())}</b></span>`:im?`<img alt="" data-im="${im[1]||im[2]}">`:''}<b>${esc(n.lock?'Kilitli not':n.title||'Adsız not')}</b>${page?`<span class="memoResult">${ic('notebook-pen')} Sayfa ${page}</span>`:''}${t&&n.kind!=='ink'?`<p>${esc(t.slice(0,220))}</p>`:''}<small>${n.pin?ic('pin','xs'):''}${n.fav?ic('star','xs gold'):''}${fmt(ds(new Date(n.updated)),'k')}${(n.tags||[]).map(t=>' #'+esc(t)).join('')}</small></button><button class="ib" data-a="notemenu" data-id="${n.id}" aria-label="Not seçenekleri">${ic('ellipsis-vertical')}</button></article>`}
A.noteExtras=b=>menu(b,[
  {t:'Markdown aç (.md)',icon:'file-text',f:importMarkdown},
  {t:"Özel klasörler",icon:"lock",f:A.privateNotes},
  {t:'Word belgesi',icon:'file-type',f:()=>A.newnote({dataset:{kind:'word'}})},
  ...[['tmpl','layout-template','Şablon'],['scan','scan-line','Belge tara'],['voice','mic','Ses kaydı'],['scancode','scan-barcode','Kod oku']].map(([k,icon,t])=>({t,icon,f:()=>A[k](b)}))
]);
A.libraryPick=b=>{
  const links=[...b.parentElement.children].slice(4);
  const el=sheet('Klasörler ve etiketler','<div class="folderPicker"></div>',{cls:'small'});
  const wrap=$('.folderPicker',el);
  for(const link of links)wrap.append(link.cloneNode(true));
  wrap.onclick=e=>{if(e.target.closest('button'))el.close()}
};
A.nf=el=>{S.nq='';S.nf=el.dataset.f;render();unfoldNotes($('#main .ng'))};
A.newfolder=async()=>{const n=await askText('Yeni klasör','Ad');if(n?.trim()){S.nf=put({type:'folder',name:n.trim(),color:COLORS[all('folder').length%COLORS.length]}).id;render()}};
A.foldermenu=el=>{const r=get(el.dataset.id);menu(el,[{t:'Çalışma alanı',icon:'layout-grid',f:()=>A.assignSpace(el)},{t:'Yeniden adlandır',icon:'pencil',async f(){const n=await askText('Klasör','Ad',r.name);if(n?.trim())patch(r.id,{name:n.trim()})}},{t:'Rengi değiştir',icon:'palette',f(){patch(r.id,{color:COLORS[(COLORS.indexOf(r.color)+1)%COLORS.length]})}},{t:'Klasörü sil',icon:'trash-2',danger:1,async f(){if(await ask('Klasörü sil','Notlar silinmez, klasörsüz kalır.','Sil',true)){batch(()=>{all('note').filter(n=>n.folder===r.id).forEach(n=>patch(n.id,{folder:null}));trash(r.id)});S.nf='all';render()}}}])};
A.nsort=el=>{const so=conf('nsort','upd');menu(el,[...[['upd','Son değişen'],['new','Eklenme'],['name','Ada göre']].map(([k,t])=>({t,icon:'rows-3',on:so===k,f(){setConf('nsort',k);render()}})),'-',{t:conf('ngrid',true)?'Liste görünümü':'Kart görünümü',icon:'layout-grid',f(){setConf('ngrid',!conf('ngrid',true));render()}}])};
A.importdoc=()=>{if(Desk?.pick&&get(S.nf)?.type!=='folder')return Desk.pick();const i=document.createElement('input');i.type='file';i.multiple=true;i.accept='.pdf,.doc,.docx,.xls,.xlsx,.xlsm,.ods,.csv,.ppt,.pptx,.txt,.md,.json,.odt,.rtf,.epub,.html,.zip,.srt,.xml,.sql,.py,.js,image/*,audio/*,video/*,application/epub+zip,application/rtf,application/zip,application/vnd.oasis.opendocument.text,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/*';const folder=S.nf;i.onchange=async()=>{let last;for(const f of i.files)try{last=await importFile(f,folder)}catch{toast('Dosya eklenemedi. Depolama alanını kontrol et.')}if(last&&i.files.length===1)A.note({dataset:{id:last.id}})};i.click()};
// ---- seçenekler
function noteMenu(at,id,c){const n=get(id);if(!n)return;const T=(n.kind||'text')==='text'&&!n.lock;menu(at,[!n.lock&&{t:'Bağlantılar',icon:'link',f:()=>A.connections({dataset:{id}})},{t:'Çalışma alanı',icon:'layout-grid',f:()=>A.assignSpace({dataset:{id}})},c&&{t:'Paragrafa odaklan',icon:'scan-line',f:()=>focusMode(c)},c&&{t:'Blokları sırala',icon:'rows-3',f:()=>reorder(c.ed,c.changed)},T&&{t:'Markdown kaydet (.md)',icon:'file-text',f:()=>exportMarkdown(get(id))},c&&{t:'Bul ve değiştir',icon:'search',f(){$('[data-e=find]',c.el).click()}},c&&!n.lock&&{t:'Ayrıntılar ve içindekiler',icon:'list-tree',f:()=>info(get(id),c)},T&&{t:'Word olarak kaydet (.docx)',icon:'file-type',f(){flushNote();A._docx(id)}},!n.lock&&n.kind!=='doc'&&{t:'Sürüm geçmişi',icon:'history',f:()=>versions(id)},T&&{t:n.paper?'Not görünümüne geç':'Word sayfası görünümü',icon:'layout-template',f(){flushNote();if(c)c.close();patch(id,{paper:n.paper?0:1});if(c)A.note({dataset:{id}})}},'-',{t:n.pin?'Sabitlemeyi kaldır':'Üste sabitle',icon:'pin',f(){patch(id,{pin:n.pin?0:1})}},{t:n.fav?'Favorilerden çıkar':'Favorilere ekle',icon:'star',f(){patch(id,{fav:n.fav?0:1})}},
  {t:'Klasöre taşı',icon:'folder',async f(){const v=await choose('Klasöre taşı',[{v:'-',t:'Klasörsüz',icon:'x'},...all('folder').map(x=>({v:x.id,t:x.name,icon:'folder'}))]);if(v)patch(id,{folder:v==='-'?null:v})}},
  !n.lock&&{t:'Etiketler',icon:'tag',async f(){const v=await askText('Etiketler','Virgülle ayır',(n.tags||[]).join(', '));if(v!=null)patch(id,{tags:[...new Set(v.split(',').map(x=>x.trim().replace(/^#/,'')).filter(Boolean))]})}},
  {t:'Renk',icon:'palette',f(){const el=sheet('Not rengi',`<div class="sw big">${NC.map(c=>`<button data-c="${c}" aria-label="${c||'Yok'}"><i class="${c?'':'no'}" style="background:${c}"></i></button>`).join('')}</div>`,{cls:'small'});el.onclick=e=>{const b=e.target.closest('[data-c]');if(b){patch(id,{color:b.dataset.c||null});el.close()}}}},
  {t:n.date?'Günü değiştir':'Takvime bağla',icon:'calendar',async f(){const v=await askText('Takvime bağla','Bu not hangi günde görünsün?',n.date||today(),{type:'date',hint:'Kaldırmak için boş bırak.'});if(v!=null)patch(id,{date:v||null})}},
  !n.lock&&{t:'Hatırlatıcı kur',icon:'bell',f(){A._task({type:'task',title:n.title||'Not',notes:'Nottan: '+(n.title||''),note:id,date:today(),alerts:[0]})}},
  (n.kind||'text')==='text'&&!n.lock&&{t:'Paylaş',icon:'share-2',f(){A._shareText(n.title||'Not',plain(n.html))}},(n.kind||'text')==='text'&&!n.lock&&{t:'Yazdır / PDF',icon:'printer',async f(){if(!c)await A.note({dataset:{id}});setTimeout(()=>A.printText(c?.el||pages().find(p=>p._id===id)),300)}},
  !n.lock&&{t:'Çoğalt',icon:'copy',f(){const {id:_,created,...r}=structuredClone(n);put({...r,title:(n.title||'Not')+' (kopya)'})}},
  (n.kind||'text')==='text'&&{t:n.lock?'Kilidi kaldır':'Parolayla kilitle',icon:n.lock?'lock-open':'lock',f(){n.lock?unlockForever(id):lock(id)}},
  '-',{t:'Sil',icon:'trash-2',danger:1,f(){c?.close();undoTrash(id,n.lock?'Kilitli not':n.title||'Not')}}])}
A.notemenu=el=>noteMenu(el,el.dataset.id);
// ---- parola (AES-GCM). Parola saklanmaz; unutulursa not açılamaz.
const enc=new TextEncoder(),dec=new TextDecoder(),keys=new Map();
const mk=async(p,s)=>crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:310000,hash:'SHA-256'},await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),s8=a=>{let s='';for(const b of new Uint8Array(a))s+=String.fromCharCode(b);return btoa(s)};
async function seal(key,salt,o){const iv=crypto.getRandomValues(new Uint8Array(12));return {s:s8(salt),iv:s8(iv),d:s8(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(o))))}}
async function lock(id){if(!globalThis.crypto?.subtle)return toast('Bu tarayıcıda kilit kullanılamıyor');const p=await askText('Notu kilitle','Parola','',{type:'password',yes:'Kilitle',hint:'Parola hiçbir yere kaydedilmez. Unutursan not açılamaz. Nota ekli dosyalar ve çizimler şifrelenmez.'+(get(id).docx?' Özgün Word dosyası silinir, üst ve alt bilgi gibi ekleri kaybolur.':'')});if(!p)return;if(p.length<4)return toast('En az 4 karakter yaz');const q=await askText('Parolayı yeniden yaz','Parola','',{type:'password',yes:'Kilitle'});if(q!==p)return q!=null&&toast('Parolalar aynı değil');
  flushNote();const n=get(id),dx=n.docx,html=(n.html||'').replace(/<span class="ox"[^>]*>(.*?)<\/span>/g,'$1').replace(/ data-(ox|pp|tb|tc)="\d+"/g,'');E.find(c=>c.id===id)?.close();const salt=crypto.getRandomValues(new Uint8Array(16)),k=await mk(p,salt);const L=await seal(k,salt,{title:n.title,html});put({...get(id),lock:L,docx:null,title:'',html:'',text:'',tags:[],keep:refs(html)});dropVers(id);gcFile(dx);toast('Not kilitlendi')}
async function openLock(n){if(keys.has(n.id)){try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u8(n.lock.iv)},keys.get(n.id),u8(n.lock.d))))}catch{keys.delete(n.id)}}
  const p=await askText('Kilitli not','Parola','',{type:'password',yes:'Aç'});if(!p)return null;try{const k=await mk(p,u8(n.lock.s));const o=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u8(n.lock.iv)},k,u8(n.lock.d))));keys.set(n.id,k);return o}catch{toast('Parola yanlış');return null}}
async function unlockForever(id){const n=get(id),o=await openLock(n);if(!o)return;keys.delete(id);put({...n,...o,lock:null,keep:[]});toast('Kilit kaldırıldı')}
// ---- yazı notu ve Word belgesi: aynı düzenleyici
const E=[];let cur=null;    // açık düzenleyiciler, son odaklanan
const BLANK={kind:'text',title:'',html:''};
A.newnote=async el=>{const {kind='text',title='',date,html='',in:inn}=el.dataset||{};const folder=el.dataset?.folder||S.nf,fo=get(folder)?.type==='folder'?folder:null,w=kind==='word';
  if(kind==='ink'&&!inn){
    const parent=await A.newnote({dataset:{kind:'text',title,date,html}});
    const host=pages().find(p=>p._id===parent.id);
    if(host)$('[data-mode=sketch]',host)?.click();
    return parent
  }
  const n=put({type:'note',...BLANK,kind:w?'text':kind,title,html,folder:fo,date:date||null,...(inn?{in:inn}:{}),...(w?{paper:1}:{}),...(kind==='ink'?{pages:[newPage()]}:{})});await A.note({dataset:{id:n.id,fresh:1}});return n};
A.note=async el=>{const n=get(el.dataset.id),pg=+el.dataset.page||0;if(!n)return toast('Not bulunamadı');const o0=pages().find(p=>p._id===n.id);if(o0){if(!o0.matches('.pa,.pb')){document.body.append(o0)}if(pg)o0._goto?.(pg);return}
  if(n.kind==='ink')return openInk(n,pg);if(n.kind==='doc')return openDoc(n);
  let o=n;if(n.lock){o=await openLock(n);if(!o)return}openText(n,o,el.dataset.fresh)};
const strip=ed=>{const c=ed.cloneNode(true);$$('[data-focused]',c).forEach(x=>x.removeAttribute('data-focused'));$$('figure',c).forEach(f=>{f.innerHTML='';delete f.dataset.h});$$('img[data-file]',c).forEach(i=>i.removeAttribute('src'));return c.innerHTML.replace(/\u200b/g,'')};
// Açık not başka cihazda değişirse: burada yeni bir şey yazılmadıysa içerik tazelenir, yazıldıysa gelen hal ayrı not olarak saklanır
onChange(()=>{for(const c of E){const n=db[c.id];if(!n||n.updated===c.seen)continue;const f=c.seen;c.seen=n.updated;if(!f||n.gone||n.lock||clean(n.html||'')===c.html&&(n.title||'')===c.title)continue;
  if(clean(strip(c.ed))===c.html&&$('.et',c.el).value.trim()===c.title){const h=clean(n.html||''),s=$('.es2',c.el).scrollTop;c.html=h;c.title=n.title||'';c.fresh(h);$('.et',c.el).value=c.title;$('.es2',c.el).scrollTop=s;$('.es',c.el).textContent='Diğer cihazdan güncellendi'}
  else setTimeout(()=>{keepCopy(n);toast('Bu not diğer cihazda da değişmiş. O hali ayrı not olarak saklandı.')},0)}});
async function store(c){const n=get(c.id);if(!n)return;const html=clean(strip(c.ed)),title=$('.et',c.el).value.trim();if(title===c.title&&html===c.html)return;c.title=title;c.html=html;const seq=c.seq=(c.seq||0)+1;
  if(n.lock){const k=keys.get(n.id);if(!k)return;const L=await seal(k,u8(n.lock.s),{title,html});if(c.seq!==seq||!get(n.id)?.lock)return;patch(n.id,{lock:L,keep:refs(html)})}else patch(n.id,{title,html});const ok=await flush();if(c.el.isConnected&&seq===c.seq&&clean(strip(c.ed))===html&&$('.et',c.el).value.trim()===title)$('.es',c.el).textContent=ok===false?'Kaydedilemedi':'Kaydedildi';return ok}
const refs=h=>[...String(h).matchAll(/data-file="([^"]+)"/g)].map(m=>m[1]);
document.addEventListener('paste',e=>{
  if(e.target===document.body&&cur&&pages().at(-1)===cur.el&&!$('.ov'))cur.paste(e)
});
function closeOne(c){const i=E.indexOf(c);if(i<0)return;c.save.flush();if(c.rec)recStop();c.listeners.abort();E.splice(i,1);if(cur===c)cur=E.at(-1)||null;unmount(c.el);const n=get(c.id);if(!E.length)keys.clear();if(n&&!n.lock){if(!n.title&&!n.docx&&!plain(n.html)&&!/data-(file|note)/.test(n.html||''))trash(n.id);else addVer(n.id)}render()}
export const closeNote=()=>{if(!E.length)return false;[...E].forEach(closeOne);return true};
export const flushNote=()=>E.forEach(c=>c.save.flush());
/** Yan bölmedeki yazı notu; alıntılar buraya eklenir */
export const textPane=not=>E.find(c=>c.id!==not&&c.el.matches('.pa,.pb'));
const FONTS=['Archivo','Arial','Calibri','Cambria','Times New Roman','Georgia','Verdana','Garamond','Courier New'],SIZES=[8,9,10,11,12,14,16,18,20,24,28,36,48,72];
const STY=[['p','Metin'],['h1','Başlık 1'],['h2','Başlık 2'],['h3','Başlık 3'],['blockquote','Alıntı'],['pre','Kod']];
const TB=[['bold','bold','Kalın'],['italic','italic','Eğik'],['underline','underline','Altı çizili'],['strikeThrough','strikethrough','Üstü çizili'],['color','palette','Yazı rengi'],['hl','highlighter','Vurgula'],0,['insertUnorderedList','list','Liste'],['insertOrderedList','list-ordered','Numaralı liste'],['check','list-checks','Yapılacak listesi'],['align','align-left','Hizala'],['out','indent-decrease','Girintiyi azalt'],['in','indent-increase','Girintiyi artır'],0,['image','image','Resim ekle'],['draw','pen-line','Kalemle çiz'],['table','table','Tablo'],['link','link','Bağlantı'],['file','paperclip','Dosya ekle'],['rec','mic','Ses kaydı'],['dict','captions','Söyleyerek yaz']];
const BLK='p,div,h1,h2,h3,h4,blockquote,pre,li,td,th';
function openText(n,o,fresh){if(!isSide())closeNote();const el=document.createElement('div');el.className='page tn'+(n.paper?' wd':'');if(n.color&&!n.paper){el.style.setProperty('--nc',color(n.color));el.classList.add('cl')}
  const so=(L,ph,d)=>`<select data-s="${d}" aria-label="${ph}" title="${ph}"><option value="">${ph}</option>${L.map(x=>Array.isArray(x)?`<option value="${x[0]}">${x[1]}</option>`:`<option>${x}</option>`).join('')}</select>`;
  el.innerHTML=`<header class="ph1"><button class="ib" data-e="close" aria-label="Geri">${ic('chevron-left')}</button>${railButton()}<span class="textPath">${esc(get(n.folder)?.name||'Notlar')}${ic('chevron-right')}</span><input class="et" value="${esc(o.title||'')}" placeholder="Başlık" aria-label="Başlık" autocomplete="off"><span class="es"></span><button class="ib" data-e="undo" aria-label="Geri al">${ic('undo-2')}</button><button class="ib" data-e="redo" aria-label="Yinele">${ic('redo-2')}</button><button class="ib wide" data-e="find" aria-label="Bul ve değiştir">${ic('search')}</button><button class="ib" data-e="side" aria-label="Yan yana aç" title="Yan yana aç">${ic('columns-2')}</button><button class="ib" data-em aria-label="Not seçenekleri">${ic('ellipsis-vertical')}</button></header>
  ${n.paper?'':`<div class="note-modes">${[['write','type','Yazı'],['sketch','pen-line','Kalem'],['file','plus','Ekle'],['paper','layout-grid','Kâğıt']].map(([k,i,t])=>`<button data-mode="${k}">${ic(i)}${t}</button>`).join('')}</div>`}
  <div class="tb" ${n.paper?'':'hidden'} role="toolbar" aria-label="Biçim">${so(STY,'Stil','sty')}${so(FONTS,'Yazı tipi','font')}${so(SIZES,'Boyut','size')}<i></i>${TB.filter(b=>(n.paper||!['image','file','draw','table','link'].includes(b[0]))&&(b[0]!=='dict'||canDictate())).map(b=>b?`<button data-e="${b[0]}" title="${b[2]}" aria-label="${b[2]}">${ic(b[1])}</button>`:'<i></i>').join('')}</div>
  <div class="es2"><div class="ed ${n.paper?'paper':''}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${n.paper?'Belge':'Not'}" data-ph="Yazmaya başla…" ${n.paper&&n.base?`style="font-size:${+n.base.s||11}pt${n.base.f?`;font-family:${esc(fam(n.base.f))}`:''}"`:''}>${clean(o.html)}</div></div>`;
  const ed=$('.ed',el),c={listeners:new AbortController(),id:n.id,el,ed,title:o.title||'',html:clean(o.html||''),seen:n.updated};c.save=deb(()=>trackWrite(store(c)),350);E.push(c);cur=c;c.close=()=>closeOne(c);mount(el,'text',n.id,c.close);
  for(const b of $$('#nav .branch button'))b.classList.toggle('on',b.dataset.id===n.id);
  if(!n.lock)addVer(n.id,1);hydrate(ed);
  el.addEventListener('focusin',()=>cur=c);el.addEventListener('pointerdown',()=>cur=c);
  try{document.execCommand('defaultParagraphSeparator',false,'p');document.execCommand('styleWithCSS',false,true)}catch{}
  // Blok tutamaçları kayıt sırasında figure içeriğiyle birlikte temizlenir.
  ed.addEventListener('pointerdown',e=>{
    const control=e.target.closest('[data-imgop]');if(!control)return;
    const f=control.closest('figure'),start=f.getBoundingClientRect(),w=ed.clientWidth;
    e.preventDefault();control.setPointerCapture(e.pointerId);
    let target,after;
    const move=ev=>{
      if(control.dataset.imgop==='resize'){
        f.style.width=Math.min(100,Math.max(15,Math.round(100*(start.width+ev.clientX-e.clientX)/w)))+'%';return
      }
      target?.classList.remove('dropBefore','dropAfter');
      target=[...ed.children].find(b=>b!==f&&ev.clientY<=b.getBoundingClientRect().bottom)||ed.lastElementChild;
      if(target===f){target=null;return}
      const r=target.getBoundingClientRect();after=ev.clientY>r.top+r.height/2;
      target.classList.add(after?'dropAfter':'dropBefore')
    };
    control.onpointermove=move;control.onpointercancel=()=>{target?.classList.remove('dropBefore','dropAfter');target=null};
    control.onlostpointercapture=ev=>{
      control.onpointermove=control.onlostpointercapture=null;
      target?.classList.remove('dropBefore','dropAfter');
      if(target?.parentNode===ed)target[after?'after':'before'](f);
      ch()
    }
  });
  const ch=()=>{$('.es',el).textContent='';tidy();snap();c.save()};c.changed=ch;el.addEventListener('input',e=>{if(e.target.closest('.fb'))return;$('.es',el).textContent='';snap();c.save()});
  // geri alma: tarayıcınınki blok eklemelerde bozulduğu için anlık görüntüyle
  const pos=()=>{const s=getSelection();if(!s.rangeCount||!ed.contains(s.anchorNode))return null;const p=[s.anchorOffset];for(let n=s.anchorNode;n!==ed;n=n.parentNode)p.unshift([...n.parentNode.childNodes].indexOf(n));return p};
  const goTo=p=>{if(!p)return;let n=ed;for(const i of p.slice(0,-1)){if(!n.childNodes[i])break;n=n.childNodes[i]}const s=getSelection();try{s.collapse(n,Math.min(p.at(-1),n.nodeType===3?n.length:n.childNodes.length))}catch{}};
  const H=[{h:strip(ed),p:null}];let hi=0;const take0=()=>{const h=strip(ed);if(h===H[hi].h)return;H.splice(++hi);H.push({h,p:pos()});let z=0;for(let i=H.length-1;i>=0;i--)if((z+=H[i].h.length)>2e7||H.length-i>200){H.splice(0,i);hi=H.length-1;break}},snap=deb(take0,300);
  c.fresh=h=>{snap.flush();take0();ed.innerHTML=h;hydrate(ed);take0()};
  const hist=d=>{snap.flush();take0();const t=H[hi+d];if(!t)return;hi+=d;ed.innerHTML=t.h;hydrate(ed);ed.focus({preventScroll:true});goTo(t.p);$('.es',el).textContent='';c.save()};
  const tidy=()=>{const L=$$('p>ul,p>ol,p>table,p>blockquote,p>h1,p>h2,p>h3,p>pre',ed);if(!L.length)return;const s=getSelection(),r=s.rangeCount&&s.getRangeAt(0),q=r&&[r.startContainer,r.startOffset];for(const x of L){const p=x.parentElement;if(!p||p.tagName!=='P')continue;p.before(x);if(!p.textContent.trim()&&!p.querySelector('img,br,.ox'))p.remove()}if(q&&ed.contains(q[0]))try{s.collapse(...q)}catch{}};
  $('.et',el).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ed.focus()}};
  let rng=null;document.addEventListener('selectionchange',function f(){if(!ed.isConnected)return document.removeEventListener('selectionchange',f);const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode)){rng=s.getRangeAt(0).cloneRange();state()}},{signal:c.listeners.signal});
  let sr=0;const state=()=>{if(sr)return;sr=requestAnimationFrame(()=>{sr=0;if(!ed.isConnected)return;for(const k of ['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList'])$(`[data-e=${k}]`,el).classList.toggle('on',document.queryCommandState(k));const a=at();if(!a)return;const b=a.closest('h1,h2,h3,blockquote,pre');$('[data-s=sty]',el).value=b&&ed.contains(b)?b.tagName.toLowerCase():'p';const cs=getComputedStyle(a),z=Math.round(parseFloat(cs.fontSize)*.75);$('[data-s=size]',el).value=SIZES.includes(z)?z:'';const f=cs.fontFamily.split(',')[0].replace(/["']/g,'').replace(' Variable','');$('[data-s=font]',el).value=FONTS.includes(f)?f:''})};
  const at=()=>{const a=getSelection().anchorNode;return a&&ed.contains(a)?a.nodeType===1?a:a.parentElement:null};
  const back=()=>{const z=getSelection();if(z.rangeCount&&ed.contains(z.anchorNode))rng=z.getRangeAt(0).cloneRange();ed.focus({preventScroll:true});if(rng&&ed.contains(rng.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(rng)}},ex=(k,v)=>document.execCommand(k,false,v),ins=h=>{back();take0();if(/^<(table|figure|hr|ul|ol|blockquote|h[1-3])/i.test(h.trim()))block(h);else ex('insertHTML',h);hydrate(ed);ch()};
  const block=h=>{const t=document.createElement('template');t.innerHTML=clean(h);let b=at();while(b&&b!==ed&&b.parentElement!==ed&&!/^(TD|TH|LI)$/.test(b.parentElement.tagName))b=b.parentElement;const N=[...t.content.children],l=N.at(-1);if(!b||b===ed)ed.append(...N);else if(/^(TD|TH|LI)$/.test(b.tagName))b.append(...N);else{b.after(...N);if(b.tagName==='P'&&!b.textContent.trim()&&!b.querySelector('img,.ox'))b.remove()}const f=N[0].querySelector?.('td p,li,td')||l;const s=getSelection();s.selectAllChildren(f);s.collapseToStart();f.scrollIntoView?.({block:'nearest'})};c.ins=ins;
  c.append=h=>{const l=ed.lastElementChild;if(l&&!l.textContent.trim()&&!l.querySelector('img')&&l.tagName==='P')l.remove();ed.insertAdjacentHTML('beforeend',clean(h));hydrate(ed);ch();ed.lastElementChild?.scrollIntoView({block:'end',behavior:'smooth'})};
  const blocks=()=>{const s=getSelection();if(!s.rangeCount)return[];const r=s.getRangeAt(0);const L=$$(BLK,ed).filter(b=>r.intersectsNode(b)&&!b.querySelector(BLK));return L.length?L:[at()?.closest(BLK)].filter(b=>b&&ed.contains(b))};
  // seçime satır içi biçim: execCommand'ın işaretlediği yerleri gerçek değere çevir
  const inline=(css,v)=>{back();if(getSelection().isCollapsed){const sp=document.createElement('span');sp.style[css]=v;sp.textContent='\u200b';const r=getSelection().getRangeAt(0);r.insertNode(sp);r.setStart(sp.firstChild,1);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);return}
    if(css==='fontSize'){ex('fontSize',7);$$('[style*="xxx-large"],font[size="7"]',ed).forEach(x=>{x.style.fontSize=v;x.removeAttribute('size')})}else ex('fontName',v)};
  const dent=d=>{const li=at()?.closest('li');if(li&&ed.contains(li))return ex(d>0?'indent':'outdent');blocks().forEach(b=>{const m=Math.max(0,(parseFloat(b.style.marginLeft)||0)+36*d);b.style.marginLeft=m?m+'pt':''})};
  $('.tb',el).addEventListener('pointerdown',e=>{if(!e.target.closest('select'))e.preventDefault()});
  $('.tb',el).addEventListener('change',e=>{const s=e.target.dataset.s,v=e.target.value;if(!v)return;if(s==='sty'){back();ex('formatBlock',v)}else inline(s==='font'?'fontFamily':'fontSize',s==='font'?fam(v):v+'pt');ch();state()});
  const pickColor=k=>{const P=k==='hl'?['transparent','#ffe27a','#b8f0b0','#a9dcff','#ffc2d4','#e0ccff']:['',...COLORS];const s=sheet(k==='hl'?'Vurgula':'Yazı rengi',`<div class="sw big">${P.map(x=>`<button data-c="${x}" aria-label="${x||'Varsayılan'}"><i class="${!x||x==='transparent'?'no':''}" style="background:${x}"></i></button>`).join('')}</div>`,{cls:'small'});s.onclick=z=>{const q=z.target.closest('[data-c]');if(!q)return;s.close();setTimeout(()=>{back();if(k==='hl')ex('hiliteColor',q.dataset.c);else ex('foreColor',q.dataset.c||(n.paper?'#14171f':getComputedStyle(ed).color));ch()},30)}};
  const insertPage=d=>ins(`<figure contenteditable="false" data-kind="ink" data-note="${d.id}"></figure><p><br></p>`);
  const file=im=>{const i=document.createElement('input');i.type='file';i.multiple=true;if(im)i.accept='image/*';i.onchange=async()=>{for(const f of i.files){
    if(!n.lock&&!n.paper&&kindOf(f)==='pdf'){
      const doc=await importFile(f,n.folder);
      if(doc.kind==='ink'){patch(doc.id,{in:n.id});insertPage(doc);c.save.flush();continue}
      if(doc.file){ins(`<figure contenteditable="false" data-kind="file" data-file="${doc.file}"></figure><p><br></p>`);trash(doc.id);continue}
    }
    ins(await fig(f))
  }};i.click()};
  const table=async b=>{const td=at()?.closest('td,th');if(td&&ed.contains(td)&&b)return tblMenu(b,td,ch);const v=await askText('Tablo ekle','Satır × sütun','3x3');const m=/(\d+)\D+(\d+)/.exec(v||'');if(m)ins(`<table><tbody>${('<tr>'+'<td><p><br></p></td>'.repeat(Math.max(1,Math.min(12,m[2])))+'</tr>').repeat(Math.max(1,Math.min(60,m[1])))}</tbody></table><p><br></p>`)};
  const link=async()=>{const v=await askText('Bağlantı','Adres','https://');if(v&&/^(https?:|mailto:|tel:)/i.test(v)){back();getSelection().isCollapsed?ins(`<a href="${esc(v)}">${esc(v)}</a>&nbsp;`):ex('createLink',v);ch()}};
  if(!n.paper)stylePaper(ed,n.stationery);
  const draw=(inline=false)=>{
    const d=put({type:'note',kind:'ink',in:n.id,title:'Çizim',folder:n.folder,pages:[{...newPage(get(n.id).stationery),...(inline===true?{h:600}:{})}]});
    insertPage(d);c.save.flush();
    const f=$$('figure[data-note]',ed).find(x=>x.dataset.note===d.id);
    if(inline===true&&f)return sketch(f,d,()=>hydrate(ed));
    openInk(d)
  };
  const embed=(kind,edit,figure)=>edit(value=>{
    if(!ed.isConnected)return;
    if(figure){
      if(!ed.contains(figure))return;
      if(value===null){take0();figure.remove();ch();return}
      take0();figure.dataset[kind]=value;figure.replaceChildren();hydrate(ed);ch()
    }else ins(`<figure contenteditable="false" data-kind="${kind}" data-${kind}="${esc(value)}"></figure><p><br></p>`)
  },figure?.dataset[kind]);
  const modes=$('.note-modes',el);
  if(modes){
    const write=$('[data-mode=write]',modes);
    write.setAttribute('aria-expanded','false');write.title='Yazı biçimini göster veya gizle';
    write.insertAdjacentHTML('beforeend',ic('chevron-down'))
  }
  if(modes)modes.onclick=e=>{
    const mode=e.target.closest('[data-mode]')?.dataset.mode;
    if(mode==='write'){
      const bar=$('.tb',el);
      bar.hidden=!bar.hidden;
      $('[data-mode=write]',el).setAttribute('aria-expanded',String(!bar.hidden));
      return back()
    }
    if(mode==='file')return menu(e.target.closest('button'),[
      {t:'Görsel yapıştır',icon:'copy',async f(){
        try{await insertFiles([await readImage()])}catch{toast('Görsel okunamadı. Görseli kopyalayıp tekrar dene.')}
      }},
      {t:'Fotoğraf',icon:'image',f:()=>file(1)},
      {t:'PDF veya dosya',icon:'paperclip',f:()=>file()},
      {t:'Beyaz tahta',icon:'pen-line',f:()=>embed('board',board)},
      {t:'Matematik formülü',icon:'type',f:()=>embed('tex',formula)},
      {t:'Tablo',icon:'table',f:()=>table()},
      {t:'Bağlantı',icon:'link',f:link},
      {t:'Not bağlantısı',icon:'notebook-pen',f:noteLink},
      ...(n.lock?[]:[{t:'Satır içi çizim',icon:'pen-line',f:()=>draw(true)}]),
      {t:'Yeni çizim',icon:'pen-line',f:draw},
      {t:c.rec?'Kaydı durdur':'Ses kaydı',icon:'mic',f:()=>{ $('.tb',el).hidden=false;rec($('[data-e=rec]',el),c)}}
    ]);
    if(mode==='paper')return pickPaper(get(n.id).stationery||{bg:'blank'},stationery=>{
      patch(n.id,{stationery});stylePaper(ed,stationery)
    });
    if(mode==='sketch'){
      const drawing=$$('figure[data-note]',ed).map(f=>get(f.dataset.note)).findLast(d=>d?.in===n.id&&!d.gone&&d.pages&&!d.pages.some(p=>p.pdf||p.img));
      if(!drawing)return draw();
      c.save.flush();openInk(drawing)
    }
  };
  const CMD=[['Beyaz tahta','pen-line',()=>embed('board',board)],['Matematik formülü','type',()=>embed('tex',formula)],['Başlık 1','heading-1',()=>ex('formatBlock','h1')],['Başlık 2','heading-2',()=>ex('formatBlock','h2')],['Başlık 3','heading-3',()=>ex('formatBlock','h3')],['Liste','list',()=>ex('insertUnorderedList')],['Numaralı liste','list-ordered',()=>ex('insertOrderedList')],['Yapılacak listesi','list-checks',()=>check()],['Kalemle çiz','pen-line',draw],['Tablo','table',()=>table()],['Resim','image',()=>file(1)],['Dosya','paperclip',()=>file()],['Ses kaydı','mic',()=>rec($('[data-e=rec]',el),c)],['Not bağlantısı','link',()=>noteLink()],['Hatırlatıcı kur','bell',()=>{const t=at()?.closest(BLK)?.textContent.trim();A._task({type:'task',title:(t||$('.et',el).value||'Not').slice(0,120),note:n.id,date:today(),alerts:[0]})}],['Bugünün tarihi','calendar',()=>ex('insertText',fmt(today(),'y'))],['Alıntı','quote',()=>ex('formatBlock','blockquote')],['Kod','code',()=>ex('formatBlock','pre')],['Çizgi','minus',()=>ins('<hr><p><br></p>')],['Sayfa sonu','separator-horizontal',()=>ins('<hr data-pb="1"><p><br></p>')]];
  const check=()=>{const b=at()?.closest(BLK),t=b&&ed.contains(b)&&!/^(TD|TH|LI)$/.test(b.tagName)&&getSelection().isCollapsed?b:null;if(!t)return block('<ul class="ch"><li data-done="0"><br></li></ul>');take0();const u=document.createElement('ul');u.className='ch';const li=document.createElement('li');li.dataset.done='0';li.append(...t.childNodes);if(!li.textContent&&!li.querySelector('br'))li.append(document.createElement('br'));u.append(li);t.replaceWith(u);const s=getSelection();s.selectAllChildren(li);s.collapseToEnd()};
  const noteLink=async()=>{const id=await A._pickNote('Not bağla',{not:n.id});const r=get(id);if(r)ins(`<a href="#note:${r.id}">${esc(r.title||'Adsız not')}</a>&nbsp;`)};
  const act={close:c.close,undo:()=>hist(-1),redo:()=>hist(1),check,align:b=>menu(b,[['Left','Sola','left'],['Center','Ortala','center'],['Right','Sağa','right'],['Full','İki yana','justify']].map(([k,t,i])=>({t,icon:'align-'+i,on:document.queryCommandState('justify'+k),f(){back();ex('justify'+k);ch()}}))),in:()=>dent(1),out:()=>dent(-1),color:()=>pickColor('color'),hl:()=>pickColor('hl'),image:()=>file(1),file:()=>file(),table,link,draw,rec:b=>rec(b,c),dict:async()=>{const t=await dictate();if(t)ins(esc(t)+' ')},find:()=>findBar(c,ch),side:()=>{c.save.flush();A._sideMenu(el,n.id)}};
  el.addEventListener('click',e=>{const m=e.target.closest('[data-em]');if(m){c.save.flush();return noteMenu(m,n.id,c)}const b=e.target.closest('[data-e]');if(!b)return;const k=b.dataset.e;if(k==='close')return c.close();back();act[k]?act[k](b):ex(k);if(!['side','find','rec','dict','undo','redo','align','color','hl','image','file','table','link','draw'].includes(k))ch();state()});
  ed.addEventListener('click',e=>{const li=e.target.closest('ul.ch>li');if(li&&e.clientX<li.getBoundingClientRect().left+4){li.dataset.done=li.dataset.done==='1'?'0':'1';ch();return}
    const a=e.target.closest('a');if(a){e.preventDefault();const h=a.getAttribute('href')||'',m=/^#note:([\w:.-]+)(?:\/(\d+))?$/.exec(h);if(m){c.save.flush();A.note({dataset:{id:m[1],page:m[2]}})}else if(/^(https?:|mailto:|tel:)/i.test(h))A._ext(h);return}
    const rm=e.target.closest('[data-fx]');if(rm){const f=rm.closest('figure');f.remove();ch();return}
    const special=e.target.closest('figure[data-tex],figure[data-board]');
    if(special)return special.dataset.tex?embed('tex',formula,special):embed('board',board,special);
    const dr=e.target.closest('figure[data-note]');if(dr){c.save.flush();return A.note({dataset:{id:dr.dataset.note}})}
    const im=e.target.closest('figure[data-kind=image] img');if(im){const f=im.closest('figure');menu(im,[{t:'Üzerine çiz',icon:'pen-line',async f(){const g=await imgPage(f.dataset.file);if(!g)return toast('Bu resmin üzerine çizilemiyor');const d=put({type:'note',kind:'ink',in:n.id,title:'Çizim',folder:n.folder,pages:[g]}),x=document.createElement('figure');x.contentEditable='false';x.dataset.kind='ink';x.dataset.note=d.id;x.style.width=f.style.width;f.replaceWith(x);hydrate(ed);ch();c.save.flush();openInk(d)}},...[['Küçük','35%'],['Orta','60%'],['Tam genişlik','']].map(([t,w])=>({t,icon:'image',on:(f.style.width||'')===w,f(){f.style.width=w;ch()}}))])}});
  // ---- / komutları ve [[ not bağlantısı
  let pop=null;const kill=()=>{pop?.el.remove();pop=null};
  const before=()=>{const s=getSelection();if(!s.isCollapsed||s.anchorNode?.nodeType!==3||!ed.contains(s.anchorNode))return '';return s.anchorNode.data.slice(0,s.anchorOffset)};
  const suggest=()=>{const t=before();let m=/(?:^|[\s\u200b])\/([\p{L}\d ]{0,18})$/u.exec(t),L=null,k=0;
    if(m){const q=norm(m[1]);k=m[1].length+1;L=CMD.filter(x=>norm(x[0]).includes(q)).slice(0,8).map(x=>({t:x[0],i:x[1],f:x[2]}))}else if((m=/\[\[([^\]]{0,40})$/.exec(t))){const q=norm(m[1]);k=m[0].length;L=all('note').filter(x=>x.id!==n.id&&!x.lock&&!x.in&&norm(x.title).includes(q)).sort((a,b)=>b.updated-a.updated).slice(0,7).map(x=>({t:x.title||'Adsız not',i:x.kind==='ink'?'pen-line':'notebook-pen',f:()=>ins(`<a href="#note:${x.id}">${esc(x.title||'Adsız not')}</a>&nbsp;`)}));if(m[1].trim())L.push({t:`Yeni not: ${m[1].trim()}`,i:'plus',f:()=>{const x=put({type:'note',...BLANK,title:m[1].trim(),folder:n.folder||null});ins(`<a href="#note:${x.id}">${esc(x.title)}</a>&nbsp;`)}})}
    if(!L?.length)return kill();const r=getSelection().getRangeAt(0).getBoundingClientRect();kill();const d=document.createElement('div');d.className='menu sug';d.setAttribute('role','listbox');d.innerHTML=L.map((x,i)=>`<button role="option" data-g="${i}" class="${i?'':'on'}">${ic(x.i)}<span>${esc(x.t)}</span></button>`).join('');document.body.append(d);const vh=visualViewport?.height||innerHeight;d.style.left=Math.max(8,Math.min(innerWidth-d.offsetWidth-8,r.left))+'px';d.style.top=(r.bottom+d.offsetHeight+10>vh?Math.max(8,r.top-d.offsetHeight-6):r.bottom+6)+'px';pop={el:d,L,k,i:0};
    d.onpointerdown=e=>{e.preventDefault()};d.onclick=e=>{const b=e.target.closest('[data-g]');if(b)take(+b.dataset.g)}};
  const take=i=>{const {L,k}=pop;kill();const s=getSelection(),r=s.getRangeAt(0);r.setStart(r.startContainer,Math.max(0,r.startOffset-k));s.removeAllRanges();if(r.startContainer.nodeType===3&&r.startContainer.data[r.startOffset-1]===' '){const n=r.startContainer,o=r.startOffset,q=r.endOffset;n.replaceData(o-1,1,'\u00a0');r.setStart(n,o);r.setEnd(n,q)}s.removeAllRanges();s.addRange(r);ex('delete');L[i].f();ch()};
  ed.addEventListener('input',suggest);ed.addEventListener('beforeinput',e=>{if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();hist(e.inputType==='historyUndo'?-1:1)}});ed.addEventListener('blur',()=>setTimeout(kill,200));$('.es2',el).addEventListener('scroll',kill,{passive:true});
  ed.addEventListener('keydown',e=>{if(pop&&!e.isComposing){const L=pop.L.length;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();pop.i=(pop.i+(e.key==='ArrowDown'?1:L-1))%L;$$('button',pop.el).forEach((b,i)=>b.classList.toggle('on',i===pop.i));return}if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();return take(pop.i)}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return kill()}}
    const mod=e.ctrlKey||e.metaKey,K=e.key.toLowerCase();if(mod&&(K==='z'||K==='y')){e.preventDefault();return hist(K==='y'||e.shiftKey?1:-1)}if(mod&&K==='s'){e.preventDefault();return c.save.flush()}if(mod&&(K==='f'||K==='h')){e.preventDefault();return findBar(c,ch)}
    if(e.key==='Tab'){e.preventDefault();const td=at()?.closest('td,th');if(td&&ed.contains(td)){const L=$$('td,th',td.closest('table'));let x=L[L.indexOf(td)+(e.shiftKey?-1:1)];if(!x&&!e.shiftKey){rowAdd(td);x=td.parentElement.nextElementSibling?.firstElementChild;ch()}if(x){const s=getSelection();s.selectAllChildren(x);s.collapseToEnd()}}else dent(e.shiftKey?-1:1);ch();return}
    if(e.key==='Enter'&&!e.shiftKey){const b=at()?.closest('pre,h1,h2,h3,blockquote');if(b&&b.tagName!=='PRE'&&!b.textContent.trim()&&b.tagName==='BLOCKQUOTE'){e.preventDefault();ex('formatBlock','p');return}setTimeout(()=>{const li=at()?.closest('ul.ch>li');if(li&&!li.textContent.trim())li.dataset.done='0'},0)}
    if(e.key===' '&&!mod){const b=at()?.closest('p,div');if(b&&ed.contains(b)&&b!==ed){const s=getSelection(),r=document.createRange();r.setStart(b,0);r.setEnd(s.anchorNode,s.anchorOffset);const f={'#':'h1','##':'h2','###':'h3','>':'blockquote','-':'insertUnorderedList','*':'insertUnorderedList','1.':'insertOrderedList','[]':'check'}[r.toString().replace(/\u200b/g,'')];if(f&&s.isCollapsed){e.preventDefault();s.removeAllRanges();s.addRange(r);ex('delete');if(f==='check')check();else/^insert/.test(f)?ex(f):ex('formatBlock',f);ch()}}}});
  async function insertFiles(files){
    for(const f of files){
      const html=await fig(f);
      if(!E.includes(c))return;
      ins(html)
    }
    c.save.flush()
  }
  c.paste=async e=>{
    const data=e.clipboardData;
    if(!data||e.defaultPrevented)return;
    const images=pastedImages(data),h=data.getData('text/html');
    if(!images.length&&!ed.contains(e.target))return;
    const files=images.length?images:Array.from(data.files);
    if(files.length){
      e.preventDefault();
      if(h&&ed.contains(e.target)){
        const t=document.createElement('template');t.innerHTML=clean(h);
        const text=t.content.textContent.trim();
        if(text)ins(esc(text))
      }
      try{await insertFiles(files)}catch{toast('Dosya yapıştırılamadı. Depolama alanını kontrol et.')}
    }else if(h){
      e.preventDefault();
      if(/<img\b/i.test(h)&&!data.getData('text/plain').trim())return toast('Kaynakta “Görseli kopyala” seçeneğini kullan.');
      ins(clean(h).replace(/<img[^>]*>/gi,'').replace(/ (class|id|data-[a-z]+)="[^"]*"/gi,'').replace(/ style="([^"]*)"/gi,(m,s)=>{const k=s.split(';').filter(x=>/^\s*(font-weight|font-style|text-decoration|text-align)/.test(x)).join(';');return k?` style="${k}"`:''}))
    }
  };
  el.addEventListener('paste',c.paste);
  ed.addEventListener('drop',async e=>{const f=[...(e.dataTransfer?.files||[])];if(f.length){e.preventDefault();for(const x of f)ins(await fig(x))}});
  const nc=e=>{if(!ed.isConnected)return document.removeEventListener('noteclosed',nc);$$(`figure[data-note="${e.detail}"]`,ed).forEach(f=>{f.replaceChildren();delete f.dataset.h});hydrate(ed)};document.addEventListener('noteclosed',nc,{signal:c.listeners.signal});
  if(fresh)setTimeout(()=>{if(pages().at(-1)===el)(o.title?ed:$('.et',el)).focus()},80)}
export const fam=f=>`'${String(f).replace(/["'<>;]/g,'')}', ${/courier|consol|mono/i.test(f)?'monospace':/times|georgia|cambria|garamond|serif|book|minion|palatino/i.test(f)&&!/sans/i.test(f)?'serif':'sans-serif'}`;
// ---- tablo
function rowAdd(td,up){const r=td.parentElement,x=r.cloneNode(true);$$('td,th',x).forEach(d=>{d.innerHTML='<p><br></p>';d.removeAttribute('rowspan')});up?r.before(x):r.after(x)}
function tblMenu(at,td,ch){const t=td.closest('table'),i=[...td.parentElement.children].indexOf(td),rows=()=>$$('tr',t),sp=!!t.querySelector('[colspan],[rowspan]');const col=f=>()=>{if(sp)return toast('Birleşik hücreli tabloda sütun değiştirilemiyor');rows().forEach(r=>f(r.children[i],r));ch()};
  menu(at,[{t:'Üste satır ekle',icon:'plus',f(){rowAdd(td,1);ch()}},{t:'Alta satır ekle',icon:'plus',f(){rowAdd(td);ch()}},{t:'Sola sütun ekle',icon:'plus',f:col(d=>{const x=document.createElement(d.tagName);x.innerHTML='<p><br></p>';d.before(x)})},{t:'Sağa sütun ekle',icon:'plus',f:col(d=>{const x=document.createElement(d.tagName);x.innerHTML='<p><br></p>';d.after(x)})},'-',{t:'Hücre rengi',icon:'palette',f(){const s=sheet('Hücre rengi',`<div class="sw big">${NC.map(c=>`<button data-c="${c}" aria-label="${c||'Yok'}"><i class="${c?'':'no'}" style="background:${c}"></i></button>`).join('')}</div>`,{cls:'small'});s.onclick=e=>{const b=e.target.closest('[data-c]');if(b){td.style.backgroundColor=b.dataset.c;ch();s.close()}}}},'-',{t:'Satırı sil',icon:'trash-2',f(){if(sp&&t.querySelector('[rowspan]'))return toast('Birleşik hücreli tabloda satır silinemiyor');td.parentElement.remove();if(!rows().length)t.remove();ch()}},{t:'Sütunu sil',icon:'trash-2',f(){col(d=>d.remove())();if(!t.querySelector('td,th'))t.remove()}},{t:'Tabloyu sil',icon:'trash-2',danger:1,f(){t.remove();ch()}}])}
// ---- bul ve değiştir
function findBar(c,ch){if($('.fb',c.el))return $('.fb input',c.el).focus();const b=document.createElement('div');b.className='fb';b.innerHTML=`<label class="srch">${ic('search')}<input data-q type="search" placeholder="Bul" aria-label="Bul"></label><span data-n class="hint"></span><button class="ib" data-d="-1" aria-label="Önceki">${ic('chevron-up')}</button><button class="ib" data-d="1" aria-label="Sonraki">${ic('chevron-down')}</button><input data-r placeholder="Yerine yaz" aria-label="Yerine yaz"><button class="btn sm" data-one>Değiştir</button><button class="btn sm" data-all>Tümünü değiştir</button><button class="ib" data-c aria-label="Kapat">${ic('x')}</button>`;$('.es2',c.el).before(b);
  let H=[],i=0;const q=$('[data-q]',b),lc=s=>s.toLocaleLowerCase('tr');const HL=globalThis.CSS?.highlights&&globalThis.Highlight;
  const find=()=>{H=[];const w=lc(q.value);if(w){const by=new Map();const tw=document.createTreeWalker(c.ed,4);while(tw.nextNode()){const t=tw.currentNode;if(t.parentElement.closest('figure,.ox'))continue;const k=t.parentElement.closest(BLK)||c.ed;(by.get(k)||by.set(k,[]).get(k)).push(t)}
      for(const T of by.values()){const s=lc(T.map(t=>t.data).join(''));for(let p=s.indexOf(w);p>=0&&H.length<2000;p=s.indexOf(w,p+w.length)){const r=document.createRange();let o=0;for(const t of T){const e=o+t.length;if(p>=o&&p<e)r.setStart(t,p-o);if(p+w.length>o&&p+w.length<=e){r.setEnd(t,p+w.length-o);break}o=e}H.push(r)}}}i=Math.min(i,Math.max(0,H.length-1));show()};
  const show=()=>{$('[data-n]',b).textContent=q.value?H.length?`${i+1} / ${H.length}`:'Yok':'';if(HL){CSS.highlights.set('bul',new Highlight(...H));CSS.highlights.set('bul1',H[i]?new Highlight(H[i]):new Highlight())}const r=H[i];if(r){const s=$('.es2',c.el),a=r.getBoundingClientRect(),z=s.getBoundingClientRect();if(a.top<z.top+20||a.bottom>z.bottom-40)s.scrollTop+=a.top-z.top-z.height/3}};
  const sub=r=>{const s=getSelection();c.ed.focus({preventScroll:true});s.removeAllRanges();s.addRange(r);const v=$('[data-r]',b).value;document.execCommand(v?'insertText':'delete',false,v)};
  const end=()=>{if(HL){CSS.highlights.delete('bul');CSS.highlights.delete('bul1')}b.remove()};
  q.oninput=()=>{i=0;find()};b.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')end();if(e.key==='Enter'&&e.target===q&&H.length){i=(i+(e.shiftKey?H.length-1:1))%H.length;show()}};
  b.addEventListener('click',e=>{e.stopPropagation();const t=e.target.closest('button');if(!t)return;if('c' in t.dataset)return end();if(!H.length)return;if(t.dataset.d){i=(i+ +t.dataset.d+H.length)%H.length;return show()}if('one' in t.dataset){sub(H[i]);find();q.focus()}else{const n=H.length;for(let k=n-1;k>=0;k--)sub(H[k]);find();toast(n+' yer değiştirildi')}ch()});
  const s=String(getSelection());if(s&&s.length<60)q.value=s;q.focus();q.select();find()}
// ---- ekler
async function fig(f){const id=await addFile(f,f.name),k=/^image/.test(f.type)?'image':/^audio/.test(f.type)?'audio':/^video/.test(f.type)?'video':'file';return `<figure contenteditable="false" data-kind="${k}" data-file="${id}"></figure><p><br></p>`}
function hydrate(ed){
  $$('figure[data-tex]:empty',ed).forEach(showMath);
  $$('figure[data-board]:empty',ed).forEach(previewBoard);
  $$('img[data-file]',ed).forEach(async i=>{if(i.src)return;const u=await fileUrl(i.dataset.file);if(u)i.src=u;else i.alt='Resim bu cihazda yok'});
  $$('figure[data-note]',ed).forEach(async f=>{if(f.childElementCount)return;f.dataset.h=1;f.contentEditable='false';const d=get(f.dataset.note);if(!d){f.innerHTML='<p class="hint">Çizim silinmiş.</p>';return}const c=await crop(d,1200);if(f.childElementCount)return;f.replaceChildren(c);
    if(d.in&&d.pages?.length===1&&d.pages[0].h===600&&!d.pages[0].pdf&&!d.pages[0].img){
      const b=document.createElement('button');b.className='inlineEdit';b.textContent='Burada çiz';
      b.onclick=e=>{e.stopPropagation();sketch(f,get(d.id),()=>hydrate(ed))};f.append(b)
    }
    c.setAttribute('role','img');c.setAttribute('aria-label',d.title||'Çizim');f.insertAdjacentHTML('beforeend',`<button class="ib" data-fx aria-label="Kaldır">${ic('x')}</button>`)});
  $$('figure[data-file]',ed).forEach(async f=>{if(f.childElementCount)return;f.dataset.h=1;f.contentEditable='false';const m=db[f.dataset.file],k=f.dataset.kind;const u=k==='file'?'':await fileUrl(f.dataset.file);
  f.innerHTML=(k==='image'?`<img alt="${esc(m?.name||'Resim')}" src="${u}" draggable="false"><button class="ib" data-imgop="move" aria-label="Görseli taşı">✥</button><button class="ib" data-imgop="resize" aria-label="Görsel boyutu">↘</button>`:k==='audio' ?`<audio controls src="${u}"></audio>${canTranscribe()?`<button class="btn sm" data-tr>${ic('captions')}Yazıya çevir</button>`:''}`:k==='video'?`<video controls src="${u}"></video>`:`<button data-a="file" data-id="${esc(f.dataset.file)}">${ic('file-text')}<span>${esc(m?.name||'Dosya')}<small>${m?size(m.size):'bu cihazda yok'}</small></span></button>`)+`<button class="ib" data-fx aria-label="Kaldır">${ic('x')}</button>`;const tb=$('[data-tr]',f);if(tb)tb.onclick=async()=>{const t=await trFile(f.dataset.file);if(!t||!f.isConnected)return;f.insertAdjacentHTML('afterend',paras(t));ed.dispatchEvent(new Event('input',{bubbles:true}));toast('Metin kaydın altına yazıldı')}})}
// ---- ses kaydı
let mr=null;function recStop(){if(mr&&mr.state!=='inactive')mr.stop()}
async function rec(b,ed){if(mr)return recStop();try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const c=[];ed.rec=1;mr=new MediaRecorder(st);const t=Date.now();mr.ondataavailable=e=>c.push(e.data);
  mr.onstop=async()=>{st.getTracks().forEach(x=>x.stop());const ty=(mr.mimeType||'audio/webm').split(';')[0];mr=null;ed.rec=0;b.classList.remove('rec');clearInterval(iv);b.innerHTML=ic('mic');const f=new File([new Blob(c,{type:ty})],`Ses ${new Date().toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})}.${ty.includes('mp4')?'m4a':'webm'}`,{type:ty});const h=await fig(f);if(ed.el.isConnected)ed.ins(h);else{const n=get(ed.id);if(n&&!n.lock)patch(n.id,{html:(n.html||'')+h})}};
  mr.start();b.classList.add('rec');const iv=setInterval(()=>b.innerHTML=ic('pause')+`<small>${Math.floor((Date.now()-t)/6e4)}:${String(Math.floor((Date.now()-t)/1e3%60)).padStart(2,'0')}</small>`,300)}catch{toast('Mikrofona erişilemedi. İzin vermen gerekiyor.')}}
