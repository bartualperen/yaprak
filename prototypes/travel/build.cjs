const path=require('node:path'),fs=require('node:fs');
const read=(file,enc='utf8')=>fs.readFileSync(path.resolve(__dirname,file),enc);
const assets='../../web/travel/';
const files=fs.readdirSync(path.resolve(__dirname,assets+'flags')).filter(f=>f.endsWith('.svg'));
const flags=Object.fromEntries(files.map(f=>[f.slice(0,-4),'data:image/svg+xml;base64,'+read(assets+'flags/'+f,'base64')]));
const fonts=['archivo','serif'].map((f,i)=>`@font-face{font-family:${i?'Tinos':'Archivo'};src:url(data:font/ttf;base64,${read('../../web/fonts/'+f+'.ttf','base64')})}`).join('');
const html=`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Yaprak · Seyahat günlüğü</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${fonts}\n${read('travel.css')}</style></head><body>
<div id="app"></div><dialog></dialog>
<!-- Map: Natural Earth, public domain. Flags: flag-icons
${read(assets+'flags/LICENSE')} -->
<script>'use strict';const flags=${JSON.stringify(flags)},flagSrc=id=>flags[id];
${['model','land','passport'].map(name=>read(assets+name+'.js').replace(/^(import |export \{|const names=|const flagSrc=).*$/gm,'').replace('export const land','const land')).join('\n')}
${read('travel.js')}
</script></body></html>`;
fs.writeFileSync(process.argv[2]||'Seyahat.html',html);
