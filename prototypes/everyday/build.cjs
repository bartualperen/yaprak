// Standalone review file. No app storage, server or remote assets.
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const font=(file,family,weight)=>`@font-face{font-family:${family};font-weight:${weight};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(__dirname,'../../web/fonts',file+'.ttf')).toString('base64')})}`;
const icons=JSON.parse(read('../../web/js/icons.js').split('export const ICONS=')[1].trim().replace(/;$/,''));
const selected={};
for(const key of 'sun moon cloud calendar-days book-open notebook-pen file-text wallet house plus check chevron-right chevron-left chevron-down x arrow-up-right clock map-pin waves shopping-cart zap coffee receipt graduation-cap rotate-ccw maximize-2 pencil trash-2 pause play'.split(' ')){
 if(icons[key])selected[key]=icons[key]
}
const html=`<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Yaprak 3.0 · Malzeme denemeleri</title>
<style>${font('archivo','Archivo',600)}${font('serif','Tinos',400)}${font('serifb','Tinos',700)}
${read('everyday.css')}</style></head>
<body><header id="bar"></header><main></main><dialog></dialog>
<footer>Yaprak 3.0 · Etkileşimli taslak &nbsp; / &nbsp; Örnek veriler sayfa yenilendiğinde sıfırlanır.</footer>
<!-- Lucide icons, ISC license. Copyright (c) Lucide Contributors and Cole Bemis. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies. THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE. -->
<script>'use strict';const icons=${JSON.stringify(selected)};\n${read('landscape.js')}\n${read('everyday.js')}<\/script></body></html>`;
fs.writeFileSync(process.argv[2]||'Yaprak-3.html',html);
