import {paint,drawObj} from './ink.js';
import {darkPaper} from './paper.js';
import {get,patch} from './store.js';
import {And} from './native.js';
import {toast} from './ui.js';

// The figure stores only a reference. Full-screen and inline editors share page objects.
let sidePressed=false;
document.addEventListener('penButton',e=>{sidePressed=!!e.detail});
document.addEventListener('visibilitychange',()=>{if(document.hidden)sidePressed=false});
export async function sketch(f,n,done){
 const pad=document.createElement('div');
 pad.className='inlinePad';
 pad.innerHTML='<div><button>Kalem</button><button>Silgi</button><button disabled>Geri al</button><button>Bitti</button></div><canvas aria-label="Satır içi çizim"></canvas>';
 f.replaceChildren(pad);
 pad.onclick=e=>e.stopPropagation();
 const c=pad.querySelector('canvas'),g=c.getContext('2d'),base=document.createElement('canvas');
 const [pen,rubber,undo,finish]=pad.querySelectorAll('button');
 let p=n.pages[0],stroke,erasing=false,frame;
 const history=[];
 function tool(v){
  erasing=v;
  pen.setAttribute('aria-pressed',String(!v));
  rubber.setAttribute('aria-pressed',String(v))
 }
 tool(false);
 pen.onclick=()=>tool(false);
 rubber.onclick=()=>tool(true);
 finish.onclick=()=>{f.replaceChildren();done()};
 function show(){
  g.drawImage(base,0,0);
  if(stroke&&!stroke.erase)drawObj(g,stroke,darkPaper(p))
 }
 async function refresh(){
  const page=p;
  await paint(base,page,1000,{ok:()=>p===page});
  if(page!==p)return;
  c.width=base.width;c.height=base.height;show()
 }
 function save(objects,back=false){
  const current=get(n.id);
  if(current?.pages?.[0]!==p||current.gone){
   toast('Çizim değişti. Yeniden açıp dene.');finish.click();return
  }
  if(!back){history.push(p.o);if(history.length>30)history.shift()}
  p={...p,o:objects};patch(n.id,{pages:[p]});p=get(n.id).pages[0];
  undo.disabled=!history.length;refresh()
 }
 undo.onclick=()=>{if(history.length)save(history.pop(),true)};
 await refresh();
 f.scrollIntoView({block:'nearest'});
 function point(e){
  const r=c.getBoundingClientRect();
  stroke.pts.push(Math.round((e.clientX-r.left)*c.width/r.width),Math.round((e.clientY-r.top)*c.height/r.height),50)
 }
 const side=e=>e.pointerType==='pen'&&((e.buttons&102)!==0||e.button===5||sidePressed);
 const hold=()=>{
  if(stroke&&!stroke.erase){stroke.erase=true;stroke.pts=[];show()}
 };
 c.onpointerdown=e=>{
  if(stroke)return;
  e.preventDefault();c.setPointerCapture(e.pointerId);
  stroke={t:'p',b:'pen',c:'#245ad6',w:5,pts:[]};
  if(e.pointerType==='pen')sidePressed=And?.penButton?.()??sidePressed;
  if(erasing||side(e))stroke.erase=true;
  point(e)
 };
 c.onpointermove=e=>{
  if(!stroke||!c.hasPointerCapture(e.pointerId))return;
  if(!stroke.erase&&side(e))hold();
  const samples=e.getCoalescedEvents?.();
  if(samples?.length)samples.forEach(point);else point(e);
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;show()})
 };
 c.onpointercancel=e=>{if(c.hasPointerCapture(e.pointerId)){stroke=null;show()}};
 c.onpointerup=e=>{
  if(!stroke||!c.hasPointerCapture(e.pointerId))return;
  point(e);const s=stroke;stroke=null;
  if(!s.erase)return save([...p.o,s]);
  const objects=erasePath(p.o,s.pts);
  if(objects.length!==p.o.length)save(objects)
 }
}

// Index a swept eraser in page coordinates. Interpolate sparse samples from fast swipes.
export function erasePath(objects,points){
 const cells=new Map(),radius=30;
 function add(x,y){
  const key=Math.floor(x/radius)+','+Math.floor(y/radius);
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push([x,y])
 }
 function walk(pts,visit){
  for(let i=0;i<pts.length;i+=3){
   const x=pts[i],y=pts[i+1],dx=i?pts[i-3]-x:0,dy=i?pts[i-2]-y:0;
   const n=Math.min(256,Math.ceil(Math.hypot(dx,dy)/12)||1);
   for(let j=0;j<n;j++)if(visit(x+dx*j/n,y+dy*j/n))return true
  }
  return false
 }
 walk(points,add);
 function hit(x,y){
  const a=Math.floor(x/radius),b=Math.floor(y/radius);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   if(cells.get(i+','+j)?.some(([u,v])=>(u-x)**2+(v-y)**2<radius**2))return true
  }
  return false
 }
 return objects.filter(o=>!o.pts||!walk(o.pts,hit))
}
