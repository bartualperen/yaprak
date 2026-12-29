import {visible} from './spaces.js';
import {$,$$,ic,esc,color,plain} from './util.js';
import {all,conf,confIds,setConf,get,fileUrl} from './store.js';
import {A,render,menu} from './ui.js';
import {thumb} from './ink.js';

export function library(root,f,list){
 const main=$('main',root),wrap=$('.two',root);
 wrap.classList.add('library');
 wrap.classList.toggle('folded',conf('foldLibrary',false));
 $('.hb1',main).insertAdjacentHTML('afterbegin',`<button class="ib foldLibrary" data-a="foldLibrary" aria-label="Klasör paneli" aria-expanded="${!conf('foldLibrary',false)}">${ic('columns-2')}</button>`);
 if(f==='all'||f==='doc')readingShelf(main,list);
 if(f!=='all')return;
 const groups=new Map(visible('folder').map(r=>[r.id,{r,count:0}]));
 for(const n of list){
  const group=groups.get(n.folder);
  if(!group)continue;
  group.count++;
  if(!group.note&&!n.lock)group.note=n
 }
 if(!groups.size)return;
 const shelf=document.createElement('section');
 shelf.className='shelf';
 const sorted=[...groups.values()].sort((a,b)=>a.r.name.localeCompare(b.r.name,'tr'));
 const cards=sorted.map(({r,count,note:n})=>{
  let preview='';
  if(n){
   const image=(n.html||'').match(/<figure[^>]*data-kind="image"[^>]*data-file="([\w.-]+)"/);
   preview=n.pages?.length?`<canvas width="300" height="200" data-cover="${esc(n.id)}"></canvas>`:image?`<img alt="" data-cover-img="${esc(image[1])}">`:`<span>${esc(plain((n.html||'').slice(0,1200)).slice(0,145))}</span>`
  }
  return `<button class="folio" data-a="nf" data-f="${esc(r.id)}" style="--tint:${color(r.color||'#829db6')}">
    <span class="leaves"><span class="folioPaper"><b>${esc(n?.title||(n?'Adsız not':count?'Kilitli not':'Boş klasör'))}</b>${preview}</span></span>
    <span class="pocket"><b>${esc(r.name)}</b><small>${count} öğe</small></span></button>`
 }).join('');
 shelf.innerHTML=`<details ${conf('shelf',true)?'open':''}><summary>Klasörler <small>${groups.size}</small>${ic('chevron-down')}</summary><div class="folios">${cards}</div>${groups.size>4?'<button class="expandShelf" aria-expanded="false">Tüm klasörleri göster</button>':''}</details><h4>Tüm notlar</h4>`;
 $('.ng',main).before(shelf);
 $('details',shelf).ontoggle=e=>setConf('shelf',e.target.open);
 const expand=$('.expandShelf',shelf);
 if(expand)expand.onclick=()=>{
  const opened=shelf.classList.toggle('expanded');
  expand.setAttribute('aria-expanded',String(opened));expand.textContent=opened?'Daha az göster':'Tüm klasörleri göster'
 };
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const el=entry.target;observer.unobserve(el);
   if(!el.isConnected)continue;
   const note=get(el.dataset.cover);
   if(note&&!note.lock)thumb(note,el);
   if(el.dataset.coverImg)fileUrl(el.dataset.coverImg).then(url=>{if(url&&el.isConnected)el.src=url}).catch(()=>el.remove())
  }
 });
 $$('[data-cover],[data-cover-img]',shelf).forEach(el=>observer.observe(el))
}
A.foldLibrary=()=>{setConf('foldLibrary',!conf('foldLibrary',false));render()};


// Keep reading history device-local. Recheck the current library and locks on every render.
function readingShelf(main,list){
 const allowed=new Set(list.map(n=>n.id));
 const recent=confIds('readRecent').map(id=>get(id)).filter(n=>
  n&&allowed.has(n.id)&&!n.lock&&!n.in&&n.pages?.some(p=>p.pdf));
 if(!recent.length)return;
 const shelf=document.createElement('section');
 shelf.className='recentReading';
 shelf.setAttribute('aria-label','Son okunan belgeler');
 $('.ng',main).before(shelf);
 function show(){
  const n=recent[0],count=n.pages.length;
  const page=Math.min(count,Math.max(1,Number(conf('readPage:'+n.id))||1));
  const memo=n.pages[page-1]?.memo;
  shelf.innerHTML=`<button data-a="note" data-id="${esc(n.id)}" data-page="${page}">
    <i>${ic('file-text')}</i>
    <span><small>Kaldığın yerden devam et</small>
     <b>${esc(n.title||'PDF belgesi')}</b>
     <span class="readingLine"><progress value="${page}" max="${count}" aria-label="Okuma konumu"></progress>${page} / ${count}${memo?ic('notebook-pen'):''}</span>
    </span>
   </button><button class="ib" aria-haspopup="menu" aria-label="Son okunanlar">${ic('ellipsis-vertical','across')}</button>`;
  $('.ib',shelf).onclick=b=>menu(b.currentTarget,[
   ...recent.map(doc=>({icon:'file-text',t:doc.title||'PDF belgesi',f:()=>A.note({dataset:{id:doc.id}})})),
   '-',
   {icon:'x',t:'Geçmişten kaldır',f(){
    setConf('readRecent',confIds('readRecent').filter(id=>id!==n.id));render()
   }},
   {icon:'history',t:'Okuma geçmişini temizle',f(){setConf('readRecent',[]);render()}}
  ])
 }
 show()
}
