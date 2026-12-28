import {compareVersions,showMath} from './writing.js';
import {previewBoard} from './board.js';
// Yan yana çalışma, not bağlantıları, sürümler, şablonlar, Word'e aktarma
import {$,$$,esc,ic,today,fmt,ds,hm,norm,plain,rel} from './util.js';
import {A,S,sheet,menu,toast,choose,askText,render,pages,setSide,hush} from './ui.js';
import {db,get,put,patch,all,addFile,getBlob,getVers,addVer,conf} from './store.js';
import {crop,paint} from './ink.js';
import {textPane} from './notes.js';
import {writeDocx} from './docx.js';
const icon=n=>n.lock?'lock':n.kind==='ink'?(n.pages?.[0]?.pdf?'file-text':'pen-line'):n.paper?'file-type':n.kind==='doc'?'file-text':'notebook-pen';
/** Not seçtirir; 'text' | 'ink' | 'word' dönerse yenisi istenmiştir */
A._pickNote=(title,{not,kinds,fresh}={})=>new Promise(ok=>{let v=null;const el=sheet(title,`${fresh?`<div class="mk mk2">${fresh.map(([k,i,t])=>`<button data-v="${k}">${ic(i)}${t}</button>`).join('')}</div>`:''}<input class="ti" type="search" autofocus placeholder="Notlarda ara" aria-label="Notlarda ara"><div class="pick"></div>`,{onclose:()=>ok(v)});
  const i=$('.ti',el),f=()=>{const q=norm(i.value);$('.pick',el).innerHTML=all('note').filter(n=>n.id!==not&&!n.in&&(!kinds||kinds.includes(n.kind||'text'))&&!pages().some(p=>p._id===n.id)&&norm(n.title).includes(q)).sort((a,b)=>b.updated-a.updated).slice(0,40).map(n=>`<button data-v="${n.id}">${ic(icon(n))}<span>${esc(n.lock?'Kilitli not':n.title||'Adsız not')}<small>${fmt(ds(new Date(n.updated)),'k')}</small></span></button>`).join('')||'<p class="empty">Not yok.</p>'};i.oninput=f;f();
  el.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){v=b.dataset.v;el.close()}})});
async function openSide(id,host){const h=host||pages().at(-1);pages().forEach(p=>{if(p!==h&&p.matches('.pa,.pb'))p._close()});if(pages().at(-1)!==h&&h)document.body.append(h);setSide(true);
  try{if(['text','ink','word'].includes(id))await A.newnote({dataset:{kind:id}});else await A.note({dataset:{id}})}finally{setSide(false)}}
A._sideMenu=async(el,id)=>{const other=pages().find(p=>p!==el&&p.matches('.pa,.pb')),k=el._k;const kinds=['text','ink','doc'].filter(x=>x==='text'||x!==k);
  const go=async()=>{const v=await A._pickNote('Yanında aç',{not:id,kinds,fresh:[['text','type','Yeni yazı notu'],...(k==='ink'?[]:[['ink','pen-line','Yeni kalem notu']]),['word','file-type','Yeni Word belgesi']]});if(v)openSide(v,el)};
  if(!other)return go();menu($('[data-e=side],[data-i=side]',el)||el,[{t:'Diğer tarafı değiştir',icon:'columns-2',f:go},{t:'Diğer tarafı kapat',icon:'x',f:()=>other._close()},{t:'Yer değiştir',icon:'repeat',f(){el.classList.toggle('pa');el.classList.toggle('pb');other.classList.toggle('pa');other.classList.toggle('pb')}}])};
/** Seçilen metni yandaki nota, kaynağına bağlantıyla ekler */
A._quote=async(txt,src,pg,image)=>{
  txt=txt.trim();if(!txt&&!image)return;
  const n=get(src);
  let t=textPane(src);
  if(!t){const v=await A._pickNote('Hangi nota eklensin?',{not:src,kinds:['text'],fresh:[['text','type','Yeni yazı notu'],['word','file-type','Yeni Word belgesi']]});if(!v)return;await openSide(v);t=textPane(src);if(!t)return}
  const content=image?
   `<figure contenteditable="false" data-kind="image" data-file="${await addFile(image,'Kesit - s. '+pg+'.png')}"></figure>`:
   `<blockquote>${esc(txt).replace(/\n+/g,'<br>')}</blockquote>`;
  const h=`${content}<p><a href="#note:${esc(src)}${pg?'/'+pg:''}">${esc(n?.title||'Not')}${pg?', s. '+pg:''}</a></p><p><br></p>`;
  if(!t.el.isConnected)return toast('Not kapatıldığı için eklenemedi.');
  t.append(h);if(!$('.et',t.el).value&&n?.title){$('.et',t.el).value=n.title+' notları';t.save()}toast('Nota eklendi')};
// ---- ayrıntılar: içindekiler, sayılar, bağlantılar
export function info(n,c){const t=plain(n.html),w=(t.match(/[\p{L}\d]+(?:['’][\p{L}]+)?/gu)||[]).length,H=c?$$('h1,h2,h3',c.ed).filter(h=>h.textContent.trim()):[],L=all('note').filter(x=>x.id!==n.id&&!x.lock&&(x.html||'').includes('#note:'+n.id)),R=all('task').filter(x=>x.note===n.id);
  const el=sheet('Ayrıntılar',`<p class="hint">${w} kelime, ${t.replace(/\s/g,'').length} harf, okuması yaklaşık ${Math.max(1,Math.round(w/200))} dk</p>${H.length?`<h4>İçindekiler</h4><div class="pick toc">${H.map((h,i)=>`<button data-h="${i}" class="t${h.tagName[1]}"><span>${esc(h.textContent)}</span></button>`).join('')}</div>`:''}${L.length?`<h4>Buna bağlanan notlar</h4><div class="pick">${L.map(x=>`<button data-l="${x.id}">${ic(icon(x))}<span>${esc(x.title||'Adsız not')}</span></button>`).join('')}</div>`:''}${R.length?`<h4>Hatırlatıcılar</h4><div class="pick">${R.map(x=>`<button data-r="${x.id}">${ic('bell')}<span>${esc(x.title)}<small>${x.date?rel(x.date):''}${x.time?' '+x.time:''}</small></span></button>`).join('')}</div>`:''}`);
  el.addEventListener('click',e=>{const h=e.target.closest('[data-h]'),l=e.target.closest('[data-l]'),r=e.target.closest('[data-r]');if(!h&&!l&&!r)return;el.close();if(h)setTimeout(()=>H[h.dataset.h].scrollIntoView({behavior:'smooth',block:'start'}),180);if(l)A.note({dataset:{id:l.dataset.l}});if(r)A.open({dataset:{id:r.dataset.r,k:'task',s:get(r.dataset.r).date}})})}
// ---- sürüm geçmişi
export async function versions(id){
  if(!await window.flushAll())return;
  const current=get(id);if(!current||current.lock)return;
  if(await addVer(id,1)===false)return toast('Geçerli sürüm saklanamadı. Depolama alanını kontrol et.');
  const L=(await getVers(id)).reverse();if(!L.length)return toast('Henüz eski sürüm yok');
  const el=sheet('Sürüm geçmişi',`<p class="hint">Eski sürümler yalnız bu cihazda tutulur. Geri yüklersen şimdiki hali de burada kalır.</p><div class="pick vers">${L.map((v,i)=>`<button data-i="${i}">${ic('history')}<span>${fmt(ds(new Date(v.at)),'k')} ${hm(v.at)}${i?'':' (şimdiki)'}<small>${esc(v.pages?`${v.pages.length} sayfa, ${v.pages.reduce((a,p)=>a+(p.o?.length||0),0)} çizim ve yazı`:plain(v.html).slice(0,90)||'Boş')}</small></span></button>`).join('')}</div>`);
  el.addEventListener('click',async e=>{const b=e.target.closest('[data-i]');if(!b)return;const v=L[b.dataset.i];const s=sheet(v.title||'Adsız',v.pages?'<canvas class="vpv"></canvas>':`<div class="ed vpv"></div>`,{foot:`<button class="btn" data-x>Kapat</button><button class="btn pri" data-ok>Bu sürümü geri yükle</button>`});if(v.pages)paint($('canvas',s),v.pages[0],700);else{const {clean}=await import('./util.js');$('.vpv',s).innerHTML=clean(v.html);$$('figure[data-tex]',s).forEach(showMath);$$('figure[data-board]',s).forEach(previewBoard);if(+b.dataset.i)compareVersions(s,v,current)}
    $('[data-ok]',s).onclick=async()=>{
      if(get(id)!==current||current.lock){
        s.close();el.close();return toast('Not değişti. Sürüm geçmişini yeniden aç.')
      }
      s.close();el.close();
      pages().find(p=>p._id===id)?._close();
      patch(id,{trash:null,title:v.title,...(v.pages?{pages:v.pages}:{html:v.html})});
      const saved=await window.flushAll();
      await A.note({dataset:{id}});
      toast(saved?'Sürüm geri yüklendi':'Sürüm açıldı ancak kaydedilemedi. Depolama alanını kontrol et.')
    }
  })
}
// ---- Word dosyası
async function figOf(e){if(e.dataset.note){const d=get(e.dataset.note);if(!d)return null;const c=await crop(d,1400);return{blob:await new Promise(r=>c.toBlob(r)),w:c.width/2.3,h:c.height/2.3}}
  const f=db[e.dataset.file];if(!f)return null;const b=await getBlob(e.dataset.file);if(!b)return{text:`[${f.name}]`};if(e.tagName!=='IMG'&&e.dataset.kind!=='image')return{text:`[${f.name}]`};
  try{const m=await createImageBitmap(b),p=parseFloat(e.style.width)||100,w=+e.getAttribute('width')||Math.min(m.width,600)*(/%$/.test(e.style.width)?p/100:1);const o={w,h:w*m.height/m.width};if(/png|jpeg|gif/.test(b.type))return{...o,blob:b};const c=document.createElement('canvas');c.width=m.width;c.height=m.height;c.getContext('2d').drawImage(m,0,0);return{...o,blob:await new Promise(r=>c.toBlob(r))}}catch{return{text:`[${f.name}]`}}}
export async function docxBlob(n){const b=n.docx&&await getBlob(n.docx);return writeDocx({html:n.html||'',title:n.title,src:b?await b.arrayBuffer():null,base:n.base||(n.paper?null:{f:'Arial',s:11}),fig:figOf})}
A._docx=async id=>{const n=get(id);toast('Word dosyası hazırlanıyor…');try{await A._save(await docxBlob(n),(n.title||'Not')+'.docx');hush()}catch(e){console.warn(e);toast('Word dosyası hazırlanamadı')}};
// ---- şablonlar
const L=t=>`<ul class="ch">${t.map(x=>`<li data-done="0">${x||'<br>'}</li>`).join('')}</ul>`,T=(h,...r)=>`<table><tbody><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(q=>`<tr>${q.map(x=>`<td>${x||'<br>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`,P='<p><br></p>';
const TM=[['Toplantı notu','calendar',()=>`<p><b>Tarih:</b> ${fmt(today(),'y')}</p><p><b>Katılanlar:</b> </p><h2>Gündem</h2><ul><li><br></li></ul><h2>Kararlar</h2><ul><li><br></li></ul><h2>Yapılacaklar</h2>${L(['',''])}`],
['Günlük','smile',()=>`<h2>${fmt(today(),'g')}</h2><h3>Bugün ne oldu?</h3>${P}<h3>İyi giden üç şey</h3><ol><li><br></li><li><br></li><li><br></li></ol><h3>Yarın için</h3>${P}`],
['Ders notu','notebook-pen',()=>`<p><b>Ders:</b> </p><p><b>Konu:</b> </p><h2>Notlar</h2>${P}<h2>Anlamadıklarım</h2><ul><li><br></li></ul><h2>Özet</h2><blockquote><br></blockquote>`],
['Haftalık plan','calendar-days',()=>T(['Gün','Yapılacak','Not'],...['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'].map(d=>[d,'','']))+P],
['Proje planı','list-checks',()=>`<h2>Amaç</h2>${P}<h2>Adımlar</h2>${T(['Adım','Sorumlu','Bitiş','Durum'],['','','',''],['','','',''],['','','',''])}<h2>Riskler</h2><ul><li><br></li></ul>`],
['Alışveriş listesi','list',()=>`<h3>Market</h3>${L(['Süt','Ekmek',''])}<h3>Diğer</h3>${L([''])}`],
['Gezi planı','map-pin',()=>`<p><b>Nereye:</b> </p><p><b>Tarihler:</b> </p><h2>Ulaşım</h2>${P}<h2>Konaklama</h2>${P}<h2>Çanta</h2>${L(['Kimlik','Şarj aleti',''])}`],
['Dilekçe','file-type',()=>`<p style="text-align:center"><b>[KURUM ADI] MÜDÜRLÜĞÜNE</b></p><p style="text-align:right">${fmt(today(),'y')}</p>${P}<p style="text-align:justify">Konuyu ve isteğini buraya yaz.</p><p style="text-align:justify">Gereğini saygılarımla arz ederim.</p>${P}<p style="text-align:right">Ad Soyad</p><p style="text-align:right">İmza</p>${P}<p><b>Adres:</b> </p><p><b>Telefon:</b> </p><p><b>Ekler:</b> </p>`,1],
['Özgeçmiş','file-type',()=>`<h1>Ad Soyad</h1><p>Telefon, e-posta, şehir</p><hr><h2>Deneyim</h2><p><b>Görev, Kurum</b></p><p>Başlangıç – Bitiş</p><ul><li><br></li></ul><h2>Eğitim</h2><p><b>Bölüm, Okul</b></p><h2>Beceriler</h2><ul><li><br></li></ul>`,1],
['Rapor','file-type',()=>`<h1>Rapor başlığı</h1><p>Hazırlayan: , ${fmt(today(),'y')}</p><h2>1. Giriş</h2>${P}<h2>2. Bulgular</h2>${T(['Başlık','Değer'],['',''],['',''])}<h2>3. Sonuç</h2>${P}`,1]];
A.tmpl=async()=>{const v=await choose('Şablondan başla',TM.map((t,i)=>({v:String(i),t:t[0],icon:t[1],d:t[3]?'Word belgesi':''})));if(v!=null){const t=TM[v];A.newnote({dataset:{kind:t[3]?'word':'text',title:t[3]?t[0]:`${t[0]} ${fmt(today(),'k')}`,html:t[2]()}})}};
