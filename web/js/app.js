import {remoteSetup} from './remote.js';
import './rhythm.js';
import {snapshots} from './snapshots.js';
import './workTabs.js';
import {grip,reorder} from './reorder.js';
import {travelView,showTrip} from './travel.js';
import {deskFrame} from './deskFrame.js';
import {material,enter} from './tactile.js';
import {clearTea} from './tea.js';
import {calendarStyle} from './availability.js';
import {showSpace,spaceLabel} from './spaces.js';
import {filterSettings,destinations} from './surfaces.js';
import {palette} from './palette.js';
import {upNext} from './agendaCard.js';
import {commands,bindCommands} from './commands.js';
import {desktop,updatePhase} from './home.js';
import {daily,pdfResults} from './today.js';
import {$,$$,esc,ic,today,addD,fmt,ds,norm,plain,b64,deb,rel,uid} from './util.js';
import {S,A,hooks,render,sheet,toast,ask,closeTop,openDialogs,seg,sw,val,menu,choose,fade,calm} from './ui.js';
import * as st from './store.js';
import {conf,setConf,all,put,get,db} from './store.js';
import * as cal from './calendar.js';
import {quick,taskForm,payForm,habitForm,eventForm,undoTrash} from './forms.js';
import {tasksView,payView,habitView,trashView,fetchFx} from './lists.js';
import {notesView,flushNote,text as noteText,indexedNote,memoPage} from './notes.js';
import {flushInk} from './ink.js';
import {importFile} from './docs.js';
import {And,Desk,Art,getText,place,syncAlerts,pushWidgets,pullActions,askCal,route} from './native.js';
import {parse,repText} from './when.js';
import {row} from './calendar.js';
import {importIcs} from './ics.js';
import './side.js';
import './scan.js';
import * as sync from './sync.js';
import {healthView} from './saglik.js';
import {diaryView,flushPrivate} from './gunluk.js';
import {codesView} from './kod.js';
import {focusView,rulesView} from './odak.js';
import {apply as applyLook,look,neon} from './gorunum.js';
import * as web from './abone.js';
import {openPath} from './native.js';
import './rapor.js';
import {lessonForm,examForm,studyForm} from './ders.js';
import {docsView,docuForm} from './belge.js';
import {expView,expForm,expRow} from './harcama.js';
import {filesView} from './dosya.js';
A._op={trip:showTrip,lesson:lessonForm,exam:r=>examForm(r),study:r=>studyForm(r),doc:r=>docuForm(r),exp:r=>expForm(r),dos:r=>{S.ds=r.id;A.go({dataset:{v:'files'}})},ent:r=>{S.ds=r.in;A.go({dataset:{v:'files'}})}};
const root=$('#app');
const NAV=[['cal','calendar-days','Takvim'],['tasks','bell','Hatırlatıcı'],['notes','notebook-pen','Notlar'],['pay','credit-card','Ödemeler'],['exp','receipt-text','Harcamalar'],['health','heart-pulse','Sağlık'],['habit','flame','Alışkanlık'],['focus','timer','Odaklan'],['diary','book-lock','Günlük'],['docs','shield-check','Belgeler'],['files','folder-open','Dosyalar'],['travel','plane','Seyahat'],['codes','qr-code','Kodlar'],['more','menu','Diğer']];
const VW={rules:1,trash:1},defaultTabs=['cal','notes','focus'];
function tabs(){
 const saved=conf('tabs');
 return [...new Set(['cal',...(Array.isArray(saved)?saved:defaultTabs)])].filter(v=>v!=='more'&&NAV.some(([id])=>id===v))
}
const shown=()=>[...tabs(),'more'].map(v=>NAV.find(([id])=>id===v));
A.go=el=>{const v=el.dataset.v;if(v==='today')return A.showToday();S.daily=false;if(S.view===v&&v==='cal'){S.sel=S.cur=today()}const ch=S.view!==v;S.view=v;setConf('view',v);render();if(!ch)$('#main').scrollTop=0;if(ch)enter($('#main').firstElementChild)};
const soften=e=>{if(e&&!calm())e.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'})};
const mobileNav=matchMedia('(max-width:819px)');
function updateNav(){
 const nav=$('#nav'),home=$('.navToday',nav);
 if(!home)return;
 const pinned=mobileNav.matches&&conf('pinToday',false);
 if(pinned)home.dataset.v='today';else delete home.dataset.v;
 const daily=S.daily&&S.view==='cal'&&(pinned||!mobileNav.matches&&document.documentElement.dataset.style==='mist');
 const buttons=$$('#nav>button[data-v]');
 const index=buttons.findIndex(b=>b.dataset.v===S.view);
 const current=daily?home:buttons[index<0?buttons.length-1:index];
 nav.style.setProperty('--tabs',buttons.length);
 nav.classList.toggle('sevenTabs',buttons.length===7);
 nav.style.setProperty('--active',Math.max(0,buttons.indexOf(current)));
 for(const b of new Set([home,...buttons])){
  b.classList.toggle('on',b===current);
  if(b===current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 $('.deskToggle',nav).setAttribute('aria-pressed',String(root.classList.contains('withPanel')));
 $('.foldNav',nav).setAttribute('aria-expanded',String(!root.classList.contains('compactNav')));
 const id=current.dataset.v||'today';
 if(nav.dataset.selected!==id||nav.dataset.count!==String(buttons.length)){
  nav.dataset.selected=id;nav.dataset.count=buttons.length;
  current.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 }
}
mobileNav.addEventListener('change',updateNav);
let navH='',lastV;
hooks.render=()=>{clearTea();const M=$('#main'),same=lastV===S.view,dayPane='.mday,.dsk,.lvs',pane=same&&S.view==='cal'&&$(dayPane),agenda=same&&S.calv==='agenda'&&$('.agl'),agendaY=agenda&&agenda.dataset.date===S.sel&&agenda.scrollTop,offset=pane&&pane.querySelector('.dl')?.dataset.date===S.sel&&pane.scrollTop,kp='#main .col, #main .cv, #main .payv',keep=same&&$(kp)?.scrollTop,m=same&&M.scrollTop,af=document.activeElement?.id,av=document.activeElement?.value;lastV=S.view;if(!same&&M.scrollTop)M.scrollTop=0;
  // menü yalnız içeriği değişince kurulur; sekme geçişinde sadece seçili olan işaretlenir
  desktop();
  const N=shown(),h=`<div class="brand" aria-hidden="true"><b>${new Date().getDate()}</b><span>Yaprak</span></div><button class="navToday" data-a="showToday" title="Bugün">${ic("house")}<span>Bugün</span></button>${N.map(([v,i,t])=>`<button data-a="go" data-v="${v}" title="${t}" aria-label="${t}" class="n-${v}">${ic(i)}<span>${t}</span></button>`).join('')}<button data-a="deskPanel" class="deskToggle" aria-label="Sağ panel" title="Gün paneli">${ic("columns-2")}<span>Panel</span></button><button data-a="compactNav" class="foldNav" aria-label="Menü genişliği" title="Menü genişliği">${ic("chevron-left")}<span>Daralt</span></button><button data-a="search" class="n-s" title="Ara (Ctrl+K)" aria-label="Ara">${ic('search')}<span>Ara</span></button>`;if(h!==navH){navH=h;$('#nav').innerHTML=h}
  updateNav();
  document.body.dataset.view=S.view;
  if(S.view!=='more')S.settingQuery='';
  ({cal:S.daily?daily:cal.view,tasks:tasksView,notes:notesView,pay:payView,habit:habitView,more:moreView,trash:trashView,health:healthView,diary:diaryView,codes:codesView,focus:focusView,rules:rulesView,exp:expView,docs:docsView,travel:travelView,files:filesView}[S.view]||cal.view)(M);
  showSpace(M);
  deskFrame(nav,NAV.find(([id])=>id===S.view)?.[2]||({rules:'Kurallar',trash:'Çöp kutusu'}[S.view]||'Yaprak'));hooks.workspace();
  // kaydırma yeri yalnız gerekince yazılır: yazmak yerleşimi hemen hesaplatır
  if(agendaY&&$('.agl'))$('.agl').scrollTop=agendaY;if(offset&&$(dayPane))$(dayPane).scrollTop=offset;if(m)M.scrollTop=m;if(keep){const k=$(kp);if(k)k.scrollTop=keep}if(af==='settingsQuery')$('.findSetting input')?.focus({preventScroll:true});if(af==='taskadd'){const i=$('#taskadd');if(i){i.focus();i.value=av||''}}};
// Bildirim ve widget verisi, ekran boştayken hazırlanır; canlandırmaları takmaz
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:2500}):setTimeout(f,60);
const heavy=deb(()=>idle(()=>{try{syncAlerts()}catch(e){console.error(e)}idle(()=>pushWidgets().catch(console.error))}),500);
// Kayıt değişince liste yeniden çizilir; satırlar eski yerlerinden yenisine kayar
const RW='#main .row>.rb[data-id],#main .nc>button[data-a=note]',rw0=e=>e.closest('.tk1,.pr1,.nc,.row'),rk=e=>e.dataset.id+'|'+(e.dataset.a==='note'?'':e.dataset.k==='task'?'':e.dataset.s||'');
const places=()=>{const m=new Map();for(const e of $$(RW)){const r=rw0(e).getBoundingClientRect();if(r.bottom>-200&&r.top<innerHeight+200)m.set(rk(e),r)}return m};
function settle(m){if(!m.size)return;const o={duration:230,easing:'cubic-bezier(.2,.8,.2,1)'},L=[];for(const e of $$(RW)){const b=rw0(e),r=b.getBoundingClientRect(),q=m.get(rk(e));if(r.top>innerHeight||r.bottom<0)continue;if(q){const x=q.left-r.left,y=q.top-r.top;if(Math.abs(x)+Math.abs(y)>1)L.push([b,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}]])}else L.push([b,[{opacity:0},{opacity:1}]])}if(L.length<60)L.forEach(([b,k])=>b.animate(k,o))}
let stm=0,till=0;const soft=()=>{clearTimeout(stm);stm=setTimeout(()=>{if($('.page'))return;const m=calm()||S.view==='cal'?new Map():places();render();settle(m)},Math.max(30,till-performance.now()))};render._soft=soft;render._hold=ms=>till=performance.now()+ms;
st.onChange(()=>{soft();heavy()});
document.addEventListener('saveerror',()=>toast('Kaydedilemedi: cihazda yer kalmamış olabilir'));
A.day=el=>{const d=el.dataset.d;if(d===today()&&d===S.sel)return A.showToday();if(cal.pick(d))return;S.sel=d;if(d.slice(0,7)!==S.cur.slice(0,7))S.cur=d;render()};
A.goday=el=>cal.grow(el,()=>{S.sel=S.cur=el.dataset.d;S.calv=cal.small()||/year|agenda|week/.test(S.calv)?'day':S.calv});
A.gomonth=el=>cal.grow(el.closest('section'),()=>{S.cur=S.sel=el.dataset.d;S.calv='month'});
A.calv=el=>{S.daily=false;S.calv=el.dataset.v;setConf('calv',S.calv);if(S.calv==='month')S.cur=S.sel;render();soften($('.cv>*'))};
A.calvmenu=el=>menu(el,[...cal.VIEWS.map(([v,t])=>({t,icon:v==='leaf'?'file':'calendar-days',on:S.calv===v,f(){A.calv({dataset:{v}})}})),'-',{t:'Yazı boyutu ve görünüm',icon:'settings-2',f:A.calDisplay},{t:'Boş zaman bul',icon:'calendar-clock',f:()=>A.freeTime()},{t:'Takvimler',icon:'eye',f:A.cals}]);
A.step=el=>{if(S.daily)A.backMonth();cal.step(+el.dataset.n)};A.today=A.showToday;A.side=()=>{S.side=!S.side;setConf('side',S.side);render()};
A.jump=()=>{const el=sheet('Güne git',`<label class="f"><span>Tarih</span><input type="date" id="jumpd" value="${S.sel}"></label>`,{cls:'small',foot:'<button class="btn pri" data-ok>Git</button>'});$('[data-ok]',el).onclick=()=>{const v=$('#jumpd',el).value;el.close();if(v){S.sel=S.cur=v;render()}}};
A._quick=o=>quick(o);A._task=taskForm;A._trash=id=>{const n=get(id);if(n)undoTrash(id,n.title||'Not')};A.newpay=()=>payForm();A.newhabit=()=>habitForm();
A._shared=async(t,title)=>{const v=await choose('Yaprak’a ekle',[{v:'task',t:'Hatırlatıcı',icon:'bell'},{v:'event',t:'Etkinlik',icon:'calendar'},{v:'note',t:'Not',icon:'notebook-pen'}]);const u=(t||'').match(/https?:\/\/\S+/)?.[0]||'';if(v==='note'){const n=put({type:'note',kind:'text',title:title||'',html:'<p>'+esc(t).replace(/\n/g,'</p><p>')+'</p>'});A.note({dataset:{id:n.id}})}else if(v){const p=parse((title||t.replace(u,'').trim()||u).split('\n')[0].slice(0,140));v==='task'?taskForm({type:'task',title:p.title,date:p.date,time:p.time,notes:title?t:'',url:u,alerts:[0]}):eventForm({type:'event',title:p.title,date:p.date||today(),end:p.date||today(),allDay:!p.time,start:p.time||'09:00',stop:'10:00',desc:t,url:u,cal:conf('lastCal','cal:kisisel'),alerts:[10]})}};
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.dataset.qa==='task'){const i=$('#taskadd');const p=parse(i.value);if(!p.title)return;const l=get(S.tf)?.type==='list'?S.tf:conf('lastList','list:genel');const d=p.date||(S.tf==='today'?today():null);i.value='';put({type:'task',title:p.title,date:d,time:p.time,rep:p.rep,list:l,alerts:[0],star:S.tf==='star'});toast(d?`${rel(d)}${p.time?' '+p.time:''} hatırlatılacak`:'Eklendi');}});
// ---- arama
A.search=()=>{const el=sheet('Ara',`<input class="ti" id="gq" type="search" autofocus placeholder="Ara veya /komut yaz…" aria-label="Ara" autocomplete="off"><div class="res"></div>`,{cls:'top'});
  const f=()=>{const q=norm($('#gq',el).value.trim());const R=$('.res',el);const cmd=commands($('#gq',el).value.trim());if(q.startsWith('/')||q.length<2){R.innerHTML=cmd+($('.page')||q.startsWith('/')?'':destinations(NAV,q));return}const hit=(...x)=>x.some(y=>y&&norm(y).includes(q));
    function firstMatches(list,predicate){
      const found=[];
      for(const row of list)if(predicate(row)){found.push(row);if(found.length===40)break}
      return found
    }
    const E=all('event').filter(r=>hit(r.title,r.loc,r.desc)).sort((a,b)=>b.date.localeCompare(a.date)),T=firstMatches(all('task'),r=>hit(r.title,r.notes,...(r.items||[]).map(i=>i.t))),P=firstMatches(all('pay'),r=>hit(r.title,r.notes)),N=firstMatches(all('note'),n=>!n.lock&&indexedNote(n).includes(q)),D=all('day').filter(r=>hit(r.text)),X=all('ext').flatMap(x=>(x.items||[]).filter(i=>hit(i.t,i.l)).slice(0,20).map(i=>({k:'ext',r:{id:x.id,title:i.t,date:i.d,start:i.s,allDay:!i.s,color:i.c},s:i.d,t:i.s||''})));
    const G=(t,L)=>L.length?`<h4>${t}</h4>${L.slice(0,40).join('')}`:'';
    R.innerHTML=cmd+($('.page')?'':destinations(NAV,q))+G('Etkinlikler',E.slice(0,40).map(r=>row({k:'event',r,s:r.date},{date:1})))+G('Seyahatler',all('trip').filter(r=>hit(r.title,r.notes)).map(r=>row({k:'trip',r,s:r.date},{date:1})))+G('Telefon takvimi',X.slice(0,40).map(x=>row(x,{date:1})))+G('Hatırlatıcılar',T.map(r=>row({k:'task',r,s:r.date||today(),done:!!r.done},{date:!!r.date})))+G('Notlar',N.slice(0,40).map(n=>{
      const page=memoPage(n,q),snippet=page?`Sayfa ${page} · ${n.pages[page-1].memo}`:noteText(n);
      return `<div class="row"><span class="ni">${ic(page?'file-text':'notebook-pen')}</span><button class="rb" data-a="note" data-id="${esc(n.id)}" data-page="${page}"><b>${esc(n.title||'Adsız not')}</b><small>${esc(snippet.slice(0,90))}</small></button></div>`
    }))+G('Ödemeler',P.map(r=>row({k:'pay',r,s:r.date})))+G('İlaçlar',all('med').filter(r=>hit(r.title,r.notes)).map(r=>`<div class="row"><span class="ni">${ic('pill')}</span><button class="rb" data-a="editmed" data-id="${r.id}"><b>${esc(r.title)}</b><small>${esc([r.dose,(r.times||[]).join(', ')].filter(Boolean).join(' · '))}</small></button></div>`))+G('Kodlar',all('code').filter(r=>hit(r.title,r.text)).map(r=>`<div class="row"><span class="ni">${ic('qr-code')}</span><button class="rb" data-a="codeopen" data-id="${r.id}"><b>${esc(r.title)}</b></button></div>`))+G('Belgeler',all('doc').filter(r=>hit(r.title,r.owner,r.notes)).map(r=>`<div class="row"><span class="ni">${ic('shield-check')}</span><button class="rb" data-a="editdocu" data-id="${r.id}"><b>${esc(r.title)}</b><small>${esc([r.owner,fmt(r.date,'y')+' bitiyor'].filter(Boolean).join(' · '))}</small></button></div>`))+G('Dosyalar',all('dos').filter(r=>hit(r.title,r.notes)).map(r=>[r,r.notes]).concat(all('ent').filter(e=>get(e.in)&&!get(e.in).trash&&hit(e.text,e.loc?.n)).map(e=>[get(e.in),fmt(e.date,'k')+': '+(e.text||e.loc?.n||'')])).map(([r,t])=>`<div class="row"><span class="ni">${ic(r.icon||'folder')}</span><button class="rb" data-a="gofile" data-id="${r.id}"><b>${esc(r.title)}</b><small>${esc((t||'').slice(0,90))}</small></button></div>`))+G('Harcamalar',all('exp').filter(r=>hit(r.title,r.notes,r.text)).sort((a,b)=>b.date.localeCompare(a.date)).map(expRow))+G('Dersler ve sınavlar',all('lesson').concat(all('exam')).filter(r=>hit(r.title,r.teacher,...(r.topics||[]).map(t=>t.t))).map(r=>`<div class="row"><span class="ni">${ic(r.type==='exam'?'calendar-clock':'graduation-cap')}</span><button class="rb" data-a="open" data-id="${r.id}"><b>${esc(r.title)}</b><small>${r.type==='exam'?'Sınav, '+fmt(r.date,'y'):'Ders'}</small></button></div>`))+G('Günün notları',D.slice(0,40).map(r=>`<div class="row"><span class="ni">${ic('smile')}</span><button class="rb" data-a="dayrec" data-d="${r.date}"><b>${fmt(r.date,'y')}</b><small>${esc(r.text.slice(0,90))}</small></button></div>`))||'';
    if(all('note').some(n=>!n.lock&&n.pages?.some(p=>p.pdf))){
      const box=document.createElement('div');box.className='hint';box.textContent='PDF metinleri aranıyor…';R.append(box);
      setTimeout(()=>{if(box.isConnected)pdfResults(q,box)},360)
    }else if(!R.innerHTML)R.innerHTML='<p class="empty">Sonuç yok.</p>'};
  $('#gq',el).oninput=f;f();
  bindCommands(el);
  el.addEventListener('click',e=>{if(e.target.closest('[data-a=note],[data-k=trip],[data-a=gofile],.jumpViews button'))el.close()})};
A.gofile=el=>{S.ds=el.dataset.id;S.dsq='';A.go({dataset:{v:'files'}})};
A.ocr=async()=>{const {pickImg,cropOne}=await import('./scan.js'),f=await pickImg();if(!f)return;const c=await cropOne(f,'Yazının olduğu yeri seç','Oku');if(!c)return;toast('Yazılar okunuyor…');try{const t=await(await import('./fis.js')).readText(c);if(!t)return toast('Yazı bulunamadı');const n=put({type:'note',kind:'text',title:t.split('\n')[0].slice(0,60),html:t.split('\n').map(x=>`<p>${esc(x)}</p>`).join('')});A.note({dataset:{id:n.id}})}catch(e){console.error(e);toast('Yazı okunamadı')}};
// ---- bilgisayardaki hızlı ekleme satırı: yazdıkça ne anlaşıldığını döndürür, onaylanınca kaydeder
function quickLine(text,go,kind){const p=parse(text),k=kind||p.kind||(p.stop?'event':'task'),T=today();if(go&&p.title){if(k==='note')put({type:'note',kind:'text',title:p.title,html:'',date:p.date||null});else if(k==='event')put({type:'event',title:p.title,date:p.date||T,end:p.date||T,allDay:!p.time,start:p.time||'09:00',stop:p.stop||(p.time?`${String(Math.min(23,+p.time.slice(0,2)+1)).padStart(2,'0')}:${p.time.slice(3)}`:'10:00'),rep:p.rep||null,cal:conf('lastCal','cal:kisisel'),alerts:[10]});else put({type:'task',title:p.title,date:p.date||null,time:p.time||null,rep:p.rep||null,list:conf('lastList','list:genel'),alerts:[0]})}
  return{title:p.title,k,when:[p.date?rel(p.date)+(/^(Bugün|Yarın|Dün)$/.test(rel(p.date))?'':', '+fmt(p.date,'g')):k==='note'?'':'Tarihsiz',p.time,p.rep?repText(p.rep):''].filter(Boolean).join(', ')}}
// ---- diğer / ayarlar
function moreView(m){const L=(i,t,d,a,x='')=>`<button class="li" data-a="${a}" ${x}>${ic(i)}<span><b>${t}</b>${d?`<small>${d}</small>`:''}</span>${ic('chevron-right')}</button>`;const p=And?JSON.parse(And.perms()):null;const no=p&&(!p.notif||!p.exact||!p.batt||!p.full);
  m.innerHTML=`<div class="col wide set"><div class="hb1"><h1>Diğer</h1><button class="btn sm" data-a="tabset">${ic('settings-2')}Menüyü düzenle</button></div>
  <section class="tls">${NAV.filter(n=>n[0]!=='more'&&!tabs().includes(n[0])).concat([['rules','zap','Kurallar']]).map(([v,i,t])=>`<button data-a="go" data-v="${v}">${ic(i)}<span>${t}</span></button>`).join('')}<button data-a="voice">${ic('mic')}<span>Ses kaydı</span></button><button data-a="scancode">${ic('scan-barcode')}<span>Kod oku</span></button><button data-a="fis">${ic('receipt-text')}<span>Fiş oku</span></button><button data-a="ocr">${ic('scan-line')}<span>Fotoğraftan yazı</span></button></section>
  ${no?`<section class="warn"><h4>Bildirimler için gerekli izinler</h4>${!p.notif?L('bell','Bildirim izni ver','Hatırlatıcıların görünmesi için','perm','data-p="notif"'):''}${!p.exact?L('clock','Tam zamanında uyarı izni ver','Alarmların gecikmemesi için','perm','data-p="exact"'):''}${!p.batt?L('timer','Pil kısıtlamasını kaldır','Samsung arka planda uygulamayı uyutmasın','perm','data-p="batt"'):''}${!p.full?L('maximize-2','Tam ekran uyarı izni ver','“Güçlü” hatırlatıcılar kilit ekranında açılsın','perm','data-p="full"'):''}</section>`:''}
  <section><h4>Eşitleme ve yedek</h4>${L('refresh-cw','Kendi sunucun','Şifreli internet eşitlemesi','remoteSetup')}${all('note').some(n=>n.dup)?L('copy','Eşitleme kopyaları','İki sürümü karşılaştır','compareNotes'):''}${Desk?L('smartphone','Telefonla eşitle','<span id="syncst">'+sync.stText()+'</span>','pairshow')+(conf('server')?`<div class="li">${sw('server',true,'Eşitleme açık','Aynı Wi-Fi’daki eşleşmiş telefon bağlanabilir')}</div>`:''):And?L('monitor',conf('pair')?'Bilgisayar bağlantısı':'Bilgisayarla eşleştir','<span id="syncst">'+(conf('pair')||sync.st.state?esc(sync.stText()):'Kayıtlar ve dosyalar aynı Wi-Fi üzerinden eşitlenir')+'</span>','pairform')+(conf('pair')?L('refresh-cw','Şimdi eşitle','','syncnow'):''):`<p class="hint">${Art?'Kayıtların Claude hesabında, sana özel saklanır. Eklenen dosyalar yalnız bu tarayıcıda durur. <span id="syncst"></span>':'Kayıtlar bu tarayıcıda durur.'}</p>`}${L('clock','Yedek geçmişi','Otomatik yerel yedek ve son üç kopya','historyLocal')}${L('download','Yedek al','Bütün kayıtlar ve dosyalar tek dosyada','backup')}${L('upload','Yedekten yükle','Var olan kayıtlarla birleşir','restorefile')}${L('trash-2','Çöp kutusu',st.trashed().length+' kayıt','go','data-v="trash"')}</section>
  <section><h4>Takvim</h4>${L('type','Takvim yazı boyutu','Yazı boyutu ve ay görünümü','calDisplay')}${L('settings-2','Bugün ekranı','Açılış ve kart sırası','homeSettings')}${L('calendar-days','Takvimler','Renk, göster, gizle, .ics al','cals')}${L('rss','Bağlantıyla takvim ekle','Google veya Outlook takvimin kendiliğinden yenilenir','websub')}${L('share-2','Takvimi .ics olarak ver','Google, Outlook ve Samsung açabilir','icsout')}${And?`<div class="li">${sw('devCal',conf('devCal',false),'Telefondaki takvimleri göster','Samsung ve Google takvimleri, salt okunur')}</div>`:''}
   <div class="li">${sw('weekNo',conf('weekNo',false),'Hafta numaraları')}</div><div class="li f"><span>Hafta başlangıcı</span>${seg('first',conf('first',1),[[1,'Pazartesi'],[0,'Pazar'],[6,'Cumartesi']])}</div></section>
  <section><h4>Hatırlatmalar</h4><label class="li ln3"><span>Saatsiz hatırlatmaların saati</span><input type="time" name="dayHour" value="${conf('dayHour','09:00')}"></label><label class="li ln3"><span>Ödeme hatırlatma saati</span><input type="time" name="payHour" value="${conf('payHour','10:00')}"></label>${And||Desk?`<div class="li">${sw('sum',conf('sum',false),'Sabah özeti','O gün ne varsa tek bildirimde')}</div>${conf('sum',false)?`<label class="li ln3"><span>Özetin saati</span><input type="time" name="sumHour" value="${conf('sumHour','08:00')}"></label>`:''}`:''}${And?`<div class="li f"><span>Samsung Takvim bildirimi<br><small>Hatırlatmalar telefonun takvimine “Yaprak” adıyla yazılır, uyarıyı da o verir</small></span>${seg('calOut',conf('calOut','off'),[['off','Kapalı'],['both','İkisi de'],['cal','Yalnız takvim']])}</div>${conf('calOut','off')==='cal'?'<p class="hint">Tamamla ve Ödendi düğmeleri yalnız Yaprak bildiriminde bulunur. Güçlü uyarılar yine Yaprak’tan gelir.</p>':''}`+L('bell','Deneme bildirimi','5 saniye sonra gelir','testn'):Desk?L('bell','Deneme bildirimi','','testn')+`<label class="li ln3"><span>Hızlı ekleme satırı<br><small>Her programın üstünde açılır</small></span><select name="kisa">${[['cay','Ctrl + Alt + Y'],['css','Ctrl + Shift + Boşluk'],['cae','Ctrl + Alt + E'],['yok','Kapalı']].map(([v,t])=>`<option value="${v}" ${conf('kisa','cay')===v?'selected':''}>${t}</option>`).join('')}</select></label>`:Art?'<p class="hint">Bu web sürümü kapalıyken bildirim gönderemez. Bildirimler Windows ve Android uygulamasında çalışır.</p>':window.Notification&&Notification.permission!=='granted'?L('bell','Tarayıcı bildirimlerini aç','Yalnız sayfa açıkken','webn'):''}</section>
  <section><h4>Görünüm</h4><div class="li">${sw('tactile',conf('tactile',true),'Canlı yüzeyler','Fincan, ilaç kutusu, kâğıt ve kabartmalı düğmeler')}</div><div class="li">${sw('motion',conf('motion',true),'Hareket efektleri','Cihazın hareket azaltma ayarına uyar')}</div>${L('layout-grid','Çalışma alanları',spaceLabel()+' · Üniversite, Kişisel, İş','spaces')}${L('palette','Renk ve biçem','Pus, Klasik, Cam veya Neon · Zemin, vurgu ve yazı tipi','look')}${L('layout-grid','Sekmeler','Menüde hangi bölümler dursun','tabset')}${look().style==='neon'?'<p class="hint li">Neon biçemi her zaman koyudur.</p>':look().style==='mist'&&look().dynamic==='clock'?'<p class="hint li">Renk ve biçem içinde saate göre tema açık.</p>':`<div class="li f"><span>Tema</span>${seg('theme',conf('theme','auto'),[['auto','Cihaza uy'],['light','Açık'],['dark','Koyu']])}</div>`}${And?`<div class="li f"><span>Widget teması</span>${seg('wTheme',conf('wTheme','auto'),[['auto','Cihaza uy'],['light','Açık'],['dark','Koyu']])}</div><label class="li ln3"><span>Widget arka planı</span><input type="range" name="wAlpha" min="0" max="100" step="5" value="${conf('wAlpha',100)}"></label>${L('layout-grid','Ana ekrana widget ekle','','addwidget')}`:''}${Desk?`<div class="li">${sw('autostart',conf('autostart',true),'Windows açılınca başlat','Bildirimlerin gelmesi için arka planda çalışır')}</div><div class="li">${sw('mini',conf('mini',false),'Masaüstü widget’ı','Ay, bugünün listesi ve yaklaşan ödemeler ayrı küçük pencerede')}</div>`:''}</section>
  <section>${L('info','Yaprak hakkında','Sürüm 3.0.0 Beta 3 · 39','about')}</section></div>`;
  filterSettings(m,S)
}
document.addEventListener('change',e=>{const n=e.target.name;if(!e.target.closest('.set'))return;const v=e.target.type==='checkbox'?e.target.checked:e.target.value;
  if(n==='motion'||n==='tactile'){setConf(n,v);material();render()}else if(n==='theme'){setConf('theme',v);fade(theme)}else if(n==='first'){setConf('first',+v);heavy()}else if(n==='server'){setConf('server',v);Desk.server(v)}else if(n==='calOut'){setConf(n,v);And.calOut(v);render()}else if(n==='kisa'){setConf(n,v);Desk.hotkey(v).then(ok=>ok||toast('Bu kısayolu başka bir program kullanıyor'))}else if(n==='autostart'){setConf('autostart',v);Desk.autostart(v)}else if(n==='mini'){setConf(n,v);Desk.miniShow(v);heavy()}else if(n==='wAlpha'){setConf(n,+v);heavy()}else if(['weekNo','dayHour','payHour','wTheme','sumHour'].includes(n)){setConf(n,v);heavy()}else if(n==='sum'){setConf(n,v);heavy();render()}
  else if(n==='devCal'){setConf('devCal',v);if(v)And.calendar(true);else{const x=db['ext:'+conf('dev')];if(x)put({...x,gone:1,items:[]})}}});
const sysDark=()=>And?.night?And.night():matchMedia('(prefers-color-scheme:dark)').matches;
let lastHour;
const opaque=matchMedia('(prefers-reduced-transparency: reduce)');
opaque.addEventListener('change',()=>theme());
let themeCall=0;
function checkPalette(){
 updatePhase();
 const l=look();
 if(l.style==='mist'&&l.dynamic==='clock'&&lastHour!==new Date().getHours())theme()
}
document.addEventListener('visibilitychange',checkPalette);
export function theme(){material();lastHour=new Date().getHours();const l=look(),nz=l.style==='neon',t=nz?'dark':palette(l,conf('theme','auto')).scheme,h=document.documentElement,dark=t==='dark'||t==='auto'&&sysDark();
  // Android'de WebView cihazın temasını bildirmeyebilir; tema telefonun kendisinden sorulur. Web sürümünde "Cihaza uy" görüntüleyicinin temasıdır.
  if(Art&&t==='auto'){if(h.dataset.y){delete h.dataset.y;if(h.dataset.o)h.dataset.theme=h.dataset.o;else h.removeAttribute('data-theme')}}
  else if(t==='auto'&&!And)h.removeAttribute('data-theme');
  else{if(Art&&!h.dataset.y){h.dataset.y=1;h.dataset.o=h.dataset.theme||''}h.dataset.theme=dark?'dark':'light'}
  applyLook(dark||!And&&t==='auto'&&sysDark());And&&(And.theme2?And.theme2(dark,document.documentElement.classList.contains('amo')):And.theme(dark));if(nz&&And?.bars){const p=neon();And.bars(p.top,p.bot)}
  else if(And?.bars&&h.dataset.style==='mist'&&!h.classList.contains('hasbg')){
   And.bars(dark?'#1e262e':'#e7eef5',dark?'#191d22':'#f3f6f9')
  }
  const token=++themeCall;
  const railEffect=l.style==='mist'&&!opaque.matches&&!h.classList.contains('hasbg')&&!h.classList.contains('railPhoto')?l.railMaterial||'acrylic':'none';
  if(Desk)Promise.resolve(Desk.theme(t,railEffect)).then(ok=>{
   if(token===themeCall)h.classList.toggle('nativeRail',!!ok)
  }).catch(()=>{if(token===themeCall)h.classList.remove('nativeRail')})
}
A._theme=theme;A._heavy=()=>heavy();
A.tabset=()=>{
  const options=NAV.filter(([v])=>v!=='cal'&&v!=='more');
  let order=tabs().filter(v=>options.some(([id])=>v===id));
  const el=sheet('Menüyü düzenle',`<div class="pinToday">${sw('pinToday',conf('pinToday',false),'Alt menüde Bugün')}</div><p class="hint">Bölümleri seç. Soldan sürükleyerek veya oklarla sırala.</p><div class="tabOrder"></div>`,
    {cls:'small tabPrefs',foot:'<button class="btn sm" data-reset>Sıfırla</button><button class="btn pri" data-x>Tamam</button>'});
  const list=$('.tabOrder',el);
  function draw(){
    list.innerHTML=[...order,...options.map(([id])=>id).filter(id=>!order.includes(id))].map((v,k)=>{
      const [,i,t]=options.find(([id])=>id===v),on=k<order.length;
      const move=(d,label,icon)=>`<button class="ib" data-move="${d}" aria-label="${t} ${label}" ${k+d<0||k+d>=order.length?'disabled':''}>${ic(icon)}</button>`;
      return `<div data-tab="${v}">${on?grip+move(-1,'yukarı','chevron-up')+move(1,'aşağı','chevron-down'):''}${sw('t_'+v,on,ic(i)+esc(t))}</div>`
    }).join('')
  }
  function save(id,dir){
    setConf('tabs',['cal',...order]);render();draw();
    const row=$('[data-tab="'+id+'"]',list);
    if(row)(dir&&$('[data-move="'+dir+'"]:enabled',row)||$('input',row)).focus()
  }
  reorder(list,(id,index)=>{
    order.splice(order.indexOf(id),1);order.splice(index,0,id);save(id)
  });
  const pin=$('[name=pinToday]',el);
  pin.onchange=()=>{setConf('pinToday',pin.checked);updateNav()};
  list.onchange=e=>{
    const id=e.target.closest('[data-tab]').dataset.tab;
    order=e.target.checked?[...order,id]:order.filter(v=>v!==id);save(id)
  };
  list.onclick=e=>{
    const b=e.target.closest('[data-move]');if(!b)return;
    const id=b.parentElement.dataset.tab,k=order.indexOf(id),d=+b.dataset.move;
    order.splice(k,1);order.splice(k+d,0,id);save(id,d)
  };
  $('[data-reset]',el).onclick=()=>{if(mobileNav.matches){pin.checked=false;setConf('pinToday',false)}order=defaultTabs.slice(1);save(order[0])};
  draw()
};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);document.addEventListener('night',theme);
A.perm=el=>And.reqPerm(el.dataset.p);A.addwidget=async()=>{const v=await choose('Hangi widget?',[{v:'month',t:'Ay',d:'Büyük takvim, kayıtlarla'},{v:'leaf',t:'Yaprak',d:'Günün takvim yaprağı'},{v:'agenda',t:'Ajanda',d:'Bugün ve sonrası, işaretlenebilir'},{v:'pay',t:'Ödemeler',d:'Yaklaşan ödemeler, banka logolarıyla'},{v:'note',t:'Not',d:'Sabitlediğin not'},{v:'health',t:'İlaçlar',d:'Bekleyen doz sayısı'},{v:'focus',t:'Odaklan',d:'Sayaç ve bitiş saati'},{v:'quick',t:'Hızlı ekle',d:'Etkinlik, hatırlatıcı, not, kalem'}]);if(v)And.pinWidget(v)};
A.testn=()=>{const L=[{id:'test|x|0',rec:'',k:'test',at:Date.now()+(And?5000:300),title:'Yaprak bildirimi çalışıyor',body:'Hatırlatıcıların böyle görünecek.',style:'normal'}];if(And){And.test(JSON.stringify(L[0]));toast('5 saniye bekle')}else Desk.test(L[0])};
A.webn=()=>Notification.requestPermission().then(render);
A.icsout=()=>A._ics(all('event'),'Yaprak');
A.about=()=>sheet('Yaprak 3.0.0 Beta 3',`<p>Takvim, hatırlatıcı, not ve ödeme uygulaması. Reklam yok, hesap yok; verin senin cihazlarında.</p><button class="btn" data-a="releaseCheck">GitHub’da güncelleme ara</button><p class="hint" role="status" data-release></p><h4>Kullanılan açık kaynaklar</h4><p class="hint">KaTeX, Marked ve Turndown (MIT), jsdiff (BSD-3-Clause).</p><p class="hint">Banka logoları: Turkish Bank Logos SVG derlemesi (bankaların kendi siteleri ve Wikimedia Commons; A&amp;T Bank logosu CC BY-SA 4.0). Servis logoları: Dashboard Icons (Apache 2.0) ve Simple Icons (CC0). Bulunamayanlarda Lawnicons (Apache 2.0) ve Arcticons (CC BY-SA 4.0) simgeleri renklendirildi. Küçük kutular için logoların amblemi kesildi. Bütün logolar sahiplerinin markasıdır, yalnız tanıtma amacıyla gösterilir; Yaprak’ın bu kurumlarla bağı yoktur. Arayüz simgeleri: Lucide (ISC). Yazı tipi: Archivo (OFL). PDF.js (Apache 2.0), EmbedPDF PDFium (MIT) ve PDFium (BSD), mammoth (BSD), SheetJS (Apache 2.0), jsPDF (MIT), perfect-freehand (MIT), DOMPurify (Apache 2.0 / MPL), qrcode-generator (MIT), pdf-lib (MIT), fflate (MIT), ZXing (Apache 2.0), Tesseract.js ve Türkçe yazı modeli (Apache 2.0). Windows’ta yazıya çevirme: sherpa-onnx (Apache 2.0), ONNX Runtime (MIT), OpenAI Whisper turbo (MIT), Silero VAD (MIT), seek-bzip (MIT). Besin değerleri yaklaşıktır; barkodla aranan ürünler Open Food Facts’ten (ODbL) gelir.</p><p class="hint">Dinî bayram günleri 2030’a kadar hesaplanmış tarihlerdir; hicri tarih Ümmü’l-Kurâ takvimine göredir ve Diyanet takviminden bir gün farklı olabilir.</p>`);
// ---- yedek
export async function backupBlob(){
  if(!await flushAll())throw Error('Kayıt tamamlanamadı');
  const recs=Object.values(db);
  const parts=['{"app":"yaprak","v":1,"at":'+Date.now()+',"recs":',JSON.stringify(recs),',"files":{'];
  let first=true;
  for(const r of recs){
    if(r.type!=='file'||r.gone)continue;
    const blob=await st.getBlob(r.id);
    if(!blob||r.size!=null&&r.size!==blob.size)throw Error('Eksik dosya');
    parts.push((first?'':',')+JSON.stringify(r.id)+':"'+await b64(blob)+'"');
    first=false
  }
  parts.push('}}');
  return new Blob(parts,{type:'application/json'})
}
A.backup=async()=>{
  toast('Yedek hazırlanıyor…');
  try{
    const data=await backupBlob();
    if(await A._save(data,`Yaprak yedek ${today()}.json`)!==false)setConf('bkAt',today())
  }catch{toast('Yedek oluşturulamadı. Kayıtları ve ek dosyaları kontrol et.')}
};
export async function restoreText(t){
  let j;
  try{j=JSON.parse(t)}catch{}
  if(j?.app!=='yaprak'||j.v!==1||!Array.isArray(j.recs)||!j.files||typeof j.files!=='object'||Array.isArray(j.files)){
    toast('Bu yedek geçersiz veya sürümü desteklenmiyor');return false
  }
  try{
    if(!await flushAll())return false;
    const n=await st.restoreBackup(j.recs,j.files);
    toast(`${n} kayıt yüklendi`);render();return true
  }catch{
    toast('Yedek yüklenemedi. Dosyayı ve boş depolama alanını kontrol et.');return false
  }
}
A.restorefile=()=>{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{if(i.files[0])restoreText(await i.files[0].text())};i.click()};
// ---- klavye, geri tuşu, sürükle bırak
document.addEventListener('keydown',e=>{if(openDialogs()||$('.page')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable){if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();if(!openDialogs())A.search()}return}
  if(e.ctrlKey||e.metaKey){if(e.key==='k'||e.key==='f'){e.preventDefault();A.search()}return}if(e.altKey)return;const k=e.key.toLowerCase();
  if(k==='n'||k==='y'){e.preventDefault();A.new()}else if(k==='/'){e.preventDefault();A.search()}else if(k>='1'&&k<='6'&&$$('#nav>button[data-v]')[k-1])A.go($$('#nav>button[data-v]')[k-1]);else if(S.view==='cal'){if(k==='b'||k==='t')A.today();const v={a:'month',h:'week',g:'day',l:'agenda',p:'leaf'}[k];if(v)A.calv({dataset:{v}});if(e.key==='ArrowLeft'||e.key==='PageUp')cal.step(-1);if(e.key==='ArrowRight'||e.key==='PageDown')cal.step(1)}});
// ---- sağ tık (fare)
let pt='mouse';addEventListener('pointerdown',e=>pt=e.pointerType,true);
document.addEventListener('contextmenu',e=>{if(pt!=='mouse'||e.defaultPrevented||openDialogs()||$('.page')||e.target.closest('input,textarea'))return;const at={x:e.clientX,y:e.clientY},b=e.target.closest('[data-a=open][data-id]'),c=e.target.closest('.dc[data-d],.tc[data-d],.ym [data-d],.pdg [data-d]');
  if(b){const {id,k,s}=b.dataset,r=get(id);if(!r||k==='ext')return;e.preventDefault();const mv=n=>({t:n===1?'Yarına taşı':'Bir hafta sonraya taşı',icon:'chevron-right',f(){A._move(id,s,n===1&&s<today()?addD(today(),1):addD(s,n))}});
    return menu(at,[{t:'Aç',icon:'pencil',f(){A.open(b)}},k==='task'&&{t:r.done?'Yapılmadı say':'Tamamla',icon:'check',f(){A.tick({dataset:{id}})}},k==='pay'&&{t:r.paid?.[s]?'Ödenmedi say':'Ödendi',icon:'check',f(){A.paid({dataset:{id,s}})}},...(k==='pay'||k==='trip'||(k==='task'&&(!r.date||r.done))?[]:[mv(1),mv(7)]),'-',{t:r.rep?'Bütün tekrarlarıyla sil':'Sil',icon:'trash-2',danger:1,async f(){if(r.rep&&!await ask('Tekrarlayan kayıt silinsin mi?','“'+(r.title||'')+'” bütün tekrarlarıyla çöp kutusuna taşınır.','Sil',true))return;st.trash(id);toast('Silindi','Geri al',()=>st.restore(id))}}])}
  if(c){e.preventDefault();const d=c.dataset.d;menu(at,[{t:'Yeni etkinlik',icon:'calendar',f(){A._quick({kind:'event',date:d})}},{t:'Yeni hatırlatıcı',icon:'bell',f(){A._quick({kind:'task',date:d})}},{t:'Yeni not',icon:'notebook-pen',f(){A.newnote({dataset:{date:d}})}},{t:'Seyahat ekle',icon:'plane',f(){A.newTrip(d)}},'-',{t:'Günü aç',icon:'calendar-days',f(){A.go({dataset:{v:'cal'}});S.sel=S.cur=d;A.calv({dataset:{v:'day'}})}}])}});
// Odak, gizli bir kutuya gidince belgenin kendisi kayabilir; belge hiçbir zaman kaymamalı
addEventListener('scroll',()=>{const h=document.documentElement;if(h.scrollTop||document.body.scrollTop){h.scrollTop=0;document.body.scrollTop=0}},{passive:true});
window.onBack=()=>{if(closeTop())return true;if(S.daily&&!$('.page')){A.backMonth();return true}const pg=$$('.page').at(-1);if(pg){pg._close();return true}if(S.view==='trash'){A.go({dataset:{v:'more'}});return true}if(S.view!=='cal'){A.go({dataset:{v:'cal'}});return true}if(S.calv!=='month'&&S.calv!==conf('calv')){S.calv='month';render();return true}return false};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!openDialogs()&&$('.page'))window.onBack()});
document.addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('Files'))e.preventDefault()});
document.addEventListener('drop',async e=>{const f=[...(e.dataTransfer?.files||[])];if(!f.length||e.defaultPrevented)return;e.preventDefault();let n;for(const x of f){if(/\.ics$/i.test(x.name))importIcs(await x.text(),x.name.replace(/\.ics$/i,''));else if(/(yaprak|g(ü|u\u0308|u)nce).*\.json$/i.test(x.name))restoreText(await x.text());else n=await importFile(x)}if(n){S.view='notes';render();if(f.length===1)A.note({dataset:{id:n.id}})}});
let rw=innerWidth;addEventListener('resize',deb(()=>{if((S.view==='cal'||S.view==='pay')&&!$('.page')&&!openDialogs()&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)){if(Math.abs(innerWidth-rw)>1)rw=innerWidth;render()}},120));
const flushAll=()=>{flushNote();flushInk();flushPrivate();return st.finishWrites()};document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAll()});addEventListener('pagehide',flushAll);window.flushAll=flushAll;
let td=today();setInterval(()=>{
 checkPalette();
 if(S.daily&&S.view==='cal'&&!$('.page')&&!openDialogs()&&!$('#main :focus')){
  const card=$('.nextUp');
  if(card){const html=upNext();if(html)card.outerHTML=html;else card.remove()}
 }
 if(today()!==td){const o=td;td=today();if(S.sel===o)S.sel=S.cur=td;if(S.hd===o)S.hd=td;if(!$('.page')&&!openDialogs())render();heavy()}else if(S.view==='cal'&&/week|day/.test(S.calv)){const n=$('.now');if(n){const d=new Date();n.style.top=(d.getHours()*60+d.getMinutes())/60*52+'px'}}},30000);
// ---- başlangıç
function seed(){st.batch(()=>{const s=o=>{if(!db[o.id])st.merge([{created:1,updated:1,...o}])};
  s({id:'cal:kisisel',type:'cal',name:'Kişisel',color:'#1e56d6'});s({id:'cal:is',type:'cal',name:'İş ve okul',color:'#e8590c'});s({id:'cal:dogum',type:'cal',name:'Doğum günleri',color:'#c2255c'});
  s({id:'list:genel',type:'list',name:'Genel',color:'#0b8a8f'});s({id:'list:alisveris',type:'list',name:'Alışveriş',color:'#2b8a3e'});s({id:'folder:genel',type:'folder',name:'Genel',color:'#1e56d6'})})}
(async()=>{theme();await st.open();calendarStyle();seed();S.sel=S.cur=today();S.daily=conf('homeStart',false);S.view=S.daily?'cal':conf('view','cal');if(!NAV.some(n=>n[0]===S.view)&&!VW[S.view]||S.view==='diary')S.view='cal';S.calv=conf('calv','month');S.side=conf('side',true);
  for(const r of st.trashed())if(Date.now()-r.trash>30*864e5)st.purge(r.id);
  for(const r of all('task'))if(r.snooze&&r.snooze<Date.now()-864e5)st.patch(r.id,{snooze:null});
  render();document.body.classList.add('ok');pullActions();heavy();sync.start();web.start();askCal();document.addEventListener('resume',askCal);if(!st.persistent)toast('Bu pencerede kayıtlar saklanamıyor');
  if(!Art&&conf('fxAt')!==today()&&all('pay').some(p=>p.cur&&p.cur!=='TRY'))fetchFx().then(r=>r&&render());
  if(Desk){Desk.onFile?.(openPath);Desk.onQuick?.(quickLine);Desk.onRoute(route);Desk.onAction(a=>{import('./native.js').then(m=>m.runActions([a]))});if(conf('autostart')==null){setConf('autostart',true);Desk.autostart(true)}if(conf('mini',false))Desk.miniShow(true);Desk.onMini(()=>{setConf('mini',false);if(S.view==='more')render()});Desk.onBackup(async()=>await(await backupBlob()).arrayBuffer())}
  snapshots(backupBlob,restoreText);remoteSetup(backupBlob);And?.ready();window.yaprakReady=true})();

// Mobil menüde parmağı kaldırana kadar yalnızca göstergeyi taşı.
function slideTabs(nav){
  let drag,frame,blockClick=false;
  function position(x){
    const {left,width,offset,tabs}=drag;
    const pos=Math.max(0,Math.min(tabs.length-1,(x-left+nav.scrollLeft-offset)/width-.5));
    return pos
  }
  function paint(){
    frame=0;
    if(!drag?.active)return;
    const {x,min,max}=drag,dx=x<min+24?-5:x>max-24?5:0;
    if(dx&&(dx<0?nav.scrollLeft>0:nav.scrollLeft+nav.clientWidth<nav.scrollWidth)){
      nav.scrollLeft+=dx;frame=requestAnimationFrame(paint)
    }
    nav.style.setProperty('--drag',position(x))
  }
  nav.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button||!mobileNav.matches)return;
    blockClick=false;
    if(e.target.closest('[data-v]'))drag={id:e.pointerId,x:e.clientX}
  });
  nav.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.active){
      if(Math.abs(e.clientX-drag.x)<6)return;
      const tabs=$$('[data-v]',nav),{left,width}=tabs[0].getBoundingClientRect(),r=nav.getBoundingClientRect();
      if(!width)return;
      Object.assign(drag,{active:true,tabs,left,width,min:r.left,max:r.right,offset:nav.scrollLeft});
      nav.setPointerCapture(e.pointerId);
      nav.style.setProperty('--drag',position(e.clientX));
      nav.classList.add('dragging')
    }
    drag.x=e.clientX;
    if(!frame)frame=requestAnimationFrame(paint)
  });
  function finish(e){
    if(e.type==='lostpointercapture'&&e.target!==nav)return;
    if(drag?.id!==e.pointerId)return;
    const target=drag.active&&drag.tabs[Math.round(position(e.clientX))];
    drag=null;cancelAnimationFrame(frame);frame=0;
    nav.classList.remove('dragging');
    if(target&&e.type==='pointerup'&&target.isConnected){
      blockClick=true;
      if(target.dataset.v!==S.view||S.daily)A.go(target)
    }
    if(target)nav.querySelector('[aria-current=page]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])nav.addEventListener(type,finish);
  nav.addEventListener('click',e=>{if(blockClick&&e.detail){blockClick=false;e.stopImmediatePropagation()}},true)
}
slideTabs($('#nav'));

A.releaseCheck=async b=>{
 const out=$('[data-release]',b.parentElement);
 b.disabled=true;out.textContent='Sürümler kontrol ediliyor…';
 const repo='bartualperen/yaprak';
 try{
  const release=JSON.parse(await getText('https://api.github.com/repos/'+repo+'/releases/latest'));
  const tag=String(release.tag_name||''),m=/^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(tag);
  if(!m)throw Error();
  const current=[3,0,0],delta=current.map((v,i)=>Number(m[i+1]||0)-v).find(d=>d!==0);
  out.textContent=delta>0?'Yeni sürüm var · '+tag:'Güncelsin. Son yayımlanan sürüm '+tag;
 }catch{out.textContent='Sürüm bilgisi alınamadı. GitHub sayfasından kontrol edebilirsin.'}
 finally{b.disabled=false}
 const link=document.createElement('button');link.className='btn sm';link.textContent='Sürümleri aç';
 link.onclick=()=>A._ext('https://github.com/'+repo+'/releases');out.append(' ',link)
};
