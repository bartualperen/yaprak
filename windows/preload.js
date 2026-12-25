'use strict';
const {contextBridge,ipcRenderer:r}=require('electron');const i=(...a)=>r.invoke(...a);
if(location.pathname==='/_popup.html')contextBridge.exposeInMainWorld('Pop',{ready:()=>r.send('pop:ready'),size:h=>r.send('pop:size',h),act:(id,op,m)=>r.send('pop:act',id,op,m),on:cb=>r.on('cards',(e,l)=>cb(l))});
else if(location.pathname==='/_mini.html')contextBridge.exposeInMainWorld('Mini',{ready:()=>r.send('mini:ready'),size:h=>r.send('mini:size',h),act:(op,id,s)=>r.send('mini:act',op,id,s),on:cb=>r.on('mini',(e,o)=>cb(o))});
else if(location.pathname==='/_quick.html')contextBridge.exposeInMainWorld('Quick',{ready:()=>r.send('q:ready'),hide:()=>r.send('q:hide'),ask:(t,go,k)=>i('q:ask',t,go,k),onShow:cb=>r.on('q:show',()=>cb())});
else{let up=false;contextBridge.exposeInMainWorld('Desk',{save:(n,b)=>i('save',n,b),openFile:(n,b)=>i('openFile',n,b),open:u=>i('open',u),schedule:l=>i('schedule',l),tray:l=>i('tray',l),mini:o=>i('mini',o),miniShow:b=>i('miniShow',b),onMini:cb=>r.on('minioff',()=>cb()),test:a=>i('test',a),hotkey:k=>i('hotkey',k),quick:()=>i('quick'),writeBack:(p,b)=>i('writeBack',p,b),getText:u=>i('getText',u),pick:()=>i('pick'),onFile:cb=>r.on('file',(e,x)=>cb(x)),onQuick:cb=>r.on('quick',(e,id,t,go,k)=>{let o=null;try{o=cb(t,go,k)}catch(x){console.error('hızlı',x&&x.message)}r.send('quick:r',id,o)}),theme:t=>i('theme',t),autostart:b=>i('autostart',b),server:b=>i('server',b),
  onSync:cb=>r.on('sync',async(e,id,b)=>{let o=null;try{o=await cb(b)}catch(x){console.error('eşitleme',x&&x.message)}r.send('sync:r',id,o)}),
  onRoute:cb=>r.on('route',(e,x)=>cb(x)),onAction:cb=>r.on('action',(e,x)=>cb(x)),
  onBackup:cb=>{r.on('backup',async()=>{try{r.send('backup:r',await cb())}catch(x){console.error('yedek',x&&x.message)}});if(!up){up=true;r.send('ready')}}})}
