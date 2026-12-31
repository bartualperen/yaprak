import {$,$$,AY,GUNK,addD,addM,diff,fmt,ic,today,wkStart} from './util.js';
import {conf} from './store.js';

// The native date inputs remain the only source of truth for save and repeat.
export function wireRange(form,setBase){
 const start=$('[name=date]',form),end=$('[name=end]',form);
 const panel=document.createElement('details');
 panel.className='rangePanel';
 panel.innerHTML=`<summary>${ic('calendar-days')} Tarih aralığı seç</summary>
  <div class="rangeHead"><button class="ib" type="button" data-shift="-1" aria-label="Önceki ay">${ic('chevron-left')}</button>
  <b></b><button class="ib" type="button" data-shift="1" aria-label="Sonraki ay">${ic('chevron-right')}</button></div>
  <div class="rangeDays"></div><div class="rangeInfo" aria-live="polite"></div>`;
 start.closest('.dt2').after(panel);
 const grid=$('.rangeDays',panel);
 let month,anchor;
 function mark(){
  const a=start.value,b=end.value||a;
  for(const [i,btn] of $$('button',grid).entries()){
   const d=btn.dataset.date,active=d>=a&&d<=b;
   btn.setAttribute('aria-pressed',String(active));
   btn.classList.toggle('joinLeft',active&&i%7!==0&&d>a);
   btn.classList.toggle('joinRight',active&&i%7!==6&&d<b)
  }
  $('.rangeInfo',panel).textContent=anchor?'Bitiş gününü seç · Tek gün için tekrar dokun':a&&b>=a?(diff(a,b)+1)+' gün · '+fmt(a,'k')+' – '+fmt(b,'k'):'Başlangıç gününü seç'
 }
 function draw(){
  const first=conf('first',1),day=wkStart(month,first);
  $('.rangeHead b',panel).textContent=AY[+month.slice(5,7)-1]+' '+month.slice(0,4);
  const count=7*Math.ceil(diff(day,addM(month,1))/7);
  grid.innerHTML=Array.from({length:7},(_,i)=>`<small>${GUNK[(i+first)%7]}</small>`).join('')+
   Array.from({length:count},(_,i)=>{
    const d=addD(day,i);
    return `<button type="button" data-date="${d}" aria-label="${fmt(d,'g')}" class="${d.slice(0,7)===month.slice(0,7)?'':'outside'}">${+d.slice(-2)}</button>`
   }).join('');
  mark()
 }
 function reset(){
  anchor=null;
  if(panel.open){month=(start.value||today()).slice(0,8)+'01';draw()}
 }
 panel.ontoggle=reset;
 for(const field of [start,end])field.addEventListener('change',reset);
 panel.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.dataset.shift){month=addM(month,+btn.dataset.shift);draw();return}
  const day=btn.dataset.date;
  const [a,b]=[anchor||day,day].sort();
  start.value=a;
  setBase(a);
  end.value=b;
  anchor=anchor?null:day;
  mark()
 }
}
