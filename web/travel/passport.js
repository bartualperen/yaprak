import {places,dateLabel,format,iso,cityColor,cityCode} from './model.js';
import {land} from './land.js';
const names=Array.from({length:12},(_,i)=>dateLabel(Date.UTC(2026,i,1),{month:'long'}));
const flagSrc=id=>new URL('flags/'+id+'.svg',import.meta.url).href;
// One high-resolution drawing is used on screen and for the shareable PNG.
const readyFlags={};
function loadFlag(id){
 if(!readyFlags[id]){
  const img=new Image();
  img.src=flagSrc(id);
  readyFlags[id]=img.decode().then(()=>img)
 }
 return readyFlags[id]
}
async function drawPass(canvas,data,selected){
 const imgs=await Promise.all(data.countries.map(loadFlag));
 await document.fonts.ready;
 const g=canvas.getContext('2d'),W=1080,H=1260;
 canvas.width=W;canvas.height=H;
 const cream='#fff5da',gold='#fbd993',aqua='#80eadc';
 const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 function label(txt,x,y,size,color=cream,font='Archivo',align='left'){
  g.fillStyle=color;g.font=size+'px '+font;g.textAlign=align;g.fillText(txt,x,y)
 }
 function line(points,color,w=2){
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.stroke()
 }
 function dot(x,y,r,color){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill()
 }
 function border(x,y,w,h,r,color,width=2){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.roundRect(x,y,w,h,r);g.stroke()
 }
 const base=g.createLinearGradient(110,0,860,H);
 ['#153746','#124454','#082b3b','#0d2939','#112837'].forEach((c,i)=>base.addColorStop(i/4,c));
 fill(0,0,W,H,base);
 // Woven security lines, rounded sewn edge and the shadow along the spine.
 for(let i=-24;i<140;i++){
  const wave=[];
  for(let x=0;x<=W;x+=5)wave.push([x,12*i+58*Math.sin(.008*x+i*.09)+18*Math.sin(x*.026+i*.22)]);
  line(wave,'#d9f7e812',1.5)
 }
 const edge=g.createLinearGradient(0,0,112,0);
 ['#080d2099','#00000022','#9fbdbf33','#00131ca8','#11111100'].forEach((c,i)=>edge.addColorStop(i/4,c));
 fill(0,0,112,H,edge);
 border(22,22,W-44,H-44,40,'#fff9da55');
 g.setLineDash([7,8]);border(34,34,W-68,H-68,34,'#fff0bc77');g.setLineDash([]);
 label('Y A P R A K     /     S E Y A H A T',93,104,24,gold);
 label(data.year+' Pasaportu',88,192,84,cream,'Tinos');
 // Embossed globe.
 const cx=923,cy=142;
 for(const r of [70,58,29]){
  g.beginPath();g.ellipse(cx,cy,r,r===29?58:r,0,0,Math.PI*2);g.strokeStyle=gold;g.lineWidth=3;g.stroke()
 }
 for(const y of [-26,0,26]){
  const dx=Math.sqrt(58*58-y*y);
  line([[cx-dx,cy+y],[cx+dx,cy+y]],gold,2.5)
 }
 line([[cx,cy-58],[cx,cy+58]],gold,2.5);
 line([[92,237],[998,237]],'#f5e8b77a');
 const X=92,Y=296,K=4.55;
 for(let i=0;i<land.length;i++)for(const j of land[i])dot(X+j*K,Y+i*K,1.63,'#a8dadb9b');
 const xy=id=>[X+(places[id][3]+180)*K/1.8,Y+(84-places[id][2])*K/1.8];
 const route=(t,active)=>{
  const [x,y]=xy(t.from),[u,v]=xy(t.to);
  g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo((x+u)/2,Math.min(y,v)-Math.min(147,Math.hypot(u-x,v-y)*.47+19),u,v);
  g.lineWidth=active?5:2.5;
  g.strokeStyle=active?cream:selected?'#a2d9dd72':t.mode==='plane'?gold:aqua;
  if(t.mode!=='plane')g.setLineDash([5,5]);
  g.stroke();g.setLineDash([]);
  for(const [a,b] of [[x,y],[u,v]]){
   dot(a,b,active?13:9,'#06243899');dot(a,b,active?8:5,active?cream:gold)
  }
  if(active){dot(u,v,26,'#fffeca38');dot(u,v,12,aqua)}
 };
 for(const t of data.list)if(t!==selected)for(const leg of data.routes.get(t))route(leg,false);
 if(selected)for(const leg of data.routes.get(selected))route(leg,true);
 if(!data.list.length)label('İlk rotanı ekle',540,721,33,cream,'Archivo','center');
 const shown=imgs.slice(0,18),gap=Math.min(58,860/Math.max(1,shown.length));
 shown.forEach((img,i)=>{
  const x=540+(i-(shown.length-1)/2)*gap,y=733;
  dot(x,y,23,'#0a2638');dot(x,y,21,'#dfdabd');
  g.save();g.beginPath();g.arc(x,y,18.8,0,Math.PI*2);g.clip();
  g.drawImage(img,x-26,y-19.5,52,39);g.restore()
 });
 line([[92,804],[998,804]],'#f5e8b77a');
 const metrics=[[data.countries.length,'Ülke'],[data.cities.length,'Şehir'],[data.days.size,'Gezi günü'],[data.flights,'Uçuş']];
 metrics.forEach(([number,txt],i)=>{
  const pos=205+226*i;
  label(format(number),pos,904,68,cream,'Archivo','center');label(txt,pos,951,33,'#c3ddda','Arial','center');
  if(i!==0)line([[pos-113,853],[pos-113,951]],'#f5e8b744')
 });
 line([[92,1000],[998,1000]],'#f5e8b77a');
 label('Tahmini uçuş mesafesi',94,1065,32,gold);
 label(format(data.distance)+' km',90,1159,80,cream,'Tinos');
 // Plane and perforated track.
 g.setLineDash([9,11]);line([[606,1115],[872,1115]],gold,2.5);g.setLineDash([]);
 g.save();g.translate(934,1115);g.scale(4.7,4.7);g.rotate(Math.PI*.5);
 g.fillStyle=gold;g.fill(new Path2D('M0-12 Q2-12 2-6 L2-3 12 4 12 6 2 3 1 9 5 11 5 12 0 11 -5 12 -5 11 -1 9 -2 3 -12 6 -12 4 -2-3 -2-6 Q-2-12 0-12'));g.restore()
}

// A second, portrait-format postcard for the year grid. It never includes exact city names.
async function drawYear(canvas,data,showHome,byCity=false){
 if(byCity)showHome=false;
 const ids=[...new Set([...data.countries,...(showHome?['tr']:[])])];
 await Promise.all(ids.map(loadFlag));await document.fonts.ready;
 const imgs=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await loadFlag(id)])));
 canvas.width=1080;canvas.height=1350+(byCity?Math.ceil(data.cities.length/3)*63+40:0);
 const g=canvas.getContext('2d');
 g.fillStyle='#0d2c38';g.fillRect(0,0,1080,canvas.height);
 g.fillStyle='#f5d493';g.font='92px Tinos';g.fillText(data.year,64,116);
 g.font='26px Archivo';g.textAlign='right';g.fillText('Y A P R A K     /     S E Y A H A T',1010,100);
 g.textAlign='left';g.fillStyle='#f0d8a560';g.fillRect(66,152,946,2);
 for(let i=0;i<12;i++){
  const x=67+(i%3)*329,y=218+Math.floor(i/3)*258;
  g.fillStyle='#fff8e2';g.font='39px Tinos';g.fillText(names[i],x,y);
  const weekday=(new Date(Date.UTC(data.year,i,1)).getUTCDay()+6)%7;
  const end=new Date(Date.UTC(data.year,i+1,0)).getUTCDate();
  for(let n=1;n<=end;n++){
   const date=iso(Date.UTC(data.year,i,n)),trip=data.days.get(date);
   const j=n-1+weekday,left=x+(j%7)*41,top=y+24+Math.floor(j/7)*31;
   if(byCity&&trip){
    const id=data.cityDays.get(date);
    g.save();g.beginPath();g.roundRect(left,top,36,26,5);
    g.fillStyle=cityColor(id);g.fill();g.fillStyle='white';g.font='bold 14px Archivo';g.textAlign='center';
    g.fillText(cityCode(id),left+18,top+18,33);g.restore()
   }else if(trip||showHome){
    g.save();g.globalAlpha=trip?1:.43;
    g.beginPath();g.roundRect(left,top,36,26,3);g.clip();
    g.drawImage(imgs[trip?places[data.cityDays.get(date)][1]:'tr'],left,top,36,26);g.restore()
   }else{
    g.beginPath();g.arc(left+18,top+13,5,0,Math.PI*2);g.fillStyle='#43636c';g.fill()
   }
  }
 }
 g.fillStyle='#f0d8a560';g.fillRect(66,1221,946,2);
 g.fillStyle='#f5d493';g.textAlign='center';g.font='38px Archivo';
 g.fillText(data.countries.length+' ülke   ·   '+data.cities.length+' şehir   ·   '+data.days.size+' gezi günü',540,1295);
 if(byCity)data.cities.forEach((id,i)=>{
  const x=67+i%3*329,y=1360+Math.floor(i/3)*63;
  g.fillStyle=cityColor(id);g.beginPath();g.roundRect(x,y-28,65,40,8);g.fill();
  g.fillStyle='white';g.textAlign='center';g.font='bold 23px Archivo';g.fillText(cityCode(id),x+32,y,58);
  g.textAlign='left';g.font='26px Archivo';g.fillText(places[id][0],x+76,y,228)
 })
}

export {drawPass,drawYear};
