// The note editor lives outside #app. Both it and the grid use the same root property.
import {conf,setConf} from './store.js';

const min=196;
const limit=()=>Math.max(min,Math.min(356,innerWidth-880));
const clamp=x=>Math.min(limit(),Math.max(min,Math.round(x)));
export function railSize(bar){
 const root=document.documentElement;
 let saved=conf('railWidth',null),drag,frame;
 if(!Number.isFinite(saved))saved=null;
 const preferred=()=>clamp(saved??Math.min(270,Math.max(209,innerWidth*.17)));
 function paint(width){
  root.style.setProperty('--railWidth',width+'px');
  bar.setAttribute('aria-valuenow',width);
  bar.setAttribute('aria-valuetext',width+' piksel');
  bar.setAttribute('aria-valuemax',limit())
 }
 function save(width){
  if(setConf('railWidth',width))saved=width;
  paint(preferred())
 }
 function end(commit){
  if(!drag)return;
  const {id,width}=drag;
  drag=null;cancelAnimationFrame(frame);frame=0;
  if(bar.hasPointerCapture(id))bar.releasePointerCapture(id);
  root.classList.remove('sizingRail');
  if(commit)save(width);else paint(preferred())
 }
 bar.onpointerdown=e=>{
  if(e.button||!e.isPrimary||drag)return;
  const initial=preferred();
  drag={id:e.pointerId,x:e.clientX,initial,width:initial};
  bar.setPointerCapture(e.pointerId);root.classList.add('sizingRail')
 };
 bar.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  drag.width=clamp(drag.initial+e.clientX-drag.x);
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint(drag.width)})
 };
 bar.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  bar.onpointermove(e);end(drag.width!==drag.initial)
 };
 bar.onpointercancel=bar.onlostpointercapture=e=>{if(e.pointerId===drag?.id)end(false)};
 bar.ondblclick=()=>save(null);
 bar.onkeydown=e=>{
  const step=e.shiftKey?32:8;
  const values={ArrowLeft:preferred()-step,ArrowRight:preferred()+step,Home:min,End:limit(),Enter:null};
  if(!Object.hasOwn(values,e.key)||drag)return;
  e.stopPropagation();e.preventDefault();
  save(values[e.key]===null?null:clamp(values[e.key]))
 };
 window.addEventListener('keydown',e=>{
  if(drag&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();end(false)}
 },true);
 window.addEventListener('blur',()=>end(false));
 window.addEventListener('resize',()=>{end(false);paint(preferred())});
 paint(preferred())
}
