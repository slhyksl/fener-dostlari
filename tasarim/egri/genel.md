# Zorluk Eğrisi — Genel (Ajan 06)

Sürüm 1 · 2026-12-04 · Üst belge: [../GDD.md](../GDD.md) · Kural tanımları: [../kurallar.md](../kurallar.md)

Dünya dosyaları: [dunya-1](dunya-1.md) · [dunya-2](dunya-2.md) · [dunya-3](dunya-3.md) · [dunya-4](dunya-4.md) · [dunya-5](dunya-5.md) · [dunya-6](dunya-6.md) · [dunya-7](dunya-7.md) · [dunya-8](dunya-8.md)
Makine kopyası (üreteç bunu okur): [egri.json](egri.json)

## 1. Yapı

Her dünya 75 seviye = **6 blok**: 1–12, 13–24, 25–36, 37–48, 49–60, 61–75. Her blok yeni bir kuralla ya da bir kuralın **yeni kullanımıyla** açılır (★). En uzun aralık 15 seviyedir (şart: en geç 12–15 seviyede bir yenilik).

12'lik blok kalıbı:
`tanıt, tanıt, pekiştir, pekiştir, pekiştir, nefes, karıştır, karıştır, pekiştir, karıştır, ZİRVE, nefes`

Son blok (61–75) kalıbı:
`tanıt, tanıt, pekiştir, pekiştir, karıştır, nefes, pekiştir, karıştır, karıştır, nefes, karıştır, ZİRVE, nefes, DÜNYA ZİRVESİ (74), nefes (75)`

Dünya 1'in ilk bloğu özeldir: 1–3 yalnızca `temel` (öğretici, 5×5, kademe 1), 4–6 sayılı kütük tanıtımı (5×5, kademe 1–2), ardından pekiştir/nefes/karıştır/zirve/nefes.

## 2. Evreler

| Evre | JSON | Amaç | Kademe (blok çekirdeği `c`) | Tahta |
|---|---|---|---|---|
| Tanıt | `tanit` | Yeni kural/kullanım; öğretici 2–3 küçük tahtada | `c-2 … c-1` | bir küçük |
| Pekiştir | `pekistir` | Aynı fikri farklı yerleşimlerle | `c … c+1` | blok boyutu |
| Karıştır | `karistir` | Bloğun kuralı + önceki dünyalardan biri | `c+1 … c+2` | blok boyutu (+1 satır) |
| Zirve | `zirve` | Bloğun en zoru | `c+2 … c+3` (en fazla dünya tavanı) | bir büyük |
| Nefes | `nefes` | Rahatlatan, kısa, keyifli | `c-1 … c` | blok boyutu |

`c = alt + yuvarla((üst − 1 − alt) × blok / 5)`, blok = 0…5.

## 3. Dünya aralıkları

| Dünya | Kural sırası | Kademe | Tahta (en küçük → en büyük) |
|---|---|---|---|
| 1 Ateş Böceği Ormanı | temel → kütük → T1…T5 kullanımları | 1–5 | 5×5 → 7×8 |
| 2 Nilüfer Gölü | su | 1–6 | 5×5 → 8×9 |
| 3 Baykuş Korusu | baykuş | 1–7 | 5×5 → 8×9 |
| 4 Kristal Mağara | ayna | 1–7 | 5×5 → 9×10 |
| 5 Kar Köyü | mum | 1–8 | 5×5 → 9×10 |
| 6 Rüzgârlı Tepe | çit | 1–8 | 6×6 → 9×10 |
| 7 Kovuk Vadisi | kovuk | 2–9 | 6×6 → 10×10 |
| 8 Kuzey Işıkları Adası | renk | 2–10 | 6×6 → 10×10 |

Telefonda en büyük tahta 10×10'dur. Dikey ekran için `g ≤ y` (genişlik yüksekliği geçmez); karıştır/zirve evrelerinde 7 ve üstü tahtalara bir satır eklenir.

## 4. Kesin kurallar (betikle denetlenir)

1. Her dünyada tam 75 seviye, no 1–75 sıralı.
2. **Arka arkaya üç zor seviye yok.** Zor = `zirve` evresi **ya da** üst kademesi dünya tavanının en fazla 1 altında olan `karistir` seviyesi. Her zirveden sonra nefes gelir.
3. Yeni kural/kullanım aralığı ≤ 15 seviye.
4. Dünya 1, seviye 1–3: yalnızca `temel`. Sayılı kütük 4'te tanıtılır.
5. `mum` ve `renk` aynı seviyede hiç bulunmaz ([kurallar.md §4.8](../kurallar.md)).
6. Kademe 1–10, tahta 5–10.

## 5. JSON biçimi (`egri.json`)

```json
{ "sema": 1,
  "dunyalar": [ { "dunya": 1, "ad": "...", "kademeAraligi": [1,5], "boyutAraligi": [5,7],
      "bloklar": [ { "bas": 1, "son": 12, "odak": "...", "kurallar": ["temel","kutuk"], "ayar": { "cicek": false } } ],
      "seviyeler": [ { "no": 1, "g": 5, "y": 5, "kademe": [1,1], "kurallar": ["temel"], "evre": "tanit", "yeni": true } ] } ] }
```

- `kademeAraligi` (dünya düzeyi): blok çekirdeği `c`'nin hesaplandığı aralıktır; tanıt ve nefes seviyeleri bunun altına inebilir. Dünyanın gerçek en düşük/en yüksek kademesi bölüm 3'teki tablodadır.
- `boyutAraligi`: blok tahtalarının kenar aralığı; karıştır/zirve evrelerindeki +1 satır bunun dışına taşabilir (örnek D1: 7×8).
- `kademe`: üretecin kabul edeceği `[alt, üst]` aralığı (dahil). Üretilen seviye bu aralıkta değilse atılır.
- `kurallar`: o seviyede **en az bir kez** bulunması gereken kurallar. `temel` her zaman vardır. `kutuk` dışındaki bir kural listede yoksa o hücre türü o seviyede kullanılmaz.
- `yeni`: yalnızca bloğun ilk seviyesinde (ve D1-4'te) `true`; öğretici akışı (Ajan 12) bunu tetikler.
- `ayar.cicek: false` (D8 blok 1): renkli seviye ama çiçek konmaz.
- Mumlu seviye: `kurallar` içinde `mum` varsa SEMA'daki `mumlar: true`; renk varsa `renkli: true`.

## 6. Üretece notlar (Ajan 11)

- Tanıt seviyelerinde yeni hücre türünden 1–3 adet, çözümün en az bir adımı o kurala dayanmalı.
- Karıştır seviyesindeki eski kural en az 2 hücreyle görünür olmalı (süs olarak değil, çözüme girmeli).
- Engeller tahtanın en fazla %30'u (şartname 3.3).

## 7. Düzeltme döngüsü

Ajan 29 her seviyeyi yeni/orta/usta tipleriyle oynar. Ölçüt: aynı evredeki komşu seviyeler arasında orta oyuncu süresi 2 katından fazla sıçrarsa ya da 5 ardışık seviyede süre ±%10'dan az değişirse (düzlük) Ajan 06 ilgili satırları düzeltir ve `egri.json` yeniden üretilir. Hedef süre: tanıt 20–45 sn, pekiştir 40–75 sn, karıştır 60–100 sn, zirve 90–150 sn, nefes 25–50 sn (orta oyuncu).

## 8. Değişiklik kaydı
- v1 (2026-12-04): 8 dünya × 75 seviye planı, egri.json.
- v1.1 (2026-12-04): dünya dosyalarının başlığındaki kademe/tahta aralıkları gerçek tablo değerleriyle eşitlendi; `kademeAraligi` ve `boyutAraligi` anlamı açıklandı. Denetim: 600 seviye, 0 kural ihlali, md tabloları JSON ile birebir.
