// Belge tarama: fotoğraftaki kâğıdı düzeltir, zemini beyazlatır, sayfa yapar
import {$,$$,ic,fmt,today} from './util.js';
import {S,A,sheet,toast,choose} from './ui.js';
import {addFile,get,put} from './store.js';
/** Tek ya da çok resim: telefonda çek veya seç */
export async function pickImg({cap,multi}={}){let v=cap;if(cap==null&&matchMedia('(pointer:coarse)').matches){v=await choose('Fotoğraf',[{v:1,t:'Fotoğraf çek',icon:'camera'},{v:0,t:'Galeriden seç',icon:'image'}]);if(v==null)return null}const L=await pick(!!v,!multi);return multi?L:L[0]||null}
export const cropOne=(f,t,b,photo=false)=>crop(f,0,1,t,b,photo);
const pick=(cap,one)=>new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept='image/*';if(cap)i.capture='environment';else i.multiple=!one;i.onchange=()=>ok([...i.files]);i.oncancel=()=>ok([]);i.click()});
/** kâğıdın köşeleri: parlak bölgenin uçları; güvenilmezse kenarlara yakın dörtgen */
function corners(d,w,h){const L=new Uint8Array(w*h),hs=new Array(256).fill(0);for(let i=0;i<L.length;i++){L[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10;hs[L[i]]++}let s=0,sb=0,wb=0,mx=0,t=128;hs.forEach((c,i)=>s+=i*c);for(let i=0;i<256;i++){wb+=hs[i];if(!wb||wb===L.length)continue;sb+=i*hs[i];const m=sb/wb-(s-sb)/(L.length-wb),v=wb*(L.length-wb)*m*m;if(v>mx){mx=v;t=i}}
  const B=[[1e9],[-1e9],[1e9],[-1e9]];let n=0;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){if(L[y*w+x]<=t||L[y*w+x-1]<=t||L[y*w+x+1]<=t||L[(y-1)*w+x]<=t||L[(y+1)*w+x]<=t)continue;n++;const a=x+y,b=x-y;if(a<B[0][0])B[0]=[a,x,y];if(a>B[1][0])B[1]=[a,x,y];if(b<B[2][0])B[2]=[b,x,y];if(b>B[3][0])B[3]=[b,x,y]}
  const q=[B[0],B[3],B[1],B[2]].map(z=>[z[1]/w,z[2]/h]);let ar=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];ar+=a[0]*b[1]-b[0]*a[1]}ar=Math.abs(ar/2);return ar>.2&&ar<.985&&n/(w*h)>ar*.6?q:[[.04,.04],[.96,.04],[.96,.96],[.04,.96]]}
function homo(q){const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,D=dx1*dy2-dx2*dy1||1e-9,g=(dx3*dy2-dx2*dy3)/D,h=(dx1*dy3-dx3*dy1)/D;return[x1-x0+g*x1,x3-x0+h*x3,x0,y1-y0+g*y1,y3-y0+h*y3,y0,g,h]}
export function warp(img,q,mode,max=1654){const s=document.createElement('canvas'),k=Math.min(1,3000/Math.max(img.width,img.height));s.width=img.width*k;s.height=img.height*k;const g=s.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,s.width,s.height);const S=g.getImageData(0,0,s.width,s.height).data,P=q.map(([x,y])=>[x*(s.width-1),y*(s.height-1)]),ds=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const w0=Math.max(ds(P[0],P[1]),ds(P[3],P[2])),h0=Math.max(ds(P[0],P[3]),ds(P[1],P[2])),z=Math.min(1,max/w0,2340/h0),w=Math.max(20,Math.round(w0*z)),h=Math.max(20,Math.round(h0*z)),c=document.createElement('canvas');c.width=w;c.height=h;const G=c.getContext('2d'),O=G.createImageData(w,h),o=O.data,m=homo(P),sw=s.width;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const u=x/w,v=y/h,d=m[6]*u+m[7]*v+1,X=(m[0]*u+m[1]*v+m[2])/d,Y=(m[3]*u+m[4]*v+m[5])/d,a=Math.max(0,Math.min(sw-2,X|0)),b=Math.max(0,Math.min(s.height-2,Y|0)),fx=X-a,fy=Y-b,j=(b*sw+a)*4;for(let t=0;t<3;t++)o[i+t]=(S[j+t]*(1-fx)+S[j+4+t]*fx)*(1-fy)+(S[j+sw*4+t]*(1-fx)+S[j+sw*4+4+t]*fx)*fy;o[i+3]=255}
  if(mode!=='renk'){ // zemini bölge bölge ölç, aydınlatmayı düzelt
    const T=Math.max(24,w>>5),nx=Math.ceil(w/T),ny=Math.ceil(h/T),bg=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const V=[];for(let y=j*T;y<Math.min(h,j*T+T);y+=3)for(let x=i*T;x<Math.min(w,i*T+T);x+=3){const p=(y*w+x)*4;V.push((o[p]*3+o[p+1]*6+o[p+2])/10)}V.sort((a,b)=>a-b);bg[j*nx+i]=V[Math.floor(V.length*.85)]||255}
    const mb=[...bg].sort((a,b)=>a-b)[bg.length>>1];for(let i=0;i<bg.length;i++)bg[i]=Math.max(bg[i],mb*.55);
    for(let y=0,i=0;y<h;y++){const Y=Math.max(0,Math.min(ny-1,y/T-.5)),j=Math.min(ny-2,Y|0)<0?0:Math.min(ny-2,Y|0),fy=ny>1?Y-j:0;for(let x=0;x<w;x++,i+=4){const X=Math.max(0,Math.min(nx-1,x/T-.5)),l=Math.max(0,Math.min(nx-2,X|0)),fx=nx>1?X-l:0,a=j*nx+l,r=nx>1?1:0,d=ny>1?nx:0,B=(bg[a]*(1-fx)+bg[a+r]*fx)*(1-fy)+(bg[a+d]*(1-fx)+bg[a+d+r]*fx)*fy;
        if(mode==='sb'){const v=(o[i]*3+o[i+1]*6+o[i+2])/10/B,z=Math.max(0,Math.min(255,(v-.52)/.26*255));o[i]=o[i+1]=o[i+2]=z}else for(let t=0;t<3;t++){const v=o[i+t]/B;o[i+t]=Math.max(0,Math.min(255,(v-.12)/.8*255))}}}}
  G.putImageData(O,0,0);return c}
const crop=(f,k,n,ttl,btn,photo=false)=>new Promise(async ok=>{let img;try{img=await createImageBitmap(f)}catch{toast('Resim açılamadı');return ok(null)}const c=document.createElement('canvas'),z=Math.min(1,900/Math.max(img.width,img.height));c.width=img.width*z;c.height=img.height*z;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,c.width,c.height);const t=document.createElement('canvas'),tz=220/Math.max(c.width,c.height);t.width=c.width*tz;t.height=c.height*tz;const tg=t.getContext('2d');tg.drawImage(c,0,0,t.width,t.height);let q=photo?[[0,0],[1,0],[1,1],[0,1]]:corners(tg.getImageData(0,0,t.width,t.height).data,t.width,t.height),v=null,mode=photo?'renk':'belge';
  const el=sheet(ttl||(n>1?`Belge tara (${k+1} / ${n})`:'Belge tara'),`<p class="hint">Köşeleri istediğin alana sürükle.</p><div class="scn"><div></div></div><div class="scanActions"><button class="btn sm" data-preview>Önizle</button><button class="btn sm" data-rotate>90° döndür</button></div><div class="seg" role="radiogroup">${[['belge','Belge'],['sb','Siyah beyaz'],['renk','Fotoğraf']].map(([a,b])=>`<label><input type="radio" name="md" value="${a}" ${a===mode?'checked':''}><span>${b}</span></label>`).join('')}</div>`,{foot:`<button class="btn" data-all>Tamamını al</button><button class="btn pri" data-ok>${btn||(k+1<n?'Sonraki':'Sayfayı ekle')}</button>`,onclose:()=>{img.close();ok(v)}});
  const b=$('.scn>div',el);b.append(c);b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon/></svg>'+q.map((_,i)=>`<button data-c="${i}" aria-label="${i+1}. köşe"></button>`).join(''));const draw=()=>{$('polygon',b).setAttribute('points',q.map(p=>p.map(x=>x*100).join()).join(' '));$$('[data-c]',b).forEach((h,i)=>{h.style.left=q[i][0]*100+'%';h.style.top=q[i][1]*100+'%'})};draw();
  b.onpointerdown=e=>{const h=e.target.closest('[data-c]');if(!h)return;e.preventDefault();b.setPointerCapture(e.pointerId);b.onpointermove=m=>{const r=b.getBoundingClientRect();q[h.dataset.c]=[Math.max(0,Math.min(1,(m.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(m.clientY-r.top)/r.height))];draw()}};b.onpointerup=b.onpointercancel=()=>b.onpointermove=null;
  let turns=0,show=false;
  const result=src=>{
    const page=warp(src,q,mode);
    if(!turns)return page;
    const rotated=document.createElement('canvas');
    rotated.width=turns%2?page.height:page.width;rotated.height=turns%2?page.width:page.height;
    const g=rotated.getContext('2d');g.translate(rotated.width/2,rotated.height/2);g.rotate(turns*Math.PI/2);
    g.drawImage(page,-page.width/2,-page.height/2);return rotated
  };
  const refresh=()=>{
    $('.scanResult',el)?.remove();b.hidden=show;
    $('[data-preview]',el).textContent=show?'Köşeleri düzelt':'Önizle';
    if(show){const page=result(c);page.className='scanResult';b.after(page)}
  };
  $('[data-preview]',el).onclick=()=>{show=!show;refresh()};
  $('[data-rotate]',el).onclick=()=>{turns=(turns+1)%4;show=true;refresh()};
  el.addEventListener('change',e=>{mode=e.target.value;show=true;refresh()});$('[data-all]',el).onclick=()=>{q=[[0,0],[1,0],[1,1],[0,1]];draw();refresh()};$('[data-ok]',el).onclick=()=>{try{
    for(let i=0;i<4;i++){
      const [a,b,c]=[q[i],q[(i+1)%4],q[(i+2)%4]];
      if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<.001)return toast('Köşeler çakışıyor. Kırpmayı düzelt.')
    }
    v=result(img);el.close()
  }catch{toast('Görüntü işlenemedi. Kırpmayı kontrol et.')}}});
export async function scanPages(){const v=matchMedia('(pointer:coarse)').matches?await choose('Belge tara',[{v:'c',t:'Fotoğraf çek',icon:'camera'},{v:'g',t:'Galeriden seç',icon:'image'}]):'g';if(!v)return[];const out=[];let F=await pick(v==='c');
  while(F.length){for(let i=0;i<F.length;i++){const c=await crop(F[i],i,F.length);if(!c)continue;const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));out.push({bg:'blank',h:Math.round(1000*c.height/c.width),img:await addFile(b,'tarama.jpg'),o:[]})}
    if(v==='c'&&out.length&&await choose(`${out.length} sayfa tarandı`,[{v:1,t:'Bir sayfa daha',icon:'camera'},{v:0,t:'Bitir',icon:'check'}]))F=await pick(true);else F=[]}return out}
A.scan=async()=>{const p=await scanPages();if(p.length){const n=put({type:'note',kind:'ink',title:'Tarama '+fmt(today(),'k'),folder:get(S.nf)?.type==='folder'?S.nf:null,pages:p});A.note({dataset:{id:n.id}})}};
