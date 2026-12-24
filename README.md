# Yaprak
Takvim, hatırlatıcı, not ve ödeme uygulaması. Tek web kodu (`web/`), üç kabuk.

- **Android:** [Yaprak.apk](Yaprak.apk). Telefona gönder, dokun, “bilinmeyen kaynak” iznini ver. Android 8 ve üstü.
- **Windows:** `Yaprak-Kurulum.exe`. İmzasız olduğu için SmartScreen uyarırsa “Ek bilgi” → “Yine de çalıştır”. Windows 10/11, 64 bit.
- **Eşitleme:** Windows'ta Diğer → Telefonla eşitle, telefonun kamerasıyla kare kodu okut. Aynı Wi-Fi, Windows'ta Yaprak açık.

- **Güncelleme:** 1.1'i 1.0'ın üstüne kur, veriler kalır.
- **S Pen:** Yan düğme varsayılan olarak siler (Kalem ayarları'ndan değişir). Uzaktan hareketler için telefonda Ayarlar → Gelişmiş özellikler → S Pen → Havalı eylemler altından Yaprak'ı aç. Hızlı ayarlara “Kalem notu” kutucuğu eklenebilir.

## Derleme
- `android/build.sh` (`SDK=` klasöründe android.jar, res.jar, dx.jar). İmza: `android/imza.jks` ve `android/imza-parola.txt`. **Bunları kaybetme ve paylaşma:** aynı anahtar olmadan güncelleme eski sürümün üstüne kurulmaz. Anahtar bu depoda yok; derlemeden önce iki dosyayı `android/` içine koy.
- `windows/paket.sh` (Electron win32-x64, resedit, makensis).
- `android/test`: Robolectric testleri ve widget resimleri.

## Kaynaklar
Simgeler: Lucide (ISC), Lawnicons (Apache-2.0), Arcticons (CC BY-SA 4.0). Yazı tipleri: Archivo, Arimo, Tinos (Google Fonts, açık lisanslı). Kitaplıklar: PDF.js, Mammoth, pdf-lib, fontkit, fflate, SheetJS, DOMPurify, qrcode-generator, perfect-freehand, Electron.
Banka ve servis logoları sahiplerinin markasıdır.
