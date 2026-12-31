import {A} from './ui.js';
import {$,$$,norm,esc,ic} from './util.js';
import {payForm} from './forms.js';

const actions=[
 ['not','notebook-pen','Yeni not',title=>A.newnote({dataset:{kind:'text',title}})],
 ['etkinlik','calendar','Yeni etkinlik',text=>A._quick({kind:'event',text})],
 ['ödeme','credit-card','Yeni ödeme',title=>payForm({title,kind:'bill'})],
 ['görev','bell','Yeni hatırlatıcı',text=>A._quick({kind:'task',text})],
 ['alan','layout-grid','Çalışma alanları',()=>A.spaces()],
 ['boş','calendar-clock','Boş zaman bul',()=>A.freeTime()],
 ['günüm','calendar','Günüm ve kişisel arşiv',()=>A.rhythm()],
 ['özet','calendar-days','Günün özeti',()=>A.brief()],
 ['belge','shield-check','Belge hatırlatıcısı',()=>A.newdocu()],
 ['pasaport','plane','Yıllık seyahat pasaportu',()=>A.passport()],
 ['birikim','credit-card','Birikim hedefleri',()=>A.savings()],
 ['yedek','clock','Yedek geçmişi',()=>A.historyLocal()],
 ['kart','copy','Tekrar kartları',()=>A.review()]
];
export function commands(text){
 if($('.page'))return '';
 const exact=text.startsWith('/'),query=norm(text.replace(/^\//,''));
 const out=actions.filter(([key,,label])=>norm(label+' '+key).includes(query)||query.startsWith(norm(key)+' ')).map(([key,icon,label])=>{
  const title=query.startsWith(norm(key)+' ')?text.slice(text.indexOf(' ')+1).trim():'';
  return `<button data-command="${key}" data-title="${esc(title)}">${ic(icon)}<span>${label}${title?' · '+esc(title):''}</span><small>/${key}</small></button>`
 }).join('');
 return out?'<div class="commandList">'+out+'</div>':exact?'<p class="hint">/not, /etkinlik, /ödeme, /görev, /alan, /boş veya /kart yaz.</p>':''
}
export function bindCommands(el){
 const input=$('#gq',el);
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-command]');if(!b)return;
  const run=actions.find(([k])=>k===b.dataset.command)?.[3];
  if(run){el.close();run(b.dataset.title)}
 });
 input.onkeydown=e=>{
  if(e.isComposing)return;
  const list=$$('.commandList button,.jumpViews button',el);
  if(!list.length)return;
  const index=list.findIndex(b=>b.classList.contains('cursor'));
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();
   const next=(index<0?(e.key==='ArrowDown'?0:list.length-1):(index+(e.key==='ArrowDown'?1:-1)+list.length)%list.length);
   list.forEach((b,i)=>b.classList.toggle('cursor',i===next));
   list[next].scrollIntoView({block:'nearest'})
  }else if(e.key==='Enter'){
   const views=$$('.jumpViews button',el);
   const target=list[index]||(views.length===1?views[0]:list.length===1?list[0]:null);
   if(target){e.preventDefault();target.click()}
  }
 }
}
