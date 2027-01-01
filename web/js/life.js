import {$,ic,esc,today,addD,diff,pd,fmt,money,num,GUNK,dow} from './util.js';
import {A,S,render,sheet,toast,val,ask,seg} from './ui.js';
import {all,get,put,patch,conf,setConf} from './store.js';
import {forecast} from './finance.js';
import {toTry} from './lists.js';
import {undoTrash} from './forms.js';

const tl=cents=>money(cents/100);
const week=end=>Array.from({length:7},(_,i)=>addD(end,i-6));
const art=name=>`<img class="lifeObject" alt="" draggable="false" src="art/${name}.svg">`;
const label=t=>`<span class="lifeLabel">${t} ${ic('arrow-up-right')}</span>`;
function spending(days){
 const sums=new Map(days.map(date=>[date,0]));
 for(const r of all('exp')){
  if(!sums.has(r.date)||sums.get(r.date)===null)continue;
  const amount=toTry(r.amount,r.cur);
  sums.set(r.date,Number.isFinite(amount)?sums.get(r.date)+Math.round(100*amount):null)
 }
 return days.map(d=>sums.get(d))
}
function spark(values){
 const top=Math.max(1,...values.filter(Number.isFinite));
 return '<span class="lifeSpark" aria-hidden="true">'+values.map(n=>`<i style="height:${n==null?0:Math.max(7,n/top*100)}%"></i>`).join('')+'</span>'
}
const recentGoals=()=>all('saving').slice().sort((a,b)=>b.created-a.created);
const moves=id=>all('deposit').filter(t=>t.in===id).sort((a,b)=>b.created-a.created);
const saved=id=>moves(id).reduce((n,r)=>n+r.cents,0);
const goalNow=()=>recentGoals().find(g=>g.id===conf('pinnedSaving'))||recentGoals()[0];
const percent=(sum,total)=>Math.min(100,Math.max(0,Math.floor(100*sum/total)));
export function lifeCards(){
 const d=today(),m=d.slice(0,8)+'01',cash=forecast(m),values=spending(week(d)),amount=values.at(-1);
 const goal=goalNow(),balance=goal?saved(goal.id):0;
 const meals=all('meal').filter(r=>r.date===d),kcal=Math.round(meals.reduce((sum,r)=>sum+r.k,0));
 const sessions=all('work').filter(r=>r.date===d);
 const load=sessions.reduce((n,w)=>n+volume(w),0);
 // Gelir girilmediyse bakiye anlamsız: kart gideri gösterir
 const spendOnly=!cash.income;
 const hide=conf('maskCash',false),show=n=>hide?'••••':tl(n);
 return `<section class="lifeCards" aria-label="Günlük kartlar">
  <div class="lifeTile mint">
   <button class="walletOpen" data-a="finance" data-d="${m}">
    <span class="lifeLabel">${spendOnly?'Bu ay gider':'Ay sonu tahmini'}</span><b>${show(spendOnly?cash.out:cash.net)}</b>${cash.missing?`<small class="lifeNote">${cash.missing} kaydın tutarı veya kuru eksik</small>`:''}
    ${art('wallet')}
    <span class="lifeTotals"><span>Gelir<strong>${spendOnly?'Ekle':show(cash.income)}</strong></span>${spendOnly?`<span>Ödenecek<strong>${show(cash.pending)}</strong></span>`:`<span>Gider ve ödemeler<strong>${show(cash.out)}</strong></span>`}</span>
   </button>
   <button class="lifeHide" data-a="maskCash" aria-label="${hide?'Kart tutarlarını göster':'Kart tutarlarını gizle'}" aria-pressed="${hide}">${ic('eye')}</button>
  </div>
  <button class="lifeTile sky" data-a="spendWeek">${label('Harcama')}<b>${amount==null?'Eksik kur':show(amount)}</b><small>Bugün</small>${spark(values)}</button>
  <button class="lifeTile apricot" data-a="savings">${label('Birikim')}<b>${goal?show(balance):'Hedef ekle'}</b><small>${goal?esc(goal.title):'İlk adımı at'}</small>${art('savings')}${goal?'<em>%'+percent(balance,goal.target)+'</em>':''}</button>
  <button class="lifeTile lilac" data-a="quickLift">${label('Antrenman')}<b>${load?load.toLocaleString('tr-TR')+' kg':sessions.reduce((n,r)=>n+r.min,0)+' dk'}</b><small>${load?'Toplam yük':'Bugün'}</small>${art('weight')}</button>
  <button class="lifeTile blush" data-a="quickShake">${label('Beslenme')}<b>${kcal.toLocaleString('tr-TR')} kcal</b><small>Bugün</small>${art('shake')}</button>
 </section>`
}
export const volume=w=>(w.sets||[]).reduce((total,s)=>total+(s.kg||0)*(s.r||0)*(s.s||0),0);
A.maskCash=()=>{setConf('maskCash',!conf('maskCash',false));render()};
A.spendWeek=()=>{
 let end=today(),day=end;
 const box=sheet('Günlük harcama','<div class="spend"></div>',{cls:'small spendSheet',foot:'<button class="btn" data-all>Harcamalar</button><button class="btn pri" data-add>Harcama ekle</button>'});
 function draw(){
  const days=week(end),values=spending(days),amount=values[days.indexOf(day)];
  const top=Math.max(...values.filter(Number.isFinite),1);
  const rows=all('exp').filter(r=>r.date===day);
  $('.spend',box).innerHTML=`<section class="lifeTile sky">
    <span>${fmt(day,'g')}</span><b>${amount==null?'Eksik döviz kuru':tl(amount)}</b>
    <div class="weekBars">${days.map((d,i)=>`<button data-day="${d}" aria-pressed="${d===day}" aria-label="${fmt(d,'k')} · ${values[i]==null?'Eksik kur':tl(values[i])}"><span><i style="height:${values[i]==null?0:Math.max(3,100*values[i]/top)}%"></i></span>${GUNK[dow(d)]}<strong>${pd(d).getDate()}</strong></button>`).join('')}</div>
    <div class="lifeRow"><button class="ib" aria-label="Önceki hafta" data-step="-7">${ic('chevron-left')}</button>${fmt(days[0],'k')} – ${fmt(end,'k')}<button class="ib" aria-label="Sonraki hafta" data-step="7" ${end>=today()?'disabled':''}>${ic('chevron-right')}</button></div>
   </section>
   ${rows.map(r=>`<button class="lifeLine" data-edit="${esc(r.id)}"><span>${esc(r.title||'Harcama')}</span><b>${money(r.amount,r.cur)}</b></button>`).join('')||'<p class="hint">Bu gün için harcama yok.</p>'}`
 }
 draw();
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const k=b.dataset;
  if(k.day){day=k.day;draw();$('[aria-pressed=true]',box).focus({preventScroll:true})}
  if(k.step){day=addD(day,+k.step);end=addD(end,+k.step);draw()}
  if('add' in k){box.close();A._op.exp({date:day})}
  if('all' in k){box.close();S.em=day.slice(0,8)+'01';A.go({dataset:{v:'exp'}})}
  if(k.edit){box.close();A.editexp({dataset:{id:k.edit}})}
 })
};
const cents=s=>/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/.test(s.trim())?Math.round(num(s)*100):0;
function goalForm(g){
 const box=sheet(g?'Hedefi düzenle':'Birikim hedefi',`
 <label class="f"><span>Hedef</span><input name="title" maxlength="60" value="${esc(g?.title||'')}" placeholder="Örn. Yaz tatili" autofocus></label>
 <label class="f"><span>Hedef tutar (₺)</span><input name="target" inputmode="decimal" value="${g?String(g.target/100).replace('.',','):''}" placeholder="15.000"></label>
 <label class="f"><span>Hedef tarihi · isteğe bağlı</span><input type="date" name="goalDate" value="${esc(g?.goalDate||'')}"></label>`,
 {cls:'small',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
 $('[data-ok]',box).onclick=()=>{
  const title=val(box,'title'),target=cents(val(box,'target'));
  if(!title||!Number.isSafeInteger(target)||target<1)return toast('Hedef adı ve geçerli bir tutar gir.');
  const goalDate=val(box,'goalDate');
  const r=g?patch(g.id,{title,target,goalDate}):put({type:'saving',title,target,goalDate});
  setConf('pinnedSaving',r.id);box.close();A.savings()
 }
}
function savingPlan(g,total,history){
 if(!g.goalDate||!/^\d{4}-\d{2}-\d{2}$/.test(g.goalDate)||total>=g.target)return '';
 const days=diff(today(),g.goalDate)+1;
 if(days<1)return '<p class="hint">Hedef tarihi geçti. Düzenle ile yeni bir tarih seçebilirsin.</p>';
 const date=today(),paid=history.reduce((s,m)=>m.date===date?s+m.cents:s,0);
 const remaining=g.target-total;
 const due=Math.ceil((remaining+Math.max(paid,0))/days)-Math.max(paid,0);
 const daily=due>0?due:Math.ceil(remaining/(days-1));
 return `<div class="savingPlan"><div><small>${fmt(g.goalDate,'g')} · ${days} gün</small><strong>${due>0?"Bugün":"Yarından itibaren günlük"} ${tl(daily)}</strong></div>
 ${due>0?`<button class="btn sm" data-fill="${daily}">Tutarı gir</button>`:'<small>Bugünkü pay tamamlandı</small>'}</div>`
}
A.savings=()=>{
 const list=recentGoals();if(!list.length)return goalForm();
 let g=goalNow();
 const box=sheet('Birikimler','<div class="fund"></div>',{cls:'small',head:'<button class="ib" data-create aria-label="Yeni hedef">'+ic('plus')+'</button>'});
 function draw(){
  const history=moves(g.id),total=history.reduce((n,r)=>n+r.cents,0),ratio=percent(total,g.target);
  $('.fund',box).innerHTML=`${list.length>1?`<label class="f"><span>Gösterilen hedef</span><select name="goal">${list.map(x=>`<option value="${esc(x.id)}" ${x===g?'selected':''}>${esc(x.title)}</option>`).join('')}</select></label>`:''}
   <section class="lifeTile apricot">${art('savings')}<div class="fundName">${esc(g.title)}</div>
   <b>${tl(total)}</b><small>${ratio===100?'Hedefe ulaştın':tl(g.target-total)+' kaldı'}</small>
   <div class="fundSegments" aria-label="Yüzde ${ratio}">${Array.from({length:20},(_,i)=>`<i style="--fill:${Math.max(0,Math.min(100,ratio*20-i*100))}%"></i>`).join('')}</div>
   <div class="lifeRow"><strong>%${ratio}</strong><span>Hedef ${tl(g.target)}</span></div></section>
   ${savingPlan(g,total,history)}
   <p class="hint">Bu kayıtlar gelir ve gider toplamlarını değiştirmez.</p>
   ${seg('direction','in',[['in','Para ekle'],['out','Para çek']])}
   <div class="lifeRow"><input name="amount" aria-label="Tutar" inputmode="decimal" placeholder="Tutar (₺)"><button class="btn pri" data-contribute>Kaydet</button></div>
   ${history.map(r=>`<div class="lifeLine"><span>${fmt(r.date,'k')}</span><b>${r.cents>0?'+':''}${tl(r.cents)}</b><button class="ib" aria-label="İşlemi kaldır" data-remove="${esc(r.id)}">${ic('trash-2')}</button></div>`).join('')}
   <div class="lifeRow"><button class="btn" data-change>Düzenle</button><button class="btn danger" data-drop>Hedefi sil</button></div>`
 }
 draw();
 box.addEventListener('change',e=>{
  if(e.target.name==='goal'){g=list.find(x=>x.id===e.target.value);setConf('pinnedSaving',g.id);draw();render()}
 });
 box.addEventListener('click',async e=>{
  const k=e.target.closest('button')?.dataset;if(!k)return;
  if('create' in k||'change' in k){box.close();goalForm('change' in k?g:null)}
  if('drop' in k&&await ask('Hedefi sil',g.title+' çöp kutusuna taşınacak.','Sil',true)){box.close();undoTrash(g.id,g.title)}
  if(k.remove){
   const r=get(k.remove);if(!r||r.trash)return;
   if(saved(g.id)<r.cents)return toast('Bu işlem kaldırılırsa birikim eksiye düşer.');
   box.close();undoTrash(r.id,r.title)
  }
  if(k.fill){
   $('.fund .seg label:first-child',box).click();
   const input=$('[name=amount]',box);
   input.value=(Number(k.fill)/100).toFixed(2).replace('.',',');input.focus();return
  }
  if('contribute' in k){
   const amount=cents(val(box,'amount'))*(val(box,'direction')==='out'?-1:1);
   if(!Number.isSafeInteger(amount)||!amount)return toast('Geçerli bir tutar gir.');
   if(!get(g.id)||get(g.id).trash)return toast('Hedef artık yok.');
   if(!Number.isSafeInteger(saved(g.id)+amount))return toast('Tutar çok büyük.');
   if(saved(g.id)+amount<0)return toast('Birikiminden fazla çekemezsin.');
   put({type:'deposit',in:g.id,title:g.title,date:today(),cents:amount});draw()
  }
 })
};
