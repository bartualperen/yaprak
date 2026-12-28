import {$,$$,esc,ic,norm} from './util.js';

const tones=[['sky','Gökyüzü'],['sage','Adaçayı'],['lilac','Leylak'],['sand','Kum']];
export function toneOptions(look){
 if(look.style!=='mist')return '';
 return `<div class="f"><span>Pus renkleri</span><div class="tones">${tones.map(([id,name])=>`<button data-l="tone" data-v="${id}" data-tone="${id}" aria-pressed="${(look.tone||'sky')===id}"><i></i>${name}</button>`).join('')}</div><small>Özel vurgu rengin varsa düğmelerde o renk kullanılır.</small></div>`
}

// Match Turkish labels without requiring a Turkish keyboard.
export function filterSettings(root,state){
 const settings=$('.set',root),header=$('.hb1',settings);
 header.insertAdjacentHTML('afterend',`<label class="srch findSetting">${ic('search')}<input id="settingsQuery" type="search" placeholder="Bölüm veya ayar ara" aria-label="Bölüm veya ayar ara" autocomplete="off"></label><p class="empty" role="status" hidden>Bu aramayla eşleşen bölüm veya ayar yok.</p>`);
 const sections=$$('section',settings).map(section=>{
  const heading=norm($('h4',section)?.textContent||'');
  const rows=$$(':scope > .li,:scope > button',section).map(el=>({el,label:norm(el.textContent)}));
  return {section,heading,rows}
 });
 const field=$('.findSetting input',settings);
 field.value=state.settingQuery||'';
 field.oninput=()=>{
  state.settingQuery=field.value;
  const terms=norm(field.value).trim().split(/\s+/);
  for(const {section,heading,rows} of sections){
   for(const {el,label} of rows)el.hidden=!terms.every(q=>(heading+' '+label).includes(q));
   section.hidden=!rows.some(r=>!r.el.hidden)
  }
  $('[role=status]',settings).hidden=sections.some(s=>!s.section.hidden)
 }
 if(field.value)field.oninput()
}

export function destinations(nav,q){
 const choices=[['today','calendar-days','Bugün'],...nav,['rules','zap','Kurallar'],['trash','trash-2','Çöp kutusu']];
 const matches=choices.filter(([,i,t])=>norm(t).includes(q));
 return matches.length?`<div class="jumpViews">${matches.map(([v,i,t])=>`<button data-a="${v==='today'?'showToday':'go'}" data-v="${v}">${ic(i)}${esc(t)}</button>`).join('')}</div>`:''
}
