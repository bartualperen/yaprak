const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [320,1366]){
  const p=await browser.newPage({viewport:{width,height:780},colorScheme:'dark',reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto('http://127.0.0.1:3000/');
  const ready=async()=>{
   await p.waitForFunction(()=>window.yaprakReady);
   await p.evaluate(async()=>{
    window.st=await import('./js/store.js');window.ui=await import('./js/ui.js');
    window.fin=await import('./js/finance.js');
    ui.S.em='2028-01-01';ui.A.go({dataset:{v:'exp'}})
   })
  };
  await ready();await p.click('.cashEntry button');await p.click('[data-income=""]');
  await p.fill('.ov [name=title]','Burs');await p.fill('.ov [name=amount]','1.000,50');
  await p.fill('.ov [name=date]','2028-01-31');
  await p.locator('[name=monthly]').evaluate(x=>x.click());
  await p.fill('[name=until]','2028-02-29');await p.click('.ov [data-ok]');
  await p.waitForTimeout(400);await p.reload();await ready();
  const data=await p.evaluate(()=>{
   const pay={type:'pay',date:'2028-01-31',rep:{f:'m',i:1,count:3},title:'Tablet',amount:100,kind:'loan',cur:'TRY'};
   st.put({...pay});st.put({...pay,kind:'sub',title:'Müzik',stop:'2028-02-01'});
   st.put({...pay,kind:'card',inExpenses:true,title:'Kart'});
   st.put({...pay,kind:'bill',paid:{'2028-02-29':80}});
   st.put({type:'exp',amount:20.5,date:'2028-02-08',cur:'TRY'});
   return [fin.forecast('2028-01-01').out,fin.forecast('2028-02-01').net,fin.forecast('2028-03-01').income,fin.dayIncome('2028-02-29')]
  });
  assert.deepEqual(data.slice(0,3),[30000,80000,0]);assert.match(data[3],/Burs/);
  await p.evaluate(async()=>{window.report=await import('./js/rapor.js')});
  assert.equal(await p.evaluate(()=>report.payRows('2028-01-01').length),4);
  assert.equal(await p.evaluate(()=>report.payRows('2028-02-01').find(x=>x.ok).am),80);
  await p.click('.cashEntry button');await p.click('.cash [data-step="1"]');
  assert.match(await p.innerText('.cash'),/2\/3 taksit/);
  assert.equal(await p.locator('.cash').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
  await p.click('[data-payment]');await p.waitForSelector('[name=inExpenses]',{state:'attached'});
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>{
   st.put({type:'exp',amount:200,date:'2028-02-15',cur:'USD'});return fin.forecast('2028-02-01').missing
  }),1);
  assert.deepEqual(errors,[]);console.log(width,'finance OK');await p.close()
 }
 }finally{await browser.close()}
})();
