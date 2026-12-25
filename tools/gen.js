// Lawnicons (Apache-2.0), Arcticons (CC BY-SA 4.0) ve Lucide (ISC) SVG'lerinden logos.js + icons.js üretir.
// Gerçek logolar tools/logo.js'nin yazdığı logolar.json'dan gelir; orada olmayanlarda çizgi simge kullanılır.
const fs=require('fs'),[,,DL,NM]=process.argv;
const inner=(f,vb)=>{const s=fs.readFileSync(f,'utf8');const a=s.match(/<svg([^>]*)>/)[1];const g=k=>(a.match(new RegExp('\\s'+k+'="([^"]*)"'))||[])[1];
 const at=['fill','stroke','stroke-width','stroke-linecap','stroke-linejoin'].map(k=>g(k)?`${k}="${g(k)}"`:'').filter(Boolean).join(' ');
 let b=s.slice(s.indexOf('>',s.indexOf('<svg'))+1,s.lastIndexOf('</svg>')).replace(/\s*\n\s*/g,'').replace(/<!--.*?-->/g,'');
 return {vb:g('viewBox')||vb,b:`<g ${at}>${b}</g>`.replace(/#000000|#000|#fff(fff)?|black|white/gi,'currentColor')}};
// id, ad, zemin, ikon rengi, kaynak ("a:" Arcticons), tür
const B=`ziraat|Ziraat Bankası|#e30613|#fff|ziraat
vakifbank|VakıfBank|#fcb813|#1b1b1b|vakifbank
halkbank|Halkbank|#005ca9|#fff|a:halkbank
isbank|İş Bankası|#1f3f95|#fff|iscep
garanti|Garanti BBVA|#008a5e|#fff|garanti_bbva
akbank|Akbank|#dc0005|#fff|akbank
yapikredi|Yapı Kredi|#0b3c7d|#fff|yapi_kredi
qnb|QNB|#7b1457|#fff|qnb
denizbank|DenizBank|#0a6ebd|#fff|denizbank
teb|TEB|#00915a|#fff|cepteteb
enpara|Enpara|#6d2e8f|#fff|enpara
ing|ING|#ff6200|#fff|ing
hsbc|HSBC|#db0011|#fff|hsbc
kuveytturk|Kuveyt Türk|#006a4d|#f2d489|a:kuveyt_turk
albaraka|Albaraka Türk|#e4572e|#fff|albaraka
turkiyefinans|Türkiye Finans|#00a3ad|#fff|-TF
ziraatkatilim|Ziraat Katılım|#c8102e|#fff|ziraat
vakifkatilim|Vakıf Katılım|#a67c3d|#fff|vakif_katilim
emlakkatilim|Emlak Katılım|#0f6f74|#fff|-EK
sekerbank|Şekerbank|#00853e|#fff|-Ş
fibabanka|Fibabanka|#0093d0|#fff|fibabanka
odeabank|Odeabank|#123a5c|#fff|odea
alternatif|Alternatif Bank|#8c1d40|#fff|-AB
anadolubank|Anadolubank|#0054a6|#fff|-A
burgan|Burgan Bank|#0079c1|#fff|-B
icbc|ICBC Turkey|#c7000b|#fff|icbc
aktifbank|Aktif Bank|#d5321f|#fff|-A
nkolay|N Kolay|#0a6ff0|#fff|n_kolay
atbank|A&T Bank|#00509e|#fff|-A&T
freedombank|Freedom Bank|#2f8f3a|#fff|-F
terabank|Tera Bank|#0b1f4b|#fff|-T
goldenglobal|Golden Global|#aa212f|#fff|-G
ptt|PttBank|#ffcb05|#16407a|a:ptt_bank
citibank|Citibank|#003b70|#fff|citibank
deutsche|Deutsche Bank|#0018a8|#fff|deutsche_bank
hayatfinans|Hayat Finans|#00a88f|#fff|-H
tombank|T.O.M. Bank|#20222b|#fff|-TOM
dunyakatilim|Dünya Katılım|#1d5b8f|#fff|-DK
getirfinans|getirfinans|#5d3ebc|#ffd300|-g
colendi|Colendi Bank|#ff4f3f|#fff|-C
papara|Papara|#111111|#fff|papara
paycell|Paycell|#ffc900|#10357f|paycell
tosla|Tosla|#ff2d55|#fff|tosla
ininal|ininal|#00a0df|#fff|ininal
param|Param|#e5007e|#fff|param
iyzico|iyzico|#1e64ff|#fff|-iy
pokus|Pokus|#4a1fb8|#fff|-P
midas|Midas|#1a1a1a|#fff|a:midas`;
const S=`netflix|Netflix|#e50914|#fff|netflix
spotify|Spotify|#1db954|#fff|spotify
youtube|YouTube Premium|#ff0033|#fff|youtube
disney|Disney+|#0b2a6b|#fff|disney_plus
prime|Amazon Prime|#0c7bd6|#fff|amazon_prime_video
hbomax|HBO Max|#1d1147|#fff|hbo_max
tod|TOD|#1f1f1f|#fff|tod
exxen|Exxen|#f5c400|#111|-EX
gain|GAİN|#e6003c|#fff|-G
mubi|MUBI|#0033a0|#fff|mubi
appletv|Apple TV+|#111111|#fff|apple_tv
applemusic|Apple Music|#fa2d48|#fff|apple_music
icloud|iCloud+|#3693f3|#fff|-iC
googleone|Google One|#4285f4|#fff|google_one
chatgpt|ChatGPT|#0d8a6a|#fff|chatgpt
claude|Claude|#c6613f|#fff|claude_by_anthropic
gemini|Gemini|#3b6ee8|#fff|gemini
copilot|Copilot|#2a6fdb|#fff|microsoft_copilot
perplexity|Perplexity|#1f7a83|#fff|perplexity
github|GitHub|#1f2328|#fff|github
notion|Notion|#2b2b2b|#fff|notion
adobe|Adobe CC|#da1f26|#fff|adobe_creative_cloud
canva|Canva|#7d2ae8|#fff|canva
figma|Figma|#a259ff|#fff|figma
office|Microsoft 365|#d83b01|#fff|office
onedrive|OneDrive|#0a64c2|#fff|microsoft_onedrive
dropbox|Dropbox|#0061ff|#fff|dropbox
xbox|Xbox Game Pass|#107c10|#fff|xbox
playstation|PlayStation Plus|#0050b5|#fff|playstation_ps
steam|Steam|#1b2838|#fff|steam
discord|Discord Nitro|#5865f2|#fff|discord
twitch|Twitch|#9146ff|#fff|twitch
x|X Premium|#0f0f0f|#fff|x
linkedin|LinkedIn|#0a66c2|#fff|linkedin
duolingo|Duolingo|#46a302|#fff|duolingo
strava|Strava|#fc4c02|#fff|strava
storytel|Storytel|#ff501c|#fff|storytel
audible|Audible|#d9761a|#fff|audible
medium|Medium|#111111|#fff|medium
patreon|Patreon|#e8593f|#fff|patreon
telegram|Telegram|#229ed9|#fff|telegram
crunchyroll|Crunchyroll|#e85f0c|#fff|crunchyroll
deezer|Deezer|#a238ff|#fff|deezer
tidal|TIDAL|#111111|#fff|tidal
surfshark|Surfshark|#178a9e|#fff|surfshark
proton|Proton|#6d4aff|#fff|proton_mail
bitwarden|Bitwarden|#175ddc|#fff|bitwarden
turkcell|Turkcell|#ffc900|#10357f|turkcell
turktelekom|Türk Telekom|#0072ce|#fff|turk_telekom
vodafone|Vodafone|#e60000|#fff|vodafone_station
lifebox|lifebox|#0099d8|#fff|lifebox
trendyol|Trendyol|#f27a1a|#fff|trendyol
hepsiburada|Hepsiburada|#ff6000|#fff|hepsiburada
yemeksepeti|Yemeksepeti|#ea004b|#fff|yemeksepeti
getir|getir|#5d3ebc|#ffd300|getir
sahibinden|sahibinden|#ffd200|#111|sahibinden
udemy|Udemy|#8710d8|#fff|udemy`;
const G=JSON.parse(fs.readFileSync(__dirname+'/logolar.json','utf8')),out={};for(const [k,t] of [['bank',B],['sub',S]])for(const l of t.split('\n')){const[id,n,bg,fg,src]=l.split('|');const o={n,bg,...(G[id]?.f?{}:{fg}),k,...G[id]};
 if(o.f);else if(src[0]=='-')o.t=src.slice(1);else{const r=src.startsWith('a:')?inner(DL+'/arc/'+src.slice(2)+'.svg','0 0 48 48'):inner(DL+'/law/svgs/'+src+'.svg','0 0 192 192');o.vb=r.vb;o.s=r.b;if(src.startsWith('a:'))o.s='<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+o.s.replace(/<defs>.*?<\/defs>/g,'').replace(/ (class|id)="[^"]*"/g,'')+'</g>'}
 out[id]=o}
fs.writeFileSync('web/js/logos.js','// Üretilmiş dosya: tools/gen.js\nexport const LOGOS='+JSON.stringify(out).replace(/},"/g,'},\n"')+';\n');
const I='columns-2 scan-line signature text-select replace text-cursor-input list-tree history indent-increase indent-decrease heading-3 separator-horizontal code rotate-cw rotate-ccw camera file-type files align-left align-center align-right align-justify chevron-up square-dashed file-output book-copy layout-template info check-check calendar-days calendar bell notebook-pen credit-card repeat flame settings search plus chevron-left chevron-right chevron-down x check star pin trash-2 pencil eraser highlighter lasso type image mic paperclip file-text file-spreadsheet file presentation folder lock lock-open share-2 download upload copy undo-2 redo-2 map-pin link clock sun moon menu ellipsis-vertical list bold italic underline strikethrough heading-1 heading-2 list-ordered list-checks quote palette smile zoom-in zoom-out hand minus square circle arrow-up-right pen-line printer refresh-cw smartphone monitor wallet timer tag layout-grid rows-3 panel-left maximize-2 square-play pause play external-link archive-restore sparkles table align-left hourglass file-plus-2 eye save qr-code info graduation-cap calendar-clock calendar-check book-open briefcase receipt receipt-text shield-check car id-card plane folder-plus fuel bus shirt ticket shopping-cart captions locate'.split(' ');
const ic={};for(const n of I){const f=NM+'/lucide-static/icons/'+n+'.svg';if(!fs.existsSync(f)){console.log('eksik',n);continue}const s=fs.readFileSync(f,'utf8');ic[n]=s.slice(s.indexOf('>',s.indexOf('<svg'))+1,s.lastIndexOf('</svg>')).replace(/\s*\n\s*/g,'')}
fs.writeFileSync('web/js/icons.js','// Üretilmiş dosya: tools/gen.js (Lucide, ISC)\nexport const ICONS='+JSON.stringify(ic).replace(/","/g,'",\n"')+';\n');
