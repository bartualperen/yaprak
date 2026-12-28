// Calendar suggestions run only when requested. Check all spaces and hidden calendars.
import {$,$$,ic,esc,today,fmt,addD,m2t,t2m} from './util.js';
import {A,S,sheet,toast,render} from './ui.js';
import {days,medDue} from './when.js';
import {conf,setConf} from './store.js';

const durations=[15,25,30,45,60,90,120];
const periods={day:['Gün boyu',480,1320],am:['Sabah',480,720],pm:['Öğleden sonra',720,1080],eve:['Akşam',1080,1320]};
const minute=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t2m(t):null;
export function busyRanges(items,meds=[]){
 const ranges=[];
 for(const {k,t,r,i=0,len=0,done} of items){
  if(done||k==='pay'||k==='doc')continue;
  if(r.allDay&&(k==='event'||k==='ext'))return [[0,1440]];
  const start=i?0:minute(t);
  if(start==null)continue;
  const end=i<len?1440:minute(r.stop);
  const estimate=k==='study'?Number(r.min)||45:k==='task'?15:60;
  ranges.push([start,end!=null&&end>start?end:Math.min(start+estimate,1440)])
 }
 for(const {t,v} of meds){
  const m=minute(t);if(!v&&m!=null)ranges.push([m,m+5])
 }
 return ranges.sort(([a],[b])=>a-b)
}
export function freeBlocks(ranges,from,to,duration){
 let cursor=from;
 const blocks=[];
 const gap=end=>{
  const start=Math.ceil(cursor/5)*5;
  if(end-start>=duration)blocks.push([start,end])
 };
 for(const [a,b] of ranges){
  if(a>=to)break;
  if(b<=cursor)continue;
  gap(a);cursor=Math.max(cursor,b)
 }
 gap(to);
 return blocks
}
export function available(d,min,period,now=new Date()){
 const [,from,to]=periods[period];
 const start=d===today()?Math.max(from,now.getHours()*60+now.getMinutes()):from;
 if(d<today()||start+min>to)return [];
 return freeBlocks(busyRanges(days(d,d,true)[d]||[],medDue(d)),start,to,min)
}
A.freeTime=b=>{
 const initial=b?.dataset?.d||S.sel||today();
 let d=initial<today()?today():initial;
 let min=Number(conf('slotMin',45)),period=conf('slotPeriod','day');
 if(!durations.includes(min))min=45;
 if(!Object.hasOwn(periods,period))period='day';
 const el=sheet('Boş zaman bul',`<div class="slotDate">
  <button class="ib" data-step="-1" aria-label="Önceki gün">${ic('chevron-left')}</button>
  <label><b></b><input type="date" aria-label="Planlanacak gün" min="${today()}"></label>
  <button class="ib" data-step="1" aria-label="Sonraki gün">${ic('chevron-right')}</button></div>
  <div class="dt2 slotFilters"><label class="f"><span>Süre</span><select name="duration">${durations.map(m=>`<option value="${m}">${m} dakika</option>`).join('')}</select></label>
  <label class="f"><span>Zaman aralığı</span><select name="period">${Object.entries(periods).map(([k,[label]])=>`<option value="${k}">${label}</option>`).join('')}</select></label></div>
  <div class="slots" aria-live="polite"></div>
  <details class="slotInfo"><summary>Nasıl hesaplanıyor?</summary>08.00–22.00 arasında tüm çalışma alanları ve gizli takvimler taranır. Tüm günlük etkinlikler günü kapatır. Saati olan hatırlatıcılara 15, bekleyen dozlara 5, bitişi olmayan etkinliklere ve sınavlara 60 dakika ayrılır. Çalışma oturumlarında kendi süreleri kullanılır. Ödemeler ve saatsiz görevler süre ayırmaz.</details>`,
  {cls:'small slotSheet',foot:`<button class="btn" data-event>${ic('calendar')}Etkinlik</button><button class="btn pri" data-study>${ic('timer')}Çalışma</button>`});
 const date=$('input',el),length=$('[name=duration]',el),windowSelect=$('[name=period]',el),out=$('.slots',el);
 length.value=min;windowSelect.value=period;
 let selected=null;
 function draw(){
  date.value=d;$('.slotDate b',el).textContent=fmt(d,'g');$('[data-step="-1"]',el).disabled=d<=today();
  const blocks=available(d,min,period);
  selected=blocks[0]?.[0]??null;
  out.innerHTML=blocks.length?`<div class="slotChoices">${blocks.map(([a,b])=>`<button data-slot="${a}" aria-pressed="${a===selected}"><b>${m2t(a)} – ${m2t(a+min)}</b><small>${m2t(a)}–${m2t(b)} boş</small>${ic('check')}</button>`).join('')}</div><label class="slotStart">Başlangıç saati<input type="time" value="${m2t(selected)}" step="300"></label>`:
   `<p class="empty">${min} dakikalık uygun aralık bulunamadı.</p><button class="btn" data-next>Sonraki uygun günü bul</button>`;
  for(const btn of $$('footer button',el))btn.disabled=!blocks.length
 }
 function selectTime(value){
  selected=value;
  for(const button of $$('[data-slot]',out))button.setAttribute('aria-pressed',String(+button.dataset.slot===value));
  $('input',out).value=value==null?'':m2t(value)
 }
 el.addEventListener('change',e=>{
  if(e.target===date){if(!date.value||date.value<today()){date.value=d;return}d=date.value}
  else if(e.target===length){min=+length.value;setConf('slotMin',min)}
  else if(e.target===windowSelect){period=windowSelect.value;setConf('slotPeriod',period)}
  else if(e.target.type==='time')return selectTime(minute(e.target.value));
  draw()
 });
 el.onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.step){d=addD(d,+btn.dataset.step);return draw()}
  if(btn.dataset.slot)return selectTime(+btn.dataset.slot);
  if(btn.hasAttribute('data-next')){
   for(let i=1;i<=14;i++){const next=addD(d,i);if(available(next,min,period).length){d=next;return draw()}}
   return toast('Önümüzdeki 14 gün içinde uygun saat bulunamadı.')
  }
  if(!btn.matches('[data-study],[data-event]'))return;
  const start=minute($('input',out)?.value);
  if(start==null||!available(d,min,period).some(([a,b])=>a<=start&&start+min<=b)){
   draw();return toast('Bu saate sığmıyor. Uygun aralıklardan birini seç.')
  }
  const time=m2t(start);el.close();
  if(btn.hasAttribute('data-study'))A._op.study({date:d,time,min});
  else A._quick({date:d,time,stop:m2t(start+min),kind:'event'})
 };
 draw()
};

const sizes={small:'Küçük',medium:'Orta',large:'Büyük'};
const layouts={auto:'Otomatik',titles:'Başlıklar',dots:'Noktalar'};
export function calendarStyle(){
 const h=document.documentElement.dataset;
 h.calendarSize=Object.hasOwn(sizes,conf('calendarSize'))?conf('calendarSize'):'small';
 h.calendarItems=Object.hasOwn(layouts,conf('calendarItems'))?conf('calendarItems'):'auto'
}
A.calDisplay=()=>{
 calendarStyle();
 const h=document.documentElement.dataset;
 const choices=(key,labels)=>`<div class="calChoices">${Object.entries(labels).map(([k,v])=>`<button data-setting="${key}" data-value="${k}" aria-pressed="${h[key]===k}">${esc(v)}</button>`).join('')}</div>`;
 const el=sheet('Takvim görünümü',`<h4>Takvim yazı boyutu</h4>${choices('calendarSize',sizes)}
  <div class="calSample" aria-hidden="true"><b>24</b><div><strong>Proje toplantısı</strong><small>14:30 – 15:30</small></div></div>
  <h4>Ay görünümünde kayıtlar</h4>${choices('calendarItems',layouts)}
  <p class="hint">Otomatik seçildiğinde dar ekranlarda renkli noktalar, geniş ekranlarda başlıklar görünür. Ayrıntılar için günü seç.</p>`,
  {cls:'small calPreferences',foot:'<button class="btn pri" data-x>Tamam</button>'});
 el.onclick=e=>{
  const b=e.target.closest('[data-setting]');if(!b)return;
  const {setting,value}=b.dataset;setConf(setting,value);calendarStyle();
  for(const x of $$('[data-setting]',el))x.setAttribute('aria-pressed',String(x.dataset.value===h[x.dataset.setting]));
  render()
 }
};
