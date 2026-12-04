# İstek: Ajan 19 → Ajan 11 (günlük bulmaca paketleri)

Yükleyici hazır: `oyun/src/guncelleme/uzak.ts` `gunlukPaketYukle(ay)`, `bugununGunlugu()`. `uzak/gunluk/` şu an boş.

1. `uzak/gunluk/YYYY-AA.json` paketleri (≥ 400 gün, etkinlik.md §1.1): şema `uzak/SEMA.md` ve `tasarim/seviyeler/SEMA.md`.
   Oyun tarafında ek şartlar: `kolay` 6×6, `orta` 8×8, `zor` 10×10, her gün üçü de; `ay` dosya adıyla aynı; gün anahtarı o aya ait.
   Her seviye `seviyeDenetle` ile yeniden kanıtlanır; tek seviye geçmezse paketin tamamı reddedilir. Örnek: `test/birim/guncelleme/ornek-gunluk.json`.
   Ölçüm: 10×10 kademe 7–9 seviyenin denetimi bu makinede ≈ 12 ms (31 günlük paket ≈ 0,5 sn; telefonda birkaç katı).
   Değişmemiş paket yeniden kanıtlanmaz; yine de paket başına seviye sayısını ay ile sınırlı tutun.
2. Oyuna gömülü **yedek paket** (çevrimdışı ilk açılış için): içinde bulunulan ayın paketini derlemeye gömecek bir modül
   (ör. `bulmaca/` ya da `tasarim/` altında JSON) hazırlayın; arayüz onu `bugununGunlugu(simdi, undefined, { gomulu })` ile verir.
   Boyut bütçesi: ilk yükleme < 3 MB; şu an dist ≈ 0,2 MB.
