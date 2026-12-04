# İstek: kayıt kurtarma tek bir geçersiz alanda ilerlemeyi sıfırlamasın — Ajan 30 → Ajan 16

Ayrıntı: `ofis/raporlar/inceleme/2026-12-04-k2.md` B1 (önemli).

**Sorun.** `kayit/yonetici.ts:124-160` `kaydiBul`: `enYeniyeTasi` herhangi bir alan sınır dışıysa ya da `surum > KAYIT_SURUM` ise bütün kaydı reddediyor. Döner yedekler de aynı içerikte olduğu için onlar da reddediliyor. Yükleme yeni kayda düşüyor, yeni kaydın `yazimSayaci` 0'dan başladığı için ilk 3 yazım bütün yedek yuvalarını eziyor. `bozukKayit-*` saklanıyor ama geri getiren arayüz yok.

**Kanıt** (gerçek KayitYoneticisi + BellekDeposu; 40 seviye 3★, ışık 999; ana + 3 yedek aynı): `surum:3`, `ekonomi.isik=-1`, `ekonomi.isik=NaN`, `ilerleme.*.yildiz=4`, `ayarlar.ses=1.2` durumlarının her birinde sonuç `kaynak: yeni`, ilerleme 0. 3 yazımdan sonra yedeklerin üçü de 0 seviye.

**Önerilen:**
1. `surum > KAYIT_SURUM`: diske hiçbir şey yazma. Salt okunur ya da yalnızca bellekte çalış, "güncelle" bildirimi göster (ilerleme yeni sürüm gelince yerinde durur). Yayın geri alma senaryosu.
2. Doğrulama hatasında alan düzeyinde onar: kıstır, varsayılana çek, tek bozuk `ilerleme` girdisini düşür. Bütün kaydı atma yalnızca kök bozuksa olsun.
3. Yeni kayda düşüldüyse son geçerli yedeği ezme: `yazimSayaci`'nı en büyük yedekten başlat ya da yedekleri ayrı önekle koru.
4. Test: yukarıdaki her bozulma için "ilerleme korunur" ya da "hiçbir şey yazılmaz". Mevcut `kayit.test.ts:269` testinin adı "üzerine yazılmaz" diyor ama ana anahtar ve yedekler üzerine yazılıyor; test bunu yakalamıyor.
