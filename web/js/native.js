// Android (window.Native) ve Windows (window.Desk) köprüleri; tarayıcıda makul karşılıkları
import {$,esc,ic,b64,today,addD,addM,plain,ds,money,color} from './util.js';
import {A,S,toast,render} from './ui.js';
import {db,get,put,patch,all,conf,setConf,getBlob,merge,addFile} from './store.js';
import {medDue,alerts,days,hol,hijri,halk,moon,doy,isRed,evColor,payAmt,occ,dayRec} from './when.js';
import {LOGOS} from './logos.js';
import {bioIn} from './gunluk.js';
import {goRule} from './odak.js';
export const And=window.Native||null,Desk=window.Desk||null,Art=!And&&!Desk&&!!window.claude;
export const place=And?'android':Desk?'windows':'web';
const saves=new Map();let seq=0;
A._save=async(blob,name)=>{name=name.replace(/[\\/:*?"<>|]/g,'-');try{
  if(And){
    const mime=blob.type||'application/octet-stream',data=await b64(blob);
    if(!And.saveChecked){And.save(name,mime,data);return false}
    return await new Promise((resolve,reject)=>{
      const id=++seq;
      const timer=setTimeout(()=>{saves.delete(id);toast('Dosya kaydı doğrulanamadı');resolve(false)},120000);
      saves.set(id,ok=>{clearTimeout(timer);saves.delete(id);resolve(ok)});
      try{And.saveChecked(name,mime,data,id)}catch(e){clearTimeout(timer);saves.delete(id);reject(e)}
    })
  }
  if(Desk){const p=await Desk.save(name,await blob.arrayBuffer());if(p)toast('Kaydedildi');return !!p}
  if(Art){const d=await claude.use('downloads');if(d){await d.save({filename:name,data:blob});return}toast('Bu sürümde dosya indirilemiyor. Windows veya Android uygulamasını kullan.');return false}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}catch(e){console.warn(e);toast('Dosya kaydedilemedi');return false}};
// Bilgisayarda diskten açılan dosyanın üzerine yazar; yol yalnız o bilgisayarda geçerlidir
A._back=async(n,b,msg)=>{if(!Desk||n.src?.dev!==conf('dev')){toast(msg||'Kaydedildi');return false}const r=await Desk.writeBack(n.src.p,await b.arrayBuffer());if(r?.err){toast(r.err);return false}patch(n.id,{src:{...n.src,m:r.m}});toast((msg||'Kaydedildi')+(msg?'':', özgün dosya güncellendi'));return true};
export async function openPath(j){if(j.err)return toast(j.err);const dev=conf('dev'),o=all('note').find(n=>n.src?.p===j.path&&n.src.dev===dev&&n.src.m===j.m);if(o)return A.note({dataset:{id:o.id}});const f=new File([j.buf],j.name,{type:j.mime||''});if(await special(f))return;try{const n=await(await import('./docs.js')).importFile(f);patch(n.id,{src:{p:j.path,dev,m:j.m}});A.note({dataset:{id:n.id}})}catch(e){console.warn(e);toast('Dosya açılamadı')}}
async function special(f){if(/\.ics$/i.test(f.name)){(await import('./ics.js')).importIcs(await f.text(),f.name.replace(/\.ics$/i,''));return 1}if(/(yaprak|g(ü|u\u0308|u)nce).*\.json$/i.test(f.name)){(await import('./app.js')).restoreText(await f.text());return 1}}
A._openWith=async id=>{const b=await getBlob(id),m=db[id];if(And)And.openFile(m.name,m.mime,await b64(b));else if(Desk){const r=await Desk.openFile(m.name,await b.arrayBuffer());if(r)toast(r)}else A._save(b,m.name)};
A._ext=u=>{if(!/^(https?:|mailto:|tel:)/i.test(u))return;if(And)And.open(u);else if(Desk)Desk.open(u);else{const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click()}};
A._shareText=async(t,x)=>{if(And)return And.share(t,x);if(navigator.share&&!Art)try{return await navigator.share({title:t,text:x})}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(x);toast('Metin kopyalandı')}catch{toast('Kopyalanamadı')}};
A._print=t=>{if(And)return And.print(t||'Not');if(Art)return toast('Yazdırma, Windows ve Android uygulamasında çalışır.');const o=document.title;document.title=t||o;window.print();document.title=o};
// ---- bildirimler
let timers=[];
export function syncAlerts(){const L=alerts(Date.now()-1000);
  if(And){const f=conf('fo');And.focusClock?.(f?.end||0,f?.p!=='w');And.schedule(JSON.stringify(L));And.rules?.(JSON.stringify(all('rule').filter(r=>r.on&&r.when==='wifi').map(r=>({id:r.id,title:r.title,go:r.go||''}))))}else if(Desk)Desk.schedule(L);
  else{timers.forEach(clearTimeout);timers=L.filter(x=>x.at-Date.now()<864e5).slice(0,60).map(x=>setTimeout(()=>{toast((x.title||'')+(x.body?' · '+x.body:''),'Aç',()=>A.open({dataset:{id:x.rec,k:x.k,s:x.id.split('|')[1]}}));if(!Art&&window.Notification?.permission==='granted')new Notification(x.title,{body:x.body,tag:x.id})},Math.max(0,x.at-Date.now())))}}
// ---- widget verisi
const png={};
async function logoPng(id){if(png[id])return png[id];const l=LOGOS[id];if(!l)return null;const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.beginPath();g.roundRect(0,0,96,96,26);g.fillStyle=l.f?l.z||'#fff':l.bg;g.fill();
  if(l.f){const i=new Image();i.src=l.f;try{await i.decode();const w=i.naturalWidth||1,h=i.naturalHeight||1,m=l.p?96:72,k=(l.p?Math.max:Math.min)(m/w,m/h);g.save();g.clip();g.drawImage(i,48-w*k/2,48-h*k/2,w*k,h*k);g.restore();if(!l.z&&!l.p){g.beginPath();g.roundRect(1,1,94,94,25);g.lineWidth=2;g.strokeStyle='rgba(0,0,0,.12)';g.stroke()}}catch{return null}}
  else if(l.s){const v=l.vb.split(' ')[2];const s=`<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="${l.vb}" color="${l.fg}">${l.s.replace(/currentColor/g,l.fg)}</svg>`;const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);try{await i.decode();g.drawImage(i,14,14,68,68)}catch{}}
  else{g.fillStyle=l.fg;g.font=`800 ${l.t.length>2?30:42}px Archivo,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(l.t,48,51)}
  return png[id]=c.toDataURL('image/png').split(',')[1]}
export async function widgetData(){const T=today(),a=addD(T,-70),b=addD(T,400),D=days(a,b),o={v:1,at:Date.now(),days:{},hol:{},leaf:{},logos:{},opt:{theme:conf('wTheme','auto'),alpha:conf('wAlpha',100),first:conf('first',1)}};const need=new Set();
  const clock=conf('fo');
  o.focusMin=all("focus").reduce((s,r)=>s+(r.date===T?Number(r.min)||0:0),0);
  o.clockEnd=clock?.end||0;o.breakTime=clock?.p!=='w';
  o.doseDate=T;o.waiting=medDue(T).filter(x=>!x.v).length;
  for(const d in D)o.days[d]=D[d].slice(0,14).map(x=>{const r=x.r,p=x.k==='pay';if(p&&r.logo)need.add(r.logo);return{i:r.id,k:x.k,t:(r.sticker?r.sticker+' ':'')+(r.title||''),c:p?LOGOS[r.logo]?.bg||color(r.color||'#495057'):x.k==='task'?color(r.color||'#0b8a8f'):x.k==='ext'?color(r.color):color(evColor(r)),h:x.t||undefined,e:r.stop&&x.t?r.stop:undefined,d:x.done?1:undefined,s:x.s,l:p?r.logo||undefined:undefined,m:p?money(payAmt(r,x.s),r.cur)||undefined:undefined,n:x.len?1:undefined,a:x.later?1:undefined,w:r.loc||undefined}});
  for(let i=0,d=a;i<=470;i++,d=addD(d,1)){const h=hol(d);if(h.length)o.hol[d]=[h.map(x=>x[0]).join(' · '),isRed(d)?1:0];if(i>=68&&i<=68+120)o.leaf[d]=[hijri(d),moon(d).name,+moon(d).p.toFixed(3),halk(d),dayRec(d)?.sticker||'']}
  o.late=all('task').filter(r=>!r.done&&r.date&&r.date<T).slice(0,20).map(r=>({i:r.id,k:'task',t:r.title,c:color(r.color||'#0b8a8f'),h:r.time||undefined,s:r.date}));
  o.free=all('task').filter(r=>!r.done&&!r.date).slice(0,20).map(r=>({i:r.id,k:'task',t:r.title,c:color(r.color||'#0b8a8f'),s:''}));
  o.count=all('event').filter(e=>e.count).map(e=>({i:e.id,t:e.title,c:color(evColor(e)),s:occ(e.date,e.rep,T,addD(T,3700),e.ex)[0],k:'event',g:e.sticker||''})).filter(x=>x.s).sort((x,y)=>x.s.localeCompare(y.s)).slice(0,5);
  o.notes=all('note').filter(n=>!n.lock&&!n.in&&n.kind!=='doc').sort((x,y)=>(y.pin||0)-(x.pin||0)||y.updated-x.updated).slice(0,12).map(n=>({i:n.id,t:n.title||'Adsız not',x:(n.kind==='ink'?'Kalem notu':plain(n.html)).slice(0,600),c:n.color||''}));
  for(const l of need)o.logos[l]=await logoPng(l);return o}
// Windows masaüstü widget'ı: bu ay, bugün ve yaklaşan ödemeler
function miniData(){const T=today(),f=T.slice(0,8)+'01',a=addD(f,-7),b=addD(T,45),D=days(a,b),X=x=>({i:x.r.id,k:x.k,s:x.s,t:x.r.title||'',h:x.t||'',d:x.done?1:0,c:x.k==='task'?color(x.r.color||'#0b8a8f'):x.k==='pay'?color(x.r.color||'#495057'):x.k==='ext'?color(x.r.color):color(evColor(x.r)),l:x.k==='pay'?x.r.logo||'':'',m:x.k==='pay'?money(payAmt(x.r,x.s),x.r.cur)||'':''}),o={T,first:conf('first',1),t:(D[T]||[]).filter(x=>x.k!=='pay'||!x.done).slice(0,9).map(X),p:[],m:{},r:[]};
  for(let d=f;d.slice(0,7)===T.slice(0,7);d=addD(d,1)){if(D[d])o.m[d]=1;if(isRed(d))o.r.push(d)}
  for(let d=addD(T,1);d<=addD(T,30)&&o.p.length<4;d=addD(d,1))for(const x of D[d]||[])if(x.k==='pay'&&!x.done&&o.p.length<4)o.p.push(X(x));return o}
export async function pushWidgets(){Desk?.mini?.(miniData());if(And)And.widgets(JSON.stringify(await widgetData()));if(Desk?.tray){const T=today(),L=(days(T,T)[T]||[]).filter(x=>!x.done);Desk.tray(L.slice(0,8).map(x=>`${x.t?x.t+' ':''}${x.r.title}`))}}
// bildirimden / widget'tan gelen işlemler
export function runActions(list){for(const a of list||[]){const r=get(a.id);
  if(a.op==='done'&&r?.type==='task'){if(!r.done&&(!a.s||r.date===a.s||!r.date))A.tick({dataset:{id:a.id}})}
  else if(a.op==='paid'&&r?.type==='pay'){if(!r.paid?.[a.s])A.paid({dataset:{id:a.id,s:a.s}})}
  else if(a.op==='med'&&r?.type==='med'){if(!r.log?.[a.s])import('./dose.js').then(m=>{if(!get(a.id)?.log?.[a.s])m.takeMed(a.id,a.s,a.v||Date.now())})}
  else if(a.op==='water'){const T=today(),h=get('hd:'+T)||{};put({...h,id:'hd:'+T,type:'hday',date:T,water:(h.water||0)+1})}
  else if(a.op==='habit'&&r?.type==='habit'){if(!r.log?.[a.s])A.habit({dataset:{id:a.id,d:a.s}})}}}
export const pullActions=()=>{if(And)try{runActions(JSON.parse(And.pending()||'[]'))}catch(e){console.warn(e)}};
export function route(r){// {go,id,s,d,text}
  if(r?.go==='quickPicture'&&Desk&&r.bytes instanceof ArrayBuffer)return quickPicture(r).catch(()=>toast('Görsel kaydedilemedi'));
  if(!r)return;if(r.go==='rule')return goRule(r.v);if(r.go==='open'&&r.id){const x=get(r.id);if(x&&/^(med|rule)$/.test(x.type)){if(x.type==='rule'&&x.go)return goRule(x.go);S.ht='bugun';return A.go({dataset:{v:x.type==='med'?'health':'rules'}})}if(x)A.open({dataset:{id:r.id,k:x.type,s:r.s||x.date}});return}
  if(r.go==='day'&&r.d){A.go({dataset:{v:'cal'}});S.sel=S.cur=r.d;if(S.calv==='year')S.calv='month';render();return}
  if(r.go==='new')return A._quick({kind:r.k,date:r.d});if(r.go==='note')return A.newnote({dataset:{kind:r.k||'text'}});if(r.go==='pair')return A._pair(r.h,r.k);
  if(r.go==='doses'){S.hd=today();S.ht='ilac';S.doseBin=null;return A.go({dataset:{v:'health'}})}
  if(r.go==='view')return A.go({dataset:{v:r.v}});
  if(r.go==='text')return A._shared(r.text,r.title)}
window.fromNative=(k,v)=>{const j=typeof v==='string'?(()=>{try{return JSON.parse(v)}catch{return v}})():v;
  if(k==='saveResult')return saves.get(j[0])?.(j[1]);
  if(k==='route')route(j);if(k==='toast')toast(j);if(k==='actions')pullActions();if(k==='resume'){pullActions();document.dispatchEvent(new Event('resume'))}
  if(k==='penButton')document.dispatchEvent(new CustomEvent('penButton',{detail:j}));
  if(k==='stt')import('./yazi.js').then(m=>m.sttIn(j));if(k==='cal')takeCal(j);if(k==='calno')calNo(j);if(k==='night')document.dispatchEvent(new Event('night'));if(k==='air')air(j);if(k==='pen')penOut(j);if(k==='perm')render();if(k==='http'||k==='text')httpCb[j.id]?.(j);if(k==='bio')bioIn(j);if(k==='calout'){setConf('calOut',j);if(j==='off')toast('Takvim izni verilmedi. Samsung Takvim bildirimi kapalı kaldı.');render()}if(k==='file')takeFile(j)};
// S Pen: havalı eylemler ve kalemin yuvadan çıkması
function air(k){if(document.querySelector('.ink'))return document.dispatchEvent(new CustomEvent('air',{detail:k}));if(document.querySelector('.page,.ov'))return;if(k==='click'||k==='dbl')A.newnote({dataset:{kind:'ink'}});else if(S.view==='cal'&&/next|prev/.test(k))import('./calendar.js').then(c=>c.step(k==='next'?1:-1))}
function penOut(out){if(out&&!document.querySelector('.ink,.ov'))toast('Kalem çıkarıldı','Kalemle yaz',()=>A.newnote({dataset:{kind:'ink'}}))}
async function takeFile(j){try{const b=await(await fetch(j.url)).blob();if(/\.ics$/i.test(j.name)||j.mime==='text/calendar')return (await import('./ics.js')).importIcs(await b.text(),j.name.replace(/\.ics$/i,''));if(/(yaprak|g(ü|u\u0308|u)nce).*\.json$/i.test(j.name))return (await import('./app.js')).restoreText(await b.text());
  const n=await(await import('./docs.js')).importFile(new File([b],j.name,{type:j.mime||b.type}));A.note({dataset:{id:n.id}})}catch(e){console.warn(e);toast('Dosya alınamadı')}}
// ---- telefonun takvimleri (Samsung / Google); yalnız okunur
export const askCal=()=>{if(And&&conf('devCal',false))And.calendar(false)};
/* İzin yoksa anahtar kapanır; bir daha kendiliğinden sorulmaz. m: 0 sessiz, 1 reddedildi, 2 kalıcı reddedildi */
function calNo(m){setConf('devCal',false);const i=document.querySelector('[name=devCal]');if(i)i.checked=false;if(m==1)toast('İzin verilmedi. Telefon takvimi kapalı kaldı.');if(m==2)toast('Takvim izni telefon ayarlarından kapalı','Ayarları aç',()=>And.reqPerm('app'))}
function takeCal(j){if(!Array.isArray(j))return;const id='ext:'+conf('dev','tel');const o=db[id];const items=j.slice(0,4000);if(o&&!o.gone&&JSON.stringify(o.items)===JSON.stringify(items))return;put({...(o||{}),id,type:'ext',name:'Telefondaki takvimler',items,gone:undefined,trash:null})}
// ---- http (Android'de yerel ağ isteği köprüden)
const httpCb={};let hn=0;
/** İnternetten metin alır (takvim bağlantısı) */
export async function getText(u){if(Desk)return Desk.getText(u);if(And)return new Promise((ok,no)=>{const id=String(++hn),t=setTimeout(()=>{delete httpCb[id];no(Error('Zaman aşımı'))},60000);httpCb[id]=async r=>{clearTimeout(t);delete httpCb[id];if(r.err)return no(Error(r.err));ok(await(await fetch(r.url)).text())};And.getText(id,u)});const r=await fetch(u,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('HTTP '+r.status);return r.text()}
export async function http(url,buf){
  if(!And){
    const r=await fetch(url,{method:'POST',body:buf,signal:AbortSignal.timeout(120000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    return r.arrayBuffer()
  }
  const ping=buf===undefined,data=ping?'':await b64(new Blob([buf])),id=String(++hn);
  let timer;
  try{
    const reply=await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('TIMEOUT')),ping?12000:120000);
      httpCb[id]=resolve;
      And.http(id,url,data)
    });
    if(reply.err!=null)throw Error(reply.err||'Bağlantı hatası');
    if(ping){
      if(!reply.ping)throw Error('NOT_YAPRAK');
      return true
    }
    try{
      const r=await fetch(reply.url,{cache:'no-store'});
      if(!r.ok)throw Error();
      return await r.arrayBuffer()
    }catch{throw Error('READ')}
  }finally{clearTimeout(timer);delete httpCb[id]}
}

export async function clipboardImage(){
  const id=String(++hn);
  let timer;
  try{
    return await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Pano zaman aşımı')),15000);
      httpCb[id]=resolve;
      And.clipboardImage(id)
    })
  }finally{clearTimeout(timer);delete httpCb[id]}
}
async function quickPicture(r){
 const id=await addFile(new Blob([r.bytes],{type:'image/png'}),'Ekran görüntüsü.png');
 put({type:'note',kind:'text',title:r.title||'Ekran görüntüsü',date:today(),files:[id],html:`<figure contenteditable="false" data-kind="image" data-file="${id}"></figure><p><br></p>`});
 toast('Görsel notlara eklendi')
}
