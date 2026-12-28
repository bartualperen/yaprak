// Crop a rendered page, including annotations. The source page is never mutated.
import {$,ic} from './util.js';
import {A,sheet,toast} from './ui.js';
import {get} from './store.js';

const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const initial=()=>[.09,.18,.91,.55];
export async function snip(src,num,page,paint){
 let active=true,busy=false;
 const el=sheet('Sayfadan kesit al',`<p class="hint">Yeni alan çiz veya çerçeveyi köşelerinden ayarla.</p>
  <p role="status">Sayfa hazırlanıyor…</p>
  <div class="snipStage" hidden tabindex="0" role="group" aria-label="Kesit alanı. Yön tuşlarıyla taşı, Shift ve yön tuşlarıyla boyutlandır.">
   <canvas></canvas><div class="snipRect">${['tl','tr','bl','br'].map(k=>`<i data-corner="${k}"></i>`).join('')}</div>
  </div>
  <div class="snipDim"><button class="btn sm" data-all>Tüm sayfa</button><output></output></div>`,
  {cls:'snip',foot:`<button class="btn" data-image disabled>${ic('download')} PNG</button><button class="btn pri" data-note disabled>${ic('notebook-pen')} Nota ekle</button>`,onclose:()=>active=false});
 const stage=$('.snipStage',el),canvas=$('canvas',stage),box=$('.snipRect',stage),status=$('[role=status]',el);
 const image=$('[data-image]',el),note=$('[data-note]',el),all=$('[data-all]',el);
 let area=initial(),drag=null;
 const pixels=()=>{
  const [l,t,r,b]=area.map((v,i)=>Math.round(v*(i%2?canvas.height:canvas.width)));
  return [l,t,r-l,b-t]
 };
 function draw(){
  const [l,t,r,b]=area;
  box.style.inset=[t,1-r,1-b,l].map(n=>100*n+'%').join(' ');
  const [,,w,h]=pixels();$('output',el).textContent=w+' × '+h+' px';
  image.disabled=note.disabled=busy||w<4||h<4
 }
 function point(e){
  const r=stage.getBoundingClientRect();
  return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]
 }
 function shift([l,t,r,b],dx,dy){
  const x=clamp(dx,-l,1-r),y=clamp(dy,-t,1-b);
  return [l+x,t+y,r+x,b+y]
 }
 stage.onpointerdown=e=>{
  if(drag||busy||e.button!==0)return;
  const [x,y]=point(e),key=e.target.dataset.corner,[l,t,r,b]=area;
  stage.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,prev:area,x,y,move:e.target===box};
  if(key){
   drag.x=key.endsWith('l')?r:l;drag.y=key.startsWith('t')?b:t
  }
 };
 stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const [x,y]=point(e),{x:a,y:b,move,prev}=drag;
  area=move?shift(prev,x-a,y-b):[Math.min(a,x),Math.min(b,y),Math.max(a,x),Math.max(b,y)];
  draw()
 };
 stage.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  const [,,w,h]=pixels();if(w<4||h<4)area=drag.prev;
  drag=null;draw()
 };
 stage.onkeydown=e=>{
  const change={ArrowLeft:[-.01,0],ArrowRight:[.01,0],ArrowDown:[0,.01],ArrowUp:[0,-.01]}[e.key];
  if(!change||busy)return;
  e.preventDefault();
  const [dx,dy]=change,[l,t,r,b]=area;
  area=e.shiftKey?[l,t,clamp(r+dx,l+.01),clamp(b+dy,t+.01)]:shift(area,dx,dy);
  draw()
 };
 all.onclick=()=>{area=[0,0,1,1];draw()};
 async function use(add){
  if(busy||!active)return;
  const [l,t,w,h]=pixels();
  busy=true;draw();
  try{
   const output=document.createElement('canvas');output.width=w;output.height=h;
   output.getContext('2d').drawImage(canvas,l,t,w,h,0,0,w,h);
   const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));
   if(!active)return;
   if(!blob)throw new Error();
   el.close();
   if(add)await A._quote('',src,num,blob);
   else await A._save(blob,(get(src)?.title||'PDF')+' - s. '+num+'.png')
  }catch{toast('Kesit kaydedilemedi.')}
  finally{busy=false;if(active)draw()}
 }
 image.onclick=()=>use(false);note.onclick=()=>use(true);
 all.disabled=true;
 try{
  const ratio=1000/(page.h||1414);
  const width=Math.round(Math.min(2048,3072*ratio,Math.sqrt(4500000*ratio)));
  if(!await paint(canvas,page,width)||!active)throw new Error();
  status.hidden=true;stage.hidden=false;all.disabled=false;
  stage.style.setProperty('--ratio',String(ratio));draw()
 }catch{if(active)status.textContent='Sayfa yüklenemedi. Dosyanın bu cihazda bulunduğunu kontrol et.'}
}
