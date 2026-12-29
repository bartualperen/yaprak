# Yaprak 3.0 · Everyday

Başlangıç sürümü 2.0.1 (Derleme 30). Geliştirme dalı `feature/everyday-3`. Her aşamada küçük, sınanabilir bir akış tamamlanacak. Yerel eşitleme ve eski kayıtlar korunacak. Sunucu geçişi bu çalışmanın dışında.

## 1. Altyapı ve tasarım karşılaştırması

- [x] Mevcut Bugün ekranının kart düzenini, masaüstü panelini, ders bağlantılarını ve okuma geçmişini incele.
- [x] Kart sırası ve gizlilik ayarlarında yinelenen, eski ya da bozuk değerleri atla. Günlük programı görünür tut. Gizlenmiş kartlar için gereksiz işlemleri önle.
- [x] Bugün ve masaüstü panelinde kilitli notları ve çalışma alanı dışındaki kayıtları ele. Son notları bulurken bütün kitaplığı sıralama.
- [x] Aynı örneklerle Natural, Crystal ve Paper seçeneklerini Bugün, Takvim, Notlar ve Finans için karşılaştır.
- [ ] Ana malzemeyi seç. Renkler, kart kenarları, metin kontrastı, hareket biçimi ve küçük ekran kullanımı birlikte değerlendirilecek.

Prototipleri `node prototypes/everyday/build.cjs /tmp/Yaprak-3.html` ile tek bir HTML dosyasında üret. Dar ekranlarda üst düğmeler tasarımı değiştirir. Geniş ekranda **Yan yana** üç mobil düzeni gösterir. Tek tasarım seçildiğinde masaüstü yerleşimi açılır. Örnek tarih, hava, belgeler ve bakiye sabittir. Değişiklikler yalnızca o sayfanın belleğindedir. Bu dosyalar Android ve Windows paketlerine dahil edilmez.

## 2. Seçilen tasarımı uygulamaya bağlama

- [ ] Seçilen tasarımın renklerini, yazı boyutlarını, düğmelerini ve hareketlerini ortak bileşenlere taşı. Klasik görünümü ve cihazın azaltılmış hareket tercihini koru.
- [ ] Önce Bugün ekranını gerçek verilerle çalıştır. Açılış tercihi, gizlenen kartlar, sıralama, çalışma alanı ve boş durumları doğrula. Hava durumu verisi yokken kartı gizle.
- [ ] Bugün, Planla, Notlar, Yaşam ve Diğer düzenini mevcut menü tercihlerini koruyarak uygula. Sık kullanılan modüller sabitlenebilsin. Telefon ve masaüstünde ayrı gezinme düzenleri kullan.
- [ ] Bir faturanın durumunu Bugün, Takvim ve Finans arasında tek kayıt üzerinden göster. Geri alma ve tekrarlayan faturaları test et. Ödeme tek başına ikinci bir gider yaratmamalı.

## 3. Günlük akışlar

- [ ] Hızlı ekleme, Türkçe tarih ve saat önerileri, görev grupları, rutinler, özel günler, boş zaman ve çakışma yönetimi.
- [ ] Ders merkezi, sıralı belgeler, okuma konumu, sayaç ve çalışma kartları. PDF, kalem, OCR ve yapıştırma işlemlerini koru.
- [ ] Sağlık, su, ilaç, stok ve alışkanlık bahçesi. Doz göstermek kayıt oluşturmamalı.
- [ ] Finans, bütçe, abonelikler, taksit, ortak hesap, birikim, alışveriş listesi, garanti ve belge süreleri.
- [ ] Arama, paylaşım ve kullanıcı onaylı otomasyonlar. İsteğe bağlı araçlar için kargo, ev işleri, yemek planı, kitaplık, araç ve seyahat kayıtlarını değerlendir.

## 4. Platform ve yayın kontrolleri

- [ ] Android widget ve bildirimleri, S Pen, Windows yan paneli ve kısayolları. Fiziksel cihaz sonuçlarını tarayıcı testlerinden ayrı kaydet.
- [ ] 2.0.1 verilerinden yükseltmeyi, yedekten dönmeyi, Wi-Fi kopmasını, yeniden açılışı, büyük PDF'leri, düşük güç modunu ve çevrimdışı kullanımı dene.
- [ ] Açık, koyu ve AMOLED temaları, uzun Türkçe içerikleri, 320–1920 piksel aralığını, klavye ve dokunma davranışını kontrol et. Testler ve paket bütünlüğü doğrulandıktan sonra sürüm adayı hazırla.
