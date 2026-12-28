// Serve the same auxiliary pages as Electron with a minimal preload stand-in.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const ctx=await b.newContext(),base='http://127.0.0.1:3000/',errors=[];
  await ctx.route(/\/_((mini|timer|quick|popup)\.(html|js))$/,route=>
   route.fulfill({path:path.join(__dirname,'../windows',new URL(route.request().url()).pathname.slice(2))}));
  await ctx.addInitScript(()=>{
   const noop=()=>{};
   window.Mini={ready:noop,size:noop,on:f=>f({T:'2026-12-28',first:1,m:{},r:[],t:[],p:[]})};
   window.Pop={ready:noop,size:noop,on:f=>f([{id:'a',title:'Kitap',k:'task',style:'light'}])};
   window.Quick={ready:noop,onShow:noop};
   window.Timer={on:f=>f({title:'Ders',remaining:'25:00'})}
  });
  const main=await ctx.newPage();
  await main.goto(base);
  await main.waitForFunction(()=>window.yaprakReady);
  const palette=async tone=>main.evaluate(tone=>localStorage.setItem('yaprak:look',JSON.stringify({style:'mist',tone})),tone);
  await palette('sky');
  for(const [name,sel] of Object.entries({timer:'body',quick:'form',mini:'#w .c',popup:'#l .c'})){
   const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(4000);await p.goto(base+'_'+name+'.html');
   const bg=()=>p.locator(sel).evaluate(el=>getComputedStyle(el).backgroundImage);
   const before=await bg();assert.match(before,/gradient/);
   await palette('sage');await p.waitForSelector('html[data-tone=sage]');
   assert.notEqual(before,await bg());await p.close();await palette('sky');
   console.log(name,'OK')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})();
