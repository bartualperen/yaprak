'use strict';
const {app,BrowserWindow,protocol,ipcMain,Tray,Menu,nativeImage,nativeTheme,shell,screen,session,globalShortcut,powerMonitor,dialog}=require('electron');
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),{pathToFileURL}=require('url'),{net}=require('electron');
const TEST=process.env.YAPRAK_TEST;if(TEST)app.setPath('userData',TEST);
if(!app.requestSingleInstanceLock()){app.quit();return}
const WEB=app.isPackaged?path.join(__dirname,'web'):path.join(__dirname,'..','web'),ICON=path.join(__dirname,'icon.png');
const ud=n=>path.join(app.getPath('userData'),n);
const load=(n,d)=>{try{return JSON.parse(fs.readFileSync(ud(n),'utf8'))}catch{return d}};
const save=(n,o)=>{try{fs.writeFileSync(ud(n+'.tmp'),JSON.stringify(o));fs.renameSync(ud(n+'.tmp'),ud(n))}catch(e){console.error(e)}};
let win,tray,pop,quitting=false,ready=false,lines=[],st;const waiting=[];
app.setName('Yaprak');app.setAppUserModelId('app.yaprak');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,codeCache:true}}]);
const YENI={etkinlik:{go:'new',k:'event'},hatirlatici:{go:'new',k:'task'},not:{go:'note',k:'text'}},yeni=a=>YENI[(a.find(x=>x.startsWith('--yeni='))||'').slice(7)];
// ---- diskten açılan dosyalar: yalnız kullanıcının açtığı yolun üzerine yazılabilir
const DOC=/\.(pdf|docx|xlsx?|xlsm|ods|csv|tsv|pptx|odt|ott|fodt|rtf|epub|txt|md|log|json|xml|ya?ml|ini|cfg|html?|css|js|mjs|ts|py|java|c|h|cpp|cs|php|sql|sh|bat|ps1|zip|ics|png|jpe?g|webp|bmp)$/i,opened=new Set();
const docs=(a,cwd)=>a.slice(1).filter(x=>!x.startsWith('-')&&DOC.test(x)).map(x=>path.resolve(cwd||'.',x)).filter(f=>{try{return fs.statSync(f).isFile()}catch{return false}}).slice(0,5);
async function openDoc(f){try{const s=await fs.promises.stat(f);if(s.size>3e8)return send('file',{err:'Dosya çok büyük (300 MB üstü)'});const b=await fs.promises.readFile(f);opened.add(f);st.acik=[...new Set([f,...(st.acik||[])])].slice(0,400);save('durum.json',st);send('file',{path:f,name:path.basename(f),buf:b,m:s.mtimeMs})}catch(e){send('file',{err:'Dosya okunamadı'})}}
app.on('second-instance',(e,argv,cwd)=>{if(argv.includes('--gizli'))return;const D=docs(argv,cwd);show(yeni(argv));D.forEach(openDoc)});
let savingExit=false;
app.on('before-quit',e=>{
  if(quitting||!ready||!win||win.isDestroyed()||win.webContents.isCrashed())return;
  e.preventDefault();
  if(savingExit)return;
  savingExit=true;
  win.webContents.executeJavaScript('window.flushAll ? window.flushAll() : true').catch(()=>false).then(ok=>{
    savingExit=false;
    if(!ok&&dialog.showMessageBoxSync(win,{type:'warning',message:'Son değişiklikler kaydedilemedi.',buttons:['Uygulamaya dön','Yine de çık'],cancelId:0})===0){show();return}
    quitting=true;app.quit()
  })
});app.on('window-all-closed',()=>{});
const MIME={wasm:'application/wasm',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',woff2:'font/woff2',png:'image/png',webp:'image/webp',svg:'image/svg+xml'};
const CSP="default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self' data: blob:; connect-src 'self' blob: data: https://open.er-api.com https://world.openfoodfacts.org; object-src 'none'; base-uri 'none'; frame-src 'self' blob:; form-action 'none'";
function serveFile(req){const u=new URL(req.url);if(u.host!=='yaprak')return new Response('',{status:404});let p=decodeURIComponent(u.pathname);if(p==='/')p='/index.html';const pp=/^\/_(popup|mini|quick|timer)\.(html|js)$/.test(p),root=pp?__dirname:WEB,f=path.join(root,pp?p.replace('/_',''):p);if(!f.startsWith(root+path.sep))return new Response('',{status:403});
  try{return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f).slice(1)]||'application/octet-stream','content-security-policy':CSP,'x-content-type-options':'nosniff'}})}catch{return new Response('',{status:404})}}
const lock=w=>{w.webContents.setWindowOpenHandler(({url})=>{ext(url);return{action:'deny'}});w.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith('app://yaprak/')){e.preventDefault();ext(u)}})};
const ext=u=>{if(/^(https?:|mailto:|tel:)/i.test(u))shell.openExternal(u)};
const pref={preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false,backgroundThrottling:false};
function createWin(hidden){const b=st.bounds,ok=b&&screen.getAllDisplays().some(d=>b.x<d.bounds.x+d.bounds.width-80&&b.x+b.width>d.bounds.x+80&&b.y>=d.bounds.y-10&&b.y<d.bounds.y+d.bounds.height-80);
  win=new BrowserWindow({width:1380,height:880,...(ok?b:{}),minWidth:420,minHeight:560,show:false,title:'Yaprak',icon:ICON,backgroundColor:nativeTheme.shouldUseDarkColors?'#16181d':'#ffffff',autoHideMenuBar:true,webPreferences:pref});lock(win);
  win.webContents.on('console-message',e=>{if(TEST||e.level==='error')console.log('[web]',e.level,e.message)});
  win.loadURL('app://yaprak/');win.once('ready-to-show',()=>{if(!hidden){if(st.max)win.maximize();win.show()}});
  win.on('close',e=>{keep();if(!quitting){e.preventDefault();win.webContents.executeJavaScript('window.flushAll&&flushAll()').catch(()=>{});win.hide();if(!st.told&&process.platform==='win32'){st.told=1;save('durum.json',st);tray.displayBalloon({title:'Yaprak arka planda',content:'Hatırlatmalar gelsin diye saatin yanında çalışmaya devam ediyor. Kapatmak için simgeye sağ tıkla.',iconType:'info'})}}});
  win.webContents.on('render-process-gone',()=>{ready=false;win.reload()})}
const keep=()=>{if(!win.isMinimized()){st.max=win.isMaximized();if(!st.max)st.bounds=win.getBounds()}save('durum.json',st)};
function show(route){if(win.isMinimized())win.restore();if(!win.isVisible()&&st.max)win.maximize();win.show();win.focus();if(route)send('route',route)}
const send=(ch,...a)=>{if(ready)win.webContents.send(ch,...a);else waiting.push([ch,...a])};
function menu(){if(!tray)return;const now=new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'});tray.setToolTip('Yaprak · '+now);
  tray.setContextMenu(Menu.buildFromTemplate([{label:now,enabled:false},...(lines.length?lines.map(l=>({label:l.length>60?l.slice(0,59)+'…':l,click:()=>show()})):[{label:'Bugün boş',enabled:false}]),{type:'separator'},{label:'Hızlı ekle',click:quick},{label:'Yeni etkinlik',click:()=>show({go:'new',k:'event'})},{label:'Yeni hatırlatıcı',click:()=>show({go:'new',k:'task'})},{label:'Yeni not',click:()=>show({go:'note',k:'text'})},{type:'separator'},{label:'Yaprak’ı aç',click:()=>show()},{label:'Çık (hatırlatmalar durur)',click:()=>app.quit()}]))}
// ---- hatırlatmalar: liste diskte durur, geçmişte kalan 12 saate kadar açılışta gösterilir
let L=[],snz=[],fired;const cards=new Map();
function schedule(n){if(!Array.isArray(n))return;const now=Date.now(),ids=new Set(n.map(x=>x.id));L=[...n,...L.filter(x=>x.at<=now&&!ids.has(x.id)&&!fired[x.id+x.at])];save('uyarilar.json',L);tick()}
function tick(){const now=Date.now();let ch=0;for(const x of L){const k=x.id+x.at;if(x.at<=now&&!fired[k]){fired[k]=now;ch=1;if(now-x.at<432e5)alertCard(x)}}const d=snz.filter(x=>x.at<=now);if(d.length){snz=snz.filter(x=>x.at>now);save('ertele.json',snz);d.forEach(alertCard)}
  if(ch){for(const k in fired)if(now-fired[k]>2592e5)delete fired[k];save('calindi.json',fired)}const g=new Date().toDateString();if(g!==tick.g){tick.g=g;menu();backup()}}
function alertCard(x){cards.set(x.id,x);if(!pop||pop.isDestroyed()){pop=new BrowserWindow({width:392,height:10,show:false,frame:false,transparent:true,resizable:false,skipTaskbar:true,alwaysOnTop:true,focusable:true,hasShadow:false,icon:ICON,title:'Yaprak hatırlatma',webPreferences:{...pref,autoplayPolicy:'no-user-gesture-required'}});lock(pop);pop.setAlwaysOnTop(true,'screen-saver');pop.loadURL('app://yaprak/_popup.html');pop.on('closed',()=>pop=null)}else pop.webContents.send('cards',[...cards.values()])}
// ---- masaüstü widget'ı
let mini,mdat;const fit=b=>{const a=screen.getDisplayMatching(b).workArea;return{...b,x:Math.max(a.x,Math.min(b.x,a.x+a.width-b.width)),y:Math.max(a.y,Math.min(b.y,a.y+a.height-b.height))}};
function miniShow(on){if(!on){mini?.destroy();mini=null;return}if(mini)return;const a=screen.getPrimaryDisplay().workArea,q=st.mini||{x:a.x+a.width-340,y:a.y+12};
  mini=new BrowserWindow({...fit({x:q.x,y:q.y,width:328,height:420}),show:false,frame:false,transparent:true,resizable:false,maximizable:false,minimizable:false,skipTaskbar:true,hasShadow:false,alwaysOnTop:!!q.top,icon:ICON,title:'Yaprak widget',webPreferences:pref});lock(mini);mini.loadURL('app://yaprak/_mini.html');
  let t;mini.on('move',()=>{clearTimeout(t);t=setTimeout(()=>{if(!mini)return;const b=mini.getBounds();st.mini={...st.mini,x:b.x,y:b.y};save('durum.json',st)},400)});mini.on('closed',()=>mini=null)}
const miniSend=()=>mini&&mdat&&mini.webContents.send('mini',{...mdat,top:!!st.mini?.top});
ipcMain.on('mini:ready',e=>{if(mine(e,mini))miniSend()});
ipcMain.on('mini:size',(e,h)=>{if(!mine(e,mini))return;const b=mini.getBounds();mini.setBounds(fit({...b,height:Math.max(120,Math.min(900,Math.ceil(+h)||420))}));if(!mini.isVisible())mini.showInactive()});
ipcMain.on('mini:act',(e,op,id,s)=>{if(!mine(e,mini))return;if(op==='x'){miniShow(false);send('minioff')}else if(op==='top'){const t=!st.mini?.top;st.mini={...st.mini,...(({x,y})=>({x,y}))(mini.getBounds()),top:t};mini.setAlwaysOnTop(t);save('durum.json',st);miniSend()}else if(op==='open')show({go:'open',id,s});else if(op==='day')show({go:'day',d:id});else if(op==='new')show({go:'new',k:'event'});else if(op==='done'||op==='paid')send('action',{op,id,s})});
const mine=(e,w)=>w&&!w.isDestroyed()&&e.sender===w.webContents;
ipcMain.on('pop:ready',e=>{if(mine(e,pop))pop.webContents.send('cards',[...cards.values()])});
ipcMain.on('pop:size',(e,h)=>{if(!mine(e,pop))return;const a=screen.getPrimaryDisplay().workArea;h=Math.min(Math.ceil(+h)||10,a.height-16);pop.setBounds({x:a.x+a.width-392-8,y:a.y+a.height-h-8,width:392,height:h});if(!pop.isVisible())pop.showInactive()});
ipcMain.on('pop:act',(e,id,op,min)=>{if(!mine(e,pop))return;const x=cards.get(id);if(!x)return;cards.delete(id);const [rec,s]=x.id.split('|');
  if(op==='open')show(x.go?{go:'rule',v:x.go}:x.rec?{go:'open',id:rec,s}:null);else if(op==='snooze'){snz.push({...x,at:Date.now()+min*6e4});save('ertele.json',snz)}else if(op!=='x'){send('action',{op,id:rec,s});snz=snz.filter(y=>y.rec!==x.rec);save('ertele.json',snz)}
  if(cards.size)pop.webContents.send('cards',[...cards.values()]);else pop.destroy()});
// ---- yerel ağ eşitlemesi: içerik şifreli, çözme işi pencerede
let srv,sid=0;const pend=new Map();
const ips=()=>{const r=[];for(const [n,l] of Object.entries(os.networkInterfaces()))for(const a of l||[])if(a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254'))r.push([/virtual|vethernet|vmware|docker|wsl|vpn|tailscale|hamachi/i.test(n)?1:0,a.address]);return r.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,4)};
function server(on){if(!on){srv?.close();srv=null;return{ips:[],port:0}}if(srv)return{ips:ips(),port:srv.address().port};
  return new Promise(ok=>{const s=http.createServer((q,r)=>{r.setHeader('X-App','yaprak');if(q.method==='GET'&&q.url==='/ping')return r.end('yaprak');if(q.method!=='POST'||q.url!=='/y'){r.statusCode=404;return r.end()}
      let n=0;const c=[];q.on('data',d=>{n+=d.length;if(n>4e8){r.statusCode=413;r.end();q.destroy()}else c.push(d)});q.on('end',()=>{if(!ready||n>4e8){r.statusCode=503;return r.end()}const id=++sid,t=setTimeout(()=>{pend.delete(id);r.statusCode=504;r.end()},1e5);pend.set(id,o=>{clearTimeout(t);if(!o){r.statusCode=403;return r.end()}r.setHeader('content-type','application/octet-stream');r.end(Buffer.from(o))});win.webContents.send('sync',id,Buffer.concat(c))});q.on('error',()=>{})});
    const P=+process.env.YAPRAK_PORT||47811;let k=0;s.on('error',e=>{if(e.code==='EADDRINUSE'&&k++<5)s.listen(P+k,'0.0.0.0');else ok({ips:[],port:0,err:e.message})});s.on('listening',()=>{srv=s;ok({ips:ips(),port:s.address().port})});s.listen(P,'0.0.0.0')})}
// ---- haftalık yedek: Belgeler/Yaprak yedekleri (1.2 sürümünde Günce yedekleri)
function backup(force){if(!ready||(!force&&Date.now()-(st.yedek||0)<6048e5))return;send('backup')}
ipcMain.on('backup:r',(e,b)=>{if(!mine(e,win)||!b)return;try{const D=TEST||app.getPath('documents'),d=path.join(D,'Yaprak yedekleri'),o0=path.join(D,'Günce yedekleri');if(!fs.existsSync(d)&&fs.existsSync(o0))fs.renameSync(o0,d);fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,`yaprak-yedek-${new Date().toLocaleDateString('sv')}.json`),Buffer.from(b));const o=fs.readdirSync(d).filter(f=>/^(yaprak|gunce)-yedek-\d{4}-\d\d-\d\d\.json$/.test(f)).sort((a,b)=>a.slice(-15).localeCompare(b.slice(-15)));for(const f of o.slice(0,-6))fs.unlinkSync(path.join(d,f));st.yedek=Date.now();save('durum.json',st)}catch(x){console.error(x)}});
const H=(n,f)=>ipcMain.handle(n,(e,...a)=>{if(!mine(e,win))throw Error('izinsiz');return f(...a)});
// ---- konuşmayı yazıya çevirme: paket kullanıcı isteyince bir kez iner, çözme ayrı süreçte yapılır (stt.js)
const SU=process.env.YAPRAK_STT||'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-turbo.tar.bz2',SZ=563790207;let sp,sq=null,sdl,sidle;const sdir=()=>ud('stt'),sok=()=>fs.existsSync(path.join(sdir(),'tamam'));
function sttRun(m){return new Promise(ok=>{if(sq)return ok({err:'Başka bir kayıt çözülüyor'});clearTimeout(sidle);sq=ok;if(!sp){const {utilityProcess}=require('electron');const c=sp=utilityProcess.fork(path.join(__dirname,'stt.js'),[],{serviceName:'Yaprak yazıya çevirme'});c.on('message',x=>{if(c!==sp)return;if(x.r){const f=sq;sq=null;f?.(x.r);sidle=setTimeout(()=>{if(!sq)sttKill()},18e4)}else win?.webContents.send('stt',x)});c.on('exit',()=>{if(c!==sp)return;sp=null;const f=sq;sq=null;f?.({err:'Çözme durdu. Bilgisayarda en az 3 GB boş bellek olmalı.'})})}sp.postMessage(m)})}
function sttKill(){const c=sp,f=sq;sp=null;sq=null;c?.kill();f?.({dur:1})}
async function sttGet(){const f=ud('stt.indir');let a=0;try{a=fs.statSync(f).size}catch{}if(a>SZ){fs.rmSync(f);a=0}
  const d=await fs.promises.statfs(app.getPath('userData')).catch(()=>null);if(d&&d.bavail*d.bsize<SZ-a+12e8)return{err:'Diskte yer yok. En az '+Math.ceil((SZ-a+12e8)/1e9)+' GB boş alan gerekli.'};
  if(a<SZ){sdl=new AbortController();const c=sdl;try{const r=await net.fetch(SU,{signal:c.signal,headers:a?{range:`bytes=${a}-`}:{}});if(!r.ok)return{err:'İndirilemedi (HTTP '+r.status+')'};if(r.status!==206)a=0;const w=fs.createWriteStream(f,{flags:a?'a':'w'});let t=0;try{for await(const b of r.body){a+=b.length;if(!w.write(b))await require('events').once(w,'drain');if(Date.now()-t>250){t=Date.now();win?.webContents.send('stt',{k:'in',v:a/SZ})}}}finally{await new Promise(q=>w.end(q))}}catch(e){return c.signal.aborted?{dur:1}:{err:'Bağlantı koptu. Yeniden denersen kaldığı yerden sürer.'}}finally{sdl=null}}
  const r=await sttRun({op:'kur',src:f,dir:sdir()});if(r.ok||r.bad)fs.rmSync(f,{force:true});sttKill();return r}
H('stt',(op,b)=>op==='durum'?{ok:sok()}:op==='kur'?sdl||sq?{err:'Zaten indiriliyor'}:sttGet():op==='coz'?sok()?sttRun({op:'coz',buf:b,dir:sdir()}):{err:'Paket yok'}:(sdl?.abort(),sttKill(),{ok:true}));
app.on('before-quit',()=>{sdl?.abort();sp?.kill()});
// ---- hızlı ekleme satırı: genel kısayolla her programın üstünde açılır
let qk,qid=0;const qp=new Map();const KEYS={cay:'Control+Alt+Y',css:'Control+Shift+Space',cae:'Control+Alt+E'};
function quick(){if(qk&&!qk.isDestroyed()){if(qk.isVisible())return qk.hide();place();qk.show();qk.webContents.send('q:show');return}
  qk=new BrowserWindow({width:640,height:150,show:false,frame:false,transparent:true,resizable:false,skipTaskbar:true,alwaysOnTop:true,hasShadow:false,icon:ICON,title:'Yaprak hızlı ekle',webPreferences:pref});lock(qk);place();qk.loadURL('app://yaprak/_quick.html');qk.on('blur',()=>!TEST&&qk?.hide());qk.on('closed',()=>qk=null)}
const place=()=>{const a=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;qk.setBounds({x:Math.round(a.x+(a.width-640)/2),y:Math.round(a.y+a.height*.22),width:640,height:150})};
ipcMain.on('q:ready',e=>{if(mine(e,qk)){qk.show();qk.focus()}});ipcMain.on('q:hide',e=>{if(mine(e,qk))qk.hide()});
ipcMain.handle('q:ask',(e,t,go,k)=>{if(!mine(e,qk)||!ready)return null;return new Promise(ok=>{const id=++qid;qp.set(id,ok);setTimeout(()=>{if(qp.delete(id))ok(null)},4000);win.webContents.send('quick',id,String(t).slice(0,500),!!go,k)})});
ipcMain.on('quick:r',(e,id,o)=>{if(mine(e,win)){qp.get(id)?.(o);qp.delete(id)}});
function hotkey(k){for(const x of Object.values(KEYS))globalShortcut.unregister(x);st.kisa=k;save('durum.json',st);return KEYS[k]?globalShortcut.register(KEYS[k],quick):true}
H('hotkey',hotkey);H('quick',()=>quick());
H('writeBack',async(f,b)=>{if(!opened.has(f)&&!(st.acik||[]).includes(f))return{err:'Bu dosya Yaprak ile açılmamış'};const t=f+'.yaprak-tmp';try{await fs.promises.writeFile(t,Buffer.from(b));await fs.promises.rename(t,f);return{m:(await fs.promises.stat(f)).mtimeMs}}catch(x){fs.promises.unlink(t).catch(()=>{});return{err:/EBUSY|EPERM|EACCES/.test(x.code)?'Dosya başka programda açık veya yazmaya kapalı':'Özgün dosyaya yazılamadı'}}});
H('getText',async u=>{if(!/^https?:\/\//i.test(u))throw Error('Geçersiz adres');const r=await net.fetch(u,{signal:AbortSignal.timeout(45000),headers:{accept:'text/calendar, text/plain, */*'}});if(!r.ok)throw Error('HTTP '+r.status);const b=await r.arrayBuffer();if(b.byteLength>2e7)throw Error('Çok büyük');return new TextDecoder().decode(b)});
H('clipboardImage',()=>{
  if(!win.isFocused()||!win.webContents.getURL().startsWith('app://yaprak/'))return null;
  const image=require('electron').clipboard.readImage();
  return image.isEmpty()?null:image.toPNG()
});
H('pick',async()=>{const r=await dialog.showOpenDialog(win,{properties:['openFile','multiSelections'],filters:[{name:'Belgeler',extensions:['pdf','docx','xlsx','xls','csv','ods','pptx','odt','rtf','epub','txt','md','html','json','zip','png','jpg','jpeg','webp']},{name:'Tüm dosyalar',extensions:['*']}]});if(!r.canceled)for(const f of r.filePaths.slice(0,10))await openDoc(f)});
const clean=n=>String(n).replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/^\.+/,'').slice(0,150)||'dosya';
H('save',async(n,b)=>{const r=TEST?{filePath:path.join(TEST,clean(n))}:await dialog.showSaveDialog(win,{defaultPath:path.join(app.getPath('downloads'),clean(n))});if(r.canceled||!r.filePath)return null;await fs.promises.writeFile(r.filePath,Buffer.from(b));return r.filePath});
H('openFile',async(n,b)=>{n=clean(n);const d=fs.mkdtempSync(path.join(app.getPath('temp'),'yaprak-')),f=path.join(d,n);await fs.promises.writeFile(f,Buffer.from(b));if(!/\.(pdf|docx?|xlsx?|pptx?|od[tsp]|rtf|txt|md|csv|png|jpe?g|gif|webp|heic|bmp|svg|mp3|m4a|wav|ogg|webm|mp4|mov|zip|ics|json|epub)$/i.test(n)){shell.showItemInFolder(f);return ''}const e=await shell.openPath(f);return e?'Bu dosyayı açacak program bulunamadı':''});
H('open',u=>ext(u));H('schedule',schedule);H('tray',l=>{lines=(l||[]).map(String);menu()});H('mini',o=>{mdat=o;miniSend()});H('miniShow',miniShow);H('test',x=>{setTimeout(()=>alertCard(x),300)});
// Use the compositor on Windows 11 22H2+. No capture or wallpaper file access.
let appliedMaterial;
H('theme',(t,material)=>{
 nativeTheme.themeSource=t==='auto'?'system':t==='dark'?'dark':'light';
 if(process.platform!=='win32'||Number(os.release().split('.')[2])<22621||!win.setBackgroundMaterial)return false;
 const next=!nativeTheme.shouldUseHighContrastColors&&['mica','acrylic'].includes(material)?material:'none';
 try{
  if(next!==appliedMaterial){win.setBackgroundMaterial(next);appliedMaterial=next}
  win.setBackgroundColor(next==='none'?(nativeTheme.shouldUseDarkColors?'#181b20':'#ffffff'):'#00000000');
  return next!=='none'
 }catch{return false}
});
H('autostart',on=>{if(app.isPackaged&&process.platform==='win32')app.setLoginItemSettings({openAtLogin:!!on,args:['--gizli']})});H('server',server);
ipcMain.on('ready',e=>{if(!mine(e,win))return;ready=true;for(const [c,...a] of waiting.splice(0))win.webContents.send(c,...a);setTimeout(()=>backup(),2e4)});
ipcMain.on('sync:r',(e,id,b)=>{if(mine(e,win)){pend.get(id)?.(b);pend.delete(id)}});
app.whenReady().then(()=>{st=load('durum.json',{});L=load('uyarilar.json',[]);snz=load('ertele.json',[]);fired=load('calindi.json',{});protocol.handle('app',serveFile);Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((w,p,cb)=>cb(['media','clipboard-sanitized-write','fullscreen','pointerLock'].includes(p)));
  try{tray=new Tray(nativeImage.createFromPath(ICON).resize({width:process.platform==='win32'?32:22}));tray.on('click',()=>win.isVisible()&&win.isFocused()?win.hide():show())}catch(e){console.error(e)}
  createWin(process.argv.includes('--gizli'));menu();const y0=yeni(process.argv);if(y0)send('route',y0);docs(process.argv.slice(app.isPackaged?0:1)).forEach(openDoc);
  if(process.platform==='win32')app.setUserTasks([['Yeni etkinlik','etkinlik'],['Yeni hatırlatıcı','hatirlatici'],['Yeni not','not']].map(([title,k])=>({program:process.execPath,arguments:'--yeni='+k,title,description:title,iconPath:process.execPath,iconIndex:0})));
  setInterval(tick,5000);setTimeout(tick,4000);powerMonitor.on('resume',()=>setTimeout(tick,2000));globalShortcut.register('Super+Alt+Y',()=>show({go:'new',k:'event'}));hotkey(st.kisa||'cay')});

let timerWindow,timerState;
H('timerWindow',data=>{
 timerState=data;
 if(timerWindow){timerWindow.showInactive();return}
 const w=timerWindow=new BrowserWindow({...fit({x:80,y:80,...st.timerPosition,width:308,height:58}),frame:false,resizable:false,alwaysOnTop:true,skipTaskbar:true,show:false,webPreferences:pref});
 lock(w);
 w.webContents.once('did-finish-load',()=>{if(!w.isDestroyed()){w.webContents.send('tick',timerState);w.showInactive()}});
 w.on('closed',()=>{timerWindow=null;send('timerClosed')});
 w.on('moved',()=>{const [x,y]=w.getPosition();st.timerPosition={x,y};save('durum.json',st)});
 w.loadURL('app://yaprak/_timer.html')
});
ipcMain.on('timerTick',(e,data)=>{
 if(!mine(e,win)||!timerWindow)return;
 timerState=data;timerWindow.webContents.send('tick',data)
});
ipcMain.on('timerAct',(e,op)=>{
 if(!timerWindow||!mine(e,timerWindow))return;
 if(op==='close')timerWindow.close();
 if(op==='toggle')send('timerToggle')
});

ipcMain.handle('q:picture',(e,bytes,title)=>{
 if(!mine(e,qk)||!ready||!qk.isFocused()||!(bytes instanceof ArrayBuffer)||bytes.byteLength>12000000)return false;
 const data=Buffer.from(bytes);
 if(data.length<24||data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||data.readUInt32BE(16)*data.readUInt32BE(20)>40000000)return false;
 send('route',{go:'quickPicture',bytes,title:String(title||'').slice(0,150)});
 return true
});

H('remoteStore',async(raw,token,body,tag)=>{
 const url=new URL(raw);
 if(url.protocol!=='https:'||url.origin+'/v1/snapshot'!==raw||!/^[a-f0-9]{64}$/.test(token))throw Error('Sunucu ayarlarını kontrol et');
 const headers={Authorization:'Bearer '+token};
 if(!body&&tag&&/^"[a-f0-9]{64}"$/.test(tag))headers['If-None-Match']=tag;
 if(body){
  if(!(body instanceof ArrayBuffer)||body.byteLength>48*1024*1024+32||!/^"(empty|[a-f0-9]{64})"$/.test(tag))throw Error('Geçersiz arşiv');
  Object.assign(headers,{'If-Match':tag,'Content-Type':'application/octet-stream'})
 }
 const r=await net.fetch(raw,{method:body?'PUT':'GET',body,headers,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(90000)});
 if(+r.headers.get('content-length')>48*1024*1024+32)throw Error('Arşiv çok büyük');
 return {status:r.status,tag:r.headers.get('etag'),data:r.status===200?await r.arrayBuffer():null}
});
