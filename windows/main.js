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
app.on('second-instance',(e,argv)=>{if(!argv.includes('--gizli'))show(yeni(argv))});
app.on('before-quit',()=>quitting=true);app.on('window-all-closed',()=>{});
const MIME={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',woff2:'font/woff2',png:'image/png',webp:'image/webp',svg:'image/svg+xml'};
const CSP="default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self' data: blob:; connect-src 'self' blob: data: https://open.er-api.com; object-src 'none'; base-uri 'none'; frame-src 'self' blob:; form-action 'none'";
function serveFile(req){const u=new URL(req.url);if(u.host!=='yaprak')return new Response('',{status:404});let p=decodeURIComponent(u.pathname);if(p==='/')p='/index.html';const pp=/^\/_(popup|mini)\.(html|js)$/.test(p),root=pp?__dirname:WEB,f=path.join(root,pp?p.replace('/_',''):p);if(!f.startsWith(root+path.sep))return new Response('',{status:403});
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
  tray.setContextMenu(Menu.buildFromTemplate([{label:now,enabled:false},...(lines.length?lines.map(l=>({label:l.length>60?l.slice(0,59)+'…':l,click:()=>show()})):[{label:'Bugün boş',enabled:false}]),{type:'separator'},{label:'Yeni etkinlik',click:()=>show({go:'new',k:'event'})},{label:'Yeni hatırlatıcı',click:()=>show({go:'new',k:'task'})},{label:'Yeni not',click:()=>show({go:'note',k:'text'})},{type:'separator'},{label:'Yaprak’ı aç',click:()=>show()},{label:'Çık (hatırlatmalar durur)',click:()=>{quitting=true;app.quit()}}]))}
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
  if(op==='open')show(x.rec?{go:'open',id:rec,s}:null);else if(op==='snooze'){snz.push({...x,at:Date.now()+min*6e4});save('ertele.json',snz)}else if(op!=='x'){send('action',{op,id:rec,s});snz=snz.filter(y=>y.rec!==x.rec);save('ertele.json',snz)}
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
const clean=n=>String(n).replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/^\.+/,'').slice(0,150)||'dosya';
H('save',async(n,b)=>{const r=TEST?{filePath:path.join(TEST,clean(n))}:await dialog.showSaveDialog(win,{defaultPath:path.join(app.getPath('downloads'),clean(n))});if(r.canceled||!r.filePath)return null;await fs.promises.writeFile(r.filePath,Buffer.from(b));return r.filePath});
H('openFile',async(n,b)=>{n=clean(n);const d=fs.mkdtempSync(path.join(app.getPath('temp'),'yaprak-')),f=path.join(d,n);await fs.promises.writeFile(f,Buffer.from(b));if(!/\.(pdf|docx?|xlsx?|pptx?|od[tsp]|rtf|txt|md|csv|png|jpe?g|gif|webp|heic|bmp|svg|mp3|m4a|wav|ogg|webm|mp4|mov|zip|ics|json|epub)$/i.test(n)){shell.showItemInFolder(f);return ''}const e=await shell.openPath(f);return e?'Bu dosyayı açacak program bulunamadı':''});
H('open',u=>ext(u));H('schedule',schedule);H('tray',l=>{lines=(l||[]).map(String);menu()});H('mini',o=>{mdat=o;miniSend()});H('miniShow',miniShow);H('test',x=>{setTimeout(()=>alertCard(x),300)});
H('theme',t=>{nativeTheme.themeSource=t==='auto'?'system':t==='dark'?'dark':'light'});H('autostart',on=>{if(app.isPackaged&&process.platform==='win32')app.setLoginItemSettings({openAtLogin:!!on,args:['--gizli']})});H('server',server);
ipcMain.on('ready',e=>{if(!mine(e,win))return;ready=true;for(const [c,...a] of waiting.splice(0))win.webContents.send(c,...a);setTimeout(()=>backup(),2e4)});
ipcMain.on('sync:r',(e,id,b)=>{if(mine(e,win)){pend.get(id)?.(b);pend.delete(id)}});
app.whenReady().then(()=>{st=load('durum.json',{});L=load('uyarilar.json',[]);snz=load('ertele.json',[]);fired=load('calindi.json',{});protocol.handle('app',serveFile);Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((w,p,cb)=>cb(['media','clipboard-sanitized-write','fullscreen','pointerLock'].includes(p)));
  try{tray=new Tray(nativeImage.createFromPath(ICON).resize({width:process.platform==='win32'?32:22}));tray.on('click',()=>win.isVisible()&&win.isFocused()?win.hide():show())}catch(e){console.error(e)}
  createWin(process.argv.includes('--gizli'));menu();const y0=yeni(process.argv);if(y0)send('route',y0);
  if(process.platform==='win32')app.setUserTasks([['Yeni etkinlik','etkinlik'],['Yeni hatırlatıcı','hatirlatici'],['Yeni not','not']].map(([title,k])=>({program:process.execPath,arguments:'--yeni='+k,title,description:title,iconPath:process.execPath,iconIndex:0})));
  setInterval(tick,5000);setTimeout(tick,4000);powerMonitor.on('resume',()=>setTimeout(tick,2000));globalShortcut.register('Super+Alt+Y',()=>show({go:'new',k:'event'}))});
