import {LOGOS} from '/js/logos.js';
const l=document.getElementById('l'),seen=new Map();let ac,loop;
const e=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
function chime(){try{ac??=new AudioContext();const t=ac.currentTime;[[659,0],[880,.16],[1319,.32]].forEach(([f,d])=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.22,t+d+.015);g.gain.exponentialRampToValueAtTime(.001,t+d+.8);o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.85)})}catch{}}
const act=(x,op,m)=>Pop.act(x.id,op,m);
const AD={task:'Hatırlatıcı',event:'Etkinlik',pay:'Ödeme',habit:'Alışkanlık',med:'İlaç',stock:'İlaç',water:'Su',focus:'Odaklan',diary:'Günlük',rule:'Kural',lesson:'Ders',exam:'Sınav',study:'Çalışma',doc:'Belge',sum:'Bugün'};
const KIND={med:['💊','#0b8a8f'],stock:['💊','#c76a00'],water:['💧','#0b72c9'],focus:['⏱️','#c91f2b'],diary:['📔','#6741d9'],rule:['⚡','#c78a00'],habit:['🔥','#2b8a3e'],lesson:['📚','#1e56d6'],exam:['🎓','#c91f2b'],study:['✏️','#6741d9'],doc:['📄','#c76a00']};
function card(x){const st=x.style==='strong',c=e('div','c'+(st?' s':'')),t=e('div','t'),lg=LOGOS[x.logo];let i;
  if(lg){i=e('div','logo');i.style.background=lg.f?lg.z||'#fff':lg.bg;i.style.color=lg.fg||'#fff';if(lg.f){const m=e('img',lg.p?'f':'');m.src='/'+lg.f;m.alt='';i.append(m)}else if(lg.s)i.innerHTML=`<svg viewBox="${lg.vb}">${lg.s}</svg>`;else i.textContent=lg.t}else if(KIND[x.k]){i=e('div','em',KIND[x.k][0]);i.style.background=KIND[x.k][1]}else i=e('div','d',new Date(x.at).getDate());
  const w=e('div');w.append(e('small','',(AD[x.k]||'Yaprak')+' · '+new Date(x.at).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})),e('b','',x.title),e('p','',x.body||''));t.append(i,w);t.onclick=()=>act(x,'open');
  const b=e('div','b'),bt=(s,f,p)=>{const n=e('button',p?'p':'',s);n.onclick=f;b.append(n)};
  if(x.k==='task')bt('Tamamla',()=>act(x,'done'),1);else if(x.k==='pay')bt('Ödendi',()=>act(x,'paid'),1);else if(x.k==='med')bt('Aldım',()=>act(x,'med'),1);else if(x.k==='water')bt('İçtim',()=>act(x,'water'),1);else if(x.go)bt('Aç',()=>act(x,'open'),1);else if(x.k==='habit')bt('Yaptım',()=>act(x,'habit'),1);
  if(!['test','water','focus','stock'].includes(x.k)){bt('10 dk',()=>act(x,'snooze',10));if(x.k==='pay')bt('Yarın',()=>act(x,'snooze',1440));else bt('1 saat',()=>act(x,'snooze',60))}bt('Kapat',()=>act(x,'x'));c.append(t,b);return c}
Pop.on(L=>{let ring=0;l.replaceChildren(...L.slice(-5).reverse().map(x=>{let c=seen.get(x.id+x.at);if(!c){c=card(x);seen.set(x.id+x.at,c);if(x.style!=='light')ring=1;else setTimeout(()=>act(x,'x'),12000)}return c}));if(ring)chime();clearInterval(loop);if(L.some(x=>x.style==='strong')){let n=0;loop=setInterval(()=>{chime();if(++n>60)clearInterval(loop)},2500)}requestAnimationFrame(()=>Pop.size(l.offsetHeight))});
document.fonts.ready.then(()=>Pop.ready());
