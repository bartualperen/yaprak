function samples(){
 return [
 ['2025-05-10','2025-05-15','vie'],['2025-07-18','2025-07-26','bcn'],['2025-12-13','2025-12-20','dxb'],
 ['2026-01-09','2026-01-15','lon'],['2026-02-19','2026-02-27','nyc'],['2026-03-12','2026-03-17','rom'],
 ['2026-04-02','2026-04-12','tyo'],['2026-05-16','2026-05-20','ath'],['2026-06-05','2026-06-14','cpt'],
 ['2026-07-23','2026-07-30','izm','car'],['2026-08-16','2026-08-20','par'],['2026-09-23','2026-09-29','ber'],
 ['2026-10-08','2026-10-19','rio'],['2026-11-03','2026-11-07','mar'],['2026-12-24','2026-12-31','sin']
 ].map(([start,end,to,mode='plane'])=>({start,end,from:'ist',to,mode}))
}

const $=s=>document.querySelector(s);
const app=$('#app'),modal=$('dialog');
const names=Array.from({length:12},(_,i)=>dateLabel(Date.UTC(2026,i,1),{month:'long'}));
const cities=Object.keys(places).sort((a,b)=>places[a][0].localeCompare(places[b][0],'tr'));
const flag=(code)=>`<i class="flag f-${code}" role="img" aria-label="${country(code)}"></i>`;
const rules=document.createElement('style');
rules.textContent=Object.entries(flags).map(([id,src])=>'.f-'+id+'{background-image:url("'+src+'")}').join('');
document.head.append(rules);
let year=2026,trips=samples(),data,selected=null,tab='pass',home=false,painting;
const saveIcon='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 2v10M6 8l4 4 4-4M2 13v4h16v-4"/></svg>';
const route=t=>places[t.from][0]+' → '+places[t.to][0];
const range=t=>dateLabel(t.start)+(t.end!==t.start?' – '+dateLabel(t.end):'');
const pad=x=>String(x).padStart(2,'0');
function monthGrid(i,details=false){
 const start=year+'-'+pad(i+1)+'-01',length=new Date(Date.UTC(year,i+1,0)).getUTCDate();
 const shift=(new Date(start).getUTCDay()+6)%7;
 let days='<span></span>'.repeat(shift);
 for(let n=1;n<=length;n++){
  const date=start.slice(0,8)+pad(n),trip=data.days.get(date);
  const title=dateLabel(date)+(trip?' · '+places[trip.to][0]:'');
  const mark=trip?flag(places[trip.to][1]):home?flag('tr'):'<i class="dot"></i>';
  const css=trip?(trip===selected?'highlight':''):home?'base':'vacant';
  days+=details?`<button class="${css}" aria-label="${title}" data-day="${date}">${n}${mark}</button>`:`<span class="${css}" title="${title}">${mark}</span>`
 }
 return '<div class="days">'+days+'</div>'
}
function overview(){
 return `<div class="yearView"><div class="calendar"><header><h2>Yılın haritası</h2><label><input type="checkbox" id="home" ${home?'checked':''}> Boş günlerde ${flag('tr')} göster</label></header>
 <div class="annual">${names.map((name,i)=>`<button data-month="${i}" aria-label="${name} ${year}"><b>${name}</b>${monthGrid(i)}</button>`).join('')}</div></div>
 <div class="tools"><button data-save="year">${saveIcon} Takvimi kaydet</button><small>PNG · 1080 × 1350</small></div></div>`
}
function entry(t){
 return `<button class="trip" data-trip="${trips.indexOf(t)}">${flag(places[t.to][1])}<span><b>${route(t)}</b><small>${range(t)} · ${modes[t.mode]}</small></span><span class="more">›</span></button>`
}
function render(){
 data=summary(trips,year);
 selected=null;
 app.innerHTML=`<header class="top"><div class="brand"><i></i>Yaprak <span>/</span><small>Yaşam</small></div>
 <span class="sample">3.0 · Deneme ekranı</span></header>
 <header class="heading"><h1>Seyahat günlüğü</h1><div class="year"><button data-move="-1" aria-label="Önceki yıl" ${year===1900?'disabled':''}>‹</button><b>${year}</b><button data-move="1" aria-label="Sonraki yıl" ${year===2100?'disabled':''}>›</button></div>
 <button class="primary" data-add><span>＋</span> Seyahat ekle</button></header>
 <div class="tabs"><button data-tab="pass" aria-pressed="${tab==='pass'}">Pasaport</button><button data-tab="year" aria-pressed="${tab==='year'}">Yıl takvimi</button></div>
 <main data-view="${tab}"><div class="passport"><canvas width="1080" height="1260" aria-label="${year} · ${data.countries.length} ülke, ${data.cities.length} şehir, ${data.days.size} gezi günü, ${data.flights} uçuş. Tahmini uçuş mesafesi ${format(data.distance)} km." role="img"></canvas>
 <div class="tools"><button data-save>${saveIcon} Kartı kaydet</button>
 <button data-info>Nasıl hesaplanır?</button></div></div>
 ${overview()}</main>
 <header class="below"><h2>Yolculuklar <small>${data.list.length}</small></h2><button data-clear>Denemeyi sıfırla</button></header>
 <div class="journeys">${data.list.map(entry).join('')||'<p>Bu yıla ait seyahat yok.</p>'}</div>
 <footer>Örnek kayıtlar · Değişiklikler yalnızca bu sayfa açıkken kalır. Konum izni gerekmez.</footer>`;
 painting=drawPass($('canvas'),data,selected);
}
function popup(title,body){
 modal.innerHTML=`<header><h2>${title}</h2><button aria-label="Kapat" data-close>×</button></header>${body}`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0
}
function showMonth(i){
 const items=data.list.filter(t=>t.start.slice(0,7)<=year+'-'+pad(i+1)&&t.end.slice(0,7)>=year+'-'+pad(i+1));
 popup(names[i]+' '+year,`<div class="week">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(w=>'<small>'+w+'</small>').join('')}</div>${monthGrid(i,true)}
 <p>Boş bir güne dokunarak seyahat ekleyebilirsin.</p>${items.map(entry).join('')}`)
}
const options=(list,chosen)=>Object.entries(list).map(([id,text])=>`<option value="${id}" ${chosen===id?'selected':''}>${text}</option>`).join('');
function edit(original,date=year+'-01-01'){
 const t=original||{start:date,end:date,from:'ist',to:'rom',mode:'plane'};
 const choices=Object.fromEntries(cities.map(k=>[k,places[k][0]+' · '+country(places[k][1])]));
 popup(original?'Seyahati düzenle':'Seyahat ekle',`<p>Gidiş ve dönüşü olan bir seyahat. Bilgiler bu denemede saklanmaz.</p>
 <form><label>Çıkış şehri<select name="from">${options(choices,t.from)}</select></label>
 <label>Varış şehri<select name="to">${options(choices,t.to)}</select></label>
 <label>Ulaşım<select name="mode">${options(modes,t.mode)}</select></label>
 <div class="dates">${[['start','Gidiş'],['end','Dönüş']].map(([k,v])=>`<label>${v}<input type="date" name="${k}" required min="1900-01-01" max="2100-12-31" value="${t[k]}"></label>`).join('')}</div>
 <div class="error" role="alert"></div><button class="primary" type="submit">Uygula</button></form>`);
 const form=$('form');
 form.elements.start.onchange=()=>{if(form.elements.end.value<form.elements.start.value)form.elements.end.value=form.elements.start.value};
 form.onsubmit=e=>{
  e.preventDefault();
  const item=Object.fromEntries(new FormData(form));
  const error=validate(item,trips.filter(x=>x!==original));
  if(error){$('.error').textContent=error;return}
  if(original)trips[trips.indexOf(original)]=item;else trips.push(item);
  if(!original||item.start>year+'-12-31'||item.end<year+'-01-01')year=Number(item.start.slice(0,4));
  tab='pass';modal.close();render();window.scrollTo(0,0)
 }
}
function showTrip(t){
 const i=trips.indexOf(t),n=(Date.parse(t.end)-Date.parse(t.start))/msDay+1;
 popup(places[t.to][0],`<div class="detail">${flag(places[t.to][1])}<b>${country(places[t.to][1])}</b></div>
 <p>${route(t)} · Gidiş dönüş</p>
 <p>${t.start.split('-').reverse().join('.')} – ${t.end.split('-').reverse().join('.')} · ${n} gün</p>
 <p>${modes[t.mode]}${t.mode==='plane'?' · Yaklaşık '+format(Math.round(2*km(t.from,t.to)))+' km':''}</p>
 <button class="primary" data-route="${i}">Haritada göster</button>
 <header class="actions"><button data-edit="${i}">Düzenle</button><button data-remove="${i}">Kaldır</button></header>`)
}
document.addEventListener('change',e=>{
 if(e.target.id==='home'){
  home=e.target.checked;$('.yearView').outerHTML=overview();$('#home').focus({preventScroll:true})
 }
});
function switchTab(value){
 tab=value;$('main').dataset.view=tab;
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('button');if(!button)return;
 const a=button.dataset;
 if('close' in a)modal.close();
 else if(a.move){year+=Number(a.move);render();document.querySelector('[data-move="'+a.move+'"]').focus({preventScroll:true})}
 else if(a.tab)switchTab(a.tab);
 else if('add' in a)edit();
 else if(a.month)showMonth(Number(a.month));
 else if(a.day){const t=data.days.get(a.day);if(t)showTrip(t);else edit(null,a.day)}
 else if(a.trip)showTrip(trips[a.trip]);
 else if(a.edit)edit(trips[a.edit]);
 else if(a.route){
  selected=trips[a.route];modal.close();switchTab('pass');
  const canvas=$('canvas');painting=drawPass(canvas,data,selected);
  canvas.scrollIntoView({block:'nearest'});
  $('.yearView').outerHTML=overview();
  $('.resetRoute')?.remove();$('.tools').insertAdjacentHTML('afterend','<button class="resetRoute" data-reset-route></button>');
  $('.resetRoute').textContent=route(selected)+' · Tüm rotalara dön ×'
 }else if('resetRoute' in a){selected=null;render()}
 else if(a.remove)popup('Seyahat kaldırılsın mı?',`<p>${route(trips[a.remove])}</p><button class="primary" data-delete="${a.remove}">Kaldır</button>`);
 else if(a.delete){trips.splice(Number(a.delete),1);modal.close();render()}
 else if('clear' in a)popup('Denemeyi sıfırla','<p>Eklediğin seyahatler bu sayfadan silinir.</p><button class="primary" data-empty>Boş bir takvimle başla</button><button class="restore" data-samples>Örnek kayıtları geri getir</button>');
 else if('empty' in a||'samples' in a){trips='empty' in a?[]:samples();if(trips.length)year=2026;modal.close();render()}
 else if('info' in a)popup('Yıl özeti','<p>Ülke ve şehir sayısı varış yerlerine göre hesaplanır. Bir yeri birden fazla ziyaret edersen bir kez sayılır. Türkiye içindeki geziler de dahildir.</p><p>Gidiş ve dönüş günleri geziye dahildir. Aynı gün iki farklı seyahat eklenemez. Boş günlerde Türkiye bayrağını göstermek yalnızca takvimin görünümünü değiştirir.</p><p>Her uçak seyahati iki uçuş sayılır. Her uçuş kendi yılına yazılır. Kilometre, şehir merkezleri arasındaki kuş uçuşu uzaklıktan tahmin edilir. Haritadaki yaylar temsilidir. Kartta en fazla 18 bayrak gösterilir.</p>');
 else if('save' in a){
  const canvas=document.createElement('canvas'),visible=data;
  const isYear=a.save==='year';
  if(isYear)await drawYear(canvas,visible,home);else await drawPass(canvas,visible,null);
  const link=document.createElement('a');link.download='Yaprak-'+visible.year+(isYear?'-Takvim.png':'-Pasaport.png');link.href=canvas.toDataURL();link.click()
 }
});
render();
