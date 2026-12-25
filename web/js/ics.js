import {ds,addD,diff,fmt,pd,m2t,t2m,today} from './util.js';
import {A,toast,sheet} from './ui.js';
import {put,all,batch,conf} from './store.js';
const D=['SU','MO','TU','WE','TH','FR','SA'],q=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1'),dd=(s,t)=>s.replace(/-/g,'')+(t?'T'+t.replace(':','')+'00':'');
const fold=l=>{const o=[];while(l.length>70){o.push(l.slice(0,70));l=' '+l.slice(70)}o.push(l);return o.join('\r\n')};
export function toIcs(evs){const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Yaprak//TR','CALSCALE:GREGORIAN'];const st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  for(const r of evs){L.push('BEGIN:VEVENT','UID:'+r.id+'@yaprak','DTSTAMP:'+st,'SUMMARY:'+q(r.title));
    if(r.allDay)L.push('DTSTART;VALUE=DATE:'+dd(r.date),'DTEND;VALUE=DATE:'+dd(addD(r.end||r.date,1)));else L.push('DTSTART:'+dd(r.date,r.start),'DTEND:'+dd(r.end||r.date,r.stop||r.start));
    if(r.rep?.f){const f=r.rep;let s='FREQ='+{d:'DAILY',w:'WEEKLY',m:'MONTHLY',mn:'MONTHLY',y:'YEARLY'}[f.f]+(f.i>1?';INTERVAL='+f.i:'');if(f.wd)s+=';BYDAY='+f.wd.map(x=>D[x]).join(',');if(f.f==='mn')s+=';BYDAY='+Math.ceil(pd(r.date).getDate()/7)+D[pd(r.date).getDay()];if(f.count)s+=';COUNT='+f.count;if(f.until)s+=';UNTIL='+dd(f.until,r.allDay?null:'23:59');L.push('RRULE:'+s)}
    (r.ex||[]).forEach(x=>L.push(r.allDay?'EXDATE;VALUE=DATE:'+dd(x):'EXDATE:'+dd(x,r.start)));if(r.loc)L.push('LOCATION:'+q(r.loc));if(r.desc)L.push('DESCRIPTION:'+q(r.desc));if(r.url)L.push('URL:'+r.url);
    (r.alerts||[]).forEach(a=>L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+q(r.title),'TRIGGER:-PT'+a+'M','END:VALARM'));L.push('END:VEVENT')}
  L.push('END:VCALENDAR');return L.map(fold).join('\r\n')+'\r\n'}
export function fromIcs(t){const L=t.replace(/\r?\n[ \t]/g,'').split(/\r?\n/),out=[];let e=null,al=false;const un=s=>s.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1');
  const zn=(m,z)=>{try{const u=Date.UTC(m[1],m[2]-1,m[3],m[4],m[5]),f=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(t).map(x=>[x.type,x.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-t};let t=u-f(u);t=u-f(t);return new Date(t)}catch{return null}},me=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const dt=(v,p)=>{const m=/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d*(Z)?)?/.exec(v);if(!m)return null;if(!m[4])return{d:`${m[1]}-${m[2]}-${m[3]}`};if(m[6]){const x=new Date(Date.UTC(m[1],m[2]-1,m[3],m[4],m[5]));return{d:ds(x),t:m2t(x.getHours()*60+x.getMinutes())}}const z=p?.find(q=>/^TZID=/i.test(q))?.slice(5).replace(/"/g,'');if(z&&z.includes('/')&&z!==me){const x=zn(m,z);if(x)return{d:ds(x),t:m2t(x.getHours()*60+x.getMinutes())}}return{d:`${m[1]}-${m[2]}-${m[3]}`,t:m[4]+':'+m[5]}};
  for(const l of L){const i=l.search(/:/);if(i<0)continue;const [n,...ps]=l.slice(0,i).split(';'),v=l.slice(i+1),N=n.toUpperCase();
    if(l==='BEGIN:VEVENT'){e={type:'event',alerts:[],ex:[]};continue}if(l==='BEGIN:VALARM')al=true;if(l==='END:VALARM'){al=false;continue}
    if(l==='END:VEVENT'){if(e?.date&&!e.skip){delete e.skip;e.title||='Adsız';e.end||=e.date;if(e.allDay&&e._x)e.end=addD(e.end,-1);if(e.end<e.date)e.end=e.date;delete e._x;out.push(e)}e=null;continue}if(!e)continue;
    if(al){const m=N==='TRIGGER'&&/^-P(?:(\d+)W)?(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(v);if(m)e.alerts.push((+m[1]||0)*10080+(+m[2]||0)*1440+(+m[3]||0)*60+(+m[4]||0));continue}
    if(N==='SUMMARY')e.title=un(v);if(N==='LOCATION')e.loc=un(v);if(N==='DESCRIPTION')e.desc=un(v);if(N==='URL')e.url=v;if(N==='STATUS'&&v==='CANCELLED')e.skip=1;if(N==='UID')e.uid=v;
    if(N==='RECURRENCE-ID'){const x=dt(v,ps);if(x)e.rid=x.d}
    if(N==='DTSTART'){const x=dt(v,ps);if(x){e.date=x.d;e.allDay=!x.t;e.start=x.t||'09:00';e.stop=e.stop||(x.t?m2t(t2m(x.t)+60):'10:00')}}if(N==='DTEND'){const x=dt(v,ps);if(x){e.end=x.d;if(x.t)e.stop=x.t;else e._x=1}}
    if(N==='EXDATE')v.split(',').forEach(z=>{const x=dt(z,ps);x&&e.ex.push(x.d)});
    if(N==='RRULE'){const r=Object.fromEntries(v.split(';').map(x=>x.split('=')));const f={DAILY:'d',WEEKLY:'w',MONTHLY:'m',YEARLY:'y'}[r.FREQ];if(f){e.rep={f,i:+r.INTERVAL||1};if(r.BYDAY){if(f==='w')e.rep.wd=r.BYDAY.split(',').map(x=>D.indexOf(x.slice(-2))).filter(x=>x>=0);else if(f==='m')e.rep.f='mn'}if(r.COUNT)e.rep.count=+r.COUNT;if(r.UNTIL)e.rep.until=dt(r.UNTIL)?.d}}}
  return out}
A._ics=(evs,n)=>A._save(new Blob([toIcs(evs)],{type:'text/calendar'}),(n||'Yaprak')+'.ics');
A.icsin=()=>{const i=document.createElement('input');i.type='file';i.accept='.ics,text/calendar';i.onchange=async()=>{if(i.files[0])importIcs(await i.files[0].text(),i.files[0].name.replace(/\.ics$/i,''))};i.click()};
export function importIcs(t,name){const L=fromIcs(t);if(!L.length)return toast('Dosyada etkinlik bulunamadı');const has=new Set(all('event').map(e=>e.uid).filter(Boolean));L.forEach(e=>delete e.rid);const N=L.filter(e=>!e.uid||!has.has(e.uid.replace(/@yaprak$/,''))&&!has.has(e.uid));if(!N.length)return toast('Bu etkinlikler zaten var');
  let cal=conf('lastCal','cal:kisisel');batch(()=>{if(N.length>3)cal=put({type:'cal',name:name||'İçe aktarılan',color:'#6741d9'}).id;N.forEach(e=>put({...e,cal}))});toast(`${N.length} etkinlik eklendi`)}
