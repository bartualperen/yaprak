// Desktop chrome stays outside the scrolling workspace. Reuse the library's actual
// folder controls, so selection, tags and shortcuts always match the mobile library.
import {$,$$,ic,esc} from './util.js';
import {S,A} from './ui.js';
import {get,conf,setConf} from './store.js';
import {visible,spaceLabel} from './spaces.js';

import {railSize} from './railSize.js';
railSize($('#railSize'));
const desktop=matchMedia('(min-width:820px)');
function railState(){
 const hidden=desktop.matches&&conf('hideRail',false);
 $('#app').classList.toggle('navOff',hidden);
 for(const button of $$('.railToggle')){
  button.setAttribute('aria-expanded',String(!hidden));
  const label=hidden?'Yan menüyü aç':'Yan menüyü kapat';
  button.title=label+' (Ctrl + \\)';
  button.setAttribute('aria-label',label)
 }
}
export function railButton(){
 const hidden=conf('hideRail',false),label=hidden?'Yan menüyü aç':'Yan menüyü kapat';
 return `<button class="ib railToggle" data-a="toggleRail" aria-controls="nav" aria-expanded="${!hidden}" title="${label} (Ctrl + \\)" aria-label="${label}">${ic('panel-left')}</button>`
}
A.toggleRail=()=>{
 endPeek();
 if(!desktop.matches)return;
 setConf('hideRail',!conf('hideRail',false));railState();dock()
};
desktop.addEventListener('change',railState);
document.addEventListener('keydown',e=>{
 if(!desktop.matches||!e.ctrlKey||e.altKey||e.key!=='\\'||e.repeat||$('.ov'))return;
 const editor=$('.page');
 if(editor&&!$('.page .railToggle')?.getClientRects().length)return;
 e.preventDefault();A.toggleRail()
});
const wide=matchMedia('(min-width:1100px)');
function dock(){
 const app=$('#app'),nav=$('#nav'),library=$('#main .library'),tree=$('#nav>.nav2');
 if(!library){tree?.remove();return}
 const combine=wide.matches&&document.documentElement.dataset.style==='mist'&&!app.matches('.compactNav,.withPanel,.navOff');
 if(!combine||library.classList.contains('folded')){
  if(tree){$('.branch',tree)?.remove();library.prepend(tree)}
  return
 }
 if(tree)return;
 const folders=$('.nav2',library);
 if(!folders)return;
 const marker=$('.n-notes',nav)||$('.n-more',nav);
 marker.after(folders);
 const current=$$('.on[data-f]',folders).find(b=>b.dataset.f===S.nf);
 if(current&&get(S.nf)?.type==='folder'){
  const list=visible('note').filter(n=>n.folder===S.nf&&!n.lock&&!n.in).sort((a,b)=>b.updated-a.updated);
  if(list.length)current.insertAdjacentHTML('afterend','<div class="branch">'+list.slice(0,6).map(n=>
    `<button data-a="note" data-id="${esc(n.id)}" title="${esc(n.title||'Adsız not')}">${ic('file-text')}<span>${esc(n.title||'Adsız not')}</span></button>`).join('')+'</div>')
 }
}
wide.addEventListener('change',dock);
export function deskFrame(nav,title){

 const sub=S.view==='notes'?$('.library .hb1 h1')?.textContent:S.view==='health'?$('.hseg .on')?.textContent:S.view==='focus'?$('.fcv .seg .on')?.textContent:'';
 const arrow=ic('chevron-right');
 const trail=$('#trail');
 trail.innerHTML=`${railButton()}<button data-a="spaces">${esc(spaceLabel())}</button>${arrow}
 <strong>${esc(S.daily&&S.view==='cal'?'Bugün':title)}</strong>${sub&&sub!==title?arrow+'<span>'+esc(sub)+'</span>':''}
 <div><button data-a="new" title="Yeni ekle" aria-label="Yeni ekle">${ic('plus')}</button><button data-a="search" title="Ara" aria-label="Ara">${ic('search')}</button><button data-a="tabset" title="Menüyü düzenle" aria-label="Menüyü düzenle">${ic('settings-2')}</button></div>`;
 if($('#main .library'))$('#nav>.nav2')?.remove();
 railState();dock()
}
// Finish a text note via the normal save/close path before opening another destination.
document.addEventListener('click',e=>{
 if(e.target.closest('.railToggle')||!e.target.closest('#nav button,#trail button')||!wide.matches)return;
 const note=$('body[data-view=notes]:not(.split)>.page.tn');
 if(note&&$$('.page').length===1)note._close()
},true);

// Hover is transient. Only toggleRail writes the user's saved preference.
const appRoot=$('#app');
let peekTimer;
function endPeek(){
 clearTimeout(peekTimer);
 if(appRoot.classList.contains('peek')){
  appRoot.classList.remove('peek');
  railState()
 }
}
document.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse'||!desktop.matches||!appRoot.matches('.navOff'))return;
 const button=e.target.closest('#trail .railToggle');
 if(button){
  clearTimeout(peekTimer);
  peekTimer=setTimeout(()=>{
   if(!button.matches(':hover')||!appRoot.matches('.navOff')||!desktop.matches)return;
   appRoot.classList.add('peek');
   button.setAttribute('aria-expanded','true');
   button.title='Yan menüyü açık tut'
  },210)
 }else if(appRoot.matches('.peek')&&e.target.closest('#nav'))clearTimeout(peekTimer)
});
document.addEventListener('pointerout',e=>{
 const area=e.target.closest('#trail .railToggle,#nav');
 if(!area||area.contains(e.relatedTarget)||!appRoot.matches('.navOff'))return;
 clearTimeout(peekTimer);
 if(appRoot.matches('.peek'))peekTimer=setTimeout(endPeek,260)
});
window.addEventListener('blur',endPeek);
document.addEventListener('keydown',e=>{if(e.key==='Escape')endPeek()});
document.addEventListener('click',endPeek,true);
desktop.addEventListener('change',endPeek);
