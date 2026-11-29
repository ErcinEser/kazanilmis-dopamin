# Yap Yap: Android ve Steam paketleri

Bu klasör oyunu paketler; oyunun kendisi `../yap-yap` klasöründedir.
Paketleri GitHub kendisi derler: depoda **Actions → Yap Yap paketleri** → son çalışma → **Artifacts**.

- `yap-yap-android-apk`: telefona kurulabilen deneme paketi
- `yap-yap-steam-Windows`, `yap-yap-steam-Linux`: Steam'e yüklenecek klasörler

## Android telefonda denemek

1. `yap-yap-android-apk` dosyasını telefona indir ve aç.
2. Telefon "bilinmeyen kaynak" uyarısı verirse bu dosya için izin ver.
3. Bu bir deneme paketi; Google Play'e yüklenecek imzalı paket 3. aşamada hazırlanacak.

## Steamworks'te yapılacak ayarlar (Steam hesabı açılınca)

1. **App ID:** Steam'in verdiği numarayı bana söyle; `steam_appid.txt` içindeki `480` (Steam'in deneme numarası) onunla değişecek.
2. **Başarımlar** (Stats & Achievements): aşağıdaki "API Name"leri birebir aynı yaz.

| API Name | Türkçe ad | İngilizce ad |
| --- | --- | --- |
| FIRST_VIDEO | İlk video | First video |
| STREAK_10 | Durmak yok | Unstoppable |
| SCORE_100 | Yüzlük | Century |
| NO_MISS | Hiçbir iş kaçmadı | Nothing slipped |
| NO_TALK | Laf yok | No small talk |
| NOT_FOOLED | Kandırılamaz | Can't fool me |
| SUBS_1K | 1 bin abone | 1K subscribers |
| SUBS_100K | Gümüş plaket | Silver plaque |
| SUBS_1M | Altın plaket | Gold plaque |
| ALL_CHAPTERS | Her telden | Jack of all trades |

3. **Steam Bulut** (Cloud → Auto-Cloud): şu iki kök klasörü ekle, dosya adı `save.json`.

| İşletim sistemi | Root | Subdirectory | Pattern |
| --- | --- | --- | --- |
| Windows | WinAppDataRoaming | Yap Yap | save.json |
| Linux / Steam Deck | LinuxXdgConfigHome | Yap Yap | save.json |

4. **Çalıştırma ayarları** (Installation → General): Windows için `Yap Yap.exe`, Linux için `yap-yap-native` (`linux-unpacked` klasörünün içindeki dosya).

## Geliştirici notları

- `npm run android:build`: Android SDK kuruluysa APK'yı bu bilgisayarda derler.
- `npm run steam:start`: masaüstü sürümünü açar. `npx electron . --smoke` oyunu açıp "Oyna"ya basar ve çalıştığını doğrular.
- Oyun kodu değişince `npm run copy` web dosyalarını `www` klasörüne yeniden kopyalar.
