# CHESS EVOLUTION — güncellenmiş PWA

## Bu sürümde
- Mevcut ceviz-krem tahta ve koyu-altın görünüm korunmuştur.
- Bilgisayara karşı oyun ve aynı cihazda iki kişilik oyun.
- Beyaz/siyah tarafını seçme.
- 1+0, 3+0, 5+0, 10+0 ve 15+0 süre seçenekleri.
- Hamle geri alma, tahta çevirme, terfi seçimi ve cihazda saklanan yerel seviye puanı.
- Stockfish 19 Lite Single dosyaları eklendiğinde güçlü motor desteği.

## Stockfish kurulumu
Bu ZIP'e Stockfish motor ikilisi dahil değildir. `engine` klasörü oluşturup `stockfish-19-lite-single.js` ve `stockfish-19-lite-single.wasm` dosyalarını ekleyin. İkisi aynı klasörde olmalıdır. Motor yoksa uygulama dahili basit rakiple çalışır.

## Gerçek çevrimiçi oyun hakkında
Çevrimiçi oyuncu eşleştirme bu pakette aktif değildir. Gerçek zamanlı çevrimiçi oyun için güvenilir bir signaling/matchmaking servisi, oda yönetimi ve bağlantı kopması yönetimi gerekir. Arayüz bunu açıkça belirtir; çevrimiçi oynanıyormuş gibi sahte özellik sunmaz.

## Yayınlama
Dosyaları GitHub Pages deposunun kök dizinine yükleyin. `Settings > Pages > Deploy from a branch` üzerinden `main` ve `/ (root)` seçin. İlk açılışta internet gerekir; sonrasında önbelleklenen kaynaklar çevrimdışı açılabilir.

## Lisans
Stockfish GPL-3.0 lisanslıdır. Dağıtımda lisans koşullarına uyun.
