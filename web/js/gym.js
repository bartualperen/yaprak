import {$,$$,ic} from './util.js';
import {sheet} from './ui.js';

const gear=['Ekipmansız','Dambıl','Salon'];
// Her bölgede ekipman sırasına göre birer hareket.
const groups=[
 ['Göğüs',['Şınav','Gövdeni düz tut. Dirseklerini hafifçe geriye yönlendirerek alçal ve zemini it.'],['Yerde göğüs press','Sırtüstü yat. Üst kolların yere hafifçe değene kadar indir, ağırlıkları göğsünün üstüne it.'],['Göğüs itiş','Tutacakları göğüs hizasına ayarla. Sırtın destekten ayrılmadan ileri it.']],
 ['Omuz',['Pike şınav','Kalçanı yukarı kaldır. Başını ellerinin biraz önüne doğru indir ve geri it.'],['Yana açış','Dirseklerini hafif bük. Kollarını savurmadan omuz hizasına kaldır.'],['Omuz press','Sırtını desteğe yasla. Tutacakları yukarı it ve kontrollü indir.']],
 ['Kol',['Dar şınav','Ellerini omuz genişliğinde tut. Dirseklerini gövdene yakın tutarak alçal ve yüksel.'],['Biceps curl','Dirseklerini yanında sabit tut. Avuçların yukarı bakarken ağırlıkları kaldır.'],['Triceps itiş','Dirseklerini yanında tut. Kabloyu aşağı it, kontrollü geri bırak.']],
 ['Karın',['Dead bug','Sırtüstü yat. Belini sabit tutarak karşı kol ve bacağını uzat, taraf değiştir.'],['Ağırlıklı mekik','Ağırlığı göğsüne yakın tut. Boynunu çekmeden kürek kemiklerini yerden kaldır.'],['Kablo mekik','Dizlerinin üzerinde ipi başının yanında tut. Kaburgalarını kalçana yaklaştır.']],
 ['Bacak',['Squat','Topuklarını yerde tut. Dizlerin ayaklarınla aynı yönde ilerlerken oturur gibi alçal.'],['Goblet squat','Dambılı göğsünde tut. Kontrollü alçal ve tüm ayağınla yeri it.'],['Leg press','Belini destekten ayırmadan platformu it. Dizlerini kilitlemeden geri dön.']],
 ['Sırt',['Yüzüstü W','Yüzüstü yat. Dirseklerini W şeklinde bük ve omuzlarını kulaklarından uzak tutarak kollarını kaldır.'],['Tek kol çekiş','Bir elinden destek al. Sırtını düz tutarak dambılı kalçana doğru çek.'],['Lat pulldown','Barı üst göğsüne doğru çek. Gövdeni savurmadan geri bırak.']],
 ['Kalça',['Kalça köprüsü','Sırtüstü yatıp dizlerini bük. Topuklarından iterek belini çukurlaştırmadan kalçanı kaldır.'],['Romen deadlift','Dizlerini hafif büküp kalçanı geri gönder. Ağırlıkları bacaklarına yakın tut.'],['Kablo geri itiş','Bilek kayışını tak. Gövdeni sabit tutarak bacağını geriye uzat.']],
 ['Baldır',['Topuk kaldırma','Destek alarak parmak uçlarına yüksel. Yavaşça geri in.'],['Dambılla topuk kaldırma','Dambılı yanında tut. Diğer elinle destek alarak topuklarını kaldır.'],['Oturarak baldır','Pedleri dizlerinin hemen üstüne ayarla. Ayak önünden iterek topuklarını kaldır.']]
];
function figure(back){
 const parts=[
 [1,'M79 51Q50 54 53 87L65 81Q68 64 79 51'],
 [2,'M52 90L64 85L57 118L42 150L32 147L43 113Z'],
 [7,'M65 236L93 242L80 308L68 308Q56 256 65 236'],
 [4,back?'M67 185L97 191L90 235L66 230Z':'M68 154L97 175L90 233L66 228Q58 185 68 154'],
 ...(back?[[5,'M99 44L80 54L68 82L79 122L99 143Z'],[6,'M98 150Q63 136 66 180Q81 191 98 186Z']]:
 [[0,'M98 61Q75 52 68 85Q76 101 98 92Z'],[3,'M98 96L74 98L80 146L98 160Z']])
 ];
 const half=`<path fill="currentColor" opacity=".16" d="M100 5C80 5 81 27 89 40L87 46L67 53Q50 57 50 83L42 110Q34 120 31 145L23 154L24 171L33 174L39 163L43 151Q54 139 56 116L66 98Q76 124 72 144Q56 174 64 222L63 239Q56 252 68 298L66 310L55 322Q54 328 80 326L83 303L94 245L100 192Z"/>`+
 parts.map(([i,d])=>`<path data-zone="${i}" d="${d}"><title>${groups[i][0]}</title></path>`).join('');
 return `<svg aria-hidden="true" viewBox="0 0 200 335">${half}<g transform="translate(200 0) scale(-1 1)">${half}</g></svg>`
}
export function gym(open){
 const box=sheet('Egzersiz rehberi',`
 <div class="gymMap">${figure(false)}${figure(true)}</div>
 <div class="gymZones">${groups.map(([n],i)=>`<button data-zone="${i}">${n}</button>`).join('')}</div>
 <div class="gymGear">${['Tümü',...gear].map((n,i)=>`<button data-gear="${i}">${n}</button>`).join('')}</div>
 <div class="gymList"></div>`,{cls:'gym',foot:'<button class="btn pri" data-transfer disabled>Antrenmana aktar</button>'});
 let zone=0,filter=0;
 const picks=new Set(),transfer=$('[data-transfer]',box);
 function draw(){
  for(const b of $$('[data-zone],[data-gear]',box)){
   const on=b.hasAttribute('data-zone')?+b.dataset.zone===zone:+b.dataset.gear===filter;
   b.setAttribute('aria-pressed',String(on))
  }
  $('.gymList',box).innerHTML=groups[zone].slice(1).map(([name,hint],i)=>filter&&filter!==i+1?'':`
  <button data-pick="${name}" aria-pressed="${picks.has(name)}">
  <span><small>${gear[i]}</small><b>${name}</b>${hint}</span>${ic(picks.has(name)?'check':'plus')}</button>`).join('');
 }
 box.onclick=e=>{
  const b=e.target.closest('[data-zone],[data-gear],[data-pick]');
  if(!b)return;
  const {zone:z,gear:g,pick:n}=b.dataset;
  if(z!=null)zone=+z;
  if(g!=null)filter=+g;
  if(n){
   if(picks.has(n))picks.delete(n);else picks.add(n);
   transfer.disabled=!picks.size;
   transfer.textContent=picks.size?'Antrenmana aktar · '+picks.size:'Antrenmana aktar';
   b.setAttribute('aria-pressed',String(picks.has(n)));
   $('svg',b).outerHTML=ic(picks.has(n)?'check':'plus');
  }else draw()
 };
 transfer.onclick=()=>{
  box.close();
  open({title:[...picks].every(n=>groups.some(row=>row[1][0]===n))?'Evde egzersiz':'Ağırlık',sets:[...picks].map(t=>({t,s:3,r:10}))})
 };
 draw()
}
