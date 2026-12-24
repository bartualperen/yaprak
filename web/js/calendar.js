import {$,$$,esc,ic,logo,color,AY,AYK,GUN,GUNK,pd,ds,today,addD,addM,diff,dow,dim,wkStart,weekNo,fmt,rel,left,money,t2m,m2t} from './util.js';
import {S,A,render,menu,toast,sheet} from './ui.js';
import {days,evColor,hol,isRed,moon,moonSvg,hijri,halk,doy,dayRec,payAmt} from './when.js';
import {db,get,patch,put,conf,setConf,all} from './store.js';
const first=()=>conf('first',1);
export const small=()=>innerWidth<820;
const col=x=>color(x.k==='pay'?(x.r.color||'#495057'):x.k==='task'?(x.r.color||'#0b8a8f'):x.k==='ext'?x.r.color:evColor(x.r));
export const itemAttr=x=>`data-a="open" data-k="${x.k}" data-id="${esc(x.r.id)}" data-s="${x.s}"`;
const stick=x=>x.r.sticker?`<em class="st">${esc(x.r.sticker)}</em>`:'';
// ---- takvim yaprağı
export function leafHtml(d){const D=pd(d),h=hol(d),m=moon(d),r=dayRec(d),red=isRed(d);
  return `<div class="leaf ${red?'red':''}"><div class="lt"><b>${AY[D.getMonth()]}</b><b>${D.getFullYear()}</b></div>
  <div class="ln">${D.getDate()}${r?.sticker?`<em>${esc(r.sticker)}</em>`:''}</div><div class="lg">${GUN[D.getDay()]}</div>
  <div class="lh">${h.length?esc(h.map(x=>x[0]).join(' · ')):`${doy(d)}. gün, ${weekNo(d)}. hafta`}</div>
  <div class="lf"><span>${esc(hijri(d))}</span><span class="mo">${moonSvg(d)}${m.name}</span><span>${halk(d)}</span></div></div>`}
export const leafBox=(d,c='')=>`<div class="pad ${c}" data-leaf="${d}" tabindex="0" role="group" aria-label="Takvim yaprağı, ${fmt(d,'gy')}. Çevirmek için ok tuşları."><i class="hang"></i><div class="under">${leafHtml(d)}</div><div class="top">${leafHtml(d)}</div></div>`;
// Kâğıt kıvrılması: iç içe şeritler, her biri bir öncekine göre biraz daha dönük
const N=9;let flipping=false;
function strips(html){let s='';for(let i=N-1;i>=0;i--)s=`<div class="sp" style="--i:${i}"><div class="fr"><div class="in">${html}</div></div><div class="bk"></div>${s}</div>`;return `<div class="curl">${s}</div>`}
function pose(el,p){// p:0..1
  const tot=p*200,lag=Math.sin(Math.min(1,p)*Math.PI)*95;
  el.forEach((s,i)=>{const a=i===0?Math.max(0,tot-lag):lag/(N-1);s.style.transform=`rotateX(${a.toFixed(2)}deg)`;const m=Math.sin(Math.min(1,p)*Math.PI)*.3;s.style.setProperty('--s0',(m*i/N).toFixed(3));s.style.setProperty('--s1',(m*(i+1)/N).toFixed(3))})}
export function flip(pad,dir,{p=0,done}={}){
  if(flipping&&!p)return;flipping=true;const d=pad.dataset.leaf,to=addD(d,dir);
  const top=$('.top',pad),und=$('.under',pad);
  if(!$('.curl',pad)){und.innerHTML=leafHtml(dir>0?to:d);top.innerHTML=strips(leafHtml(dir>0?d:to));}
  const el=$$('.sp',top),t0=performance.now(),D=matchMedia('(prefers-reduced-motion:reduce)').matches?1:620*(1-p*.6);
  const from=dir>0?p:1-p,end=dir>0?1:0;pose(el,from);
  const step=t=>{let k=Math.min(1,Math.max(0,(t-t0)/D));k=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;pose(el,from+(end-from)*k);
    if(k<1&&pad.isConnected)requestAnimationFrame(step);else{flipping=false;pad.dataset.leaf=to;und.innerHTML=top.innerHTML=leafHtml(to);done?.(to)}};requestAnimationFrame(step)}
export function wireLeaf(pad,onDay){let sy=0,p=0,dir=0,on=false,id;
  const H=()=>pad.clientHeight*.9;
  pad.addEventListener('pointerdown',e=>{if(flipping||e.button)return;on=true;sy=e.clientY;p=0;dir=0;id=e.pointerId});
  pad.addEventListener('pointermove',e=>{if(!on)return;const dy=e.clientY-sy;if(!dir){if(Math.abs(dy)<7)return;dir=dy<0?1:-1;pad.setPointerCapture(id);const d=pad.dataset.leaf,to=addD(d,dir);$('.under',pad).innerHTML=leafHtml(dir>0?to:d);$('.top',pad).innerHTML=strips(leafHtml(dir>0?d:to))}
    p=Math.max(0,Math.min(.96,(dir>0?-dy:dy)/H()));pose($$('.sp',pad),dir>0?p:1-p)});
  const up=()=>{if(!on)return;on=false;if(!dir)return;if(p>.16)flip(pad,dir,{p,done:onDay});else{const d=pad.dataset.leaf;$('.under',pad).innerHTML=$('.top',pad).innerHTML=leafHtml(d)}};
  pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
  let wt=0;pad.addEventListener('wheel',e=>{e.preventDefault();const n=Date.now();if(n-wt<260||Math.abs(e.deltaY)<8)return;wt=n;flip(pad,e.deltaY>0?1:-1,{done:onDay})},{passive:false});
  pad.addEventListener('keydown',e=>{const k={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(k){e.preventDefault();e.stopPropagation();flip(pad,k,{done:onDay})}})}
// ---- satır
export function row(x,o={}){const r=x.r,p=x.k==='pay',dn=x.done;let sub=[];
  if(p){sub.push({card:'Kredi kartı',sub:'Abonelik',bill:'Fatura',loan:'Taksit'}[r.kind]||'Ödeme');const a=payAmt(r,x.s);if(dn)sub.push('ödendi')}
  else if(x.k==='habit'){}
  else{if(x.len)sub.push(`${x.i+1}/${x.len+1}. gün`);if(r.start&&!r.allDay)sub.push(r.start+(r.stop?'–'+r.stop:''));else if(x.k==='task'&&r.time)sub.push(r.time);else if(x.k==='event'||x.k==='ext')sub.push('Tüm gün');if(r.loc)sub.push(esc(r.loc));if(r.items?.length)sub.push(`${r.items.filter(i=>i.d).length}/${r.items.length} madde`);if(x.k==='ext')sub.push(esc(r.src||'Telefon'))}
  if(r.rep?.f)sub.push(ic('repeat','xs'));
  const lead=p?logo(r.logo,r.title,r.color):x.k==='task'?`<button class="ck ${dn?'on':''}" data-a="tick" data-id="${esc(r.id)}" data-s="${x.s}" aria-label="${dn?'Geri al':'Tamamla'}: ${esc(r.title)}" ${x.later?'disabled':''}>${ic('check')}</button>`:`<i class="bar" style="background:${col(x)}"></i>`;
  return `<div class="row ${dn?'done':''}">${lead}<button class="rb" ${itemAttr(x)}><b>${stick(x)}${esc(r.title||'Adsız')}</b><small>${(o.date?[rel(x.s)]:[]).concat(sub).join(' · ')}</small></button>${p?`<span class="am">${money(payAmt(r,x.s),r.cur)}</span>`:''}${r.star?ic('star','gold'):''}</div>`}
export function dayList(d,{head=true}={}){const L=days(d,d)[d]||[],h=hol(d),r=dayRec(d),hb=all('habit').filter(x=>!x.wd?.length||x.wd.includes(dow(d)));
  return `<div class="dl">${head?`<div class="dh"><div><h3>${rel(d)}</h3><small>${fmt(d,'g')}</small></div><button class="ib" data-a="dayrec" data-d="${d}" aria-label="Günün notu ve çıkartması" title="Günün notu ve çıkartması">${r?.sticker?`<em class="st">${esc(r.sticker)}</em>`:ic('smile')}</button><button class="ib" data-a="newat" data-d="${d}" aria-label="Bu güne ekle">${ic('plus')}</button></div>`:''}
  ${h.map(x=>`<p class="hol ${x[1]===1?'r':''}">${esc(x[0])}${x[1]===.5?', yarım gün':''}</p>`).join('')}
  ${r?.text?`<button class="dn" data-a="dayrec" data-d="${d}">${esc(r.text)}</button>`:''}
  ${L.length?L.map(x=>row(x)).join(''):`<p class="empty">Bu gün boş.</p>`}
  ${all('note').filter(n=>n.date===d).map(n=>`<div class="row"><span class="ni">${ic('notebook-pen')}</span><button class="rb" data-a="note" data-id="${n.id}"><b>${esc(n.lock?'Kilitli not':n.title||'Adsız not')}</b><small>Not</small></button></div>`).join('')}
  ${hb.length&&d<=today()?`<div class="hbs">${hb.map(x=>`<button class="hb ${x.log?.[d]?'on':''}" style="--c:${color(x.color)}" data-a="habit" data-id="${x.id}" data-d="${d}" aria-pressed="${!!x.log?.[d]}">${x.log?.[d]?ic('check'):''}${esc(x.title)}</button>`).join('')}</div>`:''}</div>`}
// ---- ay
function monthRange(c){const f=c.slice(0,8)+'01',s=wkStart(f,first());return [s,addD(s,41)]}
export function monthGrid(c){const [s,e]=monthRange(c),D=days(s,e),M=c.slice(0,7),wn=conf('weekNo',false);let rows=6;if(addD(s,35).slice(0,7)!==M)rows=5;if(addD(s,28).slice(0,7)!==M)rows=4;
  let h=`<div class="mg ${wn?'wn':''}" style="--r:${rows}"><div class="wd">${wn?'<span></span>':''}${[0,1,2,3,4,5,6].map(i=>{const w=(first()+i)%7;return `<span class="${w===0?'r':w===6?'s':''}">${small()?GUNK[w]:GUN[w]}</span>`}).join('')}</div>`;
  for(let w=0;w<rows;w++){const ws=addD(s,w*7);
    // çok günlü öğeler için şerit hesabı
    const lanes=[],place={};for(let i=0;i<7;i++){const d=addD(ws,i);for(const x of D[d]||[]){if(!x.len)continue;const key=x.r.id+x.s;if(place[key]!=null)continue;const n=Math.min(7-i,x.len-x.i+1);let l=0;while(lanes[l]&&lanes[l].slice(i,i+n).some(Boolean))l++;(lanes[l]||=Array(7).fill(0));for(let j=i;j<i+n;j++)lanes[l][j]={x,first:j===i,n,cont:x.i>0};place[key]=l}}
    h+=`<div class="wk">${wn?`<span class="wnn">${weekNo(ws)}</span>`:''}`;
    for(let i=0;i<7;i++){const d=addD(ws,i),L=(D[d]||[]).filter(x=>!x.len),hd=hol(d),r=dayRec(d),out=d.slice(0,7)!==M;const it=[];
      let ml=0;lanes.forEach((l,j)=>{if(l[i])ml=j+1});
      for(let j=0;j<ml;j++){const q=lanes[j][i];it.push(!q?'<span class="pl gap"></span>':q.first?`<button class="pl span ${q.cont?'cont':''}" ${itemAttr(q.x)} draggable="${q.x.k==='event'}" style="--c:${col(q.x)};--n:${q.n}">${stick(q.x)}${esc(q.x.r.title)}</button>`:'<span class="pl gap"></span>')}
      hd.filter(x=>x[1]>0).forEach(x=>it.push(`<span class="pl hd ${x[1]===1?'r':''}">${esc(x[0])}</span>`));
      L.forEach(x=>it.push(x.k==='pay'?`<button class="pl pay ${x.done?'done':''}" ${itemAttr(x)}>${logo(x.r.logo,x.r.title,x.r.color)}<span>${esc(x.r.title)}</span><i>${money(payAmt(x.r,x.s),x.r.cur)}</i></button>`:
        x.k==='task'?`<button class="pl tk ${x.done?'done':''}" ${itemAttr(x)} draggable="true" style="--c:${col(x)}"><i class="rd"></i><span>${esc(x.r.title)}</span></button>`:
        `<button class="pl ${x.r.allDay?'full':'tm'}" ${itemAttr(x)} draggable="${x.k==='event'}" style="--c:${col(x)}">${stick(x)}${x.t&&!small()?`<i>${x.t}</i>`:''}<span>${esc(x.r.title)}</span></button>`));
      h+=`<div class="dc ${out?'out':''} ${d===today()?'td':''} ${d===S.sel?'sel':''} ${isRed(d)?'r':dow(d)===6?'s':''}" data-d="${d}" data-a="day" tabindex="${d===S.sel?0:-1}" role="button" aria-label="${fmt(d,'g')}${L.length?`, ${L.length} kayıt`:''}"><div class="dt"><span class="nn">${pd(d).getDate()}</span>${r?.sticker?`<em class="st">${esc(r.sticker)}</em>`:''}${r?.text?'<i class="dot"></i>':''}</div><div class="its">${it.join('')}</div></div>`}
    h+='</div>'}
  return h+'</div>'}
// taşanları "+3" olarak göster
const ro=new ResizeObserver(e=>{for(const x of e)if(x.target.isConnected)fit0(x.target);else ro.unobserve(x.target)});
export function fit(root){fit0(root);const g=$('.mg',root)||root;if(g?.nodeType===1)ro.observe(g)}
function fit0(root){$$('.dc',root).forEach(c=>{const b=$('.its',c),H=b.clientHeight;if(!H)return;$$('.more',b).forEach(m=>m.remove());const k=[...b.children];k.forEach(e=>e.hidden=false);const h=k[0]?.offsetHeight+2||20,max=Math.max(1,Math.floor((H+2)/h));if(k.length>max){const show=Math.max(0,max-1);k.slice(show).forEach(e=>e.hidden=true);const n=k.slice(show).filter(e=>!e.classList.contains('gap')).length;if(n)b.insertAdjacentHTML('beforeend',`<span class="more">+${n}</span>`)}})}
// ---- hafta / gün
const HH=52;
function timeGrid(ds0){const D=days(ds0[0],ds0.at(-1));
  const cols=ds0.map(d=>{const L=(D[d]||[]).filter(x=>x.t&&x.k!=='pay').map(x=>{const a=t2m(x.t);const b=x.r.stop&&!x.len?Math.max(a+20,t2m(x.r.stop)):x.len?1440:a+(x.k==='task'?30:60);return{x,a,b:Math.min(1440,b)}}).sort((p,q)=>p.a-q.a||q.b-p.b);
    let grp=[],end=0;const done=g=>g.forEach(o=>o.n=Math.max(...g.map(q=>q.c))+1);
    for(const o of L){if(o.a>=end&&grp.length){done(grp);grp=[]}let c=0;while(grp.some(q=>q.c===c&&q.b>o.a))c++;o.c=c;grp.push(o);end=Math.max(grp.length>1?end:0,o.b)}done(grp);
    return `<div class="tc ${d===today()?'td':''}" data-d="${d}">${L.map(o=>`<button class="ev ${o.b-o.a<45?'sh':''} ${o.x.k==='task'?'tk':''} ${o.x.done?'done':''}" ${itemAttr(o.x)} style="--c:${col(o.x)};top:${o.a/60*HH}px;height:${(o.b-o.a)/60*HH-2}px;left:${o.c/o.n*100}%;width:calc(${100/o.n}% - 3px)"><b>${stick(o.x)}${esc(o.x.r.title)}</b><small>${o.x.t}${o.x.r.stop?'–'+o.x.r.stop:''}</small></button>`).join('')}${d===today()?`<i class="now" style="top:${(new Date().getHours()*60+new Date().getMinutes())/60*HH}px"></i>`:''}</div>`});
  const ad=ds0.map(d=>`<div class="ad">${hol(d).filter(x=>x[1]>0).map(x=>`<span class="pl hd ${x[1]===1?'r':''}">${esc(x[0])}</span>`).join('')}${(D[d]||[]).filter(x=>!x.t||x.k==='pay').map(x=>`<button class="pl ${x.k==='pay'?'pay':'full'} ${x.done?'done':''}" ${itemAttr(x)} style="--c:${col(x)}">${x.k==='pay'?logo(x.r.logo,x.r.title,x.r.color):stick(x)}<span>${esc(x.r.title)}</span></button>`).join('')}</div>`);
  return `<div class="tg2" style="--n:${ds0.length}"><div class="th"><span></span>${ds0.map(d=>`<button data-a="goday" data-d="${d}" class="${d===today()?'td':''} ${isRed(d)?'r':''}"><small>${GUNK[dow(d)]}</small><b>${pd(d).getDate()}</b></button>`).join('')}</div><div class="ta"><span>Tüm gün</span>${ad.join('')}</div><div class="ts"><div class="tb" style="height:${24*HH}px"><div class="hrs">${Array.from({length:23},(_,i)=>`<span style="top:${(i+1)*HH}px">${String(i+1).padStart(2,'0')}:00</span>`).join('')}</div>${cols.join('')}</div></div></div>`}
function year(y){const D=days(y+'-01-01',y+'-12-31');return `<div class="yg">${AY.map((n,m)=>{const f=`${y}-${String(m+1).padStart(2,'0')}-01`,s=wkStart(f,first());let c='';for(let i=0;i<42;i++){const d=addD(s,i);if(i>=35&&d.slice(0,7)!==f.slice(0,7))break;c+=d.slice(0,7)===f.slice(0,7)?`<button data-a="goday" data-d="${d}" class="${d===today()?'td':''} ${isRed(d)?'r':''} ${D[d]?'has':''}" aria-label="${fmt(d)}">${pd(d).getDate()}</button>`:'<span></span>'}
  return `<section><h3><button data-a="gomonth" data-d="${f}">${n}</button></h3><div class="ym">${[0,1,2,3,4,5,6].map(i=>`<small>${GUNK[(first()+i)%7][0]}</small>`).join('')}${c}</div></section>`}).join('')}</div>`}
function agenda(){const a=S.sel,b=addD(a,90),D=days(a,b);const L=Object.keys(D).concat(Array.from({length:91},(_,i)=>addD(a,i)).filter(d=>!D[d]&&hol(d).length)).sort();return `<div class="agl">${L.length?L.map(d=>`<section><button class="agd ${isRed(d)?'r':''} ${d===today()?'td':''}" data-a="goday" data-d="${d}"><b>${pd(d).getDate()}</b><small>${AYK[pd(d).getMonth()]}<br>${GUNK[dow(d)]}</small></button><div>${hol(d).map(h=>`<p class="hol ${h[1]===1?'r':''}">${esc(h[0])}</p>`).join('')}${(D[d]||[]).map(x=>row(x)).join('')}</div></section>`).join(''):'<p class="empty">Önümüzdeki 90 günde kayıt yok.</p>'}</div>`}
export const VIEWS=[['month','Ay'],['week','Hafta'],['day','Gün'],['year','Yıl'],['agenda','Ajanda'],['leaf','Yaprak']];
export function title(){const c=pd(S.cur);if(S.calv==='year')return String(c.getFullYear());if(S.calv==='day'||S.calv==='leaf')return small()?fmt(S.sel,'k')+' '+GUNK[dow(S.sel)]:fmt(S.sel,'yg');if(S.calv==='week'){const s=wkStart(S.sel,first()),e=addD(s,6);return s.slice(0,7)===e.slice(0,7)?`${pd(s).getDate()}–${fmt(e,small()?'k':'y')}`:`${fmt(s,'k')} – ${fmt(e,'k')}`}if(S.calv==='agenda')return 'Ajanda';return `${AY[c.getMonth()]} ${c.getFullYear()}`}
export function view(root){const sm=small(),side=!sm&&S.side&&S.calv!=='leaf';
  const v=S.calv,body=v==='month'?monthGrid(S.cur):v==='week'?timeGrid(Array.from({length:7},(_,i)=>addD(wkStart(S.sel,first()),i))):v==='day'?timeGrid([S.sel]):v==='year'?year(+S.cur.slice(0,4)):v==='agenda'?agenda():
   `<div class="lv">${leafBox(S.sel,'big')}<div class="lvs">${dayList(S.sel)}</div></div>`;
  root.innerHTML=`<div class="cal ${side?'side':''} v-${v}">${side?`<aside class="desk">${leafBox(S.sel)}<div class="dsk">${dayList(S.sel)}</div></aside>`:''}
  <div class="cm"><div class="cb">${sm?'':`<button class="ib" data-a="side" aria-pressed="${S.side}" title="Yaprağı göster / gizle" aria-label="Yaprağı göster veya gizle">${ic(S.side?'maximize-2':'panel-left')}</button>`}<h1><button data-a="jump">${esc(title())}${ic('chevron-down')}</button></h1><div class="nv"><button class="ib" data-a="step" data-n="-1" aria-label="Önceki">${ic('chevron-left')}</button><button class="btn sm" data-a="today">Bugün</button><button class="ib" data-a="step" data-n="1" aria-label="Sonraki">${ic('chevron-right')}</button></div>
  ${sm?`<button class="btn sm" data-a="calvmenu">${VIEWS.find(x=>x[0]===v)[1]}${ic('chevron-down')}</button>`:`<div class="seg vs">${VIEWS.map(([k,t])=>`<button data-a="calv" data-v="${k}" class="${k===v?'on':''}">${t}</button>`).join('')}</div><button class="ib" data-a="cals" aria-label="Takvimler" title="Takvimler">${ic('eye')}</button>`}</div>
  <div class="cv">${body}</div>${sm&&v==='month'?`<div class="mday">${dayList(S.sel)}</div>`:''}</div></div>`;
  $$('.pad',root).forEach(p=>wireLeaf(p,d=>{S.sel=d;S.cur=d;render()}));
  if(v==='month'){fit(root);wireMonth(root)}
  const ts=$('.ts',root);if(ts){ts.scrollTop=S.ts??HH*7.5;ts.onscroll=()=>S.ts=ts.scrollTop;wireTime(root)}}
export function step(n){const v=S.calv;if(v==='leaf'||(v==='day'&&0)){const p=$('.pad.big');if(p)return flip(p,n,{done:d=>{S.sel=S.cur=d;render()}})}
  if(v==='month'){S.cur=addM(S.cur.slice(0,8)+'01',n);S.sel=S.cur.slice(0,7)===today().slice(0,7)?today():S.cur}else if(v==='year'){S.cur=addM(S.cur,12*n);S.sel=S.cur}else{S.sel=addD(S.sel,n*(v==='week'?7:v==='agenda'?30:1));S.cur=S.sel}
  S.slide=n;render();const c=$('.cv>*');if(c&&!matchMedia('(prefers-reduced-motion:reduce)').matches)c.animate([{transform:`translateX(${n*46}px)`,opacity:.2},{transform:'none',opacity:1}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'})}
function wireMonth(root){const g=$('.cv',root);let x0,y0,t0,wt=0;
  g.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;t0=Date.now()},{passive:true});
  g.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-t0<700)step(dx<0?1:-1)},{passive:true});
  g.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const n=Date.now();if(n-wt<350||Math.abs(e.deltaY)<8)return;wt=n;step(e.deltaY>0?1:-1)},{passive:false});
  g.addEventListener('dragstart',e=>{const b=e.target.closest('[data-id]');if(b){e.dataTransfer.setData('text/plain',JSON.stringify([b.dataset.id,b.dataset.s]));e.dataTransfer.effectAllowed='move'}});
  g.addEventListener('dragover',e=>{const c=e.target.closest('.dc');if(c){e.preventDefault();$$('.dc.over',g).forEach(o=>o!==c&&o.classList.remove('over'));c.classList.add('over')}});
  g.addEventListener('drop',e=>{e.preventDefault();$$('.over',g).forEach(o=>o.classList.remove('over'));const c=e.target.closest('.dc');if(!c)return;try{const [id,s]=JSON.parse(e.dataTransfer.getData('text/plain'));A._move(id,s,c.dataset.d)}catch{}});
  g.addEventListener('dblclick',e=>{const c=e.target.closest('.dc');if(c&&!e.target.closest('.pl'))A.newat({dataset:{d:c.dataset.d}})});
  g.addEventListener('keydown',e=>{const c=e.target.closest('.dc');if(!c||e.target!==c)return;const k={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(k){e.preventDefault();e.stopPropagation();S.sel=S.cur=addD(c.dataset.d,k);render();$('.dc.sel')?.focus()}});
}
function wireTime(root){$$('.tc',root).forEach(c=>{let a=null,g=null;
  c.addEventListener('pointerdown',e=>{if(e.target!==c||e.button||e.pointerType==='touch')return;const y=e.offsetY;a=Math.floor(y/HH*2)*30;g=document.createElement('i');g.className='gh';c.append(g);c.setPointerCapture(e.pointerId);mv(e)});
  const mv=e=>{if(a==null)return;const r=c.getBoundingClientRect(),b=Math.max(a+30,Math.ceil((e.clientY-r.top)/HH*2)*30);g.b=b;g.style.cssText=`top:${a/60*HH}px;height:${(b-a)/60*HH}px`;g.textContent=m2t(a)+'–'+m2t(b)};
  c.addEventListener('pointermove',mv);c.addEventListener('pointerup',e=>{if(a==null)return;const b=g.b;g.remove();A.newat({dataset:{d:c.dataset.d,t:m2t(a),e:m2t(Math.max(b,a+30)>=1440?1439:b)}});a=null});
  c.addEventListener('click',e=>{if(e.target===c&&matchMedia('(pointer:coarse)').matches){const t=Math.floor(e.offsetY/HH*2)*30;A.newat({dataset:{d:c.dataset.d,t:m2t(t),e:m2t(t+60)}})}})})}
