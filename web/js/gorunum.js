// Görünüm: renk, yazı tipi, köşeler, sıklık, zemin; Cam (liquid glass) ve Neon biçemleri
import {sampleTone,palette} from './palette.js';
import {toneOptions} from './surfaces.js';
import {$,$$,esc,ic} from './util.js';
import {A,sheet,seg,val,render,COLORS,fade,toast} from './ui.js';
import {conf,setConf} from './store.js';
export const DEF={style:'mist',tone:'sky',acc:'',font:'std',rad:'m',dens:'m',bg:'0',size:'m',num:'red',n1:'#00e5ff',n2:'#ff2bd6'};
export const look=()=>({...DEF,...conf('look',{})});
const lum=c=>{const v=[1,3,5].map(i=>{const x=parseInt(c.slice(i,i+2),16)/255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const mix=(c,t,k)=>'#'+[1,3,5].map((i,j)=>Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+t[j]*k).toString(16).padStart(2,'0')).join('');
const FONTS={std:'',sans:'"Segoe UI","One UI Sans",Roboto,system-ui,sans-serif',serif:'YRead,Georgia,"Noto Serif",serif',round:'"Nunito","Comfortaa","Segoe UI Variable",ui-rounded,system-ui,sans-serif'};
// zeminler: açık ve koyu üçer renk
export const BGS=[['Sade',null],['Şafak',['#ffd9c7','#f7c5dd','#c9d6ff'],['#4a2536','#2c2350','#14284a']],['Deniz',['#bfe9f2','#c4d7fb','#d9f3df'],['#0e3a4d','#14285c','#0f3d3a']],['Orman',['#d3ecc9','#f3efc4','#bfe6dc'],['#1d3b24','#35371b','#123a3a']],['Leylak',['#e0d0fb','#fbd3ea','#cfe0ff'],['#33225a','#4d1f43','#1c2a57']],['Kum',['#f6e3c8','#f9d5c4','#ece6d8'],['#40301c','#472a22','#2d2a22']],['Gece',['#c9cfdd','#dbe0ea','#c3d3e6'],['#1b2233','#0e131f','#1a2f45']],['Tam siyah (AMOLED)',null,null,1]];
// Neon: screen-casting panosunun renk anlayışı. İki neon renk, onlardan türeyen koyu zemin; hazır çiftler oradakilerle aynı
export const PAIRS=[['Camgöbeği ve macenta','#00e5ff','#ff2bd6'],['Mavi ve mor','#4d8dff','#a66bff'],['Mor ve pembe','#b36bff','#ff5fb0'],['Kırmızı ve turuncu','#ff3b3b','#ffa02b'],['Kehribar ve pembe','#ffb300','#ff6fa5'],['Yeşil ve camgöbeği','#39ff6a','#2be0ff'],['Beyaz ve buz','#ffffff','#9fd8ff']];
const W=[255,255,255],rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),bright=c=>{while(lum(c)<.12)c=mix(c,W,.08);return c};
/** rengin aynı tonda koyusu: doygunluk en çok s, parlaklık v */
const deep=(c,s,v)=>{const x=rgb(c),M=Math.max(...x),m=Math.min(...x),S=M?(M-m)/M:0,k=Math.min(S,s);return'#'+x.map(q=>Math.round(255*v*(1-k*(M-m?(M-q)/(M-m):0))).toString(16).padStart(2,'0')).join('')};
export function neon(L=look()){const a=bright(L.n1),b=bright(L.n2),z1=deep(a,.62,.10),z2=deep(b,.55,.15);return{a,b,z1,z2,top:mix(z1,rgb(a),.07),bot:mix(z2,rgb(b),.05)}}
const NV=['--n1','--n2','--z1','--z2','--zt','--zb','--n1w','--n2w','--card','--mute'];
export function apply(dark){const L=look(),h=document.documentElement,s=h.style;h.dataset.style=L.style;h.dataset.tone=palette(L).tone;h.dataset.dens=L.dens;h.dataset.rad=L.rad;h.dataset.size=L.size;h.classList.toggle('dk',!!dark);const set=(k,v)=>v?s.setProperty(k,v):s.removeProperty(k);
  const photo=L.style==='mist'&&L.railPhoto&&conf('railPhoto','');
  const validPhoto=typeof photo==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo);
  h.classList.toggle('railPhoto',validPhoto);
  set('--railImage',validPhoto?'url("'+photo+'")':'');
  const nz=L.style==='neon';if(nz){const p=neon(L);[p.a,p.b,p.z1,p.z2,p.top,p.bot,mix(p.a,W,.6),mix(p.b,W,.55),mix(p.z1,rgb(p.a),.055),mix(mix(p.a,W,.7),rgb(p.z1),.24)].forEach((c,i)=>set(NV[i],c));set('--pri',p.a);set('--priink',lum(p.a)>.36?'#0b0d16':'#ffffff');set('--acc',p.a)}else NV.forEach(k=>set(k,''));
  if(nz);else if(L.acc){const c=dark&&lum(L.acc)<.16?mix(L.acc,[255,255,255],.42):L.acc,ink=lum(c)>.36?'#14171f':'#ffffff';set('--pri',c);set('--priink',ink);set('--acc',!dark&&lum(c)>.36?mix(c,[0,0,0],.38):c)}else for(const k of['--pri','--priink','--acc'])set(k,'');
  set('--fnt',FONTS[L.font]);h.classList.toggle('fnt',!!FONTS[L.font]);const i=nz?0:L.style==='glass'&&L.bg==='0'?1:+L.bg,b=BGS[i]?.[dark?2:1];h.classList.toggle('hasbg',!!b);const am=!!BGS[i]?.[3]&&dark;h.classList.toggle('amo',am);if(b)b.forEach((c,j)=>set('--g'+(j+1),c));else[1,2,3].forEach(j=>set('--g'+j,''))}
A.look=()=>{const L=look();const body=()=>{const L=look();return `<div class="f"><span>Biçem</span><div class="sty">${[['mist','Pus','Yumuşak tonlar ve saydam paneller'],['classic','Klasik','Kâğıt ve düz yüzeyler'],['glass','Cam','Yarı saydam, ışıklı yüzeyler'],['neon','Neon','Koyu zemin, parlayan çizgiler']].map(([k,t,d])=>`<button data-l="style" data-v="${k}" class="${L.style===k?'on':''}" aria-pressed="${L.style===k}"><i class="pv-${k}"><u></u><u></u></i><b>${t}</b><small>${d}</small></button>`).join('')}</div></div>
  ${L.style==='mist'?`<div class="f"><span>Dinamik tema</span>${seg('dynamic',L.dynamic||'manual',[['manual','Sabit'],['clock','Saate göre'],['wall','Zemine göre']])}
  <small>${L.dynamic==='clock'?'07.00–20.00 açık, gece koyu. Sabah Adaçayı, gündüz Gökyüzü, akşam Kum, gece Leylak.':L.dynamic==='wall'?'Pus rengi aşağıda seçtiğin Yaprak zeminini izler.':'Bir ton seç veya duvar kâğıdından renk al.'}</small>
  </div>`:''}
  ${L.style==='mist'&&innerWidth>=820?`<div class="f railLook"><span>Yan panel zemini</span>
   ${window.Desk&&!L.railPhoto&&L.bg==='0'?seg('railMaterial',L.railMaterial||'acrylic',[['acrylic','Pencere arkası'],['mica','Duvar kâğıdı'],['none','Uygulama']]):''}
   <small>${window.Desk?'Windows efektleri için Sade zemini seç ve panel fotoğrafını kaldır. Windows 11 22H2 ve üzeri ile sistem saydamlığı gerekir. ':''}Fotoğraf seçersen yalnızca bu cihazda bulanık bir kopya saklanır.</small>
   <div><button class="btn sm" data-rail-photo>${L.railPhoto?'Fotoğrafı değiştir':'Fotoğraf seç'}</button>
   ${L.railPhoto?'<button class="btn sm" data-clear-photo>Fotoğrafı kaldır</button>':''}</div></div>`:''}
  ${toneOptions({...L,tone:palette(L).tone})}
  ${L.style==='mist'?'<button class="btn sm" data-sample>Görselden renk al</button>':''}
  ${L.style==='neon'?`<div class="f"><span>Neon renkleri</span><div class="bgp">${PAIRS.map(([n,a,b])=>`<button data-l="pair" data-v="${a},${b}" class="${L.n1===a&&L.n2===b?'on':''}" title="${n}" aria-label="${n}" aria-pressed="${L.n1===a&&L.n2===b}" style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></button>`).join('')}</div></div>
  <div class="f2">${[['n1','Ana renk'],['n2','İkinci renk']].map(([k,t])=>`<label class="f nzc"><span>${t}</span><input type="color" name="${k}" value="${L[k]}"></label>`).join('')}</div>`:`<div class="f"><span>Zemin</span><div class="bgp">${BGS.map(([n,c],i)=>L.style==='glass'&&!i?'':`<button data-l="bg" data-v="${i}" class="${+L.bg===i||L.style==='glass'&&L.bg==='0'&&i===1?'on':''}" title="${n}" aria-label="${n}" style="${BGS[i][3]?'background:#000;box-shadow:inset 0 0 0 1.5px #ffffff40':c?`background:linear-gradient(135deg,${c.join(',')})`:'background:var(--soft)'}"></button>`).join('')}</div></div>
  <div class="f"><span>Vurgu rengi</span><div class="acs"><button data-l="acc" data-v="" class="${!L.acc?'on':''}" title="Yaprak" aria-label="Yaprak rengi" style="--c:var(--ink)"></button>${COLORS.map(c=>`<button data-l="acc" data-v="${c}" class="${L.acc===c?'on':''}" aria-label="${c}" style="--c:${c}"></button>`).join('')}<label title="Başka renk" class="${L.acc&&!COLORS.includes(L.acc)?'on':''}"><input type="color" value="${L.acc||'#1e56d6'}" aria-label="Başka renk"></label></div></div>`}
  <div class="f"><span>Yazı tipi</span>${seg('font',L.font,[['std','Yaprak'],['sans','Cihazınki'],['serif','Kitap'],['round','Yuvarlak']])}</div><div class="f"><span>Yazı boyu</span>${seg('size',L.size,[['s','Küçük'],['m','Normal'],['l','Büyük'],['x','Çok büyük']])}</div><div class="f"><span>Köşeler</span>${seg('rad',L.rad,[['s','Keskin'],['m','Normal'],['l','Yuvarlak']])}</div><div class="f"><span>Sıklık</span>${seg('dens',L.dens,[['s','Sıkışık'],['m','Normal'],['l','Ferah']])}</div>`};
  const el=sheet('Görünüm',body(),{foot:'<button class="btn" data-def>İlk haline döndür</button><button class="btn pri" data-x>Tamam</button>'});const up=(k,v)=>{const p=k==='pair'&&v.split(',');setConf('look',{...look(),...(k==='tone'?{dynamic:'manual'}:{}),...(p?{n1:p[0],n2:p[1]}:{[k]:v})});fade(()=>{A._theme();const t=$('.sb',el),y=t.scrollTop;t.innerHTML=body();t.scrollTop=y;render()})};
  el.addEventListener('click',e=>{
    if(e.target.closest('[data-clear-photo]')){setConf('railPhoto',null);up('railPhoto',false);return}
    if(e.target.closest('[data-rail-photo]')){
      const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
      input.onchange=async()=>{
        const file=input.files[0];if(!file)return;
        let bitmap;
        try{
          bitmap=await createImageBitmap(file,{resizeWidth:640,resizeQuality:'medium'});
          const c=document.createElement('canvas');c.width=200;c.height=360;
          const g=c.getContext('2d'),scale=Math.max(248/bitmap.width,408/bitmap.height);
          const w=bitmap.width*scale,h=bitmap.height*scale;
          g.filter='blur(10px)';g.drawImage(bitmap,(200-w)/2,(360-h)/2,w,h);
          if(el.isConnected&&!el.inert&&setConf('railPhoto',c.toDataURL('image/jpeg',.84)))up('railPhoto',true)
        }catch{toast('Fotoğraf okunamadı.')}finally{bitmap?.close()}
      };
      input.click();return
    }
    if(e.target.closest('[data-sample]')){
      const file=document.createElement('input');file.type='file';file.accept='image/*';
      file.onchange=async()=>{
        if(!file.files.length)return;
        try{
          const tone=await sampleTone(file.files[0]);
          if(el.isConnected){up('tone',tone);toast('En yakın Pus rengi seçildi')}
        }catch{toast('Görsel okunamadı')}
      };
      file.click();return
    }
    const b=e.target.closest('[data-l]');if(b){if(b.dataset.l==='bg'&&BGS[b.dataset.v][3]&&!document.documentElement.classList.contains('dk')){setConf('theme','dark');toast('Siyah zemin için koyu temaya geçildi')}up(b.dataset.l,b.dataset.v)}if(e.target.closest('[data-def]')){setConf('railPhoto',null);setConf('look',{});up('style',DEF.style)}});el.addEventListener('change',e=>{if(e.target.type==='color')up(e.target.name||'acc',e.target.value);else if(e.target.type==='radio')up(e.target.name,e.target.value)})};
