import {$,$$,ic,esc,AY,today,fmt,diff,norm,num,money} from './util.js';
import {A,S,render,sheet,val,ask,toast,seg} from './ui.js';
import {all,put,patch,get,setConf,conf,onChange,addFile,gcFile,fileUrl} from './store.js';
import {toTry} from './lists.js';
import {undoTrash} from './forms.js';
import {places,modes,country,format,km,validate,summary,validDate,legs,cityCode,cityColor} from '../travel/model.js';

let year=Number(today().slice(0,4)),tab='pass',selected=null;
const flag=code=>`<img class="trFlag" alt="${esc(country(code))}" src="travel/flags/${code}.svg">`;
const path=t=>[t.from,t.to,...(t.stops||[]).map(s=>s.to)].map(k=>places[k][0]).join(' → ');
const routeKind=t=>t.oneWay?'Tek yön':'Gidiş dönüş';
let chosenCity=null;
const cityTag=id=>`<span class="trCode" style="--city:${cityColor(id)}">${cityCode(id)}</span>`;
function citiesPanel(data){
 const rows=[...data.stats.values()].sort((a,b)=>b.days-a.days||b.visits-a.visits||places[a.id][0].localeCompare(places[b.id][0],'tr'));
 return `<section class="trCities"><div class="trPaper">
  <header><h2>Şehirlerim</h2><b>${rows.length} şehir · ${data.countries.length} ülke</b></header>
  <div class="trRank">${rows.map(({id,visits,days})=>`<button data-city="${id}" aria-pressed="${id===chosenCity}">
   ${cityTag(id)}<span><b>${places[id][0]}</b><small>${country(places[id][1])} · ${visits} ziyaret</small></span>
   <strong>${days?days+' gün':'Geçiş'}</strong></button>`).join('')||'<p class="hint">Bir yolculuk eklediğinde varış şehirlerin burada görünür.</p>'}</div>
  ${rows.length?'<p class="hint">Şehri seçerek günlerini ve yolculuklarını süzebilirsin. Planlanan seyahatler dahildir.</p>':''}
 </div></section>`
}
const range=t=>fmt(t.date,'k')+(t.end===t.date?'':' – '+fmt(t.end,'k'));
const pack=t=>Array.isArray(t.pack)?t.pack.filter(x=>typeof x?.text==='string'):[];
const packed=t=>pack(t).filter(x=>x.done).length;
const asJourney=t=>({...t,start:t.date});
const valid=t=>t?.type==='trip'&&!t.trash&&!validate(asJourney(t),[]);
const journeys=()=>all('trip').filter(valid).map(asJourney);
const home=()=>conf('tripHome',false);
const defaultDate=()=>today().startsWith(String(year))?today():year+'-01-01';
const digits=n=>String(n).padStart(2,'0');

function monthGrid(i,data,details=false){
 const start=data.year+'-'+digits(i+1)+'-',length=new Date(Date.UTC(data.year,i+1,0)).getUTCDate();
 const offset=(new Date(start+'01').getUTCDay()+6)%7;
 let days='<span></span>'.repeat(offset);
 const byCity=tab==='cities',base=!byCity&&home();
 for(let n=1;n<=length;n++){
  const date=start+digits(n),t=data.days.get(date);
  const id=data.cityDays.get(date);
  const name=fmt(date,'k')+(id?' · '+places[id][0]:'');
  const css=t?(byCity?(chosenCity&&chosenCity!==id?'trFaded':''):t.id===selected?'trChosen':''):base?'trBase':'trVacant';
  const mark=t?(byCity?cityTag(id):flag(places[id][1])):base?flag('tr'):'<i></i>';
  days+=details?`<button class="${css}" data-day="${date}" aria-label="${name}">${n}${mark}</button>`:`<span class="${css}" title="${name}">${mark}</span>`
 }
 return '<div class="trDays">'+days+'</div>'
}
function ticket(t){
 const until=diff(today(),t.date),status=until>0?until+' gün sonra':today()<=t.end?'Seyahattesin':'';
 return `<button class="trTicket" data-a="open" data-k="trip" data-id="${esc(t.id)}">
  ${flag(places[t.to][1])}<span><strong>${path(t)}</strong><small>${range(t)} · ${t.stops?.length?(t.stops.length+1)+' durak':modes[t.mode]} · ${routeKind(t)}</small>
  ${status?'<em>'+status+'</em>':''}${pack(t).length?`<small>Hazırlık · ${packed(t)}/${pack(t).length}</small>`:''}</span>${ic('chevron-right')}</button>`
}
function monthSheet(i,data){
 const prefix=data.year+'-'+digits(i+1);
 const trips=data.list.filter(t=>t.date.slice(0,7)<=prefix&&t.end.slice(0,7)>=prefix);
 const box=sheet(AY[i]+' '+data.year,`
 <div class="trWeeks">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(d=>'<small>'+d+'</small>').join('')}</div>
 ${monthGrid(i,data,true)}
 <p class="hint">Seyahat eklemek için boş bir günü seç.</p>${trips.map(ticket).join('')}`,{cls:'small trMonth'});
 box.addEventListener('click',e=>{
  if(e.target.closest('.trTicket'))box.close();
  const day=e.target.closest('[data-day]')?.dataset.day;if(!day)return;
  const trip=data.days.get(day);box.close();
  if(trip)showTrip(trip);else A.newTrip(day)
 })
}
async function exportCard(kind,data){
 const c=document.createElement('canvas'),annual=kind!=='pass';
 const {drawYear,drawPass}=await import('../travel/passport.js');
 if(annual)await drawYear(c,data,home(),kind==='cities');else await drawPass(c,data,null);
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
 if(!blob)throw Error('PNG');
 await A._save(blob,'Yaprak-'+data.year+(kind==='cities'?'-Sehirler.png':annual?'-Takvim.png':'-Pasaport.png'))
}
export function travelView(root){
 const data=summary(journeys(),year),active=data.list.find(t=>t.id===selected);
 if(!active)selected=null;
 const byCity=tab==='cities';
 if(!byCity||!data.stats.has(chosenCity))chosenCity=null;
 const list=chosenCity?[...data.stats.get(chosenCity).trips]:data.list,upcoming=list.filter(t=>t.end>=today()),previous=list.filter(t=>t.end<today()).reverse();
 const overlaps=list.some((t,i)=>i&&list[i-1].end>=t.date);
 root.innerHTML=`<div class="col wide trPage">
 <div class="hb1"><h1>Seyahat</h1><button class="ib" data-info aria-label="Nasıl hesaplanır?">${ic('info')}</button>
 <button class="btn sm pri" data-a="newTrip">${ic('plus')} Ekle</button></div>
 <div class="trHead"><div class="trYear"><button class="ib" data-move="-1" aria-label="Önceki yıl" ${year<=1900?'disabled':''}>${ic('chevron-left')}</button>
 <b>${year}</b><button class="ib" data-move="1" aria-label="Sonraki yıl" ${year>=2100?'disabled':''}>${ic('chevron-right')}</button></div>
 <div class="seg">${[['pass','Pasaport'],['year','Ülkeler'],['cities','Şehirler']].map(([v,t])=>`<button data-tr-tab="${v}" class="${tab===v?'on':''}" aria-pressed="${tab===v}">${t}</button>`).join('')}</div></div>
 ${overlaps?'<p role="alert">Bazı seyahatler çakışıyor. Takvimde her güne tek bayrak sığar. Yolculuk listesinden tarihleri düzeltebilirsin.</p>':''}
 <button class="atlasEntry" data-atlas>${ic('map-pin')}<span>Harita ve şehir damgaları<small>${year} · Bugüne kadarki seyahatler</small></span>${ic('chevron-right')}</button>
 <div class="trSpread" data-tab="${tab}">
 ${byCity?citiesPanel(data):''}
 <section class="trPass">
 <canvas width="1080" height="1260" role="img" aria-label="${year} · ${data.countries.length} ülke, ${data.cities.length} şehir, ${data.days.size} gezi günü, ${data.flights} uçuş, yaklaşık ${data.distance} kilometre"></canvas>
 ${active?`<button class="trReset" data-reset>${path(active)} · Tüm rotalara dön ${ic('x')}</button>`:''}
 <button class="btn sm" data-png="pass">${ic('download')} Pasaportu kaydet</button></section>
 <section class="trMap"><div class="trPaper">
 <header><h2>${byCity?'Şehir takvimi':'Yılın haritası'}</h2>
 ${chosenCity?`<button class="trReset" data-clear-city>${places[chosenCity][0]} ${ic('x')}</button>`:''}<label ${byCity?'hidden':''}><input type="checkbox" name="home" ${home()?'checked':''}> Boş günlerde ${flag('tr')}</label></header>
 <div class="trAnnual">${AY.map((name,i)=>`<button data-month="${i}" aria-label="${name} ${year}"><b>${name}</b>${monthGrid(i,data)}</button>`).join('')}</div>
 </div><button class="btn sm" data-png="${byCity?'cities':'year'}">${ic('download')} ${byCity?'Şehir takvimini kaydet':'Takvimi kaydet'}</button></section></div>
 <div class="trList"><h2>Yolculuklar <small>${list.length}</small></h2>
 <div class="trTickets">${[...upcoming,...previous].map(ticket).join('')}</div>
 ${list.length?'<p class="hint">Yıl özeti planladığın seyahatleri de içerir.</p>':'<button class="trEmpty" data-a="newTrip">'+ic('plane')+'<span>Bu yıl için seyahat ekle</span>'+ic('chevron-right')+'</button>'}
 </div></div>`;
 const page=$('.trPage',root),canvas=$('canvas',page);
 if(!byCity)import('../travel/passport.js').then(m=>{
  if(canvas.isConnected)return m.drawPass(canvas,data,active)
 }).catch(()=>{if(canvas.isConnected)canvas.replaceWith('Pasaport çizilemedi.')});
 $('[name=home]',page).onchange=e=>{setConf('tripHome',e.target.checked);render()};
 page.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const k=b.dataset;
  if(k.move){year+=Number(k.move);render();$('[data-move="'+k.move+'"]',root)?.focus({preventScroll:true})}
  if('atlas' in k){
   try{(await import('./atlas.js')).atlas(journeys(),year,id=>showTrip(get(id)),exportCard)}
   catch{toast('Harita açılamadı.')}
  }
  if(k.trTab){
   tab=k.trTab;render();$('[data-tr-tab="'+tab+'"]',root)?.focus({preventScroll:true})
  }
  if(k.city||'clearCity' in k){
   chosenCity=k.city&&k.city!==chosenCity?k.city:null;
   const scroll=$('.trRank',page).scrollTop;render();$('.trRank',root).scrollTop=scroll;
   if(k.city)$('[data-city="'+k.city+'"]',root)?.focus({preventScroll:true})
  }
  if(k.month)monthSheet(+k.month,data);
  if('reset' in k){selected=null;render()}
  if('info' in k)sheet('Seyahat özeti','<p>Varış şehirleri ve ülkeler yılda birer kez sayılır. Gidiş ve bitiş günleri geziye dahildir. Aynı gün birden çok durak varsa son varış günün işaretini belirler. Diğer duraklar ziyaret olarak sayılır. Eve dönüş ayrı bir ziyaret sayılmaz. Boş günlere bayrak koymak sayıları etkilemez.</p><p>Her uçak yolculuğu ayrı bir uçuştur. Her biri gerçekleştiği yıla yazılır. Mesafe şehir merkezlerine göre kuş uçuşu tahminidir.</p><p>Haritadaki yaylar temsilidir. Kartta ilk 18 ülkenin bayrağı görünür. Şehir takvimi PNG’sinde şehir adları yer alır. Hazırlık listen, biletlerin ve notların görsellere eklenmez.</p>',{cls:'small'});
  if(k.png){
   b.disabled=true;
   try{await exportCard(k.png,data)}catch{toast('Görsel oluşturulamadı.')}finally{b.disabled=false}
  }
 }
}

function cities(selected){
 const ids=Object.keys(places).sort((a,b)=>places[a][0].localeCompare(places[b][0],'tr'));
 return ['Türkiye','Yurt dışı'].map((name,i)=>`<optgroup label="${name}">${ids.filter(k=>(places[k][1]==='tr')===!i).map(k=>
  `<option value="${k}" ${k===selected?'selected':''}>${places[k][0]}${i?' · '+country(places[k][1]):''}</option>`).join('')}</optgroup>`).join('')
}
const modeOptions=value=>Object.entries(modes).map(([k,v])=>`<option value="${k}" ${k===value?'selected':''}>${v}</option>`).join('');
const dateField=(name,value,label)=>`<label class="f"><span>${label}</span><input type="date" name="${name}" min="1900-01-01" max="2100-12-31" value="${value}"></label>`;
const destination=(name,id,label)=>`<label class="f"><span>${label}</span><select name="${name}"><option value="">Şehir seç</option>${cities(id)}</select></label>`;
const stopRow=stop=>`<section class="trStop"><header><b></b><button type="button" class="ib" data-drop-stop aria-label="Durağı kaldır">${ic('x')}</button></header>
 ${destination('stopCity',stop.to,'Şehir')}
 <div class="trDates">${dateField('stopDate',stop.date,'Varış')}<label class="f"><span>Ulaşım</span><select name="stopMode">${modeOptions(stop.mode)}</select></label></div></section>`;

function routeEditor(box,t){
 const start=$('[name=start]',box),end=$('[name=end]',box),stops=$('.trStops',box);
 const rows=()=>$$('.trStop',box);
 function update(){
  const oneWay=val(box,'direction')==='one';
  $('.trReturn',box).hidden=oneWay;
  $('.trEnd span',box).textContent=oneWay?'Bitiş':'Dönüş';
  const from=places[val(box,'from')][0];
  $('[data-return]',box).textContent=from+' dönüşü';
  rows().forEach((row,i)=>$('b',row).textContent=(i+2)+'. durak')
 }
 start.onchange=()=>{if(start.value>end.value||end.value===start.defaultValue&&!rows().length)end.value=start.value};
 box.addEventListener('change',e=>{
  if(e.target.name==='stopDate'&&e.target.value>end.value)end.value=e.target.value;
  if(e.target.name==='direction'||e.target.name==='from')update()
 });
 $('[data-add-stop]',box).onclick=()=>{
  const last=rows().at(-1);
  const date=last?val(last,'stopDate'):start.value;
  stops.insertAdjacentHTML('beforeend',stopRow({date,mode:'train'}));update();
  box.dirty=true;$('select',rows().at(-1)).focus()
 };
 stops.onclick=e=>{
  const b=e.target.closest('[data-drop-stop]');if(!b)return;
  b.closest('.trStop').remove();box.dirty=true;update()
 };
 update();
 return ()=>{
  const stops=rows().map(row=>({to:val(row,'stopCity'),date:val(row,'stopDate'),mode:val(row,'stopMode')}));
  const oneWay=val(box,'direction')==='one';
  return {start:start.value,end:end.value,from:val(box,'from'),to:val(box,'to'),mode:val(box,'mode'),oneWay,stops,returnMode:oneWay?'':val(box,'returnMode')}
 }
}
const ticketIds=t=>Array.isArray(t.files)?t.files.filter(id=>typeof id==='string'):[];
// Hold File objects until Save so cancelling a trip never stores a private document.
function ticketEditor(box,t){
 const rows=ticketIds(t).map(id=>({id,photo:t.photos?.includes(id),name:get(id)?.name||'Dosya'}));
 const root=$('.trFiles',box),input=$('[data-ticket]',box);
 const draw=()=>root.innerHTML=rows.map((file,i)=>`<button class="trAttachment" data-remove-ticket="${i}" aria-label="${esc(file.name)} ekini kaldır">${ic(file.photo?'image':'paperclip')}<span>${esc(file.name)}</span>${ic('x')}</button>`).join('');
 root.onclick=e=>{
  const b=e.target.closest('[data-remove-ticket]');if(!b)return;
  rows.splice(+b.dataset.removeTicket,1);box.dirty=true;draw()
 };
 const photo=$('[data-photo]',box);
 photo.onchange=()=>{
  for(const file of photo.files){
   if(!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)){toast('JPG, PNG, WebP veya GIF seç.');continue}
   rows.push({name:file.name,file,photo:true})
  }
  photo.value='';box.dirty=true;draw()
 };
 input.onchange=()=>{
  for(const file of input.files)rows.push({name:file.name,file});
  input.value='';box.dirty=true;draw()
 };
 draw();return rows
}
A.newTrip=(date,notes='')=>edit(null,validDate(date)?date:defaultDate(),notes);
function edit(original,date,notes=''){
 const t=original||{date,end:date,from:'ist',to:'',mode:'plane',notes};
 const box=sheet(original?'Seyahati düzenle':'Seyahat ekle',`
 ${seg('direction',t.oneWay?'one':'round',[['round','Gidiş dönüş'],['one','Tek yön']])}
 <div class="trDates"><label class="f"><span>Çıkış şehri</span><select name="from">${cities(t.from)}</select></label>
 ${destination('to',t.to,'Varış şehri')}</div>
 <div class="trDates">${dateField('start',t.date,'Gidiş')}<label class="f"><span>Ulaşım</span><select name="mode">${modeOptions(t.mode)}</select></label></div>
 <div class="trStops">${(t.stops||[]).map(stopRow).join('')}</div>
 <button class="btn sm" data-add-stop>${ic('plus')}Durak ekle</button>
 <div class="trDates"><div class="trEnd">${dateField('end',t.end,'Dönüş')}</div>
 <label class="f trReturn"><span data-return></span><select name="returnMode"><option value="">Gidişle aynı</option>${modeOptions(t.returnMode)}</select></label></div>
 <label class="f"><span>Seyahat bütçesi (₺) · İsteğe bağlı</span><input inputmode="decimal" name="budget" placeholder="Örn. 12.500" value="${t.budget?String(t.budget/100).replace('.',','):''}"></label>
 <div><div class="trFiles"></div><label class="btn sm">${ic('paperclip')}Bilet veya belge ekle<input type="file" multiple hidden data-ticket></label> <label class="btn sm">${ic('image')}Anı fotoğrafı ekle<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden data-photo></label></div>
 <label class="f"><span>Hazırlık listesi · Her satıra bir madde</span><textarea rows="3" name="pack" maxlength="3000" placeholder="Bilet&#10;Şarj cihazı">${esc(pack(t).map(x=>x.text).join('\n'))}</textarea></label>
 <button class="btn sm" data-suggest>Temel eşyaları ekle</button>
 <label class="f"><span>Notlar</span><textarea rows="2" name="notes" maxlength="4000" placeholder="Otel, rezervasyon, buluşma yeri…">${esc(t.notes||'')}</textarea></label>`,
 {cls:'trForm',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
 const route=routeEditor(box,t),attachments=ticketEditor(box,t);
 const lines=()=>[...new Set(val(box,'pack').split('\n').map(s=>s.trim()).filter(Boolean))];
 $('[data-suggest]',box).onclick=()=>{
  const field=$('[name=pack]',box),items=lines(),keys=new Set(items.map(norm));
  const extra=['Kimlik','Bilet','Şarj cihazı','Kulaklık','Kişisel bakım çantası'];
  const trip=route();
  if([trip,...trip.stops].some(s=>s.to&&places[trip.from][1]!==places[s.to][1]))extra.unshift('Pasaport');
  field.value=items.concat(extra.filter(s=>!keys.has(norm(s)))).join('\n');box.dirty=true
 };
 const save=$('[data-ok]',box);
 save.onclick=async()=>{
  const trip=route();
  function check(){
   if(original&&(get(t.id)?.updated!==t.updated||get(t.id)?.trash))return 'Seyahat değişti. Tekrar açıp kontrol et.';
   return validate(trip,journeys().filter(x=>x.id!==t.id))
  }
  const error=check();if(error)return toast(error);
  const raw=val(box,'budget'),budget=raw?Math.round(num(raw)*100):0;
  if(raw&&(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/.test(raw)||!Number.isSafeInteger(budget)||budget<=0))return toast('Geçerli bir bütçe gir.');
  const checked=new Set(pack(t).filter(x=>x.done).map(x=>x.text));
  const files=[],added=[];
  save.disabled=true;$('.sb',box).inert=true;
  try{
   for(const row of attachments){
    if(box.inert)break;
    if(row.id)files.push(row.id);
    else{const id=await addFile(row.file,row.name);added.push(id);files.push(id)}
   }
   if(box.inert)return;
   const changed=check();if(changed)return toast(changed);
   const {start,...fields}=trip;
   const r=put({...t,...fields,type:'trip',date:start,title:path(trip),budget,files,photos:files.filter((_,i)=>attachments[i].photo),
    allDay:true,color:'#187f7b',notes:val(box,'notes'),pack:lines().map(text=>({text,done:checked.has(text)}))});
   for(const id of ticketIds(t))if(!files.includes(id))gcFile(id);
   if(!original||r.date>year+'-12-31'||r.end<year+'-01-01')year=+r.date.slice(0,4);
   selected=chosenCity=null;box.close();render();toast('Seyahat kaydedildi','Aç',()=>showTrip(r))
  }catch(e){console.error(e);toast('Seyahat kaydedilemedi. Dosyaları ve boş alanı kontrol et.')}
  finally{added.forEach(gcFile);save.disabled=false;$('.sb',box).inert=false}
 }
}
function itinerary(t){
 const route=legs(t);
 const kmTotal=Math.round(route.reduce((n,s)=>s.mode==='plane'?n+km(s.from,s.to):n,0));
 return `<div class="trStamp">${flag(places[t.to][1])}<span><b>${path(t)}</b><small>${routeKind(t)} · ${diff(t.date,t.end)+1} gün${kmTotal?' · ~'+format(kmTotal)+' km uçuş':''}</small></span></div>
 <div class="trStopsList">${route.map(s=>`<div><i></i><span><b>${places[s.from][0]} → ${places[s.to][0]}</b><small>${modes[s.mode]}${s.back?' · Dönüş':''}</small></span><time>${fmt(s.date,'k')}</time></div>`).join('')}
 ${t.oneWay&&t.end!==route.at(-1).date?`<div><i></i><span>Bitiş</span><time>${fmt(t.end,'k')}</time></div>`:''}</div>`
}
function budgetPanel(t){
 const rows=all('exp').filter(r=>r.tripId===t.id).sort((a,b)=>b.date.localeCompare(a.date));
 let spent=0,unknown=0;
 for(const r of rows){
  const tl=toTry(r.amount,r.cur);
  if(!Number.isFinite(tl))unknown++;
  else spent+=Math.round(tl*100)
 }
 const budget=t.budget||0,left=budget-spent;
 return `<div class="trBalance">
  <header><b>Seyahat harcamaları</b><button data-expense class="btn sm">${ic('plus')}Ekle</button></header>
  <strong>${money(spent/100)}</strong>${budget?`<span> / ${money(budget/100)}</span>
   <progress max="${budget}" value="${Math.min(spent,budget)}"></progress>
   ${unknown?'':`<b>${money(Math.abs(left)/100)} ${left<0?'aşıldı':'kaldı'}</b>`}`:''}
  ${unknown?`<p>${unknown} harcamanın kuru eksik. Toplam bu tutarları içermiyor.</p>`:''}
  ${rows.map(r=>`<button data-cost="${esc(r.id)}"><span>${esc(r.title||'Harcama')}<small>${fmt(r.date,'k')}</small></span><b>${money(r.amount,r.cur)}</b></button>`).join('')}
 </div>`
}
// Expense edits, undo and sync can happen while the trip sheet remains open.
onChange(()=>{
 for(const el of $$('.trDetail:not(.out) [data-budget]')){
  const trip=get(el.dataset.budget);
  if(trip&&!trip.trash)el.innerHTML=budgetPanel(trip)
 }
});
export function showTrip(record){
 const current=()=>get(record.id);
 let t=current();if(!valid(t))return toast('Seyahat bulunamadı.');
 const box=sheet(t.stops?.length?'Yolculuk':places[t.to][0],`
 ${itinerary(t)}
 <div class="trMemories">${ticketIds(t).filter(id=>t.photos?.includes(id)).map(id=>`<button data-attachment="${esc(id)}"><img loading="lazy" alt="${esc(get(id)?.name||'Anı')}"></button>`).join('')}</div>
 ${ticketIds(t).filter(id=>!t.photos?.includes(id)).map(id=>`<button class="trAttachment" data-attachment="${esc(id)}">${ic('paperclip')}<span>${esc(get(id)?.name||'Bilet')}</span>${ic('chevron-right')}</button>`).join('')}
 <div data-budget="${esc(t.id)}">${budgetPanel(t)}</div>
 ${t.notes?'<p class="trNotes">'+esc(t.notes)+'</p>':''}
 ${pack(t).length?`<div class="trPack"><strong></strong>${pack(t).map((x,i)=>`<label><input type="checkbox" data-index="${i}" ${x.done?'checked':''}>${esc(x.text)}</label>`).join('')}</div>`:''}
 <button class="btn" data-route>${ic('map-pin')}Haritada göster</button>`,
 {cls:'small trDetail',foot:'<button class="btn danger" data-remove>Sil</button><button class="btn pri" data-edit>Düzenle</button>'});
 for(const b of $$('.trMemories button',box)){
  fileUrl(b.dataset.attachment).then(url=>{if(url&&b.isConnected)$('img',b).src=url}).catch(()=>{})
 }
 const progress=()=>{if(pack(t).length)$('.trPack strong',box).textContent='Hazırlık · '+packed(t)+'/'+pack(t).length};
 progress();
 function stale(){
  if(t.updated===current()?.updated)return false;
  box.close();toast('Seyahat değişti. Yeniden aç.');return true
 }
 box.onchange=e=>{
  const i=e.target.dataset.index;if(i===undefined||stale())return;
  t=patch(t.id,{pack:pack(t).map((x,j)=>j===+i?{...x,done:e.target.checked}:x)});progress();box.dirty=false
 };
 box.addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset;
  if(!k)return;
  if(k.attachment){box.close();A.file({dataset:{id:k.attachment}})}
  if(k.cost&&get(k.cost))A._op.exp(get(k.cost));
  if('expense' in k&&!stale()){
   const day=today();
   A._op.exp({tripId:t.id,date:day<t.date?t.date:day>t.end?t.end:day})
  }
 });
 $('[data-edit]',box).onclick=()=>{if(!stale()){box.close();edit(t)}};
 $('[data-remove]',box).onclick=async()=>{
  if(await ask('Seyahati sil',path(t)+' çöp kutusuna taşınacak. Harcamalar korunur.','Sil',true)&&!stale()){
   box.close();undoTrash(t.id,t.title)
  }
 };
 $('[data-route]',box).onclick=()=>{
  if(stale())return;
  if(S.view!=='travel'||t.date>year+'-12-31'||t.end<year+'-01-01')year=+t.date.slice(0,4);
  selected=t.id;tab='pass';box.close();A.go({dataset:{v:'travel'}});
  $('.trPage').scrollTop=0
 }
}

A.passport=()=>{
 year=Number(today().slice(0,4));tab='pass';selected=null;
 A.go({dataset:{v:'travel'}})
};
