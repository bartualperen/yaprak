const t=document.getElementById('t'),p=document.getElementById('p'),B=[...document.querySelectorAll('[data-k]')],H=p.textContent;let k='',cur='',n=0,busy=0;
const mark=x=>{cur=x;B.forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===x))};
async function up(){const i=++n;if(!t.value.trim()){p.textContent=H;mark(k);return}const r=await Quick.ask(t.value,false,k);if(i!==n||!r)return;p.textContent=[r.title||'Başlık yaz',r.when].filter(Boolean).join(' · ');mark(r.k)}
const reset=()=>{t.value='';k='';p.textContent=H;mark('');t.focus()};
t.oninput=up;B.forEach(b=>b.onclick=()=>{k=b.dataset.k;t.focus();up()});
document.onkeydown=e=>{if(e.key==='Escape'){reset();Quick.hide()}if(e.key==='Tab'){e.preventDefault();const L=['task','event','note'];k=L[(L.indexOf(cur)+1)%3];up()}};
document.querySelector('form').onsubmit=async e=>{e.preventDefault();if(busy||!t.value.trim())return;busy=1;const r=await Quick.ask(t.value,true,k);busy=0;if(!r||!r.title){p.textContent=r?'Başlık yaz':'Yaprak hazır değil, birazdan dene';return}p.textContent='Eklendi · '+[r.title,r.when].filter(Boolean).join(' · ');t.value='';setTimeout(()=>{reset();Quick.hide()},700)};
Quick.onShow(()=>reset());document.fonts.ready.then(()=>{Quick.ready();t.focus()});

document.addEventListener('paste',async e=>{
 const image=[...e.clipboardData.files].find(f=>f.type==='image/png');
 if(!image)return;
 e.preventDefault();
 if(busy)return;
 if(image.size>12000000){p.textContent='Görsel 12 MB sınırını aşıyor';return}
 busy=1;
 try{
  if(await Quick.picture(await image.arrayBuffer(),t.value)){reset();Quick.hide()}
  else p.textContent='Görsel aktarılamadı'
 }finally{busy=0}
});
