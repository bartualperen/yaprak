# Günce
Takvim, hatırlatıcı, not ve ödeme uygulaması (eski adı Yaprak). Tek web kodu (`web/`), üç kabuk.

- **Android:** [Yaprak.apk](Yaprak.apk) (dosya adı eski, içindeki Günce 1.2). Telefona gönder, dokun, “bilinmeyen kaynak” iznini ver. Android 8 ve üstü.
- **Windows:** `Gunce-Kurulum.exe`. İmzasız olduğu için SmartScreen uyarırsa “Ek bilgi” → “Yine de çalıştır”. Windows 10/11, 64 bit.
- **Eşitleme:** Windows'ta Diğer → Telefonla eşitle, telefonun kamerasıyla kare kodu okut. Aynı Wi-Fi, Windows'ta Günce açık.
- **Güncelleme:** Eski Yaprak'ın üstüne kur, veriler kalır. Telefonda eski widget'ları kaldırıp yeniden ekle.
- **S Pen:** Yan düğme varsayılan olarak siler (Kalem ayarları'ndan değişir). Uzaktan hareketler için telefonda Ayarlar → Gelişmiş özellikler → S Pen → Havalı eylemler altından Günce'yi aç. Hızlı ayarlara “Kalem notu” kutucuğu eklenebilir.

## 1.2'de değişenler
- Yeni ad: Günce.
- Widget'lar artık yükleniyor; önceden bileşen adları yanlış olduğu için beyaz kalıyorlardı.
- “Cihaza uy” temayı telefonun kendisinden alıyor. Tema değişince sayfa kaymıyor.
- Takvim izni reddedilince seçenek kapanıyor, bir daha sormuyor.
- PDF ve kalem notunda yakınlaştırma, kaydırma baştan yazıldı. Çift dokununca yakınlaşır.
- Takvimde ay, hafta ve gün parmağı izleyerek kayıyor; pencereler aşağı çekilince kapanıyor.
- Bankaların ve servislerin gerçek logoları.
- Sabah özeti bildirimi, kartlar için hesap kesim günü, önceki yıllarda aynı gün yazılanlar.

## Adı değişse de aynı kalanlar
Güncellemenin eski sürümün üstüne kurulması ve kayıtların bulunması için paket adı `app.yaprak`, Windows'ta program ve veri klasörü `Yaprak`, yedek dosyasındaki `"app":"yaprak"` işareti değişmedi.

## Derleme
- `android/build.sh` (`SDK=` klasöründe android.jar, res.jar, dx.jar). İmza: `android/imza.jks` ve `android/imza-parola.txt`. **Bunları kaybetme ve paylaşma:** aynı anahtar olmadan güncelleme eski sürümün üstüne kurulmaz. Anahtar bu depoda yok; derlemeden önce iki dosyayı `android/` içine koy.
- `windows/paket.sh` (Electron win32-x64, resedit, makensis).
- `android/test`: Robolectric testleri ve widget resimleri.
- `tools/logo.js` logoları `web/logos/` içine hazırlar, `tools/gen.js` listeyi ve simgeleri yazar.

## Kaynaklar
Arayüz simgeleri: Lucide (ISC). Yazı tipleri: Archivo, Arimo, Tinos (Google Fonts, açık lisanslı). Kitaplıklar: PDF.js, Mammoth, pdf-lib, fontkit, fflate, SheetJS, DOMPurify, qrcode-generator, perfect-freehand, Electron.

Banka logoları: [turkish-bank-logos-svg](https://github.com/murattahtaci/turkish-bank-logos-svg) derlemesi (bankaların kendi siteleri ve Wikimedia Commons; A&T Bank logosu CC BY-SA 4.0). Servis logoları: [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons) (Apache-2.0) ve [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0). Bulunamayanlarda Lawnicons (Apache-2.0) ve Arcticons (CC BY-SA 4.0) simgeleri renklendirildi. Küçük kutular için logoların amblemi kesildi. Bütün logolar sahiplerinin markasıdır, yalnız tanıtma amacıyla gösterilir; uygulamanın bu kurumlarla bağı yoktur.
