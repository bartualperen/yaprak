import {conf} from './store.js';
import {A} from './ui.js';
import {hm,ic,esc,today,addD,rel,money} from './util.js';
import {medDue,payAmt} from './when.js';
import {calendarDays} from './spaces.js';

const labels={trip:['plane','Seyahat'],lesson:['graduation-cap','Ders'],task:['bell','Görev'],med:['pill','İlaç'],pay:['credit-card','Ödeme']};
export function upNext(){
 const start=today(),now=hm(Date.now()),end=addD(start,6);
 const plan=calendarDays(start,end),chosen=new Map();
 for(let d=start;d<=end&&chosen.size<Object.keys(labels).length;d=addD(d,1)){
  const items=(plan[d]||[]).filter(x=>labels[x.k]&&!x.done);
  if(!chosen.has('med'))for(const x of medDue(d))if(!x.v)items.push({...x,k:'med',s:d});
  items.sort((a,b)=>(a.t||'24').localeCompare(b.t||'24'));
  for(const x of items){
   if(chosen.has(x.k)||x.k==='trip'&&x.s<start||x.k==='lesson'&&d===start&&x.r.stop<=now)continue;
   chosen.set(x.k,x)
  }
 }
 const priority=x=>x.s!==start?4:x.k==='lesson'&&x.t<=now?0:x.t&&x.t>=now?1:x.t?2:3;
 const ordered=[...chosen.values()].sort((a,b)=>priority(a)-priority(b));
 const row=({k,r,s,t},index)=>{
  const current=k==='lesson'&&s===start&&t<=now;
  const late=!current&&t&&s===start&&t<now;
  const when=(current?'Şu anda':late?'Saati geçti':rel(s))+(t?' · '+t:'');
  const cost=k==='pay'&&!conf('maskCash')?' · '+money(payAmt(r,s),r.cur):'';
  return `<button class="nextEntry" data-lead="${index===0&&s===start}" data-a="nextEntry" data-k="${k}" data-id="${esc(r.id)}" data-s="${s}" data-d="${s}" data-t="${esc(t)}">
    ${ic(labels[k][0])}<span><small>${labels[k][1]}</small><b>${esc(r.title)}</b><time>${esc(when+cost)}</time></span></button>`
 };
 return chosen.size?`<section class="nextUp"><h3>Sıradaki <small>${now<'12:00'?'Sabah':now<'18:00'?'Öğleden sonra':'Akşam'} · 7 gün</small></h3><div>${ordered.map(row).join('')}</div></section>`:''
}
A.nextEntry=b=>{
 const k=b.dataset.k;
 if(k==='lesson')return A.lessonRead(b);
 if(k==='med')return A.doseInfo(b);
 return A.open(b)
};
