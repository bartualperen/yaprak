// A worker owns one temporary single-page document. Closing the editor releases its entire heap.
import {init} from '../lib/pdfium/index.browser.js';
let api,mem,doc,page,tmp;
const must=(value,message='PDF işlemi tamamlanamadı.')=>{if(!value)throw Error(message);return value};
const alloc=size=>must(mem._malloc(size),'Yeterli bellek yok.');
function bytes(data){
 const raw=new Uint8Array(data),p=alloc(raw.length);
 mem.HEAPU8.set(raw,p);return p
}
function matrix(obj){
 must(api.FPDFPageObj_GetMatrix(obj,tmp));
 return [...new Float32Array(mem.HEAPU8.buffer,tmp,6)]
}
function bounds(obj){
 if(!api.FPDFPageObj_GetBounds(obj,tmp,tmp+4,tmp+8,tmp+12))return null;
 return [...new Float32Array(mem.HEAPU8.buffer,tmp,4)]
}
async function open({file,number}){
 const res=await fetch(new URL('../lib/pdfium/pdfium.wasm',import.meta.url));
 must(res.ok,'PDF motoru yüklenemedi.');
 api=await init({wasmBinary:new Uint8Array(await res.arrayBuffer())});
 mem=api.pdfium;api.FPDF_InitLibrary();
 const data=bytes(file),src=must(api.FPDF_LoadMemDocument(data,file.byteLength,''),'Parolalı veya desteklenmeyen PDF. Özgün dosya korunuyor.');
 doc=must(api.FPDF_CreateNewDocument());
 must(api.FPDF_ImportPages(doc,src,String(number),0),'Sayfa alınamadı.');
 api.FPDF_CloseDocument(src);mem._free(data);
 page=must(api.FPDF_LoadPage(doc,0));tmp=alloc(64);
 const text=api.FPDFText_LoadPage(page),list=[];
 const dec=new TextDecoder('utf-16le');
 const fonts=new Map();
 const count=api.FPDFPage_CountObjects(page);
 for(let i=0;i<count;i++){
  const o=api.FPDFPage_GetObject(page,i),type=api.FPDFPageObj_GetType(o);
  if(type!==1&&type!==3)continue;
  const box=bounds(o);if(!box||box.some(v=>!Number.isFinite(v))||box[2]<=box[0]||box[3]<=box[1])continue;
  if(type===3)list.push({i,box,type:'image'});
  else if(text){
   const n=api.FPDFTextObj_GetText(o,text,0,0);
   if(n<=2||n>65536)continue;
   const p=alloc(n);api.FPDFTextObj_GetText(o,text,p,n);
   const value=dec.decode(mem.HEAPU8.subarray(p,p+n-2));mem._free(p);
   if(!value.trim())continue;
   const m=matrix(o);
   const size=api.FPDFTextObj_GetFontSize(o,tmp)?new Float32Array(mem.HEAPU8.buffer,tmp,1)[0]*Math.hypot(m[2],m[3]):12;
   const rgb=api.FPDFPageObj_GetFillColor(o,tmp,tmp+4,tmp+8,tmp+12)?Array.from(new Uint32Array(mem.HEAPU8.buffer,tmp,3)):[0,0,0];
   const face=api.FPDFTextObj_GetFont(o);
   if(face&&!fonts.has(face)){
    // Some standard PDF faces supply a base name but no weight or family flags.
    const flags=api.FPDFFont_GetFlags(face),len=api.FPDFFont_GetBaseFontName(face,tmp,64);
    const name=len>1&&len<=64?new TextDecoder().decode(mem.HEAPU8.subarray(tmp,tmp+len-1)):'';
    const serif=(flags>0&&(flags&2))||/Times|Georgia|Garamond|Cambria|Serif/i.test(name);
    const bold=api.FPDFFont_GetWeight(face)>=600||/Bold|Black|Heavy|Demi/i.test(name);
    fonts.set(face,(serif?'serif':'sans')+(bold?'b':''))
   }
   const font=fonts.get(face)||'sans';
   list.push({i,type:'text',box,value,font,size:+size.toFixed(2),color:'#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join('')})
  }
  if(list.length>3000)throw Error('Bu sayfa çok fazla nesne içeriyor. Hızlı düzeltmeyi kullanabilirsin.')
 }
 if(text)api.FPDFText_ClosePage(text);
 return list
}
function applyMatrix(o,m){
 new Float32Array(mem.HEAPU8.buffer,tmp,6).set(m);
 must(api.FPDFPageObj_SetMatrix(o,tmp))
}
function remove(o){
 must(api.FPDFPage_RemoveObject(page,o));
 api.FPDFPageObj_Destroy(o)
}
async function replaceText(obj,change){
 const {font,size,color,value,i,align}=change;
 const res=await fetch(new URL('../fonts/'+font+'.ttf',import.meta.url));
 must(res.ok,'Yazı tipi yüklenemedi.');
 const data=await res.arrayBuffer(),buf=bytes(data);
 const face=must(api.FPDFText_LoadFont(doc,buf,data.byteLength,2,true),'Yazı tipi açılamadı.');
 const line=must(api.FPDFPageObj_CreateTextObj(doc,face,size));
 const str=alloc(2*(value.length+1)),view=new Uint16Array(mem.HEAPU8.buffer,str,value.length+1);
 for(let j=0;j<value.length;j++)view[j]=value.charCodeAt(j);
 view[value.length]=0;
 must(api.FPDFText_SetText(line,str),'Metin bu yazı tipinde oluşturulamadı.');
 const m=matrix(obj),scale=Math.hypot(m[2],m[3])||1;
 for(let j=0;j<4;j++)m[j]/=scale;
 applyMatrix(line,m);
 const prev=bounds(obj),next=bounds(line);
 if(prev&&next&&Math.abs(m[1])<.001){
  m[4]+=align==='center'?(prev[0]+prev[2]-next[0]-next[2])/2:align==='right'?prev[2]-next[2]:prev[0]-next[0];
  applyMatrix(line,m)
 }
 const rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16));
 must(api.FPDFPageObj_SetFillColor(line,...rgb,255));
 remove(obj);must(api.FPDFPage_InsertObjectAtIndex(page,line,i))
}
function updateImage(obj,{image,dx,dy,ratio}){
 const m=matrix(obj);
 if(image){
  const {width,height,data}=image;
  const bm=must(api.FPDFBitmap_Create(width,height,1));
  const addr=api.FPDFBitmap_GetBuffer(bm);
  for(let i=0;i<data.length;i+=4){const r=data[i];data[i]=data[i+2];data[i+2]=r}
  mem.HEAPU8.set(data,addr);
  must(api.FPDFImageObj_SetBitmap(0,0,obj,bm),'Görsel değiştirilemedi.');
  api.FPDFBitmap_Destroy(bm)
 }
 m[4]+=dx+(m[0]+m[2])*(1-ratio)/2;
 m[5]+=dy+(m[1]+m[3])*(1-ratio)/2;
 applyMatrix(obj,[...m.slice(0,4).map(x=>x*ratio),m[4],m[5]])
}
async function edit(change){
 const obj=must(api.FPDFPage_GetObject(page,change.i));
 if(change.remove)remove(obj);
 else if(change.type==='text')await replaceText(obj,change);
 else updateImage(obj,change);
 must(api.FPDFPage_GenerateContent(page));
 const writer=must(api.PDFiumExt_OpenFileWriter());
 must(api.FPDF_SaveAsCopy(doc,writer,2),'PDF kopyası kaydedilemedi.');
 const length=must(api.PDFiumExt_GetFileWriterSize(writer)),out=alloc(length);
 must(api.PDFiumExt_GetFileWriterData(writer,out,length));
 return mem.HEAPU8.slice(out,out+length).buffer
}
function extract(i){
 const obj=must(api.FPDFPage_GetObject(page,i));
 const bm=must(api.FPDFImageObj_GetBitmap(obj),'Görsel ayrı olarak okunamadı.');
 try{
  const w=api.FPDFBitmap_GetWidth(bm),h=api.FPDFBitmap_GetHeight(bm);
  const format=api.FPDFBitmap_GetFormat(bm),stride=api.FPDFBitmap_GetStride(bm);
  const bpp=[0,1,3,4,4][format];
  must(bpp&&w*h<=16000000,'Bu görsel kırpma için çok büyük veya desteklenmiyor.');
  const start=api.FPDFBitmap_GetBuffer(bm),src=mem.HEAPU8;
  const rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=4){
   const p=start+y*stride+x*bpp;
   rgba[j]=src[bpp===1?p:p+2];rgba[j+1]=src[bpp===1?p:p+1];
   rgba[j+2]=src[p];rgba[j+3]=format===4?src[p+3]:255
  }
  return new ImageData(rgba,w,h)
 }finally{api.FPDFBitmap_Destroy(bm)}
}
self.onmessage=async({data})=>{
 try{
  if(data.extract!=null)postMessage({image:extract(data.extract)});
  else if(data.file)postMessage({list:await open(data)});
  else{const pdf=await edit(data);postMessage({pdf},[pdf])}
 }catch(e){postMessage({error:e.message||'Bu PDF sayfası düzenlenemiyor.'})}
}
