// Ders kaynakları Notlar'daki klasörü kullanır. Okuma konumu cihaza özeldir.
import {$,esc,ic,today,hm} from './util.js';
import {A,S,choose,askText,toast,render,pages,COLORS} from './ui.js';
import {all,get,put,patch,conf,setConf} from './store.js';
import {lessonsOn} from './when.js';
import {importFile} from './docs.js';

const selected=()=>all('folder').find(f=>f.id===conf('studyFolder'));
const linked=l=>all('folder').find(f=>f.lesson===l.id);
const title=n=>n.lock?'Kilitli not':n.title||'Adsız not';
const icon=n=>n.lock?'lock':n.pages?.some(p=>p.pdf)?'file-text':n.kind==='ink'?'pen-line':'notebook-pen';
const names=new Intl.Collator('tr',{numeric:true,sensitivity:'base'});
function contents(f){
  return all('note').filter(n=>!n.in&&n.folder===f.id)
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
  const folders=all('folder').filter(f=>!get(f.lesson)||get(f.lesson).trash);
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
  const opts=all('lesson').map(l=>({t:l.title,d:linked(l)?.name||'Klasör bağla',icon:'graduation-cap',v:l.id}));
  for(const f of all('folder'))if(!opts.some(x=>x.v===f.lesson))opts.push({t:f.name,icon:'folder',v:f.id});
  opts.push({t:'Yeni klasör',icon:'folder-plus',v:'new'});
  if(selected())opts.push({t:'Klasörsüz çalış',icon:'x',v:'clear'});
  const id=await choose('Ders veya klasör seç',opts);
  if(id==='clear')return select(null);
  if(id==='new'){
    const name=(await askText('Yeni klasör','Ders adı'))?.trim();
    if(name)select(put({type:'folder',name,color:COLORS[all('folder').length%COLORS.length]}));
    return
  }
  const r=get(id);
  if(r?.type==='lesson')return A.lessonFiles({dataset:{id}});
  if(r?.type==='folder')select(r)
};
export function selectForStudy(s){
  const l=get(get(s.exam)?.lesson)||all('lesson').find(l=>l.title===s.title);
  const f=l?linked(l):all('folder').find(f=>f.name===s.title);
  setConf('studyFolder',f?.id||null)
}
export function resumeStudy(){
  const f=selected();if(!f||pages().length)return;
  const L=contents(f),n=L.find(n=>n.id===last(f))||L.find(n=>n.pages?.some(p=>p.pdf))||L[0];
  if(n&&!n.lock)openResource(n.id,null)
}
export function studyPanel(){
  const now=hm(Date.now()),active=lessonsOn(today()).find(x=>x.t<=now&&now<x.r.stop);

  const f=selected(),L=f?contents(f):[],current=L.find(n=>n.id===last(f));
  const button=(k,i,t)=>`<button data-a="${k}">${ic(i)}${t}</button>`;
  const minutes=f?all('focus').filter(x=>x.folder===f.id||(!x.folder&&x.title===f.name)).reduce((n,x)=>n+x.min,0):0;
  return `<section class="study-box">
    ${active?`<button class="study-pick" data-a="lessonRead" data-id="${esc(active.r.id)}">${ic('graduation-cap')}<span><small>Şu an · Notları aç</small><b>${esc(active.r.title)}</b></span>${ic('chevron-right')}</button>`:''}
    <button class="study-pick"  data-a="studyPick">${ic('folder-open')}<span><small>Ders klasörü${minutes?' · '+minutes+' dk':''}</small><b>${esc(f?.name||'Ders veya klasör seç')}</b></span>${ic('chevron-down')}</button>
    ${f?`<div class="study-actions">${button('studyAdd','file-plus-2','Dosya ekle')}${button('studyNew','pen-line','Yeni not')}${button('studyNotes','notebook-pen','Notlar')}</div>
    ${L.length?`<div class="study-list">${L.map((n,i)=>`<button data-a="studyOpen" data-id="${n.id}" class="${current===n?'current':''}"><small>${i+1}</small>${ic(icon(n))}<span>${esc(title(n))}</span>${current===n?`<small>Devam${pageOf(n)>1?' · s. '+pageOf(n):''}</small>`:''}</button>`).join('')}</div>`:'<p>PDF ve notlarını ekle. Dosyalar adlarına göre sıralanır.</p>'}`:'<p>Notlarını ve PDF’lerini sayaç çalışırken sırayla aç.</p>'}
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
    if(old){old._close();if(old.matches('.page'))return}
    await A.note({dataset:{id:n.id,page:pageOf(n)}});
    attach(f,n)
  }finally{opening=false}
};
function attach(f,n){
  const el=pages().find(p=>p._id===n.id);if(!el)return;
  setConf('reading:'+f.id,n.id);$('.study-bar',el)?.remove();
  const L=contents(f),i=L.findIndex(x=>x.id===n.id);
  const next=(j,dir,t)=>`<button class="ib" data-a="studyOpen" data-id="${L[j]?.id||''}" aria-label="${t}" ${L[j]?'':'disabled'}>${ic('chevron-'+dir)}</button>`;
  const bar=document.createElement('div');bar.className='study-bar';
  bar.innerHTML=`<button data-a="studyJump" aria-label="Klasördeki dosyalar">${ic('list')}<span>${esc(f.name)}</span> ${i+1}/${L.length}</button>
    <button data-a="focgo" class="study-clock"></button>${next(i-1,'left','Önceki dosya')}${next(i+1,'right','Sonraki dosya')}`;
  $('.ph1',el).after(bar);A._clock();
  $('.is',el)?.addEventListener('scrollend',()=>el.matches('.page')&&el._remember?.());

}
A.studyJump=async b=>{
  const f=selected();if(!f)return;
  const id=await choose(f.name,contents(f).map((n,i)=>({t:(i+1)+'. '+title(n),icon:icon(n),v:n.id})));
  if(id&&b.isConnected&&id!==b.closest('.page')._id)openResource(id,b.closest('.page'))
};
