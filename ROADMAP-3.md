# Yaprak 3.0 · Everyday

Başlangıç sürümü 2.0.1 (Derleme 30). Geliştirme dalı `feature/everyday-3`. Her aşamada küçük, sınanabilir bir akış tamamlanacak. Yerel eşitleme ve eski kayıtlar korunacak. Sunucu geçişi bu çalışmanın dışında.

## 1. Altyapı ve tasarım karşılaştırması

- [x] Mevcut Bugün ekranının kart düzenini, masaüstü panelini, ders bağlantılarını ve okuma geçmişini incele.
- [x] Kart sırası ve gizlilik ayarlarında yinelenen, eski ya da bozuk değerleri atla. Günlük programı görünür tut. Gizlenmiş kartlar için gereksiz işlemleri önle.
- [x] Bugün ve masaüstü panelinde kilitli notları ve çalışma alanı dışındaki kayıtları ele. Son notları bulurken bütün kitaplığı sıralama.
- [x] Aynı örneklerle Natural, Crystal ve Paper seçeneklerini Bugün, Takvim, Notlar ve Finans için karşılaştır.
- [x] İlk alfada Pus biçemini temel al. Masaüstünde gökyüzünden yeşile geçen yan panel ve sade çalışma alanı, telefonda renkli günlük kartlar ve mevcut alt menü kullanılıyor.

Prototipleri `node prototypes/everyday/build.cjs /tmp/Yaprak-3.html` ile tek bir HTML dosyasında üret. Dar ekranlarda üst düğmeler tasarımı değiştirir. Geniş ekranda **Yan yana** üç mobil düzeni gösterir. Tek tasarım seçildiğinde masaüstü yerleşimi açılır. Örnek tarih, hava, belgeler ve bakiye sabittir. Değişiklikler yalnızca o sayfanın belleğindedir. Bu dosyalar Android ve Windows paketlerine dahil edilmez.

## 2. Seçilen tasarımı uygulamaya bağlama

### Derleme 31 · 3.0.0-alpha.1

- [x] Pus biçeminde her ana sekmeye gezinme yolu ve ortak ekleme, arama ve menü düzenleme düğmelerini ekle.
- [x] Geniş menüde seçilen klasörün son altı kilitsiz notunu göster. Metin notundan diğerine geçerken bekleyen düzenlemeyi kaydet. Paneli gizleme ve daraltmayı koru.
- [x] Bugün ekranına gizlenebilir ve taşınabilir günlük kart grubu ekle. Verileri mevcut gelir, ödeme, harcama, spor ve beslenme kayıtlarından hesapla.
- [x] Son yedi günün harcama grafiği, geçmiş haftalara geçiş, birikim hedefi, para ekleme ve çekme işlemlerini bağla. Birikimi gelir veya gider olarak iki kez sayma.
- [x] Ağırlık seçme, kablo çekme, tekrar sayma ve karışım hazırlama işlemlerini Sağlık kayıtlarına bağla. Kaydetmeden kapanan ekranda yeni kayıt oluşturma.
- [ ] Sonraki cihaz denemesinde S Pen, dar pencere, Windows ölçeklendirme, Android hareket ayarı ve iki gerçek cihaz arasında birikim kayıtlarını kontrol et.

### Sonraki aşamalar

- [ ] Seçilen tasarımın renklerini, yazı boyutlarını, düğmelerini ve hareketlerini ortak bileşenlere taşı. Klasik görünümü ve cihazın azaltılmış hareket tercihini koru.
- [x] Önce Bugün ekranını gerçek verilerle çalıştır. Açılış tercihi, gizlenen kartlar, sıralama, çalışma alanı ve boş durumları doğrula. Hava durumu verisi yokken kartı gizle.
- [ ] Bugün, Planla, Notlar, Yaşam ve Diğer düzenini mevcut menü tercihlerini koruyarak uygula. Sık kullanılan modüller sabitlenebilsin. Telefon ve masaüstünde ayrı gezinme düzenleri kullan.
- [ ] Bir faturanın durumunu Bugün, Takvim ve Finans arasında tek kayıt üzerinden göster. Geri alma ve tekrarlayan faturaları test et. Ödeme tek başına ikinci bir gider yaratmamalı.

### 3.0 Beta 1 · Derleme 37

- [x] Geniş menünün boyutunu sakla, Windows arka plan efektlerini ve yerel fotoğraf seçimini ekle.
- [x] Bugün kartlarını ve ana menüdeki bölümleri sürükleyerek sırala. Telefonda Bugün sekmesini isteğe bağlı göster.
- [x] Çok günlük kayıtların aralık sınırlarını, gezinirken önbelleği ve azaltılmış hareket davranışını test et.
- [ ] Windows 11 cihazında Acrylic ve Mica malzemelerini sistem saydamlığı açık ve kapalıyken dene. Android’de gerçek dokunma, kalem ve kenardan geri hareketlerini dene.

## 3. Günlük akışlar

- [ ] Hızlı ekleme, Türkçe tarih ve saat önerileri, görev grupları, rutinler, özel günler, boş zaman ve çakışma yönetimi.
- [ ] Ders merkezi, sıralı belgeler, okuma konumu, sayaç ve çalışma kartları. PDF, kalem, OCR ve yapıştırma işlemlerini koru.
- [ ] Sağlık, su, ilaç, stok ve alışkanlık bahçesi. Doz göstermek kayıt oluşturmamalı.
- [ ] Finans, bütçe, abonelikler, taksit, ortak hesap, birikim, alışveriş listesi, garanti ve belge süreleri.
- [ ] Arama, paylaşım ve kullanıcı onaylı otomasyonlar. İsteğe bağlı araçlar için kargo, ev işleri, yemek planı, kitaplık ve araç kayıtlarını değerlendir.

### Yaşam → Seyahat günlüğü

İsteğe bağlı bir bölüm. Seyahatleri elle gir. Konum izni veya arka planda takip gerekmiyor.

- [x] Bağımsız taslakta yılın on iki ayını bayraklarla göster. Aya dokunarak gün ayrıntısını aç. İstenirse boş günlerde Türkiye bayrağı göster. Bu görsel seçim istatistikleri değiştirmesin.
- [x] Yıllık pasaportta rotaları, farklı varış ülkelerini ve şehirlerini, gezi günlerini, uçuşları ve tahmini kilometreyi göster. Pasaport ve takvim görsellerini ayrı PNG dosyaları olarak dışa aktar.
- [x] Örnek gidiş dönüş kayıtlarında uçak, tren, otobüs, araba ve gemiyi ayır. Bir güne iki seyahat yazmayı engelle. Yılbaşını geçen yolculukta günleri ve uçuşları ilgili yıla dağıt.
- [x] Derleme 32 ile seyahati tek kayıt olarak Takvim, Bugün ve aramaya bağla. Eski yedeklerde seyahat kayıtlarının bulunmaması normal.
- [x] Yıllık pasaportu ve bayraklı takvimi mobil ve masaüstü uygulamasına ekle. Türkiye'deki 81 il ve çevrimdışı yurt dışı seçenekleriyle çalış.
- [x] Her seyahate not ve işaretlenebilir hazırlık listesi ekle. Düzenlemede korunan maddelerin işaretlerini sakla.
- [x] İki tarayıcı oturumu arasında ilk aktarımı, hazırlık listesi güncellemesini ve silme işlemini doğrula. Derleme 30 yedeğini ve seyahat içeren derleme 32 yedeğini ayrı profillere yükle.
- [ ] Gerçek telefon ve bilgisayar arasında yerel eşitlemeyi, Android dosya kaydını ve Windows kurulumunu ayrıca dene.
- [x] Tek yön, çok duraklı rota, şehir takvimi, bilet ekleri ve seyahat bütçesi.
- [x] Çevrimdışı dünya ve Türkiye haritası, şehir damgaları, fotoğraflı anılar ve bugüne kadar olan seyahatlerin pasaportu.
- [ ] Aynı gün farklı ülkelere geçişi, saat dilimlerini ve gerçek uçuş süresini bilet saatleriyle ele al. Şehir seçimini genişlet.
- [ ] Mevcut belgeleri, rezervasyonları, günlük notlarını geziye bağla. Paylaşılacak kartta kişisel belgeleri ve rezervasyon numaralarını gizli tut.

Taslağı üretmek için `node prototypes/travel/build.cjs /tmp/Seyahat.html` çalıştır. Örneklerin yerini kendi denemelerinle değiştirmek için **Denemeyi sıfırla → Boş bir takvimle başla** seçeneğini kullan. Değişiklikler yalnızca sayfa belleğindedir. Harita Natural Earth 1:110m kara verisinden örneklenmiştir. Bayraklar flag-icons 7.3.2 (MIT) paketinden gelir. `tests/travel.cjs` derlenmiş çevrimdışı dosyayı denetler.

## 4. Platform ve yayın kontrolleri

- [ ] Android widget ve bildirimleri, S Pen, Windows yan paneli ve kısayolları. Fiziksel cihaz sonuçlarını tarayıcı testlerinden ayrı kaydet.
- [ ] 2.0.1 verilerinden yükseltmeyi, yedekten dönmeyi, Wi-Fi kopmasını, yeniden açılışı, büyük PDF'leri, düşük güç modunu ve çevrimdışı kullanımı dene.
- [ ] Açık, koyu ve AMOLED temaları, uzun Türkçe içerikleri, 320–1920 piksel aralığını, klavye ve dokunma davranışını kontrol et. Testler ve paket bütünlüğü doğrulandıktan sonra sürüm adayı hazırla.
