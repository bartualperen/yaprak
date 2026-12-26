// Kâğıt çevirme ve yuvarlanan rakamlar.
// Sayfa yatay şeritlere bölünür; her şeridin iki kenarı üç boyutta hesaplanıp ekrana izdüşürülür ve şerit tam o dörtgene oturtulur.
// Komşu şeritler aynı kenarı paylaştığı için arada boşluk kalmaz; sağ kenar biraz önden gittiği için kâğıt köşesinden kalkar.
import {calm} from './ui.js';
const PI=Math.PI,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>{x=cl(x);return x*x*(3-2*x)};
const W0=.46;
/** kenar çizgileri: her v için [y,z,açı], boy=1. V: şerit sınırlarının gerçek yerleri; böylece düz duran kâğıt sayfayla birebir çakışır */
function curve(q,V){const f=1-cl(q/.74)*(1+W0),ex=sm((q-.52)/.48)*1.5,o=[[0,0,0]];let y=0,z=0;const K=3;
  for(let i=0;i<V.length-1;i++){const d=(V[i+1]-V[i])/K;let t=0;for(let k=0;k<K;k++){const v=V[i]+(k+.5)*d;t=PI*.965*sm((v-f)/W0)+ex*sm((q-.5)/.2+.4*v);y+=Math.cos(t)*d;z+=Math.sin(t)*d}o.push([y,z,t])}
  o[0][2]=o[1][2];return o}
// (0,0,w,h) dikdörtgenini dört köşeye götüren matrix3d
function quad(w,h,x0,y0,x1,y1,x2,y2,x3,y3){// sol üst, sağ üst, sağ alt, sol alt
  const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,D=dx1*dy2-dx2*dy1;if(Math.abs(D)<.5)return null;
  const g=(sx*dy2-dx2*sy)/D,k=(dx1*sy-sx*dy1)/D,F=x=>+x.toFixed(6);
  return `matrix3d(${F((x1-x0+g*x1)/w)},${F((y1-y0+g*y1)/w)},0,${(g/w).toFixed(9)},${F((x3-x0+k*x3)/h)},${F((y3-y0+k*y3)/h)},0,${(k/h).toFixed(9)},0,0,1,0,${F(x0)},${F(y0)},0,1)`}
let seq=0;
/** host içindeki `src` öğesinin (ya da kopyasının) üstüne çevrilebilir bir kâğıt koyar. set(p): 0 düz, 1 arkaya dönmüş. */
export function sheet3(host,src,{z=0}={}){const W=src.offsetWidth,H=src.offsetHeight,ox=src.offsetLeft,oy=src.offsetTop,ph=innerWidth<820,N=ph?8:H>560?22:18;/* telefonda daha az şerit: her şerit sayfanın bir kopyası ve ayrı bir katmandır */
  const L=document.createElement('div');L.className='peel';L.setAttribute('aria-hidden','true');L.inert=true;L.style.cssText=`left:${ox}px;top:${oy}px;width:${W}px;height:${H}px;z-index:${20+z}`;
  const clip=document.createElement('div');clip.className='pclip';clip.style.zIndex=19+z;clip.style.cssText+=`;left:${ox}px;top:${oy}px;width:${W}px;height:${H}px`;const shd=document.createElement('i');clip.append(shd);
  const S=[],B=Array.from({length:N+1},(_,i)=>Math.round(i*H/N)),V=B.map(b=>b/H),proto=src.cloneNode(true);proto.removeAttribute('id');proto.classList.remove('gho');proto.style.cssText=`position:absolute;left:0;width:${W}px;height:${H}px;margin:0;inset-inline-end:auto;transform:none`;
  // her şeride yalnız kendi satırları kopyalanır; büyük ay görünümünde kopya sayısını beşte bire indirir
  const y0=src.getBoundingClientRect().top,rows=src.matches('.mg')?[...src.children].map(e=>{const b=e.getBoundingClientRect();return[b.top-y0,b.height]}):null;if(rows){proto.style.gridTemplateRows=rows.map(r=>r[1]+'px').join(' ');[...proto.children].forEach((e,i)=>e.style.gridRow=i+1)}
  const part=(q,a,b)=>{if(!rows)return q.cloneNode(true);const c=q.cloneNode(false);rows.forEach(([t,h],i)=>{if(t<b&&t+h>a)c.append(q.children[i].cloneNode(true))});return c};
  const sh2=el=>{const u=document.createElement('i'),d=document.createElement('i');if(ph){u.className='du';el.append(u);return[u,null]}d.className='dn';el.append(u,d);return[u,d]};
  for(let i=0;i<N;i++){const h=B[i+1]-B[i],eh=h+(i<N-1?1.5:0),a=document.createElement('div');a.className='pf';a.style.cssText=`width:${W}px;height:${eh}px`;const c=part(proto,B[i]-2,B[i]+h+4);c.style.top=-B[i]+'px';a.append(c);
    const b=document.createElement('div');b.className='pb2';b.style.cssText=`width:${W}px;height:${eh}px;opacity:0`;if(i===N-1)b.classList.add('ls');if(!i)b.classList.add('fs');L.append(a,b);S.push({a,b,s:sh2(a),t:sh2(b),h,on:1})}
  const n=N,P=Math.max(1900,H*4),cx=W/2,cy=H*.3;let back=null;host.append(clip,L);host.classList.add('pe');
  const prj=(x,y,z)=>{const k=P/(P-z);return[cx+(x-cx)*k,cy+(y-cy)*k]};
  const fa=t=>Math.sin(Math.min(t,PI/2))*.17,ba=t=>.21*(1-sm((t-1.5)/1.55))+.07*sm((t-3.2)/1.1);
  /** p anındaki bütün şeritler: M dizey, k 1 ön 2 arka 0 yok, a/b üst ve alt kenar koyuluğu */
  const geo=p=>{p=cl(p);const bump=Math.sin(PI*Math.min(1,p*1.25))*Math.min(.02,.018*W/H),A=curve(cl(p-bump),V),C=curve(cl(p+bump),V),R=[];
    let pl=prj(0,0,0),pr=prj(W,0,0),ml=0,mr=0,was=0;
    for(let i=0;i<n;i++){let l=prj(0,A[i+1][0]*H,A[i+1][1]*H),r=prj(W,C[i+1][0]*H,C[i+1][1]*H);
      const dl=l[1]-pl[1],dr=r[1]-pr[1],front=dl+dr>0,l0=l,r0=r,mx=dl*dr<0;/* kıvrımın dış çizgisi: arka yüzün ilk şeridi ön yüzü tam örtsün */if(!front&&!mx&&was){pl=[pl[0],Math.max(pl[1],ml)];pr=[pr[0],Math.max(pr[1],mr)]}was=front||mx;if(mx){if(front===dl<0)l=[l[0],pl[1]+(front?.6:-.6)];else r=[r[0],pr[1]+(front?.6:-.6)]}
      const M=quad(W,S[i].h,pl[0],pl[1],pr[0],pr[1],r[0],r[1],l[0],l[1]),t0=(A[i][2]+C[i][2])/2,t1=(A[i+1][2]+C[i+1][2])/2,k=M?front&&!mx?1:2:0,g=k===1?fa:ba;const ka=g(t0),kb=g(t1);R.push({M,k,a:ka,b:kb,c:(ka+kb)/2});
      ml=Math.max(ml,l[1]);mr=Math.max(mr,r[1]);pl=l0;pr=r0}
    const my=Math.max(ml,mr),o=Math.sin(PI*cl(p*1.35));
    // altta kalan sayfaya düşen gölge, kıvrımı izler
    return{R,bk:p>.5&&my<3,op:p>.96?(1-p)/.04:1,so:o>.01&&my>2?o:0,sm:`translate3d(0,${((ml+mr)/2-14).toFixed(1)}px,0) skewY(${Math.atan((mr-ml)/W).toFixed(4)}rad)`}};
  const zi=bk=>{if(bk!==back){back=bk;L.style.zIndex=bk?0:20+z}};
  const set=p=>{const G=geo(p);G.R.forEach((g,i)=>{const s=S[i];if(g.k!==s.on){s.a.style.opacity=g.k===1?1:0;s.b.style.opacity=g.k===2?1:0;s.on=g.k}if(!g.k)return;(g.k===1?s.a:s.b).style.transform=g.M;const[u,d]=g.k===1?s.s:s.t;if(d){u.style.opacity=g.a.toFixed(3);d.style.opacity=g.b.toFixed(3)}else u.style.opacity=g.c.toFixed(3)});
    zi(G.bk);L.style.opacity=G.op.toFixed(2);shd.style.opacity=G.so.toFixed(3);shd.style.transform=G.sm};
  // Bütün yol baştan hesaplanır, oynatmayı ekran kartı yapar: sayfada başka iş olsa da kâğıt takılmaz
  const play=(a,b,D,E)=>{const K=Math.max(24,Math.round(D/(ph?11.12:8.34)))/* telefonda 90, bilgisayarda 120 Hz ekrana yeter */,Q=Array.from({length:K+1},(_,i)=>geo(a+(b-a)*E(i/K))),o={duration:D,fill:'both'},an=[],go=(e,k)=>an.push(e.animate(k,o)),r3=x=>Math.round(x*1e3)/1e3,az=T=>T.filter((_,j)=>j%6===0||j===K);
    S.forEach((s,i)=>{for(const k of[1,2]){const e=k===1?s.a:s.b,U=Q.map(q=>q.R[i]),f=U.findIndex(g=>g.k===k);if(f<0){e.style.opacity=0;continue}let m=U[f];const T=U.map(g=>m=g.k===k?g:m);
        /* dizeyler ara değer almaz (kıvrımda bozulur); her kare hazır, değişmeyen kareler atlanır */const mk=[];T.forEach((g,j)=>{if(!j||j===K||g.M!==mk.at(-1).transform)mk.push({transform:g.M,offset:j/K,easing:'step-end'})});go(e,mk);
        const on=[];U.forEach((g,j)=>{const v=g.k===k?1:0;if(!j)on.push({opacity:v,offset:0});else if(v!==on.at(-1).opacity)on.push({opacity:1-v,offset:j/K},{opacity:v,offset:j/K})});on.push({opacity:on.at(-1).opacity,offset:1});go(e,on);
        const[u,d]=k===1?s.s:s.t;(d?[[u,'a'],[d,'b']]:[[u,'c']]).forEach(([x,y])=>{if(T.some(g=>g[y]>.004))go(x,az(T).map((g,i,q)=>({opacity:r3(g[y]),offset:Math.min(1,i*6/K)})));else x.style.opacity=0})}});
    go(shd,{transform:Q.map(q=>q.sm)});go(shd,az(Q).map((q,i)=>({opacity:r3(q.so),offset:Math.min(1,i*6/K)})));if(Q.some(q=>q.op<1))go(L,{opacity:Q.map(q=>r3(q.op))});
    const zz=q=>q.bk?0:20+z,j=Q.findIndex(q=>q.bk!==Q[0].bk);zi(Q[0].bk);if(j>0)go(L,[{zIndex:zz(Q[0]),offset:0,easing:'step-end'},{zIndex:zz(Q[j]),offset:j/K,easing:'step-end'},{zIndex:zz(Q[j]),offset:1}]);return{an,done:an[0].finished}};
  set(z<0?1:0);
  return{L,set,play,end(){clip.remove();L.remove();if(!host.querySelector(':scope>.peel'))host.classList.remove('pe')}}}
/** hemen kıpırdar, orta hızda döner, yumuşak iner */
const ease=k=>{k=cl(k);return .62*(.5-.5*Math.cos(PI*k))+.38*(1-(1-k)*(1-k))};
const run=[];
/** Çevirme. `old`: şu an görünen sayfanın öğesi (host dışına alınmış olabilir), `cur`: yerine geçen sayfa. dir>0 eski sayfa kalkar, dir<0 yeni sayfa arkadan gelip kapanır. */
export function turn(host,old,cur,dir,{ms=780,p=0,done,sheet:sh}={}){if(calm()||document.visibilityState!=='visible'){sh?.end();done?.();return}
  while(run.length>=(innerWidth<820?1:2))run[0].fin();const k=++seq%60;let cover;
  if(!sh){const from=dir>0?old:cur;let tmp;if(!from.isConnected){tmp=1;from.classList.add('gho');host.append(from)}sh=sheet3(host,from,{z:dir>0?120-k:120+2*k});if(tmp)from.remove();
    if(dir<0){cover=old;cover.classList.add('gho','pcov');cover.style.zIndex=10+k;cover.inert=true;if(!cover.isConnected)host.append(cover);p=p||0}}
  const a=dir>0?p:1-p,b=dir>0?1:0,D=ms*(1-p*.55);let dead=0;sh.set(a);
  const o={fin(){if(dead)return;dead=1;motion.an.forEach(a=>a.cancel());sh.end();cover?.remove();const i=run.indexOf(o);if(i>=0)run.splice(i,1);done?.()}};run.push(o);
  const motion=sh.play(a,b,D,p?x=>1-Math.pow(1-cl(x),2.4):ease);
  motion.done.then(o.fin,o.fin);return o}
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const o of [...run])o.fin()});
/** Rakamlar tek tek yuvarlanarak değişir */
export function roll(el,a,b,wait=0){a=String(a);b=String(b);if(!el||a===b||calm()||document.visibilityState!=='visible')return;const n=Math.max(a.length,b.length),x=a.padStart(n),y=b.padStart(n);let k=0;
  el.setAttribute('aria-label',b);el.style.setProperty('--w',wait+'ms');el.innerHTML=[...y].map((c,i)=>{const o=x[i];if(o===c)return c===' '?' ':`<span class="rl">${c}</span>`;return `<span class="rl ch" aria-hidden="true" style="--k:${k++}"><b>${c===' '?'':c}</b><i>${o===' '?'':o}</i></span>`}).join('');
  el._roll=b;setTimeout(()=>{if(el._roll===b&&el.isConnected){el.textContent=b;el.removeAttribute('aria-label')}},620+wait+k*45)}
