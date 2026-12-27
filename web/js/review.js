import {$,esc,today,addD,fmt} from './util.js';
import {A,sheet,toast,ask,val} from './ui.js';
import {flush,all,get,put,patch,trash,conf,setConf} from './store.js';

const deck=f=>all('flash').filter(c=>!f||c.folder===f).sort((a,b)=>a.due.localeCompare(b.due));
export const dueCount=f=>deck(f).filter(c=>c.due<=today()).length;
const folder=()=>all('folder').find(f=>f.id===conf('studyFolder'))?.id;
A.pdfCard=(answer,source,page)=>edit({answer,source,page,folder:get(source)?.folder});
function edit(card,refresh){
 const el=sheet('Tekrar kartı',`<label class="f"><span>Soru</span><textarea rows="3" name="question" autofocus>${esc(card.title||'')}</textarea></label>
 <label class="f"><span>Cevap</span><textarea rows="5" name="answer">${esc(card.answer||'')}</textarea></label>
 <label class="f"><span>Ders klasörü</span><select name="folder"><option value="">Genel</option>${all('folder').map(f=>`<option value="${esc(f.id)}" ${card.folder===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label>`,
 {foot:`${card.id?'<button class="btn danger" data-remove>Sil</button>':''}<button class="btn pri" data-save>Kartı kaydet</button>`});
 if(card.id)$('[data-remove]',el).onclick=async()=>{if(await ask('Kartı sil','Kart çöp kutusuna taşınacak.','Sil',true)){trash(card.id);el.close();refresh?.()}};
 $('[data-save]',el).onclick=()=>{
  const title=val(el,'question'),answer=val(el,'answer');
  if(!title||!answer)return toast('Soruyu ve cevabı doldur.');
  put({type:'flash',due:today(),...card,title,answer,folder:val(el,'folder')});
  flush();el.close();refresh?.();toast('Kart kaydedildi')
 }
}
A.review=()=>{
 let f=folder();
 const el=sheet('Tekrar kartları','<div class="deck"></div>',{foot:'<button class="btn" data-scope></button><button class="btn pri" data-create>Yeni kart</button>'});
 const box=$('.deck',el);
 function draw(){
  const list=deck(f),due=list.filter(c=>c.due<=today());
  $('[data-scope]',el).textContent=f?'Tüm dersler':'Seçili ders';
  $('[data-scope]',el).hidden=!folder();
  box.innerHTML=`<p class="hint">${esc(get(f)?.name||'Tüm dersler')} · Bugün ${due.length} / ${list.length} kart</p>
   ${due.length?'<button class="btn pri" data-start>Tekrara başla</button>':list.length?'<p>Bugünkü tekrarlar tamam.</p>':'<p>Yeni kart ekle veya PDF’de metin seçip kart simgesine dokun.</p>'}
   ${list.some(c=>c.hard)?'<button class="btn" data-hard>Zorlandıklarım</button>':''}
   ${list.map(c=>`<button class="li" data-edit="${esc(c.id)}"><span>${esc(c.title)}<small>${fmt(c.due,'g')}${c.page?' · s. '+c.page:''}</small></span></button>`).join('')}`;
  box.onclick=async e=>{
   if(e.target.closest('[data-hard]'))return show(list.filter(c=>c.hard));
   if(e.target.closest('[data-start]'))return show(due);
   const b=e.target.closest('[data-edit]');if(b)edit(get(b.dataset.edit),draw)
  }
 }
 function show(queue){
  const c=queue.shift();if(!c)return draw();
  const gap=c.gap||1,intervals=[0,1,Math.max(2,Math.round(gap*2)),Math.max(4,Math.round(gap*3))];
  box.innerHTML=`<small>${queue.length+1} kart kaldı</small><h3>${esc(c.title)}</h3>
    <button class="btn pri" data-reveal>Cevabı göster</button>
    <div hidden><p>${esc(c.answer)}</p>${get(c.source)&&!get(c.source).trash?`<button class="lk" data-source>PDF’ye git · s. ${c.page}</button>`:''}
    <div class="grades">${['Unuttum','Zor','Orta','Kolay'].map((t,i)=>`<button class="btn" data-rate="${i}">${t} · ${i?intervals[i]+' gün':'tekrar'}</button>`).join('')}</div></div>`;
  box.onclick=async e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-reveal')){b.hidden=true;b.nextElementSibling.hidden=false;return}
   if(b.hasAttribute('data-source')){el.close();return A.note({dataset:{id:c.source,page:c.page}})}
   const days=intervals[b.dataset.rate];if(days==null)return;
   patch(c.id,{hard:+b.dataset.rate<2,gap:days,due:addD(today(),days),reviews:(c.reviews||0)+1});
   box.onclick=null;if(!days)queue.push(get(c.id));await flush();show(queue)
  }
 }
 $('[data-create]',el).onclick=()=>edit({folder:f},draw);
 $('[data-scope]',el).onclick=()=>{f=f?null:folder();draw()};draw()
};

A.gradeCalc=()=>{
 const key='grades:'+(folder()||'general'),values=conf(key,[null,40,60,0,null]);
 const labels=['Vize / dönem içi','Vize ağırlığı (%)','Geçme notu','Final barajı','Final','Bütünleme'];
 const el=sheet('Final ve bütünleme',`<p class="hint">${esc(get(folder())?.name||'Genel')} · Bu cihazda saklanır. Son iki alan isteğe bağlıdır. Bütünleme finalin yerine geçer ve aynı baraja tabidir.</p>
 <div class="grades">${labels.map((t,i)=>`<label class="f"><span>${t}</span><input type="number" min="0" max="100" step="any" name="g${i}" value="${esc(String(values[i]??''))}"></label>`).join('')}</div><p class="gradeResult" aria-live="polite"></p>`,
 {foot:'<button class="btn pri" data-x>Tamam</button>'});
 const calculate=()=>{
  const nums=labels.map((_,i)=>{const v=val(el,'g'+i);return v===''?null:Number(v)});
  const [mid,w,target,min,final,retake]=nums,out=$('.gradeResult',el);
  if(nums.slice(0,4).includes(null)||nums.some(x=>x!=null&&(!Number.isFinite(x)||x<0||x>100))||w===100){
   out.textContent='İlk dört alanı doldur. Vize ağırlığı %100’den az olmalı.';return
  }
  setConf(key,nums);
  const need=Math.ceil(Math.max(min,(100*target-mid*w)/(100-w))-1e-9);
  out.textContent=(need>100?'Bu ağırlıklarla hedefe ulaşılamıyor.':'Final veya bütünleme için en az '+need)+' · Ağırlık %'+(100-w);
  for(const [label,score] of [['Final',final],['Bütünleme',retake]]){
   if(score==null)continue;
   const avg=(mid*w+score*(100-w))/100;
   out.textContent+='\n'+label+' ortalaması '+avg.toLocaleString('tr-TR')+' ('+(score<min?'Baraj altında':avg>=target?'Geçer':'Hedef altında')+')'
  }
 };
 el.oninput=calculate;calculate()
}

// Kredi ve not kullanıcının girdiği değerlerdir. Kuruma göre değişen harf notlarını dönüştürme.
A.academic=()=>{
 const key='academicRows',saved=conf(key,[]);
 const plans=all('study'),complete=plans.filter(x=>x.done).length;
 const minutes=all('focus').reduce((sum,r)=>sum+(+r.min||0),0);
 const el=sheet('Akademik ilerleme',`<p>${minutes} dk odaklanma${plans.length?' · '+complete+' / '+plans.length+' çalışma tamamlandı':''}</p>
 ${plans.length?`<progress style="width:100%" value="${complete}" max="${plans.length}"></progress>`:''}
 <h3>Kredi ağırlıklı ortalama</h3>
 <p class="hint">100 üzerinden ders notlarını gir. Boş notlar ortalamaya katılmaz. Bu cihazda saklanır.</p>
 <datalist id="academicNames">${all('folder').map(f=>`<option value="${esc(f.name)}"></option>`).join('')}</datalist>
 <div class="creditRows"></div><button class="btn sm" data-add>Ders ekle</button>
 <p class="gradeResult" aria-live="polite"></p>`,
 {foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-save>Kaydet</button>'});
 const list=$('.creditRows',el);
 function add(row={}){
  const line=document.createElement('div');
  line.className='creditRow';
  line.innerHTML=`<label class="f"><span>Ders</span><input list="academicNames" name="course" maxlength="120"></label>
    <label class="f"><span>Kredi</span><input type="number" min="0.01" step="any" name="credit"></label>
    <label class="f"><span>Not</span><input type="number" min="0" max="100" step="any" name="mark"></label>
    <button class="ib" aria-label="Dersi kaldır" data-remove>×</button>`;
  for(const input of line.querySelectorAll('input'))input.value=row[input.name]??'';
  list.append(line);return line
 }
 function calculate(save=false){
  let points=0,total=0,invalid=false;
  const rows=[];
  for(const line of list.children){
   const [course,credit,mark]=line.querySelectorAll('input');
   const used=!!(course.value.trim()||credit.value||mark.value||credit.validity.badInput||mark.validity.badInput);
   course.required=credit.required=used;
   course.setCustomValidity(used&&!course.value.trim()?'Ders adını gir.':'');
   if(!used)continue;
   for(const input of [course,credit,mark]){
    if(!input.validity.valid){
     if(save&&!invalid)input.reportValidity();
     invalid=true
    }
   }
   rows.push({course:course.value.trim(),credit:credit.value,mark:mark.value});
   if(mark.value!==''){points+=mark.valueAsNumber*credit.valueAsNumber;total+=credit.valueAsNumber}
  }
  $('.gradeResult',el).textContent=invalid?'Ders adını, krediyi ve not aralığını kontrol et.':total?
   'Ortalama '+(points/total).toLocaleString('tr-TR',{maximumFractionDigits:2})+' / 100 · '+total.toLocaleString('tr-TR')+' kredi':'Henüz not girilmedi.';
  if(save&&!invalid){setConf(key,rows);el.close()}
 }
 saved.forEach(add);
 if(!saved.length)add();
 list.oninput=()=>calculate();
 list.onclick=e=>{const b=e.target.closest('[data-remove]');if(b){b.parentElement.remove();calculate()}};
 $('[data-add]',el).onclick=()=>$('input',add()).focus();
 $('[data-save]',el).onclick=()=>calculate(true);
 calculate()
};
