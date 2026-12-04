# Efekt tarifi (Ajan 26)

Bu belge efektlerin **görünüşünü** tarif eder; kodu Ajan 13 (tahta ve ışık) yazar. Renkler `oyun/src/sanat/palet.ts` içindeki adlarla verilir (`ORTAK.*`, dünya paleti `pl.*`). Süreler ms, boyutlar **kare boyu (k)** cinsindendir; ekranda kare 40–64 px arası. Eğri adları:

| Ad | CSS karşılığı | Nerede |
|---|---|---|
| `yumusakCikis` | `cubic-bezier(.2,.8,.2,1)` | çoğu geçiş |
| `yay` | `cubic-bezier(.34,1.56,.64,1)` | zıplama, rozet çıkışı |
| `girisCikis` | `cubic-bezier(.45,0,.55,1)` | nefes, süzülme |
| `dogrusal` | `linear` | ışık başının ilerleyişi |

**Hareket azaltma** (`prefers-reduced-motion` ya da ayarlardaki seçenek): bütün yer değiştirme/ölçek hareketleri kapanır; yalnız renk ve saydamlık geçişi kalır (süreler yarıya iner). Parçacıklar en fazla 6 taneye düşer ve kıpırdamadan söner.

**Bütçe:** aynı anda en fazla 60 parçacık (düşük güç kipinde 24). Tahta durağanken (hiçbir efekt sürmüyorken) çizim döngüsü durur. Parçacıklar tek bir tuval katmanında, yuvarlak çizilir; SVG filtresi (blur) kullanılmaz, yumuşaklık iç içe 2–3 saydam daireyle verilir.

---

## 1. Işık akışı (fener konunca)

1. **Fener yanışı (0–120 ms):** dostun `#fener-cam` öğesinin merkezinde hale açılır: daire yarıçapı 0 → 0,7k, renk `ORTAK.fenerHale`, saydamlık 0 → 0,35, `yumusakCikis`. Aynı anda cam 1,0 → 1,15 → 1,0 ölçeklenir (120 ms, `yay`).
2. **Işık başı:** fener karesinden dört yöne (dünya kurallarına göre dört ya da daha az hat) aynı anda çıkar. Her kareye **45 ms**'de geçer (`dogrusal`). Görünüş: hat yönünde uzamış elips, boy 0,6k, en 0,28k; çekirdek `ORTAK.fenerCekirdek` (saydamlık 0,95), dışı `ORTAK.fenerIsik` (0,5). Arkasında 1,5k boyunda, saydamlığı 0,4 → 0 inen bir **iz** bırakır.
3. **Kare ısınması:** ışık başı bir karenin ortasına vardığında kare karanlık karodan aydınlık karoya **180 ms**'de geçer (iki karo üst üste, üstteki saydamlık 0 → 1, `yumusakCikis`). Karo 1,00 → 1,03 → 1,00 hafif kabarır (180 ms). Kare sırası bekletilmez: ısınma ışık başı geçtikçe zincirlenir.
4. **Engelde duruş:** ışık başı engel/sayılı kütük/çitin kapalı yüzüne varınca söner (80 ms) ve engelin o yüzünde küçük bir **kıvılcım** kalır: 3 nokta, yarıçap 0,05k, `ORTAK.fenerIsik`, 0,15k dışa saçılıp 220 ms'de söner.
5. **Su (D2):** ışık başı su üstünden geçerken saydamlığı 0,7'ye iner, suyun dalga çizgileri 300 ms boyunca `pl.aydinlikAcik` tonuna döner.
6. **Ayna (D4):** ışık başı ayna merkezinde 90° döner; dönüş noktasında 120 ms süren bir parıltı (4 kollu yıldız, 0,3k, `pl.ozelAcik`).
7. **Tek yön çit (D6):** ok yönünde geçerken oklar 150 ms `ORTAK.fenerIsik` ile yanıp söner; ters yönde varan ışık 4. maddedeki gibi durur.
8. **İkiz kovuk (D7):** ışık kovuğa girince söner, **90 ms sonra** eşinden aynı yönde çıkar. Giriş ve çıkış kovuklarının renk halkası 200 ms parlar (halka kalınlığı 2,4 → 4 → 2,4).
9. **Renkli ışık (D8):** ışık başı A için `ORTAK.renkA`/`renkAAcik`, B için `renkB`/`renkBAcik`. Isınan karenin köşesinde 0,14k'lik işaretçik kalır: A daire, B elmas (renk tek başına bilgi değildir).
10. **Fener kaldırma:** aydınlık kareler, fenere en uzaktan başlayarak geri sırayla **30 ms aralıkla** 140 ms'de soğur (geri akış). Kalan başka fenerin aydınlattığı kareler soğumaz.
11. **Uyuyan baykuş aydınlanırsa (D3):** baykuş karosu uyanık hâline geçer (gözler açık + mercan kesikli halka), halka 0,9 → 1,05 → 1 ölçeklenir (240 ms, `yay`).

## 2. Gözü kamaşma (iki fener birbirini görürse)

- Aradaki hat üzerindeki karelerin üstünde **mercan kesikli çizgi** (`ORTAK.hata`, kalınlık 0,06k, kesik 0,16k / boşluk 0,1k) belirir; 160 ms'de saydamlık 0 → 0,9. Çizgi 1,2 s'lik döngüyle yavaşça kayar (kesik ofseti); hareket azaltmada durur.
- İki dost `saskin` ifadesine geçer (+ `dost--saskin` sınıfı: 3 küçük titreme, 360 ms).
- Kalp gitmez; yalnızca tahtadaki durumu gösterir (kalp kuralı Ajan 14'ün).

## 3. Yanlış hamle (çözümde yeri olmayan kare)

- Dost konar, `saskin` olur, 360 ms titrer; ardından **geri seker**: 0,25k yukarı ve 0,6 ölçeğe küçülerek 220 ms'de kaybolur (`yumusakCikis`).
- Karede 400 ms boyunca mercan kesikli bir halka (0,8k çap) söner. Ünlem şekli kalp göstergesinin yanında belirir. Ekran sarsıntısı, kırmızı flaş, ağlayan yüz **yok**: oyuncu azarlanmamalı.

## 4. Ateş böceği parçacıkları

İki kullanım: (a) Dünya 1 ve 3 arka planında ortam süsü, (b) kutlamada havalanma.

| Özellik | Ortam (a) | Kutlama (b) |
|---|---|---|
| Adet | 6–10 (ekran başına) | 24–40 (düşük güç: 12) |
| Boyut | çekirdek r = 0,04k, hale r = 0,12k | çekirdek r = 0,05k, hale r = 0,16k |
| Renk | çekirdek `pl.ozelAcik`, hale `pl.vurgu` (0,35) | çekirdek `ORTAK.fenerCekirdek`, hale `pl.vurgu` (0,45) |
| Hareket | yavaş süzülme 6–12 px/s, her 2–4 s'de yön değiştirir (`girisCikis`) | tahtanın aydınlık karelerinden doğar, yukarı 1,5–3k yükselir, yatayda ±0,6k sinüs salınımı |
| Parlaklık | 1,6–2,8 s periyotla 0,3 ↔ 1 nabız, her biri farklı evrede | doğuşta 0 → 1 (120 ms), sonra 0,6 ↔ 1 nabız |
| Ömür | sürekli (ekran görünürken) | 1400–2200 ms, sonunda 300 ms sönme |

Rastgelelik tohumludur (aynı seviye aynı deseni verir); yalnız görsel, oyun durumunu etkilemez.

## 5. Kutlama (son fener konduğunda)

Toplam ~1,8 s; oyuncu dokunursa sonuç ekranına hemen geçilir (atlanabilir).

| Zaman (ms) | Olay |
|---|---|
| 0 | Son fenerin ışık akışı normal biçimde tamamlanır. |
| 0–600 | **Orman aydınlanması:** bütün aydınlık kareler, son fenerden dışa doğru halka halka (mesafe başına 40 ms) 1,00 → 1,06 → 1,00 kabarır; aynı anda karolar üstüne `ORTAK.fenerCekirdek` %25'lik bir parıltı geçer. |
| 150 | Arka plan gökyüzünün alt yarısına `pl.vurgu` %12'lik bir şafak ışıması 600 ms'de yayılır ve kalır. |
| 200–2200 | **Ateş böcekleri havalanır** (4b). |
| 300 | **Dostlar zıplar:** her dost `sevinc` ifadesine geçer ve `dost--sevinc` sınıfı (620 ms, `yay` benzeri sıkışma–zıplama–iniş) verilir; dostlar arası 60 ms gecikme (dalga). |
| 500 | Engellerin üstünde 2–3 minik çiçek/kristal/kar tanesi (dünyaya göre, `pl.vurgu`) 0 → 1 ölçekle açılır (240 ms, `yay`). |
| 900 | Yıldız rozetleri sırayla (180 ms arayla) 0 → 1,15 → 1 ölçekle düşer (`yay`); her yıldız kehribar `ORTAK.fenerIsik`, kenarı `#df9f4d`, içinde parıltı. |
| 1800 | Sonuç kartı alttan 240 ms'de kayarak gelir (`yumusakCikis`). |

Ses eşlemesi (Ajan 18): 0'da fener sesi, 300'de sevinç cıvıltısı, 900'den itibaren yıldız başına bir nota.

## 6. Arayüz küçük efektleri

- **Dokunma geri bildirimi:** dokunulan karede 0,9k çaplı halka, `ORTAK.vurgu` %40, 0,6 → 1,1 ölçek, 200 ms'de söner.
- **Not yaprağı:** konarken -30° → -20° → -30° hafif sallanır (240 ms, `yay`); kaldırılırken 120 ms'de söner.
- **Sayılı kütük tamamlandı:** yeşil halka + onay rozeti 0 → 1,1 → 1 (220 ms, `yay`). **Aşım:** mercan kesikli halka + ünlem rozeti, rozet 2 kez 1 ↔ 1,12 nabız (2 × 200 ms).
- **İpucu vurgusu:** hedef kare çevresinde `ORTAK.fenerIsik` kesiksiz halka, 1,2 s periyotla 0,4 ↔ 0,9 saydamlık nabzı; ipucu metni kapanınca 200 ms'de söner.
