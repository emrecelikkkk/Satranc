# CHESS EVOLUTION — GitHub Pages PWA

Telefon ana ekranına kurulabilen çevrimdışı satranç uygulaması iskeleti.

## 1) Stockfish motorunu ekle (zorunlu)
Uygulama güçlü rakip olarak Stockfish 19 Lite Single kullanır. Motor dosyaları bu pakete dahil değildir; lisans ve dosya boyutu nedeniyle ayrı eklenir.

1. GitHub'da `stockfish` npm paketinin `19.0.2` sürümünü aç: https://www.npmjs.com/package/stockfish
2. Paket içinden şu iki dosyayı indir:
   - `stockfish-19-lite-single.js`
   - `stockfish-19-lite-single.wasm`
3. Projede `engine` adlı klasör oluştur ve iki dosyayı içine yükle. İsimlerini değiştirme. `.js` ile `.wasm` aynı klasörde bulunmalı.

Motorun tek iş parçacıklı Lite sürümü, modern mobil tarayıcılarda COOP/COEP başlığı gerektirmeden çalışacak şekilde tasarlanmıştır. Ayrıntı: https://github.com/nmrugg/stockfish.js

## 2) GitHub Pages'e yayınla
1. GitHub'da yeni, herkese açık bir repository oluştur.
2. Bu ZIP'in içeriğini (klasörün kendisini değil, içindeki dosyaları) repository ana dizinine yükle.
3. `Settings > Pages > Deploy from a branch > main > /(root) > Save` seç.
4. Yayınlanan `https://KULLANICI.github.io/REPO/` adresini Android Chrome'da aç.
5. Sayfa ilk kez tamamen yüklendikten sonra Chrome menüsünden **Ana ekrana ekle / Uygulamayı yükle** seç.
6. Uçak modunda açıp test et.

## Önemli dürüstlük notları
- Stockfish dosyaları eklenmeden bilgisayar rakibi çalışmaz.
- `chess.js` kural kütüphanesi ilk yüklemede jsDelivr üzerinden gelir; servis çalışanı desteklenen yanıtları önbelleğe alır. İlk açılışta internet gerekir.
- Bu ilk sürüm adaptif puan/depth ayarını sonuçlara göre değiştirir; gerçek performans kalibrasyonu için çok sayıda oyun ve test gerekir. "Seviyeni kusursuz ölçer" garantisi değildir.
- PWA, APK gibi imzalı yerel Android paketi değildir. GitHub hesabını koru, repository'yi yalnızca güvendiğin kodla güncelle. Hiçbir yazılım için hacklenemez garantisi verilemez.
- Stockfish GPL-3.0 lisanslıdır. Dağıtım yaparken lisans ve kaynak kod yükümlülüklerine uy.


## v4 tahta görünümü
- Tam eşit 8x8 kareli ceviz-krem ahşap desen.
- Taş seçimi ve hamle işaretleri karelerin ahşap dokusunu değiştirmez; yalnızca ince çerçeve/nokta katmanı kullanır.
- Eski servis çalışanı önbelleği v4'te temizlenir.
- Taşlar klasik satranç Unicode glifleriyle çizilir.
