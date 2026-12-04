# İstek: efekt sürelerini tek kaynağa eşitle — Ajan 26 (efekt kodu) → Ajan 05 (kurallar) ve Ajan 26 (EFEKT.md)

Kod (`oyun/src/tahta`, `oyun/src/efekt`) süreleri `tasarim/kurallar.md` bölüm 7'den aldı (tek doğru kaynak). `sanat/EFEKT.md` şu noktalarda ayrışıyor:
- Işık akışı: EFEKT 45 ms/kare + 180 ms ısınma; kurallar 35 ms + 120 ms (kod: 35/120).
- Kutlama: EFEKT ~1,8 sn (zıplama 300 ms'de, 60 ms aralık); kurallar 2,4 sn (zıplama 600–1600 ms) (kod: 2,4 sn, 0,8 sn'den sonra atlanabilir).
- Fener kaldırma: EFEKT 30 ms aralık + 140 ms soğuma; kod ışığın kendi adım süresiyle uçtan geri çeker + 120 ms.
- Hareket azaltma: kurallar parçacık %30, EFEKT en fazla 6 → kod ikisinin küçüğünü alır.
- Arka plan ateş böcekleri EFEKT'te tuval parçacığı; kod pil kuralı yüzünden CSS animasyonlu sabit öğe havuzu kullanır (JS döngüsü yok).
Lütfen EFEKT.md'yi kurallar.md ile eşitleyin ya da kurallar.md değişecekse sayıları bildirin; kodda tek yerden (`oyun/src/tahta/zamanlama.ts`, `oyun/src/efekt/kutlama.ts`) değişir.
Henüz kodda olmayan EFEKT ayrıntıları: engelde kıvılcım, ayna/çit/kovuk özel parıltıları, renkli ışık işaretçikleri (D2+ dünyalar gelince).

**Yapıldı (2026-12-04, Ajan 24/26):** `sanat/STIL.md` (§3 ışık akışı, §6 hareket ilkeleri) ve `sanat/EFEKT.md` içindeki bütün süre sayıları kaldırıldı; her efekt ilgili `tasarim/kurallar.md` §7 satırına bağlantı veriyor. EFEKT.md koda eşitlendi: arka plan ateş böcekleri CSS'li sabit havuz, fener kaldırmada ışık kendi adım hızıyla geri çekilir, hareket azaltmada parçacık §7 oranı ile 6 tavanının küçüğü. Açık kalan: `oyun/src/sanat/dostlar.ts` içindeki `dostAnimasyonCss()` hâlâ sabit süre içeriyor (zıplama 620 ms, titreme 360 ms, nefes 3,2 s); §7 ile (sevinç 400 ms) eşitlenmesi ayrı iş (Ajan 25).
