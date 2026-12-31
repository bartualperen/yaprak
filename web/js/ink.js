import {editPdfAt,ocrPage} from './pdfedit.js';
import {preview} from './print.js';
import {pastedImages,readImage} from './clipboard.js';
import {paperColor,darkPaper,newPage,pickPaper} from './paper.js';
// Kalem notu ve PDF: sayfa 1000 birim genişlik. Nesneler: p kalem, h fosforlu, s şekil, t metin, i resim, k metin işareti, e düzeltilmiş satır
import {getStroke} from '../lib/freehand.mjs';
import {$,$$,esc,ic,deb,color,uid} from './util.js';
import {fvObjs,formLayer} from './form.js';
import {A,toast,menu,sheet,render,choose,ask,askText,mount,unmount,openDialogs,calm} from './ui.js';
import {flush,trackWrite,db,get,put,patch,addFile,fileUrl,trash,conf,confIds,setConf,addVer,onChange,keepCopy} from './store.js';
import {pdfDoc,withPdf} from './docs.js';
import {Desk,And} from './native.js';
import {textLayer,lines as pdfLines,search,toHtml} from './pdfx.js';
import {versions} from './side.js';
import {scanPages} from './scan.js';
const DARK='#1c1e24',W=1000,HP=1414,ph=p=>p.h||HP,r1=v=>Math.round(v*10)/10;
const imgs=new Map();const img=async f=>{if(imgs.has(f))return imgs.get(f);const p=(async()=>{const u=await fileUrl(f);if(!u)return null;const i=new Image();i.src=u;try{await i.decode();return i}catch{return null}})();imgs.set(f,p);const r=await p;imgs.set(f,r);return r};
const ready=f=>{const i=imgs.get(f);return i instanceof Image?i:null};
const fnt=o=>`${o.s}px ${o.f==='serif'?'YSerif':'YSans'}${o.b?'B':''}, ${o.f==='serif'?'serif':'sans-serif'}`;
const fl={};const fontsFor=async L=>{const N=new Set(L.filter(o=>o.t==='e').map(o=>(o.f||'sans')+(o.b?'b':'')));await Promise.all([...N].map(n=>fl[n]||=(async()=>{const f=new FontFace('Y'+(n.startsWith('serif')?'Serif':'Sans')+(n.endsWith('b')?'B':''),`url(${new URL('../fonts/'+n+'.ttf',import.meta.url).href})`);try{document.fonts.add(await f.load())}catch{}})()))};
function path(o,Path=Path2D){const pts=[];for(let i=0;i<o.pts.length;i+=3)pts.push([o.pts[i],o.pts[i+1],o.pts[i+2]/100]);
  const s=getStroke(pts,{size:o.w*(o.b==='brush'?2.2:1.25),thinning:o.b==='ball'?.12:o.b==='brush'?.85:o.b==='pcl'?.7:.55,smoothing:.55,streamline:.38,simulatePressure:!o.pr,last:!o.live});if(!s.length)return new Path();
  const p=new Path();p.moveTo(s[0][0],s[0][1]);for(let i=1;i<s.length-1;i++)p.quadraticCurveTo(s[i][0],s[i][1],(s[i][0]+s[i+1][0])/2,(s[i][1]+s[i+1][1])/2);p.closePath();return p}
const pc=new WeakMap();const inkC=(c,dark)=>dark&&(c==='#14171f'||c==='#000')?'#f1efe9':c;
export function drawObj(g,o,dark){g.save();
  if(o.t==='p'){let p=g.pdf?path(o,g.Path):pc.get(o);if(!p){p=path(o);if(!o.live)pc.set(o,p)}g.fillStyle=inkC(o.c,dark);if(o.b==='pcl')g.globalAlpha=.72;g.fill(p)}
  else if(o.t==='k'){g.fillStyle=g.strokeStyle=o.c;if(o.m==='hl'){g.globalAlpha=.4;o.rs.forEach(r=>g.fillRect(...r))}else{o.rs.forEach(([x,y,w,h])=>g.fillRect(x,y+h*(o.m==='ul'?.93:.52),w,Math.max(1.6,h*.07)))}}
  else if(o.t==='e'){g.fillStyle=o.bg||'#ffffff';g.fillRect(o.x,o.y,o.w,o.h);g.fillStyle=o.c;g.font=fnt(o);g.fillText(o.txt,o.x,o.y+o.a)}
  else if(o.s==='redact'){const [a,b,c,d]=o.r;g.fillStyle='#000000';g.fillRect(Math.min(a,c),Math.min(b,d),Math.abs(c-a),Math.abs(d-b))}
  else if(o.t==='h'){g.globalAlpha=.38;g.strokeStyle=o.c;g.lineWidth=o.w*5;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(o.pts[0],o.pts[1]);for(let i=3;i<o.pts.length;i+=3)g.lineTo(o.pts[i],o.pts[i+1]);if(o.pts.length<6)g.lineTo(o.pts[0]+.1,o.pts[1]);g.stroke()}
  else if(o.s==='num'){const[a,b,c,d]=o.r,x=(a+c)/2,y=(b+d)/2,r=(c-a)/2,t=String(o.n),z=r*1.15;g.fillStyle=o.c;g.beginPath();g.ellipse(x,y,r,r,0,0,7);g.fill();g.fillStyle='#ffffff';g.font=`${z}px Archivo, sans-serif`;g.textBaseline='top';mg.font=g.font;g.fillText(t,x-mg.measureText(t).width/2,y-z*.55)}
  else if(o.s==='dim'){const[a,b,c,d]=o.r,q=Math.atan2(d-b,c-a),l=12+o.w*1.6,t=o.txt||'';g.strokeStyle=inkC(o.c,dark);g.lineWidth=o.w*.7;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(a,b);g.lineTo(c,d);for(const[x,y,s]of[[a,b,1],[c,d,-1]]){g.moveTo(x+s*l*Math.cos(q-.4),y+s*l*Math.sin(q-.4));g.lineTo(x,y);g.lineTo(x+s*l*Math.cos(q+.4),y+s*l*Math.sin(q+.4));g.moveTo(x-l*.9*Math.sin(q),y+l*.9*Math.cos(q));g.lineTo(x+l*.9*Math.sin(q),y-l*.9*Math.cos(q))}g.stroke();
    if(t){const z=dz(o);mg.font=`${z}px Archivo, sans-serif`;const w=mg.measureText(t).width,x=(a+c)/2,y=(b+d)/2;g.fillStyle=dark?DARK:'#ffffff';g.fillRect(x-w/2-6,y-z*.65,w+12,z*1.3);g.fillStyle=inkC(o.c,dark);g.font=mg.font;g.textBaseline='top';g.fillText(t,x-w/2,y-z*.52)}}
  else if(o.t==='s'){g.strokeStyle=inkC(o.c,dark);g.lineWidth=o.w;g.lineCap=g.lineJoin='round';const [a,b,c,d]=o.r;g.beginPath();if(o.s==='rect')g.rect(Math.min(a,c),Math.min(b,d),Math.abs(c-a),Math.abs(d-b));else if(o.s==='ellipse')g.ellipse((a+c)/2,(b+d)/2,Math.abs(c-a)/2,Math.abs(d-b)/2,0,0,7);else{g.moveTo(a,b);g.lineTo(c,d);if(o.s==='arrow'){const q=Math.atan2(d-b,c-a),l=14+o.w*2.5;g.moveTo(c-l*Math.cos(q-.45),d-l*Math.sin(q-.45));g.lineTo(c,d);g.lineTo(c-l*Math.cos(q+.45),d-l*Math.sin(q+.45))}}g.stroke()}
  else if(o.t==='t'){g.fillStyle=inkC(o.c,dark);g.font=`${o.s}px Archivo, sans-serif`;g.textBaseline='top';lines(g.pdf?mg:g,o).forEach((l,i)=>g.fillText(l,o.x,o.y+i*o.s*1.3))}
  else if(o.t==='i'&&g.pdf)g.image(o);else if(o.t==='i'){const i=ready(o.file);if(i)g.drawImage(i,o.x,o.y,o.w,o.h);else{g.fillStyle='#8883';g.fillRect(o.x,o.y,o.w,o.h)}}
  g.restore()}
function lines(g,o){g.font=`${o.s}px Archivo, sans-serif`;const out=[];for(const p of o.txt.split('\n')){let l='';for(const w of p.split(' ')){const t=l?l+' '+w:w;if(g.measureText(t).width>W-o.x-20&&l){out.push(l);l=w}else l=t}out.push(l)}return out}
const dz=o=>18+o.w*2.4;
const mg=document.createElement('canvas').getContext('2d');
export function bbox(o){if(o.t==='p'||o.t==='h'){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<o.pts.length;i+=3){a=Math.min(a,o.pts[i]);c=Math.max(c,o.pts[i]);b=Math.min(b,o.pts[i+1]);d=Math.max(d,o.pts[i+1])}return[a-o.w,b-o.w,c+o.w,d+o.w]}
  if(o.t==='s')return[Math.min(o.r[0],o.r[2]),Math.min(o.r[1],o.r[3]),Math.max(o.r[0],o.r[2]),Math.max(o.r[1],o.r[3])];if(o.t==='t'){const l=lines(mg,o);return[o.x,o.y,o.x+Math.max(30,...l.map(x=>mg.measureText(x).width)),o.y+l.length*o.s*1.3]}if(o.t==='k')return[Math.min(...o.rs.map(r=>r[0])),Math.min(...o.rs.map(r=>r[1])),Math.max(...o.rs.map(r=>r[0]+r[2])),Math.max(...o.rs.map(r=>r[1]+r[3]))];if(o.t==='e'){mg.font=fnt(o);return[o.x,o.y,o.x+Math.max(o.w,mg.measureText(o.txt).width),o.y+o.h]}return[o.x,o.y,o.x+o.w,o.y+o.h]}
const move=(o,dx,dy,k=1,ox=0,oy=0)=>{const X=x=>Math.round((ox+(x-ox)*k+dx)*10)/10,Y=y=>Math.round((oy+(y-oy)*k+dy)*10)/10;if(o.pts)return{...o,w:o.w*k,pts:o.pts.map((v,i)=>i%3===0?X(v):i%3===1?Y(v):v)};if(o.r)return{...o,w:o.w*k,r:[X(o.r[0]),Y(o.r[1]),X(o.r[2]),Y(o.r[3])]};if(o.rs)return{...o,rs:o.rs.map(r=>[X(r[0]),Y(r[1]),r[2]*k,r[3]*k])};if(o.t==='e')return{...o,x:X(o.x),y:Y(o.y),w:o.w*k,h:o.h*k,s:o.s*k,a:o.a*k};return{...o,x:X(o.x),y:Y(o.y),...(o.t==='t'?{s:o.s*k}:{w:o.w*k,h:o.h*k})}};
export function drawBg(g,p){const H=ph(p),d=darkPaper(p);
  g.fillStyle=paperColor(p);g.fillRect(0,0,W,H);g.lineWidth=1.5;
  g.strokeStyle=d?'#ffffff38':p.bg==='yellow'?'#e6d9a0':'#32487538';g.fillStyle=d?'#ffffff70':'#32487570';
  if(p.bg==='lined'||p.bg==='yellow'){g.beginPath();for(let y=130;y<H-30;y+=46){g.moveTo(0,y);g.lineTo(W,y)}g.stroke();g.strokeStyle='#f0a6a6';g.beginPath();g.moveTo(90,0);g.lineTo(90,H);g.stroke()}
  if(p.bg==='grid'){g.beginPath();for(let x=40;x<W;x+=40){g.moveTo(x,0);g.lineTo(x,H)}for(let y=40;y<H;y+=40){g.moveTo(0,y);g.lineTo(W,y)}g.stroke()}
  if(p.bg==='dots')for(let x=40;x<W;x+=40)for(let y=40;y<H;y+=40)g.fillRect(x-1.5,y-1.5,3,3);
  if(p.bg==='cornell'){g.beginPath();g.moveTo(0,120);g.lineTo(W,120);g.moveTo(280,120);g.lineTo(280,H-240);g.moveTo(0,H-240);g.lineTo(W,H-240);g.lineWidth=2.5;g.stroke()}
  if(p.bg==='music'){g.strokeStyle='#8b93a5';g.beginPath();for(let y=120;y<H-120;y+=150)for(let i=0;i<5;i++){g.moveTo(50,y+i*15);g.lineTo(W-50,y+i*15)}g.stroke()}
  if(p.bg==='week'){g.fillStyle='#5f6470';g.font='600 24px Archivo,sans-serif';g.beginPath();['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'].forEach((n,i)=>{const y=60+i*(H-80)/7;g.fillText(n,30,y+34);g.moveTo(0,y);g.lineTo(W,y)});g.stroke()}}
// PDF sayfalarının hazır resimleri; toplam piksel sınırlı, en eski kullanılan silinir
const pdfC=new Map(),PX=(matchMedia('(pointer:coarse)').matches?30:80)*1e6;
function trim(){let t=0;for(const v of pdfC.values())t+=v.px;for(const [k,v] of pdfC){if(t<=PX)break;if(!v.done)continue;t-=v.px;pdfC.delete(k)}}
// A hidden reader keeps its visible surfaces, but not duplicate rendered pages.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)for(const [key,page] of pdfC)if(page.done)pdfC.delete(key)
});
/** Yeni bir ölçü gelecekse yarım kalan sayfa çizimlerini bırak */
const stopPdf=()=>{for(const [k,v] of pdfC)if(!v.done&&v.big){v.off=1;v.task?.cancel();pdfC.delete(k)}};
async function pdfBg(p,scale,big){const k=p.pdf.file+'|'+p.pdf.n+'|'+(p.rot||0)+'|'+Math.round(scale*W);let q=pdfC.get(k);if(q){q.big&&=big;pdfC.delete(k);pdfC.set(k,q);return q.pr}q={px:W*scale*ph(p)*scale,big};
  q.pr=withPdf(p.pdf.file,async d=>{if(!d||q.off)return null;const pg=await d.getPage(p.pdf.n);if(q.off)return null;const rotation=(pg.rotate+(p.rot||0))%360,v0=pg.getViewport({scale:1,rotation}),v=pg.getViewport({scale:W*scale/v0.width,rotation}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;q.task=pg.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:v});await q.task.promise;return c}).catch(()=>null).then(c=>{q.done=1;q.task=null;if(c)q.px=c.width*c.height;if(!c){if(pdfC.get(k)===q)pdfC.delete(k)}else trim();return q.off?undefined:c});pdfC.set(k,q);return q.pr}
/** ok(): beklenen dosyalar gelince hâlâ istenip istenmediğini söyler; çizim tek seferde yapılır, ekranda boş kare görünmez */
export async function paint(c,p,w,{bgOnly,ok}={}){const s=w/W,g=c.getContext('2d');
  const b=p.pdf?await pdfBg(p,s,!!ok):p.img?await img(p.img):null;await fontsFor(p.o||[]);await Promise.all((p.o||[]).filter(o=>o.t==='i').map(o=>img(o.file)));if(ok&&(!ok()||b===undefined))return null;
  const X=Math.round(w),Y=Math.round(ph(p)*s);if(c.width!==X||c.height!==Y){c.width=X;c.height=Y}
  g.setTransform(1,0,0,1,0,0);g.save();g.scale(s,s);if(p.pdf||p.img){g.fillStyle='#fff';g.fillRect(0,0,W,ph(p));if(b)g.drawImage(b,0,0,W,ph(p));else{g.fillStyle='#5f6470';g.font='28px Archivo,sans-serif';g.fillText(p.pdf?'PDF dosyası bu cihazda yok.':'Resim bu cihazda yok.',60,90)}}else drawBg(g,p);
  if(!bgOnly)[...fvObjs(p),...(p.o||[])].forEach(o=>drawObj(g,o,darkPaper(p)));g.restore();return g}
const TH=new Map(),thq=[];let thb=0;
/** Not kartındaki küçük resim; değişmeyen sayfa yeniden çizilmez, kartlar sırayla hazırlanır */
export function thumb(n,c){const p=n?.pages?.[0];if(!p)return;const h=TH.get(n.id),show=t=>{c.width=360;c.height=240;c.getContext('2d').drawImage(t,0,0)};if(h){show(h.t);if(h.u===n.updated)return}thq.push([n,p,show,c]);if(!thb)thumbs()}
async function thumbs(){
  thb=1;
  try{
    while(thq.length){
      const [n,p,show,c]=thq.shift();
      if(!c.isConnected)continue;
      try{
        const t=document.createElement('canvas');
        await paint(t,p,360);
        if(!c.isConnected)continue;
        const s=document.createElement('canvas');
        s.width=360;s.height=240;s.getContext('2d').drawImage(t,0,0);
        TH.delete(n.id);TH.set(n.id,{u:n.updated,t:s});
        if(TH.size>120)TH.delete(TH.keys().next().value);
        show(s)
      }catch{
        c.setAttribute('aria-label','Önizleme yüklenemedi')
      }
      await new Promise(f=>setTimeout(f,0))
    }
  }finally{thb=0}
}

/** Yazı notu içindeki çizim: ilk sayfanın dolu kısmı */
export async function crop(n,w){const p=n.pages?.[0]||{o:[]},c=document.createElement('canvas');await paint(c,p,w);const b=p.pdf||p.img?ph(p):Math.min(ph(p),Math.max(300,...(p.o||[]).map(o=>bbox(o)[3]+30))),o=document.createElement('canvas');o.width=c.width;o.height=Math.round(b*w/W);o.getContext('2d').drawImage(c,0,0);return o}
// ---- düzenleyici
let ed=null;const sp=()=>({btn:'er',snap:true,...conf('spen',{})});
const TOOLS=[['pen','pen-line','Kalem'],['hl','highlighter','Fosforlu kalem'],['er','eraser','Silgi'],['la','lasso','Kement'],['sh','square','Şekil'],['tx','type','Metin'],['ha','hand','Kaydır']],PT=[['ts','text-select','Metin seç'],['te','text-cursor-input','Metni düzelt'],['fo','file-pen','Form doldur']];
const PENC=['#14171f','#1e56d6','#d8232f','#2b8a3e','#6741d9','#e8590c'],HLC=['#ffd400','#7be05a','#59c8ff','#ff8fb8','#ffa94d'];
export const closeInk=()=>{if(!ed)return false;ed.edit?.close();ed.el._remember();ed.sel=null;save.flush();const e=ed;ed=null;e.ob.disconnect();e.ro.disconnect();unmount(e.el);cur1.remove();const n=get(e.id);if(n&&!n.in&&!n.title&&n.pages.every(p=>!p.o.length&&!p.pdf&&!p.img))trash(n.id);else if(n)addVer(n.id);document.dispatchEvent(new CustomEvent('noteclosed',{detail:e.id}));render();return true};
export const flushInk=()=>{ed?.el._remember?.();return save.flush()};
const save=deb(()=>{if(!ed||!ed.dirty)return;ed.dirty=false;patch(ed.id,{pages:ed.pages,...(ed.parentTitle?{}:{title:$('.et',ed.el).value.trim()})});const editor=ed,pages=ed.pages;
  trackWrite(flush().then(ok=>{
    if(ed===editor&&!ed.dirty&&ed.pages===pages)$('.es',ed.el).textContent=ok===false?'Kaydedilemedi':'Kaydedildi';
    return ok
  }))
},450);
onChange(()=>{const n=ed&&db[ed.id];if(!n||n.updated===ed.seen)return;ed.seen=n.updated;if(n.gone||ed.dirty===undefined&&!n.pages)return;if(n.pages===ed.pages||n.pages===ed.sv){ed.sv=n.pages;return}const a=JSON.stringify(n.pages);if(a===JSON.stringify(ed.dirty?ed.sv:ed.pages)){ed.sv=n.pages;return}
  if(!ed.dirty){if(ed.edit)leaveEdit();ed.pages=structuredClone(n.pages);ed.sv=n.pages;ed.undo=[];ed.redo=[];ed.sel=null;selBar();if(!ed.parentTitle)$('.et',ed.el).value=n.title||'';relayout();$('.es',ed.el).textContent='Diğer cihazdan güncellendi'}
  else setTimeout(()=>{keepCopy(n);toast('Bu not diğer cihazda da değişmiş. O hali ayrı not olarak saklandı.')},0)});
const touch=()=>{ed.dirty=true;$('.es',ed.el).textContent='';save()};
const push=()=>{ed.undo.push(ed.pages);if(ed.undo.length>80)ed.undo.shift();ed.redo=[]};
const setP=(i,o)=>{ed.pages=ed.pages.map((p,j)=>j===i?{...p,o}:p);touch();if(i===ed.pages.length-1&&ed.el.classList.contains('endless'))requestAnimationFrame(ed.extend)};
export function openInk(n,page){closeInk();const el=document.createElement('div');el.className='page ink';
  const c=conf('ink',{});ed={id:n.id,seen:n.updated,sv:n.pages,el,pages:structuredClone(n.pages||[{bg:'blank',o:[]}]),undo:[],redo:[],tool:'pen',pen:{c:c.pc||PENC[0],w:c.pw||4,b:c.pb||'pen'},hl:{c:c.hc||HLC[0],w:c.hw||5},er:{w:c.ew||24,m:c.em||'stroke'},sh:c.sh||'line',z:1,only:c.only??null,sel:null};
  const pdf=ed.pages.some(p=>p.pdf);
  if(pdf){
   ed.tool='ha';el.classList.add('reader');
   if(!n.lock&&!n.in)setConf('readRecent',[n.id,...confIds('readRecent').filter(id=>id!==n.id)].slice(0,10))
  }
  const tools=pdf?[['ha','hand','Kaydır veya dokunarak düzenle'],...TOOLS.slice(0,6),PT[0],PT[2]]:TOOLS;
  el.innerHTML=`<header class="ph1"><button class="ib" data-i="close" aria-label="Geri">${ic('chevron-left')}</button><input class="et" value="${esc(n.title||'')}" placeholder="Başlık" aria-label="Başlık" autocomplete="off"><span class="es"></span>${pdf?`<button class="ib" data-i="tools">${ic('pen-line')}</button>`:''}<button class="ib" data-i="undo" aria-label="Geri al">${ic('undo-2')}</button><button class="ib" data-i="redo" aria-label="Yinele">${ic('redo-2')}</button><button class="ib wide" data-i="find" aria-label="Metinde ara">${ic('search')}</button><button class="ib" data-i="pages" aria-label="Sayfalar" title="Sayfalar">${ic('files')}</button><button class="ib" data-i="side" aria-label="Yan yana aç" title="Yan yana aç">${ic('columns-2')}</button><button class="ib" data-i="menu" aria-label="Seçenekler">${ic('ellipsis-vertical')}</button></header>
  ${n.in&&!pdf?`<div class="note-modes"><button data-i="write">${ic('type')}Yazı</button><button data-i="pen">${ic('pen-line')}Kalem</button><button data-i="attach">${ic('plus')}Ekle</button><button data-i="paper">${ic('layout-grid')}Kâğıt</button></div>`:''}
  <div class="tb it1" role="toolbar" aria-label="Çizim araçları">${tools.map(([k,i,t])=>`<button data-t="${k}" aria-label="${t}" title="${t}">${ic(i)}${pdf&&k==='ha'?'<span>Seç</span>':''}</button>`).join('')}<button data-i="img" aria-label="Resim ekle" title="Resim ekle">${ic('image')}</button><button data-i="sign" aria-label="İmza ekle" title="İmza ekle">${ic('signature')}</button>${pdf?`<button data-i="extra" aria-label="Diğer PDF araçları" aria-haspopup="menu">${ic('ellipsis-vertical','across')}</button>`:''}<i></i><span class="opt"></span></div>
  ${pdf?`<div class="pdfNav"><button data-i="star" title="Sayfayı yıldızla" aria-label="Sayfayı yıldızla">${ic('star')}</button><button data-i="jump" aria-label="Sayfaya git" title="Sayfaya git">1 / ${ed.pages.length}</button><button data-i="fit" title="Sayfayı sığdır" aria-label="Sayfayı sığdır">${ic('maximize-2')}</button><button data-i="memo" title="Sayfa notu" aria-label="Sayfa notu">${ic('notebook-pen')}</button></div><div class="readProgress" aria-hidden="true"></div>`:''}
  <div class="is"><div class="iw"></div><div class="ib2"><button data-i="add">${ic('file-plus-2')}Sayfa ekle</button>${pdf?'':`<button data-i="endless" aria-pressed="${!!conf('endless:'+n.id)}">Sürekli tuval</button>`}</div></div><div class="zz"><button class="ib" data-i="zo" aria-label="Uzaklaştır">${ic('zoom-out')}</button><button class="zt" data-i="z1">%100</button><button class="ib" data-i="zi" aria-label="Yakınlaştır">${ic('zoom-in')}</button></div>`;
  el.printPreview=()=>{save.flush();preview({title:$('.et',el).value,items:ed.pages,paint,current:curPage()+1})};
  mount(el,'ink',n.id,()=>ed?.edit?ed.edit.back():closeInk());el._goto=k=>go(k-1);el._remember=()=>{if(ed?.el===el&&$('.ip',el))setConf('readPage:'+n.id,curPage()+1)};addVer(n.id,1);$('.et',el).oninput=touch;
  const host=n.in&&!pdf&&$$('.page.tn').find(p=>p._id===n.in);
  if(host){
    const title=$('.et',el),parentTitle=$('.et',host);
    ed.parentTitle=parentTitle;title.value=parentTitle.value;
    title.oninput=()=>{parentTitle.value=title.value;parentTitle.dispatchEvent(new Event('input',{bubbles:true}))}
  }
  const visible=ed.visible=new Set();
  ed.ob=new IntersectionObserver(es=>{if(ed?.el!==el)return;es.forEach(e=>{const t=e.target;if(!el.contains(t))return;t._v=e.isIntersecting;if(t._v)visible.add(t);else{visible.delete(t);t._t=(t._t||0)+1;t.querySelectorAll('.c0,.c1').forEach(c=>{c.width=c.height=1});t._r=0}});queue()},{root:$('.is',el),rootMargin:'70% 200px'});
  // Geri dönülen sayfa, okuyucunun gerçek genişliği ve sayfa kutuları hazır olunca açılır.
  let lw=0,initialPage=page||conf('readPage:'+n.id,1);
  ed.ro=new ResizeObserver(()=>{
    if(ed?.el!==el||!scroller.clientWidth||scroller.clientWidth===lw)return;
    lw=scroller.clientWidth;layout();
    if(initialPage>1){go(initialPage-1,true);initialPage=1}
  });
  ed.ro.observe($('.is',el));if(pdf){const open=conf('pdfTools',true);showTools(open)}opts();
  el.classList.toggle('endless',!pdf&&!!conf('endless:'+n.id));
  const scroller=$('.is',el);
  ed.extend=()=>{
    if(ed?.el!==el||!el.classList.contains('endless')||scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight>100||!ed.pages.at(-1).o?.length)return;
    const top=scroller.scrollTop;
    ed.pages=[...ed.pages,newPage(ed.pages.at(-1))];touch();layout();scroller.scrollTop=top
  };
  if(pdf){
    let pending=false,remember;
    scroller.addEventListener('scroll',()=>{
      clearTimeout(remember);remember=setTimeout(()=>el._remember(),350)
    },{passive:true});
    scroller.addEventListener('scroll',()=>{
      if(pending)return;pending=true;
      requestAnimationFrame(()=>{pending=false;if(ed?.el===el)updateNav()})
    },{passive:true})
  }
  scroller.addEventListener('scroll',ed.extend,{passive:true});
  el.addEventListener('click',onClick);wire(scroller)}
const go=(i,instant=false)=>{const e=ed&&$('.iw',ed.el).children[Math.max(0,Math.min(ed.pages.length-1,i))];if(!e)return;
 const sc=$('.is',ed.el);sc.scrollTo({top:e.offsetTop-Math.max(10,(sc.clientHeight-e.clientHeight)/2),behavior:instant||calm()?'instant':'smooth'})};
const base=()=>Math.min(980,$('.is',ed.el).clientWidth-(innerWidth<820?12:48));
function layout(){const w=Math.round(base()*ed.z),box=$('.iw',ed.el);box.style.width=w+'px';box.style.gap=ed.el.classList.contains('endless')?'0':14*ed.z+'px';
  if(box.children.length!==ed.pages.length){ed.ob.disconnect();ed.visible.clear();box.innerHTML=ed.pages.map((p,i)=>`<div class="ip" data-p="${i}"><canvas class="c0" width="1" height="1"></canvas><canvas class="c1" width="1" height="1"></canvas><button class="ib pm" data-pm="${i}" aria-label="${i+1}. sayfa seçenekleri">${ic('ellipsis-vertical')}</button><small>${i+1} / ${ed.pages.length}</small></div>`).join('');$$('.ip',box).forEach(e=>ed.ob.observe(e))}
  $$('.ip',box).forEach((e,i)=>{const h=ph(ed.pages[i]);if(e._h!==h){e._h=h;e.style.aspectRatio=W+'/'+h}const t=$('.tl',e);if(t){t.style.transform=`scale(${w/W})`;e._tl=w}e._d=1});queue();pct(ed.z);updateNav()}
let ztm;const pct=z=>{$('.zt',ed.el).textContent='%'+Math.round(z*100);const b=$('.zz',ed.el);b.classList.add('on');clearTimeout(ztm);ztm=setTimeout(()=>b.classList.remove('on'),1800)};
// Sayfalar sırayla çizilir: önce ekrandaki, sonra yakındakiler. Yakınlaştırırken beklenir.
let qb=0;async function queue(){if(qb||!ed)return;qb=1;try{await new Promise(f=>setTimeout(f,0));for(;;){if(!ed||ed.g)break;const sc=$('.is',ed.el),m=sc.getBoundingClientRect(),y=m.top+m.height/2;let n=null,nd=1e9;ed.visible.forEach(e=>{if(!e._v||e._r&&!e._d)return;const b=e.getBoundingClientRect(),d=b.top>y?b.top-y:b.bottom<y?y-b.bottom:0;if(d<nd){nd=d;n=e}});if(!n)break;n._d=0;await redraw(+n.dataset.p)}}finally{qb=0}}
const relayout=()=>{$('.iw',ed.el).innerHTML='';layout()};
const dpr=()=>Math.min(devicePixelRatio||1,2.5);
const pxw=e=>Math.round(Math.min(2600,e.clientWidth*dpr()));
async function redraw(i){if(!ed)return;const e=$('.iw',ed.el).children[i];if(!e||!e._v)return;const E=ed,t=e._t=(e._t||0)+1;e._d=0;const g=await paint($('.c0',e),ed.pages[i]||{o:[]},pxw(e),{ok:()=>ed===E&&!ed.g&&e._t===t&&e._v});if(!g){if(ed===E&&e._v&&e._t===t){e._d=1;if(!ed.g)setTimeout(queue,60)}return}if(ed.tool==='ts')layer(i);if(ed.tool==='fo')flay(i);e._r=1;overlay(i)}
function overlay(i,live){const e=$('.iw',ed.el).children[i];if(!e)return;const c=$('.c1',e),g=c.getContext('2d',{desynchronized:true});if(!live&&c.width<2&&!(ed.sel?.p===i)&&!ed.hits)return;top1(e);const s=c.width/W;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.scale(s,s);
  if(ed.hits)ed.hits.forEach((h,k)=>{if(h.p===i){g.fillStyle=k===ed.hit?'#ff7a00aa':'#ffd40077';g.fillRect(...h.r)}});
  if(live)live(g);const q=ed.sel;if(q&&q.p===i){const os=ed.pages[i].o;const b=selBox();g.save();if(q.d){g.globalAlpha=.75;q.ids.forEach(k=>drawObj(g,move(os[k],q.d[0],q.d[1],q.d[2],b0(q)[0],b0(q)[1]),darkPaper(ed.pages[i])));g.globalAlpha=1}g.setLineDash([9,6]);g.lineWidth=2;g.strokeStyle='#1e56d6';g.strokeRect(...b);g.setLineDash([]);g.fillStyle='#1e56d6';g.beginPath();g.arc(b[0]+b[2],b[1]+b[3],11,0,7);g.fill();g.restore()}}
const b0=q=>{const B=q.ids.map(k=>bbox(ed.pages[q.p].o[k]));return[Math.min(...B.map(b=>b[0])),Math.min(...B.map(b=>b[1])),Math.max(...B.map(b=>b[2])),Math.max(...B.map(b=>b[3]))]};
/* üst tuval yalnız gerektiğinde ayrılır; bellek boşa gitmez */
const top1=e=>{const a=$('.c0',e),c=$('.c1',e);if(a.width>1&&(c.width!==a.width||c.height!==a.height)){c.width=a.width;c.height=a.height}};
function selBox(){const q=ed.sel,b=b0(q),d=q.d||[0,0,1];return[b[0]+d[0]-8,b[1]+d[1]-8,(b[2]-b[0])*d[2]+16,(b[3]-b[1])*d[2]+16]}
function selBar(){$('.sbar',ed.el)?.remove();const q=ed.sel;if(!q)return;const e=$$('.ip',ed.el)[q.p],b=selBox(),k=e.clientWidth/W;const d=document.createElement('div');d.className='sbar';d.innerHTML=[['copy','copy','Çoğalt'],['pal','palette','Renk'],['del','trash-2','Sil']].map(([a,i,t])=>`<button data-sb="${a}" aria-label="${t}">${ic(i)}</button>`).join('');d.style.left=Math.max(4,Math.min(e.clientWidth-150,b[0]*k))+'px';d.style.top=Math.max(4,b[1]*k-52)+'px';e.append(d)}
const clearSel=()=>{if(ed.sel){const p=ed.sel.p;ed.sel=null;selBar();overlay(p)}};
const flay=async(i,say)=>{const p=ed.pages[i],e=$$('.ip',ed.el)[i];if(!p?.pdf||!e)return;const o=$('.frm',e);if(o){o.style.transform=`scale(${e.clientWidth/W})`;return}const E=ed,n=await formLayer(e,p,v=>{if(ed!==E)return;push();ed.pages=ed.pages.map((q,j)=>j===i?{...q,fv:{...q.fv,...v}}:q);touch()});if(!n&&say&&ed===E&&i===curPage())toast('Bu sayfada doldurulacak alan yok. Metin aracıyla istediğin yere yazabilirsin.')};
// ---- PDF metni: seç, işaretle, düzelt, ara
const layer=async i=>{const p=ed.pages[i],e=$$('.ip',ed.el)[i];if(!p?.pdf||!e||e._tl===e.clientWidth)return;e._tl=e.clientWidth;const ok=await textLayer(e,p);if(!ok&&!ed?.warn&&ed){ed.warn=1;toast('Bu sayfada seçilebilir metin yok; taranmış olabilir')}};
function showTools(open){
  const b=$('[data-i=tools]',ed.el);
  b.title=open?'Kalem araçlarını gizle':'Kalem araçlarını göster';
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-expanded',String(open));
  $('.it1',ed.el).hidden=!open
}
const setTool=t=>{
  if(t!=='ha'&&$('.it1',ed.el).hidden){showTools(true);setConf('pdfTools',true)}
  clearSel();ed.tool=t;ed.el.classList.toggle('txt',t==='ts');ed.el.classList.toggle('fom',t==='fo');$$('.ip',ed.el).forEach((e,i)=>{if(t==='ts'){if(e._v)layer(i)}else{$('.tl',e)?.remove();e._tl=0}if(t==='fo'){if(e._v)flay(i,1)}else if($('.frm',e)){$('.frm',e).remove()}});if(t!=='ts')textBar();opts()};
function selRects(){const s=getSelection();if(!ed||!s.rangeCount||s.isCollapsed)return[];const r=s.getRangeAt(0),out=[];$$('.ip',ed.el).forEach((e,p)=>{const t=$('.tl',e);if(!t||!r.intersectsNode(t))return;const b=e.getBoundingClientRect(),k=W/b.width,L=[];for(const x of $$('span',t)){if(!r.intersectsNode(x)||!x.firstChild)continue;const q=document.createRange();q.selectNodeContents(x);if(r.startContainer===x.firstChild)q.setStart(x.firstChild,r.startOffset);if(r.endContainer===x.firstChild)q.setEnd(x.firstChild,r.endOffset);const z=q.getBoundingClientRect();if(z.width<1)continue;const c=[(z.left-b.left)*k,(z.top-b.top)*k,z.width*k,z.height*k],l=L.at(-1);if(l&&Math.abs(l[1]-c[1])<c[3]*.5&&c[0]-l[0]-l[2]<c[3]*1.2&&c[0]>=l[0]){l[2]=c[0]+c[2]-l[0];l[3]=Math.max(l[3],c[3])}else L.push(c)}if(L.length)out.push({p,rs:L.map(c=>c.map(r1))})});return out}
let bar=null;function textBar(){bar?.remove();bar=null;if(ed?.tool!=='ts')return;const R=selRects();if(!R.length)return;const r=getSelection().getRangeAt(0).getBoundingClientRect();bar=document.createElement('div');bar.className='sbar fx';bar.innerHTML=HLC.slice(0,3).map(c=>`<button data-m="hl" data-c="${c}" aria-label="Vurgula"><i style="background:${c}"></i></button>`).join('')+[['ul','underline','Altını çiz'],['st','strikethrough','Üstünü çiz'],['copy','copy','Kopyala'],['card','notebook-pen','Tekrar kartı'],['quote','quote','Nota aktar'],['rd','square','Karart']].map(([m,i,t])=>`<button data-m="${m}" aria-label="${t}" title="${t}">${ic(i)}</button>`).join('');document.body.append(bar);
  bar.style.left=Math.max(6,Math.min(innerWidth-bar.offsetWidth-6,r.left+r.width/2-bar.offsetWidth/2))+'px';bar.style.top=(r.bottom+bar.offsetHeight+14<innerHeight?r.bottom+10:Math.max(6,r.top-bar.offsetHeight-10))+'px';bar.onpointerdown=e=>e.preventDefault();
  bar.onclick=async e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m,t=String(getSelection()),R=selRects();if(m==='copy'){try{await navigator.clipboard.writeText(t);toast('Kopyalandı')}catch{document.execCommand('copy')}}else if(m==='card'){if(t.trim()&&R.length)A.pdfCard(t,ed.id,R[0].p+1)}else if(m==='quote'){save.flush();A._quote(t,ed.id,R[0].p+1)}
    else{push();const c=b.dataset.c||(m==='hl'?HLC[0]:'#d8232f');for(const q of R){setP(q.p,[...ed.pages[q.p].o,...(m==='rd'?q.rs.map(([x,y,w,h])=>({t:'s',s:'redact',c:'#000',w:1,r:[x-2,y-1,x+w+2,y+h+1]})):[{t:'k',m,c,rs:q.rs,txt:t.slice(0,2000)}])]);redraw(q.p)}if(m==='rd')toast('Kaydettiğin PDF’te bu sayfa resme dönüşür, altındaki yazı kalmaz')}getSelection().removeAllRanges();textBar()}}
let tbt;document.addEventListener('selectionchange',()=>{if(ed?.tool!=='ts')return;clearTimeout(tbt);tbt=setTimeout(textBar,220)});
async function editLine(p,pg,x,y){const os=ed.pages[p].o,i=os.findLastIndex(o=>{if(o.t!=='e')return false;const b=bbox(o);return x>=b[0]-4&&x<=b[2]+4&&y>=b[1]-3&&y<=b[3]+3});if(i>=0)return textBox({p,pg,x,y,i});const L=await pdfLines(ed.pages[p]);const l=L.find(l=>x>=l.x-6&&x<=l.x+l.w+6&&y>=l.y-l.asc*l.h-4&&y<=l.y+l.h*.3+4);if(!l)return toast('Düzeltmek için bir yazı satırına dokun');
  const c=$('.c0',pg),k=c.width/W,X=Math.max(0,l.x*k|0),Y=Math.max(0,(l.y-l.asc*l.h)*k|0),w=Math.max(1,Math.min(c.width-X,l.w*k|0)),h=Math.max(1,Math.min(c.height-Y,l.h*k|0)),d=c.getContext('2d').getImageData(X,Y,w,h).data,m=new Map();let far=null,fd=-1;for(let j=0;j<d.length;j+=4){const q=(d[j]>>3)<<10|(d[j+1]>>3)<<5|d[j+2]>>3;m.set(q,(m.get(q)||0)+1)}const q0=[...m].sort((a,b)=>b[1]-a[1])[0][0],bg=[q0>>10,q0>>5&31,q0&31].map(v=>Math.min(255,Math.round(v*255/31)));for(let j=0;j<d.length;j+=4){const z=Math.abs(d[j]-bg[0])+Math.abs(d[j+1]-bg[1])+Math.abs(d[j+2]-bg[2]);if(z>fd){fd=z;far=[d[j],d[j+1],d[j+2]]}}
  const hx=a=>'#'+a.map(v=>v.toString(16).padStart(2,'0')).join(''),o={t:'e',x:r1(l.x-1),y:r1(l.y-l.asc*l.h-1),w:r1(l.w+3),h:r1(l.h*(l.asc+.28)+2),a:r1(l.asc*l.h+1),s:r1(l.h),f:l.ser?'serif':'sans',b:l.b?1:0,c:hx(far),bg:hx(bg),txt:l.s};mg.font=fnt(o);textBox({p,pg,x,y,i:-1,o})}
async function findBar(){if($('.fb',ed.el))return $('.fb input',ed.el).focus();const b=document.createElement('div');b.className='fb';b.innerHTML=`<label class="srch">${ic('search')}<input type="search" placeholder="Belgede ara" aria-label="Belgede ara"></label><span class="hint" aria-live="polite"></span><button class="ib" data-d="-1" aria-label="Önceki">${ic('chevron-up')}</button><button class="ib" data-d="1" aria-label="Sonraki">${ic('chevron-down')}</button><button class="ib" data-c aria-label="Kapat">${ic('x')}</button>`;$('.is',ed.el).before(b);const i=$('input',b),n=$('.hint',b);let t=0;const all=()=>$$('.ip',ed.el).forEach((e,k)=>e._r&&overlay(k));
  const show=()=>{n.textContent=i.value.trim().length<2?'':ed.hits.length?`${ed.hit+1} / ${ed.hits.length}`:'Yok';const h=ed.hits[ed.hit];if(h){const e=$$('.ip',ed.el)[h.p];$('.is',ed.el).scrollTo({top:e.offsetTop+h.r[1]*e.clientWidth/W-140})}all()};
  i.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const q=i.value.trim(),E=ed;E.hits=[];E.hit=0;if(q.length>1)for(let p=0;p<E.pages.length;p++){const P=E.pages[p];if(P.pdf)for(const r of await search(P,q))E.hits.push({p,r});for(const o of P.o)if(o.txt&&o.t!=='k'&&o.txt.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))){const z=bbox(o);E.hits.push({p,r:[z[0],z[1],z[2]-z[0],z[3]-z[1]]})}if(ed!==E||i.value.trim()!==q)return}show()},250)};
  const end=()=>{ed.hits=null;all();b.remove()},st=d=>{if(ed.hits?.length){ed.hit=(ed.hit+d+ed.hits.length)%ed.hits.length;show()}};b.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')end();if(e.key==='Enter')st(e.shiftKey?-1:1)};b.addEventListener('click',e=>{const x=e.target.closest('button');if(x){e.stopPropagation();'c' in x.dataset?end():st(+x.dataset.d)}});i.focus()}
// ---- sayfa düzeni
const rotO=(o,H)=>{const k=W/H,M=(x,y)=>[r1((H-y)*k),r1(x*k)];if(o.pts){const q=[];for(let i=0;i<o.pts.length;i+=3)q.push(...M(o.pts[i],o.pts[i+1]),o.pts[i+2]);return{...o,w:o.w*k,pts:q}}if(o.r)return{...o,w:o.w*k,r:[...M(o.r[0],o.r[1]),...M(o.r[2],o.r[3])]};if(o.rs)return{...o,rs:o.rs.map(([x,y,w,h])=>[...M(x,y+h),r1(h*k),r1(w*k)])};const b=bbox(o),c=M((b[0]+b[2])/2,(b[1]+b[3])/2),w=(b[2]-b[0])*k,h=(b[3]-b[1])*k,n=move(o,0,0,k,b[0],b[1]);return{...n,x:c[0]-w/2,y:c[1]-h/2}};
export const rotP=p=>{const H=ph(p);return{...p,h:Math.round(W*W/H),rot:((p.rot||0)+90)%360,o:p.o.map(o=>rotO(o,H))}};
function pagesSheet(){const sel=new Set([curPage()]);const el=sheet('Sayfalar',`<div class="pgb">${[['l','chevron-left','Öne al'],['r','chevron-right','Arkaya al'],['rot','rotate-cw','Döndür'],['dup','copy','Çoğalt'],['ext','file-output','Yeni nota ayır'],['blank','file-plus-2','Boş sayfa'],['add','files','PDF ekle'],['scan','scan-line','Tara'],['del','trash-2','Sil']].map(([k,i,t])=>`<button data-k="${k}">${ic(i)}<span>${t}</span></button>`).join('')}</div><p class="hint">Seçmek için dokun, birden çok seçebilirsin. Gitmek için çift dokun.</p><div class="pgs"></div>`,{cls:'wide'}),box=$('.pgs',el);
  const ob=new IntersectionObserver(L=>L.forEach(x=>{if(x.isIntersecting&&!x.target._d){x.target._d=1;paint($('canvas',x.target),ed.pages[x.target.dataset.n],260)}}),{root:$('.sb',el),rootMargin:'200px'});
  const draw=()=>{ob.disconnect();box.innerHTML=ed.pages.map((p,i)=>`<button data-n="${i}" draggable="true" aria-pressed="${sel.has(i)}" class="${sel.has(i)?'on':''}"><canvas style="aspect-ratio:${W}/${ph(p)}"></canvas><span>${i+1}</span></button>`).join('');$$('button',box).forEach(b=>ob.observe(b))};draw();
  const set=(P,S)=>{push();ed.pages=P;touch();relayout();sel.clear();S.forEach(i=>sel.add(i));draw()};let dr=null;
  box.onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const i=+b.dataset.n;sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle('on',sel.has(i));b.setAttribute('aria-pressed',sel.has(i))};box.ondblclick=e=>{const b=e.target.closest('[data-n]');if(b){el.close();go(+b.dataset.n)}};
  box.ondragstart=e=>dr=+e.target.closest('[data-n]').dataset.n;box.ondragover=e=>e.preventDefault();box.ondrop=e=>{e.preventDefault();e.stopPropagation();const b=e.target.closest('[data-n]');if(dr==null||!b)return;const t=+b.dataset.n,P=[...ed.pages],[m]=P.splice(dr,1);P.splice(t,0,m);dr=null;set(P,[t])};
  $('.pgb',el).onclick=async e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;const S=[...sel].sort((a,b)=>a-b),P=[...ed.pages],last=S.length?S.at(-1)+1:P.length;if(!S.length&&!/blank|add|scan/.test(k))return toast('Önce sayfa seç');
    if(k==='l'){if(S[0]===0)return;S.forEach(i=>{[P[i-1],P[i]]=[P[i],P[i-1]]});set(P,S.map(i=>i-1))}if(k==='r'){if(S.at(-1)===P.length-1)return;[...S].reverse().forEach(i=>{[P[i+1],P[i]]=[P[i],P[i+1]]});set(P,S.map(i=>i+1))}
    if(k==='rot')set(P.map((p,i)=>sel.has(i)?p.pdf?rotP(p):p.img?p:{...p,h:Math.round(W*W/ph(p)),o:p.o.map(o=>rotO(o,ph(p)))}:p),S);if(k==='dup'){const c=S.map(i=>structuredClone(P[i]));P.splice(last,0,...c);set(P,c.map((_,i)=>last+i))}
    if(k==='del'){if(S.length===P.length)return toast('Son sayfa silinemez');set(P.filter((_,i)=>!sel.has(i)),[])}if(k==='blank'){P.splice(last,0,newPage(P[last-1]));set(P,[last])}
    if(k==='ext'){const n=get(ed.id),x=put({type:'note',kind:'ink',title:(n.title||'Not')+` (s. ${S.map(i=>i+1).join(', ')})`,folder:n.folder,pages:structuredClone(S.map(i=>P[i]))});toast('Yeni not oluşturuldu','Aç',()=>{el.close();A.note({dataset:{id:x.id}})})}
    if(k==='add'||k==='scan'){const N=k==='scan'?await scanPages():await pickPdf();if(N.length){P.splice(last,0,...N);set(P,N.map((_,i)=>last+i))}}}}
const pickPdf=()=>new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept='.pdf,application/pdf';i.oncancel=()=>ok([]);i.onchange=async()=>{const f=i.files[0];if(!f)return ok([]);const {pdfPages}=await import('./docs.js');const r=await pdfPages(await addFile(f,f.name));if(!r)toast('PDF açılamadı');ok(r?.pages||[])};i.click()});
// ---- imza
function sign(){const L=conf('sigs',[]);const el=sheet('İmza',`${L.length?`<div class="sgs">${L.map((_,i)=>`<div><button data-u="${i}" aria-label="${i+1}. imzayı ekle"><canvas width="300" height="120"></canvas></button><button class="ib" data-r="${i}" aria-label="İmzayı sil">${ic('trash-2')}</button></div>`).join('')}</div>`:''}<p class="hint">Kalemle, parmakla veya fareyle çiz.</p><canvas class="sgp" width="900" height="360"></canvas>`,{foot:`<button class="btn" data-cl>Temizle</button><button class="btn pri" data-ok>Kaydet ve ekle</button>`});let S=[],a=null;const c=$('.sgp',el),g=c.getContext('2d');
  const mk=(S,k,dx,dy)=>S.map(p=>({t:'p',c:'#0b2a6b',w:5*k,b:'pen',pr:0,pts:p.map((v,i)=>i%3===0?v*k+dx:i%3===1?v*k+dy:v)})),bx=S=>{const f=S.flatMap(p=>p.filter((_,i)=>i%3===0)),h=S.flatMap(p=>p.filter((_,i)=>i%3===1));return[Math.min(...f),Math.min(...h),Math.max(...f),Math.max(...h)]};
  $$('[data-u]',el).forEach((b,i)=>{const z=bx(L[i]),q=$('canvas',b),k=Math.min(280/(z[2]-z[0]||1),100/(z[3]-z[1]||1));mk(L[i],k,10-z[0]*k,10-z[1]*k).forEach(o=>drawObj(q.getContext('2d'),o))});const dr=()=>{g.clearRect(0,0,900,360);mk(S,1,0,0).forEach(o=>drawObj(g,o))};
  const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*360/r.height,50]};c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);a=at(e);S.push(a);dr()};c.onpointermove=e=>{if(a){for(const q of e.getCoalescedEvents?.()||[e])a.push(...at(q));dr()}};c.onpointerup=c.onpointercancel=()=>a=null;
  const use=async s=>{el.close();const z=bx(s),k=Math.min(300/(z[2]-z[0]||1),160/(z[3]-z[1]||1)),p=curPage(),n=mk(s,k,350-z[0]*k,topOf(p)+Math.min(400,ph(ed.pages[p])/3)-z[1]*k),l=ed.pages[p].o.length;push();setP(p,[...ed.pages[p].o,...n]);setTool('la');ed.sel={p,ids:n.map((_,i)=>l+i)};await redraw(p);selBar();toast('İmzayı sürükleyip yerine koy; köşesinden boyutlandır')};
  el.addEventListener('click',e=>{const u=e.target.closest('[data-u]'),r=e.target.closest('[data-r]');if(u)use(L[u.dataset.u]);else if(r){L.splice(r.dataset.r,1);setConf('sigs',L);el.close();sign()}else if(e.target.closest('[data-cl]')){S=[];dr()}else if(e.target.closest('[data-ok]')){S=S.filter(p=>p.length>6);if(!S.length)return toast('Önce imzanı çiz');setConf('sigs',[...L,S].slice(-5));use(S)}})}
// ---- S Pen
function spen(){const s=sp();const el=sheet('Kalem ayarları',`<label class="f"><span>Kalemin yan düğmesine basılıyken</span><select name="b">${[['er','Silgi'],['la','Seçim'],['hl','Fosforlu kalem'],['no','Bir şey yapma']].map(([k,t])=>`<option value="${k}" ${s.btn===k?'selected':''}>${t}</option>`).join('')}</select></label><label class="tg"><span>Şekli düzelt<small>Çizgi, daire, üçgen veya dikdörtgeni çizip bekleyince düzelir</small></span><input type="checkbox" role="switch" name="s" ${s.snap?'checked':''}><i></i></label><label class="tg"><span>Parmakla da çiz<small>Kapalıyken parmak kaydırır, kalem çizer</small></span><input type="checkbox" role="switch" name="f" ${ed.only===false?'checked':''}><i></i></label><p class="hint">Uzaktan hareketler: Telefonda Ayarlar, Gelişmiş özellikler, S Pen, Havalı eylemler altında Yaprak’ı aç. Kalemi sola veya sağa sallamak sayfa değiştirir, yukarı geri alır, aşağı yineler; düğmeye basmak kalem ile silgi arasında geçer.</p>`,{cls:'small'});el.addEventListener('change',()=>{setConf('spen',{btn:$('[name=b]',el).value,snap:$('[name=s]',el).checked});ed.only=!$('[name=f]',el).checked;setConf('ink',{...conf('ink',{}),only:ed.only})})}
function toggleEraser(){
  if(ed.tool==='er')return setTool(ed.beforeEraser||'pen');
  ed.beforeEraser=ed.tool;setTool('er')
}
document.addEventListener('air',e=>{const k=e.detail;if(!ed||ed.edit||openDialogs())return;const i=curPage(),b=n=>$(`[data-i=${n}]`,ed.el).click();({next:()=>go(i+1),prev:()=>go(i-1),up:()=>b('undo'),down:()=>b('redo'),click:toggleEraser,dbl:()=>setTool('la'),cw:()=>b('zi'),ccw:()=>b('zo')})[k]?.()});
/** Elle çizilen kapalı ya da düz çizgiyi düzgün şekle çevirir */
export function snap(pts){const P=[];for(let i=0;i<pts.length;i+=3)P.push([pts[i],pts[i+1]]);const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),a=Math.min(...X),b=Math.min(...Y),c=Math.max(...X),d=Math.max(...Y),D=Math.hypot(c-a,d-b),ds=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);if(P.length<4||D<45)return null;const dev=(p,s,e)=>{const l=ds(s,e);return l<1?ds(p,s):Math.abs((e[0]-s[0])*(s[1]-p[1])-(s[0]-p[0])*(e[1]-s[1]))/l},A0=P[0],Z=P.at(-1);
  if(ds(A0,Z)>D*.75&&Math.max(...P.map(p=>dev(p,A0,Z)))<D*.07){const q=[...A0,...Z];if(Math.abs(q[3]-q[1])<D*.045)q[3]=q[1];else if(Math.abs(q[2]-q[0])<D*.045)q[2]=q[0];return[{s:'line',r:q}]}if(ds(A0,Z)>D*.28)return null;
  const rdp=(i,j)=>{let m=0,k=-1;for(let t=i+1;t<j;t++){const v=dev(P[t],P[i],P[j]);if(v>m){m=v;k=t}}return m>D*.075?[...rdp(i,k),...rdp(k,j)]:[i]};let far=0;P.forEach((p,i)=>{if(ds(p,A0)>ds(P[far],A0))far=i});let K=[...rdp(0,far),...rdp(far,P.length-1)].map(i=>P[i]);K=K.filter((p,i)=>ds(p,K[(i+1)%K.length])>D*.12);K=K.filter((p,i)=>{const u=K[(i+K.length-1)%K.length],v=K[(i+1)%K.length],g=Math.abs(Math.atan2(u[1]-p[1],u[0]-p[0])-Math.atan2(v[1]-p[1],v[0]-p[0]));return Math.abs(Math.PI-(g>Math.PI?2*Math.PI-g:g))>.42});
  const cx=(a+c)/2,cy=(b+d)/2,rx=(c-a)/2||1,ry=(d-b)/2||1,ev=P.reduce((s,p)=>s+Math.abs(Math.hypot((p[0]-cx)/rx,(p[1]-cy)/ry)-1),0)/P.length;const poly=()=>K.map((p,i)=>({s:'line',r:[...p,...K[(i+1)%K.length]]}));
  if(K.length===4&&ev>.075){const ax=K.every((p,i)=>{const q=K[(i+1)%4],g=Math.abs(Math.atan2(q[1]-p[1],q[0]-p[0]))%(Math.PI/2);return Math.min(g,Math.PI/2-g)<.22});return ax?[{s:'rect',r:[a,b,c,d]}]:poly()}if(K.length===3&&ev>.1)return poly();if(ev<.16)return[{s:'ellipse',r:Math.abs(rx-ry)<Math.max(rx,ry)*.14?[cx-(rx+ry)/2,cy-(rx+ry)/2,cx+(rx+ry)/2,cy+(rx+ry)/2]:[a,b,c,d]}];return null}
const tg0=()=>ed.tool==='hl'?ed.hl:ed.pen;
function opts(){
 ed.el.classList.toggle('readHand',ed.tool==='ha');
 $$('[data-t]',ed.el).forEach(b=>{b.classList.toggle('on',b.dataset.t===ed.tool);b.setAttribute('aria-pressed',b.dataset.t===ed.tool)});const o=$('.opt',ed.el),t=ed.tool;
  const cs=(L,v)=>[...new Set([...L,v])].map(c=>`<button class="cc ${c===v?'on':''}" data-c="${c}" style="--c:${c}" aria-label="Renk ${c}"></button>`).join('')+`<label class="cc mix" title="Başka renk"><input type="color" value="${v}" aria-label="Başka renk"></label>`;
  const dot=(v,b)=>Math.max(3,Math.min(24,t==='er'?v*.3:t==='hl'?v*1.7:v))+'px',rg=(v,a,b)=>`<label class="rg" title="Kalınlık"><i style="--d:${dot(v)};--c:${t==='er'?'var(--mute)':color(tg0().c)}"></i><input type="range" min="${a}" max="${b}" value="${v}" aria-label="Kalınlık"></label>`;
  const extra=$('[data-i=extra]',ed.el);
  if(extra){
   const other=[TOOLS[4],PT[0],PT[2]].find(([key])=>key===t);
   extra.classList.toggle('on',!!other);extra.innerHTML=other?ic(other[1]):ic('ellipsis-vertical','across');
   extra.setAttribute('aria-label',(other?other[2]+' · ':'')+'Diğer PDF araçları')
  }
  o.innerHTML=t==='ha'&&extra?'':t==='pen'?`<select data-b aria-label="Kalem türü">${[['pen','Dolma kalem'],['ball','Tükenmez'],['brush','Fırça'],['pcl','Kurşun kalem']].map(([k,n])=>`<option value="${k}" ${ed.pen.b===k?'selected':''}>${n}</option>`).join('')}</select>${rg(ed.pen.w,1,24)}${cs(PENC,ed.pen.c)}`:t==='hl'?rg(ed.hl.w,2,14)+cs(HLC,ed.hl.c):t==='er'?`<select data-em aria-label="Silgi türü"><option value="stroke" ${ed.er.m==='stroke'?'selected':''}>Çizgiyi sil</option><option value="part" ${ed.er.m==='part'?'selected':''}>Değdiği yeri sil</option></select>${rg(ed.er.w,8,80)}`:t==='sh'?`<select data-sh aria-label="Şekil">${[['line','Çizgi'],['arrow','Ok'],['rect','Dikdörtgen'],['ellipse','Daire'],['dim','Ölçü'],['num','Numara'],['redact','Karartma']].map(([k,n])=>`<option value="${k}" ${ed.sh===k?'selected':''}>${n}</option>`).join('')}</select>${rg(ed.pen.w,1,24)}${cs(PENC,ed.pen.c)}`:t==='tx'?cs(PENC,ed.pen.c)+'<span class="hint">Yazmak istediğin yere dokun</span>':t==='ts'?'<span class="hint">Metnin üstünde sürükle, çıkan çubuktan seç</span>':t==='te'?'<span class="hint">Düzelteceğin satıra dokun</span>':t==='la'?'<span class="hint">Çevresini çiz, sonra taşı</span>':'<span class="hint">Sayfayı sürükle</span>';
  const st=()=>setConf('ink',{pc:ed.pen.c,pw:ed.pen.w,pb:ed.pen.b,hc:ed.hl.c,hw:ed.hl.w,ew:ed.er.w,em:ed.er.m,sh:ed.sh,only:ed.only}),tg=()=>t==='hl'?ed.hl:t==='er'?ed.er:ed.pen;
  o.oninput=e=>{if(e.target.type==='range')$('.rg i',o).style.setProperty('--d',dot(+e.target.value))};o.onclick=e=>{const b=e.target.closest('[data-c]');if(b){tg().c=b.dataset.c;st();opts()}};o.onchange=e=>{const x=e.target;if(x.type==='color')tg().c=x.value;if(x.type==='range')tg().w=+x.value;if('b' in x.dataset)ed.pen.b=x.value;if('em' in x.dataset)ed.er.m=x.value;if('sh' in x.dataset)ed.sh=x.value;st();if(x.type==='color')opts()}}
async function placeImages(editor,p,files){
  try{
    const page=editor.pages[p],objects=[];
    for(const f of files){
      const id=await addFile(f,f.name),m=await img(id);
      if(!m){toast('Görsel açılamadı');continue}
      if(ed!==editor||ed.pages[p]!==page)return;
      const scale=Math.min(1,500/m.width,ph(page)*.75/m.height),w=m.width*scale,h=m.height*scale;
      objects.push({t:'i',file:id,x:(W-w)/2,y:Math.max(0,Math.min(ph(page)-h,topOf(p)+60+objects.length*40)),w,h})
    }
    if(!objects.length||ed!==editor||ed.pages[p]!==page)return;
    push();setP(p,[...page.o,...objects]);setTool('la');
    ed.sel={p,ids:objects.map((_,i)=>page.o.length+i)};
    await redraw(p);if(ed===editor)selBar()
  }catch{toast('Görsel eklenemedi')}
}
document.addEventListener('paste',e=>{
  if(!ed||ed.edit||e.defaultPrevented||openDialogs()||e.target.closest('textarea,[contenteditable=true],.frm'))return;
  const target=e.target.closest('.page')||$$('.page').at(-1);
  if(target!==ed.el)return;
  const images=pastedImages(e.clipboardData);
  if(images.length){e.preventDefault();placeImages(ed,curPage(),images)}
});
function leaveEdit(){
 if(!ed?.edit)return;
 ed.edit.close();ed.edit=null;$('.et',ed.el).readOnly=false
}
async function commitPDF(editor,index,prev,page){
 if(ed!==editor||ed.pages[index]!==prev||!get(ed.id)||get(ed.id).trash){
  toast('Sayfa değişti. Sayfayı yeniden seç.');return false
 }
 push();ed.pages=ed.pages.map((q,j)=>j===index?page:q);
 touch();save.flush();
 const [ok]=await Promise.all([flush(),redraw(index)]);
 if(ok===false){toast('Depolama alanı yetersiz. Kaydedilemedi.');return false}
 return true
}
function objects(i,point){
 if(!ed.pages[i]?.pdf||ed.edit||ed.g||openDialogs()||$('.fb',ed.el))return;
 const editor=ed;
 $('.et',ed.el).readOnly=true;save.flush();
 ed.edit=editPdfAt(editor,i,point,(...args)=>commitPDF(editor,...args),()=>{if(ed===editor)leaveEdit()})
}
function pdfActions(i){
 const editor=ed,p=ed.pages[i];
 if(!p?.pdf)return [];
 return [
  {t:'Sayfadan kesit al',icon:'square-dashed',async f(){
   save.flush();
   const {snip}=await import('./snip.js');
   if(ed===editor&&ed.pages[i]===p)snip(ed.id,i+1,p,paint)
  }},
  {t:p.memo?'Sayfa notunu düzenle':'Sayfa notu ekle',icon:'notebook-pen',f:()=>pageMemo(i)},
  {t:'Metni tara (OCR)',icon:'scan-line',f:()=>ocrPage(p)},
  p.pdfBase&&{t:'Özgün sayfaya dön',icon:'rotate-ccw',async f(){
   if(await ask('Özgün sayfa','Bu sayfadaki PDF düzenlemeleri geri alınır. Kalem ve sayfa notları korunur.','Geri dön')){
    clearSel();await commitPDF(editor,i,p,{...p,pdf:p.pdfBase,pdfBase:null,pdfBaseText:null,pdfSearch:null})
   }
  }}
 ]
}
function pageMemo(i){
 const editor=ed,p=ed.pages[i];
 if(!p)return;
 const el=sheet('Sayfa '+(i+1)+' · Not',`<textarea class="pageMemo" rows="6" maxlength="8000" aria-label="Sayfa notu" placeholder="Önemli noktalar, sorular, formüller…" autofocus>${esc(p.memo||'')}</textarea>
  <p class="hint">Notu sayfa numarasından bulabilirsin. PDF çıktısına eklenmez.</p>
  <button class="btn sm" data-card-memo>${ic('notebook-pen')} Kaydet ve tekrar kartı oluştur</button>`,
  {cls:'small',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-save-memo>Kaydet</button>'});
 const saveNote=(card=false)=>{
  const memo=$('textarea',el).value.trim();
  if(card&&!memo)return $('textarea',el).focus();
  if(ed!==editor||ed.pages[i]!==p)return toast('Sayfa değişti. Notu kopyalayıp sayfayı yeniden aç.');
  if((p.memo||'')!==memo){
   push();ed.pages=ed.pages.map((q,j)=>i===j?{...p,memo}:q);
   touch();save.flush();updateNav()
  }
  el.close();
  if(card)A.pdfCard(memo,editor.id,i+1)
 };
 $('[data-save-memo]',el).onclick=()=>saveNote();
 $('[data-card-memo]',el).onclick=()=>saveNote(true);
 $('textarea',el).onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveNote()}}
}
async function onClick(e){
 if(ed.edit&&!ed.edit.selected&&e.target.closest('[data-i],[data-t],[data-pm]'))leaveEdit();
 const t=e.target.closest('[data-t]');if(t)return setTool(t.dataset.t)
  const pm=e.target.closest('[data-pm]');if(pm)return pageMenu(pm,+pm.dataset.pm);const sb=e.target.closest('[data-sb]');if(sb)return selAct(sb.dataset.sb,sb);
  const b=e.target.closest('[data-i]');if(!b)return;const k=b.dataset.i;
  if(ed.edit){
    if(ed.edit.busy)return;
    if(k==='close')return ed.edit.back();
    if((k==='undo'||k==='redo')&&ed.edit.selected)return ed.edit.back();
    if(!['undo','redo','zi','zo','z1','fit'].includes(k))return
  }
  if(k==='extra')return menu(b,[
   ...[PT[0],TOOLS[4],PT[2]].map(([key,icon,t])=>({t,icon,f:()=>setTool(key)})),
   {t:'Resim ekle',icon:'image',f:()=>$('[data-i=img]',ed.el).click()},
   {t:'İmza ekle',icon:'signature',f:()=>$('[data-i=sign]',ed.el).click()}
  ]);
  if(k==='memo')return pageMemo(curPage());
  if(k==='jump')return jumpPage();
  if(k==='star')return starPage(curPage());
  if(k==='fit')return fitPage();
  if(k==='write'||k==='attach'){
    const parent=get(ed.id)?.in,host=$$('.page.tn').find(p=>p._id===parent);
    closeInk();
    if(host){if(k==='write')$('.ed',host)?.focus();else $('[data-mode=file]',host)?.click()}
    return
  }
  if(k==='endless'){
    const key='endless:'+ed.id;
    setConf(key,!conf(key));$('[data-i=endless]',ed.el).setAttribute('aria-pressed',!!conf(key));
    ed.el.classList.toggle('endless',!!conf(key));layout();ed.extend?.();return
  }
  if(k==='paper')return paperMenu(curPage());
  if(k==='pen')return setTool('pen');
  if(k==='tools'){
    const open=$('.it1',ed.el).hidden;
    if(!open)ed.lastTool=ed.tool;
    showTools(open);setConf('pdfTools',open);
    return setTool(open?(ed.lastTool||'ha'):'ha')
  }
  if(k==='close')closeInk();if(k==='undo'||k==='redo'){const [a,c]=k==='undo'?[ed.undo,ed.redo]:[ed.redo,ed.undo];if(!a.length)return;c.push(ed.pages);ed.pages=a.pop();ed.sel=null;selBar();touch();const n=$$('.ip',ed.el).length;n===ed.pages.length?layout():relayout()}
  if(k==='add'){push();ed.pages=[...ed.pages,newPage(ed.pages.at(-1))];touch();relayout();$('.ib2',ed.el).scrollIntoView({behavior:calm()?'instant':'smooth'})}
  if(k==='zi'||k==='zo')zoom(ed.z*(k==='zi'?1.25:.8));if(k==='z1')zoom(1);if(k==='find')findBar();if(k==='pages')pagesSheet();if(k==='sign')sign();if(k==='side'){save.flush();A._sideMenu(ed.el,ed.id)}
  if(k==='img'){
    const editor=ed,p=curPage();
    return menu(b,[
      {t:'Fotoğraf seç',icon:'image',f(){
        const i=document.createElement('input');i.type='file';i.accept='image/*';
        i.onchange=()=>{if(i.files[0])placeImages(editor,p,[i.files[0]])};i.click()
      }},
      {t:'Görsel yapıştır',icon:'copy',async f(){
        try{await placeImages(editor,p,[await readImage()])}catch{toast('Panodan görsel okunamadı')}
      }}
    ])
  }
  if(k==='menu')menu(b,[...pdfActions(curPage()),innerWidth<500&&{t:'Yan yana aç',icon:'columns-2',f(){save.flush();A._sideMenu(ed.el,ed.id)}},!get(ed.id)?.in&&{t:'Bağlantılar',icon:'link',f:()=>A.connections({dataset:{id:ed.id}})},{t:'Yazdır / Önizle',icon:'printer',f:ed.el.printPreview},!ed.pages[curPage()].pdf&&!ed.pages[curPage()].img&&{t:'Kâğıt ve arka plan',icon:'layout-grid',f:()=>paperMenu(curPage())},{t:'PDF olarak kaydet',icon:'download',f:()=>exportPdf()},{t:'Bu sayfayı resim olarak kaydet',icon:'image',async f(){const c=document.createElement('canvas');await paint(c,ed.pages[curPage()],1600);c.toBlob(z=>A._save(z,(get(ed.id).title||'Not')+'.png'))}},ed.pages.some(p=>p.pdf)&&{t:'İçindekiler',icon:'table-of-contents',f:outline},{t:ed.pages.some(p=>p.o.some(o=>o.pn))?'Sayfa numaralarını kaldır':'Sayfa numarası ekle',icon:'list-ordered',f:numbers},Desk&&get(ed.id).src&&{t:'Özgün dosyanın üzerine kaydet',icon:'save',f:backSave},{t:'Belgede ara',icon:'search',f:findBar},{t:'Kalem ayarları',icon:'pen-line',f:spen},ed.pages.some(p=>p.pdf)&&{t:'Metni yazı notuna çevir',icon:'type',async f(){toast('Metin çıkarılıyor…');const n=get(ed.id),h=await toHtml(ed.pages);if(!h)return toast('Bu PDF’te seçilebilir metin yok; taranmış olabilir');const x=put({type:'note',kind:'text',paper:1,title:(n.title||'PDF')+' (metin)',html:h,folder:n.folder});A.note({dataset:{id:x.id}})}},{t:'Belge tara, sona ekle',icon:'scan-line',async f(){const N=await scanPages();if(N.length){push();ed.pages=[...ed.pages,...N];touch();relayout();go(ed.pages.length-N.length)}}},{t:'PDF ekle',icon:'file-plus-2',async f(){const N=await pickPdf();if(N.length){push();ed.pages=[...ed.pages,...N];touch();relayout()}}},{t:'Sürüm geçmişi',icon:'history',f(){save.flush();versions(ed.id)}},'-',{t:'Notu sil',icon:'trash-2',danger:1,f(){const id=ed.id;closeInk();A._trash(id)}}])}
const topOf=i=>{const s=$('.is',ed.el),e=$$('.ip',ed.el)[i];return Math.max(0,(s.scrollTop-e.offsetTop)/e.clientWidth*W)};
// Sorted page bounds let long documents update the counter without walking every page.
function curPage(){
 const sc=$('.is',ed.el),pages=$('.iw',ed.el).children,mid=sc.getBoundingClientRect().top+sc.clientHeight/2;
 return sc.scrollTop<1?0:pageAt(pages,mid)
}
function pageAt(pages,mid){
 let l=0,r=pages.length-1;
 while(l<r){const m=(l+r)>>1;if(pages[m].getBoundingClientRect().bottom>mid)r=m;else l=m+1}
 return l
}
function updateNav(){
 const b=$('[data-i=jump]',ed.el);if(!b)return;
 const i=curPage(),n=ed.pages.length,star=$('[data-i=star]',ed.el),on=!!ed.pages[i]?.starred;
 const label=(i+1)+' / '+n;
 const memo=$('[data-i=memo]',ed.el);
 memo.classList.toggle('hasMemo',!!ed.pages[i]?.memo);
 const progress=$('.readProgress',ed.el);
 if(progress.dataset.page!==label){
  progress.dataset.page=label;progress.style.transform='scaleX('+((i+1)/n)+')'
 }
 if(b.textContent!==label)b.textContent=label;
 if(star.getAttribute('aria-pressed')!==String(on)){
  star.setAttribute('aria-pressed',String(on));star.title=on?'Yıldızı kaldır':'Sayfayı yıldızla';star.setAttribute('aria-label',star.title)
 }
}
function starPage(i){
 push();ed.pages=ed.pages.map((p,j)=>i===j?{...p,starred:!p.starred}:p);
 touch();save.flush();updateNav()
}
function jumpPage(){
 const editor=ed,n=ed.pages.length,stars=ed.pages.flatMap((p,i)=>p.starred?[i+1]:[]);
 const memos=ed.pages.flatMap((p,i)=>p.memo?[{memo:p.memo,num:i+1}]:[]);
 const el=sheet('Sayfaya git',`<label class="f"><span>Sayfa · 1–${n}</span><input type="number" inputmode="numeric" min="1" max="${n}" value="${curPage()+1}" autofocus></label>
 ${ed.returnPage!=null&&ed.returnPage!==curPage()&&ed.returnPage<n?`<button class="pdfReturn btn sm" data-num="${ed.returnPage+1}">${ic('undo-2')}${ed.returnPage+1}. sayfaya geri dön</button>`:''}
 ${stars.length?`<h4>Yıldızlı sayfalar</h4><div class="pdfStars">${stars.map(i=>`<button class="btn sm" data-num="${i}">${ic('star')}${i}</button>`).join('')}</div>`:''}
 ${memos.length?`<h4>Sayfa notları</h4><div class="pdfMemos">${memos.map(({num,memo})=>`<button data-num="${num}"><b>${num}</b><span>${esc(memo.slice(0,220))}</span>${ic('chevron-right')}</button>`).join('')}</div>`:''}`,
 {cls:'small',foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-jump>Git</button>'});
 const input=$('input',el);
 const jump=k=>{if(ed!==editor)return;if(!Number.isInteger(k)||k<1||k>n){input.reportValidity();input.focus();return}ed.returnPage=curPage();el.close();go(k-1,Math.abs(k-1-ed.returnPage)>3)};
 input.required=true;input.select();input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();jump(+input.value)}};
 el.onclick=e=>{const b=e.target.closest('[data-num]');if(b)jump(+b.dataset.num);else if(e.target.closest('[data-jump]'))jump(+input.value)}
}
function fitPage(){
 if(ed.g)zEnd(1);
 const sc=$('.is',ed.el),i=curPage(),z=clz(Math.min(1,(sc.clientHeight-28)*W/(ph(ed.pages[i])*base())));
 ed.z=Math.abs(ed.z-z)<.01?1:z;layout();go(i,true);sc.scrollLeft=0
}
// ---- yakınlaştırma: hareket boyunca yalnız dönüşüm (GPU), bitince gerçek ölçü ve keskin çizim
const ZL=[.2,5],clz=z=>Math.max(ZL[0],Math.min(ZL[1],z)),soft=z=>z>ZL[1]?ZL[1]*Math.pow(z/ZL[1],.35):z<ZL[0]?ZL[0]*Math.pow(z/ZL[0],.35):z;
function zBegin(x,y){if(ed.g)zEnd(1);document.activeElement?.classList?.contains('itx')&&document.activeElement.blur();$('.sbar',ed.el)?.remove();const sc=$('.is',ed.el),b=$('.iw',ed.el),q=b.getBoundingClientRect();stopPdf();ed.el.classList.add('pz');
  return ed.g={sc,b,l:q.left,t:q.top,sl:sc.scrollLeft,st:sc.scrollTop,cx:x-q.left,cy:y-q.top,k:1,x,y}}
const zTf=(g,k=g.k,x=g.x,y=g.y)=>`translate(${x-g.cx*k-g.l+g.sc.scrollLeft-g.sl}px,${y-g.cy*k-g.t+g.sc.scrollTop-g.st}px) scale(${k})`;
function zShow(){const g=ed?.g;if(!g||g.rq)return;g.rq=requestAnimationFrame(()=>{g.rq=0;if(ed?.g!==g||g.an)return;g.b.style.transform=zTf(g);pct(ed.z*g.k)})}
/** hareketi bitirir: sınır dışındaysa yumuşakça sınıra döner, sonra ölçüyü yerleştirir */
function zEnd(now){const g=ed?.g;if(!g||g.an&&!now)return;const k=clz(ed.z*g.k)/ed.z;if(!now&&Math.abs(k-g.k)>.002)return zAnim(g,k,g.x,g.y,200);cancelAnimationFrame(g.rq);if(g.an)g.k=g.to;zPut(g,clz(ed.z*g.k))}
function zAnim(g,k,x,y,ms){if(calm()){g.k=k;g.x=x;g.y=y;return zPut(g,clz(ed.z*k))}const a=g.b.animate([{transform:zTf(g)},{transform:zTf(g,k,x,y)}],{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});g.an=a;g.to=k;pct(ed.z*k);a.onfinish=()=>{if(ed?.g!==g)return;g.k=k;g.x=x;g.y=y;zPut(g,clz(ed.z*k))}}
function zPut(g,z){const P=g.b.children,B=g.b.getBoundingClientRect(),K=B.width/g.b.offsetWidth,X=B.left+g.cx*K,Y=B.top+g.cy*K,e=P[pageAt(P,Y-7*ed.z*K)],R=e.getBoundingClientRect(),fx=(X-R.left)/R.width,fy=(Y-R.top)/R.height;g.an?.cancel();ed.g=null;ed.z=z;g.b.style.transform='';ed.el.classList.remove('pz');layout();
  const at=()=>{const q=e.getBoundingClientRect();return[g.x-(q.left+fx*q.width),g.y-(q.top+fy*q.height)]};let[dx,dy]=at();g.sc.scrollLeft-=dx;g.sc.scrollTop-=dy;[dx,dy]=at();
  if(Math.hypot(dx,dy)>1.5&&!calm())g.b.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});selBar()}
/** düğme, çift dokunma, klavye: x,y ekran noktası */
function zoom(z,x,y,ms=230){z=clz(z);const r=$('.is',ed.el).getBoundingClientRect();x??=r.left+r.width/2;y??=r.top+r.height/2;if(ed.g)zEnd(1);if(Math.abs(z/ed.z-1)<.005)return;const g=zBegin(x,y);zAnim(g,z/ed.z,x,y,ms)}
function paperMenu(i){
  const editor=ed,page=ed.pages[i];
  if(page.pdf||page.img)return toast('Arka plan için boş bir sayfa ekle');
  pickPaper(page,paper=>{
    if(ed!==editor||ed.pages[i]!==page)return;
    push();ed.pages=ed.pages.map((p,j)=>j===i?{...p,...paper}:p);
    setConf('inkBg',paper.bg);setConf('inkColor',paper.paperColor);touch();redraw(i)
  },[['cornell','Cornell'],['week','Haftalık plan'],['music','Nota'],['yellow','Sarı bloknot'],['dark','Koyu']])
}
function pageMenu(at,i){
  menu(at,[...pdfActions(i),!ed.pages[i].pdf&&!ed.pages[i].img&&{t:'Kâğıt ve arka plan',icon:'layout-grid',f:()=>paperMenu(i)},{t:'Araya sayfa ekle',icon:'file-plus-2',f(){push();ed.pages=ed.pages.toSpliced?ed.pages.toSpliced(i+1,0,newPage(ed.pages[i])):[...ed.pages.slice(0,i+1),newPage(ed.pages[i]),...ed.pages.slice(i+1)];touch();relayout()}},{t:'Sayfayı temizle',icon:'eraser',f(){push();setP(i,[]);redraw(i)}},i>0&&{t:'Yukarı taşı',icon:'chevron-left',f(){push();const p=[...ed.pages];[p[i-1],p[i]]=[p[i],p[i-1]];ed.pages=p;touch();relayout()}},ed.pages.length>1&&{t:'Sayfayı sil',icon:'trash-2',danger:1,f(){push();ed.pages=ed.pages.filter((_,j)=>j!==i);touch();relayout()}}])}
async function selAct(a,at){const q=ed.sel;if(!q)return;const os=ed.pages[q.p].o;if(a==='del'){push();setP(q.p,os.filter((_,i)=>!q.ids.includes(i)));clearSel();redraw(q.p)}
  if(a==='copy'){push();const c=q.ids.map(i=>move(os[i],30,30));setP(q.p,[...os,...c]);ed.sel={p:q.p,ids:c.map((_,i)=>os.length+i)};await redraw(q.p);selBar()}
  if(a==='pal'){const s=sheet('Renk',`<div class="sw big">${[...PENC,...HLC].map(c=>`<button data-c="${c}" aria-label="${c}"><i style="background:${c}"></i></button>`).join('')}</div>`,{cls:'small'});s.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;push();setP(q.p,os.map((o,i)=>q.ids.includes(i)&&o.c?{...o,c:b.dataset.c}:o));redraw(q.p);s.close()})}}
// ---- çizim
const cur1=document.createElement('div');cur1.className='pcur';
window.addEventListener('blur',()=>{
  if(!ed)return;
  ed.sidePressed=false;
  ed.el.classList.remove('pen-erasing');cur1.remove()
});
document.addEventListener('penButton',e=>{
  if(!ed)return;
  ed.sidePressed=!!e.detail;
  ed.el.classList.toggle('pen-erasing',ed.sidePressed&&sp().btn==='er');
  if(!ed.sidePressed)cur1.remove()
});
function wire(sc){let a=null,penT=0,fl2=0,tap=null;const T=new Map();let pinch=null;
  const editor=ed;
  let pendingTap,glidingUntil=0;
  // Touch users can stop a fling or double-tap to zoom without opening a PDF editor.
  const cancelTap=()=>{clearTimeout(pendingTap)};
  editor.el.addEventListener('pointerdown',cancelTap,true);
  const selectAt=(pg,point,delay)=>{
    const p=+pg.dataset.p,page=editor.pages[p],top=sc.scrollTop,left=sc.scrollLeft;
    const run=()=>{
      if(ed!==editor||ed.tool!=='ha'||ed.pages[p]!==page||!pg.isConnected||ed.edit||ed.g||
         openDialogs()||$('.it1',ed.el).hidden||Math.abs(sc.scrollTop-top)>5||Math.abs(sc.scrollLeft-left)>5)return;
      const item=page.o.findLastIndex(o=>{
        if(!['t','e','i'].includes(o.t))return false;
        const [l,t,r,b]=bbox(o);return point[0]>=l&&point[0]<=r&&point[1]>=t&&point[1]<=b
      });
      if(item<0)objects(p,point);
      else if(page.o[item].t==='i'){setTool('la');ed.sel={p,ids:[item]};overlay(p);selBar()}
      else textBox({p,pg,i:item})
    };
    if(delay)pendingTap=setTimeout(run,275);else run()
  };
  const loc=(e,el)=>{const r=el.getBoundingClientRect(),k=W/r.width;return[(e.clientX-r.left)*k,(e.clientY-r.top)*k]};
  const inP=(x,y,L)=>{let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++){const[a,b]=L[i],[d,e]=L[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
  const erase=(x,y)=>{const p=a.p,r=ed.er.w/2,os=ed.pages[p].o;let ch=false;const out=[];for(const o of os){const b=bbox(o);if(x<b[0]-r||x>b[2]+r||y<b[1]-r||y>b[3]+r||/[iet]/.test(o.t)||o.s==='redact'){out.push(o);continue}
      if(o.t==='k'){if(o.rs.some(q=>x>q[0]-r&&x<q[0]+q[2]+r&&y>q[1]-r&&y<q[1]+q[3]+r))ch=true;else out.push(o);continue}
      if(o.t==='s'){const[q,w,e,f]=o.r;let hit=false;for(let k=0;k<=40;k++){const t=k/40;const P=o.s==='rect'?[[q+(e-q)*t,w],[q+(e-q)*t,f],[q,w+(f-w)*t],[e,w+(f-w)*t]]:o.s==='ellipse'?[[(q+e)/2+Math.cos(t*6.3)*(e-q)/2,(w+f)/2+Math.sin(t*6.3)*(f-w)/2]]:[[q+(e-q)*t,w+(f-w)*t]];if(P.some(([m,n])=>Math.hypot(m-x,n-y)<r+o.w)){hit=true;break}}if(hit)ch=true;else out.push(o);continue}
      const seg=[];let c=[],hit=false;for(let i=0;i<o.pts.length;i+=3){let h=Math.hypot(o.pts[i]-x,o.pts[i+1]-y)<r+o.w/2;if(!h&&i>0){const X=o.pts[i-3],Y=o.pts[i-2],dx=o.pts[i]-X,dy=o.pts[i+1]-Y,l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-X)*dx+(y-Y)*dy)/l));if(Math.hypot(X+dx*t-x,Y+dy*t-y)<r){h=true}}if(h){hit=true;if(c.length>=6)seg.push(c);c=[]}else c.push(o.pts[i],o.pts[i+1],o.pts[i+2])}if(c.length>=6)seg.push(c);
      if(!hit)out.push(o);else{ch=true;if(ed.er.m==='part')seg.forEach(s=>out.push({...o,pts:s}))}}
    if(ch){if(!a.ch){push();a.ch=1}setP(p,out);if(!a.rq){a.rq=requestAnimationFrame(()=>{if(a)a.rq=0;redraw(p)})}}};
  sc.addEventListener('pointerdown',e=>{const pg=e.target.closest('.ip');if(e.target.closest('button,textarea,.sbar,.pdfSelection'))return;if(e.pointerType==='pen')penT=e.timeStamp;else if(e.pointerType==='touch'&&(a?.pen||e.timeStamp-penT<450&&ed.tool!=='ts'))return; // avuç
    if(e.pointerType==='pen'&&ed.only==null){ed.only=true;setConf('ink',{...conf('ink',{}),only:true})}
    if(e.pointerType==='touch'){T.set(e.pointerId,[e.clientX,e.clientY]);if(T.size===2){if(a?.k==='draw'||a?.k==='shape'){overlay(a.p)}a=null;const[p,q]=[...T.values()];pinch={d:Math.hypot(p[0]-q[0],p[1]-q[1])||1};fl2=0;zBegin((p[0]+q[0])/2,(p[1]+q[1])/2);return}}
    if(ed.edit&&!ed.edit.selected)leaveEdit();
    if(ed.edit)return;
    let tool=ed.tool;
    const pen=e.pointerType==='pen';
    if(pen){
      ed.sidePressed=And?.penButton?.()??ed.sidePressed;
      ed.el.classList.toggle('pen-erasing',!!ed.sidePressed&&sp().btn==='er');
      if(e.buttons&32||e.button===5)tool='er';
      else if(ed.sidePressed||e.buttons&70||e.button===2||e.button===1){const b=sp().btn;if(b!=='no')tool=b}
    }else if(e.button===2)tool='er';
    if(tool==='ts'&&pg){if(e.pointerType==='pen'&&e.button===0){const c=document.caretRangeFromPoint?.(e.clientX,e.clientY);if(c&&pg.contains(c.startContainer)){e.preventDefault();sc.setPointerCapture(e.pointerId);a={k:'ts',id:e.pointerId,pen:1,n:c.startContainer,o:c.startOffset}}}return}
    if(a||pinch||(e.button===1&&e.pointerType!=='pen')||e.target.closest('.frm input,.frm select'))return;
    const pan=tool==='ha'||(e.pointerType==='touch'&&ed.only===true&&ed.tool!=='la'&&ed.tool!=='tx');
    if(pan||!pg){if(e.pointerType==='touch'||ed.tool==='ha'){const braking=performance.now()<glidingUntil;
      glidingUntil=fl2=0;
      sc.setPointerCapture(e.pointerId);
      a={k:'pan',pg,braking,id:e.pointerId,x:e.clientX,y:e.clientY,l:sc.scrollLeft,t:sc.scrollTop,t0:e.timeStamp,H:[[e.timeStamp,e.clientX,e.clientY]]}};if(!pg)clearSel();return}
    e.preventDefault();document.activeElement?.blur?.();const p=+pg.dataset.p,[x,y]=loc(e,pg);sc.setPointerCapture(e.pointerId);
    cur1.remove();
    if(tool==='er'){clearSel();a={k:'er',temp:pen&&ed.tool!=='er',id:e.pointerId,p,pg,pen,lp:[x,y]};return erase(x,y)}
    if(ed.sel){const b=selBox();if(ed.sel.p===p&&Math.hypot(x-b[0]-b[2],y-b[1]-b[3])<30){a={k:'size',id:e.pointerId,p,pg,x,y};$('.sbar',ed.el)?.remove();return}if(ed.sel.p===p&&x>b[0]&&x<b[0]+b[2]&&y>b[1]&&y<b[1]+b[3]){a={k:'mv',id:e.pointerId,p,pg,x,y};$('.sbar',ed.el)?.remove();return}clearSel()}
    if(tool==='la'){a={k:'la',id:e.pointerId,p,pg,pen,L:[[x,y]]};return}
    if(tool==='te'){a={k:'te',id:e.pointerId,p,pg,x,y};return}
    if(tool==='tx'){const os=ed.pages[p].o,i=os.findLastIndex(o=>{if(o.t!=='t'&&o.t!=='e')return false;const b=bbox(o);return x>b[0]-8&&x<b[2]+8&&y>b[1]-8&&y<b[3]+8});a={k:'tx',id:e.pointerId,p,pg,x,y,i};return}
    if(tool==='sh'&&ed.sh==='num'){const r=14+ed.pen.w*1.6;a={k:'shape',id:e.pointerId,p,pg,pen,o:{t:'s',s:'num',n:Math.max(0,...ed.pages.flatMap(q=>q.o.filter(z=>z.s==='num').map(z=>z.n)))+1,c:ed.pen.c,w:ed.pen.w,r:[x-r,y-r,x+r,y+r].map(r1)}};live();return}
    if(tool==='sh'){a={k:'shape',id:e.pointerId,p,pg,pen,o:{t:'s',s:ed.sh,c:ed.pen.c,w:ed.pen.w,r:[x,y,x,y]}};return}
    const pr=pen&&e.pressure>0;a={k:'draw',id:e.pointerId,p,pg,pen,hx:e.clientX,hy:e.clientY,o:tool==='hl'?{t:'h',c:ed.hl.c,w:ed.hl.w,pts:[x,y,50]}:{t:'p',c:ed.pen.c,w:ed.pen.w,b:ed.pen.b,pr:pr?1:0,pts:[r1(x),r1(y),pr?prs(e,ed.pen.b):50],live:1}};hold();live()});
  // basınç; kurşun kalemde eğim de kalınlaştırır
  const prs=(e,b)=>{let p=e.pressure;if(b==='pcl'){const t=e.altitudeAngle!=null?1-e.altitudeAngle/(Math.PI/2):Math.hypot(e.tiltX||0,e.tiltY||0)/90;p=p*.55+Math.max(0,t-.3)*.9}return Math.max(2,Math.min(100,Math.round(p*100)))};
  const hold=()=>{clearTimeout(a.ht);const me=a;if(a.k==='draw'&&a.o.t==='p'&&sp().snap)a.ht=setTimeout(()=>{if(a!==me||!ed)return;const S=snap(a.o.pts);if(!S)return;a.multi=S.map(x=>({t:'s',c:a.o.c,w:Math.max(1,a.o.w*.9),...x,r:x.r.map(r1)}));a.k='snap';navigator.vibrate?.(12);live()},560)};
  let raf=0;const live=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(a?.o){const dk=darkPaper(ed.pages[a.p]),o=a.k==='draw'&&a.pred?.length?{...a.o,pts:a.o.pts.concat(a.pred)}:a.o;overlay(a.p,g=>(a.multi||[o]).forEach(x=>drawObj(g,x,dk)))}})};
  sc.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&T.has(e.pointerId))T.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch){if(T.size>=2&&ed.g&&!ed.g.an){const[p,q]=[...T.values()],g=ed.g;g.k=soft(ed.z*Math.hypot(p[0]-q[0],p[1]-q[1])/pinch.d)/ed.z;g.x=(p[0]+q[0])/2;g.y=(p[1]+q[1])/2;zShow()}return}
    if(e.pointerType==='pen')penT=e.timeStamp;if(!a&&e.pointerType!=='touch')hover(e);
    if(!a||a.id!==e.pointerId)return;if(a.k==='ts'){const c=document.caretRangeFromPoint?.(e.clientX,e.clientY);if(c&&sc.contains(c.startContainer)&&c.startContainer.parentElement?.closest('.tl'))getSelection().setBaseAndExtent(a.n,a.o,c.startContainer,c.startOffset);return}
    if(a.k==='pan'){const q=a;
      if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>=9)q.dragged=true;
      q.cx=e.clientX;q.cy=e.clientY;q.H.push([e.timeStamp,e.clientX,e.clientY]);while(q.H.length>2&&e.timeStamp-q.H[0][0]>90)q.H.shift();if(!q.rq)q.rq=requestAnimationFrame(()=>{q.rq=0;if(a!==q)return;sc.scrollLeft=q.l-(q.cx-q.x);sc.scrollTop=q.t-(q.cy-q.y)});return}
    e.preventDefault();const ev=e.getCoalescedEvents?.();const E=ev?.length?ev:[e];
    // Düğme bilgisi ilk temastan sonra da gelebilir. Geçici çizgiyi kaydetmeden silgiye geç.
    const side=a.pen&&(ed.sidePressed||e.buttons&70);
    if(a.temp&&!side&&!(e.buttons&32)){a=null;return}
    if(a.pen&&a.k==='draw'&&(e.buttons&32||side&&sp().btn==='er')){
      clearTimeout(a.ht);overlay(a.p);
      a={k:'er',temp:true,id:a.id,p:a.p,pg:a.pg,pen:true,lp:loc(e,a.pg)}
    }
    if(a.k==='draw'){for(const q of E){const[x,y]=loc(q,a.pg),n=a.o.pts.length;if(Math.hypot(x-a.o.pts[n-3],y-a.o.pts[n-2])<.8)continue;a.o.pts.push(r1(x),r1(y),a.o.pr?prs(q,a.o.b):50)}a.pred=[];if(a.pen)for(const q of (e.getPredictedEvents?.()||[]).slice(0,3)){const[x,y]=loc(q,a.pg);a.pred.push(r1(x),r1(y),a.o.pr?prs(q,a.o.b):50)}if(Math.hypot(e.clientX-a.hx,e.clientY-a.hy)>5){a.hx=e.clientX;a.hy=e.clientY;hold()}live();return}if(a.k==='snap')return;
    const[x,y]=loc(e,a.pg);
    if(a.k==='er'){for(const q of E){const[X,Y]=loc(q,a.pg),[u,v]=a.lp||[X,Y],n=Math.min(200,Math.ceil(Math.hypot(X-u,Y-v)/(ed.er.w*.4))||1);for(let i=1;i<=n;i++)erase(u+(X-u)*i/n,v+(Y-v)*i/n);a.lp=[X,Y]}overlay(a.p,g=>{g.strokeStyle='#5f6470';g.lineWidth=1.5;g.beginPath();g.arc(x,y,ed.er.w/2,0,7);g.stroke()})}
    if(a.k==='shape'&&a.o.s==='num'){const r=(a.o.r[2]-a.o.r[0])/2;a.o.r=[x-r,y-r,x+r,y+r].map(r1);return live()}
    if(a.k==='shape'){a.o.r[2]=x;a.o.r[3]=y;if(e.shiftKey){const[l,t]=a.o.r;if(ed.sh==='rect'||ed.sh==='ellipse'){const m=Math.max(Math.abs(x-l),Math.abs(y-t));a.o.r[2]=l+m*Math.sign(x-l);a.o.r[3]=t+m*Math.sign(y-t)}else if(Math.abs(x-l)>Math.abs(y-t))a.o.r[3]=t;else a.o.r[2]=l}live()}
    if(a.k==='la'){a.L.push([x,y]);overlay(a.p,g=>{g.setLineDash([9,6]);g.lineWidth=2.5;g.strokeStyle='#1e56d6';g.beginPath();a.L.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()})}
    if(a.k==='mv'||a.k==='size'){const b=b0(ed.sel);if(!a.h){a.h=1;const os=ed.pages[a.p].o,keep=os.filter((_,i)=>!ed.sel.ids.includes(i));const pg=ed.pages[a.p],pp=a.p;const c=$('.c0',a.pg);paint(document.createElement('canvas'),{...pg,o:keep},c.width).then(g=>{if(a?.h&&ed)c.getContext('2d').drawImage(g.canvas,0,0)})}ed.sel.d=a.k==='mv'?[x-a.x,y-a.y,1]:[0,0,Math.max(.1,(x-b[0])/(b[2]-b[0]))];overlay(a.p)}});
  // havadaki kalem: ucun nereye ve ne kalınlıkta değeceğini göster
  const hover=e=>{const pg=e.target.closest?.('.ip'),t=ed.tool;if(pg&&e.pointerType==='pen')top1(pg);if(!pg||!/^(pen|hl|er)$/.test(t)||e.target.closest('button,textarea')||e.buttons&1){cur1.remove();return}const k=pg.clientWidth/W,er=t==='er'||e.pointerType==='pen'&&(e.buttons&32||(ed.sidePressed||e.buttons&70)&&sp().btn==='er'),d=Math.max(5,(er?ed.er.w:t==='hl'?ed.hl.w*5:ed.pen.w*1.3)*k);cur1.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;width:${d}px;height:${d}px;`+(er?'border:1.5px solid #5f6470':`background:${t==='hl'?ed.hl.c+'88':ed.pen.c}`);if(!cur1.isConnected)document.body.append(cur1)};sc.addEventListener('pointerleave',()=>cur1.remove());sc.addEventListener('scroll',()=>{if(cur1.isConnected)cur1.remove()},{passive:true});
  const end=e=>{T.delete(e.pointerId);if(e.pointerType==='pen')penT=e.timeStamp;if(pinch){if(T.size<2){pinch=null;a=null;zEnd()}return}if(!a||a.id!==e.pointerId)return;const q=a;a=null;clearTimeout(q.ht);if(!ed)return;if(q.k==='ts')return textBar();const os=ed.pages[q.p]?.o;
    if(q.k==='pan'){const mv=Math.hypot(e.clientX-q.x,e.clientY-q.y);if(!q.braking&&!q.dragged&&mv<9&&e.type==='pointerup'&&e.timeStamp-q.t0<280){if(tap&&e.timeStamp-tap[0]<330&&Math.hypot(e.clientX-tap[1],e.clientY-tap[2])<34){tap=null;zoom(ed.z>1.05?1:2.2,e.clientX,e.clientY,260)}else{
       tap=[e.timeStamp,e.clientX,e.clientY];
       if(ed.tool==='ha'&&q.pg&&ed.pages[+q.pg.dataset.p]?.pdf)
         selectAt(q.pg,loc(e,q.pg),e.pointerType==='touch')
      }return}
      if(q.cx!=null){sc.scrollLeft=q.l-(q.cx-q.x);sc.scrollTop=q.t-(q.cy-q.y)}const[t0,x0,y0]=q.H[0],[t1,x1,y1]=q.H.at(-1),dt=t1-t0;if(e.type==='pointercancel'||e.timeStamp-t1>60||dt<6)return;let vx=(x0-x1)/dt,vy=(y0-y1)/dt,l=performance.now(),X=sc.scrollLeft,Y=sc.scrollTop;const me=fl2=l;const f=n=>{if(fl2!==me||a||ed!==editor||!sc.isConnected||ed.edit)return;const d=Math.min(40,n-l);l=n;const k=Math.exp(-d/420);X+=vx*420*(1-k);Y+=vy*420*(1-k);vx*=k;vy*=k;const x=sc.scrollLeft,y=sc.scrollTop;sc.scrollLeft=X;sc.scrollTop=Y;
      if(Math.hypot(sc.scrollLeft-x,sc.scrollTop-y)>2)glidingUntil=n+65;
      if(Math.hypot(vx,vy)>.02&&(Math.abs(X-sc.scrollLeft)<1&&Math.abs(vx)>.01||Math.abs(Y-sc.scrollTop)<1&&Math.abs(vy)>.01))requestAnimationFrame(f)};requestAnimationFrame(f);return}
    if(e.type==='pointercancel'){overlay(q.p);if(q.h){ed.sel.d=null;redraw(q.p)}return}
    if(q.k==='snap'){push();setP(q.p,[...os,...q.multi]);redraw(q.p);return}
    if(q.k==='shape'&&q.o.s==='dim'&&Math.hypot(q.o.r[0]-q.o.r[2],q.o.r[1]-q.o.r[3])>=6){const E=ed;askText('Ölçü','Üzerine yazılacak değer','',{yes:'Ekle',hint:'Örnek: 2,40 m'}).then(v=>{if(ed!==E)return;if(v==null)return overlay(q.p);push();setP(q.p,[...ed.pages[q.p].o,{...q.o,txt:v.trim(),r:q.o.r.map(r1)}]);redraw(q.p)});return}
    if(q.k==='draw'||q.k==='shape'){delete q.o.live;if(q.k==='shape'&&Math.hypot(q.o.r[0]-q.o.r[2],q.o.r[1]-q.o.r[3])<6)return overlay(q.p);push();setP(q.p,[...os,q.o]);const c=$('.c0',q.pg),g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.scale(c.width/W,c.width/W);drawObj(g,q.o,darkPaper(ed.pages[q.p]));q.pg._t=(q.pg._t||0)+1;overlay(q.p)}
    if(q.k==='er'){overlay(q.p);redraw(q.p)}
    if(q.k==='la'){let ids=[];if(q.L.length<6){const[x,y]=q.L[0];const i=os.findLastIndex(o=>{const b=bbox(o);return x>=b[0]-6&&x<=b[2]+6&&y>=b[1]-6&&y<=b[3]+6});if(i>=0)ids=[i]}else os.forEach((o,i)=>{const b=bbox(o);const P=o.pts?[...Array(Math.ceil(o.pts.length/3))].map((_,k)=>[o.pts[k*3],o.pts[k*3+1]]):[[b[0],b[1]],[b[2],b[3]],[(b[0]+b[2])/2,(b[1]+b[3])/2]];if(P.filter(z=>inP(...z,q.L)).length>=P.length*.5)ids.push(i)});ed.sel=ids.length?{p:q.p,ids}:null;overlay(q.p);selBar()}
    if((q.k==='mv'||q.k==='size')){const d=ed.sel?.d;if(d){const b=b0(ed.sel);push();setP(q.p,os.map((o,i)=>ed.sel.ids.includes(i)?move(o,d[0],d[1],d[2],b[0],b[1]):o));ed.sel.d=null;redraw(q.p)}selBar()}
    if(q.k==='tx')textBox(q);if(q.k==='te')editLine(q.p,q.pg,q.x,q.y)};
  sc.addEventListener('pointerup',end);sc.addEventListener('pointercancel',end);sc.addEventListener('contextmenu',e=>{if(e.target.closest('.ip')&&ed.tool!=='ts')e.preventDefault()});
  sc.addEventListener('touchstart',e=>{if(ed?.edit||!e.cancelable)return;if((ed.tool!=='ts'||e.touches.length>1)&&e.target.closest('.ip')&&!e.target.closest('button,textarea'))e.preventDefault()},{passive:false});
  sc.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();if(ed.g?.an)zEnd(1);const g=ed.g||zBegin(e.clientX,e.clientY);g.w=clz(ed.z*(g.w||1)*Math.exp(-Math.max(-28,Math.min(28,e.deltaMode?e.deltaY*20:e.deltaY))*.0085))/ed.z;clearTimeout(wt);wt=setTimeout(()=>{if(ed?.g===g){g.k=g.w;zEnd()}},170);if(!g.lp){g.lp=1;const f=()=>{if(ed?.g!==g)return;g.k+=(g.w-g.k)*.32;g.b.style.transform=zTf(g);pct(ed.z*g.k);requestAnimationFrame(f)};requestAnimationFrame(f)}},{passive:false});let wt=0}
function textBox({p,pg,x,y,i,o:n0}){const os=ed.pages[p].o,o=i>=0?os[i]:n0||{t:'t',x,y:y-16,s:28,c:ed.pen.c,txt:''},k=pg.clientWidth/W;const t=document.createElement('textarea');t.className='itx';t.value=o.txt;t.setAttribute('aria-label','Metin');t.style.cssText=`left:${o.x*k}px;top:${o.y*k}px;font-size:${o.s*k}px;color:${color(o.c)};width:${Math.max(120,pg.clientWidth-o.x*k-10)}px`;if(o.t==='e'){t.rows=1;t.style.fontFamily=`${o.f==='serif'?'YSerif, serif':'YSans, sans-serif'}`;t.style.fontWeight=o.b?700:400;t.style.background=o.bg;t.classList.add('one')}pg.append(t);const f=()=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};t.oninput=f;f();t.focus();
  t.onblur=()=>{const v=o.t==='e'?t.value.replace(/\n/g,' ').trimEnd():t.value.trimEnd();t.remove();if(!ed||v===o.txt)return;push();const n={...o,txt:v};setP(p,i>=0?(v||o.t==='e'?os.map((q,j)=>j===i?n:q):os.filter((_,j)=>j!==i)):[...os,n]);redraw(p);if(o.t==='e'&&!conf('teHint')){setConf('teHint',1);toast('Eski yazı PDF’in içinde gizli kalır. Gizli bilgi silmek için Karartma’yı kullan.')}};t.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'||e.key==='Enter'&&o.t==='e'){e.preventDefault();t.blur()}}}
async function outline(){const src=ed.pages.find(p=>p.pdf),f=(src.pdfBase||src.pdf).file,d=await pdfDoc(f),O=await d?.getOutline().catch(()=>null);if(!O?.length)return toast('Bu PDF’te içindekiler listesi yok');const L=[];const w=(a,n)=>{for(const x of a){if(L.length<800){L.push([x,n]);if(x.items?.length)w(x.items,n+1)}}};w(O,0);
  const el=sheet('İçindekiler',`<div class="otl">${L.map(([x,n],i)=>`<button data-o="${i}" style="padding-left:${12+n*18}px">${esc(x.title||'Adsız')}</button>`).join('')}</div>`);el.addEventListener('click',async e=>{const b=e.target.closest('[data-o]');if(!b)return;const x=L[b.dataset.o][0];el.close();try{const D=typeof x.dest==='string'?await d.getDestination(x.dest):x.dest;if(!D)return x.url&&A._ext(x.url);const n=typeof D[0]==='number'?D[0]:await d.getPageIndex(D[0]),i=ed.pages.findIndex(p=>(p.pdfBase||p.pdf)?.file===f&&(p.pdfBase||p.pdf).n===n+1);i<0?toast('Bu sayfa nottan çıkarılmış'):go(i)}catch{toast('Sayfa bulunamadı')}})}
function numbers(){push();const on=ed.pages.some(p=>p.o.some(o=>o.pn)),N=ed.pages.length;ed.pages=ed.pages.map((p,i)=>{const o=p.o.filter(x=>!x.pn),t=`${i+1} / ${N}`;mg.font='20px Archivo, sans-serif';return{...p,o:on?o:[...o,{t:'t',pn:1,txt:t,x:r1((W-mg.measureText(t).width)/2),y:ph(p)-46,s:20,c:'#5f6470'}]}});touch();layout();toast(on?'Sayfa numaraları kaldırıldı':'Sayfa numaraları eklendi')}
async function backSave(){save.flush();const n=get(ed.id);toast('Kaydediliyor…');try{const {buildPdf}=await import('./pdfout.js');const one=ed.pages.length===1&&ed.pages[0].img&&/\.(png|jpe?g|webp)$/i.test(n.src.p);let b;if(one){const im=await img(ed.pages[0].img),c=document.createElement('canvas');await paint(c,ed.pages[0],im?.naturalWidth||1600);const ty=/png$/i.test(n.src.p)?'image/png':/webp$/i.test(n.src.p)?'image/webp':'image/jpeg';b=await new Promise(r=>c.toBlob(r,ty,.94))}else{if(!/\.pdf$/i.test(n.src.p))return exportPdf();b=await buildPdf(ed.pages,{paint,drawBg,drawObj,title:n.title})}await A._back(n,b)}catch(e){console.error(e);toast('Dosya kaydedilemedi')}}
async function exportPdf(){toast('PDF hazırlanıyor…');const n=get(ed.id),pages=ed.pages;try{const {buildPdf}=await import('./pdfout.js');A._save(await buildPdf(pages,{paint,drawBg,drawObj,title:n.title}),(n.title||'Not')+'.pdf')}catch(e){console.error(e);toast('PDF hazırlanamadı')}}
document.addEventListener('keydown',e=>{if(!ed||openDialogs()||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||document.activeElement?.isContentEditable||$$('.page').at(-1)!==ed.el&&!ed.el.matches('.pa,.pb'))return;if(ed.edit&&!((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)))return;
 if(!ed.edit&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='g'&&$('.pdfNav',ed.el)){
   e.preventDefault();return jumpPage()
  }
  if(!ed.edit&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();findBar()}else if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)){e.preventDefault();$(`[data-i=${e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo'}]`,ed.el).click()}else if((e.key==='Delete'||e.key==='Backspace')&&ed.sel)selAct('del');else{const t={v:'ha',p:'pen',h:'hl',e:'er',s:'la',t:'tx'}[e.key.toLowerCase()];if(t&&!e.ctrlKey&&!e.metaKey)setTool(t);else if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();go(curPage()+(e.key==='PageDown'?1:-1))}}});
