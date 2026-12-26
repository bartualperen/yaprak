import {$,esc,ic,today,addD,addM,diff,fmt,money,norm} from './util.js';
import {all,get,conf,setConf} from './store.js';
import {A,S,render,openDialogs} from './ui.js';
import {days,medDue,occ,payAmt,cardDue} from './when.js';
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
   if(r.stop)continue;
   const dates=occ(r.date,r.rep,m,b,r.ex);
   if(!dates.length)continue;
   let previous=r.rep?occ(r.date,r.rep,addM(m,-14,1),addD(m,-1),r.ex).at(-1):null;
   for(const s of dates){
     const amount=payAmt(r,s),prior=previous&&payAmt(r,previous);
     if(r.kind==='sub')subs+=value(amount,r.cur);
     if(prior!=null&&amount>prior)changes.push(esc(r.title)+' · '+money(prior,r.cur)+' → '+money(amount,r.cur));
     previous=s
   }
 }
 if(current)for(const r of all('pay').filter(r=>r.kind==='card'&&!r.stop)){
   const due=occ(r.date,r.rep,T,addD(T,45),r.ex).find(s=>!r.paid?.[s]),cut=cardDue(r)?.cut;
   if(due)cards.push(esc(r.title)+' · '+money(payAmt(r,due),r.cur)+' · son ödeme '+fmt(due,'k')+(cut&&cut<due?' · kesim '+fmt(cut,'k'):''))
 }
 const budget=conf('butce',0),limit=current&&budget&&!missing?Math.max(0,(budget-expenses)/(1+diff(T,b))):null;
 return `<details class="moneyReport"><summary>Aylık rapor · ${limit==null?'Abonelikler '+money(subs):'Günlük '+money(Math.floor(limit))}</summary>
 <p>Harcama ${money(expenses)} · Abonelik ${money(subs)}</p>
 ${missing?'<p>Eksik kur veya tutar var. Toplamlar eksik olabilir.</p>':''}
 ${limit!=null?'<small>Günlük tutar, bütçeden kayıtlı harcamalar düşülerek kalan günlere bölünür.</small>':''}
 ${cards.map(t=>'<p>'+t+'</p>').join('')}${changes.length?'<h4>Fiyat artışları</h4>'+changes.map(t=>'<p>'+t+'</p>').join(''):''}
 <button class="btn sm" data-a="go" data-v="exp">Harcamalar</button> <button class="btn sm" data-a="butce">Bütçe</button></details>`
}
export function daily(root){
 const d=today(),h=new Date().getHours(),L=days(d,d)[d]||[];
 const exam=all('exam').filter(r=>r.date>d&&!all('study').some(s=>s.exam===r.id)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const checks=L.filter(x=>['task','study','pay'].includes(x.k)).map(x=>x.done);
 for(const r of all("task"))if(Array.isArray(r.log)&&r.log.includes(d)&&r.date!==d)checks.push(true)
 checks.push(...medDue(d).filter(x=>x.v>=0).map(x=>x.v>0));
 const done=checks.filter(Boolean).length;
 root.innerHTML=`<div class="col daily"><div class="hb1"><button class="ib" data-a="backMonth" aria-label="Takvime dön">${ic('chevron-left')}</button><h1>${h<6?'İyi geceler':h<12?'Günaydın':h<18?'İyi günler':'İyi akşamlar'}</h1><button class="ib" data-a="search" aria-label="Ara">${ic('search')}</button></div>
 ${checks.length?`<div class="dailyProgress"><b>Günün ilerlemesi</b><span>${done} / ${checks.length}</span><progress value="${done}" max="${checks.length}"></progress></div>`:''}
 ${dayList(d)}
 ${exam?`<button class="li planHint" data-a="mkplan" data-id="${esc(exam.id)}">${ic('calendar-clock')}<span><b>${esc(exam.title)}</b><small>${diff(d,exam.date)} gün kaldı · Çalışma planı oluştur</small></span>${ic('chevron-right')}</button>`:''}
 <div class="dailyLinks">${[['tasks','Hatırlatıcılar'],['health','Sağlık'],['pay','Ödemeler']].map(([v,t])=>`<button class="btn sm" data-a="go" data-v="${v}">${t}</button>`).join('')}</div>
 ${report(d.slice(0,8)+'01')}</div>`
}
A.backMonth=()=>{S.daily=false;render()};
A.showToday=()=>{S.sel=S.cur=today();S.daily=true;render();$('.daily').scrollTop=0};
A.lessonRead=async el=>{
 const f=all('folder').find(f=>f.lesson===el.dataset.id);
 if(!f)return A.lessonFiles(el);
 const notes=all('note').filter(n=>n.folder===f.id&&!n.in);
 const n=notes.find(n=>n.id===conf('reading:'+f.id))||notes.find(n=>n.pages?.some(p=>p.pdf))||notes[0];
 if(!n)return A.lessonFiles(el);if(!conf('fo')?.end&&!conf('fo')?.rem)setConf('fo',{p:'w',t:f.name});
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
 let count=0;
 for(const n of all('note')){
   if(n.lock||!n.pages)continue;
   for(const [i,p] of n.pages.entries()){
     if(!box.isConnected||count>=25)return;
     if(!p.pdf)continue;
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
