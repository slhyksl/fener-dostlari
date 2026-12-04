# Zorluk Eğrisi — Genel (Ajan 06)

Sürüm 2 · 2026-12-04 · Üst belge: [../GDD.md](../GDD.md) · Kural tanımları: [../kurallar.md](../kurallar.md)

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
- **Kabul ölçütleri (isteğe bağlı, v2).** Kademe tek başına zorluğu anlatmaz (ör. 6×6'da yalnızca T1–T3 de, tek T4 de kademe 1–2 çıkar; oysa ölçülen süre ve yeni oyuncunun takılması çok farklıdır). Bu yüzden seviye satırına şu `[alt, üst]` (dahil) aralıkları yazılabilir; üreteç (`bulmaca/uretec/uretec.ts` `kabulUyar`) tutmayan adayı atar, `seviye:uret` sonuçta yeniden denetler:
  - `enYuksekTeknik`: insan çözücüsünün kullandığı en yüksek teknik (0–5; `[0,3]` = T4/T5 gerekmez).
  - `zorAdim`: T4 + T5 adımlarının toplamı.
  - `sayiliKutuk`: tahtadaki sayılı kütük sayısı (0 dahil).
  - `sifirKutuk`: tahtadaki 0 kütüğü sayısı (`[0,0]` = bu seviyede 0 kütüğü yok).
  - `teknikAdim`: teknik başına adım sayısı, ör. `{ "T3": [0, 4] }`. T3 adım sayısı yeni oyuncunun takılma riskiyle ilişkili (ölçüm: 200 seviye, r = 0,40); nefes seviyelerinde üst sınır konur.
  Kademe aralığı bu ölçütlerden kademe formülüyle hesaplanır (D1: `dunya-1-plan.mjs`).
- `ayar.cicek: false` (D8 blok 1): renkli seviye ama çiçek konmaz.
- Mumlu seviye: `kurallar` içinde `mum` varsa SEMA'daki `mumlar: true`; renk varsa `renkli: true`.

## 6. Üretece notlar (Ajan 11)

- Tanıt seviyelerinde yeni hücre türünden 1–3 adet, çözümün en az bir adımı o kurala dayanmalı.
- Karıştır seviyesindeki eski kural en az 2 hücreyle görünür olmalı (süs olarak değil, çözüme girmeli).
- Engeller tahtanın en fazla %30'u (şartname 3.3).

## 7. Düzeltme döngüsü

Ajan 29 her seviyeyi yeni/orta/usta tipleriyle oynar. Ölçüt: aynı evredeki komşu seviyeler arasında orta oyuncu süresi 2 katından fazla sıçrarsa ya da 5 ardışık seviyede süre ±%10'dan az değişirse (düzlük) Ajan 06 ilgili satırları düzeltir ve `egri.json` yeniden üretilir. Hedef süre: tanıt 20–45 sn, pekiştir 40–75 sn, karıştır 60–100 sn, zirve 90–150 sn, nefes 25–50 sn (orta oyuncu).

Ek ölçütler (v2): komşu seviyeler arasında orta süre ×2'den fazla artmaz; ölçülen zorlukta (orta süre ≥ dünya ortancası ×1,5 ya da yeni oyuncuda kalp bitme ≥ %25) arka arkaya üç seviye olmaz; yeni oyuncunun kalp bitme oranı hiçbir seviyede %25'i geçmez. Zorluk öncelikle **tahta boyutu** ve **ipucu (kütük) sayısıyla** dalgalandırılır; T4 yeni oyuncuda kalp bitirdiği için (tek T4 adımlı 6×6'da %10–50) bir dünyada ancak kendi bloğunda, önce küçük tahtada gelir.

Tahta biçimi: dikdörtgen tahtalar (5×6, 6×7, 7×8; `g ≤ y`) yalnızca karıştır/zirvede değil, çeşit için her evrede kullanılabilir. 5 ardışık seviye aynı boyutta olmaz (düzlük).

D1 makine kopyası betikle yazılır: `node tasarim/egri/dunya-1-plan.mjs` (egri.json `dunya: 1` + dunya-1.md tablosu birlikte; genel kuralları da denetler). Diğer dünyalar v1 tablosundadır.

## 8. Değişiklik kaydı
- v1 (2026-12-04): 8 dünya × 75 seviye planı, egri.json.
- v2 (2026-12-04): denge raporu (Ajan 29) üzerine D1 1–75 yeniden planlandı: 1–48'de T4/T5 yok, zorluk boyut (5×5 → 5×6 → 6×6 → 6×7 → 7×7 → 7×8) ve kütük sayısıyla dalgalanır; yenilikler 4 (kütük), 13 (0 kütüğü), 25 (dolu kütük/T3), 37 (tek aydınlatıcı, büyük tahta), 49 (T4, 5×5'te), 61 (T5). Seviye başına kabul ölçütleri eklendi (§5). Bot (tohum 29, n=20): sıçrama 0, üç zor 0, düzlük 0, yeni oyuncu kalp bitme en çok %20 (n=100'de en çok %14).
- v1.1 (2026-12-04): dünya dosyalarının başlığındaki kademe/tahta aralıkları gerçek tablo değerleriyle eşitlendi; `kademeAraligi` ve `boyutAraligi` anlamı açıklandı. Denetim: 600 seviye, 0 kural ihlali, md tabloları JSON ile birebir.
- v2.1 (2026-12-04, Ajan 11, K2 üretimi): D2–D8 üretildi; yalnızca `kademe` aralıkları değişti (boyut, kural, evre aynı), md tabloları egri.json ile birebir. (a) Üretimde zorunlu genişletmeler: planın aralığında hiç tutmayan seviyelerde aralık üretilen kademeyi kapsayacak kadar açıldı (D7 1, 2, 69; D8 32, 50, 54, 57, 62, 64, 65, 71, 75 ve bot ayarından sonra tutmayanlar); D7 başlık aralığı 1–10 oldu. (b) Bot düzeltmesi, 2 tur (görev K2 madde 5; D1'e dokunulmadı, zirve/tanıt seviyelerine çıkış sıçramaları tasarım gereği bırakıldı): sıçrama a→b'de b'nin aralığı a'nın kademesinin en çok 2 üstüne indi; ölçülen 'arka arkaya zor' dizilerinde her üç seviyeden biri (tanıt/zirve değilse) 1–2 kademe aşağı alındı. Değişen seviye sayısı: D2 25, D3 19, D4 19, D5 8, D6 16, D7 26, D8 10. Bot (tohum 29, n=20) önce → sonra: sıçrama 49 → 38, arka arkaya zor 36 → 17, düzlük 2 → 2. Kalanlar ve ayrıntı: `ofis/raporlar/denge/2026-12-04-k2-uretim.md`.
