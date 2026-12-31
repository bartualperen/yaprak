const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce',colorScheme:'dark'});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(process.argv[2]||'http://127.0.0.1:3000/');
 await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{
   window.ui=await import('./js/ui.js');
   window.st=await import('./js/store.js');
   const {today,dow,addM}=await import('./js/util.js'),date=today();
   st.setConf('butce',10000);
   st.setConf('dersHol',false);
   st.put({id:'lesson',type:'lesson',title:'Akışkanlar Mekaniği',slots:[{d:dow(date),s:'10:00',e:'12:00'}]});
   st.put({id:'book',type:'folder',lesson:'lesson',name:'Akışkanlar Mekaniği'});
   st.put({id:'lessonNote',type:'note',folder:'book',title:'Örnekler',kind:'text',html:'<p>Örnek 15</p>'});
   st.put({type:'med',date,title:'D vitamini',times:['09:00'],dose:'1 damla'});
   st.put({type:'task',date,title:'Kütüphaneye uğra',time:'14:00'});
   st.put({type:'study',date,title:'Sınav hazırlığı',time:'16:00',min:45});
   // If today is the 31st, last month may only have 30 days.
   const firstBill=addM(date,-1),nextBill=addM(firstBill,1);
   st.put({type:'pay',date:firstBill,rep:{f:'m',i:1},amount:100,amounts:{[nextBill]:150},title:'İnternet',kind:'sub'});
   ui.render();
 });
 assert.equal(await p.locator('#nav [data-v]').count(),4);
 await p.click('[data-a=today]');
 await p.waitForSelector('.daily');
 await p.waitForTimeout(180);
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
 await p.click('.daily [data-a=med]');
 await p.waitForFunction(()=>document.querySelector('progress')?.value===1);
 await p.click('.moneyReport summary');
 assert.match(await p.locator('.moneyReport').innerText(),/Fiyat artışları/);
 await p.click('[data-a=lessonRead]');
 await p.waitForSelector('.study-bar');
 await p.evaluate(()=>window.onBack());
 await p.click('#nav .n-notes');
 await p.evaluate(()=>ui.A.privateNotes()&&true);
 for(let i=0;i<2;i++){
   for(const digit of '2456')await p.click('.pnk [data-n="'+digit+'"]');
   await p.click('.gz [data-ok]');
 }
 await p.click('[data-private]');
 await p.fill('[name=body]','Gizli deneme');
 await p.click('[data-save]');
 await p.waitForSelector('.privateList .li');
 assert.equal(await p.evaluate(()=>JSON.stringify(st.db).includes('Gizli deneme')),false);
 await p.click('[data-a=dialock]');
 await p.waitForSelector('.gz',{state:'detached'});
 await p.evaluate(()=>ui.A.privateNotes()&&true);
 for(const digit of '2456')await p.click('.pnk [data-n="'+digit+'"]');
 await p.click('.gz [data-ok]');
 await p.waitForSelector('.privateList .li');
 assert.equal(await p.locator('.privateList .li').innerText(),'Gizli deneme');
 await p.click('.privateList .li');
 await p.fill('[name=body]','Son değişiklik');
 await p.evaluate(()=>window.onBack());
 assert.equal(await p.evaluate(()=>window.flushAll()),true);
 await p.reload();
 await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{const {A}=await import('./js/ui.js');A.privateNotes()});
 for(const digit of '2456')await p.click('.pnk [data-n="'+digit+'"]');
 await p.click('.gz [data-ok]');
 await p.waitForSelector('.privateList .li');
 assert.equal(await p.locator('.privateList .li').innerText(),'Son değişiklik');
 assert.deepEqual(errors,[]);
 console.log('Today, course, report and private notes OK');
 }finally{await browser.close()}
})()
