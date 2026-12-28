import {$,esc,ic,clean,plain,script} from './util.js';
import {A,sheet,toast} from './ui.js';

export function importMarkdown(){
 const input=document.createElement('input');input.type='file';input.accept='.md,.markdown,text/markdown';
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return;
  if(f.size>2*1024*1024)return toast('Markdown dosyası 2 MB sınırını aşıyor.');
  try{
   const {marked}=await import('../lib/editor/markdown.js');
   const html=marked.parse(await f.text(),{renderer:new marked.Renderer()});
   const safe=DOMPurify.sanitize(html,{ALLOWED_TAGS:['p','br','b','strong','em','i','a','blockquote','pre','code','ol','ul','li','hr','h1','h2','h3','h4','h5','h6','table','thead','tbody','tr','th','td','del'],ALLOWED_ATTR:['href'],ALLOW_DATA_ATTR:false});
   await A.newnote({dataset:{title:f.name.replace(/\.(md|markdown)$/i,''),html:clean(safe)}})
  }catch{toast('Markdown dosyası açılamadı.')}
 };
 input.click()
}
export async function exportMarkdown(n){
 if(!n||n.lock)return;
 const {Turndown}=await import('../lib/editor/markdown.js');
 const td=new Turndown({headingStyle:'atx',codeBlockStyle:'fenced'});
 td.addRule('figure',{filter:'figure',replacement:(_,node)=>node.dataset.tex?'\n\n$$\n'+node.dataset.tex+'\n$$\n\n':'\n\n[Ek: '+(node.dataset.kind||'dosya')+']\n\n'});
 const el=document.createElement('div');el.innerHTML=clean(n.html);
 const md=td.turndown(el);
 if(el.querySelector('figure:not([data-tex])'))toast('Markdown dosyasında ekler yalnızca adlarıyla gösterilir.');
 await A._save(new Blob([md],{type:'text/markdown;charset=utf-8'}),(n.title||'Not')+'.md')
}
async function math(){
 if(!$('#math-style')){
  const link=document.createElement('link');link.id='math-style';link.rel='stylesheet';link.href='lib/editor/katex.min.css';document.head.append(link)
 }
 await script('lib/editor/katex.min.js');
 return window.katex
}
const options={displayMode:true,throwOnError:true,trust:false,maxExpand:300,maxSize:10,output:'html'};
export async function showMath(f){
 const source=f.dataset.tex;
 try{const k=await math();if(f.dataset.tex===source)k.render(source,f,options)}
 catch{f.textContent=source}
}
export async function formula(save,value=''){
 const el=sheet('Matematik formülü',`<label class="f"><span>LaTeX</span><textarea rows="3" maxlength="2000" name="formula" placeholder="E = mc^2">${esc(value)}</textarea></label><div class="formulaView"></div><p class="hint">Düzenlemek için nottaki formüle dokun.</p>`,{foot:(value?'<button class="btn" data-remove>Kaldır</button>':'')+'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok disabled>Kaydet</button>'});
 const field=$('textarea',el),ok=$('[data-ok]',el),view=$('.formulaView',el);
 if(value)$('[data-remove]',el).onclick=()=>{el.close();save(null)};
 field.focus();
 try{
  const k=await math();
  field.oninput=()=>{
   ok.disabled=true;
   try{k.render(field.value,view,options);ok.disabled=!field.value.trim()}
   catch{view.textContent='Formülü kontrol et.'}
  };
  field.oninput();
  ok.onclick=()=>{el.close();save(field.value.trim())}
 }catch{view.textContent='Formül aracı yüklenemedi.'}
}
export function focusMode(c){
 const {el,ed}=c;
 if(el.classList.contains('focusWrite'))return c.endFocus();
 el.classList.add('focusWrite');
 const done=document.createElement('button');done.className='btn sm endFocus';done.textContent='Odağı kapat';
 $('.ph1',el).append(done);
 function update(){
  let node=getSelection().anchorNode;
  if(!node||node===ed||!ed.contains(node))return;
  while(node.parentNode!==ed)node=node.parentNode;
  if(node===current)return;
  current?.removeAttribute('data-focused');
  current=node.nodeType===1?node:null;
  current?.setAttribute('data-focused','');
  el.classList.toggle('hasFocusBlock',!!current)
 }
 let current;
 const key=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();c.endFocus()}};
 c.endFocus=()=>{
  document.removeEventListener('selectionchange',update);window.removeEventListener('keydown',key,true);
  el.classList.remove('focusWrite','hasFocusBlock');done.remove();current?.removeAttribute('data-focused')
 };
 done.onclick=c.endFocus;
 document.addEventListener('selectionchange',update,{signal:c.listeners.signal});
 window.addEventListener('keydown',key,{capture:true,signal:c.listeners.signal});ed.focus();update()
}
export function reorder(ed,change){
 const blocks=[...ed.children];if(blocks.length<2)return toast('En az iki blok gerekli.');
 const el=sheet('Blokları sırala','<div class="blocks"></div>',{foot:'<button class="btn" data-x>Vazgeç</button><button class="btn pri" data-ok>Uygula</button>'});
 const list=$('.blocks',el);
 function draw(){
  list.innerHTML=blocks.map((b,i)=>`<div draggable="true" data-pos="${i}"><span>${esc((b.dataset.tex||b.dataset.kind||b.innerText||'Boş satır').slice(0,90))}</span><button class="ib" aria-label="Yukarı" data-step="-1" ${!i?'disabled':''}>${ic('chevron-up')}</button><button class="ib" aria-label="Aşağı" data-step="1" ${i===blocks.length-1?'disabled':''}>${ic('chevron-down')}</button></div>`).join('')
 }
 function move(i,j){blocks.splice(j,0,blocks.splice(i,1)[0]);draw()}
 let drag=null;
 list.ondragstart=e=>{drag=+e.target.closest('[data-pos]').dataset.pos;e.dataTransfer.setData('text/plain',String(drag))};
 list.ondragover=e=>e.preventDefault();
 list.ondrop=e=>{e.preventDefault();const row=e.target.closest('[data-pos]');if(row&&drag!=null)move(drag,+row.dataset.pos);drag=null};
 list.onclick=e=>{const b=e.target.closest('[data-step]');if(b){const i=+b.parentNode.dataset.pos;move(i,i+Number(b.dataset.step))}};
 draw();
 $('[data-ok]',el).onclick=()=>{
  el.close();
  if(!blocks.every(b=>b.parentNode===ed))return toast('Not değişti. Tekrar dene.');
  const slots=[...ed.children].map(b=>{const s=document.createComment('');b.replaceWith(s);return s});
  slots.forEach((s,i)=>s.replaceWith(blocks[i]));change()
 }
}
export async function compareVersions(el,prev,now){
 const {diffWordsWithSpace}=await import('../lib/editor/compare.js');
 const content=n=>[n.title,plain(n.html||'')].join('\n').slice(0,30000);
 const diff=diffWordsWithSpace(content(prev),content(now),{timeout:80});
 if(!el.isConnected)return;
 $('.vpv',el).insertAdjacentHTML('beforebegin','<details class="changes" open><summary>Metin farkları · İlk 30.000 karakter</summary>'+(diff?diff.map(x=>x.added?'<ins>'+esc(x.value)+'</ins>':x.removed?'<del>'+esc(x.value)+'</del>':esc(x.value)).join(''):'Önizleme için çok fazla fark var.')+'</details>')
}
