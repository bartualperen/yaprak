// Keep the last three successful local snapshots in the existing version store.
import {$,today,esc,fmt} from './util.js';
import {A,sheet,sw,ask,toast} from './ui.js';
import {conf,setConf,db,version,localHistory,saveHistory} from './store.js';

const limit=48*1024*1024;
let running;
export function snapshots(make,restore){
 async function capture(auto=false){
  if(running)return running;
  running=(async()=>{
   const old=await localHistory();
   if(auto&&(!conf('autoHistory')||old[0]?.day===today()||!Object.keys(db).length))return;
   if(Object.values(db).reduce((s,r)=>s+(r.type==='file'&&!r.gone?Number(r.size)||0:0),0)>limit*.75)
    throw Error('Dosyalar büyük. Yedek al ile dışarı kaydet.');
   const before=version;
   const data=await make();
   if(data.size>limit)throw Error('48 MB üzerinde. Yedek al ile dışarı kaydet.');
   if(before!==version)throw Error('Kayıtlar değişti. Tekrar dene.');
   if(auto&&!conf('autoHistory'))return;
   await saveHistory([{at:Date.now(),day:today(),data},...old.slice(0,2)]);
   setConf('historyError','')
  })().finally(()=>{running=null});
  return running
 }
 function schedule(){
  if(!conf('autoHistory')||document.hidden||running||$('.page,.ov'))return;
  capture(true).catch(e=>setConf('historyError',e.message))
 }
 setTimeout(schedule,15000);
 setInterval(schedule,15*60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(schedule,5000)});
 A.historyLocal=async()=>{
  const box=sheet('Yedek geçmişi',`${sw('autoHistory',conf('autoHistory',false),'Günlük yerel yedek','Uygulama açıkken günde bir kez')}
   <p class="hint">Son üç yedek bu cihazda saklanır. Uygulama silinirse yedekler de silinebilir. Önemli dosyalarını dışarı kaydet.</p>
   <button class="btn pri" data-capture>Şimdi yedekle</button>
   <div class="snapshotList" aria-live="polite"></div>
   <p class="hint">Yerel sınır yedek başına 48 MB. Birleştirme, daha yeni kayıtların üzerine yazmaz.</p>`,{cls:'small'});
  const list=$('.snapshotList',box),create=$('[data-capture]',box);
  let rows=[];
  const draw=async()=>{
   rows=await localHistory();
   list.innerHTML=(conf('historyError')?'<p>'+esc(conf('historyError'))+'</p>':'')+(rows.map(({at,day,data},i)=>
    `<section><b>${fmt(day,'g')} · ${new Date(at).toLocaleTimeString('tr-TR')}</b><small>${Math.ceil(data.size/1024)} KB</small>
    <div><button class="btn sm" data-export="${i}">Dışa aktar</button><button class="btn sm" data-merge="${i}">Birleştir</button><button class="btn sm danger" data-delete="${i}">Sil</button></div></section>`).join('')||'<p>Henüz yerel yedek yok.</p>')
  };
  const fail=e=>{toast(e.message||'Yerel yedek işlemi tamamlanamadı.')};
  $('[name=autoHistory]',box).onchange=e=>{
   if(!setConf('autoHistory',e.target.checked))e.target.checked=!e.target.checked;
   else if(e.target.checked)capture(true).then(draw).catch(fail)
  };
  create.onclick=async()=>{
   create.disabled=true;
   try{await capture();await draw()}catch(e){fail(e)}finally{create.disabled=false}
  };
  list.onclick=async e=>{
   const k=e.target.closest('button')?.dataset;if(!k)return;
   const item=rows[k.export??k.merge??k.delete];if(!item)return;
   try{
    if(k.export!=null)await A._save(item.data,`Yaprak-${item.day}-${item.at}.json`);
    if(k.merge!=null&&await ask('Yedeği birleştir','Eksik kayıtlar eklenir. Daha yeni kayıtlar korunur.','Birleştir'))await restore(await item.data.text());
    if(k.delete!=null&&await ask('Yerel yedeği sil','Bu kopya kalıcı olarak silinecek.','Sil',true)){
     if(running)await running;
     await saveHistory((await localHistory()).filter(row=>row.at!==item.at));await draw()
    }
   }catch(e){fail(e)}
  };
  await draw().catch(fail)
 }
}
