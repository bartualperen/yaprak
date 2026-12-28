import {$,$$} from './util.js';
import {sheet,askText,toast} from './ui.js';
function read(raw){
 const items=JSON.parse(raw);
 if(!Array.isArray(items)||!items.every(o=>['pen','box','arrow','sticky'].includes(o?.type)&&Array.isArray(o.p)&&o.p.length>=2&&o.p.length%2===0&&o.p.every(Number.isFinite)&&typeof o.color==='string'&&(o.type!=='sticky'||typeof o.text==='string')))throw Error();
 return items
}
function paint(c,items,x,y,z,dpr){
 const g=c.getContext('2d');
 g.resetTransform();g.fillStyle='#fbfcfe';g.fillRect(0,0,c.width,c.height);
 g.scale(dpr,dpr);
 const gap=24*(z<.6?z*4:z);
 g.fillStyle='#c8d4df';
 for(let i=x%gap;i<c.width/dpr;i+=gap)for(let j=y%gap;j<c.height/dpr;j+=gap)g.fillRect(i,j,1.5,1.5);
 g.translate(x,y);g.scale(z,z);g.lineCap=g.lineJoin='round';
 for(const o of items){
  const [a,b,u,v]=o.p;
  g.strokeStyle=o.color;g.lineWidth=3;
  if(o.type==='sticky'){
   g.fillStyle='#fff0a8';g.fillRect(a,b,172,112);g.font='15px sans-serif';g.fillStyle='#40351c';
   (o.text.match(/.{1,18}/gu)||[]).slice(0,5).forEach((s,i)=>g.fillText(s,a+10,b+22+i*19,152));continue
  }
  if(o.type==='box'){g.strokeRect(a,b,u-a,v-b);continue}
  g.beginPath();g.moveTo(a,b);
  for(let i=2;i<o.p.length;i+=2)g.lineTo(o.p[i],o.p[i+1]);
  if(o.type==='arrow'){
   const angle=Math.atan2(v-b,u-a);
   for(const delta of [-.5,.5]){g.moveTo(u,v);g.lineTo(u-15*Math.cos(angle+delta),v-15*Math.sin(angle+delta))}
  }
  g.stroke()
 }
}
function fit(items,w,h){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(const o of items)for(let i=0;i<o.p.length;i+=2){
  const x=o.p[i],y=o.p[i+1];
  l=Math.min(l,x);r=Math.max(r,x+(o.type==='sticky'?172:0));t=Math.min(t,y);b=Math.max(b,y+(o.type==='sticky'?112:0))
 }
 if(!items.length)return [0,0,1];
 const z=Math.max(.05,Math.min(2,(w-38)/(r-l||1),(h-38)/(b-t||1)));
 return [(w-(r+l)*z)/2,(h-(b+t)*z)/2,z]
}
export function previewBoard(f){
 try{
  const items=read(f.dataset.board),c=document.createElement('canvas');c.width=1000;c.height=480;
  paint(c,items,...fit(items,1000,480),1);f.replaceChildren(c);f.title='Beyaz tahtayı düzenle'
 }catch{f.textContent='Tahta açılamadı.'}
}
export function board(save,raw){
 let items;
 try{items=read(raw||'[]')}catch{return toast('Tahta açılamadı.')}
 const tools={pen:'Kalem',pan:'Kaydır',box:'Kutu',arrow:'Ok',sticky:'Yapışkan not'};
 let tool='pen',x=0,y=0,z=1,active,frame,initial=true;
 const el=sheet('Beyaz tahta',`<div class="boardTools">${Object.entries(tools).map(([k,t])=>`<button data-tool="${k}" aria-pressed="${k===tool}">${t}</button>`).join('')}
 <input type="color" aria-label="Kalem rengi" value="#234e87"><button data-undo>Geri al</button><button data-zoom=".8" aria-label="Uzaklaştır">−</button><button data-zoom="1.25" aria-label="Yakınlaştır">+</button><button data-fit>Sığdır</button></div><canvas aria-label="Beyaz tahta"></canvas>`,
 {cls:'boardSheet',foot:(raw?'<button class="btn" data-remove>Kaldır</button>':'')+'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Kaydet</button>',onclose:()=>{observer.disconnect();cancelAnimationFrame(frame)}});
 const c=$('canvas',el),undo=$('[data-undo]',el);
 const draw=()=>{
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
   if(!w||!h)return;
   if(initial){[x,y,z]=fit(items,w,h);initial=false}
   if(c.width!==w*d)c.width=w*d;if(c.height!==h*d)c.height=h*d;
   paint(c,active?.item?[...items,active.item]:items,x,y,z,d);
   undo.disabled=!items.length
  })
 };
 const observer=new ResizeObserver(draw);observer.observe(c);
 const point=e=>{const r=c.getBoundingClientRect();return [Math.round((e.clientX-r.left-x)/z),Math.round((e.clientY-r.top-y)/z)]};
 function zoom(k,a,b){
  const next=Math.max(.05,Math.min(z*k,6));x=a-(a-x)*next/z;y=b-(b-y)*next/z;z=next;draw()
 }
 c.onwheel=e=>{e.preventDefault();if(!active)zoom(e.deltaY<0?1.15:1/1.15,e.offsetX,e.offsetY)};
 $('.boardTools',el).onclick=e=>{
  const b=e.target.closest('button');if(!b||active)return;
  if(b.dataset.tool){tool=b.dataset.tool;$$('[data-tool]',el).forEach(t=>t.setAttribute('aria-pressed',t===b))}
  if(b.dataset.zoom)zoom(+b.dataset.zoom,c.clientWidth/2,c.clientHeight/2);
  if(b.hasAttribute('data-fit'))initial=true;
  if(b===undo){items.pop();el.dirty=true}draw()
 };
 c.onpointerdown=async e=>{
  if(active||!e.isPrimary)return;
  const p=point(e),item={type:tool,p,color:$('input',el).value};
  if(tool==='sticky'){
   const text=await askText('Yapışkan not','En fazla 90 karakter');
   if(!text?.trim())return;
   if([...text].length>90)return toast('Yapışkan not 90 karakteri aşamaz.');
   items.push({...item,text});el.dirty=true;draw();return
  }
  c.setPointerCapture(e.pointerId);
  active={id:e.pointerId,item:tool==='pan'?null:item,x:e.clientX-x,y:e.clientY-y}
 };
 c.onpointermove=e=>{
  if(active?.id!==e.pointerId)return;
  if(!active.item){x=e.clientX-active.x;y=e.clientY-active.y}
  else{
   const p=active.item.p;
   if(tool!=='pen')p.length=2;
   p.push(...point(e))
  }
  draw()
 };
 c.onpointerup=e=>{
  if(active?.id!==e.pointerId)return;
  c.onpointermove(e);if(active.item){items.push(active.item);el.dirty=true}
  active=null;draw()
 };
 c.onlostpointercapture=e=>{if(active?.id===e.pointerId){active=null;draw()}};
 if(raw)$('[data-remove]',el).onclick=()=>{el.close();save(null)};
 $('[data-ok]',el).onclick=()=>{el.close();save(JSON.stringify(items))}
}
