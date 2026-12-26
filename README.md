# CHESS EVOLUTION

Mevcut ceviz-krem satranç kimliği korunarak güncellenmiş PWA.

## Çalışan bölümler
- Bilgisayara karşı oyun ve aynı cihazda iki kişilik oyun
- Süre kontrolleri, hamle geri alma ve tahta çevirme
- Yasal hamlelerle kontrol edilen taktik alıştırmaları
- İlerleme durumu saklanan kısa eğitim dersleri
- Tahtaya uygulanabilen açılış örnekleri
- Tamamlanan maçlardan temel analiz özeti
- Tarayıcıda saklanan oyun geçmişi ve PGN dışa aktarma
- Yerel profil istatistikleri ve tahta görünüm tercihleri

## Çalıştırma
Dosyaları aynı klasörde tutun ve bir yerel web sunucusu üzerinden `index.html` dosyasını açın. Uygulama chess.js modülünü jsDelivr üzerinden yükler; bu nedenle oyun kuralları ve bilgisayar rakibinin ilk yüklemesi için internet gerekir.

## Sınırlar
- Çevrimiçi eşleştirme ve hesap senkronizasyonu için sunucu/backend henüz ekli değil.
- Stockfish dosyaları pakette yoksa dahili minimax rakip kullanılır.
- Analiz bölümü motor destekli derin analiz değil; maç özeti, taş alma ve şah sayımıdır.
- Profil, puan ve geçmiş yalnızca mevcut tarayıcıda saklanır.
