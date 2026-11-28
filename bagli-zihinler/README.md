# Bağlı Zihinler

## Ne bu?

Okurun seçim yaptığı bir kitap. Yıl 2091; bütün insanların zihni birbirine bağlı ve bu birleşmenin içinden bir ruh doğuyor. Hikâyeyi ruh anlatıyor. Altı yerde ne yapacağına okur karar veriyor; seçimler ruhun görüntüsünü ve kitabın sonunu değiştiriyor (iki son var).

Ekranda ruhun canlı görüntüsü durur: yüzü durmadan değişir, gözleri hep aynıdır, sol avucunda kapanmayan bir boşluk vardır. Dokununca tepki verir.

Kaldığın yer ve seçimlerin sadece kendi cihazında durur, hiçbir sunucuya gönderilmez.

## Nerede açılır?

Bu klasör, Kazanılmış Dopamin ile aynı depoda ama ondan bağımsızdır. Depo GitHub Pages'te yayındaysa adres:

`https://<kullanici-adi>.github.io/<depo-adi>/bagli-zihinler/`

Telefonda Chrome ile açıp ⋮ → "Ana ekrana ekle" dersen ayrı bir uygulama gibi kurulur.

## Dosyalar

- `story.js` — kitabın metni: 12 bölüm, 6 seçim, 2 son. Metni değiştirmek için sadece bu dosya yeter.
- `state.js` — ilerleme, seçimler ve ruhun özellikleri (saf mantık).
- `soul.js` — ruhun çizimi (canvas).
- `app.js`, `styles.css`, `index.html` — arayüz.
- `sw.js`, `manifest.webmanifest`, `icons/` — çevrimdışı çalışma ve ana ekrana ekleme.

## Test

```
node --test "bagli-zihinler/tests/*.test.js"
```
