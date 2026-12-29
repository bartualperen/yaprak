// Reproducible cut-paper layers, engraving and a glass night sky.
function landscape(theme){
 const crystal=theme==='crystal',paper=theme==='paper';
 let seed=211;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const sky=crystal?['#0d1c41','#204478','#548ac8']:paper?['#fffdf3','#faf4df','#ebe4cc']:['#f8f2dc','#ffe6b9','#e0b16a'];
 const gradient=(name,colors,radial=false)=>{
  const tag=radial?'radialGradient':'linearGradient';
  return '<'+tag+' id="'+theme+name+'" '+(radial?'':'x2="0" y2="1"')+'>'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</'+tag+'>'
 };
 const url=n=>'url(#'+theme+n+')';
 const tree=(x,y,h,c)=>`<g transform="translate(${x} ${y}) scale(${h/80})" fill="${c}"><path d="M0-80l8 23-4-1 9 18-6-2 11 20-7-2 11 19Q0-10-22-5l12-20-8 3 12-21-7 3 10-18-5 2Z"/><path d="M-2-24H2L3 0H-3Z"/></g>`;
 const forest=(x,y,n,step,h,c)=>repeat(n,i=>tree(x+i*step,y+4*Math.sin(i*.6),h*(.5+rand()*.6),c));
 const ink='#234376';
 const ridges=[
  'M-1 161L51 132 68 136 123 108 147 120 164 117 219 145 249 133 283 143 361 99 381 105 403 96',
  'M-1 133Q52 122 110 157T232 154Q276 131 312 148T401 132',
  'M-1 176Q58 173 140 186Q209 176 268 159Q331 131 406 153',
  'M-1 158Q56 151 134 183Q240 222 400 170',
  'M-1 212Q127 219 240 186Q330 151 402 167'
 ];
 const sun=crystal?`<circle cx="307" cy="113" r="74" fill="${url('halo')}"/>
  <circle cx="307" cy="113" r="34" fill="${url('orb')}" stroke="#b8fbff"/>
  <ellipse cx="307" cy="113" rx="53" ry="9" fill="none" stroke="#b8fcff" transform="rotate(-22 307 113)" opacity=".73"/>
  ${repeat(75,()=>`<circle cx="${rand()*400}" cy="${rand()*163}" r="${rand()*.95}" fill="white" opacity="${rand()}"/>`)}`:
  `<circle cx="303" cy="114" r="32" fill="${paper?'#ec5638':'#f4aa3f'}"/>
  ${paper?'':repeat(22,i=>`<path transform="rotate(${i*16.36} 303 114)" d="M303 77v-${4+rand()*5}" stroke="#e5a94d" stroke-width="1.25"/>`)}
  <path d="M-3 106Q12 97 23 102q20-28 40 0q16-6 30 4ZM338 85q12-9 18-6q14-19 31 1q11-5 20 5Z" fill="#fffbe7" opacity=".82"/>
  <path d="M192 103q6-2 9 4q3-7 10-7m-37 17q5-1 7 3q1-5 6-6m26-2q4 0 6 3q1-4 5-4" stroke="${paper?ink:'#80552b'}" stroke-width="1.5" fill="none"/>`;
 const terrain=crystal?
  `<g class="ribbons">${['M-8 130C108 85 197 248 410 101','M-9 168C123 64 170 250 414 131','M-9 151C116 238 270 66 416 170','M-11 158C130 278 244 111 415 184'].map((d,i)=>`<path d="${d} V268H-12Z" fill="${url('wave'+i)}" stroke="#a2edff" stroke-width="1" opacity=".84"/>`).join('')}
  ${repeat(11,i=>`<path d="M-10 ${165+i*3} C110 230 282 ${94+i*5} 410 ${159+i*6}" stroke="#affcff" fill="none" opacity=".17"/>`)}
  </g>`:
  `<g class="terrain">${ridges.map((d,i)=>{
   const color=['#d6ae76','#afb181','#81986a','#486f54','#27563f'][i];
   const fill=paper?i===0||i===3?url('hatch'):'#f9f3df':color;
   const line=paper?ink:'#fff6d033';
   return `<path d="${d} V260H-5Z" fill="${fill}" stroke="${line}" stroke-width="1.1"/>`+
   (paper?`<path d="${d}" fill="none" stroke="${ink}" transform="translate(-1 2)" opacity=".38"/>`:'')+
   (i===1?forest(260,160,24,6,17,paper?ink:'#72835a'):'')+
   (i===2?`<g transform="translate(92 155)"><path d="M-17 2H9L18-8H39V23H-17Z" fill="#fff5dc" stroke="${line}"/><path d="M-23 3L-13-9H20L10 3Z" fill="${paper?ink:'#aa4d2a'}"/><path d="M-5-7v-9h5v9m-9 28V7h7v10m18-6V5h9v6" fill="${paper?ink:'#6c4127'}"/><path d="M19-9H32L45 3H31Z" fill="${paper?ink:'#86381c'}"/></g>`:'')+
   (i===3?forest(-3,178,10,8,42,paper?ink:'#345d42'):'')
  }).join('')}
  ${forest(327,188,12,8,65,paper?ink:'#194737')}
  ${tree(372,181,87,paper?ink:'#133e36')}${tree(24,182,74,paper?ink:'#204733')}
  ${paper?'':repeat(44,()=>`<circle cx="${rand()*128}" cy="${172+rand()*24}" r="${rand()*1.7}" fill="#ffde86"/>`)}
  </g>`;
 return `<svg class="art" aria-hidden="true" viewBox="0 0 400 235" preserveAspectRatio="none">
 <defs>${gradient('sky',sky)}${gradient('halo',['#86edfaca','#4e8df000'],true)}${gradient('orb',['#fff','#b5f6ff','#6493eb'])}
 ${['#80e5ff','#51c1d9','#94c7ff','#b699ff'].map((v,i)=>gradient('wave'+i,[v+'d6','#204bc888','#101f59'])).join('')}
 <pattern id="${theme}hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(26)"><path d="M0 0V4" stroke="${ink}" opacity=".58"/></pattern></defs>
 <rect width="400" height="235" fill="${url('sky')}"/>${sun}${terrain}</svg>`
}
