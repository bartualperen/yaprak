// Each commit replaces only the current page reference. The imported file and ink stay intact.
import {$,$$,esc,ic} from './util.js';
import {A,ask,sheet,toast,openDialogs} from './ui.js';
import {addFile,getBlob} from './store.js';
import {readImage,pastedImages} from './clipboard.js';
import {view} from './pdfx.js';

async function renderPreview(canvas,page,v){
 const scale=Math.min(1.6,Math.sqrt(3200000/(v.width*v.height)));
 canvas.width=Math.ceil(v.width*scale);canvas.height=Math.ceil(v.height*scale);
 await page.render({canvasContext:canvas.getContext('2d'),viewport:v,transform:[scale,0,0,scale,0,0]}).promise
}
function workerFor(blob,number){
 const w=new Worker(new URL('./pdf-worker.js',import.meta.url),{type:'module'});
 let cancel,stopped=false;
 function close(){
  stopped=true;w.terminate();cancel?.()
 }
 function send(data,transfer=[]){
  return new Promise((ok,no)=>{
   if(stopped)return no(Error('Sayfa kapatıldı.'));
   const finish=()=>{clearTimeout(timeout);cancel=null;w.onmessage=w.onerror=null};
   const timeout=setTimeout(()=>{finish();close();no(Error('Sayfa zamanında açılamadı.'))},45000);
   cancel=()=>{finish();no(Error('Sayfa kapatıldı.'))};
   w.onerror=()=>{finish();no(Error('PDF motoru başlatılamadı.'))};
   w.onmessage=({data})=>{finish();if(data.error)no(Error(data.error));else ok(data)};
   try{w.postMessage(data,transfer)}catch(e){finish();no(e)}
  })
 }
 return {
  async list(){const file=await blob.arrayBuffer();return (await send({file,number},[file])).list},
  async extract(index){
   const {image}=await send({extract:index});
   const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
   c.getContext('2d').putImageData(image,0,0);
   return new Promise(resolve=>c.toBlob(resolve))
  },
  async edit(data){return (await send(data)).pdf},
  close
 }
}
function position(obj,v){
 const [x,y,x2,y2]=v.convertToViewportRectangle(obj.box);
 return {x:Math.min(x,x2),y:Math.min(y,y2),w:Math.abs(x-x2),h:Math.abs(y-y2)}
}
async function pixels(file){
 const img=await createImageBitmap(file);
 try{
  const c=document.createElement('canvas'),scale=Math.min(1,2200/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);
  return g.getImageData(0,0,c.width,c.height)
 }finally{img.close()}
}
async function readPage(canvas){
 const el=sheet('Sayfadan metin al','<p class="hint">Cihazda okunuyor…</p><textarea rows="8" hidden aria-label="Okunan metin"></textarea>',{foot:'<button class="btn pri" data-note disabled>Nota kaydet</button>'});
 const box=$('textarea',el),info=$('.hint',el);
 try{
  const text=await (await import('./fis.js')).readText(canvas);
  if(!text.trim())throw Error();
  info.textContent='Okunan metni kontrol et. Yeni bir yazı notu olarak kaydedilecek.';
  box.hidden=false;box.value=text;
  const button=$('[data-note]',el);button.disabled=false;button.onclick=()=>{
   const value=box.value.trim();if(!value)return;
   el.close();A.newnote({dataset:{kind:'text',title:value.split('\n')[0].slice(0,60),html:value.split('\n').map(x=>'<p>'+esc(x)+'</p>').join('')}})
  }
 }catch{info.textContent='Bu sayfadan yazı okunamadı.'}
}
// Keep a single editable page in memory. The reader owns scrolling, zoom and undo history.
const button=(key,icon,label,caption='')=>`<button type="button" data-${key} title="${label}" aria-label="${label}">${ic(icon)}${caption}</button>`;
const measure=document.createElement('canvas').getContext('2d');
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
export function editPdfPage(editor,first,commit,exit,currentPage){
 const root=editor.el,sc=$('.is',root),pages=$('.iw',root);
 const events=new AbortController(),{signal}=events;
 const bar=document.createElement('div');
 bar.className='pdfBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','PDF düzenle');
 bar.innerHTML=`<div class="pdfFields"></div><span class="pdfStatus" role="status"></span>
  <div class="pdfActions">${button('ocr','scan-line','Metni tara (OCR)')}${button('base','rotate-ccw','Özgün sayfaya dön')}
  ${button('drop','trash-2','Nesneyi sil')}${button('cancel','x','Seçimi iptal et')}${button('submit','check','Değişikliği kaydet')}
  <button data-done>Bitti</button></div>`;
 sc.before(bar);root.classList.add('editingPdf');
 const actions=$('.pdfActions',bar),header=$('.ph1',root);
 const q=s=>$(s,bar)||$(s,actions),fields=q('.pdfFields'),status=q('.pdfStatus');
 let scrollTimer,pendingPoint;
 let page,index,frame,marks,worker,src,original,list=[],revision=0,busy=false,selection,drag,raf,loaded=false;
 const observe=new ResizeObserver(()=>{if(selection)positionSelection()});
 function controls(){
  const active=!!selection,host=active?header:bar;
  if(actions.parentNode!==host)host.append(actions);
  root.classList.toggle('pdfActive',active);
  for(const k of ['drop','cancel','submit'])q('[data-'+k+']').hidden=!active;
  q('[data-base]').hidden=active||!page?.pdfBase;
  q('[data-ocr]').hidden=active||!src;
  q('[data-done]').hidden=active;
  fields.hidden=!active;status.hidden=active;
  status.textContent=loaded?(list.length?'Metin veya görsel seç':'Düzenlenebilir nesne yok'):'Sayfa açılıyor…'
 }
 function lock(flag){
  busy=flag;bar.inert=flag;actions.inert=flag;bar.setAttribute('aria-busy',String(flag));
  root.classList.toggle('pdfBusy',flag);
  if(marks)marks.inert=flag
 }
 function clear(){
  cancelAnimationFrame(raf);drag=null;
  if(selection){
   if(selection.url)URL.revokeObjectURL(selection.url);
   selection.mark.classList.remove('chosen','moved');selection.box.remove();selection=null
  }
  fields.replaceChildren();controls()
 }
 function release(){
  revision++;worker?.close();worker=null;observe.disconnect();clear();marks?.remove();marks=null;list=[];src=null;loaded=false
 }
 function close(){
  events.abort();clearTimeout(scrollTimer);release();bar.remove();root.classList.remove('editingPdf','pdfBusy','pdfActive')
 }
 function valid(){return !signal.aborted&&editor.pages[index]===page&&frame.isConnected}
 function hitAt(x,y){
  let image=-1;
  for(let j=list.length-1;j>=0;j--){
   const {rect:r,type}=list[j];
   if(x<r.x||x>r.x+r.w||y<r.y||y>r.y+r.h)continue;
   if(type==='text')return j;
   if(image===-1)image=j
  }
  return image
 }
 function draw(){
  marks=document.createElement('div');marks.className='pdfMarks';
  marks.innerHTML=list.map((o,j)=>{
   const r=o.rect=position(o,src.v);
   const label=o.type==='text'?esc(o.value.slice(0,72)):'Görsel '+(j+1);
   return `<button class="pdfTarget ${o.type}" data-hit="${j}" aria-label="${label}" style="left:${r.x/10}%;top:${100*r.y/src.v.height}%;width:${r.w/10}%;height:${100*r.h/src.v.height}%"></button>`
  }).join('');
  frame.append(marks);observe.observe(frame);loaded=true;controls()
 }
 async function load(i,point){
  release();const token=revision;
  pendingPoint=point;index=i;page=editor.pages[i];frame=pages.children[i];controls();
  if(!page?.pdf){status.textContent='Bir PDF sayfası seç';return}
  try{
   const [source,blob]=await Promise.all([view(page),getBlob(page.pdf.file)]);
   if(token!==revision||!valid())return;
   if(!source||!blob)throw Error('PDF sayfasına erişilemiyor.');
   src=source;controls();
   worker=workerFor(blob,page.pdf.n);
   const [objects,text]=await Promise.all([worker.list(),page.pdfBase?page.pdfBaseText:
    src.pg.getTextContent().then(t=>t.items.map(x=>x.str).join(' ').slice(0,60000)).catch(()=>'')]);
   if(token!==revision||!valid())return;
   list=objects;original=text||'';draw();
   if(pendingPoint){
    const [x,y]=pendingPoint;pendingPoint=null;
    const hit=hitAt(x,y);
    if(hit>=0)select(hit)
   }
  }catch(e){
   if(token!==revision)return;
   worker?.close();status.textContent=e.message||'PDF açılamadı.'
  }
 }
 function textChange(){
  return {value:selection.box.value,font:q('[name=font]').value,size:Number(q('[name=size]').value),
   color:q('[name=color]').value,align:q('[name=align]').value}
 }
 function positionSelection(){
  if(!selection)return;
  const {o,box,dx,dy,ratio}=selection,r=o.rect;
  if(o.type==='image'){
   Object.assign(box.style,{left:(r.x+dx+r.w*(1-ratio)/2)/10+'%',top:(r.y+dy+r.h*(1-ratio)/2)*100/src.v.height+'%',
    width:r.w*ratio/10+'%',height:r.h*ratio*100/src.v.height+'%'});
   q('output').textContent='%'+Math.round(ratio*100);return
  }
  const {font,value,size,color,align}=textChange();
  const k=frame.clientWidth/1000,px=clamp((size||o.size)*src.v.scale*k,14,460);
  const family=font.startsWith('serif')?'Serif':'Sans';
  const face=px+'px pdf'+family+(font.endsWith('b')?'B':'')+', '+(family==='Sans'?'sans-serif':'serif');
  measure.font=face;
  const w=Math.min(frame.clientWidth-6,Math.max(54,r.w*k+6,measure.measureText(value).width+12));
  const offset=align==='left'?0:align==='right'?1:.5;
  Object.assign(box.style,{font:face,color,textAlign:align,width:w+'px',height:Math.max(px*1.22,r.h*k+3)+'px',
   left:clamp(r.x*k+(r.w*k-w)*offset-2,3,frame.clientWidth-w-3)+'px',top:Math.max(1,(r.y+r.h/2)*k)+'px'})
 }
 function replace(file){
  if(!file||selection?.o.type!=='image')return;
  if(selection.url)URL.revokeObjectURL(selection.url);
  selection.mark.classList.add('moved');selection.snapshot?.remove();selection.file=file;selection.url=URL.createObjectURL(file);
  selection.box.style.backgroundImage='url("'+selection.url+'")';selection.dirty=true
 }
 function select(j){
  if(!valid()||!list[j])return;
  clear();
  const o=list[j],text=o.type==='text',mark=marks.children[j],box=document.createElement(text?'input':'div');
  selection={o,mark,box,dx:0,dy:0,ratio:1};mark.classList.add('chosen');
  box.className='pdfSelection '+o.type;
  marks.append(box);
  if(text){
   fields.innerHTML=`<select name="font" aria-label="Yazı tipi"><option value="sans">Sans</option><option value="sansb">Sans kalın</option><option value="serif">Serif</option><option value="serifb">Serif kalın</option></select>
    <input name="size" type="number" min="1" max="500" step=".5" value="${o.size}" aria-label="Punto" title="Punto">
    <input name="color" type="color" aria-label="Yazı rengi" value="${o.color}">
    <select name="align" aria-label="Hizalama"><option value="left">Sol</option><option value="center">Orta</option><option value="right">Sağ</option></select>`;
   q('[name=font]').value=o.font||'sans';
   box.name='value';box.value=o.value;box.autocomplete='off';box.setAttribute('aria-label','PDF metni');
   box.oninput=()=>{selection.dirty=true;positionSelection()}
  }else{
   fields.innerHTML=`<label class="pdfPick">${ic('replace')}Değiştir<input name="photo" aria-label="Görsel değiştir" type="file" accept="image/*"></label>
    ${button('crop','scan-line','Kırp','Kırp')}${button('paste','copy','Görsel yapıştır')}
    <input type="range" name="ratio" min="10" max="240" value="100" aria-label="Görsel boyutu"><output>%100</output>`;
   q('[name=photo]').onchange=e=>replace(e.target.files[0]);
   q('[data-paste]').onclick=async()=>{const current=selection;try{const f=await readImage();if(current===selection)replace(f)}catch{toast('Panodan görsel okunamadı.')}};
   q('[data-crop]').onclick=crop;
   box.tabIndex=0;box.setAttribute('aria-label','Görseli sürükle veya yön tuşlarını kullan');
   box.innerHTML=['nw','ne','sw','se'].map(k=>`<i data-corner="${k}"></i>`).join('');
   box.onpointerdown=beginDrag;box.onpointermove=move;
   box.onpointerup=box.onpointercancel=()=>{drag=null}
  }
  controls();positionSelection();box.focus({preventScroll:true});
  if(text){box.select();document.fonts.load(measure.font).then(()=>{if(selection?.box===box)positionSelection()}).catch(()=>{})}
 }
 fields.oninput=e=>{
  if(!selection||e.target.type==='file')return;
  selection.dirty=true;
  if(e.target.name==='ratio')resize(+e.target.value/100);
  else positionSelection()
 };
 async function crop(){
  lock(true);
  try{
   const file=selection.file||await worker.extract(selection.o.i);
   const {cropOne}=await import('./scan.js');
   if(!valid())return;
   const canvas=await cropOne(file,'Görseli kırp','Kırp',true);
   if(canvas&&valid())replace(await new Promise(resolve=>canvas.toBlob(resolve)))
  }catch{if(valid())toast('Görsel kırpılamadı.')}finally{lock(false)}
 }
 function ghost(){
  const s=selection;
  if(s.file||s.snapshot)return;
  const c=$('.c0',frame),r=s.o.rect,k=c.width/1000;
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.min(1400,Math.ceil(r.w*k)));canvas.height=Math.max(1,Math.min(1400,Math.ceil(r.h*k)));
  canvas.getContext('2d').drawImage(c,r.x*k,r.y*k,r.w*k,r.h*k,0,0,canvas.width,canvas.height);
  s.mark.classList.add('moved');s.snapshot=canvas;s.box.prepend(canvas)
 }
 function resize(ratio,dx=selection.dx,dy=selection.dy){
  const s=selection,r=s.o.rect;
  ghost();s.dirty=true;s.ratio=clamp(ratio,.1,2.4);
  s.dx=clamp(dx,-r.x-r.w/2,1000-r.x-r.w/2);
  s.dy=clamp(dy,-r.y-r.h/2,src.v.height-r.y-r.h/2);
  q('[name=ratio]').value=Math.round(s.ratio*100);
  cancelAnimationFrame(raf);raf=requestAnimationFrame(positionSelection)
 }
 function beginDrag(e){
  if(e.button!==0||busy)return;
  e.preventDefault();e.stopPropagation();selection.box.focus({preventScroll:true});selection.box.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,k:1000/frame.clientWidth,dx:selection.dx,dy:selection.dy,ratio:selection.ratio,corner:e.target.dataset.corner,id:e.pointerId}
 }
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const {x,y,k,dx,dy,ratio,corner}=drag,a=(e.clientX-x)*k,b=(e.clientY-y)*k;
  if(!corner)return resize(ratio,dx+a,dy+b);
  const {w,h}=selection.o.rect,u=corner.endsWith('e')?w:-w,v=corner.startsWith('s')?h:-h;
  const delta=clamp(ratio+(a*u+b*v)/(w*w+h*h),.1,2.4)-ratio;
  resize(ratio+delta,dx+delta*u/2,dy+delta*v/2)
 }
 async function apply(remove=false){
  if(busy||!valid())return false;
  if(!selection||(!remove&&!selection.dirty)){clear();return true}
  const s=selection,change={...s.o,remove};
  if(!remove&&s.o.type==='text'){
   Object.assign(change,textChange());
   if(!change.value.trim()||change.size<1||change.size>500){toast('Metin ve 1–500 arasında bir punto gir. Silmek için çöp kutusunu kullan.');return false}
  }
  lock(true);
  try{
   if(!remove&&s.o.type==='image'){
    const a=src.v.convertToPdfPoint(0,0),b=src.v.convertToPdfPoint(s.dx,s.dy);
    change.dx=b[0]-a[0];change.dy=b[1]-a[1];change.ratio=s.ratio;
    if(s.file)change.image=await pixels(s.file)
   }
   const data=await worker.edit(change);worker.close();
   if(!valid())return false;
   const result=new Blob([data],{type:'application/pdf'});
   const js=await import('../lib/pdf.min.mjs');
   const task=js.getDocument({data,isEvalSupported:false});
   let text;
   try{
    const pg=await (await task.promise).getPage(1);
    text=(await pg.getTextContent()).items.map(i=>i.str).join(' ').slice(0,60000)
   }finally{await task.destroy()}
   if(!valid())return false;
   const file=await addFile(result,'Sayfa-'+(index+1)+'.pdf');
   if(!valid())return false;
   const ok=await commit(index,page,{...page,pdf:{file,n:1},pdfSearch:text,pdfBaseText:original,pdfBase:page.pdfBase||page.pdf});
   if(!signal.aborted)await load(index);
   return ok
  }catch(e){
   if(!signal.aborted){
    toast('Düzenleme kaydedilemedi. Sayfayı ve boş alanı kontrol et.');
    // The worker may have already modified its scratch page. Retry with the stored PDF.
    worker?.close();
    try{
     const blob=await getBlob(page.pdf.file);if(!valid())return false;
     worker=workerFor(blob,page.pdf.n);await worker.list()
    }catch{if(valid())await load(index)}
   }
   return false
  }finally{lock(false)}
 }
 function finish(){
  if(!busy&&!signal.aborted)exit()
 }
 function back(){
  if(busy)return;
  if(selection)clear();else exit()
 }
 q('[data-done]').onclick=finish;q('[data-cancel]').onclick=clear;
 q('[data-submit]').onclick=()=>apply();q('[data-drop]').title='Sil · Gizli bilgileri kalıcı olarak karartmaz';
 q('[data-drop]').onclick=()=>apply(true);
 q('[data-base]').onclick=async()=>{
  if(!page.pdfBase||busy||!await ask('Özgün sayfa','Bu sayfadaki PDF düzenlemeleri geri alınır. Kalem ve ek notların korunur.','Geri dön')||!valid())return;
  lock(true);
  try{
   await commit(index,page,{...page,pdf:page.pdfBase,pdfBase:null,pdfBaseText:null,pdfSearch:null});
   if(!signal.aborted)await load(index)
  }finally{lock(false)}
 };
 q('[data-ocr]').onclick=async()=>{
  if(!src||busy)return;
  lock(true);
  try{
   const c=document.createElement('canvas');await renderPreview(c,src.pg,src.v);
   if(valid()){exit();readPage(c)}
  }catch{toast('Sayfa okunamadı.')}finally{lock(false)}
 };
 // Switch only after scrolling stops. Do not displace a pending selection.
 sc.addEventListener('scroll',()=>{
  clearTimeout(scrollTimer);
  scrollTimer=setTimeout(()=>{
   if(signal.aborted||selection||busy||editor.g||!valid())return;
   const a=frame.getBoundingClientRect(),b=sc.getBoundingClientRect();
   if(a.bottom<=b.top+10||a.top>=b.bottom-10)load(currentPage())
  },220)
 },{signal,passive:true});
 sc.addEventListener('click',async e=>{
  const pg=e.target.closest('.ip');
  if(!pg||busy||e.target.closest('.pdfSelection'))return;
  const i=Number(pg.dataset.p),target=e.target.closest('[data-hit]');
  if(i===index&&!selection?.dirty&&target)return select(+target.dataset.hit);
  if(i===index&&selection&&!target){await apply();return}
  const rect=pg.getBoundingClientRect();
  const point=[(e.clientX-rect.left)*1000/rect.width,(e.clientY-rect.top)*1000/rect.width];
  if(!loaded&&i===index){pendingPoint=point;return}
  if(selection&&!await apply())return;
  if(signal.aborted)return;
  if(i!==index)return load(i,point);
  if(target&&loaded){
   const j=hitAt(...point);
   if(j>=0)select(j)
  }
 },{signal});
 // Keep the text caret above the on-screen keyboard when the viewport shrinks.
 const viewport=new ResizeObserver(()=>{
  if(selection?.o.type!=='text'||document.activeElement!==selection.box)return;
  const input=selection.box.getBoundingClientRect(),r=sc.getBoundingClientRect();
  if(input.bottom>r.bottom-25||input.top<r.top)selection.box.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
 });
 viewport.observe(sc);signal.addEventListener('abort',()=>viewport.disconnect(),{once:true});
 root.addEventListener('keydown',e=>{
  if(openDialogs()||e.isComposing)return;
  const key=e.key;
  if(key==='Escape'){e.stopPropagation();e.preventDefault();back();return}
  if(!selection||busy)return;
  const s=selection;
  if(key==='Enter'&&e.target.matches('input:not([type=file]),.pdfSelection')){e.preventDefault();apply()}
  if(s.o.type==='text'&&(e.ctrlKey||e.metaKey)&&key.toLowerCase()==='b'){
   e.preventDefault();const f=q('[name=font]');f.value=f.value.endsWith('b')?f.value.slice(0,-1):f.value+'b';
   s.dirty=true;positionSelection()
  }
  if(s.o.type==='image'&&e.target===s.box){
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key];
   if(d){e.preventDefault();const step=e.shiftKey?10:1;resize(s.ratio,s.dx+step*d[0],s.dy+step*d[1])}
   if(key==='Delete'||key==='Backspace'){e.preventDefault();apply(true)}
  }
 },{signal});
 root.addEventListener('paste',e=>{
  if(busy||selection?.o.type!=='image')return;
  const [file]=pastedImages(e.clipboardData);if(file){e.preventDefault();replace(file)}
 },{signal});
 load(first);
 return {close,back,get busy(){return busy},get selected(){return !!selection},reload(){load(Math.min(index,editor.pages.length-1))}}
}
