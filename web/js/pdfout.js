import {darkPaper} from './paper.js';
// Sayfaları gerçek PDF'e yazar: özgün PDF sayfaları olduğu gibi kalır, çizimler vektör, yazılar seçilebilir olur.
import {script} from './util.js';
import {getBlob} from './store.js';
import {view} from './pdfx.js';
import {fvObjs,fillForm} from './form.js';
const W=1000,FN={Archivo:'archivo',YSans:'sans',YSansB:'sansb',YSerif:'serif',YSerifB:'serifb'};
class Path{constructor(){this.o=[]}moveTo(...a){this.o.push(['m',...a])}lineTo(...a){this.o.push(['l',...a])}quadraticCurveTo(...a){this.o.push(['q',...a])}bezierCurveTo(...a){this.o.push(['c',...a])}closePath(){this.o.push(['z'])}
  rect(x,y,w,h){this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.closePath()}
  ellipse(x,y,a,b){const k=.5523,p=[[x+a,y],[x+a,y+b*k,x+a*k,y+b,x,y+b],[x-a*k,y+b,x-a,y+b*k,x-a,y],[x-a,y-b*k,x-a*k,y-b,x,y-b],[x+a*k,y-b,x+a,y-b*k,x+a,y]];this.moveTo(...p[0]);p.slice(1).forEach(q=>this.bezierCurveTo(...q));this.closePath()}}
class Ctx{pdf=1;Path=Path;constructor(P,page,fonts,imgs){Object.assign(this,{P,page,fonts,imgs,ops:[],st:[],fillStyle:'#000',strokeStyle:'#000',lineWidth:1,globalAlpha:1,lineCap:'butt',font:'10px Archivo',textBaseline:'alphabetic',p:new Path(),gs:{},fk:{}})}
  save(){this.st.push([this.fillStyle,this.strokeStyle,this.lineWidth,this.globalAlpha,this.lineCap,this.font,this.textBaseline])}
  restore(){[this.fillStyle,this.strokeStyle,this.lineWidth,this.globalAlpha,this.lineCap,this.font,this.textBaseline]=this.st.pop()}
  beginPath(){this.p=new Path()}moveTo(...a){this.p.moveTo(...a)}lineTo(...a){this.p.lineTo(...a)}rect(...a){this.p.rect(...a)}ellipse(...a){this.p.ellipse(...a)}closePath(){this.p.closePath()}
  col(c){let h=c.replace('#','');if(h.length<=4)h=[...h].map(x=>x+x).join('');const n=i=>parseInt(h.slice(i,i+2),16)/255;return[n(0),n(2),n(4),(h.length===8?n(6):1)*this.globalAlpha]}
  put(...o){this.ops.push(...o)}
  alpha(a){const P=this.P;a=Math.round(a*100)/100;this.gs[a]||=this.page.node.newExtGState('GS',this.page.doc.context.register(this.page.doc.context.obj({Type:'ExtGState',ca:a,CA:a})));this.put(P.setGraphicsState(this.gs[a]))}
  path(p){const P=this.P;for(const [k,...a] of p.o)this.put(k==='m'?P.moveTo(...a):k==='l'?P.lineTo(...a):k==='q'?P.appendQuadraticCurve(...a):k==='c'?P.appendBezierCurve(...a):P.closePath())}
  fill(p=this.p){if(!p.o.length)return;const P=this.P,c=this.col(this.fillStyle);this.alpha(c[3]);this.put(P.setFillingRgbColor(c[0],c[1],c[2]));this.path(p);this.put(P.fill())}
  stroke(){if(!this.p.o.length)return;const P=this.P,c=this.col(this.strokeStyle),r=this.lineCap==='round'?1:0;this.alpha(c[3]);this.put(P.setStrokingRgbColor(c[0],c[1],c[2]),P.setLineWidth(this.lineWidth),P.setLineCap(r),P.setLineJoin(r));this.path(this.p);this.put(P.stroke())}
  fillRect(x,y,w,h){const p=new Path();p.rect(x,y,w,h);this.fill(p)}
  fillText(t,x,y){if(!t)return;const P=this.P,m=/([\d.]+)px (\w+)/.exec(this.font),f=this.fonts[FN[m[2]]||'archivo'],z=+m[1],c=this.col(this.fillStyle);if(!f)return;if(this.textBaseline==='top')y+=top(this.font,z);this.fk[f.name]||=this.page.node.newFontDictionary(f.name,f.ref);this.alpha(c[3]);this.put(P.setFillingRgbColor(c[0],c[1],c[2]),P.beginText(),P.setFontAndSize(this.fk[f.name],z),P.setTextMatrix(1,0,0,-1,x,y),P.showText(f.encodeText(t)),P.endText())}
  image(o){const i=this.imgs.get(o);if(!i)return;const P=this.P;this.alpha(1);this.put(P.pushGraphicsState(),P.concatTransformationMatrix(o.w,0,0,-o.h,o.x,o.y+o.h),P.drawObject(this.page.node.newXObject('Im',i.ref)),P.popGraphicsState())}}
const mg=document.createElement('canvas').getContext('2d');function top(f,z){mg.font=f;mg.textBaseline='top';const m=mg.measureText('x');return m.alphabeticBaseline!=null?Math.abs(m.alphabeticBaseline):z*.85}
const inv=([a,b,c,d,e,f])=>{const k=a*d-b*c;return[d/k,-b/k,-c/k,a/k,(c*f-d*e)/k,(b*e-a*f)/k]};
export async function buildPdf(pages,{paint,drawBg,drawObj,title}){await script('lib/pdf-lib.min.js');await script('lib/fontkit.js');const P=PDFLib,src=new Map();
  const load=async f=>{if(!src.has(f))src.set(f,(async()=>{const b=await getBlob(f);if(!b)return null;try{return await P.PDFDocument.load(await b.arrayBuffer(),{updateMetadata:false})}catch(e){console.warn('özgün PDF aktarılamadı',e.message);return null}})());return src.get(f)};
  const hidden=p=>(p.o||[]).some(o=>o.s==='redact'),raw=async p=>p.pdf&&!hidden(p)?load(p.pdf.file):null;
  // Tek PDF, sayfaları yerli yerinde: belgeyi olduğu gibi koru (form, yer imi, bağlantı)
  const f0=pages[0]?.pdf?.file,s0=f0&&!pages.some(hidden)?await load(f0):null,same=s0&&s0.getPageCount()===pages.length&&pages.every((p,i)=>p.pdf?.file===f0&&p.pdf.n===i+1);
  const out=same?s0:await P.PDFDocument.create();out.registerFontkit(fontkit);if(title&&!same)out.setTitle(title);
  // doldurulan form alanları: mümkünse asıl alana, değilse sayfaya yazılır
  if(pages.some(p=>p.fv)){let bad=null;if(same){let f;try{f=await out.embedFont(await(await fetch(new URL('../fonts/sans.ttf',import.meta.url))).arrayBuffer(),{subset:true})}catch{}bad=await fillForm(out,pages,f)}pages=pages.map(p=>{const x=p.fv?fvObjs(p,bad):[];return x.length?{...p,o:[...x,...(p.o||[])]}:p})}
  // kopyalar: ortak yazı tipleri yinelenmesin diye dosya başına tek seferde
  const got=new Map();if(!same){const by=new Map();for(const p of pages){const s=await raw(p);if(!s)continue;const L=by.get(s)||by.set(s,[]).get(s);let r=L.find(r=>!r.some(q=>q.pdf.n===p.pdf.n));if(!r)L.push(r=[]);r.push(p)}for(const [s,L] of by)for(const r of L){const c=await out.copyPages(s,r.map(p=>p.pdf.n-1));r.forEach((p,i)=>got.set(p,c[i]))}}
  // yazı tipleri ve resimler
  const fonts={},need=new Set(),imgs=new Map(),fc={};for(const p of pages){if(!p.pdf&&p.bg==='week')need.add('archivo');for(const o of p.o||[]){if(o.t==='t'||o.s==='dim'||o.s==='num')need.add('archivo');if(o.t==='e')need.add((o.f||'sans')+(o.b?'b':''))}}
  for(const n of need)try{fonts[n]=await out.embedFont(await(await fetch(new URL('../fonts/'+n+'.ttf',import.meta.url))).arrayBuffer(),{subset:true})}catch(e){console.warn('yazı tipi',e.message)}
  const pic=async b=>{const t=b.type;if(t==='image/jpeg')return out.embedJpg(await b.arrayBuffer());if(t==='image/png')return out.embedPng(await b.arrayBuffer());const m=await createImageBitmap(b),c=document.createElement('canvas');c.width=m.width;c.height=m.height;c.getContext('2d').drawImage(m,0,0);return out.embedPng(await(await new Promise(r=>c.toBlob(r))).arrayBuffer())};
  const file=async f=>{if(!(f in fc)){const b=await getBlob(f);try{fc[f]=b?await pic(b):null}catch{fc[f]=null}}return fc[f]};
  const cs={};for(const n of need)cs[n]=new Set(fonts[n]?.getCharacterSet()||[]);
  const ready=async p=>{const L=[];for(const o of p.o||[]){if(o.t==='i'){imgs.set(o,await file(o.file));L.push(o)}else if((o.t==='t'||o.t==='e')&&[...o.txt].some(ch=>ch!=='\n'&&!cs[o.t==='t'?'archivo':(o.f||'sans')+(o.b?'b':'')].has(ch.codePointAt(0)))){const c=document.createElement('canvas'),k=3,h=(o.t==='t'?o.txt.split('\n').length*4*o.s*1.3:o.h)+20;const w=o.t==='e'?Math.max(o.w,o.s*o.txt.length)+10:W-o.x;c.width=w*k;c.height=Math.min(h,4000/k)*k;const g=c.getContext('2d');g.scale(k,k);g.translate(-o.x,-o.y);drawObj(g,o,darkPaper(p));const n={t:'i',x:o.x,y:o.y,w,h:c.height/k};imgs.set(n,await pic(await new Promise(r=>c.toBlob(r))));L.push(n)}else L.push(o)}return L};
  for(let i=0;i<pages.length;i++){const p=pages[i],H=p.h||1414;let pg=same?out.getPage(i):got.get(p),M;
    if(pg){if(!same)out.addPage(pg);const q=await view(p);if(p.rot)pg.setRotation(P.degrees(q.rotation));if(!p.o?.length)continue;M=inv(q.v.transform);pg.node.normalize();const c=out.context,w=o=>c.register(c.contentStream([o]));pg.node.wrapContentStreams(w(P.pushGraphicsState()),w(P.popGraphicsState()))}
    else{const k=595.28/W;pg=out.addPage([595.28,H*k]);M=[k,0,0,-k,0,H*k];if(p.pdf||hidden(p)){const c=document.createElement('canvas');await paint(c,p,2000);const m=await out.embedJpg(await(await new Promise(r=>c.toBlob(r,'image/jpeg',.9))).arrayBuffer());pg.drawImage(m,{x:0,y:0,width:595.28,height:H*k});continue}}
    const L=await ready(p),g=new Ctx(P,pg,fonts,imgs);if(p.img){const o={x:0,y:0,w:W,h:H};imgs.set(o,await file(p.img));g.image(o)}else if(!p.pdf&&(p.bg!=='blank'||p.paperColor))drawBg(g,p);L.forEach(o=>drawObj(g,o,darkPaper(p)));
    pg.pushOperators(P.pushGraphicsState(),P.concatTransformationMatrix(...M),...g.ops,P.popGraphicsState())}
  return new Blob([await out.save()],{type:'application/pdf'})}
