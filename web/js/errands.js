import {$,esc,ic,today,ds,hm,fmt,money,num,addD,addM,diff} from './util.js';
import {all,put,patch} from './store.js';
import {A,sheet,ask,toast,render} from './ui.js';
import {visible} from './spaces.js';
import {occ,recordedPay} from './when.js';
import {toTry} from './lists.js';
import {undoTrash} from './forms.js';

const basket=()=>all('grocery').filter(r=>!r.receipt);
const sum=rows=>rows.reduce((s,r)=>s+r.cents*r.qty,0);
const price=n=>money(n/100);
const groups=['Gıda','Ev','Kişisel bakım','Diğer'];
const remaining=(d,date)=>d===date?'Bugün':diff(d,date)+' gün kaldı';
function renewals(d){
 const end=addD(addM(d,12),-1);
 return all('pay').filter(r=>r.kind==='sub').flatMap(r=>{
  const dates=occ(r.date,r.rep,d,end,r.ex).filter(s=>!r.stop||s<r.stop);
  if(!dates.length)return [];
  let cents=0,missing=false;
  for(const s of dates){
   const v=recordedPay(r,s),tl=v==null?null:toTry(v,r.cur);
   if(Number.isFinite(tl))cents+=Math.round(tl*100);
   else missing=true
  }
  return [{r,date:dates.find(s=>!r.paid?.[s]),cents,missing}]
 }).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
}
export function errands(d){
 const items=basket(),subs=renewals(d),next=subs[0]?.date;
 const counts=visible('event').filter(r=>r.count).map(r=>({r,date:occ(r.date,r.rep,d,addD(d,3700),r.ex)[0]}))
  .filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date));
 const link=(a,icon,title,detail)=>`<button data-a="${a}">${ic(icon)}<span>${title}<small>${esc(detail)}</small></span></button>`;
 return `<div class="errands">
 ${link('basket','shopping-cart','Alışveriş',items.length?items.filter(r=>r.checked).length+' / '+items.length+' · '+price(sum(items)):'Ürün ekle')}
 ${link('renewals','calendar-clock','Abonelikler',next?subs[0].r.title+' · '+remaining(d,next):'12 aylık plan')}
 ${link('dayLog','clock','Gün akışı','Bugünkü kayıtlar')}
 ${link('rhythm','calendar','Günüm',new Date().getHours()<12?'Plan ve sınavlar':'Anılar ve arşiv')}
 </div>${counts.length?`<details class="countPanel"><summary>Geri sayımlar · ${esc(counts[0].r.title)} · ${remaining(d,counts[0].date)}</summary>${counts.map(({r,date})=>`<button class="li" data-a="open" data-k="event" data-id="${esc(r.id)}" data-s="${date}">${esc(r.title)} · ${fmt(date,'k')} · ${remaining(d,date)}</button>`).join('')}</details>`:''}`
}
A.renewals=()=>{
 const rows=renewals(today());
 const box=sheet('Abonelikler',`<h4>Önümüzdeki 12 ay · ${price(sum(rows))}</h4>
 ${rows.some(r=>r.missing)?'<p>Tutarı veya kuru eksik ödemeler toplama dahil değil.</p>':''}
 ${rows.map(({r,date,cents})=>`<button class="li" data-sub="${esc(r.id)}" data-date="${date||''}"><span>${esc(r.title)}<small>${date?fmt(date,'k'):'Ödendi'}</small></span><b>${price(cents)}</b></button>`).join('')||'<p>Ödemeler bölümünden abonelik ekleyebilirsin.</p>'}
 <button class="btn" data-pay>Ödemelere git</button>`);
 box.onclick=e=>{
  const b=e.target.closest('[data-sub],[data-pay]');
  if(!b)return;
  box.close();
  if(b.dataset.sub&&b.dataset.date)A.open({dataset:{k:'pay',id:b.dataset.sub,s:b.dataset.date}});
  else A.go({dataset:{v:'pay'}})
 }
};
A.dayLog=()=>{
 const d=today(),rows=[];
 for(const [type,label] of Object.entries({meal:'Öğün',exp:'Harcama',note:'Not',deposit:'Birikim',focus:'Odak',event:'Etkinlik',task:'Görev'})){
  for(const r of visible(type)){
   if(r.lock||!r.created||ds(new Date(r.created))!==d)continue;
   rows.push({at:r.created,label,title:r.title||label})
  }
 }
 sheet('Gün akışı','<p>Bugün eklenen kayıtlar · Kayıt saatine göre</p>'+ (rows.sort((a,b)=>a.at-b.at).map(r=>`<div class="li"><b>${hm(r.at)}</b><span>${esc(r.title)}<small>${r.label}</small></span></div>`).join('')||'<p>Henüz kayıt yok.</p>'))
};
A.basket=()=>{
 const box=sheet('Alışveriş listesi',`<form class="basket">
 <input name="product" aria-label="Ürün" placeholder="Ürün adı" maxlength="100" required>
 <select name="group" aria-label="Kategori">${groups.map(g=>'<option>'+g+'</option>').join('')}</select>
 <input name="qty" type="number" aria-label="Adet" min="1" max="999" value="1" required>
 <input name="price" aria-label="Birim fiyat" placeholder="Birim fiyat ₺" inputmode="decimal">
 <button class="btn pri">Ekle</button></form><div class="frequent"></div><div class="basketRows"></div>`,{foot:'<button class="btn pri" data-transfer></button>'});
 const form=$('.basket',box),list=$('.basketRows',box),btn=$('[data-transfer]',box);
 function draw(){
  const items=basket(),checked=items.filter(r=>r.checked);
  const normalize=s=>s.trim().toLocaleLowerCase('tr-TR');
  const used=new Set(items.map(r=>normalize(r.title))),past=new Map();
  for(const r of all('grocery')){
   if(!r.receipt)continue;
   const key=normalize(r.title);if(used.has(key))continue;
   const old=past.get(key);
   past.set(key,{r:old&&old.r.updated>r.updated?old.r:r,n:(old?.n||0)+1})
  }
  const picks=[...past.values()].sort((a,b)=>b.n-a.n||b.r.updated-a.r.updated).slice(0,6);
  const frequent=$('.frequent',box);
  frequent.innerHTML=picks.map(({r},i)=>`<button class="btn sm" data-again="${i}">+ ${esc(r.title)}</button>`).join('');
  frequent.onclick=e=>{
   const r=picks[e.target.closest('button')?.dataset.again]?.r;
   if(!r)return;
   reset();Object.assign(form.elements.product,{value:r.title});form.elements.group.value=r.group;
   form.elements.price.value=r.cents?String(r.cents/100).replace('.',','):'';form.elements.qty.focus()
  };
  list.innerHTML=groups.map(g=>{
   const rows=items.filter(r=>r.group===g);
   return rows.length?`<h4>${g}</h4>`+rows.map(r=>`<div class="basketLine" data-item="${esc(r.id)}"><input type="checkbox" aria-label="Alındı" ${r.checked?'checked':''}><button data-edit>${esc(r.title)}<small>${r.qty} adet · ${r.cents?price(sum([r])):'Fiyat gir'}</small></button><button class="ib" data-remove aria-label="Sil">${ic('trash-2')}</button></div>`).join(''):''
  }).join('')+`<h4>Liste toplamı · ${price(sum(items))}</h4>`;
  btn.disabled=!checked.length;
  btn.textContent='Harcamalara aktar · '+price(sum(checked));
  render()
 }
 function reset(){form.reset();delete form.dataset.id;$('button',form).textContent='Ekle'}
 form.onsubmit=e=>{
  e.preventDefault();
  const data=Object.fromEntries(new FormData(form)),title=data.product.trim(),raw=data.price.trim();
  if(!title)return toast('Ürün adı gir.');
  if(raw&&!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/.test(raw))return toast('Fiyatı kontrol et.');
  const fields={title,qty:+data.qty,group:data.group,cents:Math.round(num(raw)*100)};
  if(fields.cents>1e10)return toast('Fiyatı kontrol et.');
  const id=form.dataset.id;
  if(!id)put({type:'grocery',...fields});
  else if(basket().some(r=>r.id===id))patch(id,fields);
  reset();draw();form.elements.product.focus()
 };
 list.onclick=e=>{
  const id=e.target.closest('[data-item]')?.dataset.item,r=basket().find(x=>x.id===id);
  if(!r)return;
  if(e.target.closest('[data-edit]')){
   form.dataset.id=id;
   for(const [k,v] of Object.entries({product:r.title,qty:r.qty,price:r.cents/100||'',group:r.group}))form.elements[k].value=v;
   $('button',form).textContent='Kaydet';form.elements.product.focus();return
  }
  if(e.target.closest('[data-remove]')){
   if(form.dataset.id===id)reset();
   undoTrash(id,r.title)
  }else if(e.target.matches('input'))patch(id,{checked:e.target.checked});
  else return;
  draw()
 };
 const selected=()=>basket().filter(r=>r.checked);
 btn.onclick=async()=>{
  const rows=selected(),total=sum(rows);
  if(!rows.length)return;
  if(form.dataset.id||form.elements.product.value.trim())return toast('Önce ürünü kaydet.');
  if(rows.some(r=>!r.cents))return toast('Fiyatı eksik ürüne dokunup fiyat gir.');
  const snapshot=JSON.stringify(rows);
  if(!await ask('Alışverişi tamamla',rows.length+' ürün için '+price(total)+' harcama kaydedilsin mi?','Aktar'))return;
  if(snapshot!==JSON.stringify(selected())){draw();return toast('Liste değişti. Tekrar kontrol et.')}
  const receipt=put({type:'exp',date:today(),time:hm(Date.now()),cat:'market',cur:'TRY',files:[],title:'Alışveriş',amount:total/100,notes:rows.map(r=>r.qty+' × '+r.title+' · '+price(sum([r]))).join('\n')});
  for(const r of rows)patch(r.id,{receipt:receipt.id});
  draw();toast('Harcama kaydedildi.')
 };
 draw()
};
