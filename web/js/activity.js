import {$,$$,esc,ic,today,addD,fmt,GUNK,dow,num} from './util.js';
import {A,sheet,seg,val,toast,calm} from './ui.js';
import {all,put} from './store.js';
import {FOODS,SPOR} from './besin.js';
import {volume} from './life.js';

function history(type,end){
 const food=type==='meal',unit=food?'kcal':'kg',days=Array.from({length:7},(_,i)=>addD(end,i-6));
 const totals=new Map(days.map(d=>[d,0]));
 for(const r of all(type))if(totals.has(r.date))totals.set(r.date,totals.get(r.date)+(food?r.k:volume(r)));
 const max=Math.max(1,...totals.values());
 sheet('Son 7 gün',`<div class="lifeTile ${food?'blush':'lilac'}">
 <strong>${food?'Beslenme':'Toplam yük'} · ${fmt(days[0],'k')} – ${fmt(end,'k')}</strong>
 ${days.map(d=>`<div class="metric"><span>${GUNK[dow(d)]}</span><i><i style="width:${100*totals.get(d)/max}%"></i></i><b>${totals.get(d).toLocaleString('tr-TR')} ${unit}</b></div>`).join('')}</div>`,{cls:'small'})
}
const chartButton='<button class="btn sm" data-week>Son 7 gün</button>';
const foods=[
 ['Muz','<path fill="#f1a322" d="M7 33C29 42 42 24 40 8L45 6Q56 45 19 45Q7 42 7 33"/><path fill="#ffda41" d="M6 30Q33 37 39 12L38 4L43 3Q53 41 15 39L5 34Z"/><path fill="none" stroke="#fff4a4" stroke-width="2" d="M12 34Q34 39 41 16"/><path stroke="#876633" stroke-width="4" d="M38 5L43 4M6 31L5 35"/>'],
 ['Çilek','<path fill="#da2442" d="M8 19Q12 7 32 10T45 26Q31 52 22 48T8 19"/><path fill="#ff554a" d="M10 18Q24 6 36 17T21 43Q12 38 10 18"/><path fill="#479555" d="M7 9L20 10L18 2L27 8L34 1L33 9L46 11L31 14L25 21L21 14Z"/><path stroke="#ffde89" stroke-linecap="round" stroke-width="2.2" d="M16 19v2M24 25v2M34 20v2M19 30v2M30 31v2M25 38v2M39 26v2"/>'],
 ['Yulaf ezmesi','<path fill="#b28263" d="M4 24Q24 -6 48 24"/><path fill="#537195" d="M3 22Q3 47 26 47T49 22"/><ellipse fill="#efc58c" cx="26" cy="22" rx="23" ry="9"/><path stroke="#fff3ce" stroke-linecap="round" stroke-width="4" d="M8 21l5 -1M18 14l3 1M20 24l3 -1M27 17l3 -3M35 23l5 1M28 27h1"/>'],
 ['Süt, tam yağlı','<path fill="#fbfcff" stroke="#a5bad9" d="M17 6H35V16L41 24V45Q26 49 11 45V24L17 16Z"/><path fill="#618adb" d="M11 25H41V40H11ZM16 4H36V10H16Z"/><path fill="white" d="M26 26Q16 38 26 38T26 26"/><path stroke="#bacbe2" d="M35 22V44" stroke-width="3" opacity=".5"/>'],
 ['Yoğurt, yarım yağlı','<path fill="#8db9d5" d="M4 13L11 44Q26 51 41 44L48 13"/><ellipse fill="#d9ecff" cx="26" cy="14" rx="24" ry="9"/><ellipse fill="#fff" cx="26" cy="13" rx="20" ry="6"/><path stroke="#fff" stroke-width="5" d="M8 31Q26 39 44 31" fill="none"/>'],
 ['Elma','<path fill="#d72935" d="M26 14Q45 4 47 25T33 48L26 46Q8 55 5 29T26 14"/><path fill="#fa5444" d="M25 17Q47 5 41 31T10 38Q1 10 25 17"/><path stroke="#ffafa3" stroke-linecap="round" stroke-width="4" fill="none" d="M13 27Q12 21 18 20"/><path fill="#37844c" d="M26 11Q28 1 44 3Q42 13 26 11"/><path stroke="#794037" stroke-width="3" d="M26 17L22 4"/>']
].map(([name,path])=>({...FOODS.find(f=>f.n===name),label:name.split(',')[0],image:`<svg aria-hidden="true" viewBox="0 0 52 52">${path}</svg>`}));

A.quickShake=el=>{
 const date=el?.dataset.d||today(),items=[];
 const box=sheet('Karışım hazırla',`
  ${seg('slot','r',[['k','Kahvaltı'],['o','Öğle'],['a','Akşam'],['r','Ara öğün']])}
  <div class="mixArea">
   <div class="mixData"><small>${fmt(date,'k')} · Yaklaşık</small>
    <div aria-live="polite"><b>0</b> kcal</div><p></p>
    <button class="btn sm" data-undo>Geri al</button>
   </div>
   <div class="beaker" aria-hidden="true"><div class="cup"><div class="liquid"></div><div class="fruit"></div></div></div>
  </div>
  <div class="pantry">${foods.map((f,i)=>`<button data-mix="${i}" title="${esc(f.n)} · ${f.q}">${f.image}<b>${f.label}</b><small>${f.q.split(', ').at(-1)}<br>${f.k} kcal</small><em></em></button>`).join('')}</div>
  <p class="hint">Porsiyon eklemek için dokun. Süt tam yağlı, yoğurt yarım yağlı.</p>`,
  {cls:'small shakeSheet',head:chartButton,foot:'<button class="btn pri" data-save>Karıştır ve kaydet</button>'});
 const cup=$('.beaker',box),fruit=$('.fruit',box),save=$('[data-save]',box),undo=$('[data-undo]',box);
 const sum=key=>items.reduce((s,i)=>s+foods[i][key],0);
 function refresh(){
  $('.mixData b',box).textContent=sum('k').toLocaleString('tr-TR');
  $('.mixData p',box).innerHTML=`Protein · ${sum('p')} g<br>Karbonhidrat · ${sum('c')} g<br>Yağ · ${sum('f')} g`;
  $('.liquid',box).style.height=Math.min(items.length*12,87)+'%';
  $$('.pantry em',box).forEach((node,i)=>node.textContent=items.filter(x=>x===i).length||'');
  save.disabled=undo.disabled=!items.length;
  box.dirty=!!items.length
 }
 $('[data-week]',box).onclick=()=>history('meal',date);
 $('.pantry',box).onclick=e=>{
  const btn=e.target.closest('[data-mix]');if(!btn)return;
  const i=+btn.dataset.mix;
  if(items.length>=12)return toast('Bir karışım en fazla 12 porsiyon olabilir.');
  const n=items.length;
  fruit.insertAdjacentHTML('beforeend',`<span style="left:${[4,43,23][n%3]}%;bottom:${n*6}%;rotate:${n*71%90-45}deg">${foods[i].image}</span>`);
  items.push(i);refresh()
 };
 undo.onclick=()=>{items.pop();fruit.lastElementChild?.remove();refresh()};
 save.onclick=()=>{
  if(save.disabled)return;
  save.disabled=true;
  const q=foods.map((f,i)=>{const n=items.filter(x=>x===i).length;return n?n+' × '+f.label:''}).filter(Boolean).join(', ');
  put({type:'meal',date,slot:val(box,'slot'),title:'Karışım',q,n:1,k:sum('k'),p:sum('p'),c:sum('c'),f:sum('f')});
  const done=()=>{box.close();toast('Karışım kaydedildi')};
  if(calm()||!document.documentElement.hasAttribute('data-tactile'))return done();
  $('.sheet',box).inert=true;cup.classList.add('blending');setTimeout(done,420)
 };
 refresh()
};

export function startLift(bodyWeight){
 const date=today(),weights=Array.from({length:10},(_,i)=>(i+1)*5);
 const box=sheet('Ağırlık çalış',`
 <select name="move" aria-label="Hareket">${['Triceps itiş','Lat pulldown','Kablo çekiş','Biceps curl','Göğüs itiş','Squat'].map(t=>`<option>${t}</option>`).join('')}</select>
 <div class="liftRead"><strong aria-live="polite"></strong><button class="ib" data-minus aria-label="Bir tekrar çıkar">${ic('minus')}</button><button class="ib" data-plus aria-label="Bir tekrar ekle">${ic('plus')}</button></div>
 <div class="previous"></div>
 <div class="pulley">
  <div class="beam"></div><div class="post"></div>
  <div class="plates">${weights.map(kg=>`<button data-kg="${kg}" aria-label="${kg} kilogram"><span>${kg}</span><i></i></button>`).join('')}</div>
  <button class="cord" aria-label="Tekrar saymak için çek veya dokun"><span></span></button>
 </div>
 <p class="hint">Ağırlığı seç. Bir tekrar için ipi aşağı çek veya ipe dokun.</p>
 <div class="liftInputs"><label>Kg<input name="kg" inputmode="decimal" value="20"></label><label>Set<input type="number" min="1" max="99" name="sets" value="1"></label><label>Dakika<input type="number" min="1" max="1440" name="minutes" value="10"></label></div>`,
 {cls:'small liftSheet',head:chartButton,foot:'<button class="btn pri" data-save>Antrenmanı kaydet</button>'});
 const rope=$('.cord',box),machine=$('.pulley',box),weight=$('[name=kg]',box),save=$('[data-save]',box);
 let count=0,drag=null;
 const kg=()=>/^\d+(?:[,.]\d{1,2})?$/.test(weight.value.trim())?num(weight.value):null;
 function update(change=0){
  count=Math.max(0,Math.min(999,count+change));
  const load=kg(),ok=load>0&&load<=2000;
  $('.liftRead strong',box).textContent=(ok?load.toLocaleString('tr-TR'):'—')+' kg × '+count;
  $('[data-minus]',box).disabled=!count;save.disabled=!count||!ok;
  for(const b of $$('[data-kg]',box)){
   b.setAttribute('aria-pressed',String(+b.dataset.kg===load));
   b.classList.toggle('lifting',ok&&+b.dataset.kg<=load)
  }
  box.dirty=!!count
 }
 function previous(){
  const move=val(box,'move');
  const w=all('work').filter(w=>w.date<=date&&w.sets?.some(s=>s.t===move)).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created)[0];
  const s=w?.sets.find(s=>s.t===move);
  $('.previous',box).textContent=s?`Son çalışma · ${fmt(w.date,'k')} · ${s.kg} kg × ${s.r} · ${s.s} set`:'Set başına tekrar';
  weight.value=s?.kg||20;count=0;update()
 }
 function tap(){
  update(1);
  if(!calm()&&document.documentElement.hasAttribute('data-tactile')){
   machine.classList.add('rep');
   setTimeout(()=>machine.classList.remove('rep'),240)
  }
 }
 $('[name=move]',box).onchange=previous;
 $('[data-week]',box).onclick=()=>history('work',date);
 $('[data-minus]',box).onclick=()=>update(-1);
 $('[data-plus]',box).onclick=tap;
 weight.oninput=()=>update();
 for(const b of $$('[data-kg]',box))b.onclick=()=>{weight.value=b.dataset.kg;update()};
 rope.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  rope.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,y:e.clientY,max:0};machine.classList.add('pulling')
 };
 rope.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const px=Math.max(0,Math.min(54,e.clientY-drag.y));
  drag.max=Math.max(drag.max,px);
  machine.style.setProperty('--pull',px+'px')
 };
 function release(e){
  if(drag?.id!==e.pointerId)return;
  const distance=drag.max;drag=null;
  machine.style.removeProperty('--pull');machine.classList.remove('pulling');
  if(e.type==='pointerup'){
   if(distance>=32)update(1);
   else if(distance<6)tap()
  }
 }
 rope.onpointerup=rope.onlostpointercapture=rope.onpointercancel=release;
 rope.onclick=e=>{if(e.detail===0)tap()};
 save.onclick=()=>{
  if(save.disabled)return;
  const min=+val(box,'minutes'),s=+val(box,'sets');
  if(!Number.isInteger(s)||s<1||s>99||!Number.isInteger(min)||min<1||min>1440)return toast('Set ve süre için geçerli bir tam sayı gir.');
  const title='Ağırlık',met=SPOR.find(([name])=>name===title)[2];
  save.disabled=true;
  put({type:'work',title,date,min,km:0,kcal:Math.round(met*bodyWeight*min/60),kc:0,sets:[{t:val(box,'move'),s,r:count,kg:kg()}],notes:''});
  box.close();toast('Antrenman kaydedildi')
 };
 previous()
}
