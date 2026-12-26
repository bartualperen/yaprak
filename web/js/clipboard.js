import {clipboardImage} from './native.js';
// Tarayıcı aynı görseli hem HTML hem dosya olarak sunabilir.
export function pastedImages(data){
  if(!data)return [];
  const files=Array.from(data.files||[]).filter(f=>f.type.startsWith('image/'));
  if(files.length)return files;
  const items=Array.from(data.items||[]).filter(i=>i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);
  if(items.length)return items;
  const html=data.getData('text/html');
  if(!html)return [];
  const t=document.createElement('template');
  t.innerHTML=html;
  const images=[];
  for(const el of t.content.querySelectorAll('img')){
    const src=el.getAttribute('src')||'';
    const m=/^data:image\/(png|jpeg|webp|gif);base64,/i.exec(src);
    if(!m)continue;
    try{
      const bytes=Uint8Array.from(atob(src.slice(m[0].length)),c=>c.charCodeAt(0));
      images.push(new File([bytes],'Pano.'+m[1],{type:'image/'+m[1]}))
    }catch{}
  }
  return images
}
export async function readImage(){
  if(window.Desk?.clipboardImage){
    const bytes=await window.Desk.clipboardImage();
    if(!bytes?.length)throw Error();
    return new File([bytes],'Pano.png',{type:'image/png'})
  }
  if(window.Native?.clipboardImage){
    const reply=await clipboardImage();
    if(!reply.url)throw Error();
    const r=await fetch(reply.url);
    if(!r.ok)throw Error();
    return new File([await r.blob()],'Pano',{type:reply.type})
  }
  for(const item of await navigator.clipboard.read()){
    const type=item.types.find(t=>t.startsWith('image/'));
    if(type)return new File([await item.getType(type)],'Pano',{type})
  }
  throw Error()
}
