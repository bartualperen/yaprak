// PDF, Word, Excel, PowerPoint, metin ve medya dosyaları
import {preview} from './print.js';
import {$,$$,esc,ic,script,clean,size,plain} from './util.js';
import {A,toast,menu,render,askText,ask,mount,unmount} from './ui.js';
import {readDocx} from './docx.js';
import {db,get,put,patch,all,addFile,getBlob,fileUrl,trash} from './store.js';
const ext=n=>(n||'').split('.').pop().toLowerCase();
export function kindOf(f){const e=ext(f.name),m=f.mime||f.type||'';if(e==='pdf'||m==='application/pdf')return 'pdf';if(e==='docx')return 'word';if(/^(xlsx?|xlsm|xlsb|ods|csv|tsv)$/.test(e))return 'sheet';if(e==='pptx')return 'slides';if(/^image\//.test(m))return 'image';if(/^audio\//.test(m))return 'audio';if(/^video\//.test(m))return 'video';if(/^(odt|ott|rtf|epub|fodt)$/.test(e)||/^x?html?$/.test(e))return 'rich';if(e==='zip')return 'zip';if(/^(txt|md|json|log|xml|js|mjs|ts|tsx|jsx|py|java|kt|c|h|cpp|hpp|cs|go|rs|php|rb|swift|sql|sh|bat|ps1|css|scss|ini|cfg|conf|toml|env|yml|yaml|srt|vtt|tex|svg|gcode|properties|gitignore)$/.test(e)||/^text\//.test(m))return 'text';return 'other'}
let pdfjs;
const cache=new Map();
async function loadPdf(file){
 const blob=await getBlob(file);
 if(!blob)return null;
 pdfjs||=await import('../lib/pdf.min.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc=new URL('../lib/pdf.worker.min.mjs',import.meta.url).href;
 const task=pdfjs.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false});
 task.onPassword=async(cb,why)=>{
  const v=await askText('Parolalı PDF',why===2?'Parola yanlış, yeniden dene':'Parola','',{type:'password',yes:'Aç'});
  if(v==null)task.destroy();else cb(v)
 };
 return task.promise
}
// Never evict a file while its pages are being imported, painted or searched.
function trimCache(except){
 for(const [key,entry] of cache){
  if(cache.size<=4)break;
  if(entry===except||entry.uses||!entry.ready)continue;
  cache.delete(key);
  entry.doc.then(d=>d?.destroy()).catch(()=>{})
 }
}
function documentEntry(file){
 let entry=cache.get(file);
 if(entry)cache.delete(file);
 else{
  entry={doc:loadPdf(file),uses:0,ready:false};
  const forget=()=>{if(cache.get(file)===entry)cache.delete(file)};
  entry.doc.then(d=>{
   if(!d)return forget();
   entry.ready=true;trimCache(entry)
  },forget)
 }
 cache.set(file,entry);
 return entry
}
export const pdfDoc=file=>documentEntry(file).doc;
export async function withPdf(file,read){
 const entry=documentEntry(file);entry.uses++;
 try{return await read(await entry.doc)}
 finally{entry.uses--;trimCache()}
}
export async function pdfPages(file){
 try{
  return await withPdf(file,async d=>{
   if(!d)return null;
   const pages=[];let text='';
   // Keep source order and mixed page sizes. Only a few pages are decoded at once.
   for(let first=1;first<=d.numPages;first+=4){
    const batch=Array.from({length:Math.min(4,d.numPages-first+1)},(_,i)=>first+i);
    const data=await Promise.all(batch.map(async n=>{
     const pg=await d.getPage(n),v=pg.getViewport({scale:1});
     let excerpt='';
     if(text.length<60000)try{
      excerpt=(await pg.getTextContent()).items.map(x=>x.str).join(' ')+' '
     }catch{}
     return {n,h:Math.round(1000*v.height/v.width),excerpt}
    }));
    for(const {n,h,excerpt} of data){
     pages.push({bg:'blank',h,pdf:{file,n},o:[]});
     if(text.length<60000)text+=excerpt.slice(0,60000-text.length)
    }
    if(first%32===29)await new Promise(resolve=>setTimeout(resolve,0))
   }
   return {pages,text}
  })
 }catch(e){console.warn(e);return null}
}
// Fast opens should not leave a loading message on top of the finished page.
async function openPages(id){
 const timer=setTimeout(()=>toast('PDF açılıyor…'),450);
 try{return await pdfPages(id)}
 finally{
  clearTimeout(timer);
  const notice=$('#toast');
  if(notice?.textContent==='PDF açılıyor…')notice.classList.remove('on')
 }
}
export async function importFile(f,folder){const k=kindOf(f),fo=get(folder)?.type==='folder'?folder:null,title=f.name.replace(/\.[^.]+$/,'');const id=await addFile(f,f.name);
  if(k==='pdf'){const r=await openPages(id);if(r)return put({type:'note',kind:'ink',title,folder:fo,pdfSource:id,pages:r.pages,text:r.text});toast('PDF okunamadı, dosya olarak eklendi')}
  if(k==='word'){try{return put({type:'note',folder:fo,...await word(id,title)})}catch(e){console.warn(e)}}
  if(k==='image'){const g=await imgPage(id);if(g)return put({type:'note',kind:'ink',title,folder:fo,pages:[g]})}
  if(k==='image'||k==='audio'||k==='video')return put({type:'note',kind:'text',title,folder:fo,html:`<figure contenteditable="false" data-kind="${k}" data-file="${id}"></figure><p><br></p>`});
  const n=put({type:'note',kind:'doc',title,file:id,folder:fo});textOf(id).then(t=>t&&patch(n.id,{text:t.slice(0,60000)})).catch(()=>{});return n}
/** Resim tek sayfalık kalem notu olur; üstüne çizilir, ok ve ölçü konur. Hareketli resimler olduğu gibi kalır. */
export async function imgPage(id){if(/\.gif$/i.test(db[id]?.name||''))return null;try{const i=new Image();i.src=await fileUrl(id);await i.decode();if(!i.naturalWidth)return null;return{bg:'blank',h:Math.round(1000*i.naturalHeight/i.naturalWidth),img:id,o:[]}}catch{return null}}
// Word: özgün dosya saklanır, kaydederken değişmeyen kısımları ondan alınır
async function word(id,title){const r=await readDocx(await(await getBlob(id)).arrayBuffer(),(b,n)=>addFile(b,n));return{kind:'text',paper:1,title,docx:id,file:null,base:r.base,html:clean(r.html)}}
// Tablo okuma ayrı iş parçacığında: bozuk dosya uygulamayı dondurmasın
export function xl(msg,tr=[]){return new Promise((ok,no)=>{const w=new Worker(new URL('./xlsx-worker.js',import.meta.url));const t=setTimeout(()=>{w.terminate();no(Error('Dosya çok uzun sürdü'))},25000);w.onmessage=e=>{clearTimeout(t);w.terminate();e.data.err?no(Error(e.data.err)):ok(e.data)};w.onerror=e=>{clearTimeout(t);w.terminate();no(Error(e.message||'Okunamadı'))};w.postMessage(msg,tr)})}
const readSheet=async id=>{const b=await(await getBlob(id)).arrayBuffer();return (await xl({op:'read',buf:b,csv:/csv|tsv/.test(ext(db[id].name))},[b])).sheets};
const readSlides=async id=>{const b=await(await getBlob(id)).arrayBuffer();return (await xl({op:'pptx',buf:b},[b])).slides};
const readWord=async id=>{await script('lib/mammoth.browser.min.js');return clean((await mammoth.convertToHtml({arrayBuffer:await(await getBlob(id)).arrayBuffer()})).value)};
async function textOf(id){const k=kindOf(db[id]);if(k==='rich')return plain(await(await import('./oku.js')).toHtml(db[id].name,await getBlob(id)));if(k==='word')return plain(await readWord(id));if(k==='sheet')return (await readSheet(id)).map(s=>s.rows.map(r=>r.join(' ')).join('\n')).join('\n');if(k==='slides')return (await readSlides(id)).flat().map(x=>x.t).join('\n');if(k==='text')return (await getBlob(id)).text();return ''}
let cur=null;export const closeDoc=()=>{if(!cur)return false;if(cur.guard&&!cur.guard())return true;const e=cur.el;cur=null;unmount(e);render();return true};
A.closedoc=closeDoc;
export const openDoc=async n=>{if(kindOf(db[n.file]||{name:''})==='word')try{patch(n.id,await word(n.file,n.title));return A.note({dataset:{id:n.id}})}catch(e){console.warn(e)}return view(n.file,n)};
A.file=el=>view(el.dataset.id);
export async function view(id,note){const m=db[id];if(!m||m.gone)return toast('Dosya bulunamadı');const k=kindOf(m);
  const blob=await getBlob(id);if(!blob)return toast('Bu dosya henüz bu cihaza gelmedi. Eşitlemeyi çalıştır.');
  if(k==='pdf'){
    // Reopening an attachment must return to its saved pages, notes and drawings.
    const linked=()=>all('note').find(n=>n.pdfSource===id&&!n.lock&&!n.in&&n.pages?.length);
    const existing=!note&&linked();
    if(existing)return A.note({dataset:{id:existing.id}});
    const data=await openPages(id);
    if(data?.pages.length){
      const fields={kind:'ink',pdfSource:id,pages:data.pages,text:data.text};
      const n=note?patch(note.id,fields):linked()||put({type:'note',title:m.name.replace(/\.pdf$/i,''),...fields});
      if(n)return A.note({dataset:{id:n.id}})
    }
  }
  if(cur){cur.guard=null;closeDoc()}const el=document.createElement('div');el.className='page doc';el.innerHTML=`<header class="ph1"><button class="ib" data-a="closedoc" aria-label="Geri">${ic('chevron-left')}</button><h1>${esc(note?.title||m.name)}</h1><span class="es">${size(m.size)}</span><span class="dt1"></span>${note?`<button class="ib" data-i="side" aria-label="Yan yana aç" title="Yan yana aç">${ic('columns-2')}</button>`:''}<button class="ib" data-dm aria-label="Seçenekler">${ic('ellipsis-vertical')}</button></header><div class="dbd"><p class="empty">Açılıyor…</p></div>`;
  cur={el};mount(el,'doc',note?.id||id,closeDoc);if(note)$('[data-i=side]',el).onclick=()=>A._sideMenu(el,note.id);const bd=$('.dbd',el),tl=$('.dt1',el);
  $('[data-dm]',el).onclick=e=>menu(e.target.closest('button'),[el.printPreview&&{t:'Yazdır / Önizle',icon:'printer',f:el.printPreview},{t:'Başka uygulamada aç',icon:'external-link',f:()=>A._openWith(id)},{t:'Dosyayı kaydet',icon:'download',f:()=>A._save(blob,m.name)},note&&{t:'Yeniden adlandır',icon:'pencil',async f(){const v=await askText('Ad','Ad',note.title);if(v){patch(note.id,{title:v});$('h1',el).textContent=v}}},note&&{t:'Sil',icon:'trash-2',danger:1,f(){cur.guard=null;closeDoc();A._trash(note.id)}}]);
  // kaydedilen dosya notun yeni dosyası olur; diskten açıldıysa özgün dosyaya da yazılır
  const commit=async(f,msg)=>{const nid=await addFile(f,f.name);if(note){patch(note.id,{file:nid,keep:[...new Set([...(note.keep||[]),id])].slice(-3)});note=get(note.id);if(note.src&&A._back){id=nid;return (await A._back(note,f,msg)),nid}toast(msg||'Kaydedildi')}else{toast('Yeni dosya olarak kaydedildi');A._save(f,f.name)}id=nid;return nid};
  const guard=d=>cur.guard=()=>{if(!d())return true;ask('Kaydedilmemiş değişiklik','Değişiklikler kaydedilmedi.','Kaydetmeden çık',true).then(v=>{if(v&&cur){cur.guard=null;closeDoc()}});return false};
  try{
    if(k==='rich'){const h=clean(await(await import('./oku.js')).toHtml(m.name,blob));bd.innerHTML=`<article class="paper">${h||'<p>Belge boş.</p>'}</article>`;tl.innerHTML=`<button class="btn sm pri">${ic('pencil')}Düzenle</button>`;tl.firstChild.onclick=()=>{const n=put({type:'note',kind:'text',paper:1,title:note?.title||m.name.replace(/\.\w+$/,''),html:h,folder:note?.folder||null});cur.guard=null;closeDoc();A.note({dataset:{id:n.id}})}}
    else if(k==='zip'){const Z=await(await import('./oku.js')).unzip(blob);const N=Object.keys(Z).filter(n=>!n.endsWith('/')&&!/__MACOSX|\.DS_Store/.test(n));bd.innerHTML=`<div class="col zl"><p class="hint">${N.length} dosya. Açmak için dokun, notlara eklenir.</p>${N.map((n,i)=>`<div class="row"><span class="ni">${ic('file-text')}</span><button class="rb" data-z="${i}"><b>${esc(n.split('/').pop())}</b><small>${esc([n.split('/').slice(0,-1).join('/'),size(Z[n].length)].filter(Boolean).join(' · '))}</small></button></div>`).join('')}</div>`;bd.onclick=async e=>{const b=e.target.closest('[data-z]');if(!b)return;const n=N[b.dataset.z],x=await importFile(new File([Z[n]],n.split('/').pop()));A.note({dataset:{id:x.id}})}}
    else if(k==='word'){const h=await readWord(id);bd.innerHTML=`<article class="paper">${h||'<p>Belge boş.</p>'}</article>`;tl.innerHTML=`<button class="btn sm pri">${ic('pencil')}Düzenle</button>`;tl.firstChild.onclick=async()=>{const t=note?.title||m.name.replace(/\.\w+$/,'');let r;try{r=await word(id,t)}catch{r={kind:'text',title:t,html:h.replace(/<img[^>]*>/g,'')}}const n=put({type:'note',folder:note?.folder||null,...r});cur.guard=null;closeDoc();A.note({dataset:{id:n.id}})}}
    else if(k==='sheet')sheets(bd,tl,()=>id,commit,await readSheet(id));
    else if(k==='slides'){let s=await readSlides(id);const ed={};bd.innerHTML=`<p class="hint pad1">Metne dokunup düzeltebilirsin; kaydedince slaytların tasarımı aynen kalır. Tasarımıyla görmek için menüden başka uygulamada aç.</p>${s.map((t,i)=>`<section class="slide"><small>${i+1}</small>${t.map((x,j)=>`<${j?'p':'h2'} contenteditable="plaintext-only" spellcheck="false" data-k="${x.k}">${esc(x.t)}</${j?'p':'h2'}>`).join('')}</section>`).join('')}`;guard(()=>Object.keys(ed).length);
      bd.oninput=e=>{const x=e.target.closest('[data-k]');if(!x)return;ed[x.dataset.k]=x.textContent.replace(/\n/g,' ');if(!tl.firstChild){tl.innerHTML=`<button class="btn sm pri">${ic('save')}Kaydet</button>`;tl.firstChild.onclick=async()=>{try{const b=await(await getBlob(id)).arrayBuffer(),r=await xl({op:'pptxw',buf:b,edits:ed},[b]);await commit(new File([r.out],m.name,{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'}));for(const q in ed)delete ed[q];tl.innerHTML=''}catch(x){console.warn(x);toast('Kaydedilemedi')}}}}}
    else if(k==='text'){const t=await blob.text();if(t.length>2e6){bd.innerHTML=`<pre class="paper"></pre>`;$('pre',bd).textContent=t.slice(0,2e6);return}bd.innerHTML=`<textarea class="paper code" spellcheck="false" aria-label="Dosya içeriği"></textarea>`;const a=$('textarea',bd);a.value=t;const nl=/\r\n/.test(t),bom=/^\ufeff/.test(t);let was=a.value;guard(()=>a.value!==was);
      const sv=async()=>{const v=a.value;await commit(new File([nl?v.replace(/\n/g,'\r\n'):v],m.name,{type:m.mime||'text/plain'}));was=v;tl.innerHTML='';if(note)patch(note.id,{text:v.slice(0,60000)})};
      a.oninput=()=>{if(a.value===was)tl.innerHTML='';else if(!tl.firstChild){tl.innerHTML=`<button class="btn sm pri">${ic('save')}Kaydet</button>`;tl.firstChild.onclick=sv}};a.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();document.execCommand('insertText',false,'\t')}if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();e.stopPropagation();if(a.value!==was)sv()}}}
    else if(k==='image'){bd.innerHTML=`<img class="fimg" alt="${esc(m.name)}" src="${await fileUrl(id)}">`}
    else if(k==='audio'||k==='video'){bd.innerHTML=`<${k} class="fimg" controls src="${await fileUrl(id)}"></${k}>`}
    else bd.innerHTML=`<div class="blank">${ic('file')}<p>Bu dosya türü burada gösterilemiyor.</p><button class="btn pri">Başka uygulamada aç</button></div>`,$('.btn',bd).onclick=()=>A._openWith(id);
  }catch(e){console.warn(e);bd.innerHTML=`<div class="blank">${ic('file')}<p>Dosya açılamadı. Bozuk veya parolalı olabilir.</p><button class="btn pri">Başka uygulamada aç</button></div>`;$('.btn',bd).onclick=()=>A._openWith(id)}}
const CN=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
function sheets(bd,tl,ID,commit,S){let t=0,edits={},lim=300;
  bd.closest('.page').printPreview=()=>{
    $('td input',bd)?.blur();
    const rows=S[t].rows.map(r=>[...r]);
    for(const [ref,v] of Object.entries(edits)){
      const [tab,r,c]=ref.split('|').map(Number);
      if(tab===t)(rows[r]??=[])[c]=v
    }
    preview({title:S[t].name,rows})
  };
  const draw=()=>{const s=S[t],n=Math.min(s.rows.length+(s.rows.length<lim?3:0),lim),c=Math.min(60,Math.max(6,...s.rows.slice(0,lim).map(r=>r.length)));
    bd.innerHTML=`<div class="stw"><table class="xl"><thead><tr><th></th>${Array.from({length:c},(_,i)=>`<th>${CN(i)}</th>`).join('')}</tr></thead><tbody>${Array.from({length:n},(_,r)=>`<tr><th>${r+1}</th>${Array.from({length:c},(_,j)=>{const v=edits[t+'|'+r+'|'+j]??s.rows[r]?.[j]??'';return `<td data-r="${r}" data-c="${j}" tabindex="0" class="${v!==''&&!isNaN(String(v).replace(/[.,₺%\s]/g,''))?'nu':''}">${esc(v)}</td>`}).join('')}</tr>`).join('')}</tbody></table>${s.rows.length>lim?`<button class="btn" data-more>${s.rows.length-lim} satır daha</button>`:''}</div><div class="tabs">${S.map((x,i)=>`<button data-tb="${i}" class="${i===t?'on':''}">${esc(x.name)}</button>`).join('')}</div>`};
  draw();cur.guard=()=>{if(!Object.keys(edits).length)return true;ask('Kaydedilmemiş değişiklik','Tablodaki değişiklikler kaydedilmedi.','Kaydetmeden çık',true).then(v=>{if(v&&cur){cur.guard=null;closeDoc()}});return false};
  const edit=td=>{if($('input',td))return;const K=td.dataset.r+'|'+td.dataset.c,v=edits[t+'|'+K]??S[t].f?.[K]??td.textContent,sh=td.textContent,i=document.createElement('input');i.value=v;i.setAttribute('aria-label',CN(+td.dataset.c)+(+td.dataset.r+1));td.textContent='';td.append(i);i.focus();const done=()=>{const n=i.value;td.textContent=n===v?sh:n;if(n!==v){edits[t+'|'+td.dataset.r+'|'+td.dataset.c]=n;btn()}};i.onblur=done;i.onkeydown=e=>{if(e.key==='Enter'){i.blur();const nx=$(`[data-r="${+td.dataset.r+1}"][data-c="${td.dataset.c}"]`,bd);nx&&edit(nx)}if(e.key==='Tab'){e.preventDefault();e.stopPropagation();i.blur();const nx=td.nextElementSibling;nx&&edit(nx)}if(e.key==='Escape'){e.stopPropagation();i.value=v;i.blur()}}};
  bd.onclick=e=>{const b=e.target.closest('[data-tb]'),td=e.target.closest('td');if(b){t=+b.dataset.tb;lim=300;draw()}else if(e.target.closest('[data-more]')){lim+=700;draw()}else if(td)edit(td)};
  const btn=()=>{tl.innerHTML=`<button class="btn sm pri">${ic('save')}Kaydet</button>`;tl.firstChild.onclick=async()=>{const id=ID(),m=db[id],b=await(await getBlob(id)).arrayBuffer();const nm=m.name.replace(/\.(\w+)$/,(x,e)=>/xlsx|csv/i.test(e)?x:'.xlsx');try{const r=await xl({op:'write',buf:b,edits,type:/csv$/i.test(nm)?'csv':'xlsx'},[b]);const f=new File([r.out],nm,{type:/csv$/i.test(nm)?'text/csv':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});await commit(f,r.kept?r.stale?`Kaydedildi. ${r.stale} formülün sonucu Excel’de açınca yenilenir.`:'Kaydedildi':'Kaydedildi. Renk ve biçim sadeleşebilir; önceki dosya saklanıyor.');edits={};tl.innerHTML='';S=await readSheet(ID());draw()}catch(e){console.warn(e);toast('Kaydedilemedi')}}}}
