# İstek: kurala özgü gerekçeler ve hücre düzeyi adımlar ipucuna çevrilsin — Ajan 10 → Ajan 12

Bağlam: K2 (`ofis/gorevler/K2-600-seviye.md`, Ajan 10 madde 1–2). İnsan çözücüsü artık adımlara isteğe bağlı
`ozel?: OzelGerekce[]` alanı ekliyor (`bulmaca/cozucu/ozel.ts`). Ana `gerekce` birleşimi **değişmedi** (yeni `tur`
eklenmedi; `adimdanIpucu` içindeki `switch` bozulmasın diye). `sonrakiAdim` döndürdüğü adıma bu alanı her zaman
ekliyor; `ozelGerekceler(km, adim)` ile herhangi bir adım için hesaplanabilir. Liste öncelik sırasıyla gelir
(kovuk, çit, ayna, renk, mum, baykuş, su); ilk eleman cümle için yeter.

## Yeni gerekçe türleri (`OZEL_GEREKCE_TURLERI`)
| `kural` | `tur` | Alanlar | Ne zaman | Önerilen cümle fikri |
|---|---|---|---|---|
| su | `su-aydinlanmali` | `su` | T2, hedef su | "Su birikintisine fener konmaz ama aydınlanmalı; onu yalnızca buradan görebiliriz." |
| su | `su-ustunden` | `su` | T2/T3/T1 yolunda su var | "Işık suyun üstünden geçer." |
| baykus | `baykus-gorur` | `baykus` | T1 baykuş | "Buradan baykuş görülür (yansıyan/kovuktan geçen ışık da sayılır)." |
| ayna | `yansiyan-hat` | `ayna` | yol aynadan geçiyor | "Aynadan dönen ışık da görür/aydınlatır." |
| cit | `tek-yon` | `cit`, `gerisi` | yol çitten geçiyor; `gerisi: true` → yalnızca öbür parça bunu görüyor | "Çit ışığı tek yöne geçirir ama göz kamaşması iki yönlüdür." |
| kovuk | `kovuk-gecis` | `kovuk`, `es` | yol kovuktan geçiyor | "Işık bu kovuğa girip eşinden çıkar." |
| mum | `mum-menzil` | `hucre`, `hedef` | T2, hedefe mum yetmiyor | "Mumun ışığı 2 adım; oraya yalnızca fener ulaşır." |
| mum | `dolu-tur-belirsiz` | `hucre` | B2 hücre düzeyi (T1 kütük, T2 tek hücre, T3 kütük doldu, T4 kütük sayımı) | "Burada bir parça olmalı; fener mi mum mu henüz belli değil, ama hangisi olursa olsun şuraları görür." |
| renk | `ayni-renk` | `renk` | T3 renkli | "Yalnızca aynı renk fenerler birbirini rahatsız eder." |
| renk | `cicek-rengi` | `cicek`, `renk` | T2, hedef çiçek | "Çiçek yalnızca kendi renginden ışık ister." |
| renk | `dolu-renk-belirsiz` | `hucre` | B2 renkli | "Burada bir fener olmalı; rengi henüz belli değil." |

## Dikkat
- B2 hücre düzeyi adımları (`ozel` içinde `dolu-*`) **eleme** adımlarıdır: ana gerekçe `kutuk-tam` / `tek-isik` /
  `kutuk-doldu` / `kutuk-sayim` olur ama `acilan` boş olabilir (parça değil yaprak ipucu). Bugünkü `kutuk-tam` ve
  `tek-isik` anahtarları "buraya koy" der; `dolu-*` varsa yaprak cümlesi gerekir.
- Dil anahtarları `oyun/src/dil/` altında (Ajan 34 ile); kod tarafında yalnızca `ozel[0]` okunması önerilir.
- Testler: `test/birim/bulmaca/hucre-ozel.test.ts` her türün örnek tahtasını içerir.

## Yapıldı (Ajan 12, 2026-12-04)
- `bulmaca/ipucu/ipucu.ts`: 11 türün hepsi cümleye çevrildi (`ipucu.ozel.*`, tr/en; 16 anahtar). Ana cümlenin yerine geçenler:
  `dolu-*` (yaprak ipucu, "buraya koy" demez; T3 kütük çeşidi ayrı), T2'de `cicek-rengi` / `mum-menzil` / `su-aydinlanmali`,
  T1'de `baykus-gorur`. Ek (ikinci) cümle: yoldaki kovuk / çit / ayna / su ya da aynı renk. Yalnızca `ozel[0]` değil, türe göre seçilir.
- Ek olarak `elemeEki`: "tek yer/tek tür kaldı" ipucunda öbür adayı dünya kuralı elediyse (baykuşu görür, çitten görür,
  aynı renk, kovuk/ayna/su yolu) bunu ek cümle yapar (hazırlık adımına `ozelGerekceler` aday başına uygulanır);
  mumlu seviyede ipucu motorunun kendi `mum-kisa` türü ("fener burada uzaktakini görürdü").
- Testler: `test/birim/ipucu/ozel-ipucu.test.ts`.
