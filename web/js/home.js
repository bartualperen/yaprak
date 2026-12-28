import {calendarDays as days,visible,within} from './spaces.js';

import {$,esc,ic,today,fmt,plain,hm} from './util.js';
import {get,all,conf,setConf} from './store.js';
import {A,S,sheet,render,sw,toast} from './ui.js';

import {upNext} from './agendaCard.js';
const cards={progress:'Günün ilerlemesi',next:'Sıradaki',resume:'Kaldığın yer',agenda:'Günlük program',exam:'Yaklaşan sınav',links:'Kısayollar',week:'Haftalık özet',month:'Aylık rapor'};
const order=()=>[...new Set([...conf('homeOrder',[]),...Object.keys(cards)])].filter(k=>Object.hasOwn(cards,k));
function recent(){
 const folder=get(conf('studyFolder')),last=folder&&get(conf('reading:'+folder.id));
 const valid=n=>n&&!n.lock&&!n.trash&&!n.in;
 const notes=visible('note').filter(valid).sort((a,b)=>b.updated-a.updated);
 const read=conf('readRecent',[]).map(id=>get(id)).filter(n=>valid(n)&&n.type==='note'&&within(n));
 return [...new Set([...read,valid(last)&&within(last)?last:null,...notes])].filter(Boolean)
}
function link(n){
 const page=n.pages?Math.min(n.pages.length,conf('readPage:'+n.id,1)):0;
 const study=n.folder&&n.folder===conf('studyFolder');
 return `<button class="homeLink" data-a="${study?'studyOpen':'note'}" data-id="${esc(n.id)}" data-page="${page}">${ic(page?'file-text':'notebook-pen')}<span>${esc(n.title||'Adsız not')}<small>${esc(get(n.folder)?.name||'Notlar')}${page?' · '+page+' / '+n.pages.length:''}</small></span>${ic('chevron-right')}</button>`
}
export function arrangeHome(root){
 const box=$('.daily',root),header=$('.hb1',box);
 header.insertAdjacentHTML('beforeend',`<button class="ib" aria-label="Bugün ekranını düzenle" data-a="homeSettings">${ic('settings-2')}</button>`);
 box.classList.toggle('splitDay',order().join()===Object.keys(cards).join());
 box.insertAdjacentHTML('beforeend',upNext());
 const blocks={next:$('.nextUp',box),progress:$('.dailyProgress',box),agenda:$('.homeAgenda',box),exam:$('.planHint',box),links:$('.dailyLinks',box),week:$('.weekPanel',box),month:$('.moneyReport',box)};
 const note=recent()[0];
 if(note){
   const resume=document.createElement('section');resume.className='homeResume';
   resume.innerHTML='<small>Kaldığın yerden devam et</small>'+link(note);blocks.resume=resume
 }
 for(const key of order()){
  const node=blocks[key];if(!node)continue;
  if(conf('homeHidden',[]).includes(key))node.remove();else box.append(node)
 }
}
A.homeSettings=()=>{
 const keys=order(),hidden=new Set(conf('homeHidden',[]));
 const el=sheet('Bugün ekranı',`${sw('start',conf('homeStart',false),'Açılışta Bugün’ü göster')}<h4>Kartlar</h4><div class="tabOrder"></div><p class="hint">İçeriği olmayan kartlar otomatik gizlenir. Günlük program her zaman görünür.</p>`,
 {cls:'small tabPrefs',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
 const list=$('.tabOrder',el);
 function draw(){
  list.innerHTML=keys.map((k,i)=>`<div data-tab="${k}"><button class="ib" data-dir="-1" aria-label="${cards[k]} yukarı" ${i?'':'disabled'}>${ic('chevron-up')}</button><button class="ib" data-dir="1" aria-label="${cards[k]} aşağı" ${i===keys.length-1?'disabled':''}>${ic('chevron-down')}</button>${sw(k,!hidden.has(k),cards[k])}</div>`).join('');
  $('[name=agenda]',list).disabled=true
 }
 list.onchange=e=>e.target.checked?hidden.delete(e.target.name):hidden.add(e.target.name);
 list.onclick=e=>{const b=e.target.closest('[data-dir]');if(!b)return;const k=b.parentElement.dataset.tab,i=keys.indexOf(k);keys.splice(i,1);keys.splice(i+Number(b.dataset.dir),0,k);draw()};
 draw();
 $('[data-ok]',el).onclick=()=>{
   if(setConf('homeOrder',keys)&&setConf('homeHidden',[...hidden])&&setConf('homeStart',$('[name=start]',el).checked)){el.close();render()}
 }
};
export function desktop(){
 const app=$('#app');
 app.classList.toggle('compactNav',conf('compactNav',false));
 const mist=document.documentElement.dataset.style==='mist';
 const show=conf('deskPanel',false)&&matchMedia('(min-width:1180px)').matches&&(mist||S.view==='cal');
 app.classList.toggle('withPanel',show);
 $('#deskPanel')?.remove();
 if(show){
  const exams=visible('exam').filter(r=>r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
  const d=today(),now=hm(new Date());
  const upcoming=(days(d,d)[d]||[]).filter(x=>!x.done&&x.t>=now&&x.k!=='exam')
    .sort((a,b)=>a.t.localeCompare(b.t)).slice(0,3);
  app.insertAdjacentHTML('beforeend',`<aside id="deskPanel"><div class="hb1"><h3>${fmt(d,'g')}</h3><button class="ib" aria-label="Paneli kapat" data-a="deskPanel">${ic('x')}</button></div>
   <button class="btn pri" data-a="showToday">Bugünün programı</button>
   ${upcoming.length?'<h4>Günün devamı</h4>'+upcoming.map(x=>`<button class="homeLink" data-a="showToday"><time>${esc(x.t)}</time><span>${esc(x.r.title)}</span></button>`).join(''):''}
   ${exams.length?'<h4>Yaklaşan sınavlar</h4>'+exams.map(r=>`<button class="homeLink" data-a="open" data-k="exam" data-id="${esc(r.id)}" data-s="${r.date}"><span>${esc(r.title)}<small>${fmt(r.date,'g')}</small></span></button>`).join(''):''}
   <h4>Son notlar</h4>${recent().slice(0,4).map(link).join('')||'<p class="hint">Henüz not yok.</p>'}</aside>`)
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
