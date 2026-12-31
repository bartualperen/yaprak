// Tekrarlar, tatiller, ay evresi, Türkçe tarih anlama, uyarı hesabı
import {validDate} from '../travel/model.js';
import {pd,ds,addD,addM,diff,dow,dim,today,at,wkStart,norm,AY,GUN,m2t} from './util.js';
import {all,version,conf,db} from './store.js';
// rep:{f:'d'|'w'|'m'|'mn'|'y', i, wd:[0-6], until, count}
export function occ(date,rep,from,to,ex){
  if(!date)return [];const out=[],X=ex&&ex.length?new Set(ex):null;
  const add=d=>{if(d>=from&&d<=to&&!X?.has(d))out.push(d)};
  if(!rep||!rep.f){add(date);return out}
  const i=Math.max(1,rep.i|0),end=rep.until&&rep.until<to?rep.until:to;let c=0,max=rep.count||Infinity;
  if(date>end)return out;
  const lim=Number.isFinite(max);
  if(rep.f==='d'){let k=!lim&&from>date?Math.floor(diff(date,from)/i):0;for(let d=addD(date,k*i);d<=end&&k<max;k++,d=addD(d,i))add(d)}
  else if(rep.f==='w'){const wd=rep.wd?.length?[...rep.wd].sort((a,b)=>(a+6)%7-(b+6)%7):[dow(date)];let w=wkStart(date);
    if(!lim&&from>date)w=addD(w,Math.max(0,Math.floor(diff(w,from)/7/i))*7*i);
    for(;w<=end&&c<max;w=addD(w,7*i))for(const x of wd){const d=addD(w,(x+6)%7);if(d<date)continue;if(d>end||c>=max)break;c++;add(d)}}
  else if(rep.f==='mn'){const b=pd(date),n=Math.ceil(b.getDate()/7),w=b.getDay();
    for(let k=0;c<max&&k<2400;k+=i){const m=new Date(b.getFullYear(),b.getMonth()+k,1,12);if(ds(m)>end)break;
      let d=1+(w-m.getDay()+7)%7+(n-1)*7;const L=dim(m.getFullYear(),m.getMonth());if(d>L)d-=7;m.setDate(d);const s=ds(m);if(s>end)break;c++;add(s)}}
  else{const st=rep.f==='y'?12*i:i,day=pd(date).getDate();let k=0;
    if(!lim&&from>date)k=Math.max(0,Math.floor(((+from.slice(0,4)-+date.slice(0,4))*12+(+from.slice(5,7)-+date.slice(5,7)))/st)-1);
    for(;k<max&&k<5000;k++){const d=addM(date,k*st,day);if(d>end)break;add(d)}}
  return out}
export const next=(date,rep,after,ex)=>{for(let a=addD(after,1),n=0;n<8;n++){const b=addD(a,[40,120,400,1500,3000,6000,9000,9000][n]);const r=occ(date,rep,a,b,ex);if(r.length)return r[0];a=addD(b,1)}return null};
export function repText(r){if(!r?.f)return 'Tekrar yok';const i=r.i>1?r.i+' ':'';const u={d:'gün',w:'hafta',m:'ay',mn:'ay',y:'yıl'}[r.f];
  let s=i?`${i}${u}da bir`.replace('yılda','yılda').replace('günda','günde'):{d:'Her gün',w:'Her hafta',m:'Her ay',mn:'Her ay aynı hafta günü',y:'Her yıl'}[r.f];
  if(r.f==='w'&&r.wd?.length)s+=' '+(r.wd.length===7?'her gün':r.wd.length===5&&!r.wd.includes(0)&&!r.wd.includes(6)?'hafta içi':[...r.wd].sort((a,b)=>(a+6)%7-(b+6)%7).map(x=>GUN[x].slice(0,3)).join(', '));
  if(r.count)s+=`, ${r.count} kez`;if(r.until)s+=`, ${pd(r.until).getDate()} ${AY[pd(r.until).getMonth()]} ${r.until.slice(0,4)} tarihine kadar`;return s}
// ---- tatiller (dinî bayram günleri Diyanet takvimi / hesaplanan)
const FIX={'01-01':['Yılbaşı',1],'04-23':['Ulusal Egemenlik ve Çocuk Bayramı',1],'05-01':['Emek ve Dayanışma Günü',1],'05-19':['Atatürk’ü Anma, Gençlik ve Spor Bayramı',1],'07-15':['Demokrasi ve Millî Birlik Günü',1],'08-30':['Zafer Bayramı',1],'10-28':['Cumhuriyet Bayramı arifesi',.5],'10-29':['Cumhuriyet Bayramı',1],'11-10':['Atatürk’ü Anma Günü',0],'03-18':['Çanakkale Zaferi',0],'11-24':['Öğretmenler Günü',0],'02-14':['Sevgililer Günü',0],'03-08':['Dünya Kadınlar Günü',0],'12-31':['Yılbaşı gecesi',0]};
const RAM={2024:'04-10',2025:'03-30',2026:'03-20',2027:'03-09',2028:'02-26',2029:'02-14',2030:'02-04'};
const KUR={2024:'06-16',2025:'06-06',2026:'05-27',2027:'05-16',2028:'05-05',2029:'04-24',2030:'04-13'};
const hc={};
export function holidays(y){if(hc[y])return hc[y];const o={};for(const k in FIX)o[y+'-'+k]=[FIX[k]];
  const put=(d,n,f)=>(o[d]||=[]).push([n,f]);
  if(RAM[y]){const d=y+'-'+RAM[y];put(addD(d,-1),'Ramazan Bayramı arifesi',.5);for(let i=0;i<3;i++)put(addD(d,i),`Ramazan Bayramı ${i+1}. gün`,1)}
  if(KUR[y]){const d=y+'-'+KUR[y];put(addD(d,-1),'Kurban Bayramı arifesi',.5);for(let i=0;i<4;i++)put(addD(d,i),`Kurban Bayramı ${i+1}. gün`,1)}
  const nth=(m,w,n)=>{const f=new Date(y,m,1,12);return ds(new Date(y,m,1+(w-f.getDay()+7)%7+(n-1)*7,12))};
  put(nth(4,0,2),'Anneler Günü',0);put(nth(5,0,3),'Babalar Günü',0);return hc[y]=o}
export const hol=d=>conf('holidays',true)?holidays(+d.slice(0,4))[d]||[]:[];
export const isRed=d=>dow(d)===0||hol(d).some(h=>h[1]===1);
// ---- yaprak bilgileri
export function moon(d){const syn=29.530588853,a=((pd(d).getTime()-Date.UTC(2000,0,6,18,14))/864e5%syn+syn)%syn;const i=Math.round(a/syn*8)%8;
  return {age:a,p:a/syn,name:['Yeni ay','Hilal','İlk dördün','Şişkin ay','Dolunay','Şişkin ay','Son dördün','Hilal'][i]}}
export function moonSvg(d){const p=moon(d).p,k=Math.cos(2*Math.PI*p)*9,w=p<.5;
  return `<svg class="moon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" class="md"/><path d="M10 1A9 9 0 0 ${w?1:0} 10 19A${Math.abs(k).toFixed(2)} 9 0 0 ${w?(k>0?0:1):(k>0?1:0)} 10 1Z" class="ml"/></svg>`}
let hf;export function hijri(d){try{hf||=new Intl.DateTimeFormat('tr-TR-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'});return hf.format(pd(d)).replace(/ (AH|Hicri|hicri).*/,'')}catch{return ''}}
export function halk(d){const y=+d.slice(0,4),h=y+'-05-06',k=y+'-11-08';return d>=k?'Kasım '+(diff(k,d)+1):d>=h?'Hızır '+(diff(h,d)+1):'Kasım '+(diff(y-1+'-11-08',d)+1)}
export const doy=d=>diff(d.slice(0,4)+'-01-01',d)+1;
// ---- gün dizini
// A visible month, its selected day and the next-week card alternate frequently.
const ranges=new Map();
let rangeVersion;
export const calOf=r=>db[r.cal]||{};
export const evColor=r=>r.color||calOf(r).color||'#1e56d6';
export function days(from,to,includeHidden=false){
  const key=[from,to,includeHidden,version,conf('holidays',true),conf('dersCal',true),conf('dersHol',true),conf('ders',null),today()].join();
  if(rangeVersion!==version){ranges.clear();rangeVersion=version}
  if(ranges.has(key))return ranges.get(key);
  const o={},p=(d,x)=>{if(d>=from&&d<=to)(o[d]||=[]).push(x)};
  for(const r of all('event')){
    if(!includeHidden&&calOf(r).hidden||!r.date||r.date>to)continue;
    if(!r.rep?.f&&r.date<from&&(!r.end||r.end<from))continue;
    const len=r.end&&r.end>r.date?diff(r.date,r.end):0;
    for(const s of occ(r.date,r.rep,len?addD(from,-len):from,to,r.ex)){
      const start=s<from?diff(s,from):0,end=len?Math.min(len,diff(s,to)):0;
      for(let i=start;i<=end;i++)p(i?addD(s,i):s,{k:'event',r,s,i,len,t:r.allDay||i?'':r.start||''})
    }
  }
  for(const r of all('trip')){
    if(r.date>to||r.end<from||!validDate(r.date)||!validDate(r.end))continue;
    const len=diff(r.date,r.end);
    for(let d=r.date<from?from:r.date;d<=r.end&&d<=to;d=addD(d,1))
      p(d,{k:'trip',r,s:r.date,i:diff(r.date,d),len,t:''})
  }
  for(const r of all('ext'))if(includeHidden||!r.hidden)for(const e of r.items||[]){
    if(!e.d||e.d>to||e.d<from&&(!e.e||e.e<from))continue;
    const len=e.e&&e.e>e.d?Math.min(400,diff(e.d,e.e)):0;
    const start=e.d<from?diff(e.d,from):0,end=len?Math.min(len,diff(e.d,to)):0;
    for(let i=start;i<=end;i++)p(i?addD(e.d,i):e.d,{k:'ext',r:{id:r.id,title:e.t,date:e.d,end:e.e,start:e.s,stop:e.f,allDay:!e.s,color:e.c,loc:e.l,desc:e.n,src:e.k},s:e.d,i,len,t:i?'':e.s||''})
  }
  for(const r of all('task')){if(!r.date)continue;if(r.done)p(r.date,{k:'task',r,s:r.date,done:1,t:r.time||''});
    else for(const s of occ(r.date,r.rep,from,to))p(s,{k:'task',r,s,t:r.time||'',later:s!==r.date})}
  for(const r of all('pay'))for(const s of occ(r.date,r.rep,from,to,r.ex))if(!r.stop||s<r.stop)p(s,{k:'pay',r,s,t:'',done:!!r.paid?.[s]});
  if((includeHidden||conf('dersCal',true))&&all('lesson').length)for(let d=from;d<=to;d=addD(d,1))for(const x of lessonsOn(d))p(d,x);
  for(const r of all('exam'))p(r.date,{k:'exam',r:{...r,color:r.color||'#c91f2b',start:r.time||'',allDay:!r.time},s:r.date,t:r.time||''});
  for(const r of all('study'))p(r.date,{k:'study',r:{...r,color:r.color||'#6741d9',start:r.time||'',allDay:!r.time},s:r.date,t:r.time||'',done:r.done?1:0});
  for(const r of all('doc'))p(r.date,{k:'doc',r:{...r,color:'#c76a00',allDay:true,start:''},s:r.date,t:''});
  for(const d in o)o[d].sort((a,b)=>(b.len||0)-(a.len||0)||(a.t?1:0)-(b.t?1:0)||a.t.localeCompare(b.t)||(a.done||0)-(b.done||0));
  if(ranges.size>=4)ranges.delete(ranges.keys().next().value);
  ranges.set(key,o);
  return o
}
/** d gününün dersleri: her ders saati ayrı kayıt. Resmî tatilde ve kaldırılan günde ders yoktur. */
export function lessonsOn(d){if(conf('ders',null)===false)return[];const w=dow(d),L=all('lesson');if(!L.length||conf('dersHol',true)&&(holidays(+d.slice(0,4))[d]||[]).some(h=>h[1]===1))return[];const o=[];for(const r of L)if((!r.from||d>=r.from)&&(!r.until||d<=r.until)&&!r.ex?.includes(d))for(const s of r.slots||[])if(s.d===w)o.push({k:'lesson',r:{id:r.id,title:r.title,color:r.color,start:s.s,stop:s.e,loc:s.l||'',teacher:r.teacher},s:d,t:s.s});return o.sort((a,b)=>a.t.localeCompare(b.t))}
export const dayRec=d=>{const r=db['day:'+d];return r&&!r.gone&&!r.trash?r:null};
export const payAmt=(r,s)=>r.amounts?.[s]??r.amount;
export const recordedPay=(r,s)=>typeof r.paid?.[s]==='number'?r.paid[s]:payAmt(r,s);
/** Kartla d günü yapılan harcama: sıradaki hesap kesimi ve ondan sonraki son ödeme günü */
export function cardDue(r,d=today()){if(!r.cut||r.stop)return null;const f=d.slice(0,8)+'01';let c=addM(f,0,r.cut);if(c<d)c=addM(f,1,r.cut);const due=occ(r.date,r.rep,addD(c,1),addD(c,75),r.ex)[0];return due?{r,cut:c,due,n:diff(d,due)}:null}
// ---- ilaç: bir günün dozları. v: alındığı an, -1 atlandı, 0 bekliyor
// Ajanda ve alarm hesaplarında her gün için tüm ilaç geçmişini tarama.
// takeMed her değişiklikte yeni bir log nesnesi oluşturur.
const logDays=new WeakMap();
function loggedTimes(log,d){
  if(!log||typeof log!=='object')return [];
  let index=logDays.get(log);
  if(!index){
    index=Object.create(null);
    for(const key of Object.keys(log))if(key[10]==='T')(index[key.slice(0,10)]??=[]).push(key.slice(11));
    logDays.set(log,index)
  }
  return index[d]||[]
}
export function medDue(d,one){const o=[];for(const r of one?[one]:all('med')){if(!r.times)continue;const seen=loggedTimes(r.log,d),on=r.times.length&&d>=r.date&&(!r.until||d<=r.until)&&(!r.stop||d<r.stop)&&(!r.wd?.length||r.wd.includes(dow(d)))&&(!(r.every>1)||diff(r.date,d)%r.every===0);
    const T=new Set([...(on?r.times:[]),...seen]);for(const t of T)o.push({r,t,v:r.log?.[d+'T'+t]||0})}return o.sort((a,b)=>a.t.localeCompare(b.t)||a.r.title.localeCompare(b.r.title,'tr'))}
export const medPerDay=r=>r.times?.length*(r.per||1)*(r.wd?.length?r.wd.length/7:1)/(r.every||1);
export const medLeft=r=>{const p=medPerDay(r);return p?Math.floor(r.stock/p):Infinity};
// ---- uyarılar: bildirim katmanına giden düz liste
export function alerts(from,span=370,cap=400){
  const A=today(),B=addD(A,span),out=[],H=conf('dayHour','09:00');
  const push=(ts,o)=>{if(ts>from)out.push({at:ts,...o})};
  for(const r of all('event')){if(!r.alerts?.length||calOf(r).hidden)continue;const mx=Math.ceil(Math.max(...r.alerts)/1440)+1;
    for(const s of occ(r.date,r.rep,A,addD(B,mx),r.ex))for(const m of r.alerts)push(at(s,r.allDay?H:r.start)-m*6e4,{id:`${r.id}|${s}|${m}`,rec:r.id,k:'event',title:r.title,body:[r.allDay?rday(s):`${rday(s)} ${r.start}`,r.loc].filter(Boolean).join(' · '),style:r.style||'normal'})}
  for(const r of all('task')){if(r.done||!r.date||r.quiet)continue;const base=r.time||H;
    for(const s of occ(r.date,r.rep,r.date<A?r.date:A,B))for(const m of r.alerts?.length?r.alerts:[0])push(at(s,base)-m*6e4,{id:`${r.id}|${s}|${m}`,rec:r.id,k:'task',title:r.title,body:[m?`${rday(s)} ${base}`:'',r.notes||'',r.items?.length?r.items.filter(i=>!i.d).map(i=>i.t).join(', '):''].filter(Boolean).join(' · ').slice(0,180),style:r.style||'normal'});
    if(r.snooze)push(r.snooze,{id:r.id+'|snooze',rec:r.id,k:'task',title:r.title,body:'Ertelenmiş hatırlatma',style:r.style||'normal'})}
  for(const r of all('pay')){if(r.stop)continue;const al=r.alerts||[1];
    for(const s of occ(r.date,r.rep,A,addD(B,10),r.ex)){if(r.paid?.[s])continue;const am=payAmt(r,s);for(const n of al)push(at(addD(s,-n),conf('payHour','10:00')),{id:`${r.id}|${s}|${n}`,rec:r.id,k:'pay',logo:r.logo,title:r.title,body:[r.kind==='card'?'Kredi kartı son ödeme günü':r.auto?'Otomatik ödeme':'Ödeme günü',n===0?'bugün':n===1?'yarın':n+' gün sonra',am?fmtA(am,r.cur):''].filter(Boolean).join(' · '),style:'normal'})}}
  for(const r of all('habit'))if(r.time)for(let i=0;i<14;i++){const d=addD(A,i);if(r.wd?.length&&!r.wd.includes(dow(d))||r.log?.[d])continue;push(at(d,r.time),{id:`${r.id}|${d}|0`,rec:r.id,k:'habit',title:r.title,body:'Alışkanlık zamanı',style:'light'})}
  for(const r of all('med')){if(r.stop)continue;for(let i=0;i<21&&r.times?.length;i++){const d=addD(A,i);for(const x of medDue(d,r))if(!x.v&&r.times.includes(x.t))push(at(d,x.t),{id:`${r.id}|${d}T${x.t}|0`,rec:r.id,k:'med',title:r.title,body:[r.dose,{tok:'tok karnına',ac:'aç karnına'}[r.food],r.notes].filter(Boolean).join(' · ').slice(0,180)||'İlaç zamanı',style:r.style||'normal'})}
    if(r.stock!=null&&r.low){const n=medLeft(r);if(Number.isFinite(n))push(at(addD(A,Math.max(Date.now()>at(A,'11:00')?1:0,n-r.low)),'11:00'),{id:`${r.id}|stok${Math.ceil(r.stock/7)}|0`,rec:r.id,k:'stock',title:`${r.title} bitiyor`,body:n<=r.low?`Yaklaşık ${n} günlük kaldı`:`Yaklaşık ${r.low} günlük kalmış olacak`,style:'normal'})}}
  {const f=conf('fo',null);if(f?.end)push(f.end,{id:'odak|'+f.end+'|0',rec:'',k:'focus',title:f.p==='w'?'Seans bitti':'Mola bitti',body:f.p==='w'?'Şimdi biraz ara ver':'Kaldığın yerden devam',go:'focus',style:'normal'})}
  if(conf('wrem',false)){const w=db['hd:'+A]?.water||0,g=conf('hp',{}).water||8;for(let i=0;i<3;i++)for(let h=10,j=1;h<=20;h+=2,j++)if(i||w<g*j/6)push(at(addD(A,i),h+':00'),{id:`su|${addD(A,i)}T${h}|0`,rec:'',k:'water',title:'Bir bardak su iç',body:i?'':`Bugün ${w} / ${g} bardak`,style:'light'})}
  for(const r of all('rule'))if(r.on&&r.when==='time')for(let i=0;i<14;i++){const d=addD(A,i);if(!r.wd?.length||r.wd.includes(dow(d)))push(at(d,r.time),{id:`${r.id}|${d}|0`,rec:r.id,k:'rule',title:r.title,body:r.body||'',go:r.go||'',style:r.style||'normal'})}
  if(conf('dremind',false))for(let i=0;i<7;i++){const d=addD(A,i);push(at(d,conf('dhour','21:30')),{id:`gunluk|${d}|0`,rec:'',k:'diary',title:'Bugünü yaz',body:'',go:'diary',style:'light'})}
  {const al=conf('dersAl',10);if(al>=0)for(let i=0;i<10;i++){const d=addD(A,i);for(const x of lessonsOn(d))push(at(d,x.t)-al*6e4,{id:`${x.r.id}|${d}|${x.t.replace(':','')}`,rec:x.r.id,k:'lesson',title:x.r.title,body:[`${x.r.start}–${x.r.stop}`,x.r.loc].filter(Boolean).join(' · '),style:'normal'})}}
  for(const r of all('exam'))for(const n of r.alerts||[7,1,0])push(at(addD(r.date,-n),n===0&&r.time&&r.time<=H?addH(r.time):H),{id:`${r.id}|${r.date}|${n}`,rec:r.id,k:'exam',title:r.title,body:[n===0?'Sınav bugün':n===1?'Sınav yarın':`Sınava ${n} gün kaldı`,r.time,r.loc].filter(Boolean).join(' · '),style:'normal'});
  for(const r of all('study'))if(!r.done&&r.time&&r.date>=A&&r.date<=addD(A,21))push(at(r.date,r.time),{id:`${r.id}|${r.date}|0`,rec:r.id,k:'study',title:r.title,body:[`${r.min} dakika çalışma`,db[r.exam]?.title!==r.title&&db[r.exam]?.title].filter(Boolean).join(' · '),style:'normal'});
  for(const r of all('doc'))for(const n of r.alerts||[30,7,1])push(at(addD(r.date,-n),H),{id:`${r.id}|${r.date}|${n}`,rec:r.id,k:'doc',title:r.title,body:[n===0?'Süresi bugün bitiyor':n===1?'Süresi yarın bitiyor':`Bitmesine ${n} gün kaldı`,r.owner,n>1?rday(r.date):''].filter(Boolean).join(' · '),style:'normal'});
  if(conf('sum',false)){const D=days(A,addD(A,20)),W=[['lesson','ders'],['exam','sınav'],['event','etkinlik'],['task','hatırlatıcı'],['pay','ödeme'],['study','çalışma'],['doc','belge bitişi']];
    for(const d in D){const X=D[d].filter(x=>!x.done&&!x.r.done&&(d>=A));if(!X.length)continue;const c=W.map(([k,t])=>[X.filter(x=>x.k===k||k==='event'&&x.k==='ext').length,t]).filter(x=>x[0]);
      push(at(d,conf('sumHour','08:00')),{id:`sum|${d}|0`,rec:'',k:'sum',title:'Bugün '+c.map(x=>x.join(' ')).join(', '),body:X.slice(0,6).map(x=>(x.t?x.t+' ':'')+(x.r.title||'Adsız')).join('\n')+(X.length>6?`\n+${X.length-6} kayıt daha`:''),style:'normal'})}}
  // sık bildirimler sınırı doldursa da aylar sonraki belge ve sınavlar listede kalır
  out.sort((a,b)=>a.at-b.at);return out.slice(0,cap).concat(out.slice(cap).filter(x=>x.k==='doc'||x.k==='exam').slice(0,80))}
const addH=t=>m2t(Math.max(0,+t.slice(0,2)*60+ +t.slice(3)-120));
const fmtA=(n,c)=>(c&&c!=='TRY'?({USD:'$',EUR:'€',GBP:'£'}[c]||''):'')+(+n).toLocaleString('tr-TR')+(c&&c!=='TRY'?'':' ₺');
const rday=s=>`${pd(s).getDate()} ${AY[pd(s).getMonth()]} ${GUN[dow(s)]}`;
// ---- "yarın 15:00 dişçi", "her pazartesi 19:00 spor", "5 ocak uçuş", "10 dk sonra ilaç"
export function parse(text){
  let s=' '+text.trim()+' ',n=norm(s);if(n.length!==s.length)n=s.toLocaleLowerCase('tr').replace(/[ıi̇]/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');
  if(n.length!==s.length)n=s.toLowerCase().slice(0,s.length);
  let date=null,time=null,stop=null,rep=null;const T=today();
  const cut=(re,f)=>{const m=re.exec(n);if(!m)return false;if(f(m)===false)return false;s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length);n=n.slice(0,m.index)+' '+n.slice(m.index+m[0].length);return true};
  const G=['pazar','pazartesi','sali','carsamba','persembe','cuma','cumartesi'],gi=x=>G.indexOf(x),gr='(pazartesi|pazar|sali|carsamba|persembe|cumartesi|cuma)';
  const M=AY.map(norm),mr='('+M.join('|')+')';
  const nd=(w,skip)=>addD(T,((w-dow(T)+7)%7||(skip?7:0)));
  const E="(?:['’]?(?:de|da|te|ta|ye|ya|e|a|i|u|si|su|unda|inde|nde|nda))?";
  let m;
  cut(/ (\d+|bir|yarim) ?(dk|dakika|saat|sa) sonra(?= )/,m=>{const k=m[1]==='bir'?1:m[1]==='yarim'?.5:+m[1];const d=new Date(Date.now()+k*(m[2][0]==='d'?6e4:36e5));date=ds(d);time=m2t(d.getHours()*60+d.getMinutes())});
  cut(new RegExp(` her ${gr}(?:(?: ve|,) ${gr})?(?:leri|lari)?(?= )`),m=>{const wd=[gi(m[1])];if(m[2])wd.push(gi(m[2]));rep={f:'w',i:1,wd};date=wd.map(w=>nd(w)).sort()[0]})
  ||cut(/ (hafta ici|hafta ici her gun|her hafta ici)(?= )/,()=>{rep={f:'w',i:1,wd:[1,2,3,4,5]};date=[1,2,3,4,5].map(w=>nd(w)).sort()[0]})
  ||cut(/ her ayin (\d{1,2})['’]?\w*(?= )/,m=>{rep={f:'m',i:1};const k=+m[1];if(k<1||k>31)return false;date=addM(T,0,k);if(date<T)date=addM(T.slice(0,8)+'01',1,k)})
  ||cut(/ her gun(?= )/,()=>{rep={f:'d',i:1};date=T})||cut(/ her hafta(?= )/,()=>{rep={f:'w',i:1}})||cut(/ her ay(?= )/,()=>{rep={f:'m',i:1}})||cut(/ her (yil|sene)(?= )/,()=>{rep={f:'y',i:1}});
  if(!date||rep){
  cut(/ (\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?= )/,m=>{const d=+m[1],o=+m[2];if(d<1||d>31||o<1||o>12)return false;date=mk(+m[3]||0,o-1,d)})
  ||cut(new RegExp(` (\\d{1,2}) ${mr}${E}(?: (\\d{4}))?(?= )`),m=>{date=mk(+m[3]||0,M.indexOf(m[2]),+m[1])})
  ||cut(/ (bugun|yarin|obur gun|ertesi gun|bu aksam|bu gece|yarin aksam|haftaya bugun)(?= )/,m=>{const k=m[1];date=addD(T,k==='haftaya bugun'?7:k.startsWith('yarin')||k==='ertesi gun'?1:k==='obur gun'?2:0);if(/aksam|gece/.test(k))ev=1})
  ||cut(new RegExp(` (haftaya|gelecek hafta|onumuzdeki|bu)? ?${gr}(?: gunu)?${E}(?= )`),m=>{if(rep?.wd)return false;const w=gi(m[2]);date=/haftaya|gelecek/.test(m[1]||'')?addD(wkStart(addD(T,7)),(w+6)%7):nd(w,!m[1]||m[1]!=='bu')})
  ||cut(/ (\d+|bir) (gun|hafta|ay|yil) sonra(?= )/,m=>{const k=m[1]==='bir'?1:+m[1];date=m[2]==='gun'?addD(T,k):m[2]==='hafta'?addD(T,k*7):addM(T,m[2]==='ay'?k:k*12)})
  ||cut(/ (haftaya|gelecek hafta)(?= )/,()=>{date=addD(T,7)});}
  function mk(y,o,d){d=Math.min(d,dim(y||+T.slice(0,4),o));let r=ds(new Date(y||+T.slice(0,4),o,d,12));if(!y&&r<T)r=addM(r,12);return r}
  var ev=ev||0;
  cut(/ (\d{1,2})[:.](\d{2}) ?- ?(\d{1,2})[:.](\d{2})(?= )/,m=>{if(m[1]>23||m[2]>59)return false;time=m2t(m[1]*60+ +m[2]);stop=m2t(m[3]*60+ +m[4])})
  ||cut(/ (?:saat )?(\d{1,2})[:.](\d{2})['’]?(?:de|da|te|ta|a|e|ya|ye)?(?= )/,m=>{if(m[1]>23||m[2]>59)return false;time=m2t(m[1]*60+ +m[2])})
  ||cut(/ (sabah|oglen|ogle|aksam|gece|ikindi)(?:leyin)? (?:saat )?(\d{1,2})(?: ?(bucuk))?['’]?(?:de|da|te|ta|a|e|ya|ye)?(?= )/,m=>{let h=+m[2];if(h>23)return false;if(m[1]!=='sabah'&&h<12&&!(m[1]==='gece'&&h<6)&&!(m[1].startsWith('ogle')&&h>=11))h+=12;time=m2t(h*60+(m[3]?30:0))})
  ||cut(/ saat (\d{1,2})(?: ?(bucuk))?['’]?(?:de|da|te|ta|a|e|ya|ye)?(?= )/,m=>{let h=+m[1];if(h>23)return false;if(ev&&h<12)h+=12;time=m2t(h*60+(m[2]?30:0))})
  ||cut(/ (sabah|oglen|aksam|gece)(?= )/,m=>{time={sabah:'09:00',oglen:'12:00',aksam:'19:00',gece:'22:00'}[m[1]]});
  if(!time&&ev)time='19:00';
  if(time&&!date){date=T;if(at(T,time)<Date.now()&&!rep)date=addD(T,1)}
  if(rep&&!date)date=T;
  let title=s.replace(/\s+/g,' ').trim();const mm=/^(hatırlat(ıcı)?:?|not:)\s*/i.exec(title);let kind=null;if(mm){kind=/^not/i.test(mm[0])?'note':'task';title=title.slice(mm[0].length)}else if(/\bhatırlat$/i.test(title)){kind='task';title=title.replace(/\s*hatırlat$/i,'')}
  if(title)title=title[0].toLocaleUpperCase('tr')+title.slice(1);
  return {title,date,time,stop,rep,kind}}
