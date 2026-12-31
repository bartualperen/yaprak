import {errands} from "./errands.js";
import {calendarDays as days,visible,linkedNotes} from './spaces.js';
import {financeButton} from './finance.js';
import {arrangeHome,homeLayout} from './home.js';
import {$,esc,ic,hm,dow,GUNK,today,addD,addM,diff,fmt,money,norm} from './util.js';
import {all,get,conf,setConf} from './store.js';
import {A,S,render,sheet,openDialogs,calm} from './ui.js';
import {medDue,occ,recordedPay,cardDue} from './when.js';
import {dayList} from './calendar.js';
import {toTry} from './lists.js';

export function report(m){
 const b=addD(addM(m,1,1),-1),T=today(),current=m<=T&&T<=b;
 let expenses=0,subs=0,missing=0;
 const changes=[],cards=[];
 function value(amount,cur){
   const tl=toTry(amount,cur);
   if(tl==null||amount==null)missing++;
   return tl||0
 }
 for(const r of all('exp'))if(r.date>=m&&r.date<=b)expenses+=value(r.amount,r.cur);
 for(const r of all('pay')){
   const dates=occ(r.date,r.rep,m,b,r.ex).filter(d=>!r.stop||d<r.stop);
   if(!dates.length)continue;
   let previous=r.rep?occ(r.date,r.rep,addM(m,-14,1),addD(m,-1),r.ex).at(-1):null;
   for(const s of dates){
     const amount=recordedPay(r,s),prior=previous&&recordedPay(r,previous);
     if(r.kind==='sub')subs+=value(amount,r.cur);
     if(prior!=null&&amount>prior)changes.push(esc(r.title)+' · '+money(prior,r.cur)+' → '+money(amount,r.cur));
     previous=s
   }
 }
 if(current)for(const r of all('pay').filter(r=>r.kind==='card'&&!r.stop)){
   const due=occ(r.date,r.rep,T,addD(T,45),r.ex).find(s=>!r.paid?.[s]),cut=cardDue(r)?.cut;
   if(due)cards.push(esc(r.title)+' · '+money(recordedPay(r,due),r.cur)+' · son ödeme '+fmt(due,'k')+(cut&&cut<due?' · kesim '+fmt(cut,'k'):''))
 }
 const budget=conf('butce',0),limit=current&&budget&&!missing?Math.max(0,(budget-expenses)/(1+diff(T,b))):null;
 return `<details class="moneyReport"><summary>Aylık rapor · ${limit==null?'Abonelikler '+money(subs):'Günlük '+money(Math.floor(limit))}</summary>
 <p>Harcama ${money(expenses)} · Abonelik ${money(subs)}</p>
 ${missing?'<p>Eksik kur veya tutar var. Toplamlar eksik olabilir.</p>':''}
 ${limit!=null?'<small>Günlük tutar, bütçeden kayıtlı harcamalar düşülerek kalan günlere bölünür.</small>':''}
 ${cards.map(t=>'<p>'+t+'</p>').join('')}${changes.length?'<h4>Fiyat artışları</h4>'+changes.map(t=>'<p>'+t+'</p>').join(''):''}
 ${financeButton(m)} <button class="btn sm" data-a="go" data-v="exp">Harcamalar</button> <button class="btn sm" data-a="butce">Bütçe</button></details>`
}
export function daily(root){
 const d=today(),h=new Date().getHours(),L=days(d,d)[d]||[];
 const layout=homeLayout(),{hidden}=layout;
 const planned=new Set(hidden.has('exam')?[]:all('study').map(s=>s.exam));
 const exam=!hidden.has('exam')&&visible('exam').filter(r=>r.date>d&&!planned.has(r.id)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const checks=L.filter(x=>['task','study','pay'].includes(x.k)).map(x=>x.done);
 for(const r of visible("task"))if(Array.isArray(r.log)&&r.log.includes(d)&&r.date!==d)checks.push(true)
 checks.push(...medDue(d).filter(x=>x.v>=0).map(x=>x.v>0));
 const done=checks.filter(Boolean).length;
 root.innerHTML=`<div class="col daily"><div class="hb1"><button class="ib" data-a="backMonth" aria-label="Takvime dön">${ic('chevron-left')}</button><h1><button class="briefTitle" data-a="brief" title="Günün özeti">${h<6?'İyi geceler':h<12?'Günaydın':h<18?'İyi günler':'İyi akşamlar'}${ic('chevron-down')}</button></h1><button class="ib jumpAgenda" data-a="jumpAgenda" title="Günlük programa git" aria-label="Günlük programa git">${ic('calendar-days')}</button><button class="ib" data-a="search"  aria-label="Ara">${ic('search')}</button></div>
 ${checks.length?`<div class="dailyProgress"><b>Günün ilerlemesi</b><span>${done} / ${checks.length}</span><progress value="${done}" max="${checks.length}"></progress></div>`:''}
 <div class="homeAgenda" tabindex="-1">${dayList(d)}</div>
 ${exam?`<button class="li planHint" data-a="mkplan" data-id="${esc(exam.id)}">${ic('calendar-clock')}<span><b>${esc(exam.title)}</b><small>${diff(d,exam.date)} gün kaldı · Çalışma planı oluştur</small></span>${ic('chevron-right')}</button>`:''}
 <div class="dailyLinks">${hidden.has('links')?'':errands(d)}${[['tasks','Hatırlatıcılar'],['health','Sağlık'],['pay','Ödemeler']].map(([v,t])=>`<button class="btn sm" data-a="go" data-v="${v}">${t}</button>`).join('')}</div>
 <details class="weekPanel"><summary>Haftalık özet</summary><div class="weekContent"></div></details>
 ${hidden.has('month')?'':report(d.slice(0,8)+'01')}</div>`
 bindWeek(root);arrangeHome(root,layout)
}
A.jumpAgenda=()=>{
 const card=$('.homeAgenda');
 if(!card)return;
 card.focus({preventScroll:true});
 card.scrollIntoView({block:'start',behavior:calm()?'instant':'smooth'})
};
A.backMonth=()=>{S.daily=false;render()};
A.showToday=()=>{S.view='cal';S.sel=S.cur=today();S.daily=true;render();$('.daily').scrollTop=0};
A.lessonRead=async el=>{
 const f=visible('folder').find(f=>f.lesson===el.dataset.id);
 const notes=f?visible('note').filter(n=>n.folder===f.id&&!n.in):[];
 if(!notes.length){
  const links=linkedNotes(el.dataset.id);
  if(links.length===1)return A.note({dataset:{id:links[0].id}});
  if(links.length)return A.connections(el);
  return A.lessonFiles(el)
 }
 const n=notes.find(n=>n.id===conf('reading:'+f.id))||notes.find(n=>n.pages?.some(p=>p.pdf))||notes[0];
 if(!conf('fo')?.end&&!conf('fo')?.rem)setConf('fo',{p:'w',t:f.name});
 setConf('studyFolder',f.id);await A.studyOpen({dataset:{id:n.id},closest:()=>null})
};
let gesture;
document.addEventListener('touchstart',e=>{
 gesture=null;
 if(e.touches.length!==1||openDialogs()||$('.page')||!e.target.closest('#main')||e.target.closest('input,textarea,.tc,.pad,[contenteditable]'))return;
 const {clientX:x,clientY:y}=e.touches[0];
 let top=true;
 for(let a=e.target;a;a=a.parentElement)if(a.scrollTop>0)top=false;
 gesture={x,y,top,row:e.target.closest('.dl .row')?.querySelector('.ck[data-a=tick]')}
},{passive:true});
document.addEventListener('touchend',e=>{
 const g=gesture;gesture=null;if(!g)return;
 const dx=e.changedTouches[0].clientX-g.x,dy=e.changedTouches[0].clientY-g.y;
 if(g.top&&dy>85&&Math.abs(dx)<35)return A.search();
 if(!g.row?.isConnected||Math.abs(dx)<85||Math.abs(dy)>32||g.row.disabled)return;
 const r=get(g.row.dataset.id);
 if(!r)return;
 if(dx>0&&!r.done)A.tick(g.row);
 if(dx<0&&!r.done)A._move(r.id,r.date,addD(r.date,1))
},{passive:true});

export async function pdfResults(q,box){
 const {lines}=await import('./pdfx.js');
 let count=0,lastYield=performance.now();
 for(const n of all('note')){
   if(n.lock||!n.pages)continue;
   for(const [i,p] of n.pages.entries()){
     if(!box.isConnected||count>=25)return;
     if(!p.pdf)continue;
     if(performance.now()-lastYield>12){
       await new Promise(resolve=>setTimeout(resolve,0));
       if(!box.isConnected)return;
       lastYield=performance.now()
     }
     try{
       const hit=(await lines(p)).find(l=>norm(l.s).includes(q));
       if(hit&&box.isConnected){
         if(!count++)box.innerHTML='<h4>PDF içinde</h4>';
         box.insertAdjacentHTML('beforeend',`<div class="row"><button class="rb" data-a="note" data-id="${esc(n.id)}" data-page="${i+1}"><b>${esc(n.title)} · s. ${i+1}</b><small>${esc(hit.s.slice(0,140))}</small></button></div>`)
       }
     }catch{}
   }
 }
 if(box.isConnected&&!count)box.textContent='PDF metinlerinde sonuç yok.'
}

// Her aralık yedi takvim günü. Gelecekteki dozları geçmiş performansa katma.
export function weekSummary(end){
 const start=addD(end,-6),inRange=r=>r.date>=start&&r.date<=end;
 const minutes=type=>all(type).filter(inRange).reduce((sum,r)=>sum+(+r.min||0),0);
 const plan=all('study').filter(inRange);
 let spent=0,missing=0,paid=0,due=0,taken=0,doses=0;
 for(const r of all('exp').filter(inRange)){
  const tl=toTry(r.amount,r.cur);
  if(r.amount==null||tl==null||!Number.isFinite(tl))missing++;
  else spent+=tl
 }
 for(const r of all('pay')){
  for(const d of occ(r.date,r.rep,start,end,r.ex)){
   if(r.stop&&d>=r.stop)continue;
   due++;if(r.paid?.[d])paid++
  }
 }
 const T=today(),time=hm(new Date());
 for(let i=0;i<7;i++){
  const d=addD(start,i);
  for(const x of medDue(d)){
   if(d===T&&x.t>time&&!x.v)continue;
   doses++;if(x.v>0)taken++
  }
 }
 return {start,end,spent,missing,paid,due,taken,doses,exercise:minutes('work'),focus:minutes('focus'),planned:plan.length,done:plan.filter(r=>r.done).length}
}
function weekChart(end,metric){
 const dates=Array.from({length:7},(_,i)=>addD(end,i-6)),values=new Map(dates.map(d=>[d,0]));
 const habits=metric==='habit';
 for(const r of all(metric)){
  if(habits){for(const day of dates)if(r.log?.[day])values.set(day,values.get(day)+1)}
  else if(values.has(r.date))values.set(r.date,values.get(r.date)+Math.max(0,Number(r.min)||0))
 }
 const max=Math.max(1,...values.values());
 return `<div class="trendTabs">${[['focus','Odak'],['work','Spor'],['habit','Alışkanlık']].map(([key,title])=>
  `<button data-metric="${key}" aria-pressed="${key===metric}">${title}</button>`).join('')}</div>
 <div class="trendBars">${dates.map(day=>{
  const n=values.get(day);
  return `<div title="${fmt(day,'g')}"><b>${n||'–'}</b><i style="height:${Math.round(62*n/max)+3}px"></i><small>${GUNK[dow(day)]}</small></div>`
 }).join('')}</div><small>${habits?'Tamamlanan alışkanlıklar':'Günlük süre · dakika'}</small>`
}
function weekBody(end,metric){
 const w=weekSummary(end);
 const rows=[
  ['Harcamalar',conf('maskCash')?'••••':money(w.spent),'exp'],
  ['Ödenen / vadesi gelen',w.paid+' / '+w.due,'pay'],
  ['Alınan / planlanan doz',w.taken+' / '+w.doses,'health'],
  ['Alışkanlık kayıtları',all('habit').reduce((n,r)=>n+Object.keys(r.log||{}).filter(d=>d>=w.start&&d<=end&&r.log[d]).length,0),'habit'],
  ['Egzersiz',w.exercise+' dk','health'],
  ['Odaklanma',w.focus+' dk','focus'],
  ['Tamamlanan çalışma',w.done+' / '+w.planned,'focus']
 ];
 return `<div class="weekHead"><button class="ib" data-week="-7" aria-label="Önceki hafta">${ic('chevron-left')}</button>
 <b>${fmt(w.start,'k')} – ${fmt(end,'k')}</b>
 <button class="ib" data-week="7" aria-label="Sonraki hafta" ${end>=today()?'disabled':''}>${ic('chevron-right')}</button></div>
 <div class="weekChart">${weekChart(end,metric)}</div>
 ${rows.map(([label,value,v])=>`<button class="weekRow" data-a="go" data-v="${v}"><span>${label}</span><b>${value}</b>${ic('chevron-right')}</button>`).join('')}
 ${w.missing?'<small>Kur veya tutar eksik olduğu için '+w.missing+' harcama toplama katılmadı.</small>':''}`
}
function bindWeek(root){
 const panel=$('.weekPanel',root);
 let end=today(),metric="focus";
 const inspect=e=>{
  const bars=e.target.closest('.trendBars');if(!bars)return;
  const box=bars.getBoundingClientRect(),index=Math.max(0,Math.min(6,Math.floor(7*(e.clientX-box.left)/box.width)));
  const item=bars.children[index];
  if(item.classList.contains('inspected'))return;
  bars.querySelector('.inspected')?.classList.remove('inspected');item.classList.add('inspected');
  bars.nextElementSibling.textContent=item.title+' · '+(item.querySelector('b').textContent.replace('–','0'))+(metric==='habit'?' kayıt':' dk')
 };
 panel.onpointerdown=inspect;
 panel.onpointermove=e=>{if(e.buttons||e.pointerType==='mouse')inspect(e)};
 panel.ontoggle=()=>{if(panel.open&&!$('.weekHead',panel))$('.weekContent',panel).innerHTML=weekBody(end,metric)};
 panel.onclick=e=>{
  const choice=e.target.closest('[data-metric]');
  if(choice){
   metric=choice.dataset.metric;
   $('.weekChart',panel).innerHTML=weekChart(end,metric);
   $('[data-metric][aria-pressed=true]',panel).focus({preventScroll:true});return
  }
  const b=e.target.closest('[data-week]');if(!b)return;
  end=addD(end,+b.dataset.week);
  if(end>today())end=today();
  $('.weekContent',panel).innerHTML=weekBody(end,metric);
  const target=$('[data-week="'+b.dataset.week+'"]:enabled',panel)||$('[data-week]',panel);
  target.focus({preventScroll:true})
 }
}

A.brief=()=>{
 const d=today(),tomorrow=addD(d,1),entries=days(d,tomorrow);
 const current=entries[d]||[],next=entries[tomorrow]||[];
 const pending=current.filter(x=>!x.done&&['study','pay','task'].includes(x.k));
 const docs=all('doc').filter(r=>r.date&&r.date<=addD(d,30)).sort((a,b)=>a.date.localeCompare(b.date));
 const habits=all('habit').filter(r=>!r.wd?.length||r.wd.includes(dow(d)));
 const minutes=all('focus').reduce((n,r)=>n+(r.date===d?Number(r.min)||0:0),0);
 const box=sheet('Günün özeti',`<div class="briefTabs"><button data-period="am">Sabah planı</button><button data-period="pm">Akşam özeti</button></div><div class="briefBody"></div>`,{cls:'small'});
 function draw(evening){
  const date=evening?tomorrow:d;
  const items=(evening?next:current).filter(x=>!x.done&&['event','task','pay','study','lesson','exam'].includes(x.k));
  const stats=evening?[[minutes+' dk','Odak'],[habits.filter(r=>r.log?.[d]).length+' / '+habits.length,'Alışkanlık'],[pending.length,'Kalan iş']]:
   [[current.filter(x=>x.k==='event').length,'Etkinlik'],[pending.length,'Bekleyen iş'],[medDue(d).filter(x=>!x.v).length,'Kalan doz']];
  for(const b of box.querySelectorAll('[data-period]'))b.setAttribute('aria-pressed',String((b.dataset.period==='pm')===evening));
  $('.briefBody',box).innerHTML=`<div class="briefStats">${stats.map(([n,t])=>`<div><b>${n}</b><small>${t}</small></div>`).join('')}</div>
   <h4>${evening?'Yarın':'Bugün'} · ${fmt(date,'g')}</h4>
   ${items.slice(0,5).map(x=>`<button class="li" data-agenda="${date}"><small>${esc(x.t||'Tüm gün')}</small><b>${esc(x.r.title||'Kayıt')}</b></button>`).join('')||'<p class="hint">Planlanmış iş yok.</p>'}
   <button class="btn sm" data-agenda="${date}">Günü aç ${ic('chevron-right')}</button>
   ${docs.length?'<h4>Belge süreleri · 30 gün ve gecikenler</h4>'+docs.slice(0,3).map(r=>`<button class="li" data-doc="${esc(r.id)}"><b>${esc(r.title)}</b><small>${r.date<d?'Süresi geçti':fmt(r.date,'k')}</small></button>`).join(''):''}
   <button class="li" data-rhythm>${ic("calendar")} Günüm ve arşiv ${ic("chevron-right")}</button><button class="li" data-log>${ic('clock')} Günün kayıtları ${ic('chevron-right')}</button>`
 }
 box.addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset;if(!k)return;
  if(k.period)return draw(k.period==='pm');
  if(k.agenda){box.close();S.view='cal';S.daily=false;S.sel=S.cur=k.agenda;S.calv='day';render()}
  if(k.doc){box.close();A.editdocu({dataset:{id:k.doc}})}
  if('rhythm' in k){box.close();A.rhythm()}
  if('log' in k){box.close();A.dayLog()}
 });
 draw(new Date().getHours()>=18)
};
