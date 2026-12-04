# İstek: Ajan 15 → Ajan 16 (kayıt) — günlük hediye hakları şemaya

Günlük hediye meta'ya eklendi (`oyun/src/meta/odul.ts`). Kayıt yerleri:
- `gunlukHaklar.gunlukHediye: GunlukHak` — bedava hediye
- `gunlukHaklar.gunlukHediyeReklam: GunlukHak` — reklamla ek hediye

Fark: bu iki hakta `gun` **UTC** gün numarasıdır (`meta/odul.ts gunNoUtc`, YYYYAAGG); diğer haklar yerel gün.

İstenen:
1. `KayitV2.gunlukHaklar` tipine iki alanı ekle, `yeniKayit` varsayılanı `{ gun: null, sayi: 0 }`.
2. `kayitDenetle` gunlukHaklar döngüsüne ekle (eski kayıtta `kayitTamamla` varsayılanı doldurur; şema sürümü artmaz).
3. `GunlukHak.gun` belgesine "gunlukHediye* UTC" notu.

Şimdilik meta alanı kendisi yaratır ve yoksa "alınmadı" sayar; `kayitTamamla` bilinmeyen alana dokunmadığı için değer yeniden yüklemede korunuyor (`test/birim/meta/odul.test.ts`). Şemaya girince meta'daki `HediyeHaklari` dönüşümü kaldırılabilir; davranış değişmez.
