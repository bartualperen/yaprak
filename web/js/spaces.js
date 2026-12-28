// Only filter the views. Reminders, exports, sync and free-time checks always see all records.
import {all,get,patch,conf,setConf,version} from './store.js';
import {$,esc,ic,norm,fmt} from './util.js';
import {A,S,sheet,choose,render,toast} from './ui.js';
import {days} from './when.js';

const names={all:'Tümü',school:'Üniversite',personal:'Kişisel',work:'İş'};
const icons={all:'layout-grid',school:'graduation-cap',personal:'house',work:'briefcase'};
export function activeSpace(){const k=conf('space');return Object.hasOwn(names,k)?k:'all'}
export const spaceLabel=()=>names[activeSpace()];
function spaceOf(r){
 const parent=get(r?.folder)||get(r?.in);
 return r?.space||parent?.space||get(parent?.lesson||r?.lesson||get(r?.exam)?.lesson)?.space||'personal'
}
export function within(r,key=activeSpace()){
 if(!r?.type&&r?.id)r=get(r.id);
 return key==='all'||!['event','task','note','folder','lesson','exam','study','focus'].includes(r?.type)||spaceOf(r)===key
}
export function visible(type){
 const key=activeSpace(),list=all(type);
 return key==='all'?list:list.filter(r=>within(r,key))
}
export function calendarDays(a,b){
 const data=days(a,b),key=activeSpace();
 return key==='all'?data:Object.fromEntries(Object.entries(data).map(([d,items])=>[d,items.filter(x=>within(x.r,key))]))
}
export function spaceBar(){
 const key=activeSpace();
 return '<div class="spaceBar">'+Object.keys(names).map(k=>`<button data-a="switchSpace" data-space="${k}" aria-pressed="${k===key}">${ic(icons[k])}${names[k]}</button>`).join('')+'</div>'
}
A.spaces=()=>sheet('Çalışma alanları',spaceBar()+'<p class="hint">Takvim, Bugün, Hatırlatıcı, ders kaynakları ve Notlar seçtiğin alana göre süzülür. Yeni kayıtlar bu alana eklenir. Atanmamış kayıtlar Kişisel alanındadır. Sağlık, ödemeler, genel arama ve bildirimler tüm alanlarda ortaktır.</p>',{cls:'small'});
A.switchSpace=b=>{
 const k=b.dataset.space,old=activeSpace(),folder=get(conf('studyFolder'));
 if(!Object.hasOwn(names,k)||!setConf('space',k))return;
 b.closest('.ov')?.close();
 S.nf='all';S.nq='';S.tf='today';
 if(old!==k){
  setConf('spaceFolder:'+old,folder?.id||null);
  const saved=get(conf('spaceFolder:'+k));
  const preferred=saved?.type==='folder'&&!saved.trash&&within(saved,k)?saved:folder;
  setConf('studyFolder',preferred&&!preferred.trash&&within(preferred,k)?preferred.id:null)
 }
 render();toast('Çalışma alanı · '+names[k])
};
export function showSpace(root){
 const k=activeSpace();
 if(k==='all'||!['cal','tasks','notes','focus'].includes(S.view))return;
 const header=$('.cb h1, .hb1 h1',root);
 if(!header)return;
 header.insertAdjacentHTML('beforeend',`<button class="activeSpace" data-a="spaces" title="Çalışma alanını değiştir" aria-label="Çalışma alanı · ${names[k]}">${names[k]} ${ic('chevron-down')}</button>`)
}
export function spaceField(r){
 const k=r.id?spaceOf(r):activeSpace()==='all'?'personal':activeSpace();
 return `<label class="f"><span>Çalışma alanı</span><select name="space">${Object.keys(names).slice(1).map(id=>`<option value="${id}" ${id===k?'selected':''}>${names[id]}</option>`).join('')}</select></label>`
}
A.assignSpace=async b=>{
 const r=get(b.dataset.id);if(!r)return;
 const k=await choose('Çalışma alanı',Object.keys(names).slice(1).map(v=>({v,t:names[v],icon:icons[v],d:v===spaceOf(r)?'Şu anki alan':''})));
 if(k&&get(r.id)){
  const changed=patch(r.id,{space:k});
  if(r.type==='folder'&&!within(changed)&&S.nf===r.id)S.nf='all';
  toast('Taşındı · '+names[k])
 }
};

// Each connection is stored once on a note. Rebuild the reverse index after edits or sync.
const kinds={note:'Not',lesson:'Ders',task:'Hatırlatıcı',event:'Etkinlik'};
const glyph={note:'notebook-pen',lesson:'graduation-cap',task:'bell',event:'calendar'};
const valid=r=>r&&Object.hasOwn(kinds,r.type)&&!r.trash&&!r.in&&!r.lock;
let indexed=-1;
const edges=new Map();
function join(a,b){
 if(!edges.has(a))edges.set(a,new Set());
 edges.get(a).add(b)
}
function related(r){
 if(!valid(r))return [];
 if(indexed!==version){
  edges.clear();
  for(const n of all('note'))if(valid(n)&&Array.isArray(n.links)){
   for(const id of n.links)if(id!==n.id&&valid(get(id))){join(n.id,id);join(id,n.id)}
  }
  indexed=version
 }
 return [...(edges.get(r.id)||[])].map(get).filter(valid)
}
export function linkedNotes(id){
 return related(get(id)).filter(n=>n.type==='note'&&within(n))
}
export function linkedRows(r){
 return linkedNotes(r.id).map(n=>`<button class="linkedRow" data-a="note" data-id="${esc(n.id)}">${ic('link')}<span>${esc(n.title||'Adsız not')}</span></button>`).join('')
}
export function connectionButton(r){
 return r.id?`<button type="button" class="btn sm" data-a="connections" data-id="${esc(r.id)}">${ic('link')}Bağlı notlar · ${related(r).length}</button>`:''
}
const label=r=>esc(r.title||'Adsız not');
const detail=r=>kinds[r.type]+(r.date?' · '+fmt(r.date,'k'):'');
A.connections=async b=>{
 const r=get(b.dataset.id);if(!valid(r))return;
 const parent=b.matches?.('[data-a=connections]')?b.closest('.ov'):null;
 const el=sheet('Bağlantılar',`<div class="relList"></div><input type="search" class="ti" placeholder="${r.type==='note'?'Not, ders, etkinlik veya hatırlatıcı ara':'Not ara'}" aria-label="Bağlantı ara"><div class="pick relPick"></div>`,{onclose(){
  if(parent&&b.isConnected)b.outerHTML=connectionButton(r)
 }});
 const field=$('input',el);
 function draw(){
  const links=related(r),ids=new Set(links.map(x=>x.id)),q=norm(field.value.trim());
  $('.relList',el).innerHTML=links.map(x=>`<div><button data-follow="${esc(x.id)}">${ic(glyph[x.type])}<span>${label(x)}<small>${detail(x)}</small></span></button><button class="ib" data-unlink="${esc(x.id)}" aria-label="Bağlantıyı kaldır">${ic('x')}</button></div>`).join('')||'<p class="hint">Bağlamak için aşağıdan bir kayıt seç.</p>';
  const opts=(r.type==='note'?Object.keys(kinds):['note']).flatMap(k=>all(k)).filter(x=>valid(x)&&r.id!==x.id&&!ids.has(x.id)&&norm(x.title+' '+kinds[x.type]).includes(q)).sort((a,b)=>b.updated-a.updated).slice(0,35);
  $('.relPick',el).innerHTML=opts.map(x=>`<button data-connect="${esc(x.id)}">${ic(glyph[x.type])}<span>${label(x)}<small>${detail(x)}</small></span>${ic('plus')}</button>`).join('')||'<p class="hint">Eşleşme yok.</p>'
 }
 field.oninput=draw;draw();
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-connect],[data-unlink],[data-follow]');if(!b)return;
  const {connect,unlink,follow}=b.dataset,x=get(connect||unlink||follow),self=get(r.id);
  if(!valid(self)||!valid(x))return draw();
  if(follow){
   if(parent?.dirty)return toast('Önce değişikliklerini kaydet.');
   el.close();parent?.close();
   return A.open({dataset:{id:x.id,k:x.type,s:x.type==='lesson'?undefined:x.date}})
  }
  const [note,target]=self.type==='note'&&(!unlink||self.links?.includes(x.id))?[self,x]:[x,self];
  if(note.type!=='note')return;
  const ids=new Set(Array.isArray(note.links)?note.links:[]);
  if(unlink)ids.delete(target.id);else ids.add(target.id);
  patch(note.id,{links:[...ids]});draw()
 })
};
