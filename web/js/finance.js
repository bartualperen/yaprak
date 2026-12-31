import {$,esc,ic,today,addD,addM,fmt,money,num,pd,AY} from './util.js';
import {all,get,put,conf} from './store.js';
import {A,sheet,render,sw,toast,val} from './ui.js';
import {occ,recordedPay} from './when.js';
import {toTry} from './lists.js';
import {undoTrash} from './forms.js';

const first=d=>d.slice(0,8)+'01';
const end=m=>addD(addM(m,1,1),-1);
const monthName=m=>AY[pd(m).getMonth()]+' '+m.slice(0,4);
const incomes=(a,b)=>all('income').flatMap(r=>occ(r.date,r.rep,a,b).map(d=>({r,d}))).sort((x,y)=>x.d.localeCompare(y.d));
export function dayIncome(d){
 return incomes(d,d).map(({r})=>`<button class="hln" data-a="income" data-id="${esc(r.id)}">${ic('wallet')}+${money(r.amount)} · ${esc(r.title)}</button>`).join('')
}

// Keep cents until display. Scheduled payments use their due month, including paid ones.
export function forecast(m){
 const b=end(m),rows=incomes(m,b),payments=[];
 let income=0,expenses=0,paid=0,pending=0,missing=0;
 function cents(v,cur){
  const tl=toTry(v,cur);
  if(v==null||!Number.isFinite(tl)){missing++;return 0}
  return Math.round(tl*100)
 }
 for(const {r} of rows)income+=cents(r.amount,'TRY');
 for(const r of all('exp'))if(r.date>=m&&r.date<=b)expenses+=cents(r.amount,r.cur);
 for(const r of all('pay')){
  for(const d of occ(r.date,r.rep,m,b,r.ex)){
   if(r.stop&&d>=r.stop)continue;
   const actual=r.paid?.[d],amount=recordedPay(r,d);
   payments.push({r,d,amount,done:!!actual});
   if(!r.inExpenses){
    const v=cents(amount,r.cur);
    if(actual)paid+=v;else pending+=v
   }
  }
 }
 payments.sort((x,y)=>x.d.localeCompare(y.d));
 const out=expenses+paid+pending;
 return {m,rows,payments,income,expenses,paid,pending,out,net:income-out,missing}
}
const tl=n=>money(n/100);
export const financeButton=m=>`<button class="btn sm" data-a="finance" data-d="${m}">${ic('wallet')} Gelir ve gider</button>`;
function panel(m){
 const months=[-2,-1,0].map(i=>forecast(addM(m,i,1)));
 const x=months[2],max=Math.max(1,...months.flatMap(y=>[y.income,y.out]));
 const line=(name,n)=>`<div class="cashLine"><span>${name}</span><b>${tl(n)}</b></div>`;
 const budget=conf('butce',0);
 return `<div class="cashNav"><button class="ib" data-step="-1" aria-label="Önceki ay">${ic('chevron-left')}</button><button data-step="0">${monthName(m)}</button><button class="ib" data-step="1" aria-label="Sonraki ay">${ic('chevron-right')}</button></div>
 <section class="cashTotal"><small>Tahmini ay sonu bakiyesi</small><strong>${x.missing?'Hesaplanamadı':tl(x.net)}</strong>
 ${line('Gelir',x.income)}${line('Harcama',x.expenses)}${line('Ödenen',x.paid)}${line('Ödenecek',x.pending)}</section>
 <p class="hint">Gelirden harcamalar ve bu ayın ödemeleri düşülür. Harcamalara dahil işaretlediğin ödemeler tekrar düşülmez.</p>
 ${budget?line('Harcama bütçesi',Math.round(budget*100)):''}
 <div class="cashActions"><button class="btn pri" data-income="">Gelir ekle</button><button class="btn" data-cost>Harcama ekle</button><button class="btn" data-budget>Bütçe</button></div>
 ${x.rows.map(({r,d})=>`<button class="cashLine" data-income="${esc(r.id)}"><span>${fmt(d,'k')} · ${esc(r.title)}${r.rep?' · Aylık':''}</span><b>+${money(r.amount)}</b></button>`).join('')}
 <h4>Son üç ay</h4>
 ${months.map(y=>`<section class="cashBars"><b>${monthName(y.m)}</b>
 ${line('Gelir',y.income)}<i style="width:${100*y.income/max}%"></i>
 ${line('Gider',y.out)}<i style="width:${100*y.out/max}%"></i>
 ${y.missing?'<small>Eksik kur veya tutar var. Toplamlar eksik.</small>':''}</section>`).join('')}
 ${cashCalendar(m)}<h4>Ödeme planı</h4>
 ${x.payments.map(({r,d,amount,done})=>{
  let label=done?'Ödendi':d<today()?'Gecikti':'Bekliyor';
  if(r.kind==='sub')label+=' · Abonelik';
  if(r.kind==='loan'&&r.rep?.count)label+=' · '+occ(r.date,r.rep,r.date,d).length+'/'+r.rep.count+' taksit';
  return `<button class="cashLine" data-payment="${esc(r.id)}" data-date="${d}"><span>${fmt(d,'k')} · ${esc(r.title)}<small>${label}${r.inExpenses?' · Harcamalara dahil':''}</small></span><b>${money(amount,r.cur)||'Tutar gir'}</b></button>`
 }).join('')||'<p class="hint">Bu ay ödeme yok.</p>'}`
}
A.finance=el=>{
 let m=first(el?.dataset?.d||today());
 const box=sheet('Gelir ve gider','<div class="cash"></div>'),root=$('.cash',box);
 root.innerHTML=panel(m);
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset;
  if('step' in a){m=+a.step?addM(m,+a.step,1):first(today());root.innerHTML=panel(m);return}
  box.close();
  const d=m===first(today())?today():m;
  if('income' in a)incomeForm(get(a.income),d);
  if('cost' in a)A._op.exp({date:d});
  if('budget' in a)A.butce();
  if(a.payment)A.open({dataset:{k:'pay',id:a.payment,s:a.date}})
 }
};
A.income=el=>incomeForm(get(el.dataset.id));
function incomeForm(r,d=today()){
 const box=sheet(r?'Geliri düzenle':'Gelir ekle',`
 <label class="f"><span>Kaynak</span><input name="title" placeholder="Maaş, burs, ek gelir" maxlength="120" value="${esc(r?.title||'')}"></label>
 <label class="f"><span>Tutar (₺)</span><input name="amount" inputmode="decimal" placeholder="0,00" value="${esc(r?.amount??'')}"></label>
 <label class="f"><span>İlk tarih</span><input name="date" type="date" value="${esc(r?.date||d)}"></label>
 ${sw('monthly',!!r?.rep,'Her ay tekrarla')}
 <label class="f" data-end><span>Son tarih (isteğe bağlı)</span><input name="until" type="date" value="${esc(r?.rep?.until||'')}"></label>
 ${r?.rep?'<p class="hint">Düzenleme ve silme tüm seriyi etkiler. Geçmişi korumak için son tarih gir.</p>':''}`,
 {cls:'small',foot:`${r?'<button class="btn" data-remove>Sil</button>':''}<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>`});
 const toggle=()=>{$('[data-end]',box).hidden=!val(box,'monthly')};
 $('[name=monthly]',box).onchange=toggle;toggle();
 if(r)$('[data-remove]',box).onclick=()=>{box.close();undoTrash(r.id,r.title);render()};
 $('[data-ok]',box).onclick=()=>{
  const text=val(box,'amount'),amount=num(text),date=val(box,'date'),until=val(box,'until'),monthly=val(box,'monthly');
  if(!/^(?:\d+([.,]\d{1,2})?|\d{1,3}(\.\d{3})+(,\d{1,2})?)$/.test(text)||!(amount>0)||!Number.isSafeInteger(Math.round(amount*100)))return toast('Geçerli bir tutar gir.');
  if(!date||monthly&&until&&until<date)return toast('Gelir tarihlerini kontrol et.');
  put({...r,type:'income',title:val(box,'title')||'Gelir',date,amount,rep:monthly?{f:'m',i:1,until:until||null}:null});
  box.close();render();toast('Gelir kaydedildi')
 }
}

// Project net movement from the first day of the selected month, not a bank balance.
export function dailyCash(month){
 const x=forecast(month),last=end(month),map=new Map();
 const add=(d,value)=>map.set(d,(map.get(d)||0)+Math.round(value*100));
 if(x.missing)return [];
 for(const {d,r} of x.rows)add(d,r.amount);
 for(const r of all('exp'))if(r.date>=month&&r.date<=last)add(r.date,-toTry(r.amount,r.cur));
 for(const {r,d,amount} of x.payments)if(!r.inExpenses)add(d,-toTry(amount,r.cur));
 let balance=0;
 const rows=[];
 for(let day=month;day<=last;day=addD(day,1)){
  const change=map.get(day)||0;balance+=change;
  rows.push({day,change,balance})
 }
 return rows
}
function cashCalendar(m){
 const list=dailyCash(m);
 return `<details class="cashCalendar"><summary>Günlük nakit akışı</summary><p class="hint">Ay başından itibaren biriken net değişim. Önceki ay bakiyesi dahil değildir.</p>
 ${list.map(({day,change,balance})=>`<div class="cashLine"><span>${fmt(day,'k')}<small>${change>0?'+':''}${tl(change)}</small></span><b>${tl(balance)}</b></div>`).join('')||'Tutar veya kur eksik.'}</details>`
}
