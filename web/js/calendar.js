import {calendarDays as days,visible,linkedRows} from './spaces.js';
import {$,$$,esc,ic,logo,color,AY,AYK,GUN,GUNK,hm,pd,ds,today,addD,addM,diff,dow,dim,wkStart,weekNo,fmt,rel,left,money,t2m,m2t} from './util.js';
import {dayHealth} from './saglik.js';
import {diaBlock,diaDay} from './gunluk.js';
import {dayExp} from './harcama.js';
import {S,A,render,menu,toast,sheet,calm} from './ui.js';
import {evColor,hol,isRed,moon,moonSvg,hijri,halk,doy,dayRec,medDue,payAmt} from './when.js';
import {turn,sheet3} from './peel.js';
import {db,get,patch,put,conf,setConf,all} from './store.js';
const first=()=>conf('first',1);
// innerWidth okumak, çizim ortasında bütün sayfanın yerleşimini baştan hesaplatır; genişlik yalnız değişince okunur
let vw=innerWidth;addEventListener('resize',()=>vw=innerWidth);
export const small=()=>vw<820;
const col=x=>color(x.k==='pay'?(x.r.color||'#495057'):x.k==='task'?(x.r.color||'#0b8a8f'):x.k==='ext'?x.r.color:evColor(x.r));
export const itemAttr=x=>`data-a="open" data-k="${x.k}" data-id="${esc(x.r.id)}" data-s="${x.s}"`;
const stick=x=>x.r.sticker?`<em class="st">${esc(x.r.sticker)}</em>`:'';
// ---- takvim yaprağı
export function leafHtml(d){const D=pd(d),h=hol(d),m=moon(d),r=dayRec(d),red=isRed(d);
  return `<div class="leaf ${red?'red':''}"><div class="lt"><b>${AY[D.getMonth()]}</b><b>${D.getFullYear()}</b></div>
  <div class="ln">${D.getDate()}${r?.sticker?`<em>${esc(r.sticker)}</em>`:''}</div><div class="lg">${GUN[D.getDay()]}</div>
  <div class="lh">${h.length?esc(h.map(x=>x[0]).join(' · ')):`${doy(d)}. gün, ${weekNo(d)}. hafta`}</div>
  <div class="lf"><span>${esc(hijri(d))}</span><span class="mo">${moonSvg(d)}<i>${m.name}</i></span><span>${halk(d)}</span></div></div>`}
export const leafBox=(d,c='')=>`<div class="pad ${c}" data-leaf="${d}" tabindex="0" role="group" aria-label="Takvim yaprağı, ${fmt(d,'gy')}. Çevirmek için ok tuşları."><div class="under">${leafHtml(d)}</div><i class="rings"></i></div>`;
const mkLeaf=d=>{const t=document.createElement('template');t.innerHTML=leafHtml(d);return t.content.firstElementChild};
export function flip(pad,dir,{done,to,ms}={}){const d=pad.dataset.leaf,u=$('.under',pad);to??=addD(d,dir);if(to===d)return;const o=u.firstElementChild,n=mkLeaf(to);pad.dataset.leaf=to;u.replaceChildren(n);
  turn(pad,o,n,dir,{ms,done(){if(pad.isConnected&&pad.dataset.leaf===to)done?.(to)}})}
export function wireLeaf(pad,onDay){let sy=0,p=0,dir=0,on=false,id,sh,d,to,o,settling,V=[];const big=pad.classList.contains('big'),u=$('.under',pad),H=()=>pad.clientHeight*1.15;
  pad.addEventListener('pointerdown',e=>{if(on||e.button)return;settling?.fin();settling=null;on=true;sy=e.clientY;p=0;dir=0;id=e.pointerId;V=[[e.timeStamp,sy]]});
  pad.addEventListener('pointermove',e=>{if(!on||e.pointerId!==id)return;V.push([e.timeStamp,e.clientY]);while(V.length>2&&e.timeStamp-V[0][0]>90)V.shift();const dy=e.clientY-sy;if(!dir){if(Math.abs(dy)<7)return;dir=dy<0?1:-1;sy=e.clientY;pad.setPointerCapture(id);d=pad.dataset.leaf;to=addD(d,dir);if(calm())return;o=u.firstElementChild;const n=mkLeaf(to);
      if(dir>0){u.replaceChildren(n);n.after(o);sh=sheet3(pad,o);o.remove()}else{o.after(n);sh=sheet3(pad,n,{z:-1});n.remove()}return}
    p=Math.max(0,Math.min(.97,(dir>0?-dy:dy)/H()));sh?.set(dir>0?p:1-p)});
  const up=e=>{if(!on||e.pointerId!==id)return;on=false;if(!dir)return;const[t0,y0]=V[0],[t1,y1]=V.at(-1),v=e.timeStamp-t1>70?0:-dir*(y1-y0)/Math.max(8,t1-t0),go=e.type==='pointerup'&&(p>.3&&v>-.2||v>.35&&p>.03),s=sh;sh=null;
    if(!s){if(go){pad.dataset.leaf=to;u.replaceChildren(mkLeaf(to));onDay(to)}return}
    if(go){
      pad.dataset.leaf=to;
      const target=to;
      if(big)onDay(target);
      settling=turn(pad,null,null,dir,{p:Math.max(p,.01),sheet:s,done(){
        if(!pad.isConnected||pad.dataset.leaf!==target)return;
        u.replaceChildren(mkLeaf(target));
        if(!big)onDay(target)
      }})
    }else settling=turn(pad,null,null,-dir,{p:Math.min(.99,1-p),sheet:s,ms:520,done(){
      if(pad.isConnected)u.replaceChildren(mkLeaf(pad.dataset.leaf))
    }})
  };
  pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
  let wt=0;pad.addEventListener('wheel',e=>{e.preventDefault();const n=Date.now();if(n-wt<260||Math.abs(e.deltaY)<8)return;wt=n;flip(pad,e.deltaY>0?1:-1,{done:onDay})},{passive:false});
  pad.addEventListener('keydown',e=>{const k={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(k){e.preventDefault();e.stopPropagation();flip(pad,k,{done:onDay})}})}
// ---- satır
export function row(x,o={}){const r=x.r,p=x.k==='pay',dn=x.done;let sub=[];
  if(p){sub.push({card:'Kredi kartı',sub:'Abonelik',bill:'Fatura',loan:'Taksit'}[r.kind]||'Ödeme');const a=payAmt(r,x.s);if(dn)sub.push('ödendi')}
  else if(x.k==='habit'){}
  else{if(x.len)sub.push(`${x.i+1}/${x.len+1}. gün`);if(r.start&&!r.allDay)sub.push(r.start+(r.stop?'–'+r.stop:''));else if(x.k==='task'&&r.time)sub.push(r.time);else if(x.k==='event'||x.k==='ext')sub.push('Tüm gün');if(x.k==='trip')sub.push('Seyahat');if(x.k==='exam')sub.push('Sınav');if(x.k==='study')sub.push(r.min+' dk çalışma');if(x.k==='doc')sub.push('Süresi bitiyor',...(r.owner?[esc(r.owner)]:[]));if(r.loc)sub.push(esc(r.loc));if(r.items?.length)sub.push(`${r.items.filter(i=>i.d).length}/${r.items.length} madde`);if(x.k==='ext')sub.push(esc(r.src||'Telefon'))}
  if(r.rep?.f)sub.push(ic('repeat','xs'));
  const lead=p?logo(r.logo,r.title,r.color):x.k==='task'?`<button class="ck ${dn?'on':''}" data-a="tick" data-id="${esc(r.id)}" data-s="${x.s}" aria-label="${dn?'Geri al':'Tamamla'}: ${esc(r.title)}" ${x.later?'disabled':''}>${ic('check')}</button>`:x.k==='study'?`<button class="ck ${dn?'on':''}" data-a="studytick" data-id="${esc(r.id)}" aria-label="${dn?'Geri al':'Çalıştım'}: ${esc(r.title)}">${ic('check')}</button>`:`<i class="bar" style="background:${col(x)}"></i>`;
  return `<div class="row ${dn?'done':''}">${lead}<button class="rb" ${itemAttr(x)}><b>${stick(x)}${esc(r.title||'Adsız')}</b><small>${(o.date?[rel(x.s)]:[]).concat(sub).join(' · ')}</small></button>${p?`<span class="am">${money(payAmt(r,x.s),r.cur)}</span>`:''}${r.star?ic('star','gold'):''}</div>`}
/** Önceki yıllarda aynı gün yazılanlar */
const past=d=>{let h='';for(let i=1;i<=10;i++){const o=addM(d,-12*i);if(o.slice(5)!==d.slice(5))continue;const r=dayRec(o),t=`<small>${i} yıl önce ${d===today()?'bugün':'aynı gün'}</small>`;if(r&&(r.text||r.sticker))h+=`<button class="dn old" data-a="dayrec" data-d="${o}">${t}${r.sticker?esc(r.sticker)+' ':''}${esc(r.text||'')}</button>`;
  for(const n of visible('note'))if(n.date===o&&!n.lock)h+=`<button class="dn old" data-a="note" data-id="${n.id}">${t}${esc(n.title||'Adsız not')}</button>`}return h};
// İlaçları yalnız takvimde birleştir. Alarm ve stok kayıtları Sağlık ile ortak.
function dailyItems(d,items=[]){
  const meds=medDue(d).map(({r,t,v})=>({k:'med',r,s:d,t,v,done:!!v}));
  return meds.length?[...items,...meds].sort((a,b)=>(b.len||0)-(a.len||0)||a.t.localeCompare(b.t)):items
}
function dailyRow(x){
  const {k,r,s,t,v,done}=x,med=k==='med';
  if(k==='lesson'||k==='study'&&!done){
    const lesson=k==='lesson';
    return row(x).replace('</div>',`<button class="btn sm" data-a="${lesson?'lessonRead':'studygo'}" data-id="${esc(r.id)}">${lesson?'Notları aç':'Odaklan'}</button></div>`)
  }
  if(!med&&k!=='pay')return row(x);
  const id=esc(r.id),title=esc(r.title||'Adsız');
  const sub=med?[t,r.dose,{tok:'tok karnına',ac:'aç karnına'}[r.food],v>1?hm(v)+' alındı':'']:
    [r.auto?'Otomatik ödeme':'Ödeme',money(payAmt(r,s),r.cur)];
  const label=med?(v<0?'Atlandı':done?'Alındı':'Aldım'):(done?'Ödendi':'Ödedim');
  const action=med?`data-a="med" data-d="${s}" data-t="${esc(t)}"`:`data-a="paid" data-s="${s}"`;
  return `<div class="row care">${med?`<span class="ni">${ic('pill')}</span>`:logo(r.logo,r.title,r.color)}
    <button class="rb" ${med?`data-a="editmed" data-id="${id}"`:itemAttr(x)}><b>${title}</b><small>${sub.filter(Boolean).map(esc).join(' · ')}</small></button>
    ${med&&s>today()&&!done?'<span class="dose">Planlı</span>':`<button class="btn sm ${done?'':'pri'}" ${action} data-id="${id}" aria-pressed="${done}" aria-label="${title} ${esc(t)} ${label}${done?', geri al':''}">${label}</button>`}</div>`
}
export function dayList(d,{head=true}={}){const L=dailyItems(d,days(d,d)[d]),health=dayHealth(d),exp=dayExp(d),notes=visible('note').filter(n=>n.date===d),h=hol(d),r=dayRec(d),hb=all('habit').filter(x=>!x.wd?.length||x.wd.includes(dow(d)));
  return `<div class="dl" data-date="${d}">${head?`<div class="dh"><div><h3>${rel(d)}</h3><small>${fmt(d,'g')}</small></div>${d>=today()?`<button class="ib" data-a="freeTime" data-d="${d}" aria-label="Boş zaman bul" title="Boş zaman bul">${ic('calendar-clock')}</button>`:''}<button class="ib" data-a="dayrec" data-d="${d}"  aria-label="Günün notu ve çıkartması" title="Günün notu ve çıkartması">${r?.sticker?`<em class="st">${esc(r.sticker)}</em>`:ic('smile')}</button><button class="ib" data-a="newat" data-d="${d}" aria-label="Bu güne ekle">${ic('plus')}</button></div>`:''}
  ${h.map(x=>`<p class="hol ${x[1]===1?'r':''}">${esc(x[0])}${x[1]===.5?', yarım gün':''}</p>`).join('')}
  ${r?.text?`<button class="dn" data-a="dayrec" data-d="${d}">${esc(r.text)}</button>`:''}
  ${L.map(x=>dailyRow(x)+linkedRows(x.r)).join('')}${health}${exp}
  ${L.length||health||exp||notes.length||r?.text||r?.sticker||h.length||diaDay(d).length||(hb.length&&d<=today())?'':'<p class="empty">Bu gün boş.</p>'}${past(d)}
  ${notes.map(n=>`<div class="row"><span class="ni">${ic('notebook-pen')}</span><button class="rb" data-a="note" data-id="${n.id}"><b>${esc(n.lock?'Kilitli not':n.title||'Adsız not')}</b><small>Not</small></button></div>`).join('')}
  ${hb.length&&d<=today()?`<div class="hbs">${hb.map(x=>`<button class="hb ${x.log?.[d]?'on':''}" style="--c:${color(x.color)}" data-a="habit" data-id="${x.id}" data-d="${d}" aria-pressed="${!!x.log?.[d]}">${x.log?.[d]?ic('check'):''}${esc(x.title)}</button>`).join('')}</div>`:''}${diaBlock(d)}</div>`}
// ---- ay
function monthRange(c){const f=c.slice(0,8)+'01',s=wkStart(f,first());return [s,addD(s,41)]}
// A narrow month uses a single row of dots. The day list always contains the full entries.
function dayMarks(d,items,holidays){
 const meds=medDue(d),dots=items.map(x=>[col(x),x.done]);
 if(meds.length)dots.push(['#149987',meds.every(x=>x.v)]);
 if(holidays.some(h=>h[1]>0))dots.push(['var(--red)',false]);
 if(!dots.length)return '';
 return `<span class="dayMarks" aria-hidden="true">${dots.slice(0,3).map(([c,done])=>`<i style="--marker:${c}" class="${done?'complete':''}"></i>`).join('')}${dots.length>3?'<b>+</b>':''}</span>`
}
function useDots(){
 const mode=document.documentElement.dataset.calendarItems;
 return mode==='dots'||mode!=='titles'&&small()
}
export function monthGrid(c){const dots=useDots();const [s,e]=monthRange(c),D=days(s,e),M=c.slice(0,7),wn=conf('weekNo',false);let rows=6;if(addD(s,35).slice(0,7)!==M)rows=5;if(addD(s,28).slice(0,7)!==M)rows=4;
  let h=`<div class="mg ${dots?'withDots':''} ${wn?'wn':''}" style="--r:${rows}"><div class="wd">${wn?'<span></span>':''}${[0,1,2,3,4,5,6].map(i=>{const w=(first()+i)%7;return `<span class="${w===0?'r':w===6?'s':''}">${innerWidth<1160?GUNK[w]:GUN[w]}</span>`}).join('')}</div>`;
  for(let w=0;w<rows;w++){const ws=addD(s,w*7);
    // çok günlü öğeler için şerit hesabı
    const lanes=[],place={};for(let i=0;!dots&&i<7;i++){const d=addD(ws,i);for(const x of D[d]||[]){if(!x.len)continue;const key=x.r.id+x.s;if(place[key]!=null)continue;const n=Math.min(7-i,x.len-x.i+1);let l=0;while(lanes[l]&&lanes[l].slice(i,i+n).some(Boolean))l++;(lanes[l]||=Array(7).fill(0));for(let j=i;j<i+n;j++)lanes[l][j]={x,first:j===i,n,cont:x.i>0};place[key]=l}}
    h+=`<div class="wk">${wn?`<span class="wnn">${weekNo(ws)}</span>`:''}`;
    for(let i=0;i<7;i++){const d=addD(ws,i),Q=(D[d]||[]).filter(x=>x.k!=='lesson'),L=Q.filter(x=>!x.len),hd=hol(d),r=dayRec(d),out=d.slice(0,7)!==M;const it=[];
      if(!dots){
      let ml=0;lanes.forEach((l,j)=>{if(l[i])ml=j+1});
      for(let j=0;j<ml;j++){const q=lanes[j][i];it.push(!q?'<span class="pl gap"></span>':q.first?`<button class="pl span ${q.cont?'cont':''}" ${itemAttr(q.x)} draggable="${q.x.k==='event'}" style="--c:${col(q.x)};--n:${q.n}">${stick(q.x)}${esc(q.x.r.title)}</button>`:'<span class="pl gap"></span>')}
      hd.filter(x=>x[1]>0).forEach(x=>it.push(`<span class="pl hd ${x[1]===1?'r':''}">${esc(x[0])}</span>`));
      L.forEach(x=>it.push(x.k==='pay'?`<button class="pl pay ${x.done?'done':''}" ${itemAttr(x)}>${logo(x.r.logo,x.r.title,x.r.color)}<span>${esc(x.r.title)}</span><i>${money(payAmt(x.r,x.s),x.r.cur)}</i></button>`:
        x.k==='task'?`<button class="pl tk ${x.done?'done':''}" ${itemAttr(x)} draggable="true" style="--c:${col(x)}"><i class="rd"></i><span>${esc(x.r.title)}</span></button>`:
        `<button class="pl ${x.r.allDay?'full':'tm'}" ${itemAttr(x)} draggable="${x.k==='event'}" style="--c:${col(x)}">${stick(x)}${x.t&&!small()?`<i>${x.t}</i>`:''}<span>${esc(x.r.title)}</span></button>`));
      }
      h+=`<div class="dc ${out?'out':''} ${d===today()?'td':''} ${d===S.sel?'sel':''} ${isRed(d)?'r':dow(d)===6?'s':''}" data-d="${d}" data-a="day" tabindex="${d===S.sel?0:-1}" role="button" aria-label="${fmt(d,'g')}${L.length?`, ${L.length} kayıt`:''}"><div class="dt"><span class="nn">${pd(d).getDate()}</span>${r?.sticker?`<em class="st">${esc(r.sticker)}</em>`:''}${r?.text?'<i class="dot"></i>':''}${diaDay(d).length?'<i class="dot dia" title="Günlük"></i>':''}</div>${dots?dayMarks(d,Q,hd):`<div class="its">${it.join('')}</div>`}</div>`}
    h+='</div>'}
  return h+'</div>'}
// taşanları "+3" olarak göster
// Gözlemci, izlemeye başlayınca da haber verir; boyu değişmemiş ızgara ikinci kez sığdırılmaz
const fs=new WeakMap(),dimOf=e=>e.offsetWidth+'x'+e.offsetHeight;
const ro=new ResizeObserver(e=>{for(const {target:t} of e){if(!t.isConnected){ro.unobserve(t);continue}const d=dimOf(t);if(fs.get(t)===d)continue;fs.set(t,d);keepFit(t,d);fit0(t)}});
// Aynı ekranda hücre ölçüleri değişmez: bir kez ölçülür, sonraki aylar ölçüm beklemeden sığdırılır. Tahmin tutmazsa gözlemci düzeltir
let vh=innerHeight;addEventListener('resize',()=>vh=innerHeight);
const fc=new Map(),fk=g=>{const h=document.documentElement.dataset;return[vw,vh,g.style.getPropertyValue('--r'),h.style,h.dens,h.size,h.rad,h.calendarSize,h.calendarItems,S.side].join()};
function keepFit(g,d){const b=$$('.dc .its',g).find(x=>x.children.length);if(fc.size>64)fc.clear();if(b&&b.clientHeight)fc.set(fk(g),{d,H:b.clientHeight,h:b.children[0].offsetHeight+2||20})}
export function fit(root){const g=$('.mg',root)||root;if(!g?.matches?.('.mg'))return fit0(root);const c=fc.get(fk(g));if(c){fs.set(g,c.d);fit0(root,c)}else{const d=dimOf(g);fs.set(g,d);keepFit(g,d);fit0(root)}ro.observe(g)}
// önce hepsini ölç, sonra yaz: her gün için ayrı yerleşim hesabı yapılmaz
function fit0(root,c){const L=$$('.dc .its',root),K=[];L.forEach(b=>{for(const e of [...b.children])if(e.className==='more')e.remove();else if(e.hidden)e.hidden=false});
  for(const b of L)if(b.children.length)K.push(c?[b,c.H,c.h]:[b,b.clientHeight,b.children[0].offsetHeight+2||20]);
  for(const [b,H,h] of K){
    if(!H)continue;
    const k=[...b.children],max=Math.max(1,Math.floor((H+2)/h));
    if(k.length<=max)continue;
    // The compact count only needs 10px. Keep the first title when both fit.
    const compact=H>=max*h+10,show=compact?max:max-1;
    let n=0;
    k.slice(show).forEach(e=>{e.hidden=true;if(!e.classList.contains('gap'))n++});
    if(n)b.insertAdjacentHTML('beforeend',`<span class="more"${compact?' data-compact':''}>+${n}</span>`)
  }
}
// ---- hafta / gün
const HH=52;
function timeGrid(ds0){const D=days(ds0[0],ds0.at(-1));
  const cols=ds0.map(d=>{const L=dailyItems(d,D[d]).filter(x=>x.t&&x.k!=='pay').map(x=>{const a=t2m(x.t);const b=x.k==='med'?a+40:x.r.stop&&!x.len?Math.max(a+20,t2m(x.r.stop)):x.len?1440:a+(x.k==='task'?30:x.k==='study'?Number(x.r.min)||45:60);return{x,a,b:Math.min(1440,b)}}).sort((p,q)=>p.a-q.a||q.b-p.b);
    let grp=[],end=0;const done=g=>g.forEach(o=>o.n=Math.max(...g.map(q=>q.c))+1);
    for(const o of L){if(o.a>=end&&grp.length){done(grp);grp=[]}let c=0;while(grp.some(q=>q.c===c&&q.b>o.a))c++;o.c=c;grp.push(o);end=Math.max(grp.length>1?end:0,o.b)}done(grp);
    return `<div class="tc ${d===today()?'td':''}" data-d="${d}">${L.map(o=>`<button class="ev ${o.b-o.a<45?'sh':''} ${o.x.k==='task'?'tk':''} ${o.x.done?'done':''}" ${o.x.k==='med'?`data-a="editmed" data-id="${esc(o.x.r.id)}" aria-label="İlaç ${esc(o.x.t)} ${esc(o.x.r.title)}"`:itemAttr(o.x)} style="--c:${col(o.x)};top:${o.a/60*HH}px;height:${(o.b-o.a)/60*HH-2}px;left:${o.c/o.n*100}%;width:calc(${100/o.n}% - 3px)"><b>${stick(o.x)}${esc(o.x.r.title)}</b><small>${o.x.t}${o.x.k!=='med'&&o.x.r.stop?'–'+o.x.r.stop:''}</small></button>`).join('')}${d===today()?`<i class="now" style="top:${(new Date().getHours()*60+new Date().getMinutes())/60*HH}px"></i>`:''}</div>`});
  const ad=ds0.map(d=>`<div class="ad">${hol(d).filter(x=>x[1]>0).map(x=>`<span class="pl hd ${x[1]===1?'r':''}">${esc(x[0])}</span>`).join('')}${(D[d]||[]).filter(x=>!x.t||x.k==='pay').map(x=>`<button class="pl ${x.k==='pay'?'pay':'full'} ${x.done?'done':''}" ${itemAttr(x)} style="--c:${col(x)}">${x.k==='pay'?logo(x.r.logo,x.r.title,x.r.color):stick(x)}<span>${esc(x.r.title)}</span></button>`).join('')}</div>`);
  return `<div class="tg2" style="--n:${ds0.length}"><div class="th"><span></span>${ds0.map(d=>`<button data-a="goday" data-d="${d}" class="${d===today()?'td':''} ${isRed(d)?'r':''}"><small>${GUNK[dow(d)]}</small><b>${pd(d).getDate()}</b></button>`).join('')}</div><div class="ta"><span>Tüm gün</span>${ad.join('')}</div><div class="ts"><div class="tb" style="height:${24*HH}px"><div class="hrs">${Array.from({length:23},(_,i)=>`<span style="top:${(i+1)*HH}px">${String(i+1).padStart(2,'0')}:00</span>`).join('')}</div>${cols.join('')}</div></div></div>`}
function year(y){const D=days(y+'-01-01',y+'-12-31');return `<div class="yg">${AY.map((n,m)=>{const f=`${y}-${String(m+1).padStart(2,'0')}-01`,s=wkStart(f,first());let c='';for(let i=0;i<42;i++){const d=addD(s,i);if(i>=35&&d.slice(0,7)!==f.slice(0,7))break;c+=d.slice(0,7)===f.slice(0,7)?`<button data-a="goday" data-d="${d}" class="${d===today()?'td':''} ${isRed(d)?'r':''} ${D[d]?.some(x=>x.k!=='lesson')?'has':''}" aria-label="${fmt(d)}">${pd(d).getDate()}</button>`:'<span></span>'}
  return `<section><h3><button data-a="gomonth" data-d="${f}">${n}</button></h3><div class="ym">${[0,1,2,3,4,5,6].map(i=>`<small>${GUNK[(first()+i)%7][0]}</small>`).join('')}${c}</div></section>`}).join('')}</div>`}
function agenda(){const a=S.sel,b=addD(a,90),D={...days(a,b)};const L=Array.from({length:91},(_,i)=>addD(a,i)).filter(d=>{D[d]=dailyItems(d,D[d]);return D[d].length||hol(d).length});return `<div class="agl" data-date="${a}">${L.length?L.map(d=>`<section><button class="agd ${isRed(d)?'r':''} ${d===today()?'td':''}" data-a="goday" data-d="${d}"><b>${pd(d).getDate()}</b><small>${AYK[pd(d).getMonth()]}<br>${GUNK[dow(d)]}</small></button><div>${hol(d).map(h=>`<p class="hol ${h[1]===1?'r':''}">${esc(h[0])}</p>`).join('')}${D[d].map(dailyRow).join('')}</div></section>`).join(''):'<p class="empty">Önümüzdeki 90 günde kayıt yok.</p>'}</div>`}
export const VIEWS=[['month','Ay'],['week','Hafta'],['day','Gün'],['year','Yıl'],['agenda','Ajanda'],['leaf','Yaprak']];
export function title(){const c=pd(S.cur);if(S.calv==='year')return String(c.getFullYear());if(S.calv==='day'||S.calv==='leaf')return small()?fmt(S.sel,'k'):fmt(S.sel,'yg');if(S.calv==='week'){const s=wkStart(S.sel,first()),e=addD(s,6);return s.slice(0,7)===e.slice(0,7)?`${pd(s).getDate()}–${fmt(e,small()?'k':'y')}`:`${fmt(s,'k')} – ${fmt(e,'k')}`}if(S.calv==='agenda')return 'Ajanda';return `${AY[c.getMonth()]} ${c.getFullYear()}`}
const body=()=>{const v=S.calv;return v==='month'?monthGrid(S.cur):v==='week'?timeGrid(Array.from({length:7},(_,i)=>addD(wkStart(S.sel,first()),i))):v==='day'?timeGrid([S.sel]):v==='year'?year(+S.cur.slice(0,4)):v==='agenda'?agenda():
   `<div class="lv">${leafBox(S.sel,'big')}<div class="lvs">${dayList(S.sel)}</div></div>`};
const ttl=()=>esc(title())+ic('chevron-down');let shown;
export function view(root){const sm=small(),side=!sm&&S.side&&S.calv!=='leaf',v=S.calv,nd=shown&&shown!==S.sel?'nw':'';shown=S.sel;swp=null;
  root.innerHTML=`<div class="cal ${side?'side':''} v-${v}">${side?`<aside class="desk">${leafBox(S.sel)}<div class="dsk">${dayList(S.sel)}</div></aside>`:''}
  <div class="cm"><div class="cb">${sm?'':`<button class="ib" data-a="side" aria-pressed="${S.side}" title="Yaprağı göster / gizle" aria-label="Yaprağı göster veya gizle">${ic(S.side?'maximize-2':'panel-left')}</button>`}<h1><button data-a="jump">${ttl()}</button></h1><div class="nv"><button class="ib" data-a="step" data-n="-1" aria-label="Önceki">${ic('chevron-left')}</button><button class="btn sm" data-a="today">Bugün</button><button class="ib" data-a="step" data-n="1" aria-label="Sonraki">${ic('chevron-right')}</button></div>
  ${sm||side&&innerWidth<(v==='week'?1420:1250)||document.getElementById('app').classList.contains('withPanel')&&innerWidth<1560?`<button class="btn sm" data-a="calvmenu">${VIEWS.find(x=>x[0]===v)[1]}${ic('chevron-down')}</button>`:`<div class="seg vs">${VIEWS.map(([k,t])=>`<button data-a="calv" data-v="${k}" class="${k===v?'on':''}">${t}</button>`).join('')}</div><button class="ib" data-a="cals" aria-label="Takvimler" title="Takvimler">${ic('eye')}</button><button class="ib" data-a="calDisplay" title="Yazı boyutu ve görünüm" aria-label="Yazı boyutu ve görünüm">${ic('settings-2')}</button>`}</div>
  <div class="cv">${body()}</div>${sm&&v==='month'?`<div class="mday ${nd}">${dayList(S.sel)}</div>`:''}</div></div>`;
  $$('.pad',root).forEach(p=>wireLeaf(p,d=>{
    S.sel=S.cur=d;
    if(v!=='leaf')return render();
    // Parmak bırakılınca tarih ve liste değişir, dönen yaprağın kapsayıcısı korunur.
    shown=d;
    $('.cb h1 button',root).innerHTML=ttl();
    p.setAttribute('aria-label',`Takvim yaprağı, ${fmt(d,'gy')}. Çevirmek için ok tuşları.`);
    const list=$('.lvs',root);
    list.innerHTML=dayList(d);list.scrollTop=0
  }));
  const cv=$('.cv',root);
  if(v==='month'){fit(root);wireMonth(cv)}
  if(/month|week|day|year/.test(v))wireSwipe(cv);
  const ts=$('.ts',root);if(ts){ts.scrollTop=S.ts??HH*7.5;ts.onscroll=()=>S.ts=ts.scrollTop;wireTime(root)}}
// ---- geçişler
const EZ='cubic-bezier(.2,.8,.2,1)',touchy=()=>matchMedia('(pointer:coarse)').matches;
const nx=n=>{const v=S.calv;let cur=S.cur,sel=S.sel;if(v==='month'){cur=addM(cur.slice(0,8)+'01',n);sel=cur.slice(0,7)===today().slice(0,7)?today():cur}else if(v==='year')sel=cur=addM(cur,12*n);else sel=cur=addD(sel,n*(v==='week'?7:v==='agenda'?30:1));return{cur,sel}};
/** n yönünde geçiş: eski görünüm yenisinin üstünde kalıp onunla birlikte kayar. fn, S'yi değiştirir. */
export function swap(n,fn,ax='X'){if(n&&S.calv==='month'&&!calm()&&document.visibilityState==='visible'){swp?.();const cv=$('.cv'),o=cv&&$(':scope>.mg:not(.gho)',cv),m=S.cur.slice(0,7),was=S.sel;
    // aydan aya: sayfa baştan kurulmaz; yalnız ızgara, başlık ve günün listesi değişir
    if(o){fn();if(S.calv!=='month')return render();if(S.cur.slice(0,7)===m)return render();const t=document.createElement('template');t.innerHTML=body();const w=t.content.firstElementChild;o.replaceWith(w);fit(w);const h=$('.cb h1 button');if(h)h.innerHTML=ttl();detail(was);turn(cv,o,w,n);return}}
  const cv0=$('.cv'),old=cv0?.firstElementChild,m0=S.calv==='month'&&S.cur.slice(0,7),t=old&&$('.ts',old)?.scrollTop;fn();const fly=m0?$$(':scope>.peel,:scope>.pclip,:scope>.pcov',cv0):[];render();const c=$('.cv'),nw=c?.firstElementChild;if(fly.length){c.append(...fly);c.classList.add('pe')}if(!n||!old||!nw||calm()||document.visibilityState!=='visible')return;
  if(m0&&S.calv==='month'){if(m0!==S.cur.slice(0,7))turn(c,old,nw,n);return}
  old.classList.add('gho');old.inert=true;c.append(old);if(t)$('.ts',old).scrollTop=t;const far=touchy()&&ax==='X',W=far?c.clientWidth:56,T=x=>`translate${ax}(${x}px)`,o={duration:far?300:230,easing:EZ};
  nw.animate([{transform:T(n*W),opacity:far?1:0},{transform:'none',opacity:1}],o);old.animate([{transform:'none',opacity:1},{transform:T(-n*W),opacity:far?1:0}],{...o,fill:'forwards'}).onfinish=()=>old.remove()}
/** dokunulan yerden büyüyerek açılır (yıldan aya, aydan güne) */
export function grow(el,fn){const r=el?.getBoundingClientRect?.();fn();render();const c=$('.cv'),n=c?.firstElementChild;if(!n||!r?.width||calm())return;const q=c.getBoundingClientRect();n.style.transformOrigin='0 0';n.animate([{transform:`translate(${r.left-q.left}px,${r.top-q.top}px) scale(${r.width/q.width},${r.height/q.height})`,opacity:0},{opacity:1,offset:.5},{transform:'none',opacity:1}],{duration:290,easing:EZ})}
export function step(n,ax){if(S.calv==='leaf'){const p=$('.pad.big');if(p)return flip(p,n,{done:d=>{S.sel=S.cur=d;render()}})}swap(n,()=>Object.assign(S,nx(n)),ax)}
/** Ay görünümünde gün seçimi: ızgara yeniden çizilmez, yalnız seçim, liste ve yaprak değişir */
export function pick(d,focus){const g=$('.cv>.mg:not(.gho)'),c=g&&$(`.dc[data-d="${d}"]`,g);if(S.calv!=='month'||!g)return false;
  if(!c||d.slice(0,7)!==S.cur.slice(0,7)){swap(d>S.cur?1:-1,()=>{S.sel=S.cur=d});if(focus)$('.cv>.mg:not(.gho) .dc.sel')?.focus();return true}
  const was=S.sel;S.sel=shown=d;$$('.dc.sel',g).forEach(x=>{x.classList.remove('sel');x.tabIndex=-1});c.classList.add('sel');c.tabIndex=0;if(focus)c.focus();
  detail(was);if(was!==d&&!calm())$('.nn',c).animate([{transform:'scale(1.22)'},{transform:'none'}],{duration:220,easing:EZ});return true}
/** seçili günün listesi ve yaprağı */
function detail(was){const d=S.sel;if(was===d)return;shown=d;const l=$('.mday')||$('.dsk');if(l){l.innerHTML=dayList(d);l.scrollTop=0;if(!calm())l.firstElementChild.animate([{opacity:0,transform:`translate${small()?'Y(8px)':'X(10px)'}`},{opacity:1,transform:'none'}],{duration:190,easing:EZ})}
  const p=$('.desk .pad');if(p)flip(p,d>was?1:-1,{to:d,ms:430})}
// Parmakla kaydırma: komşu ay parmağın yanında gelir, bırakınca hızına göre yerine oturur
let swp=null;
function wireSwipe(cv){
 let a=null,pinch=0,step=0;
 const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 cv.addEventListener('touchstart',e=>{
  if(e.touches.length!==2)return;
  if(a?.on){
   a.nb?.remove();a.me.style.transform=a.me.style.willChange=''
  }
  a=null;pinch=distance(e.touches);step=0
 },{passive:true});
 cv.addEventListener('touchmove',e=>{
  if(!pinch||e.touches.length!==2)return;
  if(e.cancelable)e.preventDefault();
  const ratio=distance(e.touches)/pinch;
  step=ratio>1.28?1:ratio<.76?-1:0
 },{passive:false});
 cv.addEventListener('touchcancel',()=>{pinch=step=0});
 cv.addEventListener('touchend',()=>{
  const levels=['year','month','week','day'],index=levels.indexOf(S.calv);
  if(pinch&&step&&cv.isConnected&&index>=0&&levels[index+step])A.calv({dataset:{v:levels[index+step]}});
  pinch=step=0
 });
 cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.isPrimary)return;swp?.();a={x:e.clientX,y:e.clientY,id:e.pointerId,H:[[e.timeStamp,e.clientX]]}});
  const side=(a,n)=>{if(a.n===n)return;a.nb?.remove();a.n=n;const o=[S.cur,S.sel];a.to=nx(n);Object.assign(S,a.to);const t=document.createElement('template');try{t.innerHTML=body()}finally{[S.cur,S.sel]=o}const b=a.nb=t.content.firstElementChild;b.classList.add('gho');b.inert=true;cv.append(b);if(S.calv==='month')fit0(b,fc.get(fk(b)));const ts=$('.ts',b);if(ts)ts.scrollTop=S.ts??HH*7.5};
  const put=(a,x)=>{a.dx=x;a.me.style.transform=`translate3d(${x}px,0,0)`;a.nb.style.transform=`translate3d(${x+a.n*a.W}px,0,0)`};
  cv.addEventListener('pointermove',e=>{if(!a||e.pointerId!==a.id)return;const dx=e.clientX-a.x,dy=e.clientY-a.y;a.H.push([e.timeStamp,e.clientX]);while(a.H.length>2&&e.timeStamp-a.H[0][0]>90)a.H.shift();
    if(!a.on){if(Math.hypot(dx,dy)<8)return;if(Math.abs(dx)<Math.abs(dy)*1.1){a=null;return}a.on=1;a.x=e.clientX;a.W=cv.clientWidth;if(!a.W){a=null;return}a.me=$(':scope>:not(.gho)',cv);if(!a.me||!cv.isConnected){a=null;return}try{cv.setPointerCapture(a.id)}catch{a=null;return}a.me.style.willChange='transform';side(a,dx<0?1:-1);return put(a,0)}
    const n=dx<0?1:dx>0?-1:a.n;side(a,n);put(a,Math.max(-a.W,Math.min(a.W,dx)))});
  const up=e=>{if(!a||e.pointerId!==a.id)return;const q=a;a=null;if(!q.on||!cv.isConnected)return;q.me.style.pointerEvents='none';const was=S.sel;const[t0,x0]=q.H[0],[t1,x1]=q.H.at(-1),v=e.timeStamp-t1>70?0:(x1-x0)/Math.max(8,t1-t0),go=e.type==='pointerup'&&(Math.abs(q.dx)>q.W*.38&&v*-q.n>-.15||v*-q.n>.28&&Math.abs(q.dx)>12),end=go?-q.n*q.W:0,ms=calm()?1:Math.max(150,Math.min(320,Math.abs(end-q.dx)/Math.max(Math.abs(v)*.8,.9))),o={duration:ms,easing:'cubic-bezier(.22,.7,.3,1)',fill:'forwards'};
    if(go){Object.assign(S,q.to);const h=$('.cb h1 button');if(h)h.innerHTML=ttl();detail(was)}let dn=0;const fin=()=>{if(dn)return;dn=1;swp=null;if(!cv.isConnected)return;A1.cancel();A2.cancel();const[k,x]=go?[q.nb,q.me]:[q.me,q.nb];x.remove();k.classList.remove('gho');k.inert=false;k.style.transform=k.style.willChange=k.style.pointerEvents='';if(go){if(S.calv==='month')ro.observe(k);const ts=$('.ts',k);if(ts){ts.scrollTop=S.ts??HH*7.5;ts.onscroll=()=>S.ts=ts.scrollTop;wireTime(k)}}};
    const A1=q.me.animate([{transform:`translate3d(${q.dx}px,0,0)`},{transform:`translate3d(${end}px,0,0)`}],o),A2=q.nb.animate([{transform:`translate3d(${q.dx+q.n*q.W}px,0,0)`},{transform:`translate3d(${end+q.n*q.W}px,0,0)`}],o);A2.onfinish=fin;swp=fin};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',up)}
function wireMonth(g){let wt=0;
  g.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const n=Date.now(),d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(n-wt<320||Math.abs(d)<8)return;wt=n;step(d>0?1:-1,d===e.deltaY?'Y':'X')},{passive:false});
  g.addEventListener('dragstart',e=>{const b=e.target.closest('[data-id]');if(b){e.dataTransfer.setData('text/plain',JSON.stringify([b.dataset.id,b.dataset.s]));e.dataTransfer.effectAllowed='move'}});
  g.addEventListener('dragover',e=>{const c=e.target.closest('.dc');if(c){e.preventDefault();$$('.dc.over',g).forEach(o=>o!==c&&o.classList.remove('over'));c.classList.add('over')}});
  g.addEventListener('drop',e=>{e.preventDefault();$$('.over',g).forEach(o=>o.classList.remove('over'));const c=e.target.closest('.dc');if(!c)return;try{const [id,s]=JSON.parse(e.dataTransfer.getData('text/plain'));A._move(id,s,c.dataset.d)}catch{}});
  g.addEventListener('dblclick',e=>{const c=e.target.closest('.dc');if(c&&!e.target.closest('.pl'))A.newat({dataset:{d:c.dataset.d}})});
  g.addEventListener('keydown',e=>{const c=e.target.closest('.dc');if(!c||e.target!==c)return;const k={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(k){e.preventDefault();e.stopPropagation();pick(addD(c.dataset.d,k),1)}});
}
function wireTime(root){$$('.tc',root).forEach(c=>{let a=null,g=null;
  c.addEventListener('pointerdown',e=>{if(e.target!==c||e.button||e.pointerType==='touch')return;const y=e.offsetY;a=Math.floor(y/HH*2)*30;g=document.createElement('i');g.className='gh';c.append(g);c.setPointerCapture(e.pointerId);mv(e)});
  const mv=e=>{if(a==null)return;const r=c.getBoundingClientRect(),b=Math.max(a+30,Math.ceil((e.clientY-r.top)/HH*2)*30);g.b=b;g.style.cssText=`top:${a/60*HH}px;height:${(b-a)/60*HH}px`;g.textContent=m2t(a)+'–'+m2t(b)};
  c.addEventListener('pointermove',mv);c.addEventListener('pointerup',e=>{if(a==null)return;const b=g.b;g.remove();A.newat({dataset:{d:c.dataset.d,t:m2t(a),e:m2t(Math.max(b,a+30)>=1440?1439:b)}});a=null});
  c.addEventListener('click',e=>{if(e.target===c&&matchMedia('(pointer:coarse)').matches){const t=Math.floor(e.offsetY/HH*2)*30;A.newat({dataset:{d:c.dataset.d,t:m2t(t),e:m2t(t+60)}})}})})}
