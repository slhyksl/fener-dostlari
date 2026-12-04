# Denge raporu — Dünya 1 (hızlı)

2026-12-04 · Ajan 29 (oynanış botu) · `npm run bot -- --hizli` · her tip 3 oyun, taban tohum 29 · 30 seviye, 270 oyun

Model: `test/bot/oyuncu.ts` (fark etme olasılıkları, süre sabitleri orada). Süreler **tahmindir**: insan çözücüsünün adımlarına tip katsayısıyla süre biçilir; gerçek oyuncu verisi (Ajan 36) gelince sabitler ayarlanır. Kalpler bitince bot kalp ekleyip sürdürür; kalp bitme oranı bunu sayar.

Plan uyumu: bütün seviyelerin kademesi egri.json aralığında; aşağıdaki bulgular üretimden değil **eğri planının kendisinden** gelir.

## Tablo

Süre = ortalama sn. Hedef = orta oyuncu için evre hedefi (genel.md §7). Yıldız = 3★ oranı. Kalp = ort. kalp kaybı / kalp bitme oranı. İpucu = ort. ipucu.

| No | Boyut | Kd | Evre | Teknik (orta) | Yeni sn | Orta sn | Hedef | Usta sn | Yeni kalp | Yeni ipucu | Orta kalp | Orta ipucu | 3★ yeni/orta/usta |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 5×5 | 1 | tanit | T3 | 64 | 24 | 20–45 | 9 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 2 | 5×5 | 1 | tanit | T3 | 41 | 16 ⚠ | 20–45 | 10 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 3 | 5×5 | 1 | tanit | T3 | 69 | 36 | 20–45 | 16 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 4 | 5×5 | 1 | tanit | T3 | 54 | 31 | 20–45 | 19 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 5 | 5×5 | 1 | tanit | T3 | 133 | 43 | 20–45 | 23 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 6 | 5×5 | 1 | tanit | T3 | 62 | 30 | 20–45 | 16 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 7 | 5×5 | 1 | pekistir | T3 | 113 | 37 ⚠ | 40–75 | 21 | 1.0 / 33% | 0.0 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 8 | 5×5 | 1 | pekistir | T3 | 70 | 34 ⚠ | 40–75 | 19 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 9 | 5×5 | 1 | nefes | T3 | 77 | 39 | 25–50 | 22 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 10 | 5×5 | 2 | karistir | T4 | 151 | 86 | 60–100 | 37 | 1.0 / 33% | 0.7 | 1.0 / 33% | 0.0 | 33%/67%/100% |
| 11 | 6×6 | 3 | zirve | T4 | 247 | 111 | 90–150 | 58 | 1.0 / 33% | 1.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 12 | 5×5 | 1 | nefes | T3 | 97 | 45 | 25–50 | 28 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 13 | 5×5 | 1 | tanit | T3 | 105 | 50 ⚠ | 20–45 | 28 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 14 | 5×5 | 1 | tanit | T3 | 78 | 36 | 20–45 | 24 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 15 | 5×5 | 2 | pekistir | T4 | 121 | 60 | 40–75 | 32 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 16 | 5×5 | 2 | pekistir | T4 | 159 | 62 | 40–75 | 34 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 17 | 5×5 | 3 | pekistir | T4 | 210 | 90 ⚠ | 40–75 | 44 | 2.0 / 67% | 1.0 | 0.0 / 0% | 0.3 | 33%/67%/100% |
| 18 | 5×5 | 1 | nefes | T3 | 115 | 32 | 25–50 | 20 | 1.0 / 33% | 0.3 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 19 | 5×5 | 4 | karistir | T4 | 205 | 163 ⚠ | 60–100 | 67 | 1.0 / 33% | 1.3 | 1.0 / 33% | 0.3 | 0%/33%/100% |
| 20 | 5×5 | 3 | karistir | T4 | 237 | 93 | 60–100 | 47 | 1.3 / 33% | 2.0 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 21 | 5×5 | 3 | pekistir | T4 | 176 | 103 ⚠ | 40–75 | 55 | 1.0 / 33% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 22 | 5×5 | 4 | karistir | T4 | 191 | 158 ⚠ | 60–100 | 87 | 2.0 / 67% | 0.3 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 23 | 6×6 | 4 | zirve | T5 | 197 | 120 | 90–150 | 63 | 1.0 / 33% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 24 | 5×5 | 2 | nefes | T4 | 140 | 54 ⚠ | 25–50 | 32 | 1.0 / 33% | 0.0 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 25 | 5×5 | 1 | tanit | T3 | 113 | 34 | 20–45 | 22 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 26 | 5×5 | 1 | tanit | T3 | 126 | 41 | 20–45 | 25 | 1.0 / 33% | 0.0 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 27 | 6×6 | 3 | pekistir | T4 | 315 | 146 ⚠ | 40–75 | 70 | 1.0 / 33% | 2.3 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 28 | 6×6 | 3 | pekistir | T4 | 191 | 82 ⚠ | 40–75 | 45 | 1.0 / 33% | 0.3 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 29 | 6×6 | 3 | pekistir | T4 | 280 | 90 ⚠ | 40–75 | 51 | 3.3 / 100% | 0.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 30 | 6×6 | 2 | nefes | T4 | 233 | 113 ⚠ | 25–50 | 55 | 2.0 / 67% | 0.3 | 0.0 / 0% | 0.0 | 33%/100%/100% |

## Dünya geneli

| Tip | Toplam süre (dk) | Ortanca seviye (sn) | Kalp kaybı / seviye | Kalpleri biten seviye oranı | İpucu / seviye | 3★ oranı | Çözülme |
|---|---|---|---|---|---|---|---|
| yeni | 72.9 | 129 | 0.72 | 23% | 0.49 | 53% | 100% |
| orta | 34.3 | 52 | 0.07 | 2% | 0.02 | 96% | 100% |
| usta | 18.0 | 30 | 0.00 | 0% | 0.00 | 100% | 100% |

## Bulgular

- **Sıçrama** 2 → 3: orta süre 16 → 36 sn (×2.3); evre tanit → tanit, kademe 1 → 1, en zor teknik T3 → T3.
- **Sıçrama** 9 → 10: orta süre 39 → 86 sn (×2.2); evre nefes → karistir, kademe 1 → 2, en zor teknik T3 → T4.
- **Sıçrama** 18 → 19: orta süre 32 → 163 sn (×5.2); evre nefes → karistir, kademe 1 → 4, en zor teknik T3 → T4.
- **Sıçrama** 26 → 27: orta süre 41 → 146 sn (×3.6); evre tanit → pekistir, kademe 1 → 3, en zor teknik T3 → T4.
- **Arka arkaya zor** 17–24: ölçülen zorlukta 8 zor seviye üst üste (orta süre ≥ ortanca ×1.5 ya da yeni oyuncuda kalp bitme ≥ 25%).
- **Arka arkaya zor** 26–30: ölçülen zorlukta 5 zor seviye üst üste (orta süre ≥ ortanca ×1.5 ya da yeni oyuncuda kalp bitme ≥ 25%).
- **Düzlük** 3–9: hepsi 5×5, en zor teknik T3, süreler ±%25 içinde.
- Hedef dışı 2 (tanit): orta 16 sn, hedef 20–45 sn.
- Hedef dışı 7 (pekistir): orta 37 sn, hedef 40–75 sn.
- Hedef dışı 8 (pekistir): orta 34 sn, hedef 40–75 sn.
- Hedef dışı 13 (tanit): orta 50 sn, hedef 20–45 sn.
- Hedef dışı 17 (pekistir): orta 90 sn, hedef 40–75 sn.
- Hedef dışı 19 (karistir): orta 163 sn, hedef 60–100 sn.
- Hedef dışı 21 (pekistir): orta 103 sn, hedef 40–75 sn.
- Hedef dışı 22 (karistir): orta 158 sn, hedef 60–100 sn.
- Hedef dışı 24 (nefes): orta 54 sn, hedef 25–50 sn.
- Hedef dışı 27 (pekistir): orta 146 sn, hedef 40–75 sn.
- Hedef dışı 28 (pekistir): orta 82 sn, hedef 40–75 sn.
- Hedef dışı 29 (pekistir): orta 90 sn, hedef 40–75 sn.
- Hedef dışı 30 (nefes): orta 113 sn, hedef 25–50 sn.

Eşikler: sıçrama = komşu seviyeye göre orta süre ×2'den fazla; düzlük = 5+ ardışık seviye orta süre ±%10 içinde ya da aynı boyut + aynı en zor teknik (±%25); zor = orta süre ≥ dünya ortancası ×1.5 ya da yeni oyuncuda kalp bitme ≥ %25.

## Ajan 06 için öneriler

- Seviye 3 (tanit) evresine göre fazla zor: kademe aralığını 1 düşür ya da T4/T5 gerektirmeyen bir seviye üret.
- 10 (karistir) beklenen bir yükseliş olabilir; ama ×2.2 fazla: 9 ile 10 arasına bir ara basamak (kademe 1) koy ya da seviye 10 için kademe üst sınırını 1 düşür.
- 19 (karistir) beklenen bir yükseliş olabilir; ama ×5.2 fazla: 18 ile 19 arasına bir ara basamak (kademe 3) koy ya da seviye 19 için kademe üst sınırını 1 düşür.
- Seviye 27 (pekistir) evresine göre fazla zor: kademe aralığını 1 düşür ya da T4/T5 gerektirmeyen bir seviye üret.
- 3–9 düz: ortasına bir "karıştır" ya da farklı boyutlu tahta koy; en az birinde bir üst teknik (T2/T4) gereksin.
- 17–24: ortadaki seviyeyi nefese çevir (kademe c−1, küçük tahta).
- 26–30: ortadaki seviyeyi nefese çevir (kademe c−1, küçük tahta).
- Hedef süreden uzun (13, 17, 19, 21, 22, 24, 27, 28, 29, 30): kademe üst sınırını düşür ya da tahtayı küçült.
- Hedef süreden kısa (2, 7, 8): bu evre için fazla kolay; kademe alt sınırını 1 artır ya da bir boyut büyüt.
- Tanıt seviyelerinde yeni oyuncu ipucuna başvuruyor (5, 25): öğretici adımın tek tekniğe (T1/T2) dayanmasını sağla; ipucu 2★'ı götürüyor.
