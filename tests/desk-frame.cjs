const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME});
try{
 const p=await b.newPage({reducedMotion:'reduce',viewport:{width:1440,height:800}});const errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:3000/');
 await p.waitForFunction(()=>window.yaprakReady);
 await p.evaluate(async()=>{
  window.ui=await import('./js/ui.js');
  const {put,setConf}=await import('./js/store.js');
  const folder=put({type:'folder',name:'Ders notları'});
  put({type:'note',kind:'text',folder:folder.id,title:'Uzun bir başlık içeren örnek çalışma notu'});
  ui.S.nf=folder.id;setConf('tabs',['cal','notes','health','focus','pay']);
  await document.fonts.ready
 });
 for(const width of [320,390,820,1024,1100,1180,1280,1440,1920]){
  await p.setViewportSize({width,height:780});
  await p.waitForTimeout(140);
  const result=await p.evaluate(width=>{
   const problems=[];
   const $=q=>document.querySelector(q),visible=q=>!!$(q)?.getClientRects().length;
   for(const v of ['today','cal','tasks','notes','pay','exp','health','habit','diary','docs','files','codes','travel','focus','more','rules','trash']){
    if(v==='today')ui.A.showToday();else ui.A.go({dataset:{v}});
    if(visible('#trail')!==(width>=820))problems.push([v,'title']);
    if(visible('#nav>.nav2')!==(width>=1100&&v==='notes'))problems.push([v,'tree']);
    if(document.querySelectorAll('#nav [aria-current=page]').length!==1)problems.push([v,'highlight']);
    if(width>=820&&Math.abs($('#main').getBoundingClientRect().left-$('#trail').getBoundingClientRect().left)>1)problems.push([v,'edge']);
    if(width>=1100&&$('.brand b').getBoundingClientRect().right>$('.brand span').getBoundingClientRect().left)problems.push([v,'brand']);
    for(const e of document.querySelectorAll('#main,#trail,.lifeCards,.walletOpen,.lifeCards>button')){
     if(e.clientWidth+3<e.scrollWidth)problems.push([v,e.id||e.className,e.clientWidth,e.scrollWidth])
    }
   }
   return problems
  },width);
  if(result.length)errors.push({width,result});
 }
 assert.deepEqual(errors,[]);console.log('153 frame checks passed')
}finally{await b.close()}
})()
