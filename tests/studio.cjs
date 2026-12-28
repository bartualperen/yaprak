const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
 for(const width of [1366,360]){
 const p=await browser.newPage({viewport:{width,height:820},colorScheme:width>600?'light':'dark',reducedMotion:'reduce'});
 p.setDefaultTimeout(5500);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.goto('http://127.0.0.1:3000/');
 const ready=async()=>{
  await p.waitForFunction(()=>window.yaprakReady);
  await p.evaluate(async()=>{window.st=await import('./js/store.js');window.ui=await import('./js/ui.js')})
 };
 await ready();
 await p.evaluate(()=>{
  const folders=['Akışkanlar Mekaniği','Termodinamik','Matematik','Proje günlüğü'];
  const notes=['Bernoulli denklemi','Isı transferi','Diferansiyel denklemler','Haftalık plan'];
  const content=['Sürtünmesiz akışta enerji korunur. Basınç ile hız arasındaki ilişkiyi incele.','İletim ve taşınım için sınır koşulları. Isı kaybının hesaplanması.','Birinci dereceden lineer denklemler ve başlangıç değerleri.','Çizimleri tamamla, tasarım raporunu kontrol et.'];
  folders.forEach((name,i)=>{
   st.put({id:'f'+i,type:'folder',name,color:['#569ed7','#d29c61','#62a993','#ac92d6'][i]});
   st.put({id:'n'+i,type:'note',kind:'text',title:notes[i],folder:'f'+i,html:'<p>'+content[i]+'</p><p>Örnekler</p>'})
  });
  ui.A.go({dataset:{v:'notes'}})
 });
 await p.waitForSelector('.folio');
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(220);
 await p.screenshot({path:'/tmp/studio'+width+'.png'});
 assert(await p.evaluate(()=>document.querySelector('.library main').scrollWidth<=document.querySelector('.library main').clientWidth+1));
 if(width>800){await p.click('.foldLibrary');await p.waitForSelector('.library.folded');await p.click('.foldLibrary')}
 await p.click('.folio[data-f=f0]');await p.click('.nc [data-id=n0]');
 const item=async text=>p.getByRole('menuitem',{name:text,exact:true}).click();
 await p.click('[data-em]');await item('Blokları sırala');await p.click('.blocks button[data-step="1"]:enabled');await p.click('.ov [data-ok]');
 assert.equal(await p.locator('.tn .ed p').first().innerText(),'Örnekler');
 await p.click('[data-em]');await item('Paragrafa odaklan');await p.click('.endFocus');
 await p.click('.ed p:last-child');await p.click('[data-mode=file]');await item('Matematik formülü');
 await p.fill('[name=formula]',String.raw`p + \frac{1}{2}\rho v^2 + \rho g h = C`);
 await p.click('.ov [data-ok]');await p.waitForSelector('.ed .katex');
 await p.click('[data-mode=file]');await item('Beyaz tahta');await p.click('[data-tool=arrow]');
 const box=await p.locator('.boardSheet canvas').boundingBox();
 await p.mouse.move(box.x+20,box.y+30);await p.mouse.down();await p.mouse.move(box.x+170,box.y+110);await p.mouse.up();
 await p.click('.boardSheet [data-ok]');await p.waitForSelector('figure[data-board] canvas');
 await p.click('[data-e=close]');await p.evaluate(()=>window.flushAll());await p.reload();await ready();
 await p.evaluate(()=>ui.A.note({dataset:{id:'n0'}}));await p.waitForSelector('.ed .katex');
 assert.equal(await p.evaluate(()=>JSON.parse(document.querySelector('[data-board]').dataset.board)[0].type),'arrow');
 assert(!await p.evaluate(()=>st.get('n0').html.includes('katex')));
 await p.click('[data-e=close]');await p.click('[data-a=noteExtras]');
 const choosing=p.waitForEvent('filechooser');await item('Markdown aç (.md)');
 await (await choosing).setFiles({name:'Ders.md',mimeType:'text/markdown',buffer:Buffer.from('# Merhaba\n\n**Ders**')});
 await p.waitForSelector('.tn .ed strong');
 const exported=await p.evaluate(async()=>{
  let result;ui.A._save=async b=>result=await b.text();
  await (await import('./js/writing.js')).exportMarkdown(st.all('note').find(n=>n.title==='Ders'));
  return result
 });
 assert.match(exported,/\*\*Ders\*\*/);
 await p.click('[data-e=close]');
 await p.evaluate(async()=>{
  await window.flushAll();
  st.put({id:'history19',type:'note',kind:'text',title:'Tarih',html:'<p>Önce</p>'});
  await st.addVer('history19',1);
  st.patch('history19',{html:'<p>Sonra</p>'});
  await (await import('./js/side.js')).versions('history19')
 });
 await p.click('.vers [data-i="1"]');
 await p.waitForSelector('.changes del');
 assert.match(await p.innerText('.changes ins'),/Sonra/);
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 await p.route('https://api.github.com/repos/bartualperen/yaprak/releases/latest',r=>r.fulfill({json:{tag_name:'v1.11.1'}}));
 await p.evaluate(()=>ui.A.about());
 await p.click('[data-a=releaseCheck]');
 await p.waitForFunction(()=>document.querySelector('[data-release]').innerText.includes('Yeni sürüm var'));
 assert.deepEqual(errors,[]);console.log(width,'studio OK');await p.close()
 }
 }finally{await browser.close()}
})();
