import {paint,drawObj} from './ink.js';
import {darkPaper} from './paper.js';
import {get,patch} from './store.js';
import {And} from './native.js';
import {toast} from './ui.js';

// The figure stores only a reference. Full-screen and inline editors share page objects.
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
 c.onpointerdown=e=>{
  if(stroke)return;
  e.preventDefault();c.setPointerCapture(e.pointerId);
  stroke={t:'p',b:'pen',c:'#245ad6',w:5,pts:[]};
  if(erasing||e.pointerType==='pen'&&(e.buttons&34||And?.penButton?.()))stroke.erase=true;
  point(e)
 };
 c.onpointermove=e=>{
  if(!stroke||!c.hasPointerCapture(e.pointerId))return;
  point(e);if(!frame)frame=requestAnimationFrame(()=>{frame=0;show()})
 };
 c.onpointercancel=()=>{stroke=null;show()};
 c.onpointerup=e=>{
  if(!stroke||!c.hasPointerCapture(e.pointerId))return;
  point(e);const s=stroke;stroke=null;
  if(!s.erase)return save([...p.o,s]);
  const objects=p.o.filter(o=>!o.pts||!o.pts.some((x,i)=>i%3===0&&s.pts.some((a,j)=>j%3===0&&(a-x)**2+(s.pts[j+1]-o.pts[i+1])**2<900)));
  if(objects.length!==p.o.length)save(objects)
 }
}
