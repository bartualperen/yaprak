import {$,$$,esc,ic,today,addD,fmt,ds,norm,plain,b64,unb64,deb,rel,uid} from './util.js';
import {S,A,hooks,render,sheet,toast,ask,closeTop,openDialogs,seg,sw,val,menu,choose,fade,calm} from './ui.js';
import * as st from './store.js';
import {conf,setConf,all,put,get,db} from './store.js';
import * as cal from './calendar.js';
import {quick,taskForm,payForm,habitForm,eventForm,undoTrash} from './forms.js';
import {tasksView,payView,habitView,trashView,fetchFx} from './lists.js';
import {notesView,flushNote,text as noteText} from './notes.js';
import {flushInk} from './ink.js';
import {importFile} from './docs.js';
import {And,Desk,Art,place,syncAlerts,pushWidgets,pullActions,askCal,route} from './native.js';
import {parse,repText} from './when.js';
import {row} from './calendar.js';
import {importIcs} from './ics.js';
import './side.js';
import './scan.js';
import * as sync from './sync.js';
const root=$('#app');
const NAV=[['cal','calendar-days','Takvim'],['tasks','bell','Hatırlatıcı'],['notes','notebook-pen','Notlar'],['pay','credit-card','Ödemeler'],['habit','flame','Alışkanlık'],['more','menu','Diğer']];
A.go=el=>{const v=el.dataset.v;if(S.view===v&&v==='cal'){S.sel=S.cur=today()}const ch=S.view!==v;S.view=v;setConf('view',v);render();$('#main').scrollTop=0;if(ch)soften($('#main').firstElementChild)};
const soften=e=>{if(e&&!calm())e.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'})};
hooks.render=()=>{const keep=$('#main .col, #main .cv, #main .payv')?.scrollTop,m=$('#main').scrollTop,af=document.activeElement?.id,av=document.activeElement?.value;
  $('#nav').innerHTML=`<div class="brand" aria-hidden="true"><b>${new Date().getDate()}</b></div>${NAV.map(([v,i,t])=>`<button data-a="go" data-v="${v}" class="n-${v} ${S.view===v||(S.view==='trash'&&v==='more')?'on':''}" ${S.view===v?'aria-current="page"':''}>${ic(i)}<span>${t}</span></button>`).join('')}<button data-a="search" class="n-s">${ic('search')}<span>Ara</span></button>`;
  document.body.dataset.view=S.view;const M=$('#main');
  ({cal:cal.view,tasks:tasksView,notes:notesView,pay:payView,habit:habitView,more:moreView,trash:trashView}[S.view]||cal.view)(M);
  M.scrollTop=m;const k=$('#main .col, #main .cv, #main .payv');if(k&&keep)k.scrollTop=keep;if(af==='taskadd'){const i=$('#taskadd');if(i){i.focus();i.value=av||''}}};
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
A.day=el=>{const d=el.dataset.d;if(cal.pick(d))return;S.sel=d;if(d.slice(0,7)!==S.cur.slice(0,7))S.cur=d;render()};
A.goday=el=>cal.grow(el,()=>{S.sel=S.cur=el.dataset.d;S.calv=cal.small()||/year|agenda|week/.test(S.calv)?'day':S.calv});
A.gomonth=el=>cal.grow(el.closest('section'),()=>{S.cur=S.sel=el.dataset.d;S.calv='month'});
A.calv=el=>{S.calv=el.dataset.v;setConf('calv',S.calv);if(S.calv==='month')S.cur=S.sel;render();soften($('.cv>*'))};
A.calvmenu=el=>menu(el,[...cal.VIEWS.map(([v,t])=>({t,icon:v==='leaf'?'file':'calendar-days',on:S.calv===v,f(){A.calv({dataset:{v}})}})),'-',{t:'Takvimler',icon:'eye',f:A.cals}]);
A.step=el=>cal.step(+el.dataset.n);A.today=()=>{const t=today(),n=Math.sign(st0(t));if(S.calv==='month'&&S.cur.slice(0,7)===t.slice(0,7)){cal.pick(t);const c=$('.dc.td');if(c&&!calm())c.animate([{transform:'none'},{transform:'scale(1.06)'},{transform:'none'}],{duration:320,easing:'ease-out'})}else cal.swap(S.calv==='leaf'?0:n,()=>{S.sel=S.cur=t})};const st0=t=>t.localeCompare(S.calv==='month'||S.calv==='year'?S.cur:S.sel);A.side=()=>{S.side=!S.side;setConf('side',S.side);render()};
A.jump=()=>{const el=sheet('Güne git',`<label class="f"><span>Tarih</span><input type="date" id="jumpd" value="${S.sel}"></label>`,{cls:'small',foot:'<button class="btn pri" data-ok>Git</button>'});$('[data-ok]',el).onclick=()=>{const v=$('#jumpd',el).value;el.close();if(v){S.sel=S.cur=v;render()}}};
A._quick=o=>quick(o);A._task=taskForm;A._trash=id=>{const n=get(id);if(n)undoTrash(id,n.title||'Not')};A.newpay=()=>payForm();A.newhabit=()=>habitForm();
A._shared=async(t,title)=>{const v=await choose('Yaprak’a ekle',[{v:'task',t:'Hatırlatıcı',icon:'bell'},{v:'event',t:'Etkinlik',icon:'calendar'},{v:'note',t:'Not',icon:'notebook-pen'}]);const u=(t||'').match(/https?:\/\/\S+/)?.[0]||'';if(v==='note'){const n=put({type:'note',kind:'text',title:title||'',html:'<p>'+esc(t).replace(/\n/g,'</p><p>')+'</p>'});A.note({dataset:{id:n.id}})}else if(v){const p=parse((title||t.replace(u,'').trim()||u).split('\n')[0].slice(0,140));v==='task'?taskForm({type:'task',title:p.title,date:p.date,time:p.time,notes:title?t:'',url:u,alerts:[0]}):eventForm({type:'event',title:p.title,date:p.date||today(),end:p.date||today(),allDay:!p.time,start:p.time||'09:00',stop:'10:00',desc:t,url:u,cal:conf('lastCal','cal:kisisel'),alerts:[10]})}};
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.dataset.qa==='task'){const i=$('#taskadd');const p=parse(i.value);if(!p.title)return;const l=get(S.tf)?.type==='list'?S.tf:conf('lastList','list:genel');const d=p.date||(S.tf==='today'?today():null);i.value='';put({type:'task',title:p.title,date:d,time:p.time,rep:p.rep,list:l,alerts:[0],star:S.tf==='star'});toast(d?`${rel(d)}${p.time?' '+p.time:''} hatırlatılacak`:'Eklendi');}});
// ---- arama
A.search=()=>{const el=sheet('Ara',`<input class="ti" id="gq" type="search" autofocus placeholder="Etkinlik, hatırlatıcı, not, ödeme" aria-label="Ara" autocomplete="off"><div class="res"></div>`,{cls:'top'});
  const f=()=>{const q=norm($('#gq',el).value.trim());const R=$('.res',el);if(q.length<2){R.innerHTML='';return}const hit=(...x)=>x.some(y=>y&&norm(y).includes(q));
    const E=all('event').filter(r=>hit(r.title,r.loc,r.desc)).sort((a,b)=>b.date.localeCompare(a.date)),T=all('task').filter(r=>hit(r.title,r.notes,...(r.items||[]).map(i=>i.t))),P=all('pay').filter(r=>hit(r.title,r.notes)),N=all('note').filter(n=>!n.lock&&hit(n.title,noteText(n),...(n.tags||[]))),D=all('day').filter(r=>hit(r.text)),X=all('ext').flatMap(x=>(x.items||[]).filter(i=>hit(i.t,i.l)).slice(0,20).map(i=>({k:'ext',r:{id:x.id,title:i.t,date:i.d,start:i.s,allDay:!i.s,color:i.c},s:i.d,t:i.s||''})));
    const G=(t,L)=>L.length?`<h4>${t}</h4>${L.slice(0,40).join('')}`:'';
    R.innerHTML=G('Etkinlikler',E.map(r=>row({k:'event',r,s:r.date},{date:1})))+G('Telefon takvimi',X.map(x=>row(x,{date:1})))+G('Hatırlatıcılar',T.map(r=>row({k:'task',r,s:r.date||today(),done:!!r.done},{date:!!r.date})))+G('Notlar',N.map(n=>`<div class="row"><span class="ni">${ic('notebook-pen')}</span><button class="rb" data-a="note" data-id="${n.id}"><b>${esc(n.title||'Adsız not')}</b><small>${esc(noteText(n).slice(0,90))}</small></button></div>`))+G('Ödemeler',P.map(r=>row({k:'pay',r,s:r.date})))+G('Günün notları',D.map(r=>`<div class="row"><span class="ni">${ic('smile')}</span><button class="rb" data-a="dayrec" data-d="${r.date}"><b>${fmt(r.date,'y')}</b><small>${esc(r.text.slice(0,90))}</small></button></div>`))||'<p class="empty">Sonuç yok.</p>'};
  $('#gq',el).oninput=f;el.addEventListener('click',e=>{if(e.target.closest('[data-a=note]'))el.close()})};
// ---- diğer / ayarlar
function moreView(m){const L=(i,t,d,a,x='')=>`<button class="li" data-a="${a}" ${x}>${ic(i)}<span><b>${t}</b>${d?`<small>${d}</small>`:''}</span>${ic('chevron-right')}</button>`;const p=And?JSON.parse(And.perms()):null;const no=p&&(!p.notif||!p.exact||!p.batt||!p.full);
  m.innerHTML=`<div class="col wide set"><div class="hb1"><h1>Diğer</h1></div>
  ${cal.small()?`<section>${L('flame','Alışkanlıklar ve geri sayımlar','','go','data-v="habit"')}</section>`:''}
  ${no?`<section class="warn"><h4>Bildirimler için gerekli izinler</h4>${!p.notif?L('bell','Bildirim izni ver','Hatırlatıcıların görünmesi için','perm','data-p="notif"'):''}${!p.exact?L('clock','Tam zamanında uyarı izni ver','Alarmların gecikmemesi için','perm','data-p="exact"'):''}${!p.batt?L('timer','Pil kısıtlamasını kaldır','Samsung arka planda uygulamayı uyutmasın','perm','data-p="batt"'):''}${!p.full?L('maximize-2','Tam ekran uyarı izni ver','“Güçlü” hatırlatıcılar kilit ekranında açılsın','perm','data-p="full"'):''}</section>`:''}
  <section><h4>Eşitleme ve yedek</h4>${Desk?L('smartphone','Telefonla eşitle','<span id="syncst">'+sync.stText()+'</span>','pairshow')+(conf('server')?`<div class="li">${sw('server',true,'Eşitleme açık','Aynı Wi-Fi’daki eşleşmiş telefon bağlanabilir')}</div>`:''):And?L('monitor',conf('pair')?'Bilgisayar bağlantısı':'Bilgisayarla eşleştir','<span id="syncst">'+(conf('pair')?sync.stText():'Kayıtlar ve dosyalar aynı Wi-Fi üzerinden eşitlenir')+'</span>','pairform')+(conf('pair')?L('refresh-cw','Şimdi eşitle','','syncnow'):''):`<p class="hint">${Art?'Kayıtların Claude hesabında, sana özel saklanır. Eklenen dosyalar yalnız bu tarayıcıda durur. <span id="syncst"></span>':'Kayıtlar bu tarayıcıda durur.'}</p>`}${L('download','Yedek al','Bütün kayıtlar ve dosyalar tek dosyada','backup')}${L('upload','Yedekten yükle','Var olan kayıtlarla birleşir','restorefile')}${L('trash-2','Çöp kutusu',st.trashed().length+' kayıt','go','data-v="trash"')}</section>
  <section><h4>Takvim</h4>${L('calendar-days','Takvimler','Renk, göster, gizle, .ics al','cals')}${L('share-2','Takvimi .ics olarak ver','Google, Outlook ve Samsung açabilir','icsout')}${And?`<div class="li">${sw('devCal',conf('devCal',false),'Telefondaki takvimleri göster','Samsung ve Google takvimleri, salt okunur')}</div>`:''}
   <div class="li">${sw('weekNo',conf('weekNo',false),'Hafta numaraları')}</div><div class="li f"><span>Hafta başlangıcı</span>${seg('first',conf('first',1),[[1,'Pazartesi'],[0,'Pazar'],[6,'Cumartesi']])}</div></section>
  <section><h4>Hatırlatmalar</h4><label class="li ln3"><span>Saatsiz hatırlatmaların saati</span><input type="time" name="dayHour" value="${conf('dayHour','09:00')}"></label><label class="li ln3"><span>Ödeme hatırlatma saati</span><input type="time" name="payHour" value="${conf('payHour','10:00')}"></label>${And||Desk?`<div class="li">${sw('sum',conf('sum',false),'Sabah özeti','O gün ne varsa tek bildirimde')}</div>${conf('sum',false)?`<label class="li ln3"><span>Özetin saati</span><input type="time" name="sumHour" value="${conf('sumHour','08:00')}"></label>`:''}`:''}${And?L('bell','Deneme bildirimi','5 saniye sonra gelir','testn'):Desk?L('bell','Deneme bildirimi','','testn'):Art?'<p class="hint">Bu web sürümü kapalıyken bildirim gönderemez. Bildirimler Windows ve Android uygulamasında çalışır.</p>':window.Notification&&Notification.permission!=='granted'?L('bell','Tarayıcı bildirimlerini aç','Yalnız sayfa açıkken','webn'):''}</section>
  <section><h4>Görünüm</h4><div class="li f"><span>Tema</span>${seg('theme',conf('theme','auto'),[['auto','Cihaza uy'],['light','Açık'],['dark','Koyu']])}</div>${And?`<div class="li f"><span>Widget teması</span>${seg('wTheme',conf('wTheme','auto'),[['auto','Cihaza uy'],['light','Açık'],['dark','Koyu']])}</div><label class="li ln3"><span>Widget arka planı</span><input type="range" name="wAlpha" min="0" max="100" step="5" value="${conf('wAlpha',100)}"></label>${L('layout-grid','Ana ekrana widget ekle','','addwidget')}`:''}${Desk?`<div class="li">${sw('autostart',conf('autostart',true),'Windows açılınca başlat','Bildirimlerin gelmesi için arka planda çalışır')}</div>`:''}</section>
  <section>${L('info','Yaprak hakkında','Sürüm 1.2.1','about')}</section></div>`}
document.addEventListener('change',e=>{const n=e.target.name;if(!e.target.closest('.set'))return;const v=e.target.type==='checkbox'?e.target.checked:e.target.value;
  if(n==='theme'){setConf('theme',v);fade(theme)}else if(n==='first'){setConf('first',+v);heavy()}else if(n==='server'){setConf('server',v);Desk.server(v)}else if(n==='autostart'){setConf('autostart',v);Desk.autostart(v)}else if(n==='wAlpha'){setConf(n,+v);heavy()}else if(['weekNo','dayHour','payHour','wTheme','sumHour'].includes(n)){setConf(n,v);heavy()}else if(n==='sum'){setConf(n,v);heavy();render()}
  else if(n==='devCal'){setConf('devCal',v);if(v)And.calendar(true);else{const x=db['ext:'+conf('dev')];if(x)put({...x,gone:1,items:[]})}}});
const sysDark=()=>And?.night?And.night():matchMedia('(prefers-color-scheme:dark)').matches;
export function theme(){const t=conf('theme','auto'),h=document.documentElement,dark=t==='dark'||t==='auto'&&sysDark();
  // Android'de WebView cihazın temasını bildirmeyebilir; tema telefonun kendisinden sorulur. Web sürümünde "Cihaza uy" görüntüleyicinin temasıdır.
  if(Art&&t==='auto'){if(h.dataset.y){delete h.dataset.y;if(h.dataset.o)h.dataset.theme=h.dataset.o;else h.removeAttribute('data-theme')}}
  else if(t==='auto'&&!And)h.removeAttribute('data-theme');
  else{if(Art&&!h.dataset.y){h.dataset.y=1;h.dataset.o=h.dataset.theme||''}h.dataset.theme=dark?'dark':'light'}
  And?.theme(dark);Desk?.theme(t)}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);document.addEventListener('night',theme);
A.perm=el=>And.reqPerm(el.dataset.p);A.addwidget=async()=>{const v=await choose('Hangi widget?',[{v:'month',t:'Ay',d:'Büyük takvim, kayıtlarla'},{v:'leaf',t:'Yaprak',d:'Günün takvim yaprağı'},{v:'agenda',t:'Ajanda',d:'Bugün ve sonrası, işaretlenebilir'},{v:'pay',t:'Ödemeler',d:'Yaklaşan ödemeler, banka logolarıyla'},{v:'note',t:'Not',d:'Sabitlediğin not'},{v:'quick',t:'Hızlı ekle',d:'Etkinlik, hatırlatıcı, not, kalem'}]);if(v)And.pinWidget(v)};
A.testn=()=>{const L=[{id:'test|x|0',rec:'',k:'test',at:Date.now()+(And?5000:300),title:'Yaprak bildirimi çalışıyor',body:'Hatırlatıcıların böyle görünecek.',style:'normal'}];if(And){And.test(JSON.stringify(L[0]));toast('5 saniye bekle')}else Desk.test(L[0])};
A.webn=()=>Notification.requestPermission().then(render);
A.icsout=()=>A._ics(all('event'),'Yaprak');
A.about=()=>sheet('Yaprak 1.2.1',`<p>Takvim, hatırlatıcı, not ve ödeme uygulaması. Reklam yok, hesap yok; verin senin cihazlarında.</p><h4>Kullanılan açık kaynaklar</h4><p class="hint">Banka logoları: Turkish Bank Logos SVG derlemesi (bankaların kendi siteleri ve Wikimedia Commons; A&amp;T Bank logosu CC BY-SA 4.0). Servis logoları: Dashboard Icons (Apache 2.0) ve Simple Icons (CC0). Bulunamayanlarda Lawnicons (Apache 2.0) ve Arcticons (CC BY-SA 4.0) simgeleri renklendirildi. Küçük kutular için logoların amblemi kesildi. Bütün logolar sahiplerinin markasıdır, yalnız tanıtma amacıyla gösterilir; Yaprak’ın bu kurumlarla bağı yoktur. Arayüz simgeleri: Lucide (ISC). Yazı tipi: Archivo (OFL). PDF.js (Apache 2.0), mammoth (BSD), SheetJS (Apache 2.0), jsPDF (MIT), perfect-freehand (MIT), DOMPurify (Apache 2.0 / MPL), qrcode-generator (MIT).</p><p class="hint">Dinî bayram günleri 2030’a kadar hesaplanmış tarihlerdir; hicri tarih Ümmü’l-Kurâ takvimine göredir ve Diyanet takviminden bir gün farklı olabilir.</p>`);
// ---- yedek
export async function backupBlob(){const recs=Object.values(db),parts=['{"app":"yaprak","v":1,"at":'+Date.now()+',"recs":',JSON.stringify(recs),',"files":{'];let f=1;for(const r of recs)if(r.type==='file'&&!r.gone){const b=await st.getBlob(r.id);if(b){parts.push((f?'':',')+JSON.stringify(r.id)+':"'+await b64(b)+'"');f=0}}parts.push('}}');return new Blob(parts,{type:'application/json'})}
A.backup=async()=>{toast('Yedek hazırlanıyor…');await A._save(await backupBlob(),`Yaprak yedek ${today()}.json`);setConf('bkAt',today())};
export async function restoreText(t){let j;try{j=JSON.parse(t)}catch{return toast('Bu bir Yaprak yedeği değil')}if(j.app!=='yaprak')return toast('Bu bir Yaprak yedeği değil');const n=st.merge(j.recs);const h=new Set(await st.blobIds());for(const id in j.files)if(!h.has(id)&&db[id])await st.putBlob(id,unb64(j.files[id],db[id].mime));toast(`${n} kayıt yüklendi`);render()}
A.restorefile=()=>{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{if(i.files[0])restoreText(await i.files[0].text())};i.click()};
// ---- klavye, geri tuşu, sürükle bırak
document.addEventListener('keydown',e=>{if(openDialogs()||$('.page')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable){if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();if(!openDialogs())A.search()}return}
  if(e.ctrlKey||e.metaKey){if(e.key==='k'||e.key==='f'){e.preventDefault();A.search()}return}if(e.altKey)return;const k=e.key.toLowerCase();
  if(k==='n'||k==='y'){e.preventDefault();A.new()}else if(k==='/'){e.preventDefault();A.search()}else if(k>='1'&&k<='6')A.go({dataset:{v:NAV[k-1][0]}});else if(S.view==='cal'){if(k==='b'||k==='t')A.today();const v={a:'month',h:'week',g:'day',l:'agenda',p:'leaf'}[k];if(v)A.calv({dataset:{v}});if(e.key==='ArrowLeft'||e.key==='PageUp')cal.step(-1);if(e.key==='ArrowRight'||e.key==='PageDown')cal.step(1)}});
// Odak, gizli bir kutuya gidince belgenin kendisi kayabilir; belge hiçbir zaman kaymamalı
addEventListener('scroll',()=>{const h=document.documentElement;if(h.scrollTop||document.body.scrollTop){h.scrollTop=0;document.body.scrollTop=0}},{passive:true});
window.onBack=()=>{if(closeTop())return true;const pg=$$('.page').at(-1);if(pg){pg._close();return true}if(S.view==='trash'){A.go({dataset:{v:'more'}});return true}if(S.view!=='cal'){A.go({dataset:{v:'cal'}});return true}if(S.calv!=='month'&&S.calv!==conf('calv')){S.calv='month';render();return true}return false};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!openDialogs()&&$('.page'))window.onBack()});
document.addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('Files'))e.preventDefault()});
document.addEventListener('drop',async e=>{const f=[...(e.dataTransfer?.files||[])];if(!f.length||e.defaultPrevented)return;e.preventDefault();let n;for(const x of f){if(/\.ics$/i.test(x.name))importIcs(await x.text(),x.name.replace(/\.ics$/i,''));else if(/(yaprak|g(ü|u\u0308|u)nce).*\.json$/i.test(x.name))restoreText(await x.text());else n=await importFile(x)}if(n){S.view='notes';render();if(f.length===1)A.note({dataset:{id:n.id}})}});
let rw=innerWidth;addEventListener('resize',deb(()=>{if(S.view==='cal'&&!$('.page')&&!openDialogs()&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)){if(Math.abs(innerWidth-rw)>1)rw=innerWidth;render()}},120));
const flushAll=()=>{flushNote();flushInk();st.flush()};document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAll()});addEventListener('pagehide',flushAll);window.flushAll=flushAll;
let td=today();setInterval(()=>{if(today()!==td){const o=td;td=today();if(S.sel===o)S.sel=S.cur=td;if(!$('.page')&&!openDialogs())render();heavy()}else if(S.view==='cal'&&/week|day/.test(S.calv)){const n=$('.now');if(n){const d=new Date();n.style.top=(d.getHours()*60+d.getMinutes())/60*52+'px'}}},30000);
// ---- başlangıç
function seed(){st.batch(()=>{const s=o=>{if(!db[o.id])st.merge([{created:1,updated:1,...o}])};
  s({id:'cal:kisisel',type:'cal',name:'Kişisel',color:'#1e56d6'});s({id:'cal:is',type:'cal',name:'İş ve okul',color:'#e8590c'});s({id:'cal:dogum',type:'cal',name:'Doğum günleri',color:'#c2255c'});
  s({id:'list:genel',type:'list',name:'Genel',color:'#0b8a8f'});s({id:'list:alisveris',type:'list',name:'Alışveriş',color:'#2b8a3e'});s({id:'folder:genel',type:'folder',name:'Genel',color:'#1e56d6'})})}
(async()=>{theme();await st.open();seed();S.sel=S.cur=today();S.view=conf('view','cal');if(!NAV.some(n=>n[0]===S.view))S.view='cal';S.calv=conf('calv','month');S.side=conf('side',true);
  for(const r of st.trashed())if(Date.now()-r.trash>30*864e5)st.purge(r.id);
  for(const r of all('task'))if(r.snooze&&r.snooze<Date.now()-864e5)st.patch(r.id,{snooze:null});
  render();document.body.classList.add('ok');pullActions();heavy();sync.start();askCal();document.addEventListener('resume',askCal);if(!st.persistent)toast('Bu pencerede kayıtlar saklanamıyor');
  if(!Art&&conf('fxAt')!==today()&&all('pay').some(p=>p.cur&&p.cur!=='TRY'))fetchFx().then(r=>r&&render());
  if(Desk){Desk.onRoute(route);Desk.onAction(a=>{import('./native.js').then(m=>m.runActions([a]))});if(conf('autostart')==null){setConf('autostart',true);Desk.autostart(true)}Desk.onBackup(async()=>await(await backupBlob()).arrayBuffer())}
  And?.ready();window.yaprakReady=true})();
