import {$,esc,fmt,today,ds,addD,addM,diff,dow,AYK,hm,ic,norm} from './util.js';
import {A,S,sheet,render} from './ui.js';
import {all,get} from './store.js';
import {calendarDays,visible} from './spaces.js';
import {medDue} from './when.js';

const dateOf=r=>r.date||(r.created?ds(new Date(r.created)):'');
export function lastStock(r,start=today()){
 if(r.stock==null||!r.times?.length)return null;
 let amount=+r.stock;
 if(amount<=0)return start;
 for(let i=0;i<366;i++){
  const d=addD(start,i);
  if(r.until&&r.until<d||r.stop&&r.stop<=d)break;
  for(const x of medDue(d,r))if(!x.v){
   amount-=r.per||1;
   if(amount<(r.per||1))return d
  }
 }
 return null
}
export function activity(year){
 const days=new Map();
 function count(d){
  if(d?.startsWith(year+'-'))days.set(d,(days.get(d)||0)+1)
 }
 for(const type of ['note','focus','work','study','trip','event','task'])
  for(const r of visible(type))if(!r.lock&&!r.in)count(dateOf(r));
 for(const r of all('habit'))for(const d in r.log)if(r.log[d])count(d);
 return days
}
const labels={note:'Not',event:'Etkinlik',trip:'Seyahat',task:'Görev',study:'Çalışma',focus:'Odak',work:'Spor'};
function anniversary(d){
 const rows=[];
 for(const type of ['note','event','trip'])for(const r of visible(type)){
  const when=dateOf(r);
  if(!r.lock&&!r.in&&when&&when.slice(5)===d.slice(5)&&when.slice(0,4)<d.slice(0,4))rows.push({r,when})
 }
 return rows.sort((a,b)=>b.when.localeCompare(a.when)).slice(0,8)
}
function timeline(d){
 const rows=(calendarDays(d,d)[d]||[]).filter(x=>x.k!=='med'&&!x.r.lock).map(x=>[x.t||'',x.r.title||labels[x.k],x.done]);
 for(const x of medDue(d))rows.push([x.t,x.r.title,x.v>0]);
 for(const type of ['meal','work','focus','exp'])for(const r of all(type))if(r.date===d)rows.push([r.time||(r.created?hm(new Date(r.created)):''),r.title||labels[type],true]);
 return rows.sort(([a],[b])=>a.localeCompare(b))
}
A.rhythm=()=>{
 const d=today(),year=+d.slice(0,4);
 let y=year;
 const box=sheet('Günüm',`<div class="rhythm"><div class="rhTabs">${['Akış','Anılar','Yıl','Sınav','Stok','Arşiv'].map((t,i)=>`<button data-rh="${i}">${t}</button>`).join('')}</div><div class="rhBody"></div></div>`);
 const body=$('.rhBody',box);
 const row=(r,info,action)=>`<button class="li" data-ract="${action}" data-id="${esc(r.id)}"><span><b>${esc(r.title||'Başlıksız')}</b><small>${esc(info)}</small></span>${ic('chevron-right')}</button>`;
 function draw(i){
  box.querySelectorAll('[data-rh]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.rh===i)));
  let html='';
  if(i===0){
   const list=timeline(d);
   html=`<h4>${fmt(d,'g')}</h4>`+(list.map(([t,title,done])=>`<div class="rhLine"><time>${esc(t||'Tüm gün')}</time><i class="${done?'done':''}"></i><span>${esc(title||'Kayıt')}</span></div>`).join('')||'<p>Bugün için kayıt yok.</p>')
  }
  if(i===1)html=anniversary(d).map(({r,when})=>row(r,labels[r.type]+' · '+fmt(when,'g'),'memory')).join('')||'<p>Geçmiş yıllarda bugün için kaydın yok.</p>';
  if(i===2){
   const map=activity(y);
   html=`<div class="weekHead"><button class="ib" data-year="-1" aria-label="Önceki yıl">${ic('chevron-left')}</button><b>${y} · ${map.size} kayıtlı gün</b><button class="ib" data-year="1" aria-label="Sonraki yıl" ${y>=year?'disabled':''}>${ic('chevron-right')}</button></div><div class="rhYear">${AYK.map((month,m)=>{
    const start=addM(y+'-01-01',m),len=diff(start,addM(start,1));
    const buttons=Array.from({length:len},(_,j)=>{
     const day=addD(start,j),n=map.get(day)||0;
     return `<button style="--n:${n?Math.min(100,30+n*18):7}%;${j?'':'grid-column:'+((dow(day)+6)%7+1)}" data-rday="${day}" aria-label="${fmt(day,'g')} · ${n} kayıt" title="${fmt(day,'g')} · ${n} kayıt"></button>`
    }).join('');
    return `<section><strong>${month}</strong><div>${buttons}</div></section>`
   }).join('')}</div><p class="hint">Her kare bir gün. Koyu karelerde daha çok kayıt var. Takvimde açmak için bir gün seç.</p>`
  }
  if(i===3)html=visible('exam').filter(x=>x.date>=d).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>{
   const n=(r.topics||[]).filter(t=>!t.d).length,left=diff(d,r.date);
   const planned=all('study').some(s=>s.exam===r.id&&!s.done);
   return row(r,(left?left+' gün':'Bugün')+' · '+n+' konu kaldı'+(planned?' · Planı aç':left&&n?' · Günde '+Math.ceil(n/left)+' konu · Planla':''),planned?'schedule':left&&n?'mkplan':'editexam')
  }).join('')||'<button class="btn" data-ract="newexam">Sınav ekle</button>';
  if(i===4)html='<p class="hint">Kayıtlı saatlere göre tahmini tükenme günü. Uyarı ayarlarını görmek için ilaca dokun.</p>'+ (all('med').filter(r=>r.stock!=null&&(!r.stop||r.stop>d)).map(r=>{
   const day=lastStock(r,d);return row(r,r.stock+' adet · '+(day?fmt(day,'g'):'Bir yıl içinde tükenme görünmüyor'),'editmed')
  }).join('')||'<p>Stok takibi yapılan ilaç yok.</p>');
  if(i===5){
   html='<input type="search" class="ti" placeholder="Belge, fiş veya dosya ara" aria-label="Arşivde ara"><div class="archiveRows"></div>';
  }
  body.innerHTML=html;
  if(i===5){
   const records=[...all('doc'),...all('exp').filter(r=>r.files?.length),...visible('note').filter(r=>!r.lock&&!r.in&&(r.file||r.pages?.some(p=>p.pdf)))].sort((a,b)=>dateOf(b).localeCompare(dateOf(a)));
   const input=$('input',body);
   input.oninput=()=>{
    const query=norm(input.value);
    $('.archiveRows',body).innerHTML=records.filter(r=>norm([r.title,r.owner,...(r.files||[]).map(f=>get(f)?.name)].join(' ')).includes(query)).slice(0,80).map(r=>row(r,({doc:'Belge',exp:'Fiş',note:'Dosya'})[r.type]+' · '+dateOf(r),'memory')).join('')||'<p>Belge bulunamadı.</p>'
   };input.oninput()
  }
 }
 box.addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset;if(!k)return;
  if(k.rh!=null)return draw(+k.rh);
  if(k.year){y=Math.max(1900,Math.min(year,y+(+k.year)));return draw(2)}
  if(k.rday){box.close();S.daily=false;S.view='cal';S.cur=S.sel=k.rday;S.calv='day';return render()}
  if(!k.ract)return;
  box.close();
  if(k.ract==='schedule'){S.ft='plan';return A.go({dataset:{v:'focus'}})}
  if(k.ract==='memory'){
   const r=get(k.id);if(!r)return;
   if(r.type==='note')return A.note({dataset:k});
   if(r.type==='doc')return A.editdocu({dataset:k});
   if(r.type==='exp')return A.editexp({dataset:k});
   return A.open({dataset:{id:r.id,k:r.type,s:r.date}})
  }
  A[k.ract]({dataset:k})
 });
 draw(0)
}
