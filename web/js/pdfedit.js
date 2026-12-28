// Each commit replaces only the current page reference. The imported file and ink stay intact.
import {$,$$,esc,ic} from './util.js';
import {A,ask,sheet} from './ui.js';
import {addFile,getBlob} from './store.js';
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
export async function editPdfPage(p,index,commit){
 let worker,closed=false,sourceURL,previewDoc,busy=false,ready=null,selected=null;
 const el=sheet('PDF düzenle · '+(index+1)+'. sayfa',`<div class="pdfWork">
 <div class="pdfStage"><div class="pdfFrame"><canvas class="origin"></canvas><div class="marks"></div><canvas class="result" hidden></canvas></div></div>
 <div class="pdfProps">
 <div class="pdfTypes"><button data-mode="text">${ic('type')}Metin</button><button data-mode="image">${ic('image')}Görsel</button></div>
 <div class="pdfFields"></div><p role="status">Sayfa hazırlanıyor…</p>
 <div class="pdfOptions"><button class="btn sm" data-ocr disabled>Metni tara (OCR)</button>${p.pdfBase?'<button class="btn sm" data-base>Özgün sayfaya dön</button>':''}</div></div></div>`,
 {cls:'pdfObjectSheet',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn danger" data-drop hidden>Sil</button><button class="btn pri" data-submit disabled>Önizle</button>',
 onclose(){closed=true;worker?.close();previewDoc?.destroy();if(sourceURL)URL.revokeObjectURL(sourceURL)}});
 const q=s=>$(s,el),status=q('[role=status]'),submit=q('[data-submit]'),drop=q('[data-drop]'),fields=q('.pdfFields'),marks=q('.marks'),canvas=q('.origin'),frame=q('.pdfFrame');
 const fail=e=>{status.textContent=e.message||'Sayfa düzenlenemedi.';busy=false;submit.disabled=true;drop.hidden=true};
 const lock=flag=>{busy=flag;submit.disabled=flag;drop.disabled=flag;q('.pdfWork').inert=flag};
 let pdfBaseText=p.pdfBaseText||'',data,blob,v,mode='text',dx=0,dy=0,ratio=1,replacement=null;
 function highlight(){
  if(!selected)return;
  const r=position(selected,v),mark=q('[data-index="'+selected.i+'"]');
  mark.style.transform='translate('+dx/r.w*100+'%,'+dy/r.h*100+'%) scale('+ratio+')';
  mark.classList.add('chosen')
 }
 function select(o){
  if(!o||busy)return;
  selected=o;dx=dy=0;ratio=1;replacement=null;
  for(const m of $$('.chosen',el)){m.classList.remove('chosen');m.style.transform='';m.style.backgroundImage=''}
  highlight();
  const current=data.filter(a=>a.type===mode),text=mode==='text';
  fields.innerHTML=`<label class="f"><span>${text?'Metin':'Görsel'} seç · ${current.length}</span><select name="object">${current.map((x,i)=>`<option value="${x.i}" ${o===x?'selected':''}>${i+1}. ${text?esc(x.value.slice(0,54)):'Görsel'}</option>`).join('')}</select></label>
  ${text?`<label class="f"><span>Metin</span><input name="value" value="${esc(o.value)}" autocomplete="off"></label>
  <div class="fontFields"><label>Yazı tipi<select name="font"><option value="sans">Sans</option><option value="sansb">Sans kalın</option><option value="serif">Serif</option><option value="serifb">Serif kalın</option></select></label>
  <label>Punto<input name="size" type="number" min="1" max="500" step=".5" value="${o.size}"></label><label>Renk<input type="color" name="color" value="${o.color}"></label></div>
  <label class="f"><span>Hizalama</span><select name="align"><option value="left">Sol</option><option value="center">Orta</option><option value="right">Sağ</option></select></label>`:
  `<div class="photoActions"><label class="btn sm">${ic('image')}Görsel seç<input name="photo" type="file" accept="image/*"></label><button class="btn sm" data-crop>${ic('scan-line')}Kırp</button></div><label class="f"><span>Boyut · <output>%100</output></span><input name="ratio" type="range" min="10" max="240" value="100"></label>`}`;
  q('[name=object]').onchange=e=>select(data.find(x=>x.i===Number(e.target.value)));
  status.textContent=text?'Yeni metin seçtiğin yazı tipiyle yazılır. Taşmaları önizlemede kontrol et.':'Taşımak için seçili görseli sürükle. Yeni görsel seçersen aynı çerçeveye sığdırılır.';
  submit.disabled=false;drop.hidden=false;
  if(!text){
   q('[name=ratio]').oninput=e=>{ratio=Number(e.target.value)/100;q('output').textContent='%'+e.target.value;highlight()};
   const replace=file=>{
    replacement=file;
    if(sourceURL)URL.revokeObjectURL(sourceURL);
    sourceURL=replacement?URL.createObjectURL(replacement):'';
    q('[data-index="'+o.i+'"]').style.backgroundImage=sourceURL?'url("'+sourceURL+'")':''
   };
   q('[name=photo]').onchange=e=>replace(e.target.files[0]);
   q('[data-crop]').onclick=async()=>{
    if(busy)return;
    lock(true);
    try{
     const file=replacement||await worker.extract(o.i);
     if(closed)return;
     const {cropOne}=await import('./scan.js');
     const crop=await cropOne(file,'Görseli kırp','Kırp',true);
     if(crop&&!closed)replace(await new Promise(resolve=>crop.toBlob(resolve)))
    }catch{status.textContent='Görsel kırpılamadı.'}finally{lock(false)}
   }
  }
 }
 function show(type){
  mode=type;fields.innerHTML='';selected=null;drop.hidden=true;submit.disabled=true;
  for(const b of $$('[data-mode]',el))b.setAttribute('aria-pressed',String(b.dataset.mode===type));
  const list=data.filter(x=>x.type===type);
  marks.innerHTML=list.map((o,i)=>{
   const r=position(o,v);
   return `<button class="obj ${type}" data-index="${o.i}" aria-label="${type==='text'?esc(o.value.slice(0,60)):'Görsel '+(i+1)}" style="left:${r.x*100/v.width}%;top:${r.y*100/v.height}%;width:${r.w*100/v.width}%;height:${r.h*100/v.height}%"></button>`
  }).join('');
  if(list.length)select(list[0]);else status.textContent=type==='text'?'Düzenlenebilir metin yok. Tarama sayfasındaki yazıyı OCR ile nota aktarabilirsin.':'Bu sayfada bağımsız bir görsel bulunamadı.'
 }
 let drag;
 marks.onpointerdown=e=>{
  if(!e.target.matches('.chosen.image'))return;
  e.target.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,dx,dy}
 };
 marks.onpointermove=e=>{
  if(!drag||!e.target.hasPointerCapture(e.pointerId))return;
  const s=v.width/frame.clientWidth,r=position(selected,v);
  dx=Math.max(-r.x-r.w/2,Math.min(v.width-r.x-r.w/2,drag.dx+(e.clientX-drag.x)*s));
  dy=Math.max(-r.y-r.h/2,Math.min(v.height-r.y-r.h/2,drag.dy+(e.clientY-drag.y)*s));
  highlight()
 };
 marks.onpointerup=marks.onpointercancel=()=>{drag=null};
 marks.onclick=e=>{const o=data.find(x=>x.i===Number(e.target.dataset.index));if(o!==selected)select(o)};
 for(const b of $$('[data-mode]',el))b.onclick=()=>{if(data&&!busy)show(b.dataset.mode)};
 if(p.pdfBase)q('[data-base]').onclick=async()=>{
  if(!busy&&await ask('Özgün sayfa','Bu sayfadaki PDF düzenlemeleri geri alınır. Kalem ve ek notların korunur.','Geri dön')){
   if(await commit({...p,pdf:p.pdfBase,pdfBase:null,pdfSearch:null,pdfBaseText:null}))el.close()
  }
 };
 async function start(){
  if(closed)return;
  worker?.close();worker=workerFor(blob,p.pdf.n);data=await worker.list()
 }
 async function preview(remove){
  if(!selected||busy||ready)return;
  const change={...selected,remove,ratio};
  if(!remove&&mode==='text'){
   for(const k of ['font','color','value','align'])change[k]=q('[name='+k+']').value;
   change.size=Number(q('[name=size]').value);
   if(!change.value.trim()||change.size<1||change.size>500){status.textContent='Metni ve 1–500 arasında bir punto gir.';return}
  }
  lock(true);status.textContent='Önizleme hazırlanıyor…';
  try{
   if(mode==='image'&&!remove){
    const a=v.convertToPdfPoint(0,0),b=v.convertToPdfPoint(dx,dy);
    change.dx=b[0]-a[0];change.dy=b[1]-a[1];
    if(replacement)change.image=await pixels(replacement)
   }
   const file=await worker.edit(change);
   worker.close();if(closed)return;
   const js=await import('../lib/pdf.min.mjs');
   const result=new Blob([file],{type:'application/pdf'});
   previewDoc=await js.getDocument({data:file,isEvalSupported:false}).promise;
   const pg=await previewDoc.getPage(1);
   if(closed){previewDoc.destroy();return}
   await renderPreview(q('.result'),pg,v);
   const text=(await pg.getTextContent()).items.map(i=>i.str).join(' ').slice(0,60000);
   if(closed)return;
   ready={result,text};el.classList.add('confirmEdit');q('.result').hidden=false;
   status.textContent='Düzenlenmiş sayfa. Kalem ve not katmanların korunur. Silme işlemi gizli bilgi karartma için uygun değildir.';
   submit.textContent='Uygula';drop.hidden=false;drop.textContent='Geri';lock(false)
  }catch(e){
   if(closed)return;
   try{await start();lock(false);status.textContent='Önizleme oluşturulamadı. Başka bir nesne veya görsel dene.'}catch(err){lock(false);fail(err)}
  }
 }
 drop.onclick=async()=>{
  if(busy)return;
  if(!ready)return preview(true);
  lock(true);
  try{
   await start();ready=null;previewDoc.destroy();previewDoc=null;
   el.classList.remove('confirmEdit');q('.result').hidden=true;submit.textContent='Önizle';drop.textContent='Sil';lock(false);select(selected)
  }catch(e){lock(false);fail(e)}
 };
 submit.onclick=async()=>{
  if(!ready)return preview(false);
  if(busy)return;
  lock(true);
  try{
   const file=await addFile(ready.result,'Sayfa-'+(index+1)+'.pdf');
   if(!closed&&await commit({...p,pdf:{file,n:1},pdfSearch:ready.text,pdfBaseText,pdfBase:p.pdfBase||p.pdf}))el.close()
  }catch{status.textContent='Kaydedilemedi. Cihazda boş alanı kontrol et.'}finally{lock(false)}
 };
 try{
  const src=await view(p);if(!src||closed)throw Error('Sayfa yüklenemedi.');
  v=src.v;
  await renderPreview(canvas,src.pg,v);
  if(closed)return;
  q('[data-ocr]').disabled=false;q('[data-ocr]').onclick=()=>{el.close();readPage(canvas)};
  if(!p.pdfBase)try{pdfBaseText=(await src.pg.getTextContent()).items.map(x=>x.str).join(' ').slice(0,60000)}catch{}
  if(closed)return;
  blob=await getBlob(p.pdf.file);if(closed)return;if(!blob)throw Error('Kaynağa erişilemiyor.');
  await start();if(!closed)show(data.some(x=>x.type==='text')?'text':'image')
 }catch(e){fail(e)}
}
