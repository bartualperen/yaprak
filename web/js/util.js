import {ICONS} from './icons.js';
import {LOGOS} from './logos.js';
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;
export const color=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'#1e56d6';
export function logo(id,name,col,cls=''){
  const l=LOGOS[id];
  if(!l){const t=(name||'?').trim().slice(0,2).toLocaleUpperCase('tr');return `<span class="logo ${cls}" style="background:${color(col||'#5b6275')};color:#fff"><b>${esc(t)}</b></span>`}
  if(l.f)return `<span class="logo ${cls} ${l.p?'fu':''}" title="${esc(l.n)}" style="background:${l.z||'#fff'}"><img src="${l.f}" alt="" draggable="false"></span>`;
  return `<span class="logo ${cls}" title="${esc(l.n)}" style="background:${l.bg};color:${l.fg}">${l.s?`<svg viewBox="${l.vb}" aria-hidden="true">${l.s}</svg>`:`<b>${esc(l.t)}</b>`}</span>`;
}
// ---- tarih
export const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
export const AYK=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
export const GUN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
export const GUNK=['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
const p2=n=>String(n).padStart(2,'0');
export const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
export const ds=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
export const today=()=>ds(new Date());
export const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
export const addM=(s,n,day)=>{const d=pd(s),k=day||d.getDate();const t=new Date(d.getFullYear(),d.getMonth()+n,1,12);t.setDate(Math.min(k,dim(t.getFullYear(),t.getMonth())));return ds(t)};
export const dim=(y,m)=>new Date(y,m+1,0).getDate();
export const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
export const dow=s=>pd(s).getDay();
export const wkStart=(s,first=1)=>addD(s,-((dow(s)-first+7)%7));
export const weekNo=s=>{const d=pd(s);d.setDate(d.getDate()+3-(d.getDay()+6)%7);const f=new Date(d.getFullYear(),0,4,12);return 1+Math.round(((d-f)/864e5-3+(f.getDay()+6)%7)/7)};
export const at=(s,t)=>{const d=pd(s);const[h,m]=(t||'09:00').split(':');d.setHours(+h,+m,0,0);return d.getTime()};
export const t2m=t=>{const[h,m]=t.split(':');return h*60+ +m};
export const m2t=m=>{m=Math.max(0,Math.min(1439,m));return p2(Math.floor(m/60))+':'+p2(m%60)};
export const hm=ts=>{const d=new Date(ts);return p2(d.getHours())+':'+p2(d.getMinutes())};
export const fmt=(s,o='')=>{const d=pd(s),y=d.getFullYear()!==new Date().getFullYear()||o.includes('y')?' '+d.getFullYear():'';
  return (o.includes('k')?`${d.getDate()} ${AYK[d.getMonth()]}`:`${d.getDate()} ${AY[d.getMonth()]}`)+y+(o.includes('g')?' '+GUN[d.getDay()]:'')};
export const rel=s=>{const n=diff(today(),s);return n===0?'Bugün':n===1?'Yarın':n===-1?'Dün':n>1&&n<7?GUN[dow(s)]:fmt(s,'k')};
export const left=s=>{const n=diff(today(),s);return n===0?'bugün':n===1?'yarın':n>0?n+' gün kaldı':-n+' gün geçti'};
export const CUR={TRY:'₺',USD:'$',EUR:'€',GBP:'£'};
// biçimleyici kurmak pahalıdır; iki hali bir kez kurulur
const nf=[0,2].map(k=>new Intl.NumberFormat('tr-TR',{minimumFractionDigits:k,maximumFractionDigits:2}));
export const money=(n,c='TRY')=>{if(n==null||n==='')return '';const v=+n;return (c==='TRY'?'':CUR[c]||'')+nf[v%1?1:0].format(v)+(c==='TRY'?' ₺':'')};
export const num=s=>{if(typeof s==='number')return s;s=String(s||'').replace(/[^\d.,-]/g,'');if(!s)return null;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=parseFloat(s);return isNaN(n)?null:n};
export const norm=s=>String(s||'').toLocaleLowerCase('tr').replace(/[ıİ]/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const size=b=>b<1024?b+' B':b<1048576?(b/1024).toFixed(0)+' KB':(b/1048576).toFixed(1)+' MB';
export const deb=(f,ms)=>{let t;const g=(...a)=>{clearTimeout(t);t=setTimeout(()=>{t=0;f(...a)},ms)};g.flush=()=>{if(t){clearTimeout(t);t=0;f()}};return g};
export const plain=h=>{const d=new DOMParser().parseFromString(String(h||'').replace(/<(br|\/p|\/div|\/li|\/h\d|\/blockquote|\/tr|\/td|\/th)[^>]*>/gi,'$& \n'),'text/html');return (d.body.textContent||'').replace(/[ \t]+/g,' ').trim()};
export const clean=h=>DOMPurify.sanitize(h||'',{ADD_ATTR:['data-tex','data-board','contenteditable','data-file','data-done','data-kind','data-page','data-note','data-ox','data-pp','data-tb','data-tc','data-pb','target'],FORBID_TAGS:['style','form','input','button','textarea','select'],ALLOW_DATA_ATTR:false});
const loaded={};
export const script=src=>loaded[src]??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];no(Error('Yüklenemedi: '+src))};document.head.append(s)});
export const b64=async blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=no;r.readAsDataURL(blob)});
export const unb64=(s,mime)=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:mime||''})};
