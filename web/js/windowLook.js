// Auxiliary Electron windows share the app origin, so a theme change needs no new IPC.
function syncLook(){
 const root=document.documentElement;
 try{
  const look=JSON.parse(localStorage.getItem('yaprak:look')||'{}');
  const scheme=JSON.parse(localStorage.getItem('yaprak:theme')||'"auto"');
  root.dataset.style=look.style||'mist';
  root.dataset.tone=look.tone||'sky';
  root.style.colorScheme=['light','dark'].includes(scheme)?scheme:'light dark';
 }catch{root.dataset.style='mist'}
}
syncLook();
addEventListener('storage',e=>{if(!e.key||e.key==='yaprak:look'||e.key==='yaprak:theme')syncLook()});
