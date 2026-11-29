# Kazanılmış Dopamin

## Ne bu?

"Kazanılmış dopamin" yöntemi için kişisel bir uygulama: günlük sabah rutini, sıkılma antrenmanı, haftalık beceri seansları ve anlık EMEK testi. Tüm veri sadece telefonunda durur, hiçbir sunucuya gönderilmez.

## Bahane Yakalayıcı

"Dur" ekranında, neye uzandığını yazdıktan sonra uygulama "Zihnin şu an hangi sebebi söylüyor?" diye sorar. Sebebi yazarsın ya da tek dokunuşla seçersin; uygulama o sebebi son 7 günde kaçıncı kez kullandığını gösterir. "Geçmiş" ekranında en sık kullandığın bahaneler listelenir. Sebep yazmak zorunlu değildir, "Sebep yok, geç" ile atlanabilir.

## GitHub Pages'te yayınlama

1. GitHub'da yeni bir depo oluştur (boş, README ekleme).
2. Dosyaları gönder:
   ```
   git remote add origin https://github.com/<kullanici-adi>/<depo-adi>.git
   git branch -M main
   git push -u origin main
   ```
3. Depoda Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, klasör: `/ (root)` → Save.
4. Yaklaşık bir dakika bekle.
5. Adres: `https://<kullanici-adi>.github.io/<depo-adi>/`

## Telefona kurma (Android, Chrome)

Adresi Chrome'da aç → ⋮ menüsü → "Ana ekrana ekle" / "Uygulamayı yükle". Ana ekrandaki simgeye uzun basarsan "Dur" kısayolu çıkar.

## Yedekleme

Veri sadece bu telefonda durur. Tarayıcı verisini temizlemek ya da uygulamayı kaldırmak veriyi siler. Ayarlar → "Yedek al" ile düzenli yedek al ve dosyayı Drive gibi bir yerde sakla.

## Güncelleme

Uygulama önce ağdan okur, çevrimdışıysa önbelleği kullanır: internet varken güncellemeler telefona kendiliğinden gelir; uygulamayı ikinci kez açınca yeni sürümü görürsün.

## Geliştirme

`npm test` testleri çalıştırır. Yerelde herhangi bir statik sunucu yeterli, örneğin `python -m http.server`.

## Yap Yap (mini oyun)

`yap-yap/` klasöründe 60 saniyelik bir oyun: "Çok konuşma, yap." Laf balonlarını patlat, iş balonlarını yap; iş kaçarsa ya da laf birikirse gevezelik göstergesi dolar. Adres: `https://<kullanici-adi>.github.io/<depo-adi>/yap-yap/`. Ayrı bir uygulama olarak telefona kurulabilir, en iyi skor sadece telefonda saklanır.

## Ajan (kendini geliştiren ajan)

`ajan/` klasöründe, Yap Yap oyununu oynayan sade bir ajan var. Ajanın 3 ayarı olur: işe öncelik, hız ve aciliyet. İlk nesil acemidir; her nesil ayarları biraz değiştirilmiş bir çocuk üretir, çocuk aynı 20 oyunda daha yüksek ortalama skor yaparsa yerine geçer, değilse elenir. 30 nesil sonunda ilk ve son nesil, evrimde hiç kullanılmayan 100 oyunda karşılaştırılır. Yapay zekâ modeli ya da internet kullanmaz; tamamen tarayıcıda çalışır. Adres: `https://<kullanici-adi>.github.io/<depo-adi>/ajan/`.
