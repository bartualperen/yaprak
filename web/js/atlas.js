import {places,summary,cityCode,format,country} from '../travel/model.js';
import {borders} from '../travel/borders.js';
const outlines=borders.map(([code,path])=>[code,new Path2D(path)]);
import {$,esc,fmt,today} from './util.js';
import {sheet,toast} from './ui.js';

export function atlas(trips,year,open,save){
 const cutoff=today();
 const data=summary(trips.filter(t=>t.start<=cutoff).map(t=>t.end<=cutoff?t:{
  ...t,end:cutoff,oneWay:true,stops:(t.stops||[]).filter(s=>s.date<=cutoff)
 }),year);
 if(!data.cities.length)return sheet(year+' · Seyahat atlası','<p>Bu yıl için bugüne kadar varış kaydı yok. Planlarını seyahat takviminde görebilirsin.</p>');
 const routes=[...data.routes.values()].flat();
 const stamps=data.cities.map(id=>{
  const date=routes.find(r=>!r.back&&r.to===id).date;
  return {id,date:date.slice(0,4)<String(year)?year+'-01-01':date}
 }).sort((a,b)=>a.date.localeCompare(b.date));
 const box=sheet(year+' · Seyahat atlası',`
 <div class="atlasMap"><canvas width="1200" height="600" aria-label="Şehir damgalarını aşağıdaki listeden de seçebilirsin"></canvas>
 <div><button data-world>Dünya</button><button data-turkey>Türkiye</button><button data-near>Yaklaş</button></div></div>
 <div class="atlasNumbers">${[[stamps.length,'şehir'],[data.countries.length,'ülke'],[data.days.size,'gün'],[data.flights,'uçuş'],[format(data.distance),'km ≈']].map(([n,u])=>`<span><b>${n}</b>${u}</span>`).join('')}</div>
 <div class="atlasStamps">${stamps.map(({id,date})=>`<button data-stamp="${id}"><b>${cityCode(id)}</b><strong>${esc(places[id][0])}</strong><small>${date.split('-').reverse().join('.')}</small></button>`).join('')}</div>
 <div class="atlasFocus"></div>
 <p class="hint">Bugüne kadarki kayıtlardan hesaplanır. Damga, şehirde bu yıl geçirilen ilk günü gösterir. Mesafe kuş uçuşu uçuş toplamıdır. Fotoğraflar, notlar ve biletler pasaporta eklenmez.</p>`,
 {cls:'atlasSheet',foot:'<button class="btn pri" data-recap>Yıllık pasaportu kaydet</button>'});
 const canvas=$('canvas',box),g=canvas.getContext('2d');
 let chosen=stamps.at(-1).id,pins=[];
 function draw(cx,cy,span){
  const scale=1200/span;
  const xy=(lon,lat)=>[600+(lon-cx)*scale,300+(cy-lat)*scale];
  const pt=id=>xy(places[id][3],places[id][2]);
  g.clearRect(0,0,1200,600);
  g.save();
  g.translate(600-cx*scale,300+cy*scale);g.scale(scale,scale);
  g.strokeStyle='#102d40';g.lineWidth=1.5/scale;
  for(const [code,path] of outlines){
   g.fillStyle=code===places[chosen][1]?'#357f80':data.countries.includes(code)?'#326870':'#294957';
   g.fill(path,'evenodd');g.stroke(path)
  }
  g.restore();
  for(const r of routes){
   const [x,y]=pt(r.from),[u,v]=pt(r.to);
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2,Math.min(y,v)-Math.min(120,Math.hypot(u-x,v-y)*.32),u,v);
   g.strokeStyle=r.to===chosen||r.from===chosen?'#ffe1a3':'#9de1db80';g.lineWidth=3;g.stroke()
  }
  pins=data.cities.map(id=>({id,p:pt(id)})).sort((a,b)=>Number(a.id===chosen)-Number(b.id===chosen));
  for(const {id,p:[x,y]} of pins){
   g.beginPath();g.arc(x,y,id===chosen?17:11,0,Math.PI*2);g.fillStyle=id===chosen?'#ffd792':'#cdfffa';g.fill();g.strokeStyle='#14273b';g.stroke()
  }
  const [x,y]=pt(chosen);
  if(x>=0&&x<=1200&&y>=0&&y<=600){
   g.font='bold 43px sans-serif';g.textAlign='center';g.lineWidth=9;
   const label=places[chosen][0],bound=g.measureText(label).width/2+8,left=Math.max(bound,Math.min(x,1200-bound)),top=y<75?y+62:y-25;
   g.strokeText(label,left,top);g.fillStyle='#fff';g.fillText(label,left,top)
  }
 }
 function select(id,near=true){
  chosen=id;
  const info=data.stats.get(id),city=places[id],rail=$('.atlasStamps',box);
  for(const el of rail.children){
   el.setAttribute('aria-pressed',String(el.dataset.stamp===id));
   if(el.dataset.stamp===id)rail.scrollLeft=el.offsetLeft-(rail.clientWidth-el.offsetWidth)/2
  }
  $('.atlasFocus',box).innerHTML=`<h3>${esc(city[0])} · ${esc(country(city[1]))}</h3><p>${info.visits} ziyaret · ${info.days} gün</p>`+
   [...info.trips].map(t=>`<button class="trAttachment" data-visit="${esc(t.id)}">${fmt(t.date,'k')} · ${esc(t.title)}</button>`).join('');
  if(near)draw(city[3],city[2],24);else draw(0,0,370)
 }
 canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect(),dist=({p})=>Math.hypot(e.clientX-r.left-p[0]*r.width/1200,e.clientY-r.top-p[1]*r.height/600);
  const pin=pins.filter(({p:[x,y]})=>x>=0&&x<=1200&&y>=0&&y<=600).filter(p=>dist(p)<22).sort((a,b)=>dist(a)-dist(b))[0];
  if(pin)select(pin.id)
 };
 box.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const k=b.dataset;
  if(k.stamp)select(k.stamp);
  if('world' in k)draw(0,0,370);
  if('turkey' in k)draw(35,39,25);
  if('near' in k)select(chosen);
  if(k.visit){box.close();open(k.visit)}
  if('recap' in k){
   b.disabled=true;
   try{await save('pass',data)}catch{toast('Pasaport kaydedilemedi.')}finally{b.disabled=false}
  }
 });
 select(chosen,false)
}
