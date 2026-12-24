'use strict';
const {contextBridge,ipcRenderer:r}=require('electron');const i=(...a)=>r.invoke(...a);
if(location.pathname==='/_popup.html')contextBridge.exposeInMainWorld('Pop',{ready:()=>r.send('pop:ready'),size:h=>r.send('pop:size',h),act:(id,op,m)=>r.send('pop:act',id,op,m),on:cb=>r.on('cards',(e,l)=>cb(l))});
else{let up=false;contextBridge.exposeInMainWorld('Desk',{save:(n,b)=>i('save',n,b),openFile:(n,b)=>i('openFile',n,b),open:u=>i('open',u),schedule:l=>i('schedule',l),tray:l=>i('tray',l),test:a=>i('test',a),theme:t=>i('theme',t),autostart:b=>i('autostart',b),server:b=>i('server',b),
  onSync:cb=>r.on('sync',async(e,id,b)=>{let o=null;try{o=await cb(b)}catch(x){console.error('eşitleme',x&&x.message)}r.send('sync:r',id,o)}),
  onRoute:cb=>r.on('route',(e,x)=>cb(x)),onAction:cb=>r.on('action',(e,x)=>cb(x)),
  onBackup:cb=>{r.on('backup',async()=>{try{r.send('backup:r',await cb())}catch(x){console.error('yedek',x&&x.message)}});if(!up){up=true;r.send('ready')}}})}
