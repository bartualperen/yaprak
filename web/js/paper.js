import {$,$$} from './util.js';
import {sheet} from './ui.js';
import {conf} from './store.js';

const patterns=[['blank','Düz renk'],['dots','Noktalı'],['grid','Kareli'],['lined','Çizgili']];
const colors=['#ffffff','#fff5d7','#fbe5e8','#e1f3ee','#dcecff','#1c1e24','#000000'];
export const paperColor=p=>/^#[0-9a-f]{6}$/i.test(p.paperColor)?p.paperColor:p.bg==='dark'?'#1c1e24':p.bg==='yellow'?'#fdf6d8':'#ffffff';
export function darkPaper(p){
  const c=paperColor(p),v=i=>parseInt(c.slice(i,i+2),16);
  return .299*v(1)+.587*v(3)+.114*v(5)<135
}
export function newPage(p){
  if(p?.pdf||p?.img)return {bg:'blank',o:[]};
  const {bg,paperColor}=p||{bg:conf('inkBg','lined'),paperColor:conf('inkColor',null)};
  return {bg:bg||'blank',paperColor,o:[]}
}
export function stylePaper(el,p){
  if(!p)return;
  el.dataset.pattern=p.bg;
  el.style.setProperty('--paper',paperColor(p));
  el.style.setProperty('--writing',darkPaper(p)?'#f1f3f9':'#181b22')
}
export function pickPaper(p,apply,extra=[]){
  let bg=p.bg||'blank',color=paperColor(p);
  const s=sheet('Kâğıt ve arka plan',`<div class="papergrid">${[...patterns,...extra].map(([v,t])=>`<button data-pattern="${v}"><i></i>${t}</button>`).join('')}</div>
    <h4>Kâğıt rengi</h4><div class="papersw">${colors.map(c=>`<button style="background:${c}" data-paper="${c}" aria-label="${c}"></button>`).join('')}<input type="color" aria-label="Özel renk" value="${color}"></div>`,
    {foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Uygula</button>'});
  const input=$('input',s);
  const preview=()=>{
    for(const b of $$('button[data-pattern]',s)){
      b.setAttribute('aria-pressed',b.dataset.pattern===bg);
      stylePaper($('i',b),{bg:b.dataset.pattern,paperColor:color})
    }
    for(const b of $$('[data-paper]',s))b.setAttribute('aria-pressed',b.dataset.paper===color)
  };
  const tint=c=>{color=c;if(bg==='dark')bg='blank';if(bg==='yellow')bg='lined';input.value=c;preview()};
  input.oninput=()=>tint(input.value);
  for(const b of $$('[data-paper]',s))b.onclick=()=>tint(b.dataset.paper);
  for(const b of $$('button[data-pattern]',s))b.onclick=()=>{
    bg=b.dataset.pattern;
    if(bg==='dark'||bg==='yellow')input.value=color=paperColor({bg});
    preview()
  };
  $('[data-ok]',s).onclick=()=>{s.close();apply({bg,paperColor:color})};
  preview()
}
