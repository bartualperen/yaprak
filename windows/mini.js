import {LOGOS} from '/js/logos.js';
import {AY,GUNK,AYK,pd,addD,dow} from '/js/util.js';
const w=document.getElementById('w'),el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const svg=(b,p,t)=>{b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;b.title=t;b.setAttribute('aria-label',t);return b};
function lg(x){const l=LOGOS[x.l],i=el('span','logo');if(!l){i.style.cssText=`background:${x.c};color:#fff`;i.textContent=x.t.slice(0,2).toLocaleUpperCase('tr');return i}i.style.background=l.f?l.z||'#fff':l.bg;i.style.color=l.fg||'#fff';if(l.f){const m=el('img',l.p?'f':'');m.src='/'+l.f;m.alt='';i.append(m)}else if(l.s)i.innerHTML=`<svg viewBox="${l.vb}">${l.s}</svg>`;else i.textContent=l.t;return i}
function row(x,day){const r=el('div','i'+(x.d?' d':''));r.style.setProperty('--c',x.c);if(x.k==='pay')r.append(lg(x));else if(x.k==='task'){const k=el('button','k');k.setAttribute('aria-label','Tamamla: '+x.t);k.onclick=()=>{r.classList.add('d');Mini.act('done',x.i,x.s)};r.append(k)}else r.append(el('span','v'));
  const b=el('button','b',x.t);b.onclick=()=>x.k==='ext'?Mini.act('day',x.s):Mini.act('open',x.i,x.s);const D=pd(x.s);r.append(b,el('small','',[day?D.getDate()+' '+AYK[D.getMonth()]:x.h,x.m].filter(Boolean).join(' · ')));return r}
Mini.on(o=>{const c=el('div','c'),h=el('header'),T=pd(o.T),t=el('h1','',AY[T.getMonth()]+' ');t.append(el('span','',T.getFullYear()));
  const n=svg(el('button'),'<path d="M12 5v14M5 12h14"/>','Yeni kayıt'),p=svg(el('button',o.top?'on':''),'<path d="M12 17v5M9 3h6l-1 7 4 4v2H6v-2l4-4z"/>',o.top?'Üstte tutma':'Hep üstte tut'),x=svg(el('button'),'<path d="M6 6l12 12M18 6L6 18"/>','Kapat');n.onclick=()=>Mini.act('new');p.onclick=()=>Mini.act('top');x.onclick=()=>Mini.act('x');h.append(t,n,p,x);
  const g=el('div','g'),f=o.T.slice(0,8)+'01',M=o.T.slice(0,7);for(let i=0;i<7;i++)g.append(el('small','',GUNK[(o.first+i)%7]));for(let i=(dow(f)-o.first+7)%7;i>0;i--)g.append(el('span'));
  for(let d=f;d.slice(0,7)===M;d=addD(d,1)){const b=el('button',[d===o.T?'t':'',o.m[d]?'n':'',o.r.includes(d)?'r':''].join(' '),pd(d).getDate());b.onclick=()=>Mini.act('day',d);g.append(b)}
  c.append(el('i','rings'),h,g,el('h2','','Bugün'),...(o.t.length?o.t.map(x=>row(x)):[el('p','e','Bugün için kayıt yok.')]));if(o.p.length)c.append(el('h2','','Yaklaşan ödemeler'),...o.p.map(x=>row(x,1)));
  w.replaceChildren(c);requestAnimationFrame(()=>Mini.size(w.offsetHeight))});
document.fonts.ready.then(()=>Mini.ready());
