// Decorative only. The timer in odak.js is the single source of elapsed time.
import {$,$$} from './util.js';
import {conf,setConf} from './store.js';
import {calm} from './ui.js';

const blends=[
 ['Mavi çay','#242376','#5060dd','#b1ccff',['#253976','#49407d','#899ced','#cfdafa','#425399','#181834']],
 ['Siyah çay','#541c0b','#b85b21','#ffc55e',['#42231b','#75382a','#b7753f','#270e08','#dab382','#241b18']],
 ['Hibiskus','#680731','#c72162','#ff9899',['#7f122c','#400e1c','#c0324d','#bd4858','#f9ac94','#440c16']]
];
function choose(){
 const i=conf('infusion',0);
 return Number.isInteger(i)&&i>=0&&i<blends.length?i:0
}
const steep=value=>Math.min(1,Math.max(0,value));
let stop=()=>{};
export function clearTea(){stop();stop=()=>{}}
export function teacup(){
 return `<div class="teaSet">
  <div class="cupScene" aria-hidden="true">
   <div class="saucer"></div><div class="handle"></div>
   <div class="china"><div class="liquid"><canvas class="brew" width="360" height="360"></canvas><div class="shine"></div></div></div>
   <svg viewBox="0 0 300 240" class="thread"><path></path></svg>
   <div class="labelTea"><i></i></div><canvas class="sachet" width="132" height="152"></canvas>
  </div>
  <div class="teaPicker" role="group" aria-label="Çay seç. Fincana sürükleyebilir veya dokunabilirsin.">
  ${blends.map(([name],i)=>`<button aria-label="${name}" title="${name}" data-blend="${i}"><canvas width="104" height="104"></canvas></button>`).join('')}
  </div>
 </div>`
}
// Draw the dried leaves once per material. No images, network requests or WebGL.
function leaves(c,index,bag=false){
 const g=c.getContext('2d'),{width:w,height:h}=c,colors=blends[index][4];
 let seed=900+index;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle=colors.at(-1);g.fillRect(0,0,w,h);
 for(let i=0;i<(bag?790:450);i++){
  const x=rand()*w,y=rand()*h,s=2+rand()*7;
  g.save();g.translate(x,y);g.rotate(rand()*6.28);g.scale(s,s);
  g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(-.4,rand()-.04,1,.14);g.lineTo(.3,-.4);g.lineTo(-.4,-.18);g.closePath();
  g.fillStyle=colors[Math.floor(rand()*colors.length)];g.fill();
  g.fillStyle='#0003';g.fillRect(-.5,0,1,.11);g.fillStyle='#ffebc344';g.fillRect(-.5,-.1,1,.08);g.restore()
 }
 if(bag){
  g.fillStyle='#fff3';g.fillRect(0,0,w,h);
  g.strokeStyle='#fff5';g.lineWidth=1;
  for(let i=0;i<h;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.moveTo(0,i);g.lineTo(w,i);g.stroke()}
  g.strokeStyle='#fcfaf3ca';g.lineWidth=12;g.strokeRect(0,0,w,h)
 }
}
export function mountTea(root,f){
 clearTea();
 const set=$('.teaSet',root);if(!set)return;
 const scene=$('.cupScene',set),bag=$('.sachet',set),cord=$('.thread path',set),buttons=$$('[data-blend]',set);
 const tea=$('.brew',set),g=tea.getContext('2d',{alpha:false});
 let index=choose(),x=-.24,y=.27,tx=x,ty=y,phase=0,raf=0,down,ghost,shown=false,until=0,last=0;
 const active=!!f.end,paused=f.rem!=null;
 let splash=-Infinity;
 // Pigment clouds spread outward from the sachet, then settle. Idle cups have no frame loop.
 function draw(now){
  const [,dark,mid,light]=blends[index],elapsed=f.end?f.end-Date.now():f.rem;
  const strength=elapsed!=null?steep(1-elapsed/((f.m||25)*60000)):0;
  const fill=f.p!=='w' ? .97 : active||paused ? .52+.45*strength : .29;
  g.fillStyle='#edf4f8';g.fillRect(0,0,360,360);
  const depth=g.createRadialGradient(206,220,20,180,180,194);
  depth.addColorStop(0,light);depth.addColorStop(.77,mid);depth.addColorStop(1,dark);
  g.globalAlpha=fill;g.fillStyle=depth;g.fillRect(0,0,360,360);
  const spread=steep((now-splash)/1400);
  g.save();g.translate(x*165+180,y*165+180);
  g.scale(.35+.65*spread,.35+.65*spread);
  for(let i=0;i<19;i++){
   const a=i*2.37+phase*(.8+i%4*.13),r=23+i*6+Math.sin(phase+i)*17;
   g.save();g.rotate(a);g.translate(r,Math.sin(phase+i)*25);g.rotate(.65);g.scale(.63,1.28);
   const ink=g.createRadialGradient(0,0,0,0,0,95),c=i%4===0?light:i%3===0?mid:dark;
   ink.addColorStop(0,c);ink.addColorStop(.42,c+'a6');ink.addColorStop(1,c+'00');
   g.globalAlpha=.38+fill*.37;g.fillStyle=ink;g.fillRect(-96,-96,192,192);g.restore()
  }
  g.restore();g.globalAlpha=1;
  const ripple=(now-splash)/820;
  if(ripple<1){
   g.lineWidth=3;g.strokeStyle='#fff';
   for(const lag of [0,.16,.32]){
    const t=ripple-lag;if(t<0)continue;
    g.globalAlpha=.49*(1-ripple);
    g.beginPath();g.arc(180+x*165,180+y*165,16+232*t,0,2*Math.PI);g.stroke()
   }
   g.globalAlpha=1
  }
  bag.style.transform=`translate(-50%,-50%) translate(${x*185}%,${y*161}%) rotate(${-14+Math.sin(phase)*11+tx*24}deg)`;
  cord.setAttribute('d',`M 48 211 Q 63 172 68 134 Q 66 98 ${150+x*76} ${120+y*76-18}`);
 }
 function schedule(){
  if(raf||!shown||document.hidden||calm()||!set.isConnected)return;
  raf=requestAnimationFrame(tick)
 }
 function tick(now){
  raf=0;
  if(!shown||!set.isConnected||document.hidden||calm())return;
  const dt=Math.min(50,now-last);
  if(dt>=32){
   last=now;phase+=dt*(down ? .0026 : .00076);
   x+=(tx-x)*.32;y+=(ty-y)*.32;
   draw(now)
  }
  if(now<until||down)schedule()
 }
 function stir(ms){until=performance.now()+ms;schedule()}
 function pick(i){
  index=i;leaves(bag,index,true);set.style.setProperty('--tintTea',blends[i][2]);
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  draw(performance.now())
 }
 function brew(i){
  if(!calm())splash=performance.now();
  pick(i);setConf('infusion',i);
  if(!calm()){
   bag.animate([{translate:'-35% 110%',opacity:0},{translate:'4% -16%',opacity:1,offset:.62},{translate:'0 0'}],{duration:520,easing:'ease-out'});
   $('.liquid',set).animate([{filter:'saturate(.1) brightness(1.28)'},{filter:'none'}],{duration:810});
   stir(3300)
  }
 }
 buttons.forEach((b,i)=>{
  leaves($('canvas',b),i);
  b.onclick=e=>{if(!e.detail||!b.dragged)brew(i);b.dragged=false};
  b.onpointerdown=e=>{
   if(e.button!==0||down)return;
   b.dragged=false;down={id:e.pointerId,b,x:e.clientX,y:e.clientY};
   b.setPointerCapture(e.pointerId)
  };
  b.onpointermove=e=>{
   if(e.pointerId!==down?.id||down.b!==b)return;
   if(!b.dragged&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<9)return;
   b.dragged=true;
   if(!ghost){
    ghost=document.createElement('canvas');ghost.width=ghost.height=104;ghost.className='teaDrag';leaves(ghost,i);
    document.body.append(ghost)
   }
   ghost.style.transform=`translate(${e.clientX-20}px,${e.clientY-20}px)`;
   scene.classList.toggle('overCup',inside(e))
  };
  b.onpointerup=e=>{if(e.pointerId===down?.id){if(b.dragged&&inside(e))brew(i);release()}};
  b.onpointercancel=b.onlostpointercapture=()=>{if(down?.b===b)release()}
 });
 function release(){down=null;ghost?.remove();ghost=null;scene.classList.remove('overCup')}
 function coord(e){
  const r=tea.getBoundingClientRect();
  return [(e.clientX-r.x)/r.width*2-1,(e.clientY-r.y)/r.height*2-1]
 }
 function inside(e){return Math.hypot(...coord(e))<1.15}
 function drag(e){
  if(e.pointerId!==down?.id||down.b!==tea)return;
  const [a,b]=coord(e),k=Math.max(1,Math.hypot(a,b)/.58);tx=a/k;ty=b/k;
  if(calm()){x=tx;y=ty;draw(performance.now())}else stir(1300)
 }
 tea.onpointerdown=e=>{
  if(down||e.button!==0)return;
  down={id:e.pointerId,b:tea};tea.setPointerCapture(e.pointerId);drag(e)
 };
 tea.onpointermove=drag;
 tea.onpointercancel=tea.onlostpointercapture=()=>{if(down?.b===tea)release()};
 pick(index);
 const observer=new IntersectionObserver(entries=>{
  shown=entries[0].isIntersecting;
  if(shown){draw(performance.now());if(performance.now()<until)schedule()}
 });
 observer.observe(scene);
 if(active)stir(3800);
 const clock=active?setInterval(()=>{if(shown&&!document.hidden&&set.isConnected)draw(performance.now())},15000):0;
 stop=()=>{observer.disconnect();cancelAnimationFrame(raf);clearInterval(clock);release()}
}
