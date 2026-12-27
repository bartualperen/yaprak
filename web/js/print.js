import {$,esc,script} from './util.js';
import {A,sheet,val,openDialogs,toast,pages} from './ui.js';
import {conf,setConf} from './store.js';

export function range(text,count){
 if(!text)return Array.from({length:count},(_,i)=>i);
 const ids=new Set();
 for(const part of text.split(',')){
  const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!m||+m[1]<1||+(m[2]||m[1])>count||+m[1]>+(m[2]||m[1]))throw Error('Sayfa aralığını kontrol et.');
  for(let i=+m[1];i<=+(m[2]||m[1]);i++)ids.add(i-1)
 }
 return [...ids]
}
function grid(rows,cells,w,h){
 let r=0,c=0,end=rows.length,right=rows.reduce((a,x)=>Math.max(a,x?.length||0),0);
 if(cells){
  const m=cells.toUpperCase().match(/^([A-Z]{1,3})([1-9]\d*)(?::([A-Z]{1,3})([1-9]\d*))?$/);
  if(!m)throw Error('Hücre aralığı örneği A1:F20');
  const col=s=>[...s].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0);
  r=m[2]-1;c=col(m[1])-1;end=+(m[4]||m[2]);right=col(m[3]||m[1]);
  if(end<=r||right<=c||end>rows.length||right>200)throw Error('Hücre aralığı tablo dışında.')
 }
 if(end<=r||right<=c)throw Error('Sayfa boş.');
 const cols=right-c,per=Math.max(1,Math.floor(h/w*Math.max(8,cols)*5));
 return Array.from({length:Math.ceil((end-r)/per)},(_,i)=>({start:r+i*per,end:Math.min(end,r+(i+1)*per),c,cols,per}))
}
function table(rows,d,w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const g=canvas.getContext('2d'),cw=w/d.cols,rh=h/d.per;
 g.fillStyle='white';g.fillRect(0,0,w,h);g.strokeStyle='#abb3be';g.fillStyle='#182132';g.textBaseline='middle';
 g.font=Math.max(1,rh*.53)+'px sans-serif';
 for(let i=d.start;i<d.end;i++)for(let j=0;j<d.cols;j++){
  const x=j*cw,y=(i-d.start)*rh;
  g.strokeRect(x,y,cw,rh);g.fillText(String(rows[i]?.[j+d.c]??''),x+cw*.03,y+rh/2,cw*.94)
 }
 return canvas
}
export function preview({title,items,paint,rows,current=1}){
 const prefs=conf('paperPrint',{}),sizes={A3:[297,420],A4:[210,297],A5:[148,210]};
 const select=(name,label,choices)=>`<label class="f"><span>${label}</span><select name="${name}">${choices.map(([v,t])=>`<option value="${v}" ${prefs[name]===String(v)?'selected':''}>${t}</option>`).join('')}</select></label>`;
 let ticket=0,index=0,busy=false,job;
 const clear=()=>{if(job){for(const img of job.querySelectorAll('img'))URL.revokeObjectURL(img.src);job.remove();job=null}};
 const el=sheet('Yazdırma önizlemesi',`<div class="prOpts">
 ${select('size','Kâğıt',[['A4','A4'],['A3','A3'],['A5','A5']])}
 ${select('dir','Yön',[['v','Dikey'],['h','Yatay']])}
 ${rows?'<label class="f"><span>Hücreler</span><input name="cells" placeholder="Tümü veya A1:F20"></label>':select('num','Kâğıt başına',[[1,'1 sayfa'],[2,'2 sayfa'],[4,'4 sayfa']])}
 <label class="f"><span>Sayfalar</span><input name="range" placeholder="Tümü veya 1-3, 5"></label></div>
 ${rows?'<small>Etkin sekmedeki hücre değerleri genişliğe sığdırılır. Biçimler ve grafikler aktarılmaz.</small>':`<button class="lk" data-current>Bu sayfa (${current})</button>${items.some(p=>p.pdf||p.img)?'<label class="li"><input name="marks" type="checkbox" checked> PDF ve tarama işaretlemelerini göster</label>':''}`}
 <label class="li"><input type="checkbox" name="mono"> Gri tonlarda yazdır</label><div class="prNav"><button class="ib" data-prev aria-label="Önceki">‹</button><span role="status"></span><button class="ib" data-next aria-label="Sonraki">›</button></div>
 <div class="prView"></div>`,{cls:'printDialog',foot:'<button class="btn" data-export>PDF kaydet</button><button class="btn pri" data-print>Yazdır</button>',onclose:()=>{ticket++;clear()}});
 const status=$('[role=status]',el),view=$('.prView',el);
 function plan(){
  const size=val(el,'size'),dir=val(el,'dir'),num=rows?1:+val(el,'num');
  const [w,h]=dir==='v'?sizes[size]:[...sizes[size]].reverse();
  const data=rows?grid(rows,val(el,'cells'),w-16,h-16):items;
  const ids=range(val(el,'range'),data.length);
  if(!ids.length)throw Error('Sayfa bulunamadı.');
  return {w,h,num,ids,data,total:Math.ceil(ids.length/num),mono:$('[name=mono]',el).checked,marks:$('[name=marks]',el)?.checked??true,size,dir}
 }
 async function draw(p,i,res){
  const out=document.createElement('canvas');out.width=p.w*res;out.height=p.h*res;
  const g=out.getContext('2d');g.fillStyle='white';g.fillRect(0,0,out.width,out.height);
  const cols=p.num===4||p.num===2&&p.w>p.h?2:1,dx=(p.w-12)*res/cols,dy=(p.h-12)*res/(p.num/cols);
  for(const [j,id] of p.ids.slice(i*p.num,(i+1)*p.num).entries()){
   const item=p.data[id],cw=dx-4*res,ch=dy-4*res;
   const c=rows?table(rows,item,cw,ch):document.createElement('canvas');
   if(!rows)await paint(c,item,Math.max(1,Math.round(Math.min(cw,ch*1000/(item.h||1414)))),{bgOnly:!p.marks&&!!(item.pdf||item.img)});
   const s=Math.min(cw/c.width,ch/c.height);
   if(p.mono)g.filter='grayscale(1)';g.drawImage(c,8*res+j%cols*dx+(cw-c.width*s)/2,8*res+Math.floor(j/cols)*dy+(ch-c.height*s)/2,c.width*s,c.height*s);
   c.width=1
  }
  return out
 }
 async function update(){
  const t=++ticket;view.replaceChildren();clear();
  try{
   const p=plan();index=Math.max(0,Math.min(index,p.total-1));
   status.textContent=`${index+1} / ${p.total} kâğıt · ${p.data.length} kaynak sayfa`;
   $('[data-prev]',el).disabled=!index;$('[data-next]',el).disabled=index===p.total-1;
   const c=await draw(p,index,3);if(t===ticket)view.append(c)
  }catch(e){if(t===ticket)status.textContent=e.message}
 }
 el.oninput=()=>{index=0;update()};
 $('[data-prev]',el).onclick=()=>{index--;update()};$('[data-next]',el).onclick=()=>{index++;update()};
 if(!rows)$('[data-current]',el).onclick=()=>{$('[name=range]',el).value=current;update()};
 async function run(pdf){
  if(busy)return;busy=true;const t=++ticket;
  try{
   const p=plan();setConf('paperPrint',{size:p.size,dir:p.dir,num:String(p.num)});
   let doc;
   if(pdf){await script('lib/pdf-lib.min.js');doc=await PDFLib.PDFDocument.create()}
   if(t!==ticket)return;clear();job=document.createElement('div');job.className='printJob';
   job.innerHTML=`<style>@media print{@page{size:${p.w}mm ${p.h}mm;margin:0}body:has(.printJob)>:not(.printJob){display:none!important}.printJob{display:block!important}.printJob img{display:block;width:100%;height:auto;break-after:page}.printJob img:last-child{break-after:auto}}</style>`;
   for(let i=0;i<p.total;i++){
    status.textContent=`Hazırlanıyor · ${i+1}/${p.total}`;
    const c=await draw(p,i,6);if(t!==ticket)return;
    const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.95));c.width=1;if(t!==ticket)return;
    if(pdf){
     const image=await doc.embedJpg(await blob.arrayBuffer()),width=p.w*72/25.4,height=p.h*72/25.4;
     doc.addPage([width,height]).drawImage(image,{x:0,y:0,width,height})
    }else{
     const img=new Image();img.src=URL.createObjectURL(blob);job.append(img);await img.decode()
    }
    if(t!==ticket)return
   }
   if(t!==ticket)return;if(pdf)await A._save(new Blob([await doc.save()],{type:'application/pdf'}),(title||'Belge')+'.pdf');
   else{document.body.append(job);A._print(title)}
   status.textContent=p.total+' kâğıt hazır'
  }catch(e){status.textContent=e.message||'Hazırlanamadı'}finally{busy=false}
 }
 $('[data-print]',el).onclick=()=>run(false);$('[data-export]',el).onclick=()=>run(true);update()
}
document.addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='p')return;
 const page=e.target.closest?.('.page')||pages().at(-1);
 if(!page)return;
 e.preventDefault();if(openDialogs())return;
 if(page.printPreview)page.printPreview();
 else if(page.matches('.tn'))A.printText(page);
 else toast('Bu dosya türünde yazdırma desteklenmiyor.')
},true);

A.printText=page=>{
 if(!page?.isConnected)return;
 document.querySelectorAll('.printText').forEach(p=>p.classList.remove('printText'));
 page.classList.add('printText');
 A._print($('.et',page)?.value)
};
