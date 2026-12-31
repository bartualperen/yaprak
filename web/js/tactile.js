import {$$} from './util.js';
import {calm} from './ui.js';
import {conf} from './store.js';

export function material(){
 const root=document.documentElement;
 root.toggleAttribute('data-tactile',conf('tactile',true));
 root.toggleAttribute('data-quiet',!conf('motion',true))
}
export const tactile=()=>document.documentElement.hasAttribute('data-tactile');
const enabled=()=>tactile()&&!calm();
const spring='cubic-bezier(.18,.84,.26,1.17)';
export function unfoldNotes(grid){
 if(!grid||!enabled())return;
 [...grid.children].slice(0,8).forEach((node,i)=>node.animate([
  {opacity:.3,transform:'perspective(700px) translateY(-12px) rotateX(-14deg)'},
  {opacity:1,transform:'none'}
 ],{duration:305,delay:i*22,easing:spring,fill:'backwards'}))
}
export function enter(el){
 if(!el||calm())return;
 if(!tactile()){
  el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});return
 }
 // Only animate on deliberate page switches, never on an auto-save or timer tick.
 const parts=$$('.fcg>section,.daily>section,.tls button,.shelf .folio,.nav2,.payv .hero,.payv .col,.hv .hc1,.dosePack,.dcard,.taskList,.mg,.mday,.hbt,.dsk,.ng .nc',el).slice(0,12).filter(node=>{
  const rect=node.getBoundingClientRect();
  return rect.height>0&&rect.bottom>0&&rect.top<innerHeight
 });
 const targets=parts.length?parts:[el];
 targets.forEach((node,i)=>{
  node.animate([{opacity:.45,translate:'0 9px',scale:node.matches('.tls button,.folio')?'.94':'.992'},{opacity:1,translate:'0 0',scale:'1'}],
   {duration:210,delay:Math.min(i,5)*12,fill:'backwards',easing:spring})
 })
}
// Press feedback lives on the control, not its contents. Never capture scroll or pen events.
let pressed=null;
function release(e){
 if(!pressed||e&&e.pointerId!=null&&e.pointerId!==pressed.id)return;
 const {button,animation}=pressed;
 pressed=null;animation.cancel();
 if(e?.type==='pointerup'&&button.isConnected&&enabled())button.animate([{scale:'.96'},{scale:'1.018',offset:.55},{scale:'1'}],{duration:235,easing:'ease-out'})
}
document.addEventListener('pointerdown',e=>{
 if(!enabled()||!e.isPrimary||e.button!==0)return;
 const b=e.target.closest('.tls button,.note-actions button,.timeControls button,.btn,.homeLink,.folio,.nextSession .ib,.n-s,.doseFace,.teaPicker button,.ck,#fab,.seg button,.sheet .ib,.recentReading button');
 if(!b||b.disabled||b.closest('.ink,.ed,.tn,.still'))return;
 release();
 pressed={id:e.pointerId,button:b,animation:b.animate([{scale:'1'},{scale:'.96'}],{duration:92,fill:'forwards',easing:'ease-out'})}
},{passive:true});
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,release,{capture:true,passive:true});
window.addEventListener('blur',()=>release());
let tile,frame;
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!enabled()||e.buttons||frame)return;
 frame=requestAnimationFrame(()=>{
  frame=0;const target=e.target.closest?.('.tls button,.folio,.nc,.timeControls button,.doseFace,.nextSession,.recentReading');
  if(tile&&tile!==target){tile.style.removeProperty('--glint');tile=null}
  if(!target||!target.isConnected)return;
  tile=target;
  const r=target.getBoundingClientRect();
  target.style.setProperty('--glint',Math.round((e.clientX-r.x)*100/r.width)+'%')
 })
},{passive:true});

// One short pulse only on a completed touch, never on scroll or pointer cancellation.
document.addEventListener('click',e=>{
 if(e.pointerType!=='touch'||!enabled()||!e.target.closest('#nav button,.lifeTile,.walletOpen,.seg button,.timeControls button')||!conf('buzz',false))return;
 try{navigator.vibrate?.(8)}catch{}
},true)
