// Coordinates are city centres. Distances are estimates, not ticket mileage.
const places={
 ist:['İstanbul','tr',41.01,28.98],ank:['Ankara','tr',39.93,32.86],izm:['İzmir','tr',38.42,27.14],ant:['Antalya','tr',36.89,30.70],brs:['Bursa','tr',40.19,29.06],esk:['Eskişehir','tr',39.77,30.52],tbn:['Trabzon','tr',41,39.72],
 tr01:['Adana','tr',37,35.32],
 tr02:['Adıyaman','tr',37.76,38.28],
 tr03:['Afyonkarahisar','tr',38.76,30.54],
 tr04:['Ağrı','tr',39.72,43.05],
 tr05:['Amasya','tr',40.65,35.83],
 tr08:['Artvin','tr',41.18,41.82],
 tr09:['Aydın','tr',37.85,27.84],
 tr10:['Balıkesir','tr',39.65,27.88],
 tr11:['Bilecik','tr',40.14,29.98],
 tr12:['Bingöl','tr',38.89,40.5],
 tr13:['Bitlis','tr',38.4,42.11],
 tr14:['Bolu','tr',40.74,31.61],
 tr15:['Burdur','tr',37.72,30.29],
 tr17:['Çanakkale','tr',40.15,26.41],
 tr18:['Çankırı','tr',40.6,33.62],
 tr19:['Çorum','tr',40.55,34.96],
 tr20:['Denizli','tr',37.78,29.09],
 tr21:['Diyarbakır','tr',37.91,40.23],
 tr22:['Edirne','tr',41.68,26.56],
 tr23:['Elazığ','tr',38.68,39.22],
 tr24:['Erzincan','tr',39.75,39.49],
 tr25:['Erzurum','tr',39.9,41.27],
 tr27:['Gaziantep','tr',37.07,37.38],
 tr28:['Giresun','tr',40.92,38.39],
 tr29:['Gümüşhane','tr',40.46,39.48],
 tr30:['Hakkâri','tr',37.57,43.74],
 tr31:['Hatay','tr',36.2,36.16],
 tr32:['Isparta','tr',37.76,30.55],
 tr33:['Mersin','tr',36.8,34.63],
 tr36:['Kars','tr',40.61,43.1],
 tr37:['Kastamonu','tr',41.38,33.78],
 tr38:['Kayseri','tr',38.72,35.49],
 tr39:['Kırklareli','tr',41.73,27.23],
 tr40:['Kırşehir','tr',39.15,34.16],
 tr41:['Kocaeli','tr',40.77,29.92],
 tr42:['Konya','tr',37.87,32.49],
 tr43:['Kütahya','tr',39.42,29.98],
 tr44:['Malatya','tr',38.35,38.31],
 tr45:['Manisa','tr',38.61,27.43],
 tr46:['Kahramanmaraş','tr',37.58,36.93],
 tr47:['Mardin','tr',37.31,40.74],
 tr48:['Muğla','tr',37.22,28.36],
 tr49:['Muş','tr',38.74,41.5],
 tr50:['Nevşehir','tr',38.63,34.71],
 tr51:['Niğde','tr',37.97,34.68],
 tr52:['Ordu','tr',40.98,37.88],
 tr53:['Rize','tr',41.02,40.52],
 tr54:['Sakarya','tr',40.78,30.4],
 tr55:['Samsun','tr',41.29,36.33],
 tr56:['Siirt','tr',37.93,41.94],
 tr57:['Sinop','tr',42.03,35.15],
 tr58:['Sivas','tr',39.75,37.02],
 tr59:['Tekirdağ','tr',40.98,27.51],
 tr60:['Tokat','tr',40.32,36.55],
 tr62:['Tunceli','tr',39.11,39.55],
 tr63:['Şanlıurfa','tr',37.17,38.79],
 tr64:['Uşak','tr',38.68,29.41],
 tr65:['Van','tr',38.5,43.38],
 tr66:['Yozgat','tr',39.82,34.81],
 tr67:['Zonguldak','tr',41.46,31.79],
 tr68:['Aksaray','tr',38.37,34.03],
 tr69:['Bayburt','tr',40.26,40.23],
 tr70:['Karaman','tr',37.18,33.22],
 tr71:['Kırıkkale','tr',39.84,33.51],
 tr72:['Batman','tr',37.89,41.13],
 tr73:['Şırnak','tr',37.52,42.46],
 tr74:['Bartın','tr',41.64,32.34],
 tr75:['Ardahan','tr',41.11,42.7],
 tr76:['Iğdır','tr',39.92,44.05],
 tr77:['Yalova','tr',40.66,29.28],
 tr78:['Karabük','tr',41.2,32.62],
 tr79:['Kilis','tr',36.72,37.12],
 tr80:['Osmaniye','tr',37.07,36.25],
 tr81:['Düzce','tr',40.84,31.16],
 lon:['Londra','gb',51.51,-.13],par:['Paris','fr',48.86,2.35],ber:['Berlin','de',52.52,13.4],mun:['Münih','de',48.14,11.58],ams:['Amsterdam','nl',52.37,4.9],vie:['Viyana','at',48.21,16.37],zrh:['Zürih','ch',47.38,8.54],rom:['Roma','it',41.9,12.48],mil:['Milano','it',45.46,9.19],mad:['Madrid','es',40.42,-3.7],bcn:['Barselona','es',41.38,2.17],lis:['Lizbon','pt',38.72,-9.14],ath:['Atina','gr',37.98,23.73],bud:['Budapeşte','hu',47.5,19.04],prg:['Prag','cz',50.08,14.44],waw:['Varşova','pl',52.23,21.01],osl:['Oslo','no',59.91,10.75],sto:['Stockholm','se',59.33,18.07],rek:['Reykjavík','is',64.15,-21.94],bel:['Belgrad','rs',44.81,20.46],sjj:['Saraybosna','ba',43.86,18.41],tbs:['Tiflis','ge',41.72,44.79],bak:['Bakü','az',40.41,49.87],
 cai:['Kahire','eg',30.04,31.24],mar:['Marakeş','ma',31.63,-7.99],cpt:['Cape Town','za',-33.93,18.42],nbo:['Nairobi','ke',-1.29,36.82],dxb:['Dubai','ae',25.2,55.27],del:['Yeni Delhi','in',28.61,77.21],sin:['Singapur','sg',1.29,103.85],bkk:['Bangkok','th',13.76,100.5],tyo:['Tokyo','jp',35.68,139.69],osa:['Osaka','jp',34.69,135.5],sel:['Seul','kr',37.55,126.99],pek:['Pekin','cn',39.9,116.41],syd:['Sidney','au',-33.87,151.21],
 nyc:['New York','us',40.71,-74.01],sfo:['San Francisco','us',37.77,-122.42],lax:['Los Angeles','us',34.05,-118.24],tor:['Toronto','ca',43.65,-79.38],mex:['Meksiko','mx',19.43,-99.13],rio:['Rio de Janeiro','br',-22.91,-43.17],bue:['Buenos Aires','ar',-34.6,-58.38]
};
let namesTR;
const country=code=>(namesTR??=new Intl.DisplayNames('tr',{type:'region'})).of(code.toUpperCase());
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
function validDate(d){
 return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='1900-01-01'&&d<='2100-12-31'&&Number.isFinite(Date.parse(d))&&iso(d)===d
}
function validate(trip,others){
 if(!validDate(trip.start)||!validDate(trip.end))return '1900 ile 2100 arasında geçerli tarihler seç.';
 if(trip.end<trip.start)return 'Bitiş tarihi başlangıçtan önce olamaz.';
 if(trip.stops!=null&&!Array.isArray(trip.stops))return 'Duraklar geçersiz.';
 let from=trip.from,date=trip.start;
 for(const leg of [{to:trip.to,mode:trip.mode,date:trip.start},...(trip.stops||[])]){
  if(!leg||!Object.hasOwn(places,from)||!Object.hasOwn(places,leg.to)||leg.to===from)return 'Her adımda farklı bir varış şehri seç.';
  if(!Object.hasOwn(modes,leg.mode))return 'Ulaşım türünü seç.';
  if(!validDate(leg.date)||leg.date<date||leg.date>trip.end)return 'Duraklar tarih sırasında ve seyahat aralığında olmalı.';
  from=leg.to;date=leg.date
 }
 if(!trip.oneWay&&from===trip.from)return 'Son durak çıkış şehri. Tek yön seç veya son durağı kaldır.';
 if(!trip.oneWay&&trip.returnMode&&!Object.hasOwn(modes,trip.returnMode))return 'Dönüş ulaşımını seç.';
 if(others.some(t=>t.start<=trip.end&&t.end>=trip.start))return 'Bu tarihlerde başka bir seyahat var. Günleri kontrol et.';
 return ''
}
// Trips saved before build 33 have no stops or direction field and are round trips.
function legs(t){
 const route=[{from:t.from,to:t.to,date:t.date||t.start,mode:t.mode}];
 for(const stop of t.stops||[])route.push({from:route.at(-1).to,to:stop.to,date:stop.date,mode:stop.mode});
 if(!t.oneWay)route.push({from:route.at(-1).to,to:t.from,date:t.end,mode:t.returnMode||t.mode,back:true});
 return route
}
const plate={ist:'34',ank:'06',izm:'35',ant:'07',brs:'16',esk:'26',tbn:'61'};
const cityCode=id=>places[id][1]==='tr'?(plate[id]||id.slice(2)):id.toUpperCase();
const cityColor=id=>'hsl('+((Object.keys(places).indexOf(id)*137.508+171)%360)+' 58% 43%)';
// A day has one marker. All arrivals count as visits, even for same-day changes.
function summary(trips,year){
 const first=year+'-01-01',last=year+'-12-31',days=new Map(),cityDays=new Map(),stats=new Map(),countries=new Set(),routes=new Map();
 let flights=0,distance=0;
 const list=trips.filter(t=>t.start<=last&&t.end>=first).sort((a,b)=>a.start.localeCompare(b.start));
 for(const t of list){
  const route=legs(t),visible=[];
  for(const [i,leg] of route.entries()){
   if(leg.date>last)break;
   const next=route[i+1],end=next&&!next.back?plus(next.date,-1):t.end;
   if(leg.date<first&&end<first)continue;
   visible.push(leg);
   if(leg.mode==='plane'&&leg.date>=first){flights++;distance+=km(leg.from,leg.to)}
   if(leg.back)continue;
   countries.add(places[leg.to][1]);
   if(!stats.has(leg.to))stats.set(leg.to,{id:leg.to,visits:0,days:0,trips:new Set()});
   const info=stats.get(leg.to);info.visits++;info.trips.add(t);
   for(let d=leg.date<first?first:leg.date;d<=last&&d<=end;d=plus(d,1)){
    days.set(d,t);cityDays.set(d,leg.to)
   }
  }
  routes.set(t,visible)
 }
 for(const id of cityDays.values())stats.get(id).days++;
 return {year,days,cityDays,stats,routes,countries:[...countries],cities:[...stats.keys()],list,flights,distance:Math.round(distance)}
}

export {places,country,modes,iso,dateLabel,format,km,validate,summary,validDate,legs,cityCode,cityColor};
