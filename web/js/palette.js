// One resolution rule for WebView, Electron and its auxiliary windows.
export function palette(look,scheme,hour=new Date().getHours()){
 const mist=!look.style||look.style==='mist',mode=mist?look.dynamic:null;
 let tone=look.tone||'sky';
 if(mode==='clock'){
  scheme=hour>=7&&hour<20?'light':'dark';
  tone=hour<7?'lilac':hour<11?'sage':hour<17?'sky':hour<20?'sand':'lilac'
 }else if(mode==='wall'){
  tone=['sky','sand','sky','sage','lilac','sand','sky','lilac'][Number(look.bg)]||'sky'
 }
 return {tone,scheme}
}
// The photo is only sampled in memory. Keep the palette name, never the file.
export async function sampleTone(file){
 const image=await createImageBitmap(file,{resizeWidth:32,resizeHeight:32});
 try{
  const c=document.createElement('canvas');c.width=c.height=32;
  const g=c.getContext('2d');g.drawImage(image,0,0,32,32);
  const data=g.getImageData(0,0,32,32).data;
  const votes={sky:0,sage:0,lilac:0,sand:0};
  for(let i=0;i<data.length;i+=4){
   const r=data[i],g=data[i+1],b=data[i+2],max=Math.max(r,g,b),sat=max-Math.min(r,g,b);
   if(sat<15||data[i+3]<128)continue;
   const h=((max===r?(g-b)/sat:max===g?2+(b-r)/sat:4+(r-g)/sat)+6)%6*60;
   votes[h<65||h>=335?'sand':h<175?'sage':h<250?'sky':'lilac']+=sat
  }
  return Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0]
 }finally{image.close()}
}
