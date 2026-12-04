# Efekt tarifi (Ajan 26)

Bu belge efektlerin **görünüşünü** (renk, boyut, biçim, eğri, sıra) tarif eder; kodu Ajan 13 (tahta ve ışık) ve Ajan 26 (`oyun/src/efekt`) yazar.

**Süreler bu belgede yazılmaz.** Bütün his sayılarının (süre, gecikme, toplam kutlama süresi, hareket azaltmadaki oranlar) tek kaynağı [`tasarim/kurallar.md` §7 "Dokunuş hissi hedefleri"](../tasarim/kurallar.md#7-dokunuş-hissi-hedefleri-ajan-13-14-18-25-26-bunları-ölçer)'dir; kodda `oyun/src/tahta/zamanlama.ts` ve `oyun/src/efekt/kutlama.ts` bu tablodan okur. Aşağıda "→ §7: …" bir efektin hangi §7 satırına bağlı olduğunu gösterir. §7'de karşılığı olmayan küçük süsler (kıvılcım, rozet nabzı vb.) için süre gerekiyorsa Ajan 05'e istek bırakılır; kendiliğinden sayı uydurulmaz.

Renkler `oyun/src/sanat/palet.ts` içindeki adlarla verilir (`ORTAK.*`, dünya paleti `pl.*`). Boyutlar **kare boyu (k)** cinsindendir; ekranda kare 40–64 px arası. Eğri adları:

| Ad | CSS karşılığı | Nerede |
|---|---|---|
| `yumusakCikis` | `cubic-bezier(.2,.8,.2,1)` | çoğu geçiş |
| `yay` | `cubic-bezier(.34,1.56,.64,1)` | zıplama, rozet çıkışı |
| `girisCikis` | `cubic-bezier(.45,0,.55,1)` | nefes, süzülme |
| `dogrusal` | `linear` | ışık başının ilerleyişi |

**Hareket azaltma** (`prefers-reduced-motion` ya da ayarlardaki seçenek): yer değiştirme/ölçek hareketleri kapanır; yalnız renk ve saydamlık geçişi kalır; zıplama yerine hafif parlama. Işık akışının hızı ve parçacık oranı → §7 "Hareket azaltma açık". Parçacık sayısına ayrıca en fazla 6 tavanı uygulanır; kod ikisinin küçüğünü alır.

**Bütçe:** aynı anda en fazla 60 parçacık (düşük güç kipinde yarısı). Tahta durağanken (hiçbir efekt sürmüyorken) çizim döngüsü durur. SVG filtresi (blur) kullanılmaz; yumuşaklık iç içe 2–3 saydam daireyle verilir.

---

## 1. Işık akışı (fener konunca)

1. **Fener yanışı:** dostun `#fener-cam` öğesinin merkezinde hale açılır: daire yarıçapı 0 → 0,7k, renk `ORTAK.fenerHale`, saydamlık 0 → 0,35, `yumusakCikis`. Cam 1,0 → 1,15 → 1,0 ölçeklenir (`yay`). → §7 "Parça belirme".
2. **Işık başı:** fener karesinden dört yöne (dünya kurallarına göre dört ya da daha az hat) aynı anda çıkar, kare kare ilerler (`dogrusal`). → §7 "Işığın hat boyunca akışı". Görünüş: hat yönünde uzamış elips, boy 0,6k, en 0,28k; çekirdek `ORTAK.fenerCekirdek` (saydamlık 0,95), dışı `ORTAK.fenerIsik` (0,5). Arkasında 1,5k boyunda, saydamlığı 0,4 → 0 inen bir **iz** bırakır.
3. **Kare ısınması:** ışık başı kareye girdiği anda kare karanlık karodan aydınlık karoya geçer (iki karo üst üste, üstteki saydamlık 0 → 1, `yumusakCikis`); karo 1,00 → 1,03 → 1,00 hafif kabarır. Isınma ışık başı geçtikçe zincirlenir, bekletilmez. → §7 "Hücre ısınma".
4. **Engelde duruş:** ışık başı engel/sayılı kütük/çitin kapalı yüzüne varınca söner; engelin o yüzünde küçük bir **kıvılcım** kalır: 3 nokta, yarıçap 0,05k, `ORTAK.fenerIsik`, 0,15k dışa saçılıp söner.
5. **Su (D2):** ışık başı su üstünden geçerken saydamlığı 0,7'ye iner; suyun dalga çizgileri kısa süre `pl.aydinlikAcik` tonuna döner.
6. **Ayna (D4):** ışık başı ayna merkezinde 90° döner; dönüş noktasında 4 kollu yıldız parıltısı (0,3k, `pl.ozelAcik`). → §7 "Ayna / kovuk geçişinde".
7. **Tek yön çit (D6):** ok yönünde geçerken oklar bir kez `ORTAK.fenerIsik` ile yanıp söner; ters yönde varan ışık 4. maddedeki gibi durur.
8. **İkiz kovuk (D7):** ışık kovuğa girince söner, "yut-çıkar" duraksamasından sonra eşinden aynı yönde çıkar. Giriş ve çıkış kovuklarının renk halkası parlar (halka kalınlığı 2,4 → 4 → 2,4). → §7 "Ayna / kovuk geçişinde".
9. **Renkli ışık (D8):** ışık başı A için `ORTAK.renkA`/`renkAAcik`, B için `renkB`/`renkBAcik`. Isınan karenin köşesinde 0,14k'lik işaretçik kalır: A daire, B elmas (renk tek başına bilgi değildir).
10. **Fener kaldırma:** ışık uçtan fenere doğru, akışın kendi adım hızıyla geri çekilir; kareler ısınmanın tersiyle soğur (→ §7 "Işığın hat boyunca akışı" ve "Hücre ısınma"). Başka fenerin aydınlattığı kareler soğumaz.
11. **Uyuyan baykuş aydınlanırsa (D3):** baykuş karosu uyanık hâline geçer (gözler açık + mercan kesikli halka); halka 0,9 → 1,05 → 1 ölçeklenir (`yay`).

## 2. Gözü kamaşma (iki fener birbirini görürse)

- Aradaki hat üzerindeki karelerin üstünde **mercan kesikli çizgi** (`ORTAK.hata`, kalınlık 0,06k, kesik 0,16k / boşluk 0,1k) belirir, saydamlık 0 → 0,9. Çizgi kesik ofsetiyle yavaşça kayar; hareket azaltmada durur.
- İki dost `saskin` ifadesine geçer (+ `dost--saskin` sınıfı: 3 küçük titreme). → §7 "Dost şaşırması".
- Kalp gitmez; yalnızca tahtadaki durumu gösterir (kalp kuralı Ajan 14'ün).

## 3. Yanlış hamle (çözümde yeri olmayan kare)

- Dost konar, `saskin` olur, titrer; ardından **geri seker**: 0,25k yukarı ve 0,6 ölçeğe küçülerek kaybolur (`yumusakCikis`). → §7 "Dost şaşırması" (tepki, geri sekme, kalp kırılma).
- Karede mercan kesikli bir halka (0,8k çap) söner. Ünlem şekli kalp göstergesinin yanında belirir. Ekran sarsıntısı, kırmızı flaş, ağlayan yüz **yok**: oyuncu azarlanmamalı.

## 4. Ateş böceği parçacıkları

İki kullanım: (a) Dünya 1 ve 3 arka planında ortam süsü, (b) kutlamada havalanma.

- **(a) Ortam:** pil kuralı gereği JS döngüsü yoktur; sabit bir öğe havuzu CSS animasyonuyla süzülür ve nabız atar (kod: `oyun/src/efekt`). Görünüş aşağıdaki tablodadır.
- **(b) Kutlama:** sabit havuzlu parçacıklar; zamanlaması → §7 "Son parça → kutlama".

| Özellik | Ortam (a) | Kutlama (b) |
|---|---|---|
| Adet | 6–10 (ekran başına) | 24–40 (düşük güçte yarısı) |
| Boyut | çekirdek r = 0,04k, hale r = 0,12k | çekirdek r = 0,05k, hale r = 0,16k |
| Renk | çekirdek `pl.ozelAcik`, hale `pl.vurgu` (0,35) | çekirdek `ORTAK.fenerCekirdek`, hale `pl.vurgu` (0,45) |
| Hareket | yavaş süzülme, ara ara yön değiştirir (`girisCikis`) | tahtanın aydınlık karelerinden doğar, yukarı 1,5–3k yükselir, yatayda ±0,6k sinüs salınımı |
| Parlaklık | 0,3 ↔ 1 nabız, her biri farklı evrede | doğuşta 0 → 1, sonra 0,6 ↔ 1 nabız, sonunda söner |

Rastgelelik tohumludur (aynı seviye aynı deseni verir); yalnız görsel, oyun durumunu etkilemez.

## 5. Kutlama (son fener konduğunda)

Sıra ve zamanlama → §7 "Son parça → kutlama" (orman dalgası, ateş böcekleri, dostların zıplaması, toplam süre, atlanabilirlik). Bu bölüm yalnız her adımın görünüşünü verir:

1. **Son fenerin ışık akışı** normal biçimde tamamlanır.
2. **Orman dalgası:** aydınlık kareler son fenerden dışa doğru halka halka 1,00 → 1,06 → 1,00 kabarır; karoların üstünden `ORTAK.fenerCekirdek` %25'lik bir parıltı geçer.
3. **Şafak ışıması:** arka plan gökyüzünün alt yarısına `pl.vurgu` %12'lik bir ışıma yayılır ve kalır.
4. **Ateş böcekleri havalanır** (4b).
5. **Dostlar zıplar:** her dost `sevinc` ifadesine geçer ve `dost--sevinc` sınıfı (sıkışma–zıplama–iniş) verilir; dostlar sırayla, dalga hâlinde zıplar.
6. **Engel süsleri:** engellerin üstünde 2–3 minik çiçek/kristal/kar tanesi (dünyaya göre, `pl.vurgu`) 0 → 1 ölçekle açılır (`yay`).
7. **Yıldız rozetleri** sırayla 0 → 1,15 → 1 ölçekle düşer (`yay`); her yıldız kehribar `ORTAK.fenerIsik`, kenarı `#df9f4d`, içinde parıltı.
8. **Sonuç kartı** alttan kayarak gelir (`yumusakCikis`).

Ses eşlemesi (Ajan 18): fener sesi → sevinç cıvıltısı → yıldız başına bir nota; müzik yükselir (§7).

## 6. Arayüz küçük efektleri

- **Dokunma geri bildirimi:** dokunulan karede 0,9k çaplı halka, `ORTAK.vurgu` %40, 0,6 → 1,1 ölçekle söner. → §7 "Dokunuştan ilk görsel geri bildirime".
- **Not yaprağı:** konarken -30° → -20° → -30° hafif sallanır (`yay`); kaldırılırken söner.
- **Sayılı kütük tamamlandı:** yeşil halka + onay rozeti 0 → 1,1 → 1 (`yay`). **Aşım:** mercan kesikli halka + ünlem rozeti, rozet iki kez 1 ↔ 1,12 nabız atar.
- **İpucu vurgusu:** hedef kare çevresinde `ORTAK.fenerIsik` kesiksiz halka, 0,4 ↔ 0,9 saydamlık nabzı; ipucu metni kapanınca söner.
