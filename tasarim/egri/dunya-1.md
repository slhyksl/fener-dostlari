# Dünya 1 — Ateş Böceği Ormanı (Ajan 06)

Sürüm 2 · 2026-12-04 (denge raporu üzerine yeniden planlandı; kaynak: [dunya-1-plan.mjs](dunya-1-plan.mjs)) · Genel kurallar: [genel.md](genel.md) · Makine kopyası: [egri.json](egri.json) (`dunyalar[0]`)

Kademe aralığı 1–5 (blok çekirdeği `kademeAraligi` 1–5; tanıt ve nefes seviyeleri çekirdeğin altına iner) · Tahta 5×5 → 7×8 · Önceki dünyalardan karışıma girebilen kurallar: (yok)

## Bloklar (yeni kural ya da yeni kullanım)

| Seviyeler | Odak | Ana kurallar |
|---|---|---|
| 1–12 | Temel kural (1–3), sayılı kütük (4–6); ilk dikdörtgen tahta (6), ilk 6×6 (8), ilk 6×7 (11) | `temel` `kutuk` |
| 13–24 | 0 kütüğü: komşularına fener konmaz (T1); 6×6 olağanlaşır, ilk 7×7 (23) | `temel` `kutuk` |
| 25–36 | Sayısı dolan kütük, yasak komşular (T3); 6×6 ana tahta, 6×7 karıştırlar, 7×7 zirve (35) | `temel` `kutuk` |
| 37–48 | Tek aydınlatıcısı kalan kare, uzun koridorlar (T2); 7×7 olağanlaşır, ilk 7×8 (47) | `temel` `kutuk` |
| 49–60 | Köşe ve çift kısıt okuma (T4): iki kısıt ilk kez birlikte, önce küçük tahtada | `temel` `kutuk` |
| 61–75 | İlk "olsaydı ne olurdu" denemesi (T5), dünya zirvesi | `temel` `kutuk` |

## Seviye tablosu

| No | Tahta | Kademe | Kurallar | Evre | En yüksek teknik | Zor adım (T4+T5) | Sayılı kütük | 0 kütüğü | Teknik adım |
|---|---|---|---|---|---|---|---|---|---|
| 1 ★ | 5×5 | 1 | temel | tanıt | – | – | – | – | – |
| 2 | 5×5 | 1 | temel | tanıt | – | – | – | – | – |
| 3 | 5×5 | 1 | temel | tanıt | – | – | – | – | – |
| 4 ★ | 5×5 | 1 | temel, kutuk | tanıt | ≤T3 | – | 3–5 | 0 | T3 0–4 |
| 5 | 5×5 | 1 | temel, kutuk | tanıt | ≤T3 | – | 2–4 | 0 | – |
| 6 | 5×6 | 1 | temel, kutuk | tanıt | ≤T3 | – | 3–5 | 0 | – |
| 7 | 5×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | 1–3 | 0 | – |
| 8 | 6×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | 2–4 | 0 | – |
| 9 | 5×5 | 1 | temel, kutuk | nefes | ≤T3 | – | 3–5 | 0 | T3 0–4 |
| 10 | 6×6 | 1 | temel, kutuk | karıştır | ≤T3 | – | 1–3 | 0 | – |
| 11 | 6×7 | 1 | temel, kutuk | **zirve** | ≤T3 | – | – | 0 | – |
| 12 | 5×5 | 1 | temel, kutuk | nefes | ≤T3 | – | 3–5 | 0 | T3 0–4 |
| 13 ★ | 5×5 | 1 | temel, kutuk | tanıt | ≤T3 | – | – | 1–2 | – |
| 14 | 5×5 | 1 | temel, kutuk | tanıt | ≤T3 | – | – | 1–2 | – |
| 15 | 5×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | 1–3 | – |
| 16 | 6×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | 1–3 | – |
| 17 | 5×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | 1–3 | – |
| 18 | 5×5 | 1 | temel, kutuk | nefes | ≤T3 | – | 3–5 | – | T3 0–4 |
| 19 | 6×6 | 1 | temel, kutuk | karıştır | ≤T3 | – | – | 1–3 | T3 0–6 |
| 20 | 6×6 | 1 | temel, kutuk | karıştır | ≤T3 | – | 1–3 | 1–3 | – |
| 21 | 5×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 22 | 6×6 | 1 | temel, kutuk | karıştır | ≤T3 | – | 2–4 | 1–3 | – |
| 23 | 7×7 | 2 | temel, kutuk | **zirve** | ≤T3 | – | – | – | T3 0–7 |
| 24 | 5×5 | 1 | temel, kutuk | nefes | ≤T3 | – | 3–5 | – | T3 0–4 |
| 25 ★ | 5×5 | 1 | temel, kutuk | tanıt | ≤T3 | – | 3–5 | – | – |
| 26 | 5×5 | 1 | temel, kutuk | tanıt | ≤T3 | – | 3–5 | – | – |
| 27 | 6×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | T3 0–6 |
| 28 | 6×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 29 | 5×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 30 | 5×5 | 1 | temel, kutuk | nefes | ≤T3 | – | 3–5 | – | T3 0–4 |
| 31 | 6×7 | 1 | temel, kutuk | karıştır | ≤T3 | – | – | – | – |
| 32 | 6×6 | 1 | temel, kutuk | karıştır | ≤T3 | – | – | – | – |
| 33 | 6×6 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 34 | 6×7 | 1 | temel, kutuk | karıştır | ≤T3 | – | – | – | – |
| 35 | 7×7 | 2 | temel, kutuk | **zirve** | ≤T3 | – | – | – | – |
| 36 | 6×6 | 1 | temel, kutuk | nefes | ≤T3 | – | – | – | – |
| 37 ★ | 5×6 | 1 | temel, kutuk | tanıt | ≤T3 | – | – | – | – |
| 38 | 6×6 | 1 | temel, kutuk | tanıt | ≤T3 | – | – | – | – |
| 39 | 6×7 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 40 | 7×7 | 2 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 41 | 6×7 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 42 | 6×6 | 1 | temel, kutuk | nefes | ≤T3 | – | – | – | – |
| 43 | 7×7 | 2 | temel, kutuk | karıştır | ≤T3 | – | – | – | – |
| 44 | 6×7 | 1 | temel, kutuk | karıştır | ≤T3 | – | – | – | – |
| 45 | 6×7 | 1 | temel, kutuk | pekiştir | ≤T3 | – | – | – | – |
| 46 | 7×7 | 2 | temel, kutuk | karıştır | ≤T3 | – | – | – | – |
| 47 | 7×8 | 2 | temel, kutuk | **zirve** | ≤T3 | – | – | – | – |
| 48 | 6×6 | 1 | temel, kutuk | nefes | ≤T3 | – | – | – | – |
| 49 ★ | 5×5 | 2 | temel, kutuk | tanıt | T4 | 1 | – | – | – |
| 50 | 5×5 | 2 | temel, kutuk | tanıt | T4 | 1 | – | – | – |
| 51 | 5×6 | 2–3 | temel, kutuk | pekiştir | T4 | 1–2 | – | – | – |
| 52 | 6×6 | 2–3 | temel, kutuk | pekiştir | T4 | 1–2 | – | – | – |
| 53 | 5×6 | 2–3 | temel, kutuk | pekiştir | T4 | 1–2 | – | – | – |
| 54 | 6×6 | 1 | temel, kutuk | nefes | ≤T3 | – | – | – | – |
| 55 | 6×6 | 3 | temel, kutuk | karıştır | T4 | 2–3 | – | – | – |
| 56 | 6×7 | 2–3 | temel, kutuk | karıştır | T4 | 1–2 | – | – | – |
| 57 | 6×6 | 2 | temel, kutuk | pekiştir | T4 | 1 | – | – | – |
| 58 | 6×7 | 3 | temel, kutuk | karıştır | T4 | 2–3 | – | – | – |
| 59 | 7×7 | 4 | temel, kutuk | **zirve** | T4 | 2–4 | – | – | – |
| 60 | 6×6 | 1 | temel, kutuk | nefes | ≤T3 | – | – | – | – |
| 61 ★ | 5×5 | 4–5 | temel, kutuk | tanıt | T5 | 1–2 | – | – | – |
| 62 | 5×6 | 4–5 | temel, kutuk | tanıt | T5 | 1–2 | – | – | – |
| 63 | 6×6 | 2–5 | temel, kutuk | pekiştir | T4–T5 | 1–3 | – | – | – |
| 64 | 6×6 | 2–5 | temel, kutuk | pekiştir | T4–T5 | 1–3 | – | – | – |
| 65 | 6×7 | 3–5 | temel, kutuk | karıştır | T4–T5 | 2–4 | – | – | – |
| 66 | 6×6 | 1–2 | temel, kutuk | nefes | ≤T4 | 0–1 | – | – | – |
| 67 | 6×6 | 2–5 | temel, kutuk | pekiştir | T4–T5 | 1–3 | – | – | – |
| 68 | 6×7 | 3–5 | temel, kutuk | karıştır | T4–T5 | 2–4 | – | – | – |
| 69 | 7×7 | 4–5 | temel, kutuk | karıştır | T4–T5 | 2–4 | – | – | – |
| 70 | 6×6 | 1–2 | temel, kutuk | nefes | ≤T4 | 0–1 | – | – | – |
| 71 | 7×7 | 4–5 | temel, kutuk | karıştır | T4–T5 | 2–4 | – | – | – |
| 72 | 7×8 | 5 | temel, kutuk | **zirve** | T5 | 2–5 | – | – | – |
| 73 | 6×6 | 1–2 | temel, kutuk | nefes | ≤T4 | 0–1 | – | – | – |
| 74 | 7×8 | 5 | temel, kutuk | **zirve** | T5 | 3–6 | – | – | – |
| 75 | 6×7 | 1–2 | temel, kutuk | nefes | ≤T4 | 0–1 | – | – | – |

★ = bloğun ilk seviyesi (yeni kural ya da yeni kullanım; öğretici 2–3 küçük tahtada gösterilir).

Son beş sütun üretecin kabul ölçütleridir (genel.md §5): en yüksek teknik, T4+T5 adım sayısı, sayılı kütük sayısı, 0 kütüğü sayısı, teknik başına adım sınırı. "–" = sınır yok. Kademe sütunu bu ölçütlerden hesaplanır.

Tasarım notu (v2): 1–48 arasında T4/T5 gerekmez; dalga boyutla kurulur (5×5 nefes ↔ 6×6/6×7 karıştır ↔ 6×7/7×7 zirve). T4 49'da 5×5'te, T5 61'de 5×5'te tanıtılır. 31–75 henüz üretilmedi; üretilince bot ölçümüyle yeniden ayarlanacak.

## Makine okuması
Aynı bilgi `tasarim/egri/egri.json` içinde `dunya: 1` kaydındadır. Bu tablo ile JSON çelişirse **JSON** geçerlidir; ikisi aynı betikle üretilir.
