const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  for(const width of [360,1366]){
   const p=await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce',hasTouch:width<820});
   p.setDefaultTimeout(10000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:3000');await p.waitForFunction(()=>window.yaprakReady);
   const result=await p.evaluate(async()=>{
    window.ui=await import('./js/ui.js');window.st=await import('./js/store.js');
    const {today,addD,dow}=await import('./js/util.js');
    const {available,freeBlocks}=await import('./js/availability.js');
    window.date=addD(today(),7);
    st.setConf('dersHol',false);st.setConf('dersCal',false);
    st.put({type:'cal',title:'Gizli',hidden:1,id:'hidden'});
    const event=(start,stop,props={})=>st.put({type:'event',date,end:date,title:'Toplantı',start,stop,...props});
    event('20:00','08:30',{date:addD(date,-1)});
    event('08:45','09:30',{cal:'hidden'});event('09:15','09:58');
    st.put({type:'lesson',slots:[{d:dow(date),s:'10:15',e:'11:00'}],title:'Analiz'});
    st.put({type:'med',title:'Vitamin',date,until:date,times:['11:30']});
    st.put({type:'task',title:'Soru',date,time:'12:35'});
    st.put({type:'task',title:'Ödev',date,time:'13:00',done:1});
    st.put({type:'study',title:'Hazırlık',date,time:'14:00',min:50});
    st.put({type:'exam',title:'Sınav',date,time:'15:00'});
    st.put({type:'ext',title:'Dışarıdan',hidden:1,items:[{d:date,s:'16:30',f:'18:00',t:'Kulüp'}]});
    event('20:00','22:00',{date:addD(date,1),end:addD(date,1),allDay:1});
    Object.assign(ui.S,{view:'cal',calv:'month',cur:date,sel:date});ui.render();
    return [available(date,45,'day'),available(date,25,'am'),available(addD(date,1),15,'day'),
     freeBlocks([[20,90],[40,50],[110,155],[145,165]],0,160,20)]
   });
   assert.deepEqual(result,[[[695,755],[770,840],[1080,1320]],[[660,690],[695,720]],[],[[0,20],[90,110]]]);
   await p.click('.dh [data-a=freeTime]');await p.waitForSelector('.slotChoices');
   const field='.slotStart input';
   assert.equal(await p.inputValue(field),'11:35');
   await p.fill(field,'14:10');await p.click('[data-event]');
   assert.equal(await p.locator('.slotSheet').count(),1);
   await p.click('[data-slot="770"]');await p.click('[data-event]');
   await p.fill('#qtext','Serbest okuma');await p.click('.quick [data-add]');
   assert.deepEqual(await p.evaluate(()=>{const r=st.all('event').find(r=>r.title==='Serbest okuma');return [r.start,r.stop,r.date===date]}),['12:50','13:35',true]);
   await p.evaluate(()=>ui.A.freeTime({dataset:{d:date}}));
   await p.selectOption('.slotSheet [name=period]','pm');
   await p.selectOption('.slotSheet [name=duration]','30');
   await p.click('.slotSheet [data-study]');await p.fill('.ov [name=title]','Konu tekrarı');
   await p.click('.ov [data-ok]');
   assert.deepEqual(await p.evaluate(()=>{const r=st.all('study').find(r=>r.title==='Konu tekrarı');return [r.time,r.min,r.date===date]}),['12:00',30,true]);
   await p.evaluate(()=>ui.A.freeTime({dataset:{d:date}}));
   await p.click('.slotDate [data-step="1"]');
   assert(await p.isDisabled('.slotSheet [data-study]'));
   await p.click('.slotSheet [data-next]');await p.waitForSelector('.slotStart');
   assert.deepEqual(errors,[]);console.log(width,'schedule boundaries, conflicts, creation and next free date OK');
   await p.close()
  }
 }finally{await browser.close()}
})();
