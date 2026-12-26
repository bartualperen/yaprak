# Yaprak
Takvim, hatırlatıcı, not ve ödeme uygulaması. Tek web kodu (`web/`), üç kabuk.

- **Android:** [Yaprak.apk](Yaprak.apk). Telefona gönder, dokun, “bilinmeyen kaynak” iznini ver. Android 8 ve üstü.
- **Windows:** `Yaprak-Kurulum.exe`. İmzasız olduğu için SmartScreen uyarırsa “Ek bilgi” → “Yine de çalıştır”. Windows 10/11, 64 bit.
- **Eşitleme:** Windows'ta Diğer → Telefonla eşitle, telefonun kamerasıyla kare kodu okut. Aynı Wi-Fi, Windows'ta Yaprak açık.
- **Güncelleme:** Eskisinin üstüne kur, veriler kalır. Telefonda eski widget'ları kaldırıp yeniden ekle.
- **S Pen:** Yan düğme varsayılan olarak siler (Kalem ayarları'ndan değişir). Uzaktan hareketler için telefonda Ayarlar → Gelişmiş özellikler → S Pen → Havalı eylemler altından Yaprak'ı aç. Hızlı ayarlara “Kalem notu” kutucuğu eklenebilir.

## 1.5'te değişenler
- **Odaklan → Ders programı:** Haftalık program, devamsızlık sayacı ve ders öncesi bildirimler bulunur. Resmî tatilde ders görünmez. Sınav sayacı, konu listesi, konuları kalan günlere dağıtan ve geciken oturumları yeniden dağıtan çalışma planı.
- **Harcamalar:** Fişin fotoğrafından tutar, tarih ve yer okunur (cihazda, internetsiz). Aylık bütçe, türe göre dağılım, Excel. Diğer → Fotoğraftan yazı ile her fotoğraftaki metin nota çevrilir.
- **Belgeler:** Araç muayenesi, trafik sigortası, kasko, ehliyet, pasaport, garanti ve benzerleri için bitiş takibi ve önceden hatırlatma. “Yenilendi” deyince yeni süre başlar.
- **Dosyalar:** Fotoğraf, konum ve nottan oluşan klasörler; PDF raporu.
- **Sesten yazı:** Notta söyleyerek yazma ve kaydı yazıya çevirme. Windows'ta ilk kullanımda 564 MB'lık paket iner, çözme bilgisayarda yapılır (en az 3 GB boş bellek). Telefonda tanımayı telefonun konuşma servisi yapar; hazır kaydı çevirmek Android 13 ister.
- **Tam siyah zemin (AMOLED):** Diğer → Görünüm → Zemin. Cam biçeminde de çalışır.
- Sağlık kartları boşluksuz diziliyor, Cam görünümünde ödeme takviminin son satırından geçen katman kalktı, simgenin üst köşesi koyu temada düzgün.
- Takvimde çok dolu gün artık alttaki haftanın üstüne taşmıyor.

## 1.4'te değişenler
- **Ders klasörü** için dersin yanındaki klasöre dokun. Mevcut bir Notlar klasörünü bağlayabilir veya yenisini oluşturabilirsin. Notlar içinden de “Bu klasörle çalış”ı seçebilirsin. Odaklan ekranında “Dosya ekle” ile birden fazla PDF seç. Sayı sırasını korumak için dosyalara “Bölüm 1”, “Bölüm 2” gibi adlar ver. Okuyucuda oklarla dosya değiştir, klasör adına dokunarak listeyi aç veya sayaçtan oturumu duraklat. Son okunan sayfa cihazda saklanır.
- **Notlar ve eşitleme:** Değişiklikler aynı Wi-Fi ağındaki cihazlar arasında aktarılır. İki cihaz da güncelse büyük dosyalar parçalar hâlinde gönderilir. Bağlantı kesilirse uygulama açıkken yeniden denenir. Aynı not iki yerde birden değişirse ikisi de saklanır, biri kopya olur. Açık not, üzerinde yazmıyorsan kendiliğinden yenilenir.
- **PDF:** Form doldurma, içindekiler, sayfa numarası, ölçü ve numara işaretleri; Windows'ta özgün dosyanın üzerine kaydetme.
- **Dosyalar:** Excel'de biçimi koruyarak düzenleme ve formüllerin yeniden hesaplanması, sunumda metin düzenleme, odt, rtf, epub, zip, kod ve metin dosyaları. Fotoğraf açınca doğrudan üzerine çizilir.
- **Sağlık:** İlaç saatleri ve kalan stok, doktor randevusu ve kontrol tarihi, öğün ve kalori, su, spor, ölçümler. Hepsi takvimde görünür.
- **Günlük:** Şifreli; PIN veya telefonda parmak iziyle açılır, kilitliyken takvimde izi olmaz. PIN unutulursa kurtarılamaz.
- **Araçlar:** QR ve barkod okuma, oluşturma; ses kaydı; odaklanma sayacı; saat ve Wi-Fi kuralları; alışkanlıkta haftalık hedef ve istatistik.
- **Görünüm:** Cam biçemi, zemin, vurgu rengi, yazı tipi ve boyu, köşe, sıklık, sekme seçimi.
- **Windows:** `Ctrl + Alt + Y` ile hızlı ekleme satırı, dosyaya sağ tık → Birlikte aç → Yaprak, bağlantıyla takvim aboneliği (telefonda da var), ödeme özetini Excel veya PDF alma.
- **Bildirimler:** Türe göre simge ve renk, “Aldım” ve “İçtim” düğmeleri. İstenirse hatırlatmalar “Yaprak” adlı yerel takvime yazılır, uyarıyı Samsung Takvim verir.

## 1.3'te değişenler
- Ay ve gün yaprakları köşesinden kıvrılıp spiralin arkasına dönüyor (`web/js/peel.js`). Art arda basınca yapraklar üst üste çevriliyor.
- Ödemeler: logolu, spiralli ay takvimi; tutar rakam rakam yuvarlanıyor. Güne basınca listedeki satırı gösteriyor.
- Kırmızı zeminlerin yerine sakin, açık bir görünüm; koyu temada da aynı.
- Windows: masaüstü widget'ı (Diğer → Görünüm), sağ tık menüsü, görev çubuğu simgesine sağ tıklayınca yeni kayıt.

## 1.2'de değişenler
- Widget'lar artık yükleniyor; önceden bileşen adları yanlış olduğu için beyaz kalıyorlardı.
- “Cihaza uy” temayı telefonun kendisinden alıyor. Tema değişince sayfa kaymıyor.
- Takvim izni reddedilince seçenek kapanıyor, bir daha sormuyor.
- PDF ve kalem notunda yakınlaştırma, kaydırma baştan yazıldı. Çift dokununca yakınlaşır.
- Takvimde ay, hafta ve gün parmağı izleyerek kayıyor; pencereler aşağı çekilince kapanıyor.
- Bankaların ve servislerin gerçek logoları.
- Sabah özeti bildirimi, kartlar için hesap kesim günü, önceki yıllarda aynı gün yazılanlar.

## Derleme
- `android/build.sh` (`SDK=` klasöründe android.jar, res.jar, dx.jar). İmza: `android/imza.jks` ve `android/imza-parola.txt`. **Bunları kaybetme ve paylaşma:** aynı anahtar olmadan güncelleme eski sürümün üstüne kurulmaz. Anahtar bu depoda yok; derlemeden önce iki dosyayı `android/` içine koy.
- `windows/paket.sh` (Electron win32-x64, resedit, makensis). `STT=` klasöründe açılmış npm paketleri `sherpa-onnx-node@2.0.4`, `sherpa-onnx-win-x64@2.0.4`, `seek-bzip@2.0.0` (her biri `<ad>/package`) ve sherpa-onnx `asr-models` sürümündeki `silero_vad.onnx` olmalı.
- `android/test`: Robolectric testleri ve widget resimleri.
- `tools/logo.js` logoları `web/logos/` içine hazırlar, `tools/gen.js` listeyi ve simgeleri yazar.
- `web/lib/ocr/worker.min.js` içinde tek değişiklik var: dil verisi doğrudan verildiğinde `l.data` yerine `l.code` kullanılıyor (tesseract.js 7.0.0 hatası).

## Kaynaklar
Arayüz simgeleri: Lucide (ISC). Yazı tipleri: Archivo, Arimo, Tinos (Google Fonts, açık lisanslı). Kitaplıklar: PDF.js, Mammoth, pdf-lib, fontkit, fflate, SheetJS, ZXing (Apache-2.0), DOMPurify, qrcode-generator, perfect-freehand, Electron, Tesseract.js ve Tesseract Türkçe modeli (Apache-2.0), sherpa-onnx (Apache-2.0), OpenAI Whisper turbo (MIT), Silero VAD (MIT), seek-bzip (MIT).

Banka logoları: [turkish-bank-logos-svg](https://github.com/murattahtaci/turkish-bank-logos-svg) derlemesi (bankaların kendi siteleri ve Wikimedia Commons; A&T Bank logosu CC BY-SA 4.0). Servis logoları: [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons) (Apache-2.0) ve [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0). Bulunamayanlarda Lawnicons (Apache-2.0) ve Arcticons (CC BY-SA 4.0) simgeleri renklendirildi. Küçük kutular için logoların amblemi kesildi. Bütün logolar sahiplerinin markasıdır, yalnız tanıtma amacıyla gösterilir; uygulamanın bu kurumlarla bağı yoktur.
