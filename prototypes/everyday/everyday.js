const themes={natural:'Natural',crystal:'Crystal',paper:'Paper'};
const sections={today:['house','Bugün'],calendar:['calendar-days','Takvim'],notes:['notebook-pen','Notlar'],finance:['wallet','Finans']};
const demoDate='2026-06-16';
const tasks=[
 {name:'Market alışverişi',icon:'shopping-cart',done:false},
 {name:'İnternet faturasını öde',icon:'zap',done:false},
 {name:'Deney raporunu gönder',icon:'file-text',done:true}
];
const notes=[
 ['Akışkanlar Mekaniği','Bölüm 2 · Bernoulli denklemi','16 / 42','Akış boyunca basınç, hız ve yükseklik arasındaki ilişkiyi incele.'],
 ['Deney raporu','Laboratuvar · Grup 4','3 / 8','Ölçümleri tabloya aktar. Grafiklerin birimlerini kontrol et.'],
 ['Haftalık plan','Kişisel','1 / 2','Çarşamba kütüphaneye uğra. Cuma günü sunumu prova et.']
];
const $=s=>document.querySelector(s);
const icon=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
const dateKey=d=>d.toISOString().slice(0,10);
const dateTitle=(d,opts)=>new Date(d+'T12:00:00Z').toLocaleDateString('tr-TR',{...opts,timeZone:'UTC'});
const escapeText=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const narrow=matchMedia('(max-width:1059px)');
let water=3,folder=-1;
let mode=narrow.matches?'natural':'all',section='today',day=demoDate,lastTheme='natural',reader=0;
const taskList=()=>`<section class="jobs"><header><h3>Bugünün işleri</h3><span class="count">${tasks.filter(t=>t.done).length} / ${tasks.length}</span></header>
 ${tasks.map((t,i)=>`<button class="job ${t.done?'done':''}" data-task="${i}" aria-pressed="${t.done}"><span class="tick">${icon('check',15)}</span><span>${escapeText(t.name)}</span>${icon(t.icon,18)}</button>`).join('')}</section>`;
const lesson=()=>`<button class="lesson tile" data-note="0">
 <span class="caption">${icon('clock',15)} Sıradaki ders <time>09:30 – 11:00</time></span>
 <strong>Akışkanlar Mekaniği</strong>
 <span class="sub">${icon('map-pin',15)} Mühendislik · B204</span>
 <span class="arrow">${icon('arrow-up-right',20)}</span>
 </button>`;
const notebook=i=>`<span class="cover mark${i}" aria-hidden="true">${icon(['waves','graduation-cap','pencil'][i],24)}</span>`;
const resume=()=>`<section class="resume"><h3>Kaldığın yer</h3>
 <button class="reading tile" data-note="${reader}">${notebook(reader)}
 <span class="copy"><b>${notes[reader][0]}</b><small>Sayfa ${notes[reader][2]}</small>
 <span class="track"><i style="width:${progress(reader)}%"></i></span></span>${icon('chevron-right',17)}</button></section>`;
function progress(i){const [a,b]=notes[i][2].split(' / ');return Math.round(a/b*100)}
const artwork=Object.fromEntries(Object.keys(themes).map(t=>[t,landscape(t)]));
function greeting(theme){
 return `<div class="scene">${artwork[theme]}<div class="greeting"><div class="meta"><span>16 Haziran Salı</span><span>${icon(theme==='crystal'?'moon':'sun',17)} 22°</span></div><h1>Günaydın, Bartu</h1></div></div>`
}
const week=()=>`<section class="week"><header><h3>Bu hafta</h3><small>15 – 21 Haziran</small></header>
 <div>${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map((name,i)=>`<button data-week="2026-06-${15+i}" ${i===1?'aria-current="date"':''}><small>${name}</small><b>${15+i}</b></button>`).join('')}</div></section>`;
const waterMeter=()=>`<section class="water"><header><h3>Su takibi</h3><small>${water} / 8 bardak</small></header>
 <div>${Array.from({length:8},(_,i)=>`<button data-drink="${i+1}" aria-pressed="${i<water}" aria-label="${i+1} bardak"><span></span></button>`).join('')}</div></section>`;
function today(theme){
 return `<div class="dashboard"><div class="lead">${greeting(theme)}${lesson()}</div><div class="stack">${taskList()}${resume()}</div>${week()}${waterMeter()}</div>`
}
function calendar(){
 const [y,m,d]=day.split('-').map(Number);
 const start=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
 const total=new Date(Date.UTC(y,m,0)).getUTCDate();
 return `<h1>Takvim</h1><div class="calendarBody"><div class="month tile"><header>
 <button data-shift="-1" aria-label="Önceki ay">${icon('chevron-left')}</button><h3>${dateTitle(day,{month:'long',year:'numeric'})}</h3>
 <button data-shift="1" aria-label="Sonraki ay">${icon('chevron-right')}</button></header>
 <div class="grid">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(x=>'<small>'+x+'</small>').join('')}${'<i></i>'.repeat(start)}
 ${Array.from({length:total},(_,i)=>{
  const date=dateKey(new Date(Date.UTC(y,m-1,i+1)));
  return `<button data-date="${date}" aria-pressed="${day===date}" class="${date===demoDate?'marked':''}">${i+1}</button>`
 }).join('')}</div></div>
 <div class="agenda"><header><h3>${dateTitle(day,{day:'numeric',month:'long',weekday:'long'})}</h3>
 ${day===demoDate?'':'<button class="back" data-date="'+demoDate+'">Bugün</button>'}</header>
 ${day===demoDate?lesson()+taskList():'<p>Bu güne ait kayıt yok.</p>'}</div></div>`
}
const library=()=>`<h1>Notlar</h1>
 <div class="folders">${['Üniversite','Kişisel'].map((name,i)=>`<button data-folder="${i}" aria-pressed="${folder===i}"><i></i><span>${name}<small>${2-i} not</small></span></button>`).join('')}</div>
 <header class="listHead"><h3>${['Üniversite','Kişisel'][folder]||'Tüm notlar'}</h3>${folder>=0?'<button class="back" data-folder="-1">Tümünü göster</button>':''}</header>
 <div class="shelf">${notes.map(([title,detail,page],i)=>folder>-1&&folder!==Number(i===2)?'':
 `<button class="book tile" data-note="${i}">${notebook(i)}<span class="copy"><b>${title}</b><small>${detail}</small><small>Sayfa ${page}</small></span>${icon('chevron-right',18)}</button>`).join('')}</div>`;
function finance(){
 const paid=tasks[1].done;
 const spent=6850+(paid?450:0);
 const amount=n=>n.toLocaleString('tr-TR')+' ₺';
 return `<h1>Finans</h1><div class="ledger"><div class="balance tile">
 <header>Haziran bütçesi ${icon('wallet',25)}</header>
 <small>Kalan</small><strong>${amount(12000-spent)}</strong>
 <span class="track"><i style="width:${spent/120}%"></i></span>
 <header><span>${amount(spent)} harcandı</span><span>12.000 ₺</span></header></div>
 <div><h3>${paid?'Ödenen fatura':'Bekleyen fatura'}</h3><button class="bill tile" data-task="1" aria-pressed="${paid}">${icon('zap')}<span class="copy"><b>Ev interneti</b><small>16 Haziran · 450 ₺</small></span><strong>${paid?'Geri al':'Ödedim'}</strong></button>
 <h3>Son harcamalar</h3>
 ${[...(paid?[['zap','Ev interneti',450]]:[]),['shopping-cart','Market',380],['coffee','Kahve',90],['book-open','Kitap',220]].map(([k,t,n])=>`<div class="line">${icon(k,18)}<span>${t}</span><b>−${amount(n)}</b></div>`).join('')}</div></div>`
}
const screens={today,calendar,notes:library,finance};
function nav(){
 const items=Object.entries(sections).map(([key,[glyph,label]])=>`<button data-screen="${key}" ${section===key?'aria-current="page"':''}>${icon(glyph,21)}${label}</button>`);
 items.splice(2,0,'<button class="add" aria-label="Bugüne görev ekle" data-add>'+icon('plus',24)+'</button>');
 return '<nav aria-label="Uygulama">'+items.join('')+'</nav>'
}
function panel(theme){
 return `<article class="${theme}" data-theme="${theme}" aria-label="${themes[theme]}">
 <div class="screen"><div class="content ${section}">${screens[section](theme)}</div>${nav()}</div></article>`
}
function render(){
 const current=mode==='all'&&narrow.matches?lastTheme:mode;
 const compare=current==='all';
 $('#bar').innerHTML=`<div class="brand"><svg width="27" height="27" viewBox="0 0 28 28"><path d="M4 23C-2 9 11 2 26 2C26 20 15 26 7 23Q12 12 20 7Q10 12 4 23" fill="#275d45"/></svg>Yaprak <small>3.0</small></div>
 <div class="modes" role="group" aria-label="Tasarım">${Object.entries({all:'Yan yana',...themes}).map(([k,n])=>`<button data-mode="${k}" aria-pressed="${current===k}">${n}</button>`).join('')}</div>
 <button data-reset title="Örnekleri sıfırla" aria-label="Örnekleri sıfırla">${icon('rotate-ccw',17)}</button>`;
 $('main').className=compare?'comparison':'single';
 $('main').innerHTML=(compare?Object.keys(themes):[current]).map(panel).join('')
}
const dialog=$('dialog');
function popup(theme,body){
 dialog.className=theme;
 dialog.innerHTML='<button class="close" aria-label="Kapat" data-close>'+icon('x')+'</button>'+body;
 dialog.showModal()
}
function viewNote(theme,i){
 reader=i;
 const [title,detail,pages,body]=notes[i];
 popup(theme,`<small>Sayfa ${pages}</small><h2>${title}</h2><strong>${detail}</strong><p>${body}</p>
 ${i===0?'<div class="formula">P + ½ρv² + ρgh = sabit</div>':''}
 <button class="action" data-close>Okumayı bitir</button>`)
}
function refreshTasks(index){
 for(const article of document.querySelectorAll('article')){
  if(section==='finance'){
   article.querySelector('.content').innerHTML=finance();
   continue
  }
  const button=article.querySelector('[data-task="'+index+'"]');
  if(!button)continue;
  button.classList.toggle('done',tasks[index].done);
  button.setAttribute('aria-pressed',String(tasks[index].done));
  article.querySelector('.count').textContent=tasks.filter(t=>t.done).length+' / '+tasks.length
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button)return;
 const data=button.dataset;
 const theme=button.closest('article')?.dataset.theme;
 if(theme)lastTheme=theme;
 if('close' in data){dialog.close();return}
 if('reset' in data){
  tasks.splice(3);tasks.forEach((t,i)=>t.done=i===2);
  reader=0;water=3;folder=-1;section='today';day=demoDate
 }else if(data.mode){mode=data.mode;if(mode!=='all')lastTheme=mode}
 else if(data.screen){section=data.screen}
 else if(data.week){section='calendar';day=data.week}
 else if(data.folder!=null){folder=folder===Number(data.folder)?-1:Number(data.folder)}
 else if(data.drink){
  const n=Number(data.drink);
  water=water===n?n-1:n;
  for(const meter of document.querySelectorAll('.water')){
   meter.querySelector('small').textContent=water+' / 8 bardak';
   meter.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i<water)))
  }
  return
 }
 else if(data.date){day=data.date}
 else if(data.shift){
  const [year,month]=day.split('-').map(Number);
  day=dateKey(new Date(Date.UTC(year,month-1+Number(data.shift),1)))
 }else if(data.task!=null){
  const i=Number(data.task);tasks[i].done=!tasks[i].done;
  refreshTasks(i);
  if(section==='finance')document.querySelector('.'+theme+' .bill')?.focus({preventScroll:true});
  return
 }else if(data.note!=null){viewNote(theme,Number(data.note));return}
 else if('add' in data){
  popup(theme,`<form><h2>Bugüne ekle</h2><label>Görev<input autofocus required maxlength="80" placeholder="Örn. Kitabı iade et"></label><button class="action">Görevi ekle</button></form>`);
  return
 }else return;
 render();
 if(data.mode)$('#bar [data-mode="'+mode+'"]').focus({preventScroll:true});
 if(theme){
  const key=['screen','date','shift','folder'].find(k=>data[k]);
  if(key)document.querySelector('.'+theme+' [data-'+key+'="'+data[key]+'"]')?.focus({preventScroll:true});
 }
});
dialog.addEventListener('submit',e=>{
 e.preventDefault();
 const name=dialog.querySelector('input').value.trim();
 if(!name)return;
 tasks.push({name,icon:'check',done:false});dialog.close();
 section='today';render();
 document.querySelector('.'+lastTheme+' .job:last-child')?.scrollIntoView({block:'nearest'})
});
dialog.addEventListener('close',()=>{
 if(section==='today')document.querySelectorAll('.resume').forEach(el=>el.outerHTML=resume())
});
narrow.addEventListener('change',render);
render();
