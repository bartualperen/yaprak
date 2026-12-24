import {$,$$,esc,ic,uid} from './util.js';
export const A={};                       // data-a eylemleri
export const S={view:'cal',calv:'month',sel:null,cur:null,side:true,q:''};
export const hooks={render(){},go(){}};
export const render=()=>hooks.render();
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.disabled)return;const f=A[el.dataset.a];if(f){if(el.tagName==='A')e.preventDefault();f(el,e)}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-a][tabindex]:not(button)')){e.preventDefault();e.target.click()}});
const stack=[];
export const openDialogs=()=>stack.length;
export function sheet(title,body,{foot='',cls='',onclose,head=''}={}){
  const el=document.createElement('div');el.className='ov '+cls;const back=document.activeElement,id='h'+uid();
  el.innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="${id}"><header><h2 id="${id}">${esc(title)}</h2>${head}<button class="ib" data-x aria-label="Kapat">${ic('x')}</button></header><div class="sb">${body}</div>${foot?`<footer>${foot}</footer>`:''}</section>`;
  document.body.append(el);
  el.close=v=>{const i=stack.indexOf(el);if(i<0)return;stack.splice(i,1);el.classList.add('out');setTimeout(()=>el.remove(),160);onclose?.(v);back?.isConnected&&back.focus?.({preventScroll:true})};
  let down=null;el.addEventListener('pointerdown',e=>down=e.target);
  el.addEventListener('click',e=>{if((e.target===el&&down===el&&!el.dirty)||e.target.closest('[data-x]'))el.close()});
  el.addEventListener('input',()=>el.dirty=true);
  stack.push(el);
  const f=$('[autofocus]',el);if(f&&matchMedia('(hover:hover)').matches)setTimeout(()=>f.focus(),60);else setTimeout(()=>{if(!el.contains(document.activeElement)){const s=$('.sheet',el);s.tabIndex=-1;s.focus({preventScroll:true})}},60);
  return el}
export const closeTop=()=>{if(menuEl){closeMenu();return true}const t=stack.at(-1);if(t){t.close();return true}return false};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeTop()){e.preventDefault();e.stopImmediatePropagation()}
  if(e.key==='Tab'&&stack.length){const t=stack.at(-1),f=$$('button,input,select,textarea,a[href],[tabindex="0"],[contenteditable=true]',t).filter(x=>x.offsetParent&&!x.disabled);if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}});
export const ask=(title,msg,yes='Tamam',danger=false)=>new Promise(ok=>{let v=false;const el=sheet(title,`<p>${esc(msg)}</p>`,{cls:'small',foot:`<button class="btn" data-x>Vazgeç</button><button class="btn ${danger?'danger':'pri'}" data-ok>${esc(yes)}</button>`,onclose:()=>ok(v)});$('[data-ok]',el).onclick=()=>{v=true;el.close()}});
export const askText=(title,label,val='',{type='text',yes='Kaydet',hint=''}={})=>new Promise(ok=>{let v=null;const el=sheet(title,`<label class="f"><span>${esc(label)}</span><input id="asktext" type="${type}" value="${esc(val)}" autofocus autocomplete="off"></label>${hint?`<p class="hint">${esc(hint)}</p>`:''}`,{cls:'small',foot:`<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>${esc(yes)}</button>`,onclose:()=>ok(v)});const i=$('input',el);const go=()=>{v=i.value;el.close()};$('[data-ok]',el).onclick=go;i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};setTimeout(()=>{i.focus();i.select()},80)});
export const choose=(title,opts)=>new Promise(ok=>{let v=null;const el=sheet(title,`<div class="pick">${opts.map((o,i)=>`<button data-i="${i}">${o.icon?ic(o.icon):''}<span>${esc(o.t)}${o.d?`<small>${esc(o.d)}</small>`:''}</span></button>`).join('')}</div>`,{cls:'small',onclose:()=>ok(v)});el.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){v=opts[b.dataset.i].v;el.close()}})});
let tt;export function toast(msg,act,fn){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.append(t)}
  t.innerHTML=`<span>${esc(msg)}</span>${act?`<button>${esc(act)}</button>`:''}`;t.className='on';if(act)$('button',t).onclick=()=>{t.className='';fn()};clearTimeout(tt);tt=setTimeout(()=>t.className='',act?6000:3200)}
let menuEl;export const closeMenu=()=>{menuEl?.remove();menuEl=null};
export function menu(at,items){closeMenu();const m=menuEl=document.createElement('div');m.className='menu';m.setAttribute('role','menu');
  items=items.filter(Boolean);m.innerHTML=items.map((o,i)=>o==='-'?'<hr>':`<button role="menuitem" data-m="${i}" class="${o.danger?'red':''}">${ic(o.icon||'')}<span>${esc(o.t)}</span>${o.on?ic('check'):''}</button>`).join('');
  document.body.append(m);const r=at.getBoundingClientRect?at.getBoundingClientRect():{left:at.x,right:at.x,bottom:at.y,top:at.y};
  const w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w>8&&r.left+w>innerWidth?r.right-w:r.left))+'px';m.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-4):r.bottom+4)+'px';
  m.onclick=e=>{const b=e.target.closest('[data-m]');if(b){const o=items[b.dataset.m];closeMenu();o.f()}};$('button',m)?.focus({preventScroll:true});
  m.onkeydown=e=>{const b=$$('button',m),i=b.indexOf(document.activeElement);if(e.key==='ArrowDown'){e.preventDefault();b[(i+1)%b.length].focus()}if(e.key==='ArrowUp'){e.preventDefault();b.at(i-1).focus()}};
  setTimeout(()=>document.addEventListener('pointerdown',function f(e){if(menuEl!==m){document.removeEventListener('pointerdown',f);return}if(!m.contains(e.target)){closeMenu();document.removeEventListener('pointerdown',f)}}),0)}
export const COLORS=['#d8232f','#e8590c','#e0a100','#2b8a3e','#0b8a8f','#1e56d6','#6741d9','#c2255c','#6b4f3a','#495057'];
export const swatches=(name,val,none)=>`<div class="sw" role="radiogroup" aria-label="Renk">${none?`<label title="${esc(none)}"><input type="radio" name="${name}" value="" ${!val?'checked':''}><i class="no"></i></label>`:''}${COLORS.map(c=>`<label><input type="radio" name="${name}" value="${c}" aria-label="${c}" ${c===val?'checked':''}><i style="background:${c}"></i></label>`).join('')}</div>`;
export const seg=(name,val,opts)=>`<div class="seg" role="radiogroup">${opts.map(([v,t])=>`<label><input type="radio" name="${name}" value="${v}" ${String(v)===String(val)?'checked':''}><span>${t}</span></label>`).join('')}</div>`;
export const val=(el,n)=>{const x=$$(`[name="${n}"]`,el);if(!x.length)return undefined;if(x[0].type==='radio')return x.find(i=>i.checked)?.value;if(x[0].type==='checkbox')return x.length>1||x[0].dataset.multi?x.filter(i=>i.checked).map(i=>i.value):x[0].checked;return x[0].value.trim()};
export const sw=(name,on,t,d='')=>`<label class="tg"><span>${t}${d?`<small>${d}</small>`:''}</span><input type="checkbox" role="switch" name="${name}" ${on?'checked':''}><i></i></label>`;
// ---- pencereler: sayfalar üst üste açılır; istenirse iki sayfa yan yana durur
export const pages=()=>$$('.page');
let side=false;export const setSide=v=>side=v;export const isSide=()=>side;
/* biten işin “…” bildirimini kaldırır */
export const hush=()=>{const t=$('#toast');if(t&&/…$/.test(t.textContent))t.className=''};
export function mount(el,kind,id,close){hush();el._k=kind;el._id=id;el._close=close;const host=side&&pages().at(-1);side=false;document.body.append(el);document.body.classList.add('full');if(host)split(host,el);else unsplit()}
export function unmount(el){const sp=el.matches('.pa,.pb');el.remove();if(sp)unsplit();if(!$('.page'))document.body.classList.remove('full')}
export function unsplit(){document.body.classList.remove('split');$('.spl')?.remove();$$('.pa,.pb').forEach(e=>e.classList.remove('pa','pb'))}
function split(a,b){unsplit();document.body.classList.add('split');a.classList.add('pa');b.classList.add('pb');const d=document.createElement('div');d.className='spl';d.tabIndex=0;d.setAttribute('role','separator');d.setAttribute('aria-label','Bölme sınırı');d.innerHTML='<i></i>';document.body.append(d);
  const set=v=>document.body.style.setProperty('--sp',Math.max(22,Math.min(78,v))+'%'),row=()=>getComputedStyle(d).cursor==='row-resize';
  d.onpointerdown=e=>{e.preventDefault();d.setPointerCapture(e.pointerId);d.onpointermove=m=>set(row()?m.clientY/innerHeight*100:m.clientX/innerWidth*100)};d.onpointerup=d.onpointercancel=()=>d.onpointermove=null;
  d.onkeydown=e=>{const k={ArrowLeft:-4,ArrowUp:-4,ArrowRight:4,ArrowDown:4}[e.key];if(k){e.preventDefault();set((parseFloat(document.body.style.getPropertyValue('--sp'))||50)+k)}}}
