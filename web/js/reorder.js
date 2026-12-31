// Commit only on release. Scrolling elsewhere on the sheet stays native.
export const grip='<span class="orderGrip" aria-hidden="true"><i></i></span>';
export function reorder(list,commit){
 const scroller=list.closest('.sb');
 let drag,frame;
 function paint(){
  frame=0;
  if(!drag)return;
  if(!list.isConnected||list.closest('[inert]'))return finish(false);
  const {row,y,offset,entries}=drag;
  const box=scroller.getBoundingClientRect();
  const speed=Math.min(12,Math.max(0,32-Math.min(y-box.top,box.bottom-y))*.45);
  const prev=scroller.scrollTop;
  if(speed)scroller.scrollTop+=y<box.top+32?-speed:speed;
  const top=list.getBoundingClientRect().top,height=row.offsetHeight;
  const dy=y-offset-top-row.offsetTop;
  const middle=y-offset-top+height/2;
  const origin=entries.indexOf(row);
  let index=origin;
  for(const [i,item] of entries.entries()){
   const center=item.offsetTop+item.offsetHeight/2;
   if(i<origin&&middle<=center+item.offsetHeight*.15)index=Math.min(index,i);
   if(i>origin&&middle>=center-item.offsetHeight*.15)index=i
  }
  drag.index=index;
  for(const [i,item] of entries.entries()){
   const shift=i===origin?dy:i>=index&&i<origin?height:i<=index&&i>origin?-height:0;
   item.style.transform='translateY('+shift+'px)'
  }
  if(scroller.scrollTop!==prev)frame=requestAnimationFrame(paint)
 }
 function finish(ok){
  if(!drag)return;
  const {row,entries,id,index}=drag;
  drag=null;cancelAnimationFrame(frame);frame=0;
  if(list.hasPointerCapture(id))list.releasePointerCapture(id);
  list.classList.remove('moving');row.classList.remove('lifted');
  for(const item of entries)item.style.removeProperty('transform');
  if(ok&&index!==entries.indexOf(row))commit(row.dataset.tab,index)
 }
 list.onpointerdown=e=>{
  const row=e.target.closest('.orderGrip')?.parentElement;
  if(!row||e.button||!e.isPrimary||drag)return;
  const entries=Array.from(list.children).filter(el=>el.querySelector('.orderGrip'));
  if(entries.length<2)return;
  e.preventDefault();list.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,row,entries,index:entries.indexOf(row),y:e.clientY,offset:e.clientY-row.getBoundingClientRect().top};
  row.classList.add('lifted');list.classList.add('moving')
 };
 list.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  drag.y=e.clientY;
  if(!frame)frame=requestAnimationFrame(paint)
 };
 list.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  drag.y=e.clientY;cancelAnimationFrame(frame);paint();finish(true)
 };
 list.onpointercancel=list.onlostpointercapture=e=>{if(e.pointerId===drag?.id)finish(false)};
 list.closest('.sheet').addEventListener('keydown',e=>{
  if(drag&&e.key==='Escape'){e.stopPropagation();e.preventDefault();finish(false)}
 },true)
}
