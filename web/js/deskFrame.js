// Desktop chrome stays outside the scrolling workspace. Reuse the library's actual
// folder controls, so selection, tags and shortcuts always match the mobile library.
import {$,$$,ic,esc} from './util.js';
import {S} from './ui.js';
import {get} from './store.js';
import {visible,spaceLabel} from './spaces.js';

const wide=matchMedia('(min-width:1100px)');
function dock(){
 const app=$('#app'),nav=$('#nav'),library=$('#main .library'),tree=$('#nav>.nav2');
 if(!library){tree?.remove();return}
 const combine=wide.matches&&document.documentElement.dataset.style==='mist'&&!app.matches('.compactNav,.withPanel');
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
 const today=$('.navToday',nav);
 today.classList.toggle('on',!!S.daily&&S.view==='cal');

 const sub=S.view==='notes'?$('.library .hb1 h1')?.textContent:S.view==='health'?$('.hseg .on')?.textContent:S.view==='focus'?$('.fcv .seg .on')?.textContent:'';
 const arrow=ic('chevron-right');
 const trail=$('#trail');
 trail.innerHTML=`<button data-a="spaces">${esc(spaceLabel())}</button>${arrow}
 <strong>${esc(S.daily&&S.view==='cal'?'Bugün':title)}</strong>${sub&&sub!==title?arrow+'<span>'+esc(sub)+'</span>':''}
 <div><button data-a="new" title="Yeni ekle" aria-label="Yeni ekle">${ic('plus')}</button><button data-a="search" title="Ara" aria-label="Ara">${ic('search')}</button><button data-a="tabset" title="Menüyü düzenle" aria-label="Menüyü düzenle">${ic('settings-2')}</button></div>`;
 if($('#main .library'))$('#nav>.nav2')?.remove();
 dock()
}
// Finish a text note via the normal save/close path before opening another destination.
document.addEventListener('click',e=>{
 if(!e.target.closest('#nav button,#trail button')||!wide.matches)return;
 const note=$('body[data-view=notes]:not(.split)>.page.tn');
 if(note&&$$('.page').length===1)note._close()
},true);
