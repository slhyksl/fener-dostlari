# Gelir katmanı (Ajan 21)

- `tipler.ts` — `ReklamSaglayici`, `SatinAlmaSaglayici` arayüzleri. K5'te AdMob / Play Billing / StoreKit bunlara bağlanır.
- `ayar.ts` — `ekonomi.json` + `uzak/ayar.json` → `ReklamAyari`; 2.9 tabanlarına kıstırır (`REKLAM_SINIRLARI`, uzakSema.ts). Ürün kataloğu.
- `reklamPolitikasi.ts` — saf kurallar: `gecisKarari`, `odulluKarari`, `kalanOdullu`.
- `durum.ts` — sayaçlar, verilen işlem kimlikleri, sahip olunan ürünler (düz JSON, sürüm 1).
- `yonetici.ts` — ödül akışı (yalnızca `tamamlandi` ödüllenir, işlem kimliği bir kez), satın alma, geri yükleme, bekleyen işlemler, reklam bildirme.
- `sahteReklam.ts`, `sahteSatinAlma.ts` — DOM'suz sahte sağlayıcılar. `tarayici.ts` — DOM görünümü + localStorage + web kurulumu.

Kurallar (şartname 2.9, ekonomi.md §7, uyumluluk raporu d):
- Geçiş reklamı yalnızca `an: 'seviyeBitisiSonrasi'`; ilk oturumda, ilk 15 seviyede, günlük bulmacada, etkinlikte hiç; arada ≥ 180 sn VE ≥ 3 seviye; günde ≤ 8; ödüllü reklamdan sonra ≥ 60 sn (peş peşe reklam yok); Reklamsız/Destekçi varsa hiç.
- Ödüllü reklam yalnızca `oyuncuIstedi: true`; günde ≤ 20; ×2 günde ≤ 5; seri kurtarma ≤ 3; günlük hediye ≤ 1. Reklamsız ödüllüyü kapatmaz.
- Web üretim sürümünde satın alma kapalı (`etkin: false`), düğmeler gizlenir.
- "Uygunsuz reklamı bildir" (Apple 2.5.18): `bildirmeYolu`. Sahte sağlayıcı `oyunIci`. K5'te gerçek SDK'nın bildirme düğmesi resmi belgesinden doğrulanmadan `saglayiciDugmesi` seçilmez.
- Kişiselleştirilmiş reklam varsayılan kapalı (uyumluluk raporu, Ajan 35 isteği 5): K5'te SDK'ya kişiselleştirilmemiş reklam isteği verilir; nasıl verileceği SDK'nın resmi belgesinden doğrulanır.
