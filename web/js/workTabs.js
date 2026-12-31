import {A,S,hooks,pages,setSide,toast,openDialogs} from './ui.js';
import {get,confIds,setConf,finishWrites} from './store.js';
import {ic,esc,$} from './util.js';
import {visible} from './spaces.js';

const wide=matchMedia('(min-width:1100px)');
let ids=[],busy=false;
const pins=()=>confIds('workPins');
function draw(){
 const trail=$('#trail'),page=pages().at(-1);
 for(const bar of document.querySelectorAll('.workTabs'))bar.remove();
 if(!wide.matches||document.body.classList.contains('split'))return;
 if(!ids.length&&!pins().length)return;
 const notes=new Map(visible('note').filter(n=>!n.lock&&!n.in&&['ink','text'].includes(n.kind||'text')).map(n=>[n.id,n]));
 if(page&&!notes.has(page._id))return;
 const saved=pins();
 ids=ids.filter(id=>get(id)&&!get(id).trash&&!get(id).lock);
 const list=[...new Set([...saved,...ids])].filter(id=>notes.has(id));
 if(!list.length)return;
 const bar=document.createElement('div');bar.className='workTabs';
 const button=(action,label,icon,text='')=>`<button data-work="${action}" title="${esc(label)}" aria-label="${esc(label)}">${ic(icon)}${text?'<span>'+esc(text)+'</span>':''}</button>`;
 bar.innerHTML=button('cal','Takvim','calendar-days')+button('notes','Notlar','notebook-pen')+'<div class="workStrip">'+list.map(id=>{
  const n=notes.get(id),active=id===page?._id,pin=saved.includes(id),title=n.title||'Adsız not';
  return `<div data-work-id="${esc(id)}" class="${active?'current':''}">${button('open',title,n.kind==='ink'?'file-text':'notebook-pen',title)}${active||pin?button('pin',pin?'Sabitlemeyi kaldır':'Sabitle',pin?'star':'plus'):''}${!active&&page&&page._k!==(n.kind||'text')?button('split','Yan yana aç','columns-2'):''}${pin?'':button('close','Sekmeyi kapat','x')}</div>`
 }).join('')+'</div>';
 bar.onclick=async e=>{
  e.stopPropagation();
  const b=e.target.closest('button');if(!b||busy||openDialogs())return;
  const id=b.closest('[data-work-id]')?.dataset.workId,action=b.dataset.work;
  if(action==='pin'){
   setConf('workPins',saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]);draw();return
  }
  if(action==='close'&&id!==page?._id){ids=ids.filter(x=>x!==id);draw();return}
  if(action==='open'&&id===page?._id)return;
  busy=true;
  try{
   if(action==='split'){
    setSide(true);try{await A.note({dataset:{id}})}finally{setSide(false)}return
   }
   if(page){
    page._close();
    if(pages().length)return;
    if(!await finishWrites())return toast('Kaydetme tamamlanamadı.')
   }
   if(action==='close'){ids=ids.filter(x=>x!==id);draw();return}
   if(id){if(get(id)&&!get(id).trash)await A.note({dataset:{id}})}
   else A.go({dataset:{v:action}})
  }finally{busy=false}
 };
 if(page)page.prepend(bar);else trail.insertBefore(bar,trail.lastElementChild);
 const current=$('.current',bar);
 if(current)current.parentElement.scrollLeft=Math.max(0,current.offsetLeft+current.offsetWidth-current.parentElement.clientWidth)
}
hooks.workspace=el=>{
 if(el&&wide.matches&&['ink','text'].includes(el._k)&&!get(el._id)?.lock&&!ids.includes(el._id))
  ids=[...ids.slice(-11),el._id];
 draw()
};
wide.addEventListener('change',draw);
