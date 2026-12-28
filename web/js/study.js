import {visible,within} from './spaces.js';
import {dueCount} from './review.js';
// Ders kaynakları Notlar'daki klasörü kullanır. Okuma konumu cihaza özeldir.
import {$,esc,ic,today,hm,norm,addD,wkStart,fmt} from './util.js';
import {A,S,sheet,setSide,choose,askText,toast,render,pages,COLORS} from './ui.js';
import {all,get,put,patch,conf,setConf} from './store.js';
import {lessonsOn} from './when.js';
import {importFile} from './docs.js';

const selected=()=>visible('folder').find(f=>f.id===conf('studyFolder'));
const linked=l=>visible('folder').find(f=>f.lesson===l.id);
const title=n=>n.lock?'Kilitli not':n.title||'Adsız not';
const icon=n=>n.lock?'lock':n.pages?.some(p=>p.pdf)?'file-text':n.kind==='ink'?'pen-line':'notebook-pen';
const names=new Intl.Collator('tr',{numeric:true,sensitivity:'base'});
function contents(f){
  return visible('note').filter(n=>!n.in&&n.folder===f.id)
    .sort((a,b)=>names.compare(title(a),title(b))||a.created-b.created||a.id.localeCompare(b.id))
}
const last=f=>conf('reading:'+f.id);
const pageOf=n=>Math.min(n.pages?.length||1,conf('readPage:'+n.id,1));
function select(f){
  setConf('studyFolder',f?.id||null);
  const timer=conf('fo');
  if(!timer?.end&&!timer?.rem)setConf('fo',{...timer,p:timer?.p||'w',t:f?.name||''});
  S.ft='sayac';A.go({dataset:{v:'focus'}})
}
async function lessonFolder(l){
  if(!l)return;
  const found=linked(l);
  if(found)return found;
  const folders=visible('folder').filter(f=>!get(f.lesson)||get(f.lesson).trash);
  const id=folders.length?await choose(l.title+' · Klasör seç',[
    {v:'new',icon:'folder-plus',t:'Yeni ders klasörü oluştur'},
    ...folders.map(f=>({v:f.id,icon:'folder',t:f.name,d:'Bu klasörü derse bağla'}))
  ]):'new';
  if(id==='new')return put({type:'folder',name:l.title,color:l.color,lesson:l.id});
  if(id&&get(id))return patch(id,{lesson:l.id})
}
A.lessonFiles=async b=>{const f=await lessonFolder(get(b.dataset.id));if(f)select(f)};
A.studyHere=b=>select(get(b.dataset.id));
A.studyPick=async()=>{
  const opts=visible('lesson').map(l=>({t:l.title,d:linked(l)?.name||'Klasör bağla',icon:'graduation-cap',v:l.id}));
  for(const f of visible('folder'))if(!opts.some(x=>x.v===f.lesson))opts.push({t:f.name,icon:'folder',v:f.id});
  opts.push({t:'Yeni klasör',icon:'folder-plus',v:'new'});
  if(selected())opts.push({t:'Klasörsüz çalış',icon:'x',v:'clear'});
  const id=await choose('Ders veya klasör seç',opts);
  if(id==='clear')return select(null);
  if(id==='new'){
    const name=(await askText('Yeni klasör','Ders adı'))?.trim();
    if(name)select(put({type:'folder',name,color:COLORS[visible('folder').length%COLORS.length]}));
    return
  }
  const r=get(id);
  if(r?.type==='lesson')return A.lessonFiles({dataset:{id}});
  if(r?.type==='folder')select(r)
};
export function selectForStudy(s){
  const l=get(get(s.exam)?.lesson)||visible('lesson').find(l=>l.title===s.title);
  const f=l?linked(l):visible('folder').find(f=>f.name===s.title);
  setConf('studyFolder',f?.id||null)
}
export function resumeStudy(){
  const f=selected();if(!f||pages().length)return;
  const L=contents(f),n=L.find(n=>n.id===last(f))||L.find(n=>n.pages?.some(p=>p.pdf))||L[0];
  if(n&&!n.lock)openResource(n.id,null)
}
export function studyPanel(){
  const now=hm(Date.now()),active=lessonsOn(today()).find(x=>within(x.r)&&x.t<=now&&now<x.r.stop);

  const f=selected(),L=f?contents(f):[],current=L.find(n=>n.id===last(f));
  const button=(k,i,t)=>`<button data-a="${k}">${ic(i)}${t}</button>`;
  const minutes=f?all('focus').filter(x=>x.folder===f.id||(!x.folder&&x.title===f.name)).reduce((n,x)=>n+x.min,0):0;
  return `<section class="study-box">
    ${active?`<button class="study-pick" data-a="lessonRead" data-id="${esc(active.r.id)}">${ic('graduation-cap')}<span><small>Şu an · Notları aç</small><b>${esc(active.r.title)}</b></span>${ic('chevron-right')}</button>`:''}
    <button class="study-pick"  data-a="studyPick">${ic('folder-open')}<span><small>Ders klasörü${minutes?' · '+minutes+' dk':''}</small><b>${esc(f?.name||'Ders veya klasör seç')}</b></span>${ic('chevron-down')}</button>
    ${f?`${progressCard(f,L)}<div class="study-actions">${L.some(isPdf)?button('focusDesk','scan-line','Odak modu')+button('studyDesk','columns-2','Çalışma masası'):''}${button('studyAdd','file-plus-2','Dosya ekle')}${button('studyNew','pen-line','Yeni not')}${button('studyNotes','notebook-pen','Notlar')}${button('formulaBook','pen-line','Formüller')}${L.length?button('studyJump','list','Kaynaklar'):''}</div>
    ${L.length?`<div class="study-list">${L.map((n,i)=>`<button data-a="studyOpen" data-id="${n.id}" class="${current===n?'current':''}"><small>${i+1}</small>${ic(icon(n))}<span>${esc(title(n))}</span>${current===n?`<small>Devam${pageOf(n)>1?' · s. '+pageOf(n):''}</small>`:''}</button>`).join('')}</div>`:'<p>PDF ve notlarını ekle. Dosyalar adlarına göre sıralanır.</p>'}`:'<p>Notlarını ve PDF’lerini sayaç çalışırken sırayla aç.</p>'}
    <div class="study-actions">${button("review","copy","Kartlar · "+dueCount(f?.id))}${button("gradeCalc","graduation-cap","Final hesapla")}${button("academic","chart-column","İlerleme")}</div>
  </section>`
}
A.studyNotes=()=>{S.nf=selected()?.id||'all';S.nq='';A.go({dataset:{v:'notes'}})};
let uploading=false;
A.studyAdd=()=>{
  const f=selected();if(!f||uploading)return;
  const input=document.createElement('input');input.type='file';input.multiple=true;
  input.onchange=async()=>{
    if(uploading||!input.files.length)return;
    uploading=true;let count=0;
    try{
      for(const file of input.files){
        if(!get(f.id)||get(f.id).trash)break;
        try{await importFile(file,f.id);count++}catch(e){console.warn('Dosya eklenemedi',e)}
      }
      toast(count===input.files.length?count+' dosya eklendi':count+' / '+input.files.length+' dosya eklendi. Depolama alanını kontrol et.')
    }finally{uploading=false;render()}
  };
  input.click()
};
A.studyNew=async()=>{
  const f=selected();if(!f)return;
  const n=await A.newnote({dataset:{folder:f.id}});
  attach(f,n)
};
let opening=false;
A.studyOpen=b=>openResource(b.dataset.id,b.closest('.page'));
async function openResource(id,old){
  const f=selected(),n=get(id);if(opening||!f||!n||n.trash||n.folder!==f.id)return;
  opening=true;
  try{
    const focused=old?.classList.contains('quietDesk');
    const paired=old?.matches('.pa,.pb')&&$('.desk-return');
    if(paired)paired.closest('.page')._close();
    if(old){old._close();if(old.isConnected&&old.matches('.page'))return}
    await A.note({dataset:{id:n.id,page:pageOf(n)}});
    attach(f,n);
    if(paired&&isPdf(n)){
      const btn=$('.page.ink .study-bar [data-a=studyDesk]');
      if(btn)await openDesk(btn,focused)
    }
  }finally{opening=false}
};
function attach(f,n){
  const el=pages().find(p=>p._id===n.id);if(!el)return;
  if(n.studyStage==null&&!n.lock)patch(n.id,{studyStage:1});
  if(isPdf(n))setConf('deskPdf:'+f.id,n.id);
  setConf('reading:'+f.id,n.id);$('.study-bar',el)?.remove();
  const L=contents(f),i=L.findIndex(x=>x.id===n.id);
  const next=(j,dir,t)=>`<button class="ib" data-a="studyOpen" data-id="${L[j]?.id||''}" aria-label="${t}" ${L[j]?'':'disabled'}>${ic('chevron-'+dir)}</button>`;
  const bar=document.createElement('div');bar.className='study-bar';
  bar.innerHTML=`<button data-a="studyJump" aria-label="Klasördeki dosyalar">${ic('list')}<span>${esc(f.name)}</span> ${i+1}/${L.length}</button>
    ${isPdf(n)?deskButton():''}<button data-a="focgo" class="study-clock"></button>${next(i-1,'left','Önceki dosya')}${next(i+1,'right','Sonraki dosya')}`;
  $('.ph1',el).after(bar);A._clock();
  $('.is',el)?.addEventListener('scrollend',()=>el.matches('.page')&&el._remember?.());

}
A.studyJump=b=>{
  const f=selected();if(!f)return;
  const list=contents(f),host=b.closest('.page'),key='resourcePins:'+f.id;
  const pins=new Set(conf(key,[]).filter(id=>list.some(n=>n.id===id)));
  const el=sheet('Ders kaynakları',`<p class="hint">${esc(f.name)}</p>
    <input class="ti" type="search" placeholder="Kaynak ara" aria-label="Kaynak ara">
    <div class="resourceTypes">${[['all','Tümü'],['pdf','PDF'],['note','Notlar'],['pin','Sabitler']].map(([k,t])=>`<button class="btn sm" data-filter="${k}">${t}</button>`).join('')}</div>
    <div class="resourceList"></div>`,{cls:'resourceSheet'});
  const input=$('input',el),results=$('.resourceList',el);
  let filter='all';
  function draw(){
    const q=norm(input.value.trim());
    for(const btn of el.querySelectorAll('[data-filter]'))btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter));
    const visible=list.filter(n=>norm(title(n)).includes(q)&&(filter==='all'||(filter==='pin'?pins.has(n.id):filter==='pdf'?isPdf(n):n.kind!=='doc'&&!isPdf(n))));
    visible.sort((a,b)=>Number(pins.has(b.id))-Number(pins.has(a.id)));
    results.innerHTML=visible.map(n=>{
      const active=host?._id===n.id,pinned=pins.has(n.id);
      const detail=isPdf(n)?'PDF · '+pageOf(n)+' / '+n.pages.length:n.lock?'Kilitli':n.kind==='ink'?'Çizim':n.kind==='doc'?'Dosya':'Not';
      return `<div><button data-resource="${esc(n.id)}" ${active?'disabled':''}>${ic(icon(n))}<span>${esc(title(n))}<small>${detail}${active?' · Açık':''}</small></span></button>
      <button class="ib" data-pin="${esc(n.id)}" aria-pressed="${pinned}" aria-label="${esc(title(n))} ${pinned?'sabitlemeyi kaldır':'sabitle'}">${ic('pin')}</button></div>`
    }).join('')||'<p class="hint">Kaynak bulunamadı.</p>'
  }
  input.oninput=draw;draw();
  el.addEventListener('click',e=>{
    const k=e.target.closest('[data-filter]')?.dataset.filter;
    if(k){filter=k;draw();return}
    const id=e.target.closest('[data-pin]')?.dataset.pin;
    if(id){
      if(pins.has(id))pins.delete(id);else pins.add(id);
      setConf(key,[...pins]);draw();
      $('[data-pin="'+CSS.escape(id)+'"]',results)?.focus({preventScroll:true});return
    }
    const item=e.target.closest('[data-resource]');
    if(item&&b.isConnected){el.close();openResource(item.dataset.resource,host)}
  })
};
// PDF ve yazı notları mevcut klasörde kalır. Eşleştirme cihaza özeldir.
function isPdf(n){return n?.kind==='ink'&&!n.lock&&n.pages?.some(p=>p.pdf)}
function deskButton(){
 return `<button class="ib" data-a="studyDesk" aria-label="Ders defterini aç" title="Ders defterini aç">${ic('notebook-pen')}</button>`
}
let deskBusy=false;
A.focusDesk=b=>openDesk(b,true);
A.studyDesk=b=>openDesk(b,false);
async function openDesk(b,focused){
 const f=selected();if(!f||deskBusy)return;
 const list=contents(f),pdfs=list.filter(isPdf),host=b.closest('.page');
 const source=pdfs.find(n=>n.id===host?._id)||pdfs.find(n=>n.id===conf('deskPdf:'+f.id))||pdfs.find(n=>n.id===last(f))||pdfs[0];
 if(!source)return toast('Önce ders klasörüne bir PDF ekle.');
 const key='deskNote:'+f.id;
 let note=list.find(n=>n.id===conf(key)&&!n.lock&&n.kind==='text');
 deskBusy=true;
 try{
   if(!note){
     const options=list.filter(n=>!n.lock&&n.kind==='text');
     const id=options.length?await choose('Ders defteri',[
       {v:'new',t:'Yeni defter oluştur',icon:'plus'},
       ...options.map(n=>({v:n.id,t:title(n),icon:'notebook-pen'}))
     ]):'new';
     if(!id||!b.isConnected)return;
     note=id==='new'?put({type:'note',kind:'text',folder:f.id,title:f.name+' · Ders defteri',html:''}):get(id);
     if(!note)return;
     setConf(key,note.id)
   }
   setConf('deskPdf:'+f.id,source.id);
   if(!host)await openResource(source.id,null);
   const pdf=pages().find(p=>p._id===source.id);
   if(!pdf)return;
   if(!focused&&!host&&innerWidth<820)return;
   if(pages().some(p=>p._id===note.id))return;
   if(focused||innerWidth>=820)setSide(true);
   try{await A.note({dataset:{id:note.id}})}finally{setSide(false)}
   const editor=pages().find(p=>p._id===note.id);
   if(!editor)return;
   const bar=document.createElement('div');bar.className='study-bar desk-return';
   bar.innerHTML=`<button title="PDF’ye dön">${ic('chevron-left')}<span>${esc(title(source))}</span></button><button class="ib" aria-label="Defter değiştir">${ic('repeat')}</button>`;
   $('button',bar).onclick=()=>editor._close();
   $('.ib',bar).onclick=()=>{editor._close();setConf(key,null);const btn=$('[data-a=studyDesk]',pdf);if(btn)openDesk(btn,focused)};
   $('.ph1',editor).after(bar);
   if(focused){
     const toggle=document.createElement('button');
     toggle.className='quietToggle';
     const mode=on=>{
       pdf.classList.toggle('quietDesk',on);editor.classList.toggle('quietDesk',on);
       toggle.innerHTML=ic(on?'maximize-2':'scan-line')+(on?'Araçlar':'Odak modu');
       toggle.setAttribute('aria-pressed',String(on));
     };
     toggle.onclick=()=>mode(!pdf.classList.contains('quietDesk'));
     bar.append(toggle);mode(true);A._clock()
   }else if(innerWidth<820){const clock=document.createElement('button');clock.className='study-clock';clock.dataset.a='focgo';bar.append(clock);A._clock()}
 }finally{deskBusy=false}
}

const stages=['Başlanmadı','Çalışılıyor','Tamamlandı'];
function progressCard(f,list){
 const end=today(),start=wkStart(end,conf('first',1)),minutes=new Map();
 for(const r of all('focus'))if(r.folder===f.id&&r.date>=addD(end,-27)&&r.date<=end)
  minutes.set(r.date,(minutes.get(r.date)||0)+(+r.min||0));
 const total=[...minutes].reduce((sum,[d,m])=>sum+(d>=start?m:0),0);
 const count=list.filter(n=>n.studyStage===2).length,goal=f.weekGoal||0;
 const upcoming=all('exam').filter(e=>e.date>=end&&((f.lesson&&e.lesson===f.lesson)||e.title===f.name)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const plan=upcoming&&all('study').filter(x=>x.exam===upcoming.id);
 const history=Array.from({length:28},(_,i)=>{
  const d=addD(end,i-27),m=minutes.get(d)||0;
  return `<i title="${fmt(d,'g')} · ${m} dk" style="--level:${m?Math.min(100,25+m):0}%"></i>`
 }).join('');
 return `<div class="courseProgress">
 <button data-a="weekGoal" class="weekGoal"><span>Bu hafta <b>${total} dk</b></span><span>${goal?goal+' dk hedef':'Hedef koy'} ${ic('chevron-right')}</span></button>
 ${goal?`<progress value="${Math.min(total,goal)}" max="${goal}"></progress>`:''}
 <details><summary>Son 28 gün · ${[...minutes.values()].reduce((a,b)=>a+b,0)} dk</summary><div class="studyHeat">${history}</div><small>Renk koyulaştıkça çalışma süresi artar.</small></details>
 ${upcoming?`<button class="weekRow" data-a="${plan.length?'openPlan17':'mkplan'}" data-id="${esc(upcoming.id)}"><span>Sınav · ${fmt(upcoming.date,'g')}</span><b>${plan.length?plan.filter(x=>x.done).length+' / '+plan.length+' oturum':'Planla'}</b></button>`:''}
 ${list.length?`<button class="weekRow" data-a="resourceProgress"><span>Kaynak ilerlemesi</span><b>${count} / ${list.length}</b>${ic('chevron-right')}</button>`:''}
 </div>`
}
A.openPlan17=()=>{setConf('ders',true);S.ft='plan';render()};
A.weekGoal=async()=>{
 const f=selected();if(!f)return;
 const value=await askText('Haftalık hedef','Dakika · 0 ile hedefi kaldır',String(f.weekGoal||180),{type:'number',yes:'Kaydet'});
 if(value==null)return;
 if(!value.trim()||!Number.isInteger(+value)||+value<0||+value>10080)return toast('0 ile 10080 arasında tam dakika gir.');
 patch(f.id,{weekGoal:+value});render()
};
A.resourceProgress=()=>{
 const f=selected();if(!f)return;
 const rows=contents(f);
 const el=sheet('Kaynak ilerlemesi',rows.map((n,i)=>`<label class="f"><span>${esc(title(n))}</span><select data-stage="${i}">${stages.map((t,k)=>`<option value="${k}" ${k===(n.studyStage||0)?'selected':''}>${t}</option>`).join('')}</select></label>`).join(''),{cls:'small',foot:'<button class="btn pri" data-x>Tamam</button>'});
 el.onchange=e=>{const n=rows[e.target.dataset.stage];if(n)patch(n.id,{studyStage:+e.target.value})}
};
A.formulaBook=async()=>{
 const f=selected();if(!f)return;
 const n=contents(f).find(n=>n.formulaBook)||put({type:'note',kind:'text',folder:f.id,title:f.name+' · Formüller',formulaBook:true,html:''});
 await openResource(n.id,null)
};
