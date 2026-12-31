import {$,$$,ic,esc,AY,today,fmt,diff,norm} from './util.js';
import {A,S,render,sheet,val,ask,toast} from './ui.js';
import {all,put,patch,get,setConf,conf} from './store.js';
import {undoTrash} from './forms.js';
import {places,modes,country,format,km,validate,summary,validDate} from '../travel/model.js';

let year=Number(today().slice(0,4)),tab='pass',selected=null;
const flag=code=>`<img class="trFlag" alt="${esc(country(code))}" src="travel/flags/${code}.svg">`;
const path=t=>places[t.from][0]+' → '+places[t.to][0];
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
 const base=home();
 for(let n=1;n<=length;n++){
  const date=start+digits(n),t=data.days.get(date);
  const name=fmt(date,'k')+(t?' · '+places[t.to][0]:'');
  const css=t?(t.id===selected?'trChosen':''):base?'trBase':'trVacant';
  const mark=t?flag(places[t.to][1]):base?flag('tr'):'<i></i>';
  days+=details?`<button class="${css}" data-day="${date}" aria-label="${name}">${n}${mark}</button>`:`<span class="${css}" title="${name}">${mark}</span>`
 }
 return '<div class="trDays">'+days+'</div>'
}
function ticket(t){
 const until=diff(today(),t.date),status=until>0?until+' gün sonra':today()<=t.end?'Seyahattesin':'';
 return `<button class="trTicket" data-a="open" data-k="trip" data-id="${esc(t.id)}">
  ${flag(places[t.to][1])}<span><strong>${path(t)}</strong><small>${range(t)} · ${modes[t.mode]}</small>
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
 const c=document.createElement('canvas'),annual=kind==='year';
 const {drawYear,drawPass}=await import('../travel/passport.js');
 if(annual)await drawYear(c,data,home());else await drawPass(c,data,null);
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
 if(!blob)throw Error('PNG');
 await A._save(blob,'Yaprak-'+data.year+(annual?'-Takvim.png':'-Pasaport.png'))
}
export function travelView(root){
 const data=summary(journeys(),year),active=data.list.find(t=>t.id===selected);
 if(!active)selected=null;
 const list=data.list,upcoming=list.filter(t=>t.end>=today()),previous=list.filter(t=>t.end<today()).reverse();
 const overlaps=list.some((t,i)=>i&&list[i-1].end>=t.date);
 root.innerHTML=`<div class="col wide trPage">
 <div class="hb1"><h1>Seyahat</h1><button class="ib" data-info aria-label="Nasıl hesaplanır?">${ic('info')}</button>
 <button class="btn sm pri" data-a="newTrip">${ic('plus')} Ekle</button></div>
 <div class="trHead"><div class="trYear"><button class="ib" data-move="-1" aria-label="Önceki yıl" ${year<=1900?'disabled':''}>${ic('chevron-left')}</button>
 <b>${year}</b><button class="ib" data-move="1" aria-label="Sonraki yıl" ${year>=2100?'disabled':''}>${ic('chevron-right')}</button></div>
 <div class="seg">${[['pass','Pasaport'],['year','Takvim']].map(([v,t])=>`<button data-tr-tab="${v}" class="${tab===v?'on':''}" aria-pressed="${tab===v}">${t}</button>`).join('')}</div></div>
 ${overlaps?'<p role="alert">Bazı seyahatler çakışıyor. Takvimde her güne tek bayrak sığar. Yolculuk listesinden tarihleri düzeltebilirsin.</p>':''}
 <div class="trSpread" data-tab="${tab}">
 <section class="trPass">
 <canvas width="1080" height="1260" role="img" aria-label="${year} · ${data.countries.length} ülke, ${data.cities.length} şehir, ${data.days.size} gezi günü, ${data.flights} uçuş, yaklaşık ${data.distance} kilometre"></canvas>
 ${active?`<button class="trReset" data-reset>${path(active)} · Tüm rotalara dön ${ic('x')}</button>`:''}
 <button class="btn sm" data-png="pass">${ic('download')} Pasaportu kaydet</button></section>
 <section class="trMap"><div class="trPaper">
 <header><h2>Yılın haritası</h2><label><input type="checkbox" name="home" ${home()?'checked':''}> Boş günlerde ${flag('tr')}</label></header>
 <div class="trAnnual">${AY.map((name,i)=>`<button data-month="${i}" aria-label="${name} ${year}"><b>${name}</b>${monthGrid(i,data)}</button>`).join('')}</div>
 </div><button class="btn sm" data-png="year">${ic('download')} Takvimi kaydet</button></section></div>
 <div class="trList"><h2>Yolculuklar <small>${list.length}</small></h2>
 <div class="trTickets">${[...upcoming,...previous].map(ticket).join('')}</div>
 ${list.length?'<p class="hint">Yıl özeti planladığın seyahatleri de içerir.</p>':'<button class="trEmpty" data-a="newTrip">'+ic('plane')+'<span>Bu yıl için seyahat ekle</span>'+ic('chevron-right')+'</button>'}
 </div></div>`;
 const page=$('.trPage',root),canvas=$('canvas',page);
 import('../travel/passport.js').then(m=>{
  if(canvas.isConnected)return m.drawPass(canvas,data,active)
 }).catch(()=>{if(canvas.isConnected)canvas.replaceWith('Pasaport çizilemedi.')});
 $('[name=home]',page).onchange=e=>{setConf('tripHome',e.target.checked);render()};
 page.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const k=b.dataset;
  if(k.move){year+=Number(k.move);render();$('[data-move="'+k.move+'"]',root)?.focus({preventScroll:true})}
  if(k.trTab){
   tab=k.trTab;$('.trSpread',page).dataset.tab=tab;
   for(const x of $$('[data-tr-tab]',page)){
    x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))
   }
  }
  if(k.month)monthSheet(+k.month,data);
  if('reset' in k){selected=null;render()}
  if('info' in k)sheet('Seyahat özeti','<p>Varış şehirleri ve ülkeler yılda birer kez sayılır. Gidiş ve dönüş günleri geziye dahildir. Boş günlere bayrak koymak sayıları etkilemez.</p><p>Uçakla gidiş ve dönüş ayrı uçuşlardır. Her biri gerçekleştiği yıla yazılır. Mesafe şehir merkezlerine göre kuş uçuşu tahminidir.</p><p>Haritadaki yaylar temsilidir. Kartta ilk 18 ülkenin bayrağı görünür. PNG çıktısına hazırlık listen ve notların eklenmez.</p>',{cls:'small'});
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
A.newTrip=(date,notes='')=>edit(null,validDate(date)?date:defaultDate(),notes);
function edit(original,date,notes=''){
 const t=original||{date,end:date,from:'ist',to:'',mode:'plane',notes};
 const box=sheet(original?'Seyahati düzenle':'Seyahat ekle',`
 <label class="f"><span>Çıkış şehri</span><select name="from">${cities(t.from)}</select></label>
 <label class="f"><span>Varış şehri</span><select name="to"><option value="">Şehir seç</option>${cities(t.to)}</select></label>
 <label class="f"><span>Ulaşım · Gidiş dönüş</span><select name="mode">${Object.entries(modes).map(([k,v])=>`<option value="${k}" ${k===t.mode?'selected':''}>${v}</option>`).join('')}</select></label>
 <div class="trDates">${[['start','Gidiş'],['end','Dönüş']].map(([k,v])=>`<label class="f"><span>${v}</span><input type="date" name="${k}" min="1900-01-01" max="2100-12-31" value="${k==='start'?t.date:t.end}"></label>`).join('')}</div>
 <label class="f"><span>Hazırlık listesi · Her satıra bir madde</span><textarea rows="3" name="pack" maxlength="3000" placeholder="Bilet&#10;Şarj cihazı">${esc(pack(t).map(x=>x.text).join('\n'))}</textarea></label>
 <button class="btn sm" data-suggest>Temel eşyaları ekle</button>
 <label class="f"><span>Notlar</span><textarea rows="2" name="notes" maxlength="4000" placeholder="Otel, rezervasyon, buluşma yeri…">${esc(t.notes||'')}</textarea></label>`,
 {cls:'trForm',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
 const start=$('[name=start]',box),end=$('[name=end]',box);
 start.onchange=()=>{if(start.value>end.value)end.value=start.value};
 const lines=()=>[...new Set(val(box,'pack').split('\n').map(s=>s.trim()).filter(Boolean))];
 $('[data-suggest]',box).onclick=()=>{
  const field=$('[name=pack]',box),items=lines(),keys=new Set(items.map(norm));
  const extra=['Kimlik','Bilet','Şarj cihazı','Kulaklık','Kişisel bakım çantası'];
  if(places[val(box,'to')]?.[1]&&places[val(box,'from')][1]!==places[val(box,'to')][1])extra.unshift('Pasaport');
  field.value=items.concat(extra.filter(s=>!keys.has(norm(s)))).join('\n');box.dirty=true
 };
 $('[data-ok]',box).onclick=()=>{
  if(original&&(get(t.id)?.updated!==t.updated||get(t.id)?.trash))return toast('Seyahat değişti. Tekrar açıp kontrol et.');
  const trip={start:start.value,end:end.value,from:val(box,'from'),to:val(box,'to'),mode:val(box,'mode')};
  const error=validate(trip,journeys().filter(x=>x.id!==t.id));
  if(error)return toast(error);
  const checked=new Set(pack(t).filter(x=>x.done).map(x=>x.text));
  const r=put({type:'trip',id:t.id,created:t.created,date:trip.start,end:trip.end,from:trip.from,to:trip.to,mode:trip.mode,title:path(trip),
    allDay:true,color:'#187f7b',notes:val(box,'notes'),pack:lines().map(text=>({text,done:checked.has(text)}))});
  if(!original||r.date>year+'-12-31'||r.end<year+'-01-01')year=+r.date.slice(0,4);
  selected=null;box.close();render();toast('Seyahat kaydedildi','Aç',()=>showTrip(r))
 }
}
export function showTrip(record){
 const current=()=>get(record.id);
 let t=current();if(!valid(t))return toast('Seyahat bulunamadı.');
 const box=sheet(places[t.to][0],`
 <div class="trStamp">${flag(places[t.to][1])}<span><b>${path(t)}</b><small>${country(places[t.to][1])} · ${modes[t.mode]} · Gidiş dönüş</small></span></div>
 <div>${range(t)} · ${diff(t.date,t.end)+1} gün${t.mode==='plane'?'<p class="hint">Yaklaşık '+format(Math.round(2*km(t.from,t.to)))+' km uçuş</p>':''}</div>
 ${t.notes?'<p class="trNotes">'+esc(t.notes)+'</p>':''}
 ${pack(t).length?`<div class="trPack"><strong></strong>${pack(t).map((x,i)=>`<label><input type="checkbox" data-index="${i}" ${x.done?'checked':''}>${esc(x.text)}</label>`).join('')}</div>`:''}
 <button class="btn" data-route>${ic('map-pin')}Haritada göster</button>`,
 {cls:'small trDetail',foot:'<button class="btn danger" data-remove>Sil</button><button class="btn pri" data-edit>Düzenle</button>'});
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
 $('[data-edit]',box).onclick=()=>{if(!stale()){box.close();edit(t)}};
 $('[data-remove]',box).onclick=async()=>{
  if(await ask('Seyahati sil',path(t)+' çöp kutusuna taşınacak.','Sil',true)&&!stale()){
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
