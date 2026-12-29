import {teacup,mountTea} from './tea.js';
import {tactile} from './tactile.js';
// Odaklanma zamanlayıcısı, ses kaydı ve basit kurallar
import {$,$$,esc,ic,ds,today,addD,pd,dow,fmt,rel,GUNK,hm,num,wkStart} from './util.js';
import {S,A,render,sheet,toast,seg,val,menu,sw} from './ui.js';
import {get,put,patch,all,addFile,conf,setConf} from './store.js';
import {undoTrash} from './forms.js';
import {And,Desk} from './native.js';
import {visible} from './spaces.js';
import {studyPanel,resumeStudy} from './study.js';
import {dersOn,dersView,focTabs,focOffer,studyDone} from './ders.js';
import {canTranscribe,trFile,paras} from './yazi.js';
const cfg=()=>({w:25,b:5,l:15,n:4,...conf('foc',{})}),st=()=>conf('fo',null),set=v=>{setConf('fo',v);A._heavy();render();A._clock()};
const PH={w:'Odaklan',b:'Mola',l:'Uzun mola'};
/** Süresi dolan seansı kaydeder; uygulama kapalıyken dolmuş olsa da */
export function focTick(){const f=st();if(!f?.end||f.end>Date.now())return;if(f.p==='w'){put({type:'focus',folder:f.folder,title:f.t||'',date:ds(new Date(f.end)),min:f.m,end:f.end});const q=f.sid&&get(f.sid);if(q&&!q.done){const l=(q.log||0)+f.m;studyDone(q.id,l>=q.min,l)}const k=(f.k||0)+1;setConf('fo',{p:k%cfg().n?'b':'l',k,t:f.t})}else setConf('fo',{p:'w',k:f.k,t:f.t});if(S.view==='focus')render();if(Date.now()-f.end<9e4)toast(f.p==='w'?'Seans bitti, mola zamanı':'Mola bitti')}
const left=f=>f?.end?Math.max(0,f.end-Date.now()):f?.rem??cfg()[f?.p||'w']*6e4,mmss=ms=>{const s=Math.ceil(ms/1000);return `${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
A._clock=()=>{
  const el=Array.from(document.querySelectorAll('.page .study-clock')).at(-1);if(!el)return;
  const f=st(),k=f?.end?'pause':'play';
  if(el.dataset.mode!==k){
    el.dataset.mode=k;el.innerHTML=ic(k)+'<b></b>';
    el.setAttribute('aria-label',f?.end?'Sayacı duraklat':'Sayacı başlat')
  }
  const label=(f?.p==='b'||f?.p==='l'?'Mola ':'')+mmss(left(f));
  if($('b',el).textContent!==label)$('b',el).textContent=label
};
setInterval(()=>{focTick();A._clock();const e=$('#foc');if(e){
  const f=st(),l=left(f),label=mmss(l);
  if($('b',e).textContent!==label){
   $('b',e).textContent=label;
   $('.v',e).setAttribute('stroke-dasharray',`${(l/((f?.m||cfg()[f?.p||'w'])*6e4)*276.5).toFixed(1)} 276.5`)
  }
 }const n=$('#nav .n-focus span');if(n){const f=st();const label=f?.end?mmss(left(f)):'Odaklan';if(n.textContent!==label)n.textContent=label}},500);
A.focgo=()=>{const f=st()||{p:'w',k:0},c=cfg();if(f.end&&f.end<=Date.now())return focTick();if(f.end)return set({...f,end:null,rem:left(f)});const m=f.m&&f.rem!=null?f.m:c[f.p];const t=$('#foct')?.value.trim()??f.t;set({...f,t,m,folder:f.rem?f.folder:conf('studyFolder'),end:Date.now()+(f.rem||m*6e4),rem:null});if(f.p==='w'&&!f.rem)resumeStudy()};
export const startFocus=(t,m,sid)=>set({p:'w',folder:conf('studyFolder'),k:st()?.k||0,t,m,end:Date.now()+m*6e4,sid});
A.focskip=()=>{const f=st()||{p:'w'};set({p:f.p==='w'?'b':'w',k:f.k||0,t:f.t})};A.focreset=()=>set(null);
A.focset=()=>{
  const c=cfg(),current=st();
  if(current?.m)c[current.p]=current.m;
  const I=(n,t)=>`<label class="f"><span>${t}</span><input required type="number" name="${n}" min="1" max="180" value="${c[n]}"></label>`;
  const el=sheet('Süreler',`<div class="dt2">${I('w','Odaklanma (dakika)')}${I('b','Mola')}</div><div class="dt2">${I('l','Uzun mola')}${I('n','Kaç seansta bir uzun mola')}</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap">${[15,25,45,60,90].map(m=>`<button type="button" class="btn sm" data-min="${m}">${m} dk</button>`).join('')}</div>
    <p role="alert"></p>`,{cls:'small',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>'});
  for(const b of el.querySelectorAll('[data-min]'))b.onclick=()=>{$('[name=w]',el).value=b.dataset.min};
  $('[data-ok]',el).onclick=()=>{
    const next=cfg();
    for(const i of el.querySelectorAll('input[type=number]')){
      if(!i.reportValidity())return;
      if(i.valueAsNumber!==c[i.name])next[i.name]=i.valueAsNumber
    }
    const f=st(),now=Date.now(),title=$('#foct')?.value;
    if(f?.end&&f.end<=now){el.close();return focTick()}
    const active=f?.end||f?.rem!=null;
    if(active&&+val(el,f.p)!==c[f.p]){
      const rem=(f.end?f.end-now:f.rem)+(next[f.p]-f.m)*60000;
      if(rem<=0){$('[role=alert]',el).textContent='Yeni süre geçen zamandan uzun olmalı.';return}
      f.m=next[f.p];
      if(f.end)f.end=now+rem;else f.rem=rem
    }
    setConf('foc',next);el.close();
    if(active)set(f);else render();
    if(title!=null&&$('#foct'))$('#foct').value=title
  }
};
const presets=[15,25,45,60];
A.focusMinutes=b=>{
 const f=st(),m=Number(b.dataset.min);
 if(f?.end||f?.rem!=null||!(f?.p&&f.p!=='w'?[5,10,15,20]:presets).includes(m))return;
 setConf('foc',{...cfg(),[f?.p||'w']:m});render()
};
A.extendFocus=()=>{
 const f=st();
 if(!f||!f.end&&f.rem==null||f.m>175)return;
 if(f.end&&f.end<=Date.now())return focTick();
 f.m+=5;
 if(f.end)f.end+=300000;else f.rem+=300000;
 set(f)
};
function timeControls(f,c){
 const active=f.end||f.rem!=null;
 if(active)return `<div class="timeControls active"><span>${f.end?'Bitiş '+hm(f.end):'Duraklatıldı'} · ${f.m} dk</span>${f.m<=175?'<button data-a="extendFocus" title="Yalnızca bu oturuma ekle">+5 dk</button>':''}</div>`;
 const times=f.p==='w'?presets:[5,10,15,20];
 return `<div class="timeControls" role="group" aria-label="Hızlı süre seçimi">${times.map(m=>`<button data-a="focusMinutes" data-min="${m}" aria-pressed="${c[f.p]===m}">${m} dk</button>`).join('')}</div>`
}
function nextStudy(date){
 const session=visible('study').filter(s=>s.date===date&&!s.done).sort((a,b)=>(a.time||'24').localeCompare(b.time||'24'))[0];
 if(!session)return '';
 return `<section class="nextSession"><button data-a="editstudy" data-id="${esc(session.id)}"><small>Bugünkü plan${session.time?' · '+esc(session.time):''} · ${Math.max(0,session.min-(session.log||0))} dk</small><b>${esc(session.title)}</b></button>
  <button class="ib" data-a="studygo" data-id="${esc(session.id)}" aria-label="Planlanan oturumu başlat">${ic('play')}</button></section>`
}
export function focusView(root){focTick();if(dersOn()&&/prog|plan|sinav/.test(S.ft))return dersView(root);const f=st()||{p:'w',k:0},c=cfg(),l=left(f),m=(f.m||c[f.p])*6e4,T=today(),F=all('focus'),totals=new Map();
 for(const x of F)totals.set(x.date,(totals.get(x.date)||0)+x.min);
 const D=d=>totals.get(d)||0,ws=wkStart(T,conf('first',1)),W=Array.from({length:7},(_,i)=>addD(ws,i)),mx=Math.max(60,...W.map(D)),wk=W.reduce((a,d)=>a+D(d),0),by=Object.create(null);for(const x of F)if(x.date>=addD(T,-30)&&x.title)by[x.title]=(by[x.title]||0)+x.min;let s=0;for(let d=D(T)?T:addD(T,-1);D(d);d=addD(d,-1))s++;const h=m=>m<60?m+' dk':(m/60|0)+' sa'+(m%60?` ${m%60} dk`:'');
  root.innerHTML=`<div class="col wide fcv"><div class="hb1"><button class="ib" data-a="go" data-v="more" aria-label="Geri">${ic('chevron-left')}</button><h1>Odaklan</h1><button class="ib" data-a="freeTime" data-d="${T}" aria-label="Boş zaman bul" title="Boş zaman bul">${ic('calendar-clock')}</button>${Desk?.timerWindow?'<button class="ib" data-a="miniTimer" title="Mini sayaç" aria-label="Mini sayaç">'+ic('timer')+'</button>':''}<button class="btn sm" data-a="focset" aria-label="Süreler">${ic('settings-2')} Süre</button></div>${focTabs()}${focOffer()}<div class="fcg"><section class="fcm ${f.p!=='w'?'br':''}"><p>${PH[f.p]}</p><button id="foc" aria-label="Zamanlayıcı süresini düzenle" data-a="focset"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" stroke-dasharray="${(l/m*276.5).toFixed(1)} 276.5"/></svg><b role="timer">${mmss(l)}</b></button>${tactile()?teacup():''}${timeControls(f,c)}<div class="fcd" aria-label="${(f.k||0)%c.n} seans tamamlandı">${c.n>12?`<small>${(f.k||0)%c.n||(f.p==='l'?c.n:0)} / ${c.n} oturum</small>`:Array.from({length:c.n},(_,i)=>`<i class="${i<((f.k||0)%c.n||(f.p==='l'?c.n:0))?'on':''}"></i>`).join('')}</div><input id="foct" list="focl" value="${esc(f.t||'')}" placeholder="Ne üzerinde çalışıyorsun?" aria-label="Çalışılan iş" autocomplete="off"><datalist id="focl">${[...new Set([...Object.keys(by),...all('task').filter(t=>!t.done).slice(0,20).map(t=>t.title)])].map(t=>`<option>${esc(t)}</option>`).join('')}</datalist><div class="fcb"><button class="ib" data-a="focreset" aria-label="Sıfırla" title="Sıfırla">${ic('rotate-ccw')}</button><button class="btn pri" data-a="focgo">${ic(f.end?'pause':'play')}${f.end?'Duraklat':f.rem?'Sürdür':'Başlat'}</button><button class="ib" data-a="focskip" aria-label="${f.p==='w'?'Molaya geç':'Molayı atla'}" title="${f.p==='w'?'Molaya geç':'Molayı atla'}">${ic('chevron-right')}</button></div></section>
  <section>${!f.end&&f.rem==null&&dersOn()?nextStudy(T):''}${studyPanel()}<div class="fcs"><div><b>${h(D(T))}</b><small>bugün</small></div><div><b>${h(wk)}</b><small>bu hafta</small></div><div><b>${s}</b><small>gün üst üste</small></div></div><div class="bars hbar">${W.map(d=>`<div class="${d===T?'on':''}"><span>${D(d)||''}</span><i style="height:${D(d)/mx*90+2}px"></i><small>${GUNK[dow(d)]}</small></div>`).join('')}</div>${Object.keys(by).length?`<h4>Son 30 gün, işe göre</h4>${Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([t,m])=>`<div class="mtr"><span>${esc(t)}</span><b>${h(m)}</b><i><i style="width:${m/Math.max(...Object.values(by))*100}%"></i></i></div>`).join('')}`:''}</section></div></div>`;mountTea(root,f);$('#foct',root).oninput=e=>setConf('fo',{p:'w',...st(),t:e.target.value.trim()});const item=$('.study-list .current',root);if(item)item.parentElement.scrollTop=item.offsetTop-44}
// ---- ses kaydı: durunca tarih ve saatiyle not olur
A.voice=async()=>{let s;try{s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch{return toast('Mikrofona erişilemedi. İzin vermen gerekiyor.')}const c=[],r=new MediaRecorder(s),t0=Date.now(),d0=new Date();let keep=false,tr=0,acc=0,l=t0;r.ondataavailable=e=>c.push(e.data);
  const el=sheet('Ses kaydı',`<canvas class="wav" width="640" height="120"></canvas><p class="vt" role="timer">00:00</p><label class="f"><span>Başlık</span><input name="t" placeholder="Ders, toplantı, fikir" autocomplete="off"></label><p class="hint">Kayıt, ${d0.toLocaleString('tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})} tarihiyle notlara ve takvimdeki güne eklenir.</p>${canTranscribe()?sw('tr',conf('vtr',false),'Bitince yazıya çevir'):''}`,{cls:'small',foot:`<button class="btn" data-x>Vazgeç</button><button class="btn" data-ps>${ic('pause')}Duraklat</button><button class="btn pri" data-ok>${ic('square')}Bitir</button>`,onclose:()=>{if(r.state!=='inactive')r.stop()}});
  const ac=new AudioContext(),an=ac.createAnalyser();an.fftSize=512;ac.createMediaStreamSource(s).connect(an);const b=new Uint8Array(an.fftSize),H=[],cv=$('.wav',el),g=cv.getContext('2d'),col=getComputedStyle(document.body).color;const iv=setInterval(()=>{const run=r.state==='recording';if(run){const n=Date.now();acc+=n-l;l=n;an.getByteTimeDomainData(b);H.push(Math.max(...b.map(x=>Math.abs(x-128)))/128);if(H.length>107)H.shift()}$('.vt',el).textContent=mmss(Math.floor(acc/1000)*1000);g.clearRect(0,0,640,120);g.fillStyle=col;H.forEach((h,i)=>{const y=Math.max(3,h*112);g.fillRect(i*6,60-y/2,3.5,y)})},80);
  r.onstop=async()=>{clearInterval(iv);ac.close();s.getTracks().forEach(t=>t.stop());if(!keep)return;const ty=(r.mimeType||'audio/webm').split(';')[0],when=d0.toLocaleString('tr-TR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}),nm=keep===true?'':keep,f=new File(c,`Ses ${today()} ${hm(+d0).replace(':','.')}.${/mp4/.test(ty)?'m4a':'webm'}`,{type:ty}),id=await addFile(f,f.name),n=put({type:'note',kind:'text',title:nm||'Ses kaydı, '+when,date:ds(d0),folder:get(S.nf)?.type==='folder'?S.nf:null,tags:['ses'],html:`<p>${when}, ${mmss(Math.floor(acc/1000)*1000)}</p><figure contenteditable="false" data-kind="audio" data-file="${id}"></figure><p><br></p>`});toast('Ses kaydı notlara eklendi','Aç',()=>A.note({dataset:{id:n.id}}));if(tr){const t=await trFile(id);if(t){const q=get(n.id);patch(n.id,{html:q.html.replace(/<p><br><\/p>$/,'')+paras(t)+'<p><br></p>'});toast('Yazıya çevrildi','Aç',()=>A.note({dataset:{id:n.id}}))}}};
  $('[data-ps]',el).onclick=e=>{const b=e.currentTarget;if(r.state==='recording'){r.pause();b.innerHTML=ic('play')+'Sürdür'}else{l=Date.now();r.resume();b.innerHTML=ic('pause')+'Duraklat'}};$('[data-ok]',el).onclick=()=>{keep=val(el,'t')||true;tr=val(el,'tr');if(tr!=null)setConf('vtr',tr);el.close()};r.start(1000)};
// ---- kurallar
const GO=[['','Yalnız hatırlat'],['note','Yeni not aç'],['voice','Ses kaydı başlat'],['focus','Odaklanmayı aç'],['diary','Günlüğü aç'],['health','Sağlığı aç'],['tasks','Hatırlatıcıları aç'],['pay','Ödemeleri aç'],['exp','Harcama ekle'],['docs','Belgeleri aç'],['files','Dosyaları aç']];
export const goRule=g=>{if(g==='note')return A.newnote({dataset:{kind:'text'}});if(g==='voice')return A.voice();if(g==='exp'){A.go({dataset:{v:g}});return A.newexp()}A.go({dataset:{v:g}})};
export function rulesView(root){const L=all('rule').sort((a,b)=>(a.time||'').localeCompare(b.time||''));root.innerHTML=`<div class="col wide"><div class="hb1"><button class="ib" data-a="go" data-v="more" aria-label="Geri">${ic('chevron-left')}</button><h1>Kurallar</h1><button class="btn pri sm" data-a="newrule">${ic('plus')}Kural ekle</button></div>${L.map(r=>`<div class="row"><span class="ni">${ic(r.when==='wifi'?'wifi':'clock')}</span><button class="rb" data-a="editrule" data-id="${r.id}"><b>${esc(r.title)}</b><small>${r.when==='wifi'?'Wi-Fi’a bağlanınca (telefonda)':`${r.time}, ${r.wd?.length?r.wd.map(d=>GUNK[d]).join(' '):'her gün'}`}${r.go?', '+GO.find(g=>g[0]===r.go)?.[1].toLocaleLowerCase('tr'):''}</small></button><button class="btn sm" data-a="rulesw" data-id="${r.id}" aria-pressed="${!!r.on}">${r.on?'Açık':'Kapalı'}</button></div>`).join('')||`<div class="blank">${ic('zap')}<p>“Her sabah 08:00’de günün planını yaz” veya “Wi-Fi’a bağlanınca hatırlat” gibi kurallar kur. Bildirime dokununca seçtiğin yer açılır.</p></div>`}</div>`}
A.rulesw=el=>{const r=get(el.dataset.id);patch(r.id,{on:r.on?0:1})};A.newrule=()=>ruleForm();A.editrule=el=>ruleForm(get(el.dataset.id));
function ruleForm(r={}){const e=!!r.id,el=sheet(e?'Kural':'Yeni kural',`<div class="f"><span>Ne zaman</span>${seg('when',r.when||'time',[['time','Belirli saatte'],['wifi','Wi-Fi’a bağlanınca']])}</div><div class="rt"><label class="f"><span>Saat</span><input type="time" name="time" value="${r.time||'08:00'}"></label><div class="f"><span>Günler</span><div class="wds">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" data-multi="1" name="wd" value="${d}" ${!r.wd?.length||r.wd.includes(d)?'checked':''}><span>${GUNK[d]}</span></label>`).join('')}</div></div></div><p class="hint rw" hidden>Android telefonda çalışır. Her ağda en çok iki saatte bir haber verir; hangi ağ olduğuna bakılmaz, çünkü onun için konum izni gerekir.</p><label class="f"><span>Bildirimde ne yazsın</span><input name="title" value="${esc(r.title||'')}" placeholder="Günün planını yaz"></label><label class="f"><span>Dokununca</span><select name="go">${GO.map(([v,t])=>`<option value="${v}" ${v===(r.go||'')?'selected':''}>${t}</option>`).join('')}</select></label>`,{cls:'small',foot:`${e?'<button class="btn danger" data-del>Sil</button>':'<button class="btn" data-x>Vazgeç</button>'}<button class="btn pri" data-ok>Kaydet</button>`});
  const d=()=>{const w=val(el,'when')==='wifi';$('.rt',el).hidden=w;$('.rw',el).hidden=!w};d();el.addEventListener('change',d);if(e)$('[data-del]',el).onclick=()=>{el.close();undoTrash(r.id,r.title)};$('[data-ok]',el).onclick=()=>{const title=val(el,'title');if(!title){$('[name=title]',el).focus();return toast('Bildirim yazısını gir')}const wd=val(el,'wd').map(Number);put({...r,type:'rule',on:r.on??1,when:val(el,'when'),time:val(el,'time')||'08:00',wd:wd.length===7?[]:wd,title,go:val(el,'go')});el.close()}}

let floating=false,previousTick='';
function timerData(){
 const f=st();
 return {title:f?.p&&f.p!=='w'?PH[f.p]:f?.t||get(f?.folder)?.name||'Odaklan',remaining:mmss(left(f)),running:!!f?.end}
}
A.miniTimer=async()=>{await Desk.timerWindow(timerData());floating=true};
queueMicrotask(()=>{
Desk?.onTimer?.(toggle=>{if(toggle)A.focgo();else floating=false});
if(Desk?.timerTick)setInterval(()=>{
 if(!floating)return;
 const data=timerData(),key=JSON.stringify(data);
 if(key!==previousTick){Desk.timerTick(data);previousTick=key}
},500);
});
