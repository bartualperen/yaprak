// Canlı antrenman: setleri işaretle, arada dinlen, bitince kayda geçir. Programlar ve kas haritası da burada.
import {$,$$,ic,esc,num,fmt,today,addD,diff} from './util.js';
import {S,A,sheet,toast,ask,menu,render,val,calm} from './ui.js';
import {all,get,put,conf,setConf} from './store.js';
import {undoTrash} from './forms.js';
import {groups,figure,gym} from './gym.js';
import {SPOR} from './besin.js';

const kg=v=>(+v).toLocaleString('tr-TR',{maximumFractionDigits:2});
const clock=s=>(s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s%3600/60)).padStart(s>=3600?2:1,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
// ---- hangi hareket hangi bölge
const zoneOf=new Map(groups.flatMap(([,...L],z)=>L.map(([n])=>[n,z])));
for(const [n,z] of [['Bench press',0],['Omuz press',1],['Triceps itiş',2],['Biceps curl',2],['Mekik',3],['Squat',4],['Deadlift',6],['Barfiks',5],['Lat pulldown',5]])zoneOf.set(n,z);
/** Son 7 günde bölge başına tamamlanan set */
export function weekZones(end=today()){
 const from=addD(end,-6),n=groups.map(()=>0);
 for(const w of all('work'))if(w.date>=from&&w.date<=end)for(const s of w.sets||[]){const z=zoneOf.get(s.t);if(z!=null)n[z]+=+s.s||1}
 return n
}
export function muscleCard(){
 const n=weekZones(),top=Math.max(...n);
 if(!top)return '';
 const rest=groups.filter((_,z)=>!n[z]).map(g=>g[0]);
 const heat=svg=>svg.replace(/data-zone="(\d)"/g,(_,z)=>`data-a="muscle" data-zone="${z}" style="--h:${n[z]?Math.round(35+65*n[z]/top):0}%"`);
 return `<section class="hc1 muscle"><header><h3>Son 7 günde çalışan kaslar</h3></header><div class="muscleIn"><div class="gymMap">${heat(figure(false))}${heat(figure(true))}</div><div><ul>${n.map((v,z)=>[v,z]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,5).map(([v,z])=>`<li><button data-a="muscle" data-zone="${z}"><span>${groups[z][0]}</span><b>${v} set</b><i style="width:${100*v/top}%"></i></button></li>`).join('')}</ul></div></div>${rest.length&&rest.length<7?`<p class="hint">Sırada: ${rest.join(', ')}</p>`:''}</section>`
}
A.muscle=el=>gym(A.workForm,+el.dataset.zone);
// ---- önceki çalışma
function lastOf(t,skip){
 const w=all('work').filter(w=>w.id!==skip&&w.sets?.some(s=>s.t===t)).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created)[0];
 return w&&{date:w.date,rows:w.sets.filter(s=>s.t===t)}
}
const brief=rows=>rows.map(s=>`${s.s} × ${s.r}${s.kg?', '+kg(s.kg)+' kg':''}`).join(' · ');
// ---- programlar
const READY=[['Evde tüm vücut',0],['Dambılla tüm vücut',1],['Salonda tüm vücut',2]];
export function routines(){
 const L=all('routine').sort((a,b)=>a.created-b.created),live=conf('live',null);
 return `${live?`<button class="liveOn" data-a="liveOpen">${ic('dumbbell')}<span><b>${esc(live.title)} sürüyor</b><small>${live.moves.reduce((n,m)=>n+m.sets.filter(s=>s.d).length,0)} set tamamlandı</small></span><em>Devam et</em></button>`:''}
 <h4>Programlarım<button class="btn sm" data-a="newRoutine">${ic('plus')}Program</button></h4>
 ${L.length?`<div class="routines">${L.map(r=>`<div class="routine"><button data-a="editRoutine" data-id="${r.id}"><b>${esc(r.title)}</b><small>${r.moves.map(m=>esc(m.t)).join(', ')}</small></button><button class="btn pri sm" data-a="runRoutine" data-id="${r.id}" aria-label="${esc(r.title)} programını başlat">Başlat</button></div>`).join('')}</div>`:
 `<p class="hint">Hazır bir programla başla, sonra istediğin gibi değiştir.</p><div class="ready">${READY.map(([t],i)=>`<button class="btn sm" data-a="readyRoutine" data-n="${i}">${t}</button>`).join('')}</div>`}`
}
A.readyRoutine=el=>{const [title,g]=READY[el.dataset.n];makeRoutine({title,moves:[4,0,5,1,6,3].map(z=>({t:groups[z][1+g][0],s:3,r:12}))})};
A.newRoutine=()=>makeRoutine();A.editRoutine=el=>makeRoutine(get(el.dataset.id));
A.runRoutine=el=>{const r=get(el.dataset.id);if(r)startLive({title:r.title,sets:r.moves,rid:r.id})};
A.liveOpen=()=>openLive();
export function makeRoutine(r={}){
 const moves=structuredClone(r.moves||[]),names=[...new Set([...zoneOf.keys(),...all('work').flatMap(w=>(w.sets||[]).map(s=>s.t))])];
 const el=sheet(r.id?'Programı düzenle':'Yeni program',`<label class="f"><span>Ad</span><input name="title" value="${esc(r.title||'')}" placeholder="Pazartesi, üst vücut" autocomplete="off"></label>
 <datalist id="mvl">${names.map(n=>`<option>${esc(n)}</option>`).join('')}</datalist>
 <div class="f"><span>Hareketler: set × tekrar, kg</span><div class="mvs"></div><button type="button" class="btn sm" data-add>${ic('plus')}Hareket ekle</button></div>`,
 {foot:`${r.id?'<button class="btn danger" data-del>Sil</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
 const draw=()=>{$('.mvs',el).innerHTML=moves.map((s,i)=>`<div class="stx"><input list="mvl" data-k="t" data-n="${i}" value="${esc(s.t||'')}" placeholder="Hareket" aria-label="Hareket"><input data-k="s" data-n="${i}" value="${s.s||3}" inputmode="numeric" aria-label="Set"><i>×</i><input data-k="r" data-n="${i}" value="${s.r||10}" inputmode="numeric" aria-label="Tekrar"><input data-k="kg" data-n="${i}" value="${s.kg?kg(s.kg):''}" placeholder="kg" inputmode="decimal" aria-label="Ağırlık, kg"><button type="button" class="ib" data-rm="${i}" aria-label="Hareketi kaldır">${ic('x')}</button></div>`).join('')};
 if(!moves.length)moves.push({t:'',s:3,r:10});draw();
 el.addEventListener('input',e=>{const k=e.target.dataset.k;el.dirty=true;if(k)moves[e.target.dataset.n][k]=k==='t'?e.target.value:num(e.target.value)||0});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(b){moves.splice(+b.dataset.rm,1);el.dirty=true;draw()}if(e.target.closest('[data-add]')){moves.push({t:'',s:3,r:10});draw();$$('[data-k=t]',el).at(-1).focus()}});
 if(r.id)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,r.title)};
 $('[data-ok]',el).onclick=()=>{
  const ok=moves.filter(m=>m.t.trim()).map(m=>({t:m.t.trim(),s:Math.min(20,Math.max(1,Math.round(m.s)||3)),r:Math.min(999,Math.max(1,Math.round(m.r)||10)),...(m.kg>0?{kg:m.kg}:{})}));
  if(!ok.length)return toast('En az bir hareket ekle');
  put({...r,type:'routine',title:val(el,'title').trim()||'Programım',moves:ok});el.close();toast('Program kaydedildi')
 }
}
// ---- canlı antrenman
// gym.js bu dosyayı içe aktaramaz (döngü); iki işlemi buradan çağırır
A.makeRoutine=makeRoutine;A.startLive=o=>startLive(o);
let box,ac;
const keep=l=>setConf('live',l);
export async function startLive({title='Ağırlık',sets=[],rid}={}){
 const old=conf('live',null);
 if(old&&old.moves.some(m=>m.sets.some(s=>s.d))&&!await ask('Yarım antrenman var',`“${old.title}” henüz bitmedi. Yenisini başlatırsan o antrenman kaydedilmez.`,'Yenisini başlat',true))return openLive();
 keep({title,rid,start:Date.now(),moves:sets.map(m=>{const p=lastOf(m.t)?.rows.at(-1);return{t:m.t,sets:Array.from({length:Math.max(1,m.s||3)},()=>({r:m.r||p?.r||10,kg:m.kg||p?.kg||0}))}})});
 openLive()
}
function bell(){
 try{navigator.vibrate?.([180,90,180])}catch{}
 try{const t=ac.currentTime;for(const [at,f] of [[0,660],[.18,880]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(.16,t+at+.02);g.gain.exponentialRampToValueAtTime(.0001,t+at+.32);o.connect(g).connect(ac.destination);o.start(t+at);o.stop(t+at+.35)}}catch{}
}
function openLive(){
 const L=conf('live',null);if(!L||box?.isConnected&&!box.inert)return;
 let lock,iv;
 const el=box=sheet(L.title,'<div class="liveTop"><span><small>Süre</small><b data-el></b></span><span><small>Set</small><b data-sets></b></span><span><small>Yük</small><b data-vol></b></span></div><div class="liveMoves"></div><div class="liveAdd"><button class="btn sm" data-more></button><button class="btn sm" data-len></button></div>',
  {cls:'live',foot:`<div class="liveRest" hidden><b role="timer"></b><i><i></i></i><button class="btn sm" data-plus>+15 sn</button><button class="btn sm" data-skip>Geç</button></div><button class="btn" data-drop>İptal et</button><button class="btn pri" data-end>Bitir</button>`,
  onclose:()=>{clearInterval(iv);lock?.release?.().catch(()=>{});render()}});
 $('[data-more]',el).innerHTML=ic('plus')+'Hareket ekle';
 const save=()=>keep(L),rest=()=>conf('restSec',90);
 const row=(s,i,j)=>`<div class="setRow ${s.d?'on':''}"><span>${j+1}</span><label><input data-m="${i}" data-s="${j}" data-k="kg" value="${s.kg?kg(s.kg):''}" placeholder="0" inputmode="decimal" aria-label="${j+1}. set ağırlığı, kg"><small>kg</small></label><label><input data-m="${i}" data-s="${j}" data-k="r" value="${s.r}" inputmode="numeric" aria-label="${j+1}. set tekrarı"><small>tekrar</small></label><button class="setOk" data-m="${i}" data-s="${j}" aria-pressed="${!!s.d}" aria-label="${j+1}. seti tamamla">${ic('check')}</button></div>`;
 const draw=()=>{$('.liveMoves',el).innerHTML=L.moves.map((m,i)=>{const p=lastOf(m.t);return `<section class="liveMove ${m.sets.every(s=>s.d)?'full':''}"><div class="moveHead"><h3>${esc(m.t)}</h3><button class="ib" data-opt="${i}" aria-label="${esc(m.t)} seçenekleri">${ic('ellipsis-vertical')}</button></div><small>${p?`Geçen sefer, ${fmt(p.date,'k')}: ${brief(p.rows)}`:'İlk kez yapıyorsun'}</small>${m.sets.map((s,j)=>row(s,i,j)).join('')}<button class="setAdd" data-set="${i}">${ic('plus')}Set ekle</button></section>`}).join('')||'<p class="hint">Hareket ekleyerek başla.</p>';stats()};
 const stats=()=>{const A=L.moves.flatMap(m=>m.sets),D=A.filter(s=>s.d);$('[data-sets]',el).textContent=D.length+' / '+A.length;$('[data-vol]',el).textContent=kg(Math.round(D.reduce((n,s)=>n+s.kg*s.r,0)))+' kg';$('[data-len]',el).textContent='Dinlenme '+rest()+' sn'};
 const tick=()=>{
  $('[data-el]',el).textContent=clock((Date.now()-L.start)/1000);
  const r=$('.liveRest',el),left=L.rest?Math.ceil((L.rest-Date.now())/1000):0;
  if(L.rest&&left<=0){const late=Date.now()-L.rest>4000;L.rest=0;save();if(!late)bell()}
  r.hidden=!L.rest;if(L.rest){$('b',r).textContent=clock(left);$('i i',r).style.width=Math.min(100,100*left/(L.restLen||90))+'%'}
 };
 draw();tick();iv=setInterval(tick,500);
 navigator.wakeLock?.request('screen').then(l=>{if(box===el&&!el.inert)lock=l;else l.release()}).catch(()=>{});
 el.addEventListener('input',e=>{const {m,s,k}=e.target.dataset;if(!k)return;const v=num(e.target.value)||0,Q=L.moves[m].sets;
  // değişiklik, henüz yapılmamış sonraki setlere de geçer
  for(let j=+s;j<Q.length;j++)if(j==s||!Q[j].d){Q[j][k]=Math.max(0,Math.min(k==='kg'?2000:999,k==='r'?Math.round(v):v));if(j!=s)$(`[data-m="${m}"][data-s="${j}"][data-k=${k}]`,el).value=Q[j][k]?kg(Q[j][k]):''}
  save();stats()});
 el.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.classList.contains('setOk')){
   const s=L.moves[d.m].sets[d.s];
   if(s.d)delete s.d;else{if(!s.r)return toast('Tekrar sayısını yaz');s.d=Date.now();ac||=window.AudioContext&&new AudioContext();ac?.resume?.();try{navigator.vibrate?.(12)}catch{}
    if(rest()&&L.moves.some(m=>m.sets.some(x=>!x.d))){L.restLen=rest();L.rest=Date.now()+rest()*1000}else L.rest=0}
   b.closest('.setRow').classList.toggle('on',!!s.d);b.setAttribute('aria-pressed',String(!!s.d));b.closest('.liveMove').classList.toggle('full',L.moves[d.m].sets.every(x=>x.d));save();stats();tick()
  }else if(d.set!=null){const Q=L.moves[d.set].sets,p=Q.at(-1)||{r:10,kg:0};Q.push({r:p.r,kg:p.kg});save();draw()}
  else if(d.opt!=null){const i=+d.opt,v=await new Promise(ok=>menu(b,[i?{t:'Yukarı taşı',icon:'chevron-up',f:()=>ok('u')}:null,L.moves[i].sets.length>1?{t:'Son seti sil',icon:'undo-2',f:()=>ok('s')}:null,{t:'Hareketi kaldır',icon:'trash-2',f:()=>ok('x')}].filter(Boolean)));
   if(v==='u')L.moves.splice(i-1,0,...L.moves.splice(i,1));if(v==='s')L.moves[i].sets.pop();if(v==='x')L.moves.splice(i,1);save();draw()}
  else if(d.plus!=null){L.rest+=15e3;L.restLen+=15;tick()}
  else if(d.skip!=null){L.rest=0;save();tick()}
  else if(d.len!=null){const O=[30,60,90,120,180];setConf('restSec',O[(O.indexOf(rest())+1)%O.length]);stats()}
  else if(d.more!=null)pickMove(t=>{const p=lastOf(t)?.rows.at(-1);L.moves.push({t,sets:Array.from({length:3},()=>({r:p?.r||10,kg:p?.kg||0}))});save();draw();$$('.liveMove',el).at(-1).scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'})});
  else if(d.drop!=null){if(!L.moves.some(m=>m.sets.some(s=>s.d))||await ask('Antrenman iptal edilsin mi?','İşaretlediğin setler kaydedilmez.','İptal et',true)){keep(null);el.close()}}
  else if(d.end!=null)finish(L,el)
 })
}
function pickMove(done){
 const names=[...new Set([...all('work').flatMap(w=>(w.sets||[]).map(s=>s.t)).reverse(),...zoneOf.keys()])];
 const el=sheet('Hareket ekle',`<label class="f"><span>Ara ya da yeni ad yaz</span><input name="q" autocomplete="off" autofocus></label><div class="moveList"></div>`,{cls:'small'});
 const draw=()=>{const q=val(el,'q').trim(),n=s=>s.toLocaleLowerCase('tr'),M=names.filter(x=>n(x).includes(n(q))).slice(0,40);$('.moveList',el).innerHTML=(q&&!names.some(x=>n(x)===n(q))?`<button data-t="${esc(q)}"><b>${esc(q)}</b><small>Yeni hareket</small></button>`:'')+M.map(x=>`<button data-t="${esc(x)}"><b>${esc(x)}</b><small>${zoneOf.has(x)?groups[zoneOf.get(x)][0]:'Senin eklediğin'}</small></button>`).join('')};
 draw();$('[name=q]',el).oninput=draw;el.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){el.close();done(b.dataset.t)}})
}
function finish(L,el){
 const D=L.moves.flatMap(m=>m.sets.filter(s=>s.d));
 if(!D.length)return toast('Önce en az bir set işaretle');
 const sets=[],best=[];
 for(const m of L.moves){
  const mine=m.sets.filter(s=>s.d);if(!mine.length)continue;
  for(const s of mine){const p=sets.at(-1);if(p&&p.t===m.t&&p.r===s.r&&(p.kg||0)===s.kg)p.s++;else sets.push({t:m.t,s:1,r:s.r,...(s.kg?{kg:s.kg}:{})})}
  const before=Math.max(0,...all('work').flatMap(w=>w.sets||[]).filter(s=>s.t===m.t).map(s=>s.kg||0)),now=Math.max(...mine.map(s=>s.kg));
  if(before&&now>before)best.push([m.t,before,now])
 }
 // Süre son işaretlenen sette biter: açık unutulan antrenman günü doldurmaz
 const min=Math.max(1,Math.min(600,Math.ceil((Math.max(...D.map(s=>s.d))-L.start)/6e4))),home=L.moves.every(m=>m.sets.every(s=>!s.kg));
 const title=home?'Evde egzersiz':'Ağırlık',met=SPOR.find(s=>s[0]===title)[2],w=A._kilo?.()||70;
 const start=new Date(L.start),date=`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}-${String(start.getDate()).padStart(2,'0')}`;
 const r=put({type:'work',title,date,min,km:0,kcal:Math.round(met*w*min/60),kc:0,sets,notes:L.title===title?'':L.title});
 keep(null);el.close();
 const vol=D.reduce((n,s)=>n+s.kg*s.r,0);
 const q=sheet('Antrenman tamam',`<div class="liveTop"><span><small>Süre</small><b>${min} dk</b></span><span><small>Set</small><b>${D.length}</b></span><span><small>Yük</small><b>${kg(Math.round(vol))} kg</b></span></div>${best.map(([t,a,b])=>`<div class="record">${ic('flame')}<span><b>${esc(t)}: ${kg(b)} kg</b><small>Yeni en iyi, önceki ${kg(a)} kg</small></span></div>`).join('')}`,{cls:'small',foot:`<button class="btn" data-edit>Düzenle</button>${L.rid?'':'<button class="btn" data-keep>Program yap</button>'}<button class="btn pri" data-x>Tamam</button>`});
 $('[data-edit]',q).onclick=()=>{q.close();A.workForm(get(r.id))};
 const k=$('[data-keep]',q);if(k)k.onclick=()=>{q.close();makeRoutine({moves:L.moves.map(m=>({t:m.t,s:m.sets.length,r:m.sets[0].r,kg:m.sets[0].kg}))})}
}
/** Bir hareketin gün gün en iyi ağırlığı */
export function liftDays(t){
 const by={};for(const w of all('work'))for(const s of w.sets||[])if(s.t===t&&s.kg)(by[w.date]||=[]).push(s);
 return Object.keys(by).sort().map(date=>({date,v:Math.max(...by[date].map(s=>s.kg)),rows:by[date]}))
}
export {brief};
