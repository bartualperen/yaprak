// Coordinates are city centres. Distances are estimates, not ticket mileage.
const places={
 ist:['İstanbul','tr',41.01,28.98],ank:['Ankara','tr',39.93,32.86],izm:['İzmir','tr',38.42,27.14],ant:['Antalya','tr',36.89,30.70],brs:['Bursa','tr',40.19,29.06],esk:['Eskişehir','tr',39.77,30.52],tbn:['Trabzon','tr',41,39.72],
 lon:['Londra','gb',51.51,-.13],par:['Paris','fr',48.86,2.35],ber:['Berlin','de',52.52,13.4],mun:['Münih','de',48.14,11.58],ams:['Amsterdam','nl',52.37,4.9],vie:['Viyana','at',48.21,16.37],zrh:['Zürih','ch',47.38,8.54],rom:['Roma','it',41.9,12.48],mil:['Milano','it',45.46,9.19],mad:['Madrid','es',40.42,-3.7],bcn:['Barselona','es',41.38,2.17],lis:['Lizbon','pt',38.72,-9.14],ath:['Atina','gr',37.98,23.73],bud:['Budapeşte','hu',47.5,19.04],prg:['Prag','cz',50.08,14.44],waw:['Varşova','pl',52.23,21.01],osl:['Oslo','no',59.91,10.75],sto:['Stockholm','se',59.33,18.07],rek:['Reykjavík','is',64.15,-21.94],bel:['Belgrad','rs',44.81,20.46],sjj:['Saraybosna','ba',43.86,18.41],tbs:['Tiflis','ge',41.72,44.79],bak:['Bakü','az',40.41,49.87],
 cai:['Kahire','eg',30.04,31.24],mar:['Marakeş','ma',31.63,-7.99],cpt:['Cape Town','za',-33.93,18.42],nbo:['Nairobi','ke',-1.29,36.82],dxb:['Dubai','ae',25.2,55.27],del:['Yeni Delhi','in',28.61,77.21],sin:['Singapur','sg',1.29,103.85],bkk:['Bangkok','th',13.76,100.5],tyo:['Tokyo','jp',35.68,139.69],osa:['Osaka','jp',34.69,135.5],sel:['Seul','kr',37.55,126.99],pek:['Pekin','cn',39.9,116.41],syd:['Sidney','au',-33.87,151.21],
 nyc:['New York','us',40.71,-74.01],sfo:['San Francisco','us',37.77,-122.42],lax:['Los Angeles','us',34.05,-118.24],tor:['Toronto','ca',43.65,-79.38],mex:['Meksiko','mx',19.43,-99.13],rio:['Rio de Janeiro','br',-22.91,-43.17],bue:['Buenos Aires','ar',-34.6,-58.38]
};
const country=code=>new Intl.DisplayNames('tr',{type:'region'}).of(code.toUpperCase());
const modes={plane:'Uçak',train:'Tren',car:'Araba',bus:'Otobüs',ship:'Gemi'};
const msDay=86400000;
const iso=d=>new Date(d).toISOString().slice(0,10);
const plus=(s,n)=>iso(Date.parse(s)+msDay*n);
const dateLabel=(d,opts={day:'numeric',month:'short'})=>new Date(d).toLocaleDateString('tr-TR',{timeZone:'UTC',...opts});
const format=n=>n.toLocaleString('tr-TR');
function km(a,b){
 const [,,lat1,lon1]=places[a],[,,lat2,lon2]=places[b],rad=Math.PI/180;
 const q=Math.sin((lat1-lat2)*rad/2)**2+Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon1-lon2)*rad/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,q)))
}
function validate(trip,others){
 if(!places[trip.from]||!places[trip.to]||trip.to===trip.from)return 'Farklı bir varış şehri seç.';
 if(!trip.start||!trip.end||trip.end<trip.start)return 'Dönüş tarihi gidişten önce olamaz.';
 if(others.some(t=>t.start<=trip.end&&t.end>=trip.start))return 'Bu tarihlerde başka bir seyahat var. Günleri kontrol et.';
 return ''
}
// Both endpoints count as days away. Outbound and return legs belong to their actual years.
function summary(trips,year){
 const first=year+'-01-01',last=year+'-12-31',days=new Map(),countries=new Set(),cities=new Set();
 let flights=0,distance=0;
 const list=trips.filter(t=>t.start<=last&&t.end>=first).sort((a,b)=>a.start.localeCompare(b.start));
 for(const t of list){
  for(let d=t.start<first?first:t.start;d<=last&&d<=t.end;d=plus(d,1))days.set(d,t);
  countries.add(places[t.to][1]);cities.add(t.to);
  if(t.mode==='plane'){
   const legs=Number(t.start>=first)+Number(t.end<=last);
   flights+=legs;distance+=legs*km(t.from,t.to)
  }
 }
 return {year,days,countries:[...countries],cities:[...cities],list,flights,distance:Math.round(distance)}
}
function samples(){
 return [
 ['2025-05-10','2025-05-15','vie'],['2025-07-18','2025-07-26','bcn'],['2025-12-13','2025-12-20','dxb'],
 ['2026-01-09','2026-01-15','lon'],['2026-02-19','2026-02-27','nyc'],['2026-03-12','2026-03-17','rom'],
 ['2026-04-02','2026-04-12','tyo'],['2026-05-16','2026-05-20','ath'],['2026-06-05','2026-06-14','cpt'],
 ['2026-07-23','2026-07-30','izm','car'],['2026-08-16','2026-08-20','par'],['2026-09-23','2026-09-29','ber'],
 ['2026-10-08','2026-10-19','rio'],['2026-11-03','2026-11-07','mar'],['2026-12-24','2026-12-31','sin']
 ].map(([start,end,to,mode='plane'])=>({start,end,from:'ist',to,mode}))
}
