import {grip,reorder} from './reorder.js';
import {calendarDays as days,visible,within} from './spaces.js';

import {$,esc,ic,today,fmt,plain,hm} from './util.js';
import {get,all,conf,confIds,setConf} from './store.js';
import {A,S,sheet,render,sw,toast,seg,val} from './ui.js';

import {upNext} from './agendaCard.js';
import {lifeCards} from './life.js';
const cards={progress:'Günün ilerlemesi',life:'Günlük kartlar',next:'Sıradaki',resume:'Kaldığın yer',agenda:'Günlük program',exam:'Yaklaşan sınav',links:'Kısayollar',week:'Haftalık özet',month:'Aylık rapor'};
// Keep the user's ordering when new cards are added. Agenda is always visible.
const defaults=Object.keys(cards);
export function homeLayout(){
 const known=id=>Object.hasOwn(cards,id);
 const keys=[...new Set([...confIds('homeOrder').filter(known),...defaults])];
 const hidden=new Set(confIds('homeHidden').filter(id=>known(id)&&id!=='agenda'));
 return {keys,hidden}
}
// Prefer reading history, then the current course, then the most recently edited notes.
// Keep only the one (Today) or four (desktop) results the UI will actually display.
function recentNotes(limit){
 const valid=n=>n?.type==='note'&&!n.lock&&!n.trash&&!n.in;
 const results=[];
 const folder=get(conf('studyFolder'));
 const ids=confIds('readRecent');
 if(folder)ids.push(conf('reading:'+folder.id));
 for(const id of ids){
  const n=typeof id==='string'&&get(id);
  if(valid(n)&&within(n)&&!results.includes(n))results.push(n);
  if(results.length===limit)return results
 }
 const preferred=results.length;
 for(const n of visible('note')){
  if(!valid(n)||results.includes(n))continue;
  let i=preferred;
  while(i<results.length&&(results[i].updated||0)>=(n.updated||0))i++;
  if(i<limit)results.splice(i,0,n);
  if(results.length>limit)results.pop()
 }
 return results
}
function link(n){
 const saved=conf('readPage:'+n.id,1);
 const page=n.pages?.length?Math.min(n.pages.length,Number.isInteger(saved)&&saved>0?saved:1):0;
 const study=n.folder&&n.folder===conf('studyFolder');
 return `<button class="homeLink" data-a="${study?'studyOpen':'note'}" data-id="${esc(n.id)}" data-page="${page}">${ic(page?'file-text':'notebook-pen')}<span>${esc(n.title||'Adsız not')}<small>${esc(get(n.folder)?.name||'Notlar')}${page?' · '+page+' / '+n.pages.length:''}</small></span>${ic('chevron-right')}</button>`
}
export function updatePhase(box=$('.daily')){
 if(!box)return;
 const hour=new Date().getHours();
 box.dataset.phase=hour<6||hour>=21?'night':hour<11?'morning':hour<17?'day':'sunset'
}
export function arrangeHome(root,layout=homeLayout()){
 const box=$('.daily',root),header=$('.hb1',box);
 header.insertAdjacentHTML('beforeend',`<button class="ib" aria-label="Bugün ekranını düzenle" data-a="homeSettings">${ic('settings-2')}</button>`);
 const {keys,hidden}=layout;
 box.dataset.cards=conf('cardSize','normal');
 updatePhase(box);
 if(!hidden.has('links')){
  const pins=new Set(confIds('workPins'));
  const fav=visible('note').filter(n=>!n.lock&&!n.in&&(pins.has(n.id)||n.fav)).sort((a,b)=>Number(pins.has(b.id))-Number(pins.has(a.id))||b.updated-a.updated);
  if(fav.length)$('.dailyLinks',box).insertAdjacentHTML('afterbegin','<div class="dayFav"><strong>Favoriler</strong>'+fav.slice(0,6).map(link).join('')+'</div>')
 }
 box.classList.toggle('splitDay',keys.every((key,i)=>key===defaults[i]));
 if(!hidden.has('next'))box.insertAdjacentHTML('beforeend',upNext());
 const blocks={next:$('.nextUp',box),progress:$('.dailyProgress',box),agenda:$('.homeAgenda',box),exam:$('.planHint',box),links:$('.dailyLinks',box),week:$('.weekPanel',box),month:$('.moneyReport',box)};
 if(!hidden.has('life')){
  box.insertAdjacentHTML('beforeend',lifeCards());
  blocks.life=$('.lifeCards',box)
 }
 const note=!hidden.has('resume')&&recentNotes(1)[0];
 if(note){
   const resume=document.createElement('section');resume.className='homeResume';
   resume.innerHTML='<small>Kaldığın yerden devam et</small>'+link(note);blocks.resume=resume
 }
 for(const key of keys){
  const node=blocks[key];if(!node)continue;
  if(hidden.has(key))node.remove();else box.append(node)
 }
}
A.homeSettings=()=>{
 const {keys,hidden}=homeLayout();
 const el=sheet('Bugün ekranı',`${sw('start',conf('homeStart',false),'Açılışta Bugün’ü göster')}<div class="f"><span>Günlük kart boyutu</span>${seg('cardSize',conf('cardSize','normal'),[['mini','Küçük'],['normal','Normal'],['large','Büyük']])}</div>${sw('buzz',conf('buzz',false),'Dokunma titreşimi')}<div class="orderTitle"><h4>Kartlar</h4><button class="btn sm" data-default-order>Sırayı sıfırla</button></div><div class="tabOrder"></div><p class="hint">Kartları soldan sürükle veya oklarla taşı. İçeriği olmayan kartlar gizlenir. Günlük program her zaman görünür.</p>`,
 {cls:'small tabPrefs',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
 const list=$('.tabOrder',el);
 function draw(){
  list.innerHTML=keys.map((k,i)=>`<div data-tab="${k}">${grip}<button class="ib" data-dir="-1" aria-label="${cards[k]} yukarı" ${i?'':'disabled'}>${ic('chevron-up')}</button><button class="ib" data-dir="1" aria-label="${cards[k]} aşağı" ${i===keys.length-1?'disabled':''}>${ic('chevron-down')}</button>${sw(k,!hidden.has(k),cards[k])}</div>`).join('');
  $('[name=agenda]',list).disabled=true
 }
 function move(key,index){
  keys.splice(keys.indexOf(key),1);keys.splice(index,0,key);
  el.dirty=true;draw()
 }
 reorder(list,move);
 $('[data-default-order]',el).onclick=()=>{
  keys.splice(0,keys.length,...defaults);el.dirty=true;draw()
 };
 list.onchange=e=>e.target.checked?hidden.delete(e.target.name):hidden.add(e.target.name);
 list.onclick=e=>{const b=e.target.closest('[data-dir]');if(!b)return;const k=b.parentElement.dataset.tab,i=keys.indexOf(k);move(k,i+Number(b.dataset.dir));
  const row=$('[data-tab="'+k+'"]',list);
  ($('[data-dir="'+b.dataset.dir+'"]:enabled',row)||$('button:enabled',row)).focus()};
 draw();
 $('[data-ok]',el).onclick=()=>{
   if(setConf('cardSize',val(el,'cardSize')||'normal')&&setConf('buzz',$('[name=buzz]',el).checked)&&setConf('homeOrder',keys)&&setConf('homeHidden',[...hidden])&&setConf('homeStart',$('[name=start]',el).checked)){el.close();render()}
 }
};
export function desktop(){
 const app=$('#app');
 app.classList.toggle('compactNav',conf('compactNav',false));
 const mist=document.documentElement.dataset.style==='mist';
 const show=conf('deskPanel',false)&&matchMedia('(min-width:1180px)').matches&&(mist||S.view==='cal');
 app.classList.toggle('withPanel',show);
 $('#deskPanel')?.remove();
 app.querySelector('.agendaGrip')?.remove();
 if(show){
  const exams=visible('exam').filter(r=>r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
  const d=today(),now=hm(new Date());
  const upcoming=(days(d,d)[d]||[]).filter(x=>!x.done&&x.t>=now&&x.k!=='exam')
    .sort((a,b)=>a.t.localeCompare(b.t)).slice(0,3);
  app.insertAdjacentHTML('beforeend',`<aside id="deskPanel"><div class="hb1"><h3>${fmt(d,'g')}</h3><button class="ib" aria-label="Paneli kapat" data-a="deskPanel">${ic('x')}</button></div>
   <button class="btn pri" data-a="showToday">Bugünün programı</button>
   ${upcoming.length?'<h4>Günün devamı</h4>'+upcoming.map(x=>`<button class="homeLink" data-a="showToday"><time>${esc(x.t)}</time><span>${esc(x.r.title)}</span></button>`).join(''):''}
   ${exams.length?'<h4>Yaklaşan sınavlar</h4>'+exams.map(r=>`<button class="homeLink" data-a="open" data-k="exam" data-id="${esc(r.id)}" data-s="${r.date}"><span>${esc(r.title)}<small>${fmt(r.date,'g')}</small></span></button>`).join(''):''}
   <h4>Son notlar</h4>${recentNotes(4).map(link).join('')||'<p class="hint">Henüz not yok.</p>'}</aside>`)
  resizeAgenda($("#deskPanel"));
 }
}
A.deskPanel=()=>{setConf('deskPanel',!conf('deskPanel',false));render()};
A.compactNav=()=>{setConf('compactNav',!conf('compactNav',false));render()};
A.compareNotes=()=>{
 const copies=all('note').filter(n=>n.dup&&get(n.dup)&&!n.lock&&!get(n.dup).lock);
 if(!copies.length)return toast('Karşılaştırılacak farklı sürüm yok.');
 const el=sheet('Eşitleme kopyaları',`<p class="hint">Her iki sürüm de korunuyor. İncelemek için birini aç.</p>`+copies.map(n=>`<section class="comparePair">${[get(n.dup),n].map((x,i)=>`<button data-copy="${esc(x.id)}"><small>${i?'Diğer kopya':'Ana kayıt'}</small><b>${esc(x.title||'Adsız not')}</b><p>${esc(x.pages?x.pages.length+' sayfa':plain(x.html||'').slice(0,420))}</p></button>`).join('')}</section>`).join(''));
 el.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(b){el.close();A.note({dataset:{id:b.dataset.copy}})}})
};

matchMedia('(min-width:1180px)').addEventListener('change',desktop);

function resizeAgenda(panel){
 const grip=document.createElement('div');
 grip.className='agendaGrip';grip.tabIndex=0;
 grip.setAttribute('role','separator');grip.setAttribute('aria-label','Sağ panel genişliği');
 grip.setAttribute('aria-orientation','vertical');
 const app=panel.parentElement;
 app.querySelector('.agendaGrip')?.remove();app.append(grip);
 let frame=0,x;
 function size(n,save){
  const max=Math.min(450,innerWidth-850);
  const value=Math.min(max,Math.max(250,Math.round(+n||280)));
  app.style.setProperty('--agendaWidth',value+'px');
  grip.setAttribute('aria-valuenow',value);grip.setAttribute('aria-valuemin',250);grip.setAttribute('aria-valuemax',max);
  if(save)setConf('agendaWidth',value)
 }
 size(conf('agendaWidth',280));
 grip.onpointerdown=e=>{if(e.button===0)grip.setPointerCapture(e.pointerId)};
 grip.onpointermove=e=>{
  if(!grip.hasPointerCapture(e.pointerId))return;
  x=e.clientX;
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;size(innerWidth-x)})
 };
 grip.onpointerup=e=>{if(grip.hasPointerCapture(e.pointerId)){cancelAnimationFrame(frame);frame=0;size(innerWidth-e.clientX,true)}};
 grip.onpointercancel=()=>{cancelAnimationFrame(frame);frame=0;size(conf('agendaWidth',280))};
 grip.ondblclick=()=>size(280,true);
 grip.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
  e.preventDefault();size(e.key==='Home'?280:+grip.getAttribute('aria-valuenow')+(e.key==='ArrowLeft'?12:-12),true)
 }
}
