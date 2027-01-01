// 3.5 düzeltmeleri: okunur birincil düğmeler, ay görünümünde ders yok, yaprak altı taşmıyor, eksik tutarlı kart
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [360,1300]){
   const p=await browser.newPage({viewport:{width,height:800}}),errors=[];
   p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:3000/');await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    const st=await import('./js/store.js'),{today,dow}=await import('./js/util.js'),{S,A}=await import('./js/ui.js');
    window.S=S;window.A=A;const d=today();
    st.put({type:'lesson',title:'Analiz',slots:[{d:dow(d),s:'10:00',e:'11:00'}]});
    st.put({type:'med',title:'D vitamini',times:['09:00'],date:d});
    st.put({type:'meal',date:d,title:'Yoğurt',q:'1 kase',slot:'k',n:1,k:120,p:7,f:4,c:14});
    st.put({type:'pay',title:'Kart',date:d,amount:null,cur:'TRY'});st.put({type:'pay',title:'Kira',date:d,amount:100,cur:'TRY'});
    S.ht='bugun';A.go({dataset:{v:'health'}})
   });
   const same=await p.locator('.doseCell .pri').evaluate(b=>getComputedStyle(b).backgroundColor===getComputedStyle(b.closest('.hc1')).backgroundColor||/^rgb\(2[45]/.test(getComputedStyle(b).backgroundColor));
   assert.equal(same,false);
   await p.evaluate(()=>A.go({dataset:{v:'cal'}}));
   assert.doesNotMatch(await p.innerText('.mg'),/Analiz/);
   if(width>820)assert.ok(await p.locator('.leaf .lf').first().evaluate(e=>e.lastElementChild.getBoundingClientRect().right<=e.getBoundingClientRect().right+1));
   await p.evaluate(()=>A.showToday());
   const card=await p.innerText('.lifeTile.mint');
   assert.match(card,/Bu ay gider/);assert.match(card,/100/);assert.match(card,/1 kaydın tutarı/);
   assert.deepEqual(errors,[]);await p.close()
  }
  console.log('Polish OK')
 }finally{await browser.close()}
})();
