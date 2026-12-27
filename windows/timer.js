const action=document.querySelector('#play');
Timer.on(({title,remaining,running})=>{
 document.querySelector('span').textContent=title;
 document.querySelector('b').textContent=remaining;
 action.textContent=running?'Ⅱ':'▶';
 action.title=running?'Duraklat':'Başlat';action.setAttribute('aria-label',action.title)
});
action.onclick=()=>Timer.act('toggle');
document.querySelector('#close').onclick=()=>Timer.act('close');
