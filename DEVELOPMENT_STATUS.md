# Yaprak 3.3.0 · Derleme 47

Bu derleme 3.1.1, 3.1.2 ve 3.2 değişikliklerini içerir. Android ve Windows ortak arayüzü Chromium üzerinde test edildi. Node 24 sunucusu için server/README.md dosyasına bak.

- 50 otomatik test grubu ve ayrıca tests/resilience.cjs geçti. Ek bellek ölçümü tests/memory.cjs ile yapıldı.
- 10.000 etkinlik ve 5.000 not ile arama ve 100 geçiş denendi. Arama ve ilk yerleşim ilk çalışmada 321 ms, güncelleme sonrasında tek çalışmada 38 ms, toplu testte 84 ms sürdü. Geçişlerin 95. yüzdeliği toplu testte 79 ms oldu. Çalışma ortamı ve eşzamanlı yük değiştiği için sonuçlar cihaz garantisi vermez.
- Boş veriyle 20, 120 ve 220 görünüm değişiminde çöp toplama sonrası JS yığını sırasıyla 2553, 2850 ve 2855 KiB olarak ölçüldü. Her örnekte 406 DOM düğümü ve 108 olay dinleyicisi görüldü. Bu ölçümler GPU ve yerel uygulama belleğini kapsamaz.
- 500 sayfalık sentetik PDF üzerinde kaydırma ve son sayfada çizim kaydı, kesintiye uğrayan IndexedDB işlemleri, bozuk yedek, 22 px kök yazı boyutu, eş zamanlı not değişikliği ve şifreli ek aktarımı kontrol edildi.
- Fiziksel Android 16 ve Windows kurulumu, S Pen yan düğmesi, widget yerleşimi, gerçek Wi-Fi kesintisi, üretim HTTPS uç noktası, uzun süreli kullanım ve 60/120 Hz donanım ölçümleri açık kontrollerdir. Windows kurucusu imzasızdır.

# Yaprak 3.0.0 · Derleme 40

Sürüm boyunca Chromium’da 43 mevcut test ve tests/release40.cjs çalıştırıldı. Yeni test, geçici panelin sayfa genişliğini değiştirmemesini, sabitlemeyi, doz sayısını, beslenme seçimini, su kayıtlarını, azaltılmış hareketi, artık yıl geçişini ve ters aralık kaydını denetler. Yerel HTTP sunucusunun web dizinini 127.0.0.1:3000 üzerinden sunması ve CHROME değişkeninin Chromium’u göstermesi gerekir.

Beslenme sekmesinde aynı hafta içinde gün değişince menü ve haftalık şerit korunur. Sadece tarih etiketi ve güne bağlı içerik yeniden üretilir. 390 × 850 başsız Chromium, boş kayıt geçmişi, 35 seçim ve seçim başına altı kare aralığı ile yapılan iki ölçümde kare aralığı ortancası 16,7 ms, en uzun aralık sırasıyla 133,4 ve 16,8 ms oldu. Bu ölçüm fiziksel cihaz performansını göstermez.

Dağıtımdan önce cihaz kontrolü gerekir. Android 16 üzerinde önceki APK’dan yükseltme, doz ve odak widget’larının gece yarısı ve pil kısıtlaması altındaki güncellemesi, S Pen ve Wi-Fi eşleştirmesi denenmeli. Windows’ta kurulum, DWM, yüksek DPI ve uyku dönüşü doğrulanmalı. Windows kurucusu imzasızdır.

# Yaprak 3.0.0-beta.1 · Derleme 37

Pus paneli için Windows DWM malzemesi Electron üzerinden seçilir. Uygulama masaüstü görüntüsünü okumaz. Özel görselin küçültülmüş ve bulanık JPEG kopyası yalnız yerel tercihlerde saklanır. Yedek ve eşitleme kayıtlarına eklenmez. Sistem saydamlığı kapalıysa Windows efekt göstermeyebilir.

Genişlik 1100 piksel ve üzerindeki geniş Pus menüsünde ayarlanabilir. Sağ panel açıkken menü dar düzene geçer. Tercih pencere daraldığında silinmez. Takvim önbelleği en fazla dört aralık tutar ve kayıt sürümü değiştiğinde boşaltılır.

- `tests/beta-frame.cjs` genişlik, klavye, klasör ağacı, not hizası, özel görsel, Bugün kısayolu ve sürükleme akışlarını sınar.
- `tests/beta-calendar.cjs` örnek Windows köprüsüyle malzeme tercihini, 5.000 eski kayıtla tarih sınırlarını, tekrar istisnalarını ve önbellek geçerliliğini sınar.
- Cihazda ayrıca Windows saydamlığı, açık ve koyu masaüstünde okunabilirlik, %125 ve %150 ölçeklendirme, S Pen ve Android sistem hareketleri denenmeli.

# Yaprak 3.0.0-alpha.6 · Derleme 36

Seyahat fotoğrafları files içinde tutulur. photos alanı fotoğraf kimliklerini ayırır. Atlas bugünden sonraki rotaları hesaplamaya katmaz. Harita verisi Natural Earth 1:50m, kamu malı. tests/atlas.cjs kaydetme, damga, fotoğraf ve PNG akışını sınar.

# Yaprak 3.0.0-alpha.5 · Derleme 35

Uyku ölçümleri meas/uyku, ruh hâli hday.mood alanında tutulur. Günün en son saatli uyku ölçümü esas alınır. Beslenme ve uyku ortalamaları kayıtlı günlerle sınırlıdır. Health Connect bağlantısı yoktur. tests/wellness.cjs sağlık kartı ve kayıt tekrarını sınar.

# Yaprak 3.0.0-alpha.4 · Derleme 34

Alışveriş kayıtları grocery türünde tutulur. cents birim fiyatı kuruş olarak saklar. receipt aktarılan exp kaydının kimliğidir. tests/errands.cjs alışveriş, geri sayım ve abonelikleri doğrular.

# Yaprak 3.0.0-alpha.3 · Derleme 33

Seyahat kayıtları isteğe bağlı stops, oneWay, returnMode, files ve kuruş cinsinden budget alanları içerir. Harcamalar tripId ile bağlanır. Eski sürümlerde düzenlerken yeni alanlar kaybolabileceğinden eşitlemeden önce iki cihazı da güncelle. tests/travel-city.cjs şehir ve yan menü akışlarını sınar.

# Yaprak 3.0.0-alpha.2 · Derleme 32

Android sürüm kodu 32, Windows dosya sürümü 3.0.0.32. `trip` kaydının `date` ve `end` alanları yerel takvim günleridir. `from` ve `to` şehir kimlikleri, `mode` ulaşım türü, `pack` işaretli hazırlık listesi ve `notes` serbest metindir. Takvim, aynı kaydın istenen aralığa denk gelen günlerini hesaplar.

- `web/travel` altındaki model, Natural Earth kara verisi, flag-icons bayrakları ve çizim araçlarını uygulama ve bağımsız taslak paylaşır. Örnek yolculuklar yalnızca taslakta bulunur. Pasaport çizimi Seyahat açıldığında yüklenir.
- `tests/travel-app.cjs` ekleme, çakışma, düzenleme, işaretler, yeniden yükleme, Takvim, Bugün, arama, iki PNG, yedekten bağımsız oturuma dönme, silme ve geri almayı sınar. `tests/travel.cjs` çevrimdışı taslağı ve yıl sınırlarını sınar. `tests/study-sync.cjs` iki tarayıcı oturumuyla yerel eşitleme akışını denetler.
- Derleme 30 APK içindeki web arayüzüyle örnek not ve ödeme kaydedildi. Aynı tarayıcı profilinde derleme 32 bu kayıtları ve menü tercihini korudu. Derleme 30 yedeği boş bir tarayıcı profiline de yüklendi.
- Gerçek Android ve Windows cihazlarında kurulum, dosya indirme ve Wi-Fi bağlantısı ayrıca doğrulanmalı.

# Yaprak 3.0.0-alpha.1 · Derleme 31

Android sürüm kodu 31, Windows dosya sürümü 3.0.0.31. Yerel eşitleme protokolü aynı. `saving` ve `deposit` türleri ilk kez bu sürümde tanınıyor. Hedef tutarı ve hareketler kuruş cinsinden tam sayı. Hareketlerin `in` alanı hedef kaydını gösterir, böylece çöp kutusu kalıcı olarak boşaltıldığında hareketler de silinir.

- `web/js/deskFrame.js` ve `web/everyday.css` Pus biçeminde 820 pikselden itibaren ortak masaüstü başlığını ve 1100 pikselden itibaren geniş yan menüyü sağlar. Dar menü veya gün paneli açıldığında klasörler kitaplığa döner.
- `web/js/life.js` grafikleri, birikim işlemlerini ve kartları, `web/js/activity.js` karışım ve spor kayıtlarını yönetir. `meal` ve `work` şemaları değişmedi.
- Yerel web sunucusuyla `CHROME=/usr/bin/chromium node tests/life.cjs` çalıştır. Test kart etkileşimlerini, kaydı, geri yüklemeyi ve metin notları arasında geçişi doğrular.
- Windows kurulumunu ve fiziksel Android cihazı ayrıca denemek gerekiyor. Bağımsız seyahat prototipi paketlere dahil değil.

# Yaprak 2.0.1 · Derleme 30 · Deneme paketi

Android sürüm kodu 30, Windows dosya sürümü 2.0.1.30. Yerel eşitleme protokolü ve kayıt biçimi korunuyor.

- `web/js/tactile.js` ve `web/tactile.css` yüzey ve hareket tercihlerini yönetir. Sekme animasyonları yalnızca görünüm değiştiğinde tetiklenir. Düğmeler kalem girişini veya kaydırmayı yakalamaz.
- `web/js/tea.js` gerçek zamanlayıcıyı okur. Canvas çizimi dış görsel veya ağ bağlantısı gerektirmez. Görünmeyen fincan çizilmez. Sayfadan çıkarken çizim döngüsü, gözlemci, zaman aralığı ve sürükleme görseli temizlenir.
- `tests/tactile.cjs` fare, dokunma ve klavye ile çay seçimini, sayaç durumunu, su kaydını, azaltılmış hareketi, sade görünümü ve ayar kalıcılığını denetler. `tests/dose.cjs` kutu filtreleri, kayıt, geri alma ve stok değişimlerini üç ekran genişliğinde sınar.
- Fiziksel Android cihazda ve Windows kurulumundan sonra dokunmatik gecikmesi, pil tüketimi ve ekran ölçeklendirmesi ayrıca doğrulanmalı.

# Yaprak 2.0.0 · Derleme 29 · Deneme paketi

Çalışma dalı `feature/2.0`. Android sürüm kodu 29, Windows dosya sürümü 2.0.0.29. Yerel eşitleme protokolü değişmedi.

- `tests/calendar-appearance.cjs` dört temada 320–1366 piksel arasında sekiz ölçüyü, altı haftalık ayı, gün işaretlerini ve yeniden açılışta yazı boyutunu denetler. `tests/availability.cjs` gizli takvimler, geceye taşan etkinlikler, üst üste gelen saatler, ders, sınav, doz, görev, etkinlik ve çalışma oluşturmayı sınar.
- `tests/focus-clock.cjs` hazır süreleri, duraklatmayı, süre eklemeyi, yeniden yüklemeyi, tekil oturum kaydını ve bugünün ilk planını denetler. `tests/navigation-2.cjs` klasör seçimi, etiketler, komutlar ve kilitli belgelerin okuma geçmişinde gizlenmesini sınar.
- `tests/pdfedit.cjs` ve `tests/pdf-reader.cjs` doğrudan nesne seçimi, yazı, görsel, özgün sayfa, araçları gizleme, çift dokunma, sığdırma ve yeniden açmayı denetler. `tests/pdf-study.cjs` sayfa notu, kart, arama, PDF eki ve kaynak bağlantılı kesiti sınar.
- `tests/pdf-batch.cjs` aynı anda altı adet 120 sayfalık dosya yükler. Dört belgeli önbellek, kullanımda olan dosyaları serbest bırakmaz. İçe aktarma dört sayfalık gruplar halinde ilerler. Arama için nota kaydedilen metin 60.000 karakterle sınırlıdır.
- Yeni veriler sayfada `memo`, notta `pdfSource`, yerel ayarlarda `readRecent`, `readPage:…`, `calendarSize`, `calendarItems`, `slotMin` ve `slotPeriod` alanlarında tutulur. Kesit ve tekrar kartı bağlantıları sayfa numarası kullanır. Sonradan sayfalar yeniden sıralanırsa hedef değişebilir.
- Tarayıcı testleri yerel HTTP sunucusunda Chromium ile çalıştırılır. Gerçek S Pen, Android klavyesi, Windows kurulum ve güncellemesi, cihazlar arası Wi-Fi bağlantısı ve yazıcı doğrulamaları ayrı cihaz testi gerektirir.

# Yaprak 1.11.1 · Derleme 28 · Deneme paketi

Çalışma dalı `feature/1.11.1`. PDFium işlemleri sayfa başına bir worker içinde çalışır. Düzenleme sırasında okuyucunun tuvali kullanılır. Tamamlanan değişiklik yalnızca o sayfayı yeniden çizer. Çizim kuyruğu görünür ve yakın sayfaları izler. Sayfa sayacı ile yakınlaştırma odağı sıralı sayfa konumlarında ikili arama kullanır.

- `tests/pdfedit.cjs` metin alanı açıldığında sayfanın kaymadığını, Enter ve Esc işlemlerini, renk ve yazı tipini, görsel tutamaçlarını, klavye ile taşımayı, pano, kırpma, değiştirme, arama ve PDF çıktısını Chromium’da sınar.
- `tests/pdf-reader.cjs` 320, 390, 768 ve 1280 piksel genişlikte dokunma, yakınlaştırma, sığdırma, sayfa değiştirme, uygulama geri işlemi ve yıldızların yeniden açılışta korunmasını denetler.
- `tests/menu.cjs` dar ekranlarda iki yönlü sürüklemeyi ve menü ayarlarını kapsar. `tests/recovery.cjs` 50 sekme geçişi, yedekten dönüş ve 100 sayfalık PDF’de uzak sayfalara atlamayı içerir.
- Fiziksel Android ve Windows üzerinde klavyenin açılışı, S Pen, güncelleme kurulumu, bellek tüketimi ve cihazlar arası eşitleme için ayrıca doğrulama gerekir.

# Yaprak 1.11 · Derleme 27 · Deneme paketi

Çalışma dalı `feature/1.11`. Eşitleme protokolü değişmedi. Sağlık, takvim ve bildirimler mevcut doz kayıtlarını kullanır. `stockUsed` her alımda gerçekten düşülen miktarı tutar.

- `tests/dose.cjs` 320, 390 ve 1366 pikselde doz onayını, atlamayı, geri almayı, stok değişimini, gelecekteki günleri ve haftalık görünümü denetler.
- `web/lib/pdfium` dizininde `@embedpdf/pdfium@2.15.1` tarayıcı paketi, WebAssembly dosyası ve lisansları bulunur. PDF düzenleyicisi açıldığında bir web worker içinde yerel olarak yüklenir. Android ve Windows sunucuları .wasm dosyasını application/wasm ile sunar.
- Her düzenleme tek sayfalık bir PDF oluşturur. `pdfBase` özgün dosyaya işaret eder ve yedeğe dahil edilir. Not araması, içe aktarılan metinde düzenlenen sayfanın yerine yeni metni kullanır. Çok büyük PDF’lerde ilk içe aktarmadaki metin sınırı geçerlidir.
- `tests/pdfedit.cjs` 360 ve 1366 pikselde Türkçe yazı, arama, görsel değiştirme, taşıma, kırpma, boyutlandırma, silme, geri alma, yineleme, özgün sayfaya dönme ve iki sayfalık PDF çıktısını sınar.
- Gerçek Android cihazında WebView bellek kullanımı, bildirimden doz kaydı ve dokunsal geri bildirim, Windows üzerinde güncelleme kurulumu ve gerçek cihazlar arası dosya eşitlemesi ayrıca sınanmalı.

# Yaprak 1.10 · Derleme 26 · Deneme paketi

Çalışma dalı `feature/1.10`. Android WebView ve Windows Electron yapısı değişmedi. Ağ protokolünde değişiklik yok. Alan atamaları ve not bağlantıları kayıtlarla birlikte taşınır. Seçili alan ve renk tercihleri cihazda tutulur.

- `tests/daylight.cjs` çalışma alanı geçişini, bağlı kayıtları, komutları, Sıradaki kartını, renk kurallarını ve PDF ile defterin birlikte açılmasını Chromium’da sınar. Açılıştan sonra metin ve bağlantılar yeniden okunur.
- Alanlar görünüm filtresidir. Erişim denetimi veya şifreleme sağlamaz. Bildirimler ve zaman çakışmaları tüm kayıtlar üzerinden hesaplanır.
- Saate göre tema cihazın yerel saatini izler. Renk 07.00, 11.00, 17.00 ve 20.00’de değişir. Zemine göre seçim uygulama içindeki zeminlerle çalışır. İşletim sistemi duvar kâğıdına erişim istenmez.
- Gerçek cihazda özellikle Samsung klavyesi açıkken bölünmüş ekranı, S Pen ile PDF işaretlemeyi ve Windows’ta güncelleme kurulumunu ayrıca denetle.

# Yaprak 1.9.1 · Derleme 25 · Deneme paketi

Çalışma dalı `feature/1.9.1`. Yerel ağ eşitlemesi ve kayıt biçimleri korunuyor. Bu sürüm Pus temasını uygulama geneline yayıyor.

- `tests/surfaces.cjs` ile 320, 390, 1180 ve 1366 piksel genişliklerinde ayar araması, bölüm geçişi, tema kalıcılığı ve taşmalar denetlenir.
- `tests/windows-theme.cjs` yardımcı pencerelerde ton değişikliğini Chromium içinde örnek Electron verileriyle sınar. Gerçek Windows kurulumu ve Android donanımında son kontrol gerekir.

# Yaprak 1.9 · Derleme 24 · Deneme paketi

Çalışma dalı `feature/1.9`. Android WebView ve Windows Electron mimarileri korunuyor. Yerel ağ protokolü değişmedi. Formül ve tahta içeren notları düzenlemeden önce iki cihazı da güncelle. Eski sürümler yeni şekillerin veri alanlarını temizleyebilir.

- Markdown içe aktarımı 2 MB'a kadar metin ve temel biçimlendirmeyi destekler. Markdown dışa aktarımı ek dosyaları ve beyaz tahta içeriğini taşımaz. Tam aktarım için Yaprak yedeğini kullan.
- Tarayıcı testleri `tests/studio.cjs` içinde. Sürüm sorgusu denemesinde örnek GitHub yanıtı kullanılır. Gerçek Windows ve Android donanımında ayrıca doğrulanmalı.
- Yerel bağımlılıklar `web/lib/editor` içinde. KaTeX 0.16.47, Marked 17.0.6, Turndown 7.2.5 ve jsdiff 8.0.4 kullanıldı. Lisans dosyaları aynı dizinde. Markdown ve fark modülleri esbuild 0.27 ile ESM biçiminde paketlendi.
- Rust değerlendirmesi için Glassloom'un özel GPUI ve Windows D3D11 gereksinimleri ile Liora'nın kendi GPUI sürümü birlikte sınanmalı. Üretim paketlerine eklenmediler.

# Yaprak 1.8.1 · Derleme 23 · Deneme paketi

Yerel dal `fix/1.8.1`. Chromium'da 14 test grubu geçti. Yeni kontroller arasında iki tarayıcı oturumunda gelir eşitleme, başarısız kayıt, hasarlı yedek ve dosyalı geri yükleme var. Kalem yan düğmesi simülasyonunda silme ve yeniden yazma 360 ve 1366 pikselde doğrulandı. 50 sekme geçişi ile 100 sayfalık örnek PDF üzerinde 1, 31, 61, 100 ve tekrar 1. sayfalara erişim denendi.

Gerçek S Pen donanımı, Windows kurulumu, iki fiziksel cihaz arasında Wi-Fi ve uzun süreli yük testleri bekliyor.

# Yaprak 1.8 · Derleme 22 · Deneme paketi

Yerel çalışma dalı `feature/1.8`. Önceki çalışmanın kaynak kaydı `feature/1.7`. İnternet sunucusu eklenmedi. Gelir kayıtlarını eşitlemek ve geri yüklemek için iki cihazda da 1.8 kullan.

Chromium ile tests dizinindeki 13 senaryo grubu çalıştırıldı. Finans kontrolleri 320 ve 1366 pikselde, not ve çalışma kontrolleri 360 ve 1366 pikselde denendi. Yerleşim testleri 112 kontrol içeriyor.

Fiziksel cihazda doğrulanacaklar

- S22 Ultra Android 16 üzerinde mevcut uygulamanın üzerine kurulum, S Pen ve arka plandan dönüş.
- Windows üzerinde kurulum, mini sayaç, PDF ve yazıcı.
- Aynı Wi-Fi ağında iki cihaz arasında gelir ekleme, güncelleme ve silme. Yedekten geri yükleme.
- Uzun süreli PDF kullanımı ve gerçek cihaz performansı.

# Yaprak 1.6 geliştirme durumu

İlk deneme paketi derleme 16. Kararlı sürüm 1.5 derleme 15. Çalışma dalı `feature/1.6`.

## Deneme akışı

1. Diğer → Menüyü düzenle içinden Sağlık ve Ödemeler’i aç. Yeniden başlatınca seçimleri kontrol et.
2. Odaklan bölümünde bir klasör seç ve en az iki PDF ekle.
3. Çalışma masası düğmesine bas. Geniş ekranda yazı defteri PDF yanında açılır. Telefonda PDF çubuğundaki defter simgesi ile geçiş yapılır.
4. Bir cümle yaz, PDF değiştir, defteri kapatıp aç ve içeriği kontrol et. Sayaç ayrıca başlatılır.
5. Defter çubuğundaki çift okla aynı klasörden başka bir yazı notu seç.

## Teknik notlar

PDF ve metin notları mevcut kayıt biçimini kullanır. Ders başına PDF ve defter seçimi cihazda saklanır. Bölme oranı tüm paneller için ortaktır. Sync ve sunucu altyapısı kapsam dışıdır.

Sonraki denemede panel kapanışları, dokunmatik ve klavye davranışları, dar pencereler ve uzun ders adları incelenmeli. Tek kalem editörü olduğu için aynı anda iki bağımsız çizim yüzeyi desteklenmiyor. S Pen ve uygulama güncellemesi gerçek cihazda doğrulanmalı.

## Derleme 16 kontrol sonuçları

17 Android testi ve 112 yerleşim kontrolü geçti. Chromium ile desk, menu, study-sync, workspace, clipboard ve today testleri geçti. APK imzası önceki sürümle eşleşti. Windows paketindeki 265 dosya doğrulandı. Fiziksel Android ve Windows cihazlarında denenmedi. Windows yükleyicisi imzasız.

## 1.6 Beta 2 · Derleme 17

Odaklan → Kartlar ile metin kartları ve aralıklı tekrar, PDF seçiminden cevap aktarma, kaynak araması ve cihazda ders başına saklanan final hesabı eklendi. Yeni flash kayıtları için eski sürümlerle eşitleme doğrulanmadı. Ağ protokolü değişmedi. Kart kaydı, yeniden açma, final hesabı, masaüstü ve mobil kaynak araması, 112 yerleşim ve 17 Android testi geçti. PDF seçim hareketini fiziksel cihazda dene. Sonraki aşamada S Pen ve not editörüne odaklan.

## 1.6 Beta 3 · Derleme 18

Notlar → Tara ile önizleme ve döndürme. PDF, kalem notu, tarama ve Excel için Ctrl+P veya Seçenekler → Yazdır / Önizle. Baskı PDF’i görüntü tabanlıdır. Excel etkin sekmedeki değerleri aktarır. İşaretleme gizleme PDF ve tarama üzerindeki tüm katmanı kaldırır. Word sistem yazdırmasını kullanır. Chromium baskı, hücre aralığı, tarama, bölünmüş görünüm, pano, 112 yerleşim ve 17 Android testi geçti. Fiziksel yazıcı ve Android kamera akışı doğrulanmadı.
