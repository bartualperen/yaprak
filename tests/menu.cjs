const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [320,360,1366]){
  const p=await b.newPage({viewport:{width,height:720},reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  await p.goto(process.argv[2]||'http://127.0.0.1:3000/');
  const edit=async()=>{await p.click('#nav .n-more');await p.click('.hb1 [data-a=tabset]')};
  await edit();
  for(const v of ['health','pay'])await p.locator('.tabPrefs label').filter({has:p.locator('[name=t_'+v+']')}).click();
  await p.click('.tabPrefs footer [data-x]');
  await p.reload();await p.waitForSelector('#nav .n-health');
  assert.equal(await p.locator('#nav [data-v]').count(),6);
  if(width<820){
   const drag=async(from,to)=>{
    const a=await p.locator('#nav .n-'+from).boundingBox(),b=await p.locator('#nav .n-'+to).boundingBox();
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:7});await p.mouse.up();
    assert.equal(await p.getAttribute('body','data-view'),to);
    assert.equal(await p.locator('#nav.dragging').count(),0)
   };
   await drag('more','notes');await drag('notes','pay')
  }
  for(const v of ['health','pay']){
   await p.click('#nav .n-'+v);assert.equal(await p.getAttribute('body','data-view'),v);
  }
  await edit();await p.click('.tabPrefs [data-reset]');await p.click('.tabPrefs footer [data-x]');
  assert.equal(await p.locator('#nav [data-v]').count(),4);
  assert(await p.isVisible('.tls [data-v=health]'));
  await p.close();console.log('Menu OK',width)
 }
 }finally{await b.close()}
})()
