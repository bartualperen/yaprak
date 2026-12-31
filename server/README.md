# Yaprak 3.3 kişisel eşitleme sunucusu

Bu paket tek kullanıcı ve tek arşiv içindir. Paylaşımlı bir hizmet değildir. Sunucu şifreli içeriği saklar. Aynı kurulum anahtarını kullanan her cihaz arşivi okuyabilir ve değiştirebilir.

## Linux kurulumu

Node.js 24 ve HTTPS için Caddy gerekir. Alan adını sunucuya yönlendir. Servisi ayrı, yetkisiz bir sistem kullanıcısı ile çalıştır. Aşağıdaki komutları sunucu klasöründe, boş bir veri dizini ile ilk kurulumda bir kez çalıştır.

```sh
umask 077
export YAPRAK_DATA="$HOME/.local/share/yaprak"
node yaprak.mjs --init
```

Ekranda bir kez gösterilen 64 karakterlik anahtarı parola yöneticine kaydet. Anahtar kaybolursa sunucu içeriği çözülemez. Sunucuda anahtarın kendisi tutulmaz. Servis çalışırken aynı YAPRAK_DATA yolunu kullan.

```sh
export YAPRAK_DATA="$HOME/.local/share/yaprak"
node yaprak.mjs
```

Süreklilik için systemd kullanıcı servisi örneğini kendi Node.js ve uygulama yollarına göre düzenle. Servisin varsayılan adresi 127.0.0.1 ve portu 8787. Tek işlem çalıştır. Portu internete açma.

Caddyfile örneğinde alan adını değiştir. Authorization başlığını veya istek gövdesini loglama.

```
sync.example.org {
    reverse_proxy /v1/snapshot 127.0.0.1:8787
}
```

## İlk bağlantı

1. Her cihazda önce **Diğer → Yedek al** ile dışarı bir kopya kaydet.
2. İlk cihazda **Diğer → Eşitleme ve yedek → Kendi sunucun** ekranını aç. Kök adresini (ör. https://sync.example.org) ve anahtarı gir. Eşitle'ye bas.
3. Başarı bildiriminden sonra aynı işlemi diğer cihazda yap. İlk cihazda yeniden eşitleyerek diğer cihazdan gelen değişiklikleri al.
4. İstersen otomatik eşitlemeyi açıp Eşitle'ye bas. Uygulama ön plandayken düzenleyici ve iletişim kutuları kapalıysa 5 dakikada bir kontrol edilir. Otomatik aktarım için anahtar uygulamanın yerel ayarlarında saklanır. Cihazın ekran kilidini ve disk şifrelemesini etkin tut.

## Sınırlar

- Kayıtlar ve dosyalar tek JSON arşivi olarak cihazda AES-GCM ile şifrelenir. İstek doğrulaması ayrı bir türetilmiş belirteç kullanır. HTTPS zorunludur. Geliştirme için yalnızca 127.0.0.1 istisnadır.
- Arşiv başına en fazla 48 MiB. Dosyaların Base64 kodlaması ve kayıtlar bu boyuta dahildir. Tam arşiv aktarımı mobil veri tüketebilir. Uygulama ayarları, yerel sürüm geçmişi ve yedek geçmişi aktarılmaz.
- Yeni zaman damgası önceliklidir. Aynı notun iki cihazdaki bağımsız düzenlemelerinde alternatif metin bir kopyada korunur. Ödeme veya ilaç gibi diğer kayıtlarda alan bazında birleştirme yoktur. Cihazların saatini otomatik tut.
- ETag uyuşmazsa yükleme durur. Yeniden eşitle. Sunucu bir sürüm geçmişi tutmaz. Veri dizinindeki auth ve snapshot dosyalarını düzenli olarak birlikte yedekle.
- Bağlantıyı kaldırmak yalnızca o cihazdaki bağlantı ayarlarını siler. Sunucudaki içeriği veya diğer cihazlardaki anahtarları silmez.
