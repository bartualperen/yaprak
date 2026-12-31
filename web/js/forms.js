import {wireRange} from './dateRange.js';
import {spaceField,connectionButton} from './spaces.js';
import {$,$$,esc,ic,logo,color,pd,ds,today,addD,addM,diff,dow,fmt,rel,money,num,t2m,m2t,CUR,norm,GUNK,GUN} from './util.js';
import {S,A,render,sheet,toast,ask,askText,choose,menu,swatches,seg,val,sw,COLORS,calm} from './ui.js';
import {db,get,put,patch,all,trash,restore,purge,addFile,conf,setConf,batch} from './store.js';
import {parse,repText,next,occ,hol,dayRec,payAmt} from './when.js';
import {LOGOS} from './logos.js';
export const undoTrash=(id,t)=>{trash(id);toast(`“${t}” silindi`,'Geri al',()=>restore(id))};
const STK='🎂 🎉 🎁 ❤️ ⭐ ✈️ 🏖️ 🚗 🚌 🏠 💼 📚 🎓 ✏️ 💻 🎮 🎬 🎵 ⚽ 🏀 🏋️ 🏃 🍽️ ☕ 🍕 🛒 💊 🩺 🦷 💇 🐶 🐱 🌱 🌧️ ☀️ ❄️ 🔧 🧹 💰 📦 📞 🕌 💍 👶 😀 😴 😷 😢 🔥 ✅ ⚠️ 📌'.split(' ');
export const stickers=v=>`<details class="stk"><summary><span data-stv>${v?esc(v):ic('smile')}</span> Çıkartma</summary><div><button type="button" data-st="">Yok</button>${STK.map(s=>`<button type="button" data-st="${s}">${s}</button>`).join('')}</div></details><input type="hidden" name="sticker" value="${esc(v||'')}">`;
export const wireStk=el=>el.addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;$('[name=sticker]',el).value=b.dataset.st;$('[data-stv]',el).innerHTML=b.dataset.st||ic('smile');$('.stk',el).open=false});
// ---- tekrar alanı
const UN=[['','Tekrar yok'],['d','Her gün'],['w','Her hafta'],['m','Her ay'],['y','Her yıl'],['x','Özel…']];
function repField(r,date){const cus=r?.f&&(r.i>1||r.wd||r.until||r.count||r.f==='mn');const f=cus?'x':r?.f||'';
  return `<div class="rep"><label class="f"><span>Tekrar</span><select name="rq">${UN.map(([v,t])=>`<option value="${v}" ${v===f?'selected':''}>${t}</option>`).join('')}</select></label>
  <div class="rx" ${f==='x'?'':'hidden'}><div class="ln2"><span>Her</span><input name="ri" type="number" min="1" max="99" value="${r?.i||1}" aria-label="Aralık"><select name="rf" aria-label="Birim">${[['d','günde'],['w','haftada'],['m','ayda'],['mn','ayda, aynı hafta günü'],['y','yılda']].map(([v,t])=>`<option value="${v}" ${v===(r?.f||'w')?'selected':''}>${t}</option>`).join('')}</select><span>bir</span></div>
  <div class="wds" ${(r?.f||'w')==='w'?'':'hidden'}>${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" data-multi="1" name="rwd" value="${d}" ${(r?.wd||[dow(date||today())]).includes(d)?'checked':''}><span>${GUNK[d]}</span></label>`).join('')}</div>
  <div class="ln2"><span>Bitiş</span><select name="re" aria-label="Bitiş"><option value="">yok</option><option value="u" ${r?.until?'selected':''}>tarihte</option><option value="c" ${r?.count?'selected':''}>kez sonra</option></select><input name="ru" type="date" value="${r?.until||addM(date||today(),6)}" ${r?.until?'':'hidden'} aria-label="Bitiş tarihi"><input name="rc" type="number" min="1" max="999" value="${r?.count||10}" ${r?.count?'':'hidden'} aria-label="Tekrar sayısı"></div></div></div>`}
function wireRep(el){const q=$('[name=rq]',el);if(!q)return;const u=()=>{$('.rx',el).hidden=q.value!=='x';$('.wds',el).hidden=val(el,'rf')!=='w';const e=val(el,'re');$('[name=ru]',el).hidden=e!=='u';$('[name=rc]',el).hidden=e!=='c'};['rq','rf','re'].forEach(n=>$(`[name=${n}]`,el).addEventListener('change',u))}
function readRep(el){const q=val(el,'rq');if(!q)return null;if(q!=='x')return {f:q,i:1};const f=val(el,'rf'),r={f,i:Math.max(1,+val(el,'ri')||1)};if(f==='w'){const w=val(el,'rwd').map(Number);if(w.length)r.wd=w}const e=val(el,'re');if(e==='u')r.until=val(el,'ru');if(e==='c')r.count=Math.max(1,+val(el,'rc')||1);return r}
// haftanın günleri seçiliyse ilk tarih o günlerden birine kayar
const alignW=(d,r)=>{if(r?.f==='w'&&r.wd?.length&&!r.wd.includes(dow(d)))for(let i=1;i<7;i++)if(r.wd.includes(dow(addD(d,i))))return addD(d,i);return d};
const AL=[[0,'Zamanında'],[5,'5 dk önce'],[10,'10 dk önce'],[15,'15 dk önce'],[30,'30 dk önce'],[60,'1 saat önce'],[120,'2 saat önce'],[1440,'1 gün önce'],[2880,'2 gün önce'],[10080,'1 hafta önce']];
const chips=(name,opts,on)=>`<div class="chips">${opts.map(([v,t])=>`<label><input type="checkbox" data-multi="1" name="${name}" value="${v}" ${on?.includes(v)?'checked':''}><span>${t}</span></label>`).join('')}</div>`;
const STY=[['light','Hafif'],['normal','Normal'],['strong','Güçlü']];
const styF=v=>`<div class="f"><span>Uyarı şekli</span>${seg('style',v||'normal',STY)}<small class="hint">Hafif: sessiz bildirim. Güçlü: çalar saat gibi tam ekran (Android).</small></div>`;
// ---- dosya ekleri
export const attF=r=>`<div class="f"><span>Ekler</span><div class="atts" data-atts></div><label class="btn sm">${ic('paperclip')}Dosya ekle<input type="file" multiple hidden data-att></label></div>`;
export function wireAtt(el,files){const draw=()=>$('[data-atts]',el).innerHTML=files.map(f=>`<span class="att"><button type="button" data-a="file" data-id="${f}">${ic(/^image/.test(db[f]?.mime)?'image':'file-text')}${esc(db[f]?.name||'Dosya')}</button><button type="button" data-rm="${f}" aria-label="Eki kaldır">${ic('x')}</button></span>`).join('');draw();
  $('[data-att]',el).onchange=async e=>{for(const f of e.target.files)files.push(await addFile(f,f.name));e.target.value='';el.dirty=true;draw()};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(b){files.splice(files.indexOf(b.dataset.rm),1);el.dirty=true;draw()}})}
const T=(v,ph)=>`<input class="ti" name="title" value="${esc(v||'')}" placeholder="${ph}" autofocus autocomplete="off" aria-label="${ph}">`;
const need=(el)=>{const t=val(el,'title');if(!t){const i=$('[name=title]',el);i.focus();i.classList.add('bad');toast('Bir ad yaz');}return t};
// ---- yinelenen kayıtlarda kapsam
async function scope(verb,r,s){if(!r.rep?.f)return 'all';return choose(`Yinelenen kaydı ${verb}`,[{v:'one',t:'Yalnız bu gün',d:fmt(s,'g')},{v:'next',t:'Bu ve sonrakiler'},{v:'all',t:'Tümü'}])}
const until=(r,s)=>({...r.rep,until:addD(s,-1),count:undefined});
function applyScope(sc,r,s,nr){// nr: yeni alanlar (id'siz)
  if(sc==='all'){const sh=diff(s,nr.date);const p={...nr,date:r.rep?.f&&nr.rep?.f?addD(r.date,sh):nr.date};if(r.rep?.f&&nr.rep?.f)p.end=addD(p.date,diff(nr.date,nr.end||nr.date));return put({...r,...p})}
  if(sc==='one'){patch(r.id,{ex:[...(r.ex||[]),s]});return put({...r,...nr,id:null,created:0,rep:null,ex:[]})}
  if(s<=r.date)return put({...r,...nr});
  patch(r.id,{rep:until(r,s)});const c=nr.rep?.count?{...nr.rep,count:Math.max(1,nr.rep.count-occ(r.date,r.rep,r.date,addD(s,-1)).length)}:nr.rep;return put({...r,...nr,rep:c,id:null,created:0})}
export async function delRec(r,s){if(r.type==='event'||r.type==='pay'){const sc=await scope('sil',r,s||r.date);if(!sc)return false;
    if(sc==='one'){const o=r.ex||[];patch(r.id,{ex:[...o,s]});toast('Bu gün silindi','Geri al',()=>patch(r.id,{ex:o}));return true}
    if(sc==='next'&&s>r.date){const o=r.rep;patch(r.id,{rep:until(r,s)});toast('Sonrakiler silindi','Geri al',()=>patch(r.id,{rep:o}));return true}}
  undoTrash(r.id,r.title||'Kayıt');return true}
A._move=async(id,s,to)=>{const r=get(id);if(!r||s===to)return;const n=diff(s,to);
  if(r.type==='task'){const o=r.date;patch(id,{date:addD(r.date,n)});return toast(`${fmt(to)} tarihine taşındı`,'Geri al',()=>patch(id,{date:o}))}
  if(r.type!=='event')return;const sc=await scope('taşı',r,s);if(!sc)return;const old=structuredClone(r);const len=diff(r.date,r.end||r.date);const x=applyScope(sc,r,s,{...pick(r),date:to,end:addD(to,len),rep:r.rep?.wd?{...r.rep,wd:r.rep.wd.map(w=>(w+n%7+7)%7)}:r.rep});
  toast(`${fmt(to)} tarihine taşındı`,'Geri al',()=>{if(x.id!==id)purge(x.id);put(old)})};
const pick=({id,created,updated,ex,...r})=>r;
// ---- hızlı ekleme
A.newat=(el)=>quick({date:el.dataset?.d,time:el.dataset?.t,stop:el.dataset?.e});
A.new=()=>S.view==='travel'?A.newTrip():S.view==='notes'?A.newnote({}):S.view==='exp'?A.newexp():S.view==='docs'?A.newdocu():S.view==='files'?S.ds?A.newent():A.newdos():S.view==='focus'&&/prog|plan|sinav/.test(S.ft)?A[{prog:'newlesson',plan:'newstudy',sinav:'newexam'}[S.ft]]():quick({date:S.view==='cal'?S.sel:null,kind:{tasks:'task',notes:'note',pay:'pay',habit:'habit'}[S.view]});
export function quick({date,time,stop,kind,text}={}){
  let k=kind||'event';
  const examples={
    event:'15:00 proje toplantısı',task:'yarın 09:00 kargoyu al',
    note:'Ders notları',ink:'Devre çizimi',pay:'Elektrik faturası',
    med:'D vitamini',habit:'20 sayfa kitap oku'
  };
  const el=sheet('Yeni',`<div class="kinds quick-types">${[['event','calendar','Etkinlik'],['task','bell','Hatırlatıcı'],['note','notebook-pen','Not'],['pay','credit-card','Ödeme'],['med','pill','İlaç'],['habit','flame','Alışkanlık'],['trip','plane','Seyahat']].map(([v,i,t])=>`<button type="button" data-k="${v}">${ic(i)}<span>${t}</span></button>`).join('')}</div>
   <input class="ti" id="qtext" autofocus autocomplete="off" value="${esc(text||'')}" aria-label="Ne eklensin?"><p class="qp" aria-live="polite"></p>`,{cls:'quick',foot:`<button class="btn" data-more>Ayrıntılar</button><button class="btn pri" data-add>Ekle</button>`});
  const i=$('#qtext',el),info=()=>{const raw=i.value;
    const match=raw.match(/(?:^|\s)(\d{1,3}(?:\.\d{3})+|\d+)(,\d{1,2})?\s*(?:₺|tl|lira)(?=\s|$)/i);
    const amount=match?num(match[1]+(match[2]||'')):null;
    const payment=amount>0&&Number.isSafeInteger(Math.round(amount*100))&&(!el.manual&&!kind&&/(?:^|\s)(?:öde|ödeme|fatura|kira|abonelik)(?:\s|$)/i.test(raw)||k==='pay'&&(el.manual||kind==='pay'));
    const p=parse(payment?raw.replace(match[0],' ').replace(/^\s*(?:ödeme|öde)\s+/i,''):raw);
    if(!el.manual)k=payment?'pay':p.kind||kind||'event';
    i.placeholder=examples[k]||'Başlık';
    i.classList.remove('bad');
    $$('[data-k]',el).forEach(b=>{b.classList.toggle('on',b.dataset.k===k);b.setAttribute('aria-pressed',b.dataset.k===k)});
    const d=p.date||date||(k==='event'?today():null),t=p.time||time;const q=$('.qp',el);
    q.textContent=k==='event'||k==='task'?[d?fmt(d,'g'):'Tarihsiz',t?t+(p.stop||stop?'–'+(p.stop||stop):''):k==='event'?'tüm gün':'',p.rep?repText(p.rep):''].filter(Boolean).join(', '):{note:'Not açılır, yazmaya başlarsın.',ink:'Boş sayfa açılır, kalemle yazarsın.',med:'Doz ve saatleri seçersin.',pay:'Banka veya servis seçip tutar ve günü girersin.',habit:'Her gün işaretlenen küçük hedef.'}[k];
    if(payment)q.textContent=money(amount)+' · '+fmt(d||today(),'g')+' · Ödemeyi gözden geçir';
    return {amount:payment?amount:null,title:p.title,date:d,time:t,stop:p.stop||(p.time?null:stop),rep:p.rep}};
  i.oninput=info;info();
  $$('[data-k]',el).forEach(b=>b.onclick=()=>{k=b.dataset.k;el.manual=1;if(k==='trip'){const p=info();el.close();return A.newTrip(p.date||today(),p.title)}if(k==='med'||k==='pay')return go(true);info();i.focus()});
  const go=more=>{const p=info();if(k==='note'||k==='ink'){el.close();return A.newnote({dataset:{kind:k==='ink'?'ink':'text',title:p.title}})}
    if(k==='med'){el.close();return import('./saglik.js').then(({medForm})=>medForm({title:p.title,date:p.date,times:p.time?[p.time]:undefined}))}
    if(k==='pay'){el.close();return payForm({title:p.title,date:p.date,amount:p.amount,kind:p.amount?'bill':'card'})}if(k==='habit'){el.close();return habitForm({title:p.title})}
    if(!p.title&&!more){i.focus();i.classList.add('bad');return}
    const e=k==='event'?{type:'event',title:p.title,date:p.date,end:p.date,allDay:!p.time,start:p.time||'09:00',stop:p.stop||(p.time?m2t(t2m(p.time)+60):'10:00'),rep:p.rep,cal:conf('lastCal','cal:kisisel'),alerts:conf(p.time?'defAlert':'defAlertDay',p.time?[10]:[])}:{type:'task',title:p.title,date:p.date,time:p.time,rep:p.rep,list:conf('lastList','list:genel'),alerts:[0]};
    el.close();if(more)return k==='event'?eventForm(e):taskForm(e);
    const r=put(e);toast(k==='event'?`${rel(e.date)}${e.allDay?'':' '+e.start} takvime eklendi`:'Hatırlatıcı eklendi','Aç',()=>A.open({dataset:{id:r.id,k,s:e.date}}))};
  $('[data-more]',el).onclick=()=>go(true);$('[data-add]',el).onclick=()=>go(false);i.onkeydown=e=>{if(e.key==='Enter')go(false)};return el}
// ---- etkinlik
export function eventForm(r,s){const e=!!r.id,d=s||r.date,len=diff(r.date,r.end||r.date),files=[...(r.files||[])];
  const el=sheet(e?'Etkinlik':'Yeni etkinlik',`${T(r.title,'Etkinlik adı')}
  <div class="f2">${swatches('color',r.color,'Takvimin rengi')}${stickers(r.sticker)}</div>
  ${sw('allDay',r.allDay,'Tüm gün')}
  <div class="dt2"><label class="f"><span>Başlangıç</span><span class="io"><input type="date" name="date" value="${d}"><input type="time" name="start" value="${r.start||'09:00'}" aria-label="Başlangıç saati"></span></label><label class="f"><span>Bitiş</span><span class="io"><input type="date" name="end" value="${addD(d,len)}"><input type="time" name="stop" value="${r.stop||'10:00'}" aria-label="Bitiş saati"></span></label></div>
  <label class="f"><span>Takvim</span><select name="cal">${all('cal').map(c=>`<option value="${c.id}" ${c.id===r.cal?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
  ${repField(r.rep,d)}<div class="f"><span>Hatırlat</span>${chips('alerts',AL,r.alerts)}</div>${styF(r.style)}
  <label class="f"><span>Yer</span><input name="loc" value="${esc(r.loc||'')}" placeholder="Adres veya mekân"></label>
  <label class="f"><span>Bağlantı</span><input name="url" type="url" value="${esc(r.url||'')}" placeholder="https://"></label>
  <label class="f"><span>Açıklama</span><textarea name="desc" rows="3">${esc(r.desc||'')}</textarea></label>${attF()}
  ${spaceField(r)}${connectionButton(r)}
  ${sw('count',r.count,'Geri sayım','Ana ekranda ve ajandada kalan günü gösterir')}`,
  {head:e?`<button class="ib" data-mm aria-label="Diğer">${ic('ellipsis-vertical')}</button>`:'',foot:`<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>`});
  wireStk(el);wireRep(el);wireAtt(el,files);const ad=$('[name=allDay]',el),u=()=>$$('[type=time]',el).forEach(i=>i.hidden=ad.checked);ad.onchange=u;u();
  let pdv=d,ps=r.start||'09:00';$('[name=date]',el).onchange=x=>{const v=x.target.value;if(!v)return;const E=$('[name=end]',el);E.value=addD(E.value||v,diff(pdv,v));pdv=v};
  wireRange(el,day=>{pdv=day});
  $('[name=start]',el).onchange=x=>{const v=x.target.value;if(!v)return;const E=$('[name=stop]',el);E.value=m2t(t2m(E.value||v)+t2m(v)-t2m(ps));ps=v};
  const mm=$('[data-mm]',el);if(mm)mm.onclick=()=>menu(mm,[{t:'Çoğalt',icon:'copy',f(){el.close();eventForm({...pick(r),date:d,end:addD(d,len),title:r.title,rep:null})}},{t:'Not ekle',icon:'notebook-pen',f(){el.close();A.newnote({dataset:{kind:'text',title:r.title,date:d}})}},window.Native&&{t:'Samsung Hatırlatıcı’ya gönder',icon:'bell',f(){Native.reminder?.(r.title,[r.title,fmt(d,'g')+(r.allDay?'':' '+r.start),r.notes||r.desc].filter(Boolean).join('\n'))}},{t:'Paylaş (.ics)',icon:'share-2',f(){A._ics([r],r.title)}},r.loc&&{t:'Haritada aç',icon:'map-pin',f(){A._ext('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.loc))}},/^https?:/.test(r.url||'')&&{t:'Bağlantıyı aç',icon:'link',f(){A._ext(r.url)}},{t:'Sil',icon:'trash-2',danger:1,async f(){if(await delRec(r,d))el.close()}}]);
  $('[data-ok]',el).onclick=async()=>{const title=need(el);if(!title)return;let date=val(el,'date')||d,end=val(el,'end')||date;if(end<date)end=date;const allDay=val(el,'allDay');let start=val(el,'start')||'09:00',stop=val(el,'stop')||'10:00';if(date===end&&stop<=start)stop=m2t(t2m(start)+30);
    const rep=readRep(el);if(!e){const a=alignW(date,rep);end=addD(end,diff(date,a));date=a}
    const n={type:'event',space:val(el,'space'),title,date,end,allDay,start,stop,cal:val(el,'cal'),color:val(el,'color')||null,sticker:val(el,'sticker'),rep,alerts:val(el,'alerts').map(Number),style:val(el,'style'),loc:val(el,'loc'),url:val(el,'url'),desc:val(el,'desc'),count:val(el,'count'),files};
    setConf('lastCal',n.cal);if(!e){put(n);el.close();return toast('Etkinlik kaydedildi')}
    const sc=await scope('değiştir',r,d);if(!sc)return;if(sc==='all'&&!r.rep?.f)put({...r,...n});else applyScope(sc,r,d,n);el.close();toast('Etkinlik güncellendi')}}
function extView(x){const r=x.r;sheet(r.title||'Etkinlik',`<p class="big">${fmt(r.date,'g')}${r.end&&r.end!==r.date?' – '+fmt(r.end,'g'):''}${r.start?', '+r.start+(r.stop?'–'+r.stop:''):''}</p>${r.loc?`<p>${ic('map-pin')} ${esc(r.loc)}</p>`:''}${r.desc?`<p class="pre">${esc(r.desc)}</p>`:''}<p class="hint">${esc(r.src||'Telefon')} takviminden geliyor. Değiştirmek için o takvimin uygulamasını kullan.</p>`,{foot:`<button class="btn" data-x>Kapat</button><button class="btn pri" data-cp>Yaprak’a kopyala</button>`}).querySelector('[data-cp]').onclick=e=>{e.target.closest('.ov').close();eventForm({type:'event',title:r.title,date:r.date,end:r.end||r.date,allDay:!r.start,start:r.start,stop:r.stop,loc:r.loc,desc:r.desc,cal:conf('lastCal','cal:kisisel'),alerts:[10]})}}
// ---- hatırlatıcı
export function taskForm(r){const e=!!r.id,files=[...(r.files||[])],items=structuredClone(r.items||[]);
  const el=sheet(e?'Hatırlatıcı':'Yeni hatırlatıcı',`${T(r.title,'Ne hatırlatılsın?')}
  <label class="f"><span>Not</span><textarea name="notes" rows="2">${esc(r.notes||'')}</textarea></label>
  <div class="f"><span>Yapılacaklar</span><div class="its2"></div><div class="ln2"><input id="newitem" placeholder="Madde ekle" aria-label="Madde ekle"><button type="button" class="ib" data-ai aria-label="Ekle">${ic('plus')}</button></div></div>
  <div class="dt2"><label class="f"><span>Gün</span><input type="date" name="date" value="${r.date||''}"></label><label class="f"><span>Saat</span><input type="time" name="time" value="${r.time||''}"></label></div>
  <div class="chips qd">${[['Bugün',0],['Yarın',1],['Hafta sonu',(6-dow(today())+7)%7],['Haftaya',7]].map(([t,n])=>`<button type="button" data-qd="${addD(today(),n)}">${t}</button>`).join('')}<button type="button" data-qd="">Tarihsiz</button></div>
  ${repField(r.rep,r.date)}<div class="f"><span>Hatırlat</span>${chips('alerts',AL,r.alerts||[0])}</div>${styF(r.style)}
  <label class="f"><span>Kategori</span><select name="list">${all('list').map(c=>`<option value="${c.id}" ${c.id===r.list?'selected':''}>${esc(c.name)}</option>`).join('')}<option value="+">Yeni kategori…</option></select></label>
  <div class="f2">${swatches('color',r.color,'Varsayılan')}</div>
  <label class="f"><span>Bağlantı</span><input name="url" type="url" value="${esc(r.url||'')}" placeholder="https://"></label>${attF()}
  ${spaceField(r)}${connectionButton(r)}
  ${sw('star',r.star,'Önemli')}${sw('pin',r.pin,'Üste sabitle')}`,
  {head:e?`<button class="ib" data-mm aria-label="Diğer">${ic('ellipsis-vertical')}</button>`:'',foot:`<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>`});
  wireRep(el);wireAtt(el,files);
  const di=()=>$('.its2',el).innerHTML=items.map((i,n)=>`<div class="it"><button type="button" class="ck ${i.d?'on':''}" data-it="${n}" aria-label="İşaretle">${ic('check')}</button><input data-in="${n}" value="${esc(i.t)}" aria-label="Madde"><button type="button" class="ib" data-ir="${n}" aria-label="Maddeyi sil">${ic('x')}</button></div>`).join('');di();
  const ni=$('#newitem',el),add=()=>{if(ni.value.trim()){items.push({t:ni.value.trim(),d:0});ni.value='';di()}ni.focus()};ni.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};$('[data-ai]',el).onclick=add;
  el.addEventListener('input',e=>{if(e.target.dataset.in)items[e.target.dataset.in].t=e.target.value});
  el.addEventListener('click',e=>{const a=e.target.closest('[data-it]'),b=e.target.closest('[data-ir]'),q=e.target.closest('[data-qd]');if(a){items[a.dataset.it].d^=1;di();el.dirty=true}if(b){items.splice(b.dataset.ir,1);di();el.dirty=true}if(q){$('[name=date]',el).value=q.dataset.qd;if(!q.dataset.qd)$('[name=time]',el).value='';el.dirty=true}});
  $('[name=list]',el).onchange=async x=>{if(x.target.value!=='+')return;const n=await askText('Yeni kategori','Ad');const s=x.target;if(n?.trim()){const l=put({type:'list',name:n.trim(),color:COLORS[all('list').length%COLORS.length]});s.insertAdjacentHTML('afterbegin',`<option value="${l.id}">${esc(l.name)}</option>`);s.value=l.id}else s.selectedIndex=0};
  const mm=$('[data-mm]',el);if(mm)mm.onclick=()=>menu(mm,[{t:'Etkinliğe dönüştür',icon:'calendar',f(){el.close();eventForm({type:'event',title:r.title,date:r.date||today(),end:r.date||today(),allDay:!r.time,start:r.time||'09:00',stop:m2t(t2m(r.time||'09:00')+60),desc:r.notes,rep:r.rep,alerts:r.alerts,cal:conf('lastCal','cal:kisisel')})}},window.Native&&{t:'Samsung Hatırlatıcı’ya gönder',icon:'bell',f(){Native.reminder?.(r.title,[r.title,r.date?fmt(r.date,'g')+(r.time?' '+r.time:''):'',r.notes||r.desc].filter(Boolean).join('\n'))}},{t:'Çoğalt',icon:'copy',f(){el.close();taskForm({...pick(r),done:null})}},/^https?:/.test(r.url||'')&&{t:'Bağlantıyı aç',icon:'link',f(){A._ext(r.url)}},{t:'Sil',icon:'trash-2',danger:1,f(){el.close();undoTrash(r.id,r.title)}}]);
  $('[data-ok]',el).onclick=()=>{if(ni.value.trim())add();const title=need(el);if(!title)return;let date=val(el,'date')||null;const time=val(el,'time')||null,rep=readRep(el);if((time||rep)&&!date)date=today();if(date)date=alignW(date,rep);
    const n={type:'task',space:val(el,'space'),title,notes:val(el,'notes'),items:items.filter(i=>i.t.trim()),date,time,rep,alerts:val(el,'alerts').map(Number),style:val(el,'style'),list:val(el,'list'),color:val(el,'color')||null,url:val(el,'url'),star:val(el,'star'),pin:val(el,'pin'),files,snooze:null};
    n.quiet=!n.alerts.length;setConf('lastList',n.list);put({...r,...n});el.close();toast(e?'Hatırlatıcı güncellendi':'Hatırlatıcı eklendi')}}
export function tick(id){const r=get(id);if(!r)return;const old=structuredClone(r);
  if(r.done){patch(id,{done:null});return}
  if(r.rep?.f&&r.date){let n=next(r.date,r.rep,r.date>today()?r.date:addD(today(),-1)>r.date?addD(today(),-1):r.date);const c=r.rep.count?{...r.rep,count:r.rep.count-occ(r.date,r.rep,r.date,n?addD(n,-1):'2999-12-31').length}:r.rep;
    if(n&&(c.count==null||c.count>0)){patch(id,{date:n,rep:c,snooze:null,log:[...(r.log||[]),r.date].slice(-400),items:(r.items||[]).map(i=>({...i,d:0}))});return toast(`Tamamlandı. Sıradaki: ${fmt(n,'g')}`,'Geri al',()=>put(old))}}
  patch(id,{done:Date.now(),snooze:null});toast('Tamamlandı','Geri al',()=>put(old))}
A.tick=el=>{const c=el.closest?.('.ck'),r=get(el.dataset.id);if(c&&r&&!r.done){c.classList.add('on','pop');c.closest('.row')?.classList.add('done');render._hold?.(300);try{navigator.vibrate?.(8)}catch{}}tick(el.dataset.id)};
// ---- ödeme
export const PK=[['card','Kredi kartı'],['sub','Abonelik'],['bill','Fatura'],['loan','Taksit']];
export function payForm(r={},s){const e=!!r.id;let k=r.kind||'card',lg=r.logo||'';const g=s||r.date||today();
  const el=sheet(e?'Ödeme':'Yeni ödeme',`${seg('kind',k,PK)}<div class="lw" hidden></div><div class="lgs"><input type="search" id="lgq" placeholder="Banka veya servis ara" aria-label="Banka veya servis ara"><div class="lgg"></div></div>
  <label class="f"><span>Ad</span><input name="title" value="${esc(r.title||'')}" placeholder="Örneğin Bonus" autocomplete="off"></label>
  <div class="dt2"><label class="f"><span class="aml">Tutar</span><span class="io"><input name="amount" inputmode="decimal" value="${r.id?esc(String(payAmt(r,g)??'').replace('.',',')):r.amount??''}" placeholder="0,00"><select name="cur" aria-label="Para birimi">${Object.keys(CUR).map(c=>`<option ${c===(r.cur||'TRY')?'selected':''}>${c}</option>`).join('')}</select></span></label>
  <label class="f"><span class="dl2">İlk ödeme</span><input type="date" name="date" value="${e?r.date:g}"></label></div>
  <p class="hint ah"></p>
  <div class="f pr"><span>Sıklık</span>${seg('pf',r.rep?(r.rep.f==='m'&&r.rep.i===3?'q':r.rep.f):'m',[['w','Haftalık'],['m','Aylık'],['q','3 aylık'],['y','Yıllık'],['','Tek sefer']])}</div>
  <label class="f kes"><span>Hesap kesim günü</span><input type="number" name="cut" min="1" max="31" inputmode="numeric" value="${r.cut||''}" placeholder="Ayın kaçı? İstersen boş bırak"></label>
  <label class="f lc"><span>Taksit sayısı</span><input type="number" name="count" min="1" max="360" value="${r.rep?.count||''}" placeholder="12"></label>
  <div class="f"><span>Hatırlat</span>${chips('alerts',[[0,'Aynı gün'],[1,'1 gün önce'],[3,'3 gün önce'],[7,'1 hafta önce']],r.alerts||[1])}</div>
  <label class="f"><span>Not</span><textarea name="notes" rows="2">${esc(r.notes||'')}</textarea></label>${sw('auto',r.auto,'Otomatik ödeme talimatı var')}${sw('inExpenses',r.inExpenses,'Harcamalara dahil','Gelir ve gider hesabında bu ödemeyi tekrar düşme.')}
  ${e?`<div class="f"><span>Ödeme geçmişi</span><div class="ph">${Object.entries(r.paid||{}).sort().reverse().slice(0,12).map(([d,a])=>`<p><span>${fmt(d,'y')}</span><b>${money(a===true?r.amount:a,r.cur)}</b></p>`).join('')||'<p class="hint">Henüz ödendi işaretlenen yok.</p>'}</div></div>`:''}`,
  {head:e?`<button class="ib" data-mm aria-label="Diğer">${ic('ellipsis-vertical')}</button>`:'',foot:`${e&&s?`<button class="btn" data-pd>${r.paid?.[s]?'Ödenmedi yap':ic('check')+'Ödendi'}</button>`:'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
  const draw=()=>{k=val(el,'kind');const q=norm($('#lgq',el).value),want=k==='sub'||k==='bill'?'sub':'bank';const L=Object.entries(LOGOS).filter(([i,l])=>q?(norm(l.n).includes(q)||i.includes(q.replace(/[^a-z0-9]/g,'' )||q)):l.k===want||i===lg);
    $('.lgg',el).innerHTML=L.map(([i,l])=>`<button type="button" data-lg="${i}" class="${i===lg?'on':''}" aria-pressed="${i===lg}">${logo(i)}<small>${esc(l.n)}</small></button>`).join('')||'<p class="hint">Listede yok. Adını yazman yeterli, baş harflerinden bir simge yapılır.</p>';
    $('[name=title]',el).placeholder={card:'Bonus kartı',sub:'Müzik aboneliği',bill:'Elektrik faturası',loan:'Bilgisayar taksiti'}[k];
    $('#lgq',el).placeholder=want==='bank'?'Banka ara':'Firma veya servis ara';
    $('.lc',el).hidden=k!=='loan';$('.kes',el).hidden=k!=='card';$('.dl2',el).textContent=k==='card'?'Son ödeme günü':'İlk ödeme';$('.aml',el).textContent=k==='card'?'Ekstre tutarı':'Tutar';$('.pr',el).hidden=k==='card'||k==='loan';
    $('.ah',el).textContent=k==='card'?`${e&&s?fmt(s)+' ödemesinin tutarı. ':''}Tutar her ay değişir; boş bırakıp ekstre gelince yazabilirsin. Kart numarası gerekmez.`:''};
  // Seçilen bankanın tam logosu, kart gibi
  const wide=an=>{const l=LOGOS[lg],b=$('.lw',el);b.hidden=!l?.w;if(l?.w){b.innerHTML=`<img src="${l.w}" alt="${esc(l.n)}" style="aspect-ratio:${l.r}">`;if(an&&!calm())b.firstChild.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}};
  draw();wide();$('#lgq',el).oninput=draw;$$('[name=kind]',el).forEach(i=>i.onchange=draw);
  $('.lgg',el).onclick=x=>{const b=x.target.closest('[data-lg]');if(!b)return;const o=LOGOS[lg]?.n;lg=b.dataset.lg;const t=$('[name=title]',el);if(!t.value||t.value===o)t.value=LOGOS[lg].n;el.dirty=true;$$('[data-lg]',el).forEach(q=>{q.classList.toggle('on',q===b);q.setAttribute('aria-pressed',q===b)});wide(1)};
  const mm=$('[data-mm]',el);if(mm)mm.onclick=()=>menu(mm,[{t:r.stop?'Yeniden başlat':'Durdur (iptal ettim)',icon:r.stop?'play':'pause',f(){patch(r.id,{stop:r.stop?null:today()});el.close()}},{t:'Sil',icon:'trash-2',danger:1,async f(){if(await delRec(r,g))el.close()}}]);
  const pb=$('[data-pd]',el);if(pb)pb.onclick=()=>{if(save(true))paid(r.id,s)};
  const save=silent=>{let title=val(el,'title')||LOGOS[lg]?.n;if(!title){toast('Banka seç veya bir ad yaz');$('[name=title]',el).focus();return}
    const kind=val(el,'kind'),pf=val(el,'pf'),cn=+val(el,'count')||0,date=val(el,'date')||g,amount=num(val(el,'amount'));
    if(kind==='loan'&&cn&&(!Number.isInteger(cn)||cn<1||cn>360)){toast('1 ile 360 arasında taksit sayısı gir.');return false}
    const rep=kind==='card'?{f:'m',i:1}:kind==='loan'?{f:'m',i:1,...(cn?{count:cn}:{})}:pf===''?null:pf==='q'?{f:'m',i:3}:{f:pf||'m',i:1};
    const n={type:'pay',kind,logo:lg,title,cur:val(el,'cur'),date,rep,alerts:val(el,'alerts').map(Number),notes:val(el,'notes'),auto:val(el,'auto'),inExpenses:val(el,'inExpenses'),cut:kind==='card'?Math.min(31,Math.max(0,Math.round(+val(el,'cut'))||0))||null:null};
    if(e&&kind==='card'&&s){n.amounts={...(r.amounts||{}),[s]:amount};n.amount=null}else n.amount=amount;
    if(!e&&kind==='card'){n.amounts={[date]:amount};n.amount=null}
    put({...(get(r.id)||r),...n});el.close();if(!silent)toast(e?'Ödeme güncellendi':'Ödeme takvime eklendi');return true};
  $('[data-ok]',el).onclick=()=>save()}
export function paid(id,s){const r=get(id);if(!r)return;const p={...(r.paid||{})};if(p[s])delete p[s];else p[s]=payAmt(r,s)||true;const o=r.paid;patch(id,{paid:p});toast(p[s]?`${r.title} ödendi`:'Ödenmedi olarak işaretlendi','Geri al',()=>patch(id,{paid:o||{}}))}
A.paid=el=>paid(el.dataset.id,el.dataset.s);
// ---- alışkanlık
export function habitForm(r={}){const e=!!r.id;const el=sheet(e?'Alışkanlık':'Yeni alışkanlık',`${T(r.title,'Örneğin 20 sayfa oku')}<div class="f2">${swatches('color',r.color||COLORS[3])}</div><div class="f"><span>Günler</span><div class="wds">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" data-multi="1" name="wd" value="${d}" ${!r.wd?.length||r.wd.includes(d)?'checked':''}><span>${GUNK[d]}</span></label>`).join('')}</div></div><div class="dt2"><label class="f"><span>Haftalık hedef</span><select name="goal"><option value="">İşaretli her gün</option>${[1,2,3,4,5,6].map(n=>`<option value="${n}" ${r.goal===n?'selected':''}>Haftada ${n} kez</option>`).join('')}</select></label><label class="f"><span>Hatırlatma saati</span><input type="time" name="time" value="${r.time||''}"></label></div>`,{foot:`${e?`<button class="btn danger" data-del>Sil</button>`:'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
  if(e)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,r.title)};
  $('[data-ok]',el).onclick=()=>{const title=need(el);if(!title)return;const wd=val(el,'wd').map(Number);put({...r,type:'habit',goal:+val(el,'goal')||null,title,color:val(el,'color'),wd:wd.length===7?[]:wd,time:val(el,'time')||null,log:r.log||{}});el.close()}}
A.habit=el=>{const r=get(el.dataset.id);const l={...(r.log||{})};if(l[el.dataset.d])delete l[el.dataset.d];else l[el.dataset.d]=1;patch(r.id,{log:l})};
A.edithabit=el=>habitForm(get(el.dataset.id));
// ---- günün notu
A.dayrec=b=>{const d=b.dataset.d,r=dayRec(d)||{};const el=sheet(fmt(d,'g'),`<div class="stg">${['',...STK].map(s=>`<button type="button" data-st="${s}" class="${s===(r.sticker||'')?'on':''}">${s||'Yok'}</button>`).join('')}</div><input type="hidden" name="sticker" value="${esc(r.sticker||'')}"><label class="f"><span>Günün notu</span><textarea name="text" rows="5" placeholder="Bugün nasıl geçti?">${esc(r.text||'')}</textarea></label>`,{foot:`<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>`});
  $('.stg',el).onclick=e=>{const x=e.target.closest('[data-st]');if(!x)return;$('[name=sticker]',el).value=x.dataset.st;$$('.stg button',el).forEach(y=>y.classList.toggle('on',y===x));el.dirty=true};
  $('[data-ok]',el).onclick=()=>{const st=val(el,'sticker'),text=val(el,'text');put({id:'day:'+d,type:'day',date:d,sticker:st,text,gone:!st&&!text?1:undefined});el.close()}};
// ---- aç
A.open=(el,ev)=>{const {id,k,s}=el.dataset;ev?.stopPropagation?.();if(k==='ext'){const x=db[id]?.items?.find(i=>i.d<=s&&(i.e||i.d)>=s&&i.t===el.textContent.trim())||null;const L=(db[id]?.items||[]);const t=$('b,span',el)?.textContent?.trim()||el.textContent.trim();const i=x||L.find(i=>i.d===s&&i.t===t)||L.find(i=>i.d===s);if(i)extView({r:{title:i.t,date:i.d,end:i.e,start:i.s,stop:i.f,loc:i.l,desc:i.n,src:i.k}});return}
  const r=get(id);if(!r)return;if(r.type==='event')eventForm(r,s||r.date);else if(r.type==='task')taskForm(r);else if(r.type==='pay')payForm(r,s);else if(r.type==='habit')habitForm(r);else if(r.type==='note')A.note({dataset:{id}});else A._op?.[r.type]?.(r,s)};
// ---- takvimler
A.cals=()=>{const body=()=>`<div class="cl">${all('cal').map(c=>`<div class="ln2"><label class="cx"><input type="checkbox" data-cv="${c.id}" ${c.hidden?'':'checked'}><i style="--c:${color(c.color)}"></i><span>${esc(c.name)}</span></label><button class="ib" data-ce="${c.id}" aria-label="${esc(c.name)} takvimini düzenle">${ic('pencil')}</button></div>`).join('')}${all('ext').map(c=>`<div class="ln2"><label class="cx"><input type="checkbox" data-cv="${c.id}" ${c.hidden?'':'checked'}><i style="--c:#5f6470"></i><span>${esc(c.name)} <small>(salt okunur)</small></span></label>${c.url?`<button class="ib" data-a="webref" data-id="${c.id}" aria-label="${esc(c.name)} takvimini yenile">${ic('refresh-cw')}</button><button class="ib" data-a="websub" data-id="${c.id}" aria-label="${esc(c.name)} takvimini düzenle">${ic('pencil')}</button>`:''}</div>`).join('')}</div>${sw('hol',conf('holidays',true),'Resmî ve dinî tatiller')}`;
  const el=sheet('Takvimler',body(),{cls:'small',foot:`<button class="btn" data-a="websub">${ic('rss')}Bağlantı ekle</button><button class="btn" data-ni>${ic('upload')}.ics al</button><button class="btn pri" data-nc>${ic('plus')}Yeni takvim</button>`});const re=()=>$('.sb',el).innerHTML=body();
  el.addEventListener('change',e=>{if(e.target.dataset.cv)patch(e.target.dataset.cv,{hidden:!e.target.checked});if(e.target.name==='hol'){setConf('holidays',e.target.checked);render()}});
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-ce]');if(b){await calForm(get(b.dataset.ce));re()}});
  $('[data-nc]',el).onclick=async()=>{await calForm({});re()};$('[data-ni]',el).onclick=()=>A.icsin()};
const calForm=r=>new Promise(ok=>{const el=sheet(r.id?'Takvim':'Yeni takvim',`<label class="f"><span>Ad</span><input name="title" value="${esc(r.name||'')}" autofocus></label>${swatches('color',r.color||COLORS[0])}`,{cls:'small',onclose:ok,foot:`${r.id&&all('cal').length>1?'<button class="btn danger" data-del>Sil</button>':''}<button class="btn pri" data-ok>Kaydet</button>`});
  $('[data-ok]',el).onclick=()=>{const n=need(el);if(!n)return;put({...r,type:'cal',name:n,color:val(el,'color')});el.close()};
  const d=$('[data-del]',el);if(d)d.onclick=async()=>{const n=all('event').filter(e=>e.cal===r.id);if(!await ask('Takvimi sil',`“${r.name}” ve içindeki ${n.length} etkinlik çöp kutusuna gidecek.`,'Sil',true))return;batch(()=>{n.forEach(e=>trash(e.id));trash(r.id)});el.close()}});
