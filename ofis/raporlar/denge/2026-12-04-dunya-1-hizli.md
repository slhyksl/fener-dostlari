# Denge raporu — Dünya 1 (hızlı)

2026-12-04 · Ajan 29 (oynanış botu) · `npm run bot -- --hizli` · her tip 3 oyun, taban tohum 29 · 75 seviye, 675 oyun

Model: `test/bot/oyuncu.ts` (fark etme olasılıkları, süre sabitleri orada). Süreler **tahmindir**: insan çözücüsünün adımlarına tip katsayısıyla süre biçilir; gerçek oyuncu verisi (Ajan 36) gelince sabitler ayarlanır. Kalpler bitince bot kalp ekleyip sürdürür; kalp bitme oranı bunu sayar.

Plan uyumu: bütün seviyelerin kademesi egri.json aralığında; aşağıdaki bulgular üretimden değil **eğri planının kendisinden** gelir.

## Tablo

Süre = ortalama sn. Hedef = orta oyuncu için evre hedefi (genel.md §7). Yıldız = 3★ oranı. Kalp = ort. kalp kaybı / kalp bitme oranı. İpucu = ort. ipucu.

| No | Boyut | Kd | Evre | Teknik (orta) | Yeni sn | Orta sn | Hedef | Usta sn | Yeni kalp | Yeni ipucu | Orta kalp | Orta ipucu | 3★ yeni/orta/usta |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 5×5 | 1 | tanit | T3 | 64 | 24 | 20–45 | 9 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 2 | 5×5 | 1 | tanit | T3 | 41 | 16 ⚠ | 20–45 | 10 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 3 | 5×5 | 1 | tanit | T3 | 69 | 36 | 20–45 | 16 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 4 | 5×5 | 1 | tanit | T3 | 97 | 44 | 20–45 | 22 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 5 | 5×5 | 1 | tanit | T3 | 133 | 43 | 20–45 | 23 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 6 | 5×6 | 1 | tanit | T3 | 117 | 52 ⚠ | 20–45 | 29 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 7 | 5×6 | 1 | pekistir | T3 | 124 | 42 | 40–75 | 24 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 8 | 6×6 | 1 | pekistir | T3 | 115 | 52 | 40–75 | 30 | 1.0 / 33% | 0.0 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 9 | 5×5 | 1 | nefes | T3 | 81 | 34 | 25–50 | 19 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 10 | 6×6 | 1 | karistir | T3 | 92 | 52 ⚠ | 60–100 | 27 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 11 | 6×7 | 1 | zirve | T3 | 195 | 67 ⚠ | 90–150 | 37 | 1.3 / 33% | 1.0 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 12 | 5×5 | 1 | nefes | T3 | 87 | 34 | 25–50 | 19 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 13 | 5×5 | 1 | tanit | T3 | 105 | 50 ⚠ | 20–45 | 28 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 14 | 5×5 | 1 | tanit | T3 | 78 | 36 | 20–45 | 24 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 15 | 5×6 | 1 | pekistir | T3 | 161 | 65 | 40–75 | 35 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 16 | 6×6 | 1 | pekistir | T3 | 128 | 60 | 40–75 | 33 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 17 | 5×6 | 1 | pekistir | T3 | 91 | 45 | 40–75 | 28 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 18 | 5×5 | 1 | nefes | T3 | 104 | 36 | 25–50 | 23 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 19 | 6×6 | 1 | karistir | T3 | 128 | 67 | 60–100 | 36 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 20 | 6×6 | 1 | karistir | T3 | 253 | 81 | 60–100 | 42 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 21 | 5×6 | 1 | pekistir | T3 | 149 | 71 | 40–75 | 34 | 1.0 / 33% | 0.3 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 22 | 6×6 | 1 | karistir | T3 | 127 | 57 ⚠ | 60–100 | 30 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 23 | 7×7 | 2 | zirve | T3 | 217 | 98 | 90–150 | 55 | 1.0 / 33% | 0.3 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 24 | 5×5 | 1 | nefes | T3 | 80 | 35 | 25–50 | 19 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 25 | 5×5 | 1 | tanit | T3 | 113 | 34 | 20–45 | 22 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 26 | 5×5 | 1 | tanit | T3 | 126 | 41 | 20–45 | 25 | 1.0 / 33% | 0.0 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 27 | 6×6 | 1 | pekistir | T3 | 122 | 51 | 40–75 | 32 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 28 | 6×6 | 1 | pekistir | T3 | 104 | 52 | 40–75 | 27 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 29 | 5×6 | 1 | pekistir | T3 | 157 | 58 | 40–75 | 32 | 1.0 / 33% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 30 | 5×5 | 1 | nefes | T3 | 97 | 39 | 25–50 | 21 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 31 | 6×7 | 1 | karistir | T3 | 174 | 59 ⚠ | 60–100 | 37 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 32 | 6×6 | 1 | karistir | T3 | 250 | 57 ⚠ | 60–100 | 33 | 2.0 / 67% | 1.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 33 | 6×6 | 1 | pekistir | T3 | 150 | 57 | 40–75 | 31 | 1.0 / 33% | 1.3 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 34 | 6×7 | 1 | karistir | T3 | 165 | 81 | 60–100 | 38 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 35 | 7×7 | 2 | zirve | T3 | 191 | 69 ⚠ | 90–150 | 44 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 36 | 6×6 | 1 | nefes | T3 | 143 | 61 ⚠ | 25–50 | 34 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 37 | 5×6 | 1 | tanit | T3 | 123 | 55 ⚠ | 20–45 | 31 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 38 | 6×6 | 1 | tanit | T3 | 140 | 65 ⚠ | 20–45 | 40 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 39 | 6×7 | 1 | pekistir | T3 | 101 | 57 | 40–75 | 32 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 40 | 7×7 | 2 | pekistir | T3 | 211 | 88 ⚠ | 40–75 | 53 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 41 | 6×7 | 1 | pekistir | T3 | 183 | 79 ⚠ | 40–75 | 41 | 0.0 / 0% | 1.0 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 42 | 6×6 | 1 | nefes | T3 | 175 | 69 ⚠ | 25–50 | 42 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 43 | 7×7 | 2 | karistir | T3 | 154 | 70 | 60–100 | 42 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 44 | 6×7 | 1 | karistir | T3 | 154 | 71 | 60–100 | 39 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 45 | 6×7 | 1 | pekistir | T3 | 133 | 58 | 40–75 | 35 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 46 | 7×7 | 2 | karistir | T3 | 210 | 101 ⚠ | 60–100 | 58 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 47 | 7×8 | 2 | zirve | T3 | 281 | 105 | 90–150 | 69 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 48 | 6×6 | 1 | nefes | T3 | 183 | 66 ⚠ | 25–50 | 40 | 0.0 / 0% | 1.0 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 49 | 5×5 | 2 | tanit | T4 | 131 | 71 ⚠ | 20–45 | 35 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 50 | 5×5 | 2 | tanit | T4 | 184 | 67 ⚠ | 20–45 | 38 | 2.0 / 67% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 51 | 5×6 | 3 | pekistir | T4 | 201 | 119 ⚠ | 40–75 | 52 | 2.0 / 67% | 1.0 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 52 | 6×6 | 2 | pekistir | T4 | 236 | 98 ⚠ | 40–75 | 47 | 1.0 / 33% | 0.3 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 53 | 5×6 | 2 | pekistir | T4 | 174 | 67 | 40–75 | 36 | 1.0 / 33% | 1.0 | 1.0 / 33% | 0.0 | 33%/67%/100% |
| 54 | 6×6 | 1 | nefes | T3 | 123 | 36 | 25–50 | 23 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 55 | 6×6 | 3 | karistir | T4 | 362 | 129 ⚠ | 60–100 | 66 | 1.3 / 33% | 2.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 56 | 6×7 | 3 | karistir | T4 | 316 | 119 ⚠ | 60–100 | 67 | 0.0 / 0% | 1.3 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 57 | 6×6 | 2 | pekistir | T4 | 137 | 72 | 40–75 | 48 | 0.0 / 0% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 58 | 6×7 | 3 | karistir | T4 | 305 | 135 ⚠ | 60–100 | 77 | 2.0 / 67% | 0.3 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 59 | 7×7 | 4 | zirve | T4 | 327 | 143 | 90–150 | 79 | 0.0 / 0% | 1.3 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 60 | 6×6 | 1 | nefes | T3 | 190 | 73 ⚠ | 25–50 | 38 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 61 | 5×5 | 4 | tanit | T5 | 181 | 105 ⚠ | 20–45 | 54 | 1.0 / 33% | 0.7 | 0.0 / 0% | 0.3 | 33%/67%/100% |
| 62 | 5×6 | 4 | tanit | T4 | 186 | 99 ⚠ | 20–45 | 54 | 1.0 / 33% | 1.0 | 1.0 / 33% | 0.0 | 0%/67%/100% |
| 63 | 6×6 | 3 | pekistir | T4 | 243 | 109 ⚠ | 40–75 | 58 | 1.3 / 33% | 2.0 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 64 | 6×6 | 3 | pekistir | T4 | 221 | 102 ⚠ | 40–75 | 53 | 3.0 / 100% | 0.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 65 | 6×7 | 4 | karistir | T5 | 226 | 147 ⚠ | 60–100 | 79 | 2.0 / 67% | 1.0 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 66 | 6×6 | 2 | nefes | T4 | 219 | 94 ⚠ | 25–50 | 51 | 1.0 / 33% | 0.0 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 67 | 6×6 | 4 | pekistir | T5 | 334 | 146 ⚠ | 40–75 | 80 | 0.0 / 0% | 1.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |
| 68 | 6×7 | 3 | karistir | T4 | 304 | 160 ⚠ | 60–100 | 78 | 3.0 / 100% | 1.3 | 0.0 / 0% | 0.3 | 0%/67%/100% |
| 69 | 7×7 | 4 | karistir | T4 | 335 | 186 ⚠ | 60–100 | 87 | 3.0 / 100% | 0.7 | 1.0 / 33% | 0.0 | 0%/67%/100% |
| 70 | 6×6 | 1 | nefes | T3 | 167 | 76 ⚠ | 25–50 | 40 | 0.0 / 0% | 0.0 | 0.0 / 0% | 0.0 | 100%/100%/100% |
| 71 | 7×7 | 4 | karistir | T4 | 312 | 144 ⚠ | 60–100 | 76 | 2.3 / 67% | 1.0 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 72 | 7×8 | 5 | zirve | T4 | 344 | 182 ⚠ | 90–150 | 104 | 1.0 / 33% | 1.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 73 | 6×6 | 1 | nefes | T3 | 127 | 55 ⚠ | 25–50 | 25 | 0.0 / 0% | 0.3 | 0.0 / 0% | 0.0 | 67%/100%/100% |
| 74 | 7×8 | 5 | zirve | T5 | 530 | 249 ⚠ | 90–150 | 127 | 2.3 / 67% | 2.7 | 0.0 / 0% | 0.0 | 0%/100%/100% |
| 75 | 6×7 | 2 | nefes | T4 | 210 | 86 ⚠ | 25–50 | 49 | 1.0 / 33% | 0.7 | 0.0 / 0% | 0.0 | 33%/100%/100% |

## Dünya geneli

| Tip | Toplam süre (dk) | Ortanca seviye (sn) | Kalp kaybı / seviye | Kalpleri biten seviye oranı | İpucu / seviye | 3★ oranı | Çözülme |
|---|---|---|---|---|---|---|---|
| yeni | 221.6 | 157 | 0.54 | 17% | 0.56 | 52% | 100% |
| orta | 96.9 | 67 | 0.04 | 1% | 0.01 | 98% | 100% |
| usta | 52.8 | 37 | 0.00 | 0% | 0.00 | 100% | 100% |

## Bulgular

- **Sıçrama** 2 → 3: orta süre 16 → 36 sn (×2.3); evre tanit → tanit, kademe 1 → 1, en zor teknik T3 → T3.
- **Sıçrama** 54 → 55: orta süre 36 → 129 sn (×3.6); evre nefes → karistir, kademe 1 → 3, en zor teknik T3 → T4.
- **Sıçrama** 73 → 74: orta süre 55 → 249 sn (×4.6); evre nefes → zirve, kademe 1 → 5, en zor teknik T3 → T5.
- **Arka arkaya zor** 50–53: ölçülen zorlukta 4 zor seviye üst üste (orta süre ≥ ortanca ×1.5 ya da yeni oyuncuda kalp bitme ≥ 25%).
- **Arka arkaya zor** 61–69: ölçülen zorlukta 9 zor seviye üst üste (orta süre ≥ ortanca ×1.5 ya da yeni oyuncuda kalp bitme ≥ 25%).
- Hedef dışı 2 (tanit): orta 16 sn, hedef 20–45 sn.
- Hedef dışı 6 (tanit): orta 52 sn, hedef 20–45 sn.
- Hedef dışı 10 (karistir): orta 52 sn, hedef 60–100 sn.
- Hedef dışı 11 (zirve): orta 67 sn, hedef 90–150 sn.
- Hedef dışı 13 (tanit): orta 50 sn, hedef 20–45 sn.
- Hedef dışı 22 (karistir): orta 57 sn, hedef 60–100 sn.
- Hedef dışı 31 (karistir): orta 59 sn, hedef 60–100 sn.
- Hedef dışı 32 (karistir): orta 57 sn, hedef 60–100 sn.
- Hedef dışı 35 (zirve): orta 69 sn, hedef 90–150 sn.
- Hedef dışı 36 (nefes): orta 61 sn, hedef 25–50 sn.
- Hedef dışı 37 (tanit): orta 55 sn, hedef 20–45 sn.
- Hedef dışı 38 (tanit): orta 65 sn, hedef 20–45 sn.
- Hedef dışı 40 (pekistir): orta 88 sn, hedef 40–75 sn.
- Hedef dışı 41 (pekistir): orta 79 sn, hedef 40–75 sn.
- Hedef dışı 42 (nefes): orta 69 sn, hedef 25–50 sn.
- Hedef dışı 46 (karistir): orta 101 sn, hedef 60–100 sn.
- Hedef dışı 48 (nefes): orta 66 sn, hedef 25–50 sn.
- Hedef dışı 49 (tanit): orta 71 sn, hedef 20–45 sn.
- Hedef dışı 50 (tanit): orta 67 sn, hedef 20–45 sn.
- Hedef dışı 51 (pekistir): orta 119 sn, hedef 40–75 sn.
- Hedef dışı 52 (pekistir): orta 98 sn, hedef 40–75 sn.
- Hedef dışı 55 (karistir): orta 129 sn, hedef 60–100 sn.
- Hedef dışı 56 (karistir): orta 119 sn, hedef 60–100 sn.
- Hedef dışı 58 (karistir): orta 135 sn, hedef 60–100 sn.
- Hedef dışı 60 (nefes): orta 73 sn, hedef 25–50 sn.
- Hedef dışı 61 (tanit): orta 105 sn, hedef 20–45 sn.
- Hedef dışı 62 (tanit): orta 99 sn, hedef 20–45 sn.
- Hedef dışı 63 (pekistir): orta 109 sn, hedef 40–75 sn.
- Hedef dışı 64 (pekistir): orta 102 sn, hedef 40–75 sn.
- Hedef dışı 65 (karistir): orta 147 sn, hedef 60–100 sn.
- Hedef dışı 66 (nefes): orta 94 sn, hedef 25–50 sn.
- Hedef dışı 67 (pekistir): orta 146 sn, hedef 40–75 sn.
- Hedef dışı 68 (karistir): orta 160 sn, hedef 60–100 sn.
- Hedef dışı 69 (karistir): orta 186 sn, hedef 60–100 sn.
- Hedef dışı 70 (nefes): orta 76 sn, hedef 25–50 sn.
- Hedef dışı 71 (karistir): orta 144 sn, hedef 60–100 sn.
- Hedef dışı 72 (zirve): orta 182 sn, hedef 90–150 sn.
- Hedef dışı 73 (nefes): orta 55 sn, hedef 25–50 sn.
- Hedef dışı 74 (zirve): orta 249 sn, hedef 90–150 sn.
- Hedef dışı 75 (nefes): orta 86 sn, hedef 25–50 sn.

Eşikler: sıçrama = komşu seviyeye göre orta süre ×2'den fazla; düzlük = 5+ ardışık seviye orta süre ±%10 içinde ya da aynı boyut + aynı en zor teknik (±%25); zor = orta süre ≥ dünya ortancası ×1.5 ya da yeni oyuncuda kalp bitme ≥ %25.

## Ajan 06 için öneriler

- Seviye 3 (tanit) evresine göre fazla zor: kademe aralığını 1 düşür ya da T4/T5 gerektirmeyen bir seviye üret.
- 55 (karistir) beklenen bir yükseliş olabilir; ama ×3.6 fazla: 54 ile 55 arasına bir ara basamak (kademe 2) koy ya da seviye 55 için kademe üst sınırını 1 düşür.
- 74 (zirve) beklenen bir yükseliş olabilir; ama ×4.6 fazla: 73 ile 74 arasına bir ara basamak (kademe 4) koy ya da seviye 74 için kademe üst sınırını 1 düşür.
- 50–53: ortadaki seviyeyi nefese çevir (kademe c−1, küçük tahta).
- 61–69: ortadaki seviyeyi nefese çevir (kademe c−1, küçük tahta).
- Hedef süreden uzun (6, 13, 36, 37, 38, 40, 41, 42, 46, 48, 49, 50, 51, 52, 55, 56, 58, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75): kademe üst sınırını düşür ya da tahtayı küçült.
- Hedef süreden kısa (2, 10, 11, 22, 31, 32, 35): bu evre için fazla kolay; kademe alt sınırını 1 artır ya da bir boyut büyüt.
- Tanıt seviyelerinde yeni oyuncu ipucuna başvuruyor (5, 25, 50, 61, 62): öğretici adımın tek tekniğe (T1/T2) dayanmasını sağla; ipucu 2★'ı götürüyor.
