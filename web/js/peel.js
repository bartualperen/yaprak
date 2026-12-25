// Kâğıt çevirme ve yuvarlanan rakamlar.
// Sayfa yatay şeritlere bölünür; her şeridin iki kenarı üç boyutta hesaplanıp ekrana izdüşürülür ve şerit tam o dörtgene oturtulur.
// Komşu şeritler aynı kenarı paylaştığı için arada boşluk kalmaz; sağ kenar biraz önden gittiği için kâğıt köşesinden kalkar.
import {calm} from './ui.js';
const PI=Math.PI,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>{x=cl(x);return x*x*(3-2*x)};
const W0=.46;
/** kenar çizgileri: her v için [y,z,açı], boy=1 */
function curve(q,n){const f=1-cl(q/.74)*(1+W0),ex=sm((q-.52)/.48)*1.5,o=[[0,0,0]];let y=0,z=0;const K=3;
  for(let i=0;i<n;i++){let t=0;for(let k=0;k<K;k++){const v=(i+(k+.5)/K)/n;t=PI*.965*sm((v-f)/W0)+ex*sm((q-.5)/.2+.4*v);y+=Math.cos(t)/n/K;z+=Math.sin(t)/n/K}o.push([y,z,t])}
  o[0][2]=o[1][2];return o}
// (0,0,w,h) dikdörtgenini dört köşeye götüren matrix3d
function quad(w,h,x0,y0,x1,y1,x2,y2,x3,y3){// sol üst, sağ üst, sağ alt, sol alt
  const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,D=dx1*dy2-dx2*dy1;if(Math.abs(D)<.5)return null;
  const g=(sx*dy2-dx2*sy)/D,k=(dx1*sy-sx*dy1)/D,F=x=>+x.toFixed(6);
  return `matrix3d(${F((x1-x0+g*x1)/w)},${F((y1-y0+g*y1)/w)},0,${(g/w).toFixed(9)},${F((x3-x0+k*x3)/h)},${F((y3-y0+k*y3)/h)},0,${(k/h).toFixed(9)},0,0,1,0,${F(x0)},${F(y0)},0,1)`}
let seq=0;
/** host içindeki `src` öğesinin (ya da kopyasının) üstüne çevrilebilir bir kâğıt koyar. set(p): 0 düz, 1 arkaya dönmüş. */
export function sheet3(host,src,{z=0}={}){const W=src.offsetWidth,H=src.offsetHeight,ox=src.offsetLeft,oy=src.offsetTop,N=H>560?22:18;
  const L=document.createElement('div');L.className='peel';L.setAttribute('aria-hidden','true');L.inert=true;L.style.cssText=`left:${ox}px;top:${oy}px;width:${W}px;height:${H}px;z-index:${20+z}`;
  const clip=document.createElement('div');clip.className='pclip';clip.style.zIndex=19+z;clip.style.cssText+=`;left:${ox}px;top:${oy}px;width:${W}px;height:${H}px`;const shd=document.createElement('i');clip.append(shd);
  const S=[],hs=Math.ceil(H/N),proto=src.cloneNode(true);proto.removeAttribute('id');proto.classList.remove('gho');proto.style.cssText=`position:absolute;left:0;width:${W}px;height:${H}px;margin:0;inset-inline-end:auto;transform:none`;
  // her şeride yalnız kendi satırları kopyalanır; büyük ay görünümünde kopya sayısını beşte bire indirir
  const y0=src.getBoundingClientRect().top,rows=src.matches('.mg')?[...src.children].map(e=>{const b=e.getBoundingClientRect();return[b.top-y0,b.height]}):null;if(rows){proto.style.gridTemplateRows=rows.map(r=>r[1]+'px').join(' ');[...proto.children].forEach((e,i)=>e.style.gridRow=i+1)}
  const part=(q,a,b)=>{if(!rows)return q.cloneNode(true);const c=q.cloneNode(false);rows.forEach(([t,h],i)=>{if(t<b&&t+h>a)c.append(q.children[i].cloneNode(true))});return c};
  for(let i=0;i<N;i++){const h=Math.min(hs,H-i*hs);if(h<=0)break;const a=document.createElement('div');a.className='pf';a.style.cssText=`width:${W}px;height:${h+(i*hs+hs<H?1.5:0)}px`;const c=part(proto,i*hs-2,i*hs+h+4);c.style.top=-i*hs+'px';const s=document.createElement('i');a.append(c,s);
    const b=document.createElement('div');b.className='pb2';b.style.cssText=`width:${W}px;height:${h+(i*hs+hs<H?1.5:0)}px`;if(i*hs+hs>=H)b.classList.add('ls');if(!i)b.classList.add('fs');b.style.display='none';L.append(a,b);S.push({a,b,s,h,v:i*hs/H,on:1})}
  const n=S.length,P=Math.max(1900,H*4),cx=W/2,cy=H*.3;let back=null;host.append(clip,L);host.classList.add('pe');
  const prj=(x,y,z)=>{const k=P/(P-z);return[cx+(x-cx)*k,cy+(y-cy)*k]};
  const set=p=>{p=cl(p);const bump=Math.sin(PI*Math.min(1,p*1.25))*Math.min(.02,.018*W/H);const A=curve(cl(p-bump),n),B=curve(cl(p+bump),n);
    let pl=prj(0,0,0),pr=prj(W,0,0),my=0,ml=0,mr=0,was=0;
    for(let i=0;i<n;i++){const s=S[i];let l=prj(0,A[i+1][0]*H,A[i+1][1]*H),r=prj(W,B[i+1][0]*H,B[i+1][1]*H);
      const dl=l[1]-pl[1],dr=r[1]-pr[1],front=dl+dr>0,l0=l,r0=r,mx=dl*dr<0;/* kıvrımın dış çizgisi: arka yüzün ilk şeridi ön yüzü tam örtsün */if(!front&&!mx&&was){pl=[pl[0],Math.max(pl[1],ml)];pr=[pr[0],Math.max(pr[1],mr)]}was=front||mx;if(mx){if(front===dl<0)l=[l[0],pl[1]+(front?.6:-.6)];else r=[r[0],pr[1]+(front?.6:-.6)]}const M=quad(W,s.h,pl[0],pl[1],pr[0],pr[1],r[0],r[1],l[0],l[1]),t0=(A[i][2]+B[i][2])/2,t1=(A[i+1][2]+B[i+1][2])/2;
      const sh=M?front&&!mx?1:2:0;if(sh!==s.on){s.a.style.display=sh===1?'':'none';s.b.style.display=sh===2?'':'none';s.on=sh}
      if(sh===1){s.a.style.transform=M;const g=t=>(Math.sin(Math.min(t,PI/2))*.17).toFixed(3);s.s.style.setProperty('--a',g(t0));s.s.style.setProperty('--b',g(t1))}
      else if(sh===2){s.b.style.transform=M;const g=t=>(.21*(1-sm((t-1.5)/1.55))+.07*sm((t-3.2)/1.1)).toFixed(3);s.b.style.setProperty('--a',g(t0));s.b.style.setProperty('--b',g(t1))}
      ml=Math.max(ml,l[1]);mr=Math.max(mr,r[1]);pl=l0;pr=r0}
    my=Math.max(ml,mr);const bk=p>.5&&my<3;if(bk!==back){back=bk;L.style.zIndex=bk?0:20+z}
    L.style.opacity=p>.96?((1-p)/.04).toFixed(2):1;
    // altta kalan sayfaya düşen gölge, kıvrımı izler
    const o=Math.sin(PI*cl(p*1.35));shd.style.opacity=o>.01&&my>2?o.toFixed(3):0;shd.style.transform=`translate3d(0,${((ml+mr)/2-14).toFixed(1)}px,0) skewY(${Math.atan((mr-ml)/W).toFixed(4)}rad)`};
  set(z<0?1:0);
  return{L,set,end(){clip.remove();L.remove();if(!host.querySelector(':scope>.peel'))host.classList.remove('pe')}}}
const ease=k=>{// yavaş kalkar, ortada hızlanır, yumuşak iner
  k=cl(k);return k<.42?.5*Math.pow(k/.42,2.1):1-.5*Math.pow((1-k)/.58,2.3)};
const run=[];
/** Çevirme. `old`: şu an görünen sayfanın öğesi (host dışına alınmış olabilir), `cur`: yerine geçen sayfa. dir>0 eski sayfa kalkar, dir<0 yeni sayfa arkadan gelip kapanır. */
export function turn(host,old,cur,dir,{ms=760,p=0,done,sheet:sh}={}){if(calm()||document.visibilityState!=='visible'){sh?.end();done?.();return}
  while(run.length>2)run[0].fin();const k=++seq%60;let cover;
  if(!sh){const from=dir>0?old:cur;let tmp;if(!from.isConnected){tmp=1;from.classList.add('gho');host.append(from)}sh=sheet3(host,from,{z:dir>0?120-k:120+2*k});if(tmp)from.remove();
    if(dir<0){cover=old;cover.classList.add('gho','pcov');cover.style.zIndex=10+k;cover.inert=true;if(!cover.isConnected)host.append(cover);p=p||0}}
  const a=dir>0?p:1-p,b=dir>0?1:0,D=ms*(1-p*.55);let t0=0,dead=0;sh.set(a);
  const o={fin(){if(dead)return;dead=1;sh.end();cover?.remove();const i=run.indexOf(o);if(i>=0)run.splice(i,1);done?.()}};run.push(o);
  // ilk kare şeritlerin çizimiyle geçer; süre ondan sonra başlar, böylece başta atlama olmaz
  const E=p?x=>1-Math.pow(1-cl(x),2.4):ease;const f=t=>{if(dead)return;if(!sh.L.isConnected&&!host.isConnected)return o.fin();t0||=t;const x=(t-t0)/D;sh.set(a+(b-a)*E(x));x<1?requestAnimationFrame(f):o.fin()};requestAnimationFrame(()=>requestAnimationFrame(f));return o}
/** Rakamlar tek tek yuvarlanarak değişir */
export function roll(el,a,b,wait=0){a=String(a);b=String(b);if(!el||a===b||calm()||document.visibilityState!=='visible')return;const n=Math.max(a.length,b.length),x=a.padStart(n),y=b.padStart(n);let k=0;
  el.setAttribute('aria-label',b);el.style.setProperty('--w',wait+'ms');el.innerHTML=[...y].map((c,i)=>{const o=x[i];if(o===c)return c===' '?' ':`<span class="rl">${c}</span>`;return `<span class="rl ch" aria-hidden="true" style="--k:${k++}"><b>${c===' '?'':c}</b><i>${o===' '?'':o}</i></span>`}).join('');
  el._roll=b;setTimeout(()=>{if(el._roll===b&&el.isConnected){el.textContent=b;el.removeAttribute('aria-label')}},620+wait+k*45)}
