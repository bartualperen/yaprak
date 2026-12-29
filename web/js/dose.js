import {tactile} from './tactile.js';
// All dose views share the same date + planned time key with alarms and the calendar.
import {$,$$,esc,ic,color,addD,wkStart,fmt,today,hm,ds,GUNK,dow,pd} from './util.js';
import {A,S,toast,sheet,render,ask,val,calm} from './ui.js';
import {get,patch,conf,setConf,batch} from './store.js';
import {medDue,medLeft} from './when.js';
const shapes={capsule:'Kapsül',round:'Tablet',oval:'Oval',gel:'Yumuşak kapsül',bottle:'Şurup',drop:'Damla'};
const form=r=>Object.hasOwn(shapes,r.shape)?r.shape:'capsule';
const tint=r=>color(r.color||'#0b8a8f');
const food=r=>({tok:'Tok karnına',ac:'Aç karnına'}[r.food]||'');
const key=(d,t)=>d+'T'+t;
const count=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
const moving=()=>!calm()&&conf('doseMotion',true)&&!navigator.connection?.saveData;
export function pill(r){
 const fill=r.stock!=null&&r.stockMax?Math.max(0,Math.min(100,r.stock*100/r.stockMax)):65;
 return `<i aria-hidden="true" class="pillArt ${form(r)}" style="--drug:${tint(r)};--tip:${color(r.tip||'#f8f6ed')};--fill:${fill}%"></i>`
}
export function shapeField(r){
 return `<div class="f"><span>Görünüm · temsili</span><div class="pillChoice">${Object.entries(shapes).map(([k,n])=>`<label><input type="radio" name="shape" value="${k}" ${form(r)===k?'checked':''}>${pill({...r,shape:k})}<span>${n}</span></label>`).join('')}</div></div><label class="tipPick">Kapsülün ikinci rengi<input type="color" name="tip" value="${color(r.tip||'#f8f6ed')}"></label>`
}
export function wireShape(el){
 const draw=()=>{
  $('.tipPick',el).hidden=val(el,'shape')!=='capsule';
  for(const art of $$('.pillArt',el)){
   art.style.setProperty('--tip',val(el,'tip'));art.style.setProperty('--drug',val(el,'color'))
  }
 };
 el.addEventListener('input',draw);draw()
}
export function takeMed(id,k,v){
 const r=get(id);if(!r||r.trash||r.type!=='med')return false;
 const log={...r.log},used={...r.stockUsed},was=log[k]||0;
 const next=v??(was?0:Date.now());
 if(was===next)return false;
 if(next)log[k]=next;else delete log[k];
 const p={log,stockUsed:used};
 if(was>0&&next<=0){
  if(r.stock!=null)p.stock=+(r.stock+(used[k]??r.per??1)).toFixed(2);
  delete used[k]
 }else if(was<=0&&next>0){
  const amount=r.stock==null?0:Math.min(r.stock,Math.max(0,r.per||1));
  used[k]=amount;
  if(r.stock!=null)p.stock=+(r.stock-amount).toFixed(2)
 }
 patch(id,p);
 return true
}
function commit(items,d,skip=false){
 const changes=[];
 batch(()=>{
  for(const {r,t,v} of items){
   const k=key(d,t),latest=get(r.id);if(!latest||latest.trash)continue;
   const current=medDue(d,latest).find(x=>x.r.id===r.id&&x.t===t);
   if(!current||current.v!==v||d>today())continue;
   const n=skip?-1:v?0:Date.now();
   if(takeMed(r.id,k,n))changes.push({id:r.id,k,n,v})
  }
 });
 if(!changes.length)return toast('Kayıt değişmiş. Güncel durumu kontrol et.');
 if(moving())try{navigator.vibrate?.(10)}catch{}
 const low=changes.filter(x=>x.n>0).map(x=>get(x.id)).filter(r=>r.stock!=null&&medLeft(r)<=(r.low??5));
 const msg=(skip?'Atlandı':changes[0].n?changes.length+' doz kaydedildi':'Kayıt geri alındı')+(low.length?' · '+low.map(r=>r.title+' '+count(r.stock)+' adet').join(', '):'');
 toast(msg,'Geri al',()=>{
  batch(()=>{for(const {id,k,n,v} of changes)if((get(id)?.log?.[k]||0)===n)takeMed(id,k,v)})
 })
}
function item(b){
 const {id,d,t}=b.dataset,r=get(id);
 if(!r||r.trash)return;
 return medDue(d,r).find(x=>x.t===t)
}
let burst;
A.med=b=>{
 const x=item(b);if(!x||b.disabled||b.dataset.d>today())return;
 if(b.dataset.state!=null&&Number(b.dataset.state)!==x.v)return;
 if(!x.v&&moving())burst={id:x.r.id,k:key(b.dataset.d,x.t),until:performance.now()+550};
 commit([x],b.dataset.d)
};
A.doseGroup=async b=>{
 const {d,t}=b.dataset;
 if(d>today())return;
 const list=medDue(d).filter(x=>x.t===t&&!x.v);
 if(!list.length)return;
 if(await ask(t+' · '+list.length+' doz',list.map(x=>x.r.title+' ('+x.r.dose+')').join(', ')+' için “Aldım” kaydı oluşturulsun mu?','Aldım')){
  if(list.some(x=>get(x.r.id)!==x.r))return toast('İlaç listesi değişti. Tekrar kontrol et.');
  commit(list,d)
 }
};
A.doseInfo=b=>{
 const x=item(b);if(!x)return;
 const {r,t,v}=x,d=b.dataset.d;
 const el=sheet(r.title,`<div class="doseInfo">${pill(r)}<b>${fmt(d,'g')} · ${t}</b><p>${esc([r.dose,food(r)].filter(Boolean).join(' · '))}</p><small>Görsel temsilidir</small></div>
 ${r.notes?'<p>'+esc(r.notes)+'</p>':''}
 ${r.stock!=null?'<p>Stok · '+count(r.stock)+' adet</p>':''}
 <p class="hint">${v>0?'Alındı · '+fmt(new Date(v).getFullYear()>2000?ds(new Date(v)):d,'k')+' '+hm(v):v<0?'Atlandı':'Planlandı'}</p>
 <button class="btn" data-edit>${ic('pencil')}İlacı düzenle</button>`,
 {cls:'small',foot:d>today()?'':v?'<button class="btn" data-reset>Kaydı geri al</button>':'<button class="btn" data-skip>Atladım</button><button class="btn pri" data-mark>Aldım</button>'});
 $('[data-edit]',el).onclick=()=>{el.close();A.editmed(b)};
 el.addEventListener('click',e=>{const a=e.target.closest('[data-skip],[data-mark],[data-reset]');if(a){el.close();commit([x],d,a.hasAttribute('data-skip'))}})
};
A.doseDate=b=>{S.doseBin=null;S.hd=b.dataset.d;S.ht='ilac';render()};
A.doseWeek=()=>{S.doseWeek=!S.doseWeek;S.doseBin=null;setConf('weekCase',S.doseWeek);render()};
A.doseEffects=()=>{setConf('doseMotion',!conf('doseMotion',true));render()};
function one(x,d){
 const {r,v,t}=x,attrs=`data-id="${esc(r.id)}" data-d="${d}" data-t="${t}" data-state="${v}"`;
 const pop=burst?.id===r.id&&burst.k===key(d,t)&&performance.now()<burst.until;
 const label=v>0?(v>1?hm(v):'Alındı'):v<0?'Atlandı':'Aldım';
 return `<article class="doseCell ${v>0?'taken':v<0?'skipped':''} ${pop?'burst':''}">
 <button class="doseFace" data-a="doseInfo" ${attrs}><span class="shell">${pill(r)}</span><b>${esc(r.title)}</b><small>${esc([r.dose,food(r)].filter(Boolean).join(' · '))}</small></button>
 ${d>today()&&!v?'<small>Planlı</small>':`<button class="btn sm ${v?'':'pri'}" data-a="${v?'doseInfo':'med'}" ${attrs} aria-label="${esc(r.title+' '+t+' '+(v>0?'Alındı ':'')+label)}">${v?ic(v>0?'check':'x'):''}${label}</button>`}</article>`
}
export function packs(d,items,filtered=false){
 const groups=new Map();
 for(const x of items){if(!groups.has(x.t))groups.set(x.t,[]);groups.get(x.t).push(x)}
 return [...groups].map(([t,L])=>{
  const left=L.filter(x=>!x.v),full=L.every(x=>x.v>0);
  return `<div class="dosePack ${full?'fullPack':''}"><div class="packTop"><b>${t}</b>
  ${left.length>1&&d<=today()?`<button class="btn sm" data-a="doseGroup" data-d="${d}" data-t="${t}">Tümünü aldım</button>`:`<small>${full?'✓ Alındı':!left.length?'Tamamlandı':d<today()||d===today()&&t<hm(Date.now())?'Saati geçti':'Planlı'}</small>`}</div>
  <div class="doseCells">${L.map(x=>one(x,d)).join('')}</div></div>`
 }).join('')||(filtered?'<p class="empty">Bu bölümde planlı doz yok.</p>':'<p class="empty">Bu gün için planlı doz yok.</p>')
}
// A lid only filters the list. Recording or skipping a dose still requires the existing action.
const periodLabels=['Öğleden önce','Öğleden sonra'];
const period=x=>Number(x.t>='12:00');
function weeklyCase(d,slot,week){
 return `<div class="weeklyCase" role="group" aria-label="Haftalık ilaç kutusu">
  ${periodLabels.map((label,n)=>week.map(({date,list})=>{
   const doses=list.filter(x=>period(x)===n);
   const waiting=doses.filter(x=>!x.v),selected=d===date&&slot===n;
   const name=fmt(date,'g')+' · '+label+' · '+(doses.length?waiting.length+' bekliyor':'Planlı doz yok');
   const highlight=selected||slot==null&&date===d&&n===Number(hm(Date.now())>='12:00');
   return `<button class="bin drawer ${highlight?'orange':''}" data-a="doseBin" data-d="${date}" data-half="${n}" aria-pressed="${selected}" aria-label="${esc(name)}" title="${esc(name)}">
    ${waiting.slice(0,3).map(x=>pill(x.r)).join('')}
    ${!waiting.length&&doses.length?ic(doses.every(x=>x.v>0)?'check':'x'):''}
    <i class="lid">${!doses.length?ic(n?'moon':'sun'):''}</i>
   </button>`
  }).join('')).join('')}
 </div>
 <div class="caseKey">${slot==null?`<span>${ic('sun')} Üst · 12.00 öncesi</span><span>${ic('moon')} Alt · 12.00 sonrası</span>`:`<span>${ic(slot?'moon':'sun')}${periodLabels[slot]}</span><button data-a="doseDate" data-d="${d}">Tüm günü göster ${ic('x')}</button>`}</div>`
}
A.doseBin=b=>{
 const {d,half}=b.dataset;
 const closing=b.getAttribute('aria-pressed')==='true';
 S.hd=d;S.doseBin=closing?null:{d,slot:+half};render();
 const next=$('.weeklyCase [data-d="'+d+'"][data-half="'+half+'"]');
 next?.focus({preventScroll:true});
 if(!next||!moving())return;
 const opts={duration:480,easing:'cubic-bezier(.18,.75,.22,1.09)'};
 const shut='rotateX(0deg)',open='rotateX(107deg)';
 $('.lid',next).animate({transform:closing?[open,shut]:[shut,open]},opts);
 if(!closing)$$('.pillArt',next).forEach((p,i)=>p.animate([
  {translate:'0 -4px',rotate:'-14deg'},{translate:'0 3px',rotate:'8deg',offset:.5},{translate:'0 0',rotate:'0deg'}
 ],{duration:450,delay:60+i*55,easing:'ease-out'}))
};
function tray(d,week){
 const compact=tactile()||!S.doseWeek;
 return `<div class="doseTray ${compact?'':'expanded'}">${week.map(({date:day,list:L})=>{
  const done=L.filter(x=>x.v>0).length;
  const half=pm=>{
   const items=L.filter(x=>(x.t>='12:00')===pm),active=items.some(x=>!x.v);
   return `<span class="bin ${active?'filled':''}">${items.filter(x=>!x.v).slice(0,3).map(x=>pill(x.r)).join('')}${items.length&&!active?ic(items.every(x=>x.v>0)?'check':'x'):''}<i></i></span>`
  };
  return `<button data-a="doseDate" data-d="${day}" aria-pressed="${day===d}" aria-label="${fmt(day,'g')} · ${done} / ${L.length} alındı">
  <span>${GUNK[dow(day)]}</span><b>${pd(day).getDate()}</b><span class="doseDots">${L.slice(0,4).map(x=>`<i class="${x.v>0?'fill':x.v<0?'miss':''}" style="--dot:${tint(x.r)}"></i>`).join('')}</span>${compact?'':half(false)+half(true)}</button>`
 }).join('')}</div>`
}
export function medicine(d,list){
 S.doseWeek??=conf('weekCase',tactile());
 const showCase=tactile()&&S.doseWeek;
 if(!showCase||S.doseBin?.d!==d)S.doseBin=null;
 const slot=S.doseBin?.slot;
 const start=wkStart(d,conf('first',1));
 const week=Array.from({length:7},(_,i)=>{
  const date=addD(start,i);
  return {date,list:medDue(date)}
 });
 const M=week.find(day=>day.date===d).list,left=M.filter(x=>!x.v).length;
 return `<div class="medLayout ${moving()?'':'still'}"><div><div class="doseIntro"><div><small>${fmt(d,'g')}</small><h2>${left?left+' doz bekliyor':M.length?'Gün tamamlandı':'Doz planı'}</h2></div>
 <button class="ib" data-a="doseEffects" aria-label="İlaç animasyonları ve titreşim" aria-pressed="${conf('doseMotion',true)}">${ic('zap')}</button></div>
 <div class="doseTools"><button class="ib" data-a="hdn" data-n="-7" aria-label="Önceki hafta">${ic('chevron-left')}</button><button data-a="hdt">Bugün</button><button class="ib" data-a="hdn" data-n="7" aria-label="Sonraki hafta">${ic('chevron-right')}</button>
 <button class="btn sm" data-a="doseWeek" aria-expanded="${!!S.doseWeek}">${ic('calendar-days')}${S.doseWeek?'Küçült':'Haftalık kutu'}</button></div>
 ${tray(d,week)}${showCase?weeklyCase(d,slot,week):S.doseWeek?'<p class="trayKey">Üst sıra öğleden önce · Alt sıra öğleden sonra</p>':''}
 ${packs(d,slot==null?M:M.filter(x=>period(x)===slot),slot!=null)}</div><div class="doseStock"><h3>İlaçlarım ve stok</h3>${list}</div></div>`
}
