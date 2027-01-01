import {gym} from "./gym.js";
import {pill,medicine,shapeField,wireShape,packs,takeMed} from './dose.js';
export {takeMed};
// Sağlık: ilaçlar, randevular, beslenme ve su, spor, ölçümler. Hepsi takvimdeki güne bağlı.
import {$,$$,esc,ic,color,pd,ds,today,addD,addM,diff,dow,fmt,rel,left,num,norm,hm,at,GUNK,GUN,AYK,wkStart} from './util.js';
import {S,A,render,menu,askText,toast,sheet,ask,choose,COLORS,swatches,seg,sw,val} from './ui.js';
import {db,get,put,patch,all,conf,setConf} from './store.js';
import {undoTrash,eventForm} from './forms.js';
import {medDue,medLeft,medPerDay,occ} from './when.js';
import {row,small} from './calendar.js';
import {startLift} from './activity.js';
import {routines,muscleCard,liftDays,brief} from './lift.js';
A.gym=()=>gym(workForm);A.workForm=r=>workForm(r);A._kilo=()=>goals().w;
A.quickLift=()=>startLift(goals().w);
import {FOODS,SPOR} from './besin.js';
const TAB=[['bugun','Bugün'],['ilac','İlaçlar'],['randevu','Randevular'],['yemek','Beslenme'],['spor','Spor'],['olcum','Ölçümler']];
const n1=(v,k=1)=>(+v).toLocaleString('tr-TR',{maximumFractionDigits:k});
const hd=d=>get('hd:'+d)||{};
const setHd=(d,p)=>put({...hd(d),id:'hd:'+d,type:'hday',date:d,...p});
const meals=d=>all('meal').filter(m=>m.date===d).sort((a,b)=>a.created-b.created);
const works=(a,b)=>all('work').filter(w=>w.date>=a&&w.date<=b).sort((x,y)=>y.date.localeCompare(x.date)||y.created-x.created);
const sum=(L,k)=>L.reduce((t,x)=>t+(+x[k]||0),0);
const lastM=k=>all('meas').filter(m=>m.kind===k).sort((a,b)=>b.date.localeCompare(a.date)||(b.time||'').localeCompare(a.time||''))[0];
/** Günlük hedef: Mifflin-St Jeor ve hareket düzeyi; elle yazılan hedef önce gelir */
export function goals(){const p=conf('hp',{}),w=lastM('kilo')?.v||p.w||70;let k=2000;if(p.h&&p.age)k=Math.round((10*w+6.25*p.h-5*p.age+(p.sex==='k'?-161:5))*(+p.act||1.375)+({'-1':-450,1:350}[p.aim]||0));const kcal=Math.max(1200,+p.kcal||k);
  return{kcal,auto:k,p:Math.round(w*(p.aim==1?1.8:1.4)),f:Math.round(kcal*.3/9),c:Math.round((kcal-w*(p.aim==1?1.8:1.4)*4-kcal*.3)/4),water:p.water||8,min:p.min||150,w}}
const ring=(v,g,t,s)=>{const k=Math.min(1,v/Math.max(1,g)),C=2*Math.PI*42;return `<div class="rng ${v>g*1.05?'ov1':''}" role="img" aria-label="${t}: ${n1(v,0)} / ${n1(g,0)}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" stroke-dasharray="${(C*k).toFixed(1)} ${C.toFixed(1)}"/></svg><p><b>${n1(v,0)}</b><small>${s}</small></p></div>`};
const meter=(t,v,g,u='g')=>`<div class="mtr"><span>${t}</span><b>${n1(v,0)} / ${n1(g,0)} ${u}</b><i><i style="width:${Math.min(100,v/Math.max(1,g)*100).toFixed(1)}%"></i></i></div>`;
// ---- ilaç satırları; takvimdeki gün listesinde de kullanılır
export function dayHealth(d){const L=works(d,d),m=meals(d),b=[];
  const s=[...L.map(w=>`${w.title} ${w.min} dk`),m.length?`${n1(sum(m,'k'),0)} kcal`:''].filter(Boolean);if(s.length)b.push(`<button class="hln" data-a="hday" data-d="${d}">${ic('heart-pulse')}${esc(s.join(' · '))}</button>`);return b.join('')}
A.hday=el=>{S.hd=el.dataset.d;S.ht='bugun';A.go({dataset:{v:'health'}})};
// ---- görünüm
export function healthView(root){const t=S.ht||='bugun',d=S.hd||=today(),T=today();
  root.innerHTML=`<div class="col wide hv"><div class="hb1"><h1>Sağlık</h1><button class="ib" data-a="hset" aria-label="Hedefler ve bilgiler" title="Hedefler ve bilgiler">${ic('settings-2')}</button><button class="btn pri sm" data-a="hadd">${ic('plus')}Ekle</button></div><div class="seg hseg">${TAB.map(([k,n])=>`<button data-a="ht" data-v="${k}" class="${k===t?'on':''}">${n}</button>`).join('')}</div>${/bugun|yemek/.test(t)?`<div class="hdn"><button class="ib" data-a="hdn" data-n="-1" aria-label="Önceki gün">${ic('chevron-left')}</button><button data-a="hdt"><b>${rel(d)}</b> <small>${fmt(d,'g')}</small></button><button class="ib" data-a="hdn" data-n="1" aria-label="Sonraki gün">${ic('chevron-right')}</button></div>`:''}${({bugun:vToday,ilac:()=>medicine(d,vMed()),randevu:vDoc,yemek:d=>vFood(d),spor:()=>'<div class="gymActions"><button class="btn sm" data-a="gym">Egzersiz rehberi</button><button class="btn sm" data-a="quickLift">Ağırlık çalış</button>'+repeatButton('work')+'</div>'+routines()+vSport(),olcum:vMeas})[t](d,T)}</div>`;$('.hseg .on',root)?.scrollIntoView({inline:'nearest',block:'nearest'})}
A.ht=el=>{S.doseBin=null;S.ht=el.dataset.v;render()};A.hdn=el=>{S.doseBin=null;S.hd=addD(S.hd,+el.dataset.n);render()};A.hdt=()=>{S.doseBin=null;S.hd=today();render()};
A.hadd=async()=>{const k={ilac:'med',randevu:'doc',yemek:'meal',spor:'work',olcum:'meas'}[S.ht]||await choose('Ne eklensin?',[{v:'med',t:'İlaç',d:'Doz, saat ve stok takibi',icon:'pill'},{v:'doc',t:'Doktor randevusu',icon:'stethoscope'},{v:'meal',t:'Yemek veya içecek',icon:'utensils'},{v:'work',t:'Spor',icon:'dumbbell'},{v:'meas',t:'Ölçüm',d:'Kilo, tansiyon, şeker, uyku',icon:'activity'}]);if(k)({med:()=>medForm(),doc:()=>docForm(),meal:()=>mealForm(S.hd),work:()=>workForm({date:S.hd}),meas:()=>measForm()})[k]()};
let pour;
const waterRow=d=>{
 const g=goals().water,w=hd(d).water||0;
 const prev=pour?.day===d&&pour.to===w?pour.from:w;
 pour=null;
 return `<section class="hc1"><header><h3><span class="healthMark">${ic('glass-water')}</span>Su</h3><small>${w} / ${g} bardak</small></header>
 <div class="wtr">${Array.from({length:Math.max(g,w+1)},(_,i)=>{
  const change=(i<w)!==(i<prev);
  return `<button data-a="water" data-n="${i+1}" class="${i<w?'on':''}${change?' pour':''}" aria-pressed="${i<w}" aria-label="${i+1} bardak" style="--delay:${Math.min(7,Math.abs(i-(w>prev?prev:prev-1)))*40}ms">${ic('glass-water')}<i aria-hidden="true"></i></button>`
 }).join('')}</div></section>`
};
A.water=el=>{
 const d=S.hd,w=hd(d).water||0,n=+el.dataset.n;
 pour={day:d,from:w,to:n===w?n-1:n};setHd(d,{water:pour.to})
};
const moods=['Çok kötü','Keyifsiz','Normal','İyi','Çok iyi'];
function wellness(d){
 const dates=Array.from({length:7},(_,i)=>addD(d,i-6));
 const sleep=new Map();
 for(const r of all('meas')){
  if(r.kind!=='uyku'||!dates.includes(r.date))continue;
  const last=sleep.get(r.date);
  if(!last||(r.time||'')>(last.time||'')||((r.time||'')===(last.time||'')&&r.created>last.created))sleep.set(r.date,r)
 }
 const food=all('meal').filter(m=>dates.includes(m.date)),exercise=works(dates[0],d);
 const days=new Set(food.map(m=>m.date)).size;
 const doses=dates.flatMap(date=>medDue(date)),mood=hd(d).mood;
 const duration=h=>{const m=Math.round(h*60);return Math.floor(m/60)+' sa '+m%60+' dk'};
 const peak=Math.max(10,...Array.from(sleep.values(),r=>r.v));
 return `<section class="hc1 big1 wellness"><header><h3>${ic('moon')} Uyku ve ruh hâli</h3><button class="btn sm" data-a="sleepLog">${sleep.has(d)?'Düzenle':'Uyku ekle'}</button></header>
 <div class="restDays">${dates.map(day=>{
  const r=sleep.get(day),m=hd(day).mood;
  return `<button data-a="restDay" data-d="${day}" aria-pressed="${day===d}" aria-label="${fmt(day,'k')} · ${r?duration(r.v):'Uyku kaydı yok'} · ${moods[m-1]||'Ruh hâli yok'}"><small>${r?n1(r.v):'–'}</small><i style="--rest:${r?Math.max(3,r.v/peak*100):0}%"></i><small>${GUNK[dow(day)]}</small><b>${m?['😞','🙁','😐','🙂','😄'][m-1]:'·'}</b></button>`
 }).join('')}</div>
 <p>${sleep.size?sleep.size+' günlük uyku ortalaması · '+duration(sum([...sleep.values()],'v')/sleep.size):'Uyku süreni saat olarak kaydet.'}</p>
 <div class="moodRow">${moods.map((t,i)=>`<button data-a="restMood" data-m="${i+1}" aria-pressed="${mood===i+1}"><span>${['😞','🙁','😐','🙂','😄'][i]}</span>${t}</button>`).join('')}</div>
 <details><summary>7 günlük özet · ${fmt(dates[0],'k')} – ${fmt(d,'k')}</summary>
 <p>Hareket · ${exercise.length} antrenman, ${sum(exercise,'min')} dk</p>
 <p>Beslenme · ${days?days+' kayıtlı günün ortalaması '+n1(sum(food,'k')/days,0)+' kcal, '+n1(sum(food,'p')/days)+' g protein':'Kayıt yok'}</p>
 <p>Su · ${dates.reduce((n,day)=>n+(hd(day).water||0),0)} bardak kaydedildi</p>
 <p>İlaç · ${doses.filter(x=>x.v>0).length} alındı, ${doses.filter(x=>x.v<0).length} atlandı, ${doses.filter(x=>!x.v).length} işaretlenmedi</p></details>
 </section>`
}
A.restDay=b=>{S.hd=b.dataset.d;render();$('.wellness')?.scrollIntoView({block:'center'})};
A.restMood=b=>{
 const d=S.hd||today(),m=+b.dataset.m;
 if(d>today())return toast('Gelecek güne ruh hâli eklenemez.');
 setHd(d,{mood:hd(d).mood===m?null:m});render()
};
A.sleepLog=()=>{
 const date=S.hd||today();
 if(date>today())return toast('Gelecek güne uyku eklenemez.');
 const r=all('meas').filter(m=>m.kind==='uyku'&&m.date===date).sort((a,b)=>(b.time||'').localeCompare(a.time||'')||b.created-a.created)[0];
 const mins=Math.round((r?.v||0)*60);
 const box=sheet('Uyku · '+fmt(date,'k'),`<div class="dt2"><label class="f"><span>Saat</span><input name="hours" type="number" min="0" max="24" value="${mins?Math.floor(mins/60):''}"></label><label class="f"><span>Dakika</span><input name="minutes" type="number" min="0" max="59" value="${mins%60}"></label></div>`,{foot:'<button class="btn pri" data-ok>Kaydet</button>'});
 $('[data-ok]',box).onclick=()=>{
  const h=+val(box,'hours'),m=+val(box,'minutes'),total=h*60+m;
  if(!Number.isInteger(h)||!Number.isInteger(m)||h<0||m<0||m>59||total<1||total>1440)return toast('1 dakika ile 24 saat arasında bir süre gir.');
  if(r&&get(r.id)?.updated!==r.updated)return toast('Kayıt değişti. Tekrar aç.');
  put({...r,type:'meas',kind:'uyku',date,title:'Uyku',time:r?.time||hm(Date.now()),v:total/60});
  box.close();render()
 }
};
A.repeatHealth=async b=>{
 const type=b.dataset.type,date=S.hd||today(),meal=type==='meal';
 const rows=all(type).filter(r=>r.date<=today()).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created).slice(0,30);
 const id=await choose(meal?'Öğünü tekrarla':'Antrenmanı tekrarla',rows.map(r=>({v:r.id,t:r.title,d:fmt(r.date,'k')+' · '+(meal?n1(r.k,0)+' kcal':r.min+' dk · '+(r.sets||[]).map(s=>s.t).join(', '))})));
 const r=get(id);
 if(!r||r.trash)return;
 if(meal){
  const n=r.n||1,u=Object.fromEntries(['k','p','c','f'].map(k=>[k,(r[k]||0)/n]));
  foodQty({...r,n,u},date,r.slot)
 }else workForm({date,title:r.title,min:r.min,km:r.km,sets:r.sets})
};
const repeatButton=type=>all(type).some(r=>r.date<=today())?`<button class="btn sm" data-a="repeatHealth" data-type="${type}">${ic('repeat')}${type==='meal'?'Öğünü tekrarla':'Antrenmanı tekrarla'}</button>`:'';

function vToday(d,T){const G=goals(),m=meals(d),k=sum(m,'k'),M=medDue(d),ws=wkStart(d,conf('first',1)),W=works(ws,addD(ws,6)),wd=works(d,d),doc=docs(T)[0],bn=sum(wd,'kcal');
  return `<div class="hgr"><section class="hc1 big1"><header><h3><span class="healthMark">${ic('pill')}</span>İlaçlar</h3>${M.length?`<small>${M.filter(x=>x.v>0).length} / ${M.length} alındı</small>`:''}</header>${M.length?`<div class="dailyMeds ${conf('doseMotion',true)?'':'still'}">${packs(d,M)}</div><button class="btn sm" data-a="ht" data-v="ilac">Haftalık kutu ve stok</button>`:`<p class="empty">${all('med').length?'Bu gün ilaç yok.':'İlaç eklersen saatinde haber verir, stoğunu da sayar.'}</p><button class="btn sm" data-a="newmed">${ic('plus')}İlaç ekle</button>`}</section>
  <section class="hc1"><header><h3><span class="healthMark">${ic('utensils')}</span>Beslenme</h3><button class="btn sm" data-a="newmeal">${ic('plus')}Ekle</button></header><div class="kal">${ring(k,G.kcal,'Kalori',`${n1(G.kcal,0)} kcal`)}<div>${meter('Protein',sum(m,'p'),G.p)}${meter('Karbonhidrat',sum(m,'c'),G.c)}${meter('Yağ',sum(m,'f'),G.f)}</div></div>${bn?`<p class="hint">Sporla yaklaşık ${n1(bn,0)} kcal harcadın.</p>`:''}${repeatButton('meal')}</section>
  ${waterRow(d)}
  ${wellness(d)}
  <section class="hc1"><header><h3><span class="healthMark">${ic('dumbbell')}</span>Hareket</h3><button class="btn sm" data-a="newwork">${ic('plus')}Ekle</button></header>${meter('Bu hafta',sum(W,'min'),G.min,'dk')}${wd.map(workRow).join('')}${repeatButton('work')}</section>
  <section class="hc1"><header><h3><span class="healthMark">${ic('stethoscope')}</span>Sıradaki randevu</h3></header>${doc?row(doc,{date:1}):`<p class="empty">Randevu yok.</p><button class="btn sm" data-a="newdoc">${ic('plus')}Randevu ekle</button>`}</section></div>`}
// ---- ilaçlar
function vMed(){const L=all('med').sort((a,b)=>(a.stop?1:0)-(b.stop?1:0)||a.title.localeCompare(b.title,'tr')),T=today();if(!L.length)return `<div class="blank">${ic('pill')}<p>İlaçlarını saatleriyle ekle. Saati gelince bildirim gelir, “Aldım” dediğinde stoktan düşer.</p><button class="btn pri" data-a="newmed">İlaç ekle</button></div>`;
  return L.map(r=>{const n=medLeft(r),D=Array.from({length:14},(_,i)=>addD(T,i-13)).map(d=>{const q=medDue(d,r);return{d,q,ok:q.filter(x=>x.v>0).length}});return `<article class="mc ${r.stop?'done':''}" style="--c:${color(r.color||'#0b8a8f')}"><button class="mch" data-a="editmed" data-id="${r.id}"><i>${pill(r)}</i><span><b>${esc(r.title)}</b><small>${esc([r.dose,r.times.length?r.times.join(', '):'gerektiğinde',r.every>1?`${r.every} günde bir`:r.wd?.length?r.wd.map(x=>GUNK[x]).join(' '):'',r.until?fmt(r.until,'k')+' tarihine kadar':''].filter(Boolean).join(' · '))}</small></span></button>${r.times.length?`<div class="m14" aria-label="Son 14 gün">${D.map(x=>`<i class="${!x.q.length?'':x.ok===x.q.length?'f':x.ok?'h':x.d<T?'m':'w'}" title="${fmt(x.d,'k')}: ${x.ok}/${x.q.length}"></i>`).join('')}</div>`:r.stop?'':`<button class="btn sm" data-a="mednow" data-id="${r.id}">Şimdi aldım</button>`}${r.stock!=null?`<p class="${n<=(r.low??5)?'r':'hint'}">${n1(r.stock)} adet kaldı${isFinite(n)?`, yaklaşık ${n} gün yeter`:''} <button class="lk" data-a="medadd" data-id="${r.id}">Yeni kutu</button></p>`:''}</article>`}).join('')}
A.newmed=()=>medForm();A.editmed=el=>medForm(get(el.dataset.id));A.mednow=el=>{const d=new Date();const k=today()+'T'+hm(+d),id=el.dataset.id;if(get(id)?.log?.[k])return toast('Bu dakika için bir kayıt var.');takeMed(id,k,+d);toast('Kaydedildi','Geri al',()=>{if(get(id)?.log?.[k]===+d)takeMed(id,k,0)})};
A.medadd=async el=>{const r=get(el.dataset.id),v=num(await askText('Yeni kutu','Kaç adet eklendi?',String(r.box||30),{type:'number'}));if(v>0&&get(r.id)){const stock=+((get(r.id).stock||0)+v).toFixed(2);patch(r.id,{stock,box:v,stockMax:Math.max(stock,r.stockMax||0)})}};
export function medForm(r={}){const e=!!r.id;let ts=[...(r.times||['09:00'])];const el=sheet(e?'İlaç':'Yeni ilaç',`<input class="ti" name="title" value="${esc(r.title||'')}" placeholder="Örneğin D vitamini" aria-label="İlacın adı" autofocus autocomplete="off">
  <div class="dt2"><label class="f"><span>Doz</span><input name="dose" value="${esc(r.dose||'1 tablet')}" placeholder="1 tablet, 5 ml"></label><label class="f"><span>Yemekle</span><select name="food">${[['','Fark etmez'],['tok','Tok karnına'],['ac','Aç karnına']].map(([v,t])=>`<option value="${v}" ${v===(r.food||'')?'selected':''}>${t}</option>`).join('')}</select></label></div>
  <div class="f"><span>Saatler</span><div class="chips qd">${[['Günde 1','09:00'],['Günde 2','09:00,21:00'],['Günde 3','08:00,15:00,22:00'],['Günde 4','08:00,13:00,18:00,23:00'],['Gerektiğinde','']].map(([t,v])=>`<button type="button" data-ts="${v}">${t}</button>`).join('')}</div><div class="tms"></div></div>
  <div class="f mf"><span>Günler</span>${seg('mf',r.every>1?'e':r.wd?.length?'w':'d',[['d','Her gün'],['w','Haftanın günleri'],['e','Gün arayla']])}<div class="wds" hidden>${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" data-multi="1" name="wd" value="${d}" ${!r.wd?.length||r.wd.includes(d)?'checked':''}><span>${GUNK[d]}</span></label>`).join('')}</div><label class="ln2" data-ev hidden><input type="number" name="every" min="2" max="90" value="${r.every||2}"> günde bir</label></div>
  <div class="dt2"><label class="f"><span>Başlangıç</span><input type="date" name="date" value="${r.date||today()}"></label><label class="f"><span>Bitiş (istersen)</span><input type="date" name="until" value="${r.until||''}"></label></div>
  <div class="dt2"><label class="f"><span>Elimdeki adet</span><input name="stock" inputmode="decimal" value="${r.stock??''}" placeholder="Boş bırakılabilir"></label><label class="f"><span>Bir dozda kaç adet</span><input name="per" inputmode="decimal" value="${r.per||1}"></label></div>
  <label class="f"><span>Kaç gün kala haber versin</span><input type="number" name="low" min="0" max="60" value="${r.low??5}"></label>
  <div class="f"><span>Uyarı şekli</span>${seg('style',r.style||'normal',[['light','Hafif'],['normal','Normal'],['strong','Güçlü']])}</div><div class="f2">${swatches('color',r.color||COLORS[4])}</div>${shapeField(r)}
  <label class="f"><span>Not</span><textarea name="notes" rows="2" placeholder="Doktorun söyledikleri">${esc(r.notes||'')}</textarea></label>`,{head:e?`<button class="ib" data-mm aria-label="Diğer">${ic('ellipsis-vertical')}</button>`:'',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
  wireShape(el);const draw=()=>{$('.tms',el).innerHTML=ts.map((t,i)=>`<span><input type="time" value="${t}" data-ti="${i}" aria-label="${i+1}. saat"><button type="button" class="ib" data-tx="${i}" aria-label="Saati kaldır">${ic('x')}</button></span>`).join('')+`<button type="button" class="btn sm" data-ta>${ic('plus')}Saat</button>`;const f=val(el,'mf');$('.wds',el).hidden=f!=='w';$('[data-ev]',el).hidden=f!=='e';$('.mf',el).hidden=!ts.length};draw();
  el.addEventListener('change',x=>{if(x.target.dataset.ti)ts[x.target.dataset.ti]=x.target.value||'09:00';if(x.target.name==='mf')draw()});
  el.addEventListener('click',x=>{const a=x.target.closest('[data-ts]'),b=x.target.closest('[data-tx]');if(a){ts=a.dataset.ts?a.dataset.ts.split(','):[];draw()}if(b){ts.splice(b.dataset.tx,1);draw()}if(x.target.closest('[data-ta]')){ts.push('12:00');draw()}});
  const mm=$('[data-mm]',el);if(mm)mm.onclick=()=>menu(mm,[{t:r.stop?'Yeniden başlat':'Bıraktım, durdur',icon:r.stop?'play':'pause',f(){patch(r.id,{stop:r.stop?null:today()});el.close()}},{t:'Sil',icon:'trash-2',danger:1,f(){el.close();undoTrash(r.id,r.title)}}]);
  $('[data-ok]',el).onclick=()=>{const title=val(el,'title');if(!title){$('[name=title]',el).focus();return toast('İlacın adını yaz')}const f=val(el,'mf'),wd=val(el,'wd').map(Number);
  if(num(val(el,'stock'))<0||!(num(val(el,'per'))>0))return toast('Stok sıfır veya daha fazla, doz adedi sıfırdan büyük olmalı.');
  if(f==='w'&&!wd.length)return toast('En az bir gün seç.');
  if(val(el,'until')&&val(el,'until')<(val(el,'date')||today()))return toast('Bitiş günü başlangıçtan önce olamaz.');
  put({...(get(r.id)||r),type:'med',title,shape:val(el,'shape'),tip:val(el,'tip'),stockMax:Math.max(r.stockMax||0,num(val(el,'stock'))||0),dose:val(el,'dose'),food:val(el,'food'),times:[...new Set(ts)].sort(),wd:f==='w'&&wd.length<7?wd:[],every:f==='e'?Math.max(2,+val(el,'every')||2):1,date:val(el,'date')||today(),until:val(el,'until')||null,stock:num(val(el,'stock')),per:num(val(el,'per'))||1,low:+val(el,'low')||0,style:val(el,'style'),color:val(el,'color'),notes:val(el,'notes'),log:(get(r.id)||r).log||{}});el.close();toast(ts.length?'İlaç kaydedildi, saatinde haber verilecek':'İlaç kaydedildi')}}
// ---- randevular: takvimde gerçek etkinlik
const docs=T=>{const L=[];for(const r of all('event'))if(r.dr)for(const s of occ(r.date,r.rep,T,addD(T,400),r.ex))L.push({k:'event',r,s,len:0});return L.sort((a,b)=>a.s.localeCompare(b.s)||(a.r.start||'').localeCompare(b.r.start||''))};
function vDoc(){const T=today(),F=docs(T),P=all('event').filter(r=>r.dr&&(r.rep?0:r.date<T)).sort((a,b)=>b.date.localeCompare(a.date));if(!F.length&&!P.length)return `<div class="blank">${ic('stethoscope')}<p>Randevuların takvimde görünür; bir gün ve iki saat önce haber verilir. Yanında götüreceklerini de yazabilirsin.</p><button class="btn pri" data-a="newdoc">Randevu ekle</button></div>`;
  const R=x=>`<div class="drw">${row(x,{date:1})}${x.r.dr.prep?`<p class="hint">${ic('list-checks','xs')} ${esc(x.r.dr.prep)}</p>`:''}${x.r.dr.res?`<p class="hint">${ic('file-text','xs')} ${esc(x.r.dr.res)}</p>`:''}<button class="btn sm" data-a="editdoc" data-id="${x.r.id}" data-s="${x.s}">${x.s<T?'Sonucu yaz':'Düzenle'}</button></div>`;
  return (F.length?`<h4>Yaklaşan</h4>${F.map(R).join('')}`:'')+(P.length?`<h4>Geçmiş</h4>${P.map(r=>R({k:'event',r,s:r.date,len:0})).join('')}`:'')}
A.newdoc=()=>docForm();A.editdoc=el=>docForm(get(el.dataset.id));
const BR=['Aile hekimi','Diş','Göz','Dahiliye','Kardiyoloji','Dermatoloji','Kulak burun boğaz','Ortopedi','Nöroloji','Kadın doğum','Üroloji','Psikiyatri','Psikolog','Fizik tedavi','Diyetisyen','Kan tahlili','Aşı','Görüntüleme'];
function docForm(r={}){const e=!!r.id,q=r.dr||{};const el=sheet(e?'Randevu':'Yeni randevu',`<label class="f"><span>Bölüm</span><input name="br" list="brl" value="${esc(q.br||'')}" placeholder="Diş, göz, dahiliye" autofocus autocomplete="off"><datalist id="brl">${BR.map(b=>`<option>${b}</option>`).join('')}</datalist></label>
  <div class="dt2"><label class="f"><span>Gün</span><input type="date" name="date" value="${r.date||addD(today(),1)}"></label><label class="f"><span>Saat</span><input type="time" name="start" value="${r.start||'10:00'}"></label></div>
  <div class="dt2"><label class="f"><span>Doktor</span><input name="dok" value="${esc(q.dok||'')}"></label><label class="f"><span>Hastane veya klinik</span><input name="loc" value="${esc(r.loc||'')}"></label></div>
  <label class="f"><span>Hazırlık</span><textarea name="prep" rows="2" placeholder="Aç git, eski tahlilleri al">${esc(q.prep||'')}</textarea></label>
  <div class="f"><span>Hatırlat</span><div class="chips">${[[60,'1 saat önce'],[120,'2 saat önce'],[1440,'1 gün önce'],[10080,'1 hafta önce']].map(([v,t])=>`<label><input type="checkbox" data-multi="1" name="alerts" value="${v}" ${(r.alerts||[120,1440]).includes(v)?'checked':''}><span>${t}</span></label>`).join('')}</div></div>
  <label class="f"><span>Kontrol</span><select name="kon"><option value="">Yok</option><option value="1">1 ay sonra kontrol ekle</option><option value="3">3 ay sonra kontrol ekle</option><option value="6">6 ay sonra kontrol ekle</option><option value="12">1 yıl sonra kontrol ekle</option></select></label>
  ${e?`<label class="f"><span>Sonuç ve notlar</span><textarea name="res" rows="3">${esc(q.res||'')}</textarea></label>`:''}`,{foot:`${e?'<button class="btn danger" data-del>Sil</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
  if(e)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,r.title)};
  $('[data-ok]',el).onclick=()=>{const br=val(el,'br')||'Doktor',date=val(el,'date')||today(),start=val(el,'start')||'10:00',dok=val(el,'dok'),kon=+val(el,'kon');if(!get('cal:saglik'))put({id:'cal:saglik',type:'cal',name:'Sağlık',color:'#0b8a8f'});
    const [h,m]=start.split(':').map(Number),b={type:'event',cal:'cal:saglik',allDay:false,sticker:/diş/i.test(br)?'🦷':'🩺',style:'normal',loc:val(el,'loc')},n={...b,title:br+' randevusu',date,end:date,start,stop:`${String(Math.min(23,h+(m>=30?1:0))).padStart(2,'0')}:${String((m+30)%60).padStart(2,'0')}`,desc:[dok&&'Doktor: '+dok,val(el,'prep')].filter(Boolean).join('\n'),alerts:val(el,'alerts').map(Number),dr:{br,dok,prep:val(el,'prep'),res:val(el,'res')||''}};
    if(n.stop<n.start)n.stop='23:59';put({...(get(r.id)||r),...n});if(kon){const d=addM(date,kon);put({...b,title:br+' kontrolü',date:d,end:d,start,stop:n.stop,desc:'Randevusunu almayı unutma',alerts:[10080,1440],dr:{br,dok,prep:'',res:''}})}el.close();toast(kon?'Randevu ve kontrolü takvime eklendi':'Randevu takvime eklendi')}}
// ---- beslenme
const SLOT=[['k','Kahvaltı'],['o','Öğle'],['a','Akşam'],['r','Ara öğün']],slotNow=()=>{const h=new Date().getHours();return h<11?'k':h<15?'o':h>=18&&h<22?'a':'r'};
function foodWeek(d,totals){
 const start=wkStart(d,conf('first',1)),end=addD(start,6),logged=new Set();
 let total=0;
 for(const [day,value] of totals){
  if(day>=start&&day<=end){logged.add(day);total+=value}
 }
 return `<section class="foodWeek" aria-label="Beslenme haftası">
 <div class="foodDays">${Array.from({length:7},(_,i)=>{
  const day=addD(start,i);
  return `<button class="${logged.has(day)?"hasMeal":""}" data-a="foodDate" data-d="${day}" aria-pressed="${day===d}" aria-label="${fmt(day,'g')}, ${logged.has(day)?'öğün var':'kayıt yok'}"><small>${GUNK[dow(day)]}</small><b>${+day.slice(-2)}</b><i class="${logged.has(day)?'logged':''}"></i></button>`
 }).join('')}</div>
 <div class="foodMean">${logged.size?logged.size+' kayıtlı gün · Ortalama <b>'+n1(total/logged.size,0)+' kcal</b>':'Bu hafta henüz öğün kaydı yok'}</div></section>`
}
A.foodDate=el=>{
 const day=el.dataset.d;
 if(S.hd===day)return;
 const row=el.parentElement,old=$('[aria-pressed=true]',row),target=el;
 const offset=old.offsetLeft-target.offsetLeft;
 S.hd=day;
 old.setAttribute('aria-pressed','false');
 target.setAttribute('aria-pressed','true');
 const view=row.closest('.hv');
 $('[data-a=hdt] b',view).textContent=rel(day);
 $('[data-a=hdt] small',view).textContent=fmt(day,'g');
 $('.foodBody',view).innerHTML=vFood(day,true);
 if(target?.animate&&!document.documentElement.hasAttribute('data-quiet')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
  target.animate([{transform:'translateX('+offset+'px)'},{transform:'none'}],{pseudoElement:'::before',duration:230,easing:'cubic-bezier(.2,.8,.2,1)'})
};
function vFood(d,partial=false){
  const G=goals(),ws=addD(d,-6),end=addD(wkStart(d,conf('first',1)),6);
  const totals=new Map(),m=[];
  for(const meal of all('meal')){
   const day=meal.date;
   if(!day||day<ws||day>end)continue;
   totals.set(day,(totals.get(day)||0)+(+meal.k||0));
   if(day===d)m.push(meal)
  }
  m.sort((a,b)=>a.created-b.created);
  const k=totals.get(d)||0;
  const content=`<div class="gymActions"><button class="btn sm" data-a="quickShake" data-d="${d}">Karışım hazırla</button>`+repeatButton('meal')+`</div><div class="hgr"><section class="hc1"><div class="kal">${ring(k,G.kcal,'Kalori',`${n1(G.kcal,0)} kcal`)}<div>${meter('Protein',sum(m,'p'),G.p)}${meter('Karbonhidrat',sum(m,'c'),G.c)}${meter('Yağ',sum(m,'f'),G.f)}</div></div><p class="hint">${k<=G.kcal?`${d===today()?"Bugün":"Seçili gün"} için ${n1(G.kcal-k,0)} kcal daha var.`:`Hedefin ${n1(k-G.kcal,0)} kcal üstünde.`}</p></section>${waterRow(d)}</div>
  ${SLOT.map(([s,t])=>{const L=m.filter(x=>x.slot===s);return `<div class="slt"><h4>${t} ${L.length?`<small>${n1(sum(L,'k'),0)} kcal</small>`:''}<button class="ib" data-a="newmeal" data-s="${s}" aria-label="${t} ekle">${ic('plus')}</button></h4>${L.map(x=>`<div class="row"><button class="rb" data-a="editmeal" data-id="${x.id}"><b>${esc(x.title)}</b><small>${esc([x.n!==1?n1(x.n,2)+' ×':'',x.q].filter(Boolean).join(' '))}</small></button><span class="am">${n1(x.k,0)}</span></div>`).join('')}</div>`}).join('')}
  <h4>Son 7 gün</h4>${barsH(Array.from({length:7},(_,i)=>addD(ws,i)).map(x=>[GUNK[dow(x)],totals.get(x)||0,x===d]),G.kcal)}`;
  return partial===true?content:foodWeek(d,totals)+`<div class="foodBody">${content}</div>`
}
const barsH=(L,g)=>{const mx=Math.max(g||0,1,...L.map(x=>x[1]));return `<div class="bars hbar" ${g?`style="--g:${(g/mx*90).toFixed(1)}px"`:''}>${L.map(([t,v,on])=>`<div class="${on?'on':''}"><span>${v?n1(v,0):''}</span><i style="height:${(v/mx*90+2).toFixed(1)}px"></i><small>${t}</small></div>`).join('')}</div>`};
A.newmeal=el=>mealForm(S.hd||today(),el?.dataset?.s);
A.editmeal=el=>{const r=get(el.dataset.id);foodQty({...r,u:{k:r.k/r.n,p:r.p/r.n,c:r.c/r.n,f:r.f/r.n}},r.date,r.slot,r)};
function mealForm(d,slot=slotNow()){const el=sheet('Yemek ekle',`${seg('slot',slot,SLOT)}<label class="srch">${ic('search')}<input id="fq" type="search" placeholder="Yemek ara veya yaz" aria-label="Yemek ara" autocomplete="off" autofocus></label><div class="ln2 fbt"><button type="button" class="btn sm" data-bc>${ic('scan-barcode')}Barkod oku</button><button type="button" class="btn sm" data-own>${ic('pencil')}Kendim yazayım</button></div><div class="fl"></div>`,{cls:'quick'}),q=$('#fq',el);
  // Önce sık yenenler, sonra liste
  const mine=()=>{const m=new Map();for(const x of all('meal').sort((a,b)=>b.created-a.created)){const k=norm(x.title);const o=m.get(k);if(o)o.t++;else m.set(k,{n:x.title,q:x.q,k:x.k/x.n,p:x.p/x.n,c:x.c/x.n,f:x.f/x.n,t:1})}return[...m.values()].sort((a,b)=>b.t-a.t)};let L=[];const M=mine();
  const draw=()=>{const s=norm(q.value.trim()),F=[...M,...FOODS.filter(f=>!M.some(m=>norm(m.n)===norm(f.n)))];L=(s?F.filter(f=>norm(f.n).split(/[ ,]+/).some(w=>w.startsWith(s))||norm(f.n).includes(s)):F).slice(0,40);$('.fl',el).innerHTML=L.map((f,i)=>`<button type="button" class="fi" data-i="${i}"><span><b>${esc(f.n)}</b><small>${esc(f.q||'1 porsiyon')}</small></span><em>${n1(f.k,0)} kcal</em></button>`).join('')||`<p class="empty">Listede yok. “Kendim yazayım” ile kalorisini girebilirsin, sonra hep önerilir.</p>`};draw();q.oninput=draw;
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-i]');if(b){const f=L[b.dataset.i],s=val(el,'slot');el.close();foodQty({title:f.n,q:f.q||'1 porsiyon',n:1,u:f},d,s)}if(e.target.closest('[data-own]')){const s=val(el,'slot'),t=q.value.trim();el.close();foodQty({title:t,q:'1 porsiyon',n:1,own:1,u:{k:0,p:0,c:0,f:0}},d,s)}
    if(e.target.closest('[data-bc]')){const s=val(el,'slot');el.close();const c=await A._scan({one:1,title:'Ürünün barkodunu göster'});if(!c)return;const f=await offFood(c.text);if(f)foodQty({...f,n:1},d,s);else foodQty({title:'',q:'100 g',n:1,own:1,u:{k:0,p:0,c:0,f:0}},d,s)}})}
/** Open Food Facts: yalnız okutulan barkod numarası gönderilir */
async function offFood(code){if(!/^\d{8,14}$/.test(code)){toast('Bu bir ürün barkodu değil');return null}toast('Ürün aranıyor…');try{const j=await(await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_tr,brands,nutriments,serving_size,serving_quantity`,{signal:AbortSignal.timeout(9000)})).json(),p=j.product,x=p?.nutriments;if(!x||x['energy-kcal_100g']==null){toast('Ürün bulundu ama besin değeri yok, elle yazabilirsin');return null}
    const g=+p.serving_quantity||100,k=g/100;return{title:[p.product_name_tr||p.product_name||'Ürün',p.brands?.split(',')[0]].filter(Boolean).join(', '),q:`${g} g`,u:{k:x['energy-kcal_100g']*k,p:(x.proteins_100g||0)*k,c:(x.carbohydrates_100g||0)*k,f:(x.fat_100g||0)*k}}}catch{toast('Ürün bilgisi alınamadı, elle yazabilirsin');return null}}
function foodQty(o,d,slot,r){const F=k=>`<label class="f"><span>${{k:'Kalori',p:'Protein (g)',c:'Karbonhidrat (g)',f:'Yağ (g)'}[k]}</span><input name="${k}" inputmode="decimal" value="${n1(o.u[k]*o.n,1).replace(/\./g,'')}"></label>`;const el=sheet(r?'Yemek':'Ne kadar?',`<input class="ti" name="title" value="${esc(o.title||'')}" placeholder="Yemeğin adı" aria-label="Yemeğin adı"><p class="hint">${esc(o.q)}</p>${o.own?'':`<div class="chips qd">${[.5,1,1.5,2,3].map(n=>`<button type="button" data-n="${n}">${n===.5?'Yarım':n===1.5?'Bir buçuk':n}</button>`).join('')}</div><label class="f"><span>Kaç porsiyon</span><input name="n" inputmode="decimal" value="${n1(o.n,2)}"></label>`}<div class="dt2">${F('k')}${F('p')}</div><div class="dt2">${F('c')}${F('f')}</div>${seg('slot',slot,SLOT)}`,{cls:'small',foot:`${r?'<button class="btn danger" data-del>Sil</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>${r?'Kaydet':'Ekle'}</button>`});
  const up=()=>{const n=num(val(el,'n'))||0;for(const k of'kpcf')$(`[name=${k}]`,el).value=n1(o.u[k]*n,1).replace(/\./g,'')};const ni=$('[name=n]',el);if(ni){ni.oninput=up;$('.chips',el).onclick=e=>{const b=e.target.closest('[data-n]');if(b){ni.value=n1(b.dataset.n,2);up()}}}
  if(r)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,r.title)};
  $('[data-ok]',el).onclick=()=>{const title=val(el,'title')||'Yemek';put({...(r||{}),type:'meal',date:d,slot:val(el,'slot'),title,q:o.q,n:ni?num(ni.value)||1:o.n||1,k:num(val(el,'k'))||0,p:num(val(el,'p'))||0,c:num(val(el,'c'))||0,f:num(val(el,'f'))||0});el.close();if(!r)toast(`${title} eklendi`)}}
// ---- spor
const workRow=w=>`<div class="row"><span class="ni">${ic(SPOR.find(s=>s[0]===w.title)?.[1]||'activity')}</span><button class="rb" data-a="editwork" data-id="${w.id}"><b>${esc(w.title)}</b><small>${esc([w.date===today()?'':rel(w.date),w.min+' dk',w.km?n1(w.km,2)+' km':'',w.sets?.length?w.sets.length+' hareket':'',w.kcal?'~'+n1(w.kcal,0)+' kcal':''].filter(Boolean).join(' · '))}</small></button></div>`;
function vSport(){const T=today(),f=conf('first',1),ws=wkStart(T,f),G=goals(),L=works(addD(T,-90),T),W=Array.from({length:8},(_,i)=>{const a=addD(ws,(i-7)*7);return[pd(a).getDate()+' '+AYK[pd(a).getMonth()],sum(works(a,addD(a,6)),'min'),i===7]}),w=works(ws,addD(ws,6)),pr={};for(const x of all('work'))for(const s of x.sets||[])if(s.kg&&(!pr[s.t]||s.kg>pr[s.t].kg))pr[s.t]={...s,d:x.date};const P=Object.values(pr).sort((a,b)=>b.kg-a.kg).slice(0,6);
  if(!L.length)return `<div class="blank">${ic('dumbbell')}<p>Koşu, salon, maç: süresini yaz, haftalık hedefini ve ilerlemeni burada gör.</p><button class="btn pri" data-a="newwork">Spor ekle</button></div>`;
  return `<div class="hgr"><section class="hc1"><div class="kal">${ring(sum(w,'min'),G.min,'Haftalık süre',`${G.min} dk`)}<div><p><b>${w.length}</b> antrenman</p><p><b>${n1(sum(w,'km'),1)}</b> km</p><p><b>${n1(sum(w,'kcal'),0)}</b> kcal, yaklaşık</p></div></div></section><section class="hc1"><header><h3>Haftalık dakika</h3></header>${barsH(W,G.min)}</section>${muscleCard()}</div>${P.length?`<h4>En iyi ağırlıkların</h4><div class="prs">${P.map(s=>`<button data-a="liftLog" data-t="${esc(s.t)}"><b>${n1(s.kg)} kg</b><span>${esc(s.t)}</span><small>${s.r} tekrar, ${fmt(s.d,'k')}</small></button>`).join('')}</div>`:''}<h4>Geçmiş</h4>${L.slice(0,40).map(workRow).join('')}`}
A.liftLog=el=>{const t=el.dataset.t,L=liftDays(t);sheet(t,`${line(L)||'<p class="hint">Aynı hareketi başka bir gün de yapınca gelişimin burada çizilir.</p>'}${L.slice().reverse().slice(0,60).map(x=>`<div class="row"><span class="rb"><b>${n1(x.v,2)} kg</b><small>${fmt(x.date,'g')} · ${brief(x.rows)}</small></span></div>`).join('')}`,{cls:'small'})};
A.newwork=()=>workForm({date:S.hd||today()});A.editwork=el=>workForm(get(el.dataset.id));
function workForm(r={}){const e=!!r.id;let t=r.title||conf('lastW','Yürüyüş'),sets=structuredClone(r.sets||[]);const el=sheet(e?'Spor':'Spor ekle',`<div class="spg">${SPOR.map(([n,i])=>`<button type="button" data-sp="${n}">${ic(i)}<span>${n}</span></button>`).join('')}</div><div class="dt2"><label class="f"><span>Süre (dakika)</span><input type="number" name="min" min="1" max="1440" value="${r.min||30}"></label><label class="f"><span>Gün</span><input type="date" name="date" value="${r.date||today()}"></label></div><div class="dt2"><label class="f km"><span>Mesafe (km)</span><input name="km" inputmode="decimal" value="${r.km?n1(r.km,2):''}"></label><label class="f"><span>Kalori</span><input name="kcal" inputmode="numeric" value="${r.kc?r.kcal:''}"></label></div><div class="f sts"><span>Hareketler</span><div></div><button type="button" class="btn sm" data-as>${ic('plus')}Hareket ekle</button></div><label class="f"><span>Not</span><textarea name="notes" rows="2">${esc(r.notes||'')}</textarea></label>`,{foot:`${e?'<button class="btn danger" data-del>Sil</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
  const est=()=>Math.round((SPOR.find(s=>s[0]===t)?.[2]||5)*goals().w*(+val(el,'min')||0)/60),names=[...new Set(all('work').flatMap(w=>(w.sets||[]).map(s=>s.t)))];
  const draw=()=>{$$('[data-sp]',el).forEach(b=>b.classList.toggle('on',b.dataset.sp===t));$('.sts',el).hidden=!/Ağırlık|egzersiz/.test(t)&&!sets.length;$('.km',el).hidden=!/Yürüyüş|Koşu|Bisiklet|Yüzme|yürüyüşü/.test(t);$('[name=kcal]',el).placeholder='~'+est();$('.sts>div',el).innerHTML=`<datalist id="hrk">${[...new Set([...names,'Squat','Bench press','Deadlift','Omuz press','Barfiks','Şınav','Mekik','Biceps curl','Leg press','Lat pulldown'])].map(n=>`<option>${esc(n)}</option>`).join('')}</datalist>`+sets.map((s,i)=>`<div class="stx"><input list="hrk" data-k="t" data-n="${i}" value="${esc(s.t||'')}" placeholder="Hareket" aria-label="Hareket"><input data-k="s" data-n="${i}" value="${s.s||3}" inputmode="numeric" aria-label="Set"><i>×</i><input data-k="r" data-n="${i}" value="${s.r||10}" inputmode="numeric" aria-label="Tekrar"><input data-k="kg" data-n="${i}" value="${s.kg||''}" placeholder="kg" inputmode="decimal" aria-label="Ağırlık, kg"><button type="button" class="ib" data-rs="${i}" aria-label="Hareketi kaldır">${ic('x')}</button></div>`).join('')};draw();
  el.addEventListener('click',x=>{const a=x.target.closest('[data-sp]'),b=x.target.closest('[data-rs]');if(a){t=a.dataset.sp;draw()}if(b){sets.splice(b.dataset.rs,1);draw()}if(x.target.closest('[data-as]')){sets.push({t:'',s:3,r:10});draw();$$('[data-k=t]',el).at(-1).focus()}});
  el.addEventListener('input',x=>{const k=x.target.dataset.k;if(k)sets[x.target.dataset.n][k]=k==='t'?x.target.value:num(x.target.value)||0;if(x.target.name==='min')$('[name=kcal]',el).placeholder='~'+est()});
  if(e)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,r.title)};
  $('[data-ok]',el).onclick=()=>{const kc=num(val(el,'kcal'));setConf('lastW',t);put({...r,type:'work',title:t,min:Math.max(1,+val(el,'min')||1),date:val(el,'date')||today(),km:num(val(el,'km')),kcal:kc||est(),kc:kc?1:0,sets:sets.filter(s=>s.t.trim()),notes:val(el,'notes')});el.close();toast(e?'Kaydedildi':`${t} eklendi`)}}
// ---- ölçümler
const MS={kilo:['Kilo','kg','scale'],tansiyon:['Tansiyon','mmHg','heart-pulse'],nabiz:['Nabız','atım/dk','activity'],seker:['Kan şekeri','mg/dL','droplet'],uyku:['Uyku','saat','moon'],ates:['Ateş','°C','thermometer'],bel:['Bel çevresi','cm','ruler'],adim:['Adım','adım','footprints']};
const mv=m=>m.v2?`${n1(m.v)}/${n1(m.v2)}`:n1(m.v);
function line(L){if(L.length<2)return '';const w=320,h=84,x0=pd(L[0].date).getTime(),x1=Math.max(x0+864e5,pd(L.at(-1).date).getTime()),V=L.flatMap(m=>m.v2?[m.v,m.v2]:[m.v]),lo=Math.min(...V),hi=Math.max(...V),p=(hi-lo)*.15||1,Y=v=>(h-((v-lo+p)/(hi-lo+2*p))*h).toFixed(1),X=m=>((pd(m.date).getTime()-x0)/(x1-x0)*(w-8)+4).toFixed(1),P=k=>L.filter(m=>m[k]).map(m=>X(m)+','+Y(m[k])).join(' ');return `<svg class="spk" viewBox="0 0 ${w} ${h}" role="img" aria-label="${n1(L[0].v)} değerinden ${n1(L.at(-1).v)} değerine"><polyline points="${P('v')}"/>${L.some(m=>m.v2)?`<polyline class="b" points="${P('v2')}"/>`:''}<circle cx="${X(L.at(-1))}" cy="${Y(L.at(-1).v)}" r="3.5"/></svg><p class="spx"><small>${fmt(L[0].date,'k')}</small><small>${fmt(L.at(-1).date,'k')}</small></p>`}
function vMeas(){const by={};for(const m of all('meas').sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')))(by[m.kind]||=[]).push(m);const K=Object.keys(MS).filter(k=>by[k]);
  return K.length?`<div class="hgr">${K.map(k=>{const L=by[k].slice(-60),l=L.at(-1),o=L.find(m=>diff(m.date,l.date)<=30)||l,df=l.v-o.v;return `<section class="hc1"><header><h3>${MS[k][0]}</h3><button class="ib" data-a="newmeas" data-k="${k}" aria-label="${MS[k][0]} ekle">${ic('plus')}</button></header><button class="mvl" data-a="meash" data-k="${k}"><b>${mv(l)}</b> ${MS[k][1]} <small>${rel(l.date)}${Math.abs(df)>=.1&&k!=='tansiyon'?`, 30 günde ${df>0?'+':''}${n1(df)}`:''}</small></button>${line(L)}</section>`}).join('')}</div>`:`<div class="blank">${ic('activity')}<p>Kilo, tansiyon, kan şekeri, uyku ve ateşini yaz; değişimini çizgi olarak gör. Doktora gösterilecek döküm de alabilirsin.</p><button class="btn pri" data-a="newmeas">Ölçüm ekle</button></div>`}
A.newmeas=el=>measForm({kind:el?.dataset?.k});
function measForm(r={}){let k=r.kind||conf('lastM','kilo');const e=!!r.id,el=sheet(e?'Ölçüm':'Yeni ölçüm',`<div class="spg">${Object.entries(MS).map(([v,[t,,i]])=>`<button type="button" data-mk="${v}">${ic(i)}<span>${t}</span></button>`).join('')}</div><div class="dt2"><label class="f"><span class="v1"></span><input name="v" inputmode="decimal" autofocus value="${r.v?n1(r.v,2).replace(/\./g,''):''}"></label><label class="f vb"><span>Küçük tansiyon</span><input name="v2" inputmode="decimal" value="${r.v2||''}"></label></div><div class="dt2"><label class="f"><span>Gün</span><input type="date" name="date" value="${r.date||S.hd||today()}"></label><label class="f"><span>Saat</span><input type="time" name="time" value="${r.time||hm(Date.now())}"></label></div><label class="f"><span>Not</span><input name="notes" value="${esc(r.notes||'')}" placeholder="Aç karnına, spordan sonra"></label>`,{cls:'small',foot:`${e?'<button class="btn danger" data-del>Sil</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
  const dr=()=>{$$('[data-mk]',el).forEach(b=>b.classList.toggle('on',b.dataset.mk===k));$('.v1',el).textContent=k==='tansiyon'?'Büyük tansiyon':`${MS[k][0]} (${MS[k][1]})`;$('.vb',el).hidden=k!=='tansiyon'};dr();el.addEventListener('click',x=>{const b=x.target.closest('[data-mk]');if(b){k=b.dataset.mk;dr()}});if(e)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,MS[r.kind][0])};
  $('[data-ok]',el).onclick=()=>{let v=num(val(el,'v')),v2=num(val(el,'v2'));if(!(v>0)){$('[name=v]',el).focus();return toast('Değeri yaz')}if(k==='tansiyon'){if(v<30)v*=10;if(v2&&v2<20)v2*=10}setConf('lastM',k);put({...r,type:'meas',kind:k,title:MS[k][0],v,v2:k==='tansiyon'?v2:null,date:val(el,'date')||today(),time:val(el,'time'),notes:val(el,'notes')});el.close();toast('Kaydedildi')}}
A.meash=el=>{const k=el.dataset.k,L=all('meas').filter(m=>m.kind===k).sort((a,b)=>b.date.localeCompare(a.date)||(b.time||'').localeCompare(a.time||''));const s=sheet(MS[k][0],L.slice(0,200).map(m=>`<div class="row"><button class="rb" data-id="${m.id}"><b>${mv(m)} ${MS[k][1]}</b><small>${fmt(m.date,'g')} ${m.time||''}${m.notes?' · '+esc(m.notes):''}</small></button></div>`).join(''),{foot:`<button class="btn" data-csv>${ic('download')}Excel’e aktar</button>`});s.addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){s.close();measForm(get(b.dataset.id))}if(e.target.closest('[data-csv]'))A._save(new Blob(['\ufeffGün;Saat;Değer;Küçük;Not\r\n'+L.map(m=>[m.date,m.time||'',n1(m.v,2),m.v2?n1(m.v2):'','"'+(m.notes||'').replace(/"/g,'""')+'"'].join(';')).join('\r\n')],{type:'text/csv'}),MS[k][0]+'.csv')})};
// ---- hedefler
A.hset=()=>{const p=conf('hp',{}),G=goals(),el=sheet('Hedefler ve bilgiler',`<p class="hint">Kalori hedefini hesaplamak için kullanılır.</p><div class="dt2"><label class="f"><span>Boy (cm)</span><input name="h" inputmode="numeric" value="${p.h||''}"></label><label class="f"><span>Kilo (kg)</span><input name="w" inputmode="decimal" value="${n1(G.w,1)}"></label></div><div class="dt2"><label class="f"><span>Yaş</span><input name="age" inputmode="numeric" value="${p.age||''}"></label><div class="f"><span>Cinsiyet</span>${seg('sex',p.sex||'e',[['e','Erkek'],['k','Kadın']])}</div></div><label class="f"><span>Hareketlilik</span><select name="act">${[[1.2,'Çoğunlukla oturuyorum'],[1.375,'Az hareketli'],[1.55,'Haftada 3-5 gün spor'],[1.725,'Hemen her gün spor']].map(([v,t])=>`<option value="${v}" ${+(p.act||1.375)===v?'selected':''}>${t}</option>`).join('')}</select></label><div class="f"><span>Amaç</span>${seg('aim',p.aim||0,[[-1,'Kilo vermek'],[0,'Korumak'],[1,'Kas ve kilo almak']])}</div><div class="dt2"><label class="f"><span>Kalori hedefi (boşsa hesaplanır)</span><input name="kcal" inputmode="numeric" value="${p.kcal||''}" placeholder="${G.auto}"></label><label class="f"><span>Günlük su (bardak)</span><input name="water" inputmode="numeric" value="${G.water}"></label></div><label class="f"><span>Haftalık spor (dakika)</span><input name="min" inputmode="numeric" value="${G.min}"></label>${sw('wrem',conf('wrem',false),'Su içmeyi hatırlat','10:00 ile 20:00 arasında iki saatte bir')}<p class="hint">Bunlar genel hesaplardır, doktor veya diyetisyen önerisinin yerini tutmaz.</p>`,{foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
  $('[data-ok]',el).onclick=()=>{const w=num(val(el,'w'));setConf('hp',{h:num(val(el,'h')),age:num(val(el,'age')),sex:val(el,'sex'),act:+val(el,'act'),aim:+val(el,'aim'),kcal:num(val(el,'kcal')),water:num(val(el,'water'))||8,min:num(val(el,'min'))||150,w});setConf('wrem',val(el,'wrem'));if(w&&Math.abs(w-G.w)>.05)put({type:'meas',kind:'kilo',title:'Kilo',v:w,date:today(),time:hm(Date.now())});el.close();A._heavy?.();render()}};
