# Fener Dostları — Stil Rehberi (Ajan 24)

Bu belge oyunun bütün görsellerini bağlar. Renklerin kod karşılığı: `oyun/src/sanat/palet.ts`.
Bütün görseller kodla (SVG dizesi) üretilir; dış görsel, yazı tipi, ikon paketi yoktur.

## 1. Üslup: "Fasulye dostlar"

**Tek cümle:** gece ormanında sıcak bir fener ışığıyla aydınlanan, fasulye gövdeli, iri gözlü, yumuşak renk konturlu küçük hayvanlar.

- **Gövde:** her dost tek parça bir "fasulye/armut" gövdedir; baş ve gövde ayrılmaz. Alt taraf hafif geniş (yere oturan, sağlam his). Tür farkı gövdeyle değil **eklentilerle** (kulak, kanat, anten, boynuz, kuyruk, gaga, yüzgeç, kabuk, desen) ve renkle verilir. Böylece 64 dost tek ailedir ama siluetleri ayrışır.
- **Kontur kararı: yumuşak renkli kontur.** Siyah çizgi yok. Her şeklin konturu kendi dolgu renginin mürekkebe (`#2a2238`) doğru %45 koyulaştırılmış hâlidir; kalınlık 128'lik çizimde **2.2 birim**, uçlar ve köşeler yuvarlak. Bu, karanlık zeminde dostu ayırır ama çocuk kitabı kalınlığına düşmez. Küçük ayrıntılar (desen, benek) konturSUZ çizilir.
- **Gözler:** iri, dikey oval, koyu mürdüm (`#2a2238`), yüzün alt yarısına yakın (sevimlilik buradan gelir, bebeksilik değil: göz büyüklüğü gövde eninin ~%17'sini geçmez). Her gözde iki ışık: üstte beyaz parıltı, altta **kehribar fener yansıması** (`#ffd76a`). Bu küçük kehribar nokta oyunun imzasıdır: her dostun gözünde taşıdığı fener yansır.
- **Yanak:** yumuşak pembe oval (`#ff8fa3`, %45 saydam).
- **Ağız:** küçük; çoğu türde ince gülümseme çizgisi; gagalı türlerde gaga ifadeyi taşır.
- **Fener:** her dost sağ elinde/kanadında/yüzgecinde küçük bir el feneri tutar. Fener SVG'de ayrı `<g id="fener">` grubudur; camı `id="fener-cam"`. Tahta çizimi parlamayı bu grubun konumuna göre ekler (128'lik çizimde cam merkezi yaklaşık **x=100, y=97**).
- **Yasaklar:** parlak plastik görünüm, keskin gerçekçi gölge, dişli/korkutucu yüz, var olan herhangi bir maskot ya da karakterin tanınır özelliği (ör. ünlü sarı elektrikli fare kulakları, belirli fare kulağı silueti, kırmızı burunlu ren geyiği). Şüphede bırakılan özellik çizilmez.
- **Yaş tonu (13+):** oranlar yumuşak ama ifadeler sakin ve zeki; "agu" ifadeleri, emzik, bebek gözü yaşı yok. Renkler doygun ama gece paletiyle bastırılmış.

## 2. Palet

### Ortak renkler
| Ad | Hex | Kullanım |
|---|---|---|
| mürekkep | `#2a2238` | göz, ağız, kontur temeli (saf siyah yok) |
| metin açık | `#f7f0e3` | koyu zemin üstünde metin |
| metin koyu | `#2a2238` | açık zemin üstünde metin |
| fener ışığı | `#ffd76a` | fener camı, ışık akışı ön kenarı |
| fener çekirdeği | `#fff6d2` | camın en parlak noktası |
| fener halesi | `#ffb648` | ışık halesi (saydam) |
| vurgu (nane) | `#7fe0c8` | seçili düğme, odak halkası |
| hata / şaşırma (mercan) | `#ff7a6b` | yanlış hamle, gözü kamaşan dost |
| başarı (yaprak) | `#9be07f` | tamamlanan sayı, doğru |
| renk A (gök mavisi) | `#45b7f0` | renkli fener A, çiçek A |
| renk B (kehribar turuncu) | `#ff9a3c` | renkli fener B, çiçek B |
| not yaprağı | `#8fd17a` / `#4f8f45` | "buraya konmaz" işareti |

Mavi–turuncu çifti renk körlüğünün yaygın türlerinde ayrışır; buna rağmen **renk asla tek başına bilgi taşımaz** (bkz. 5).

### Tahta renkleri (Dünya 1 temel)
| Ad | Hex |
|---|---|
| gece zemini (kareler arası) | `#171c3c` |
| karanlık kare | `#283056`, kenar `#363f6d`, doku `#323b66` |
| aydınlık kare | `#f6c56b`, açık `#ffe7a8`, kenar `#df9f4d`, doku `#e8ad55` |
| kütük üst yüzü / sayı | `#f0d4a0` / `#3a2418` (karşıtlık ~11:1) |

Karanlık kare ile aydınlık kare arasındaki parlaklık farkı büyüktür: aydınlanma renk körü oyuncuda da açıkça görülür.

### 8 dünyanın palet kayması
Aydınlık kare bütün dünyalarda **aynı sıcak kehribar ailesindedir** (ışık hep aynı ışık). Değişen: gökyüzü, karanlık kare tonu, engel malzemesi, dünya vurgusu.

| Dünya | Kayma | Gök üst → alt | Karanlık kare | Engel | Dünya öğesi | Vurgu |
|---|---|---|---|---|---|---|
| 1 Ateş Böceği Ormanı | lacivert, yosun yeşili | `#11163a` → `#2b2f62` | `#283056` | çalı `#2f6450`, kütük `#8a5a3c` | ateş böceği `#b8f06a` | `#b8f06a` |
| 2 Nilüfer Gölü | petrol mavisi | `#0d1e33` → `#1c4558` | `#203f58` | saz `#2f7a62` | su `#3fa9cf` | nilüfer pembesi `#ff9fc2` |
| 3 Baykuş Korusu | mor alacakaranlık | `#17122e` → `#3b2b58` | `#2f2750` | çalı `#3f6440` | baykuş tüyü `#a98455` | lavanta `#c9a7ff` |
| 4 Kristal Mağara | derin mor-mavi | `#0f0c22` → `#2a2350` | `#28284f` | kaya `#4d4b7c` | kristal `#8fe3ff` | `#8fe3ff` |
| 5 Kar Köyü | soğuk mavi, beyaz doku | `#13203e` → `#36517c` | `#2c4064` | karlı kaya `#8a9ab6` | kar `#ffffff` | buz mavisi `#a8e0ff` |
| 6 Rüzgârlı Tepe | gri-yeşil akşam | `#161f38` → `#3d4c62` | `#2d3b4e` | çalı `#4f7442` | çit ahşabı `#c8925a` | buğday `#ffcf5e` |
| 7 Kovuk Vadisi | sonbahar eriği | `#1b1424` → `#4a3140` | `#34293e` | kuru çalı `#7a5a2e` | kovuk `#5a3a28` | balkabağı `#ff9f5a` |
| 8 Kuzey Işıkları Adası | buzul yeşili | `#08172a` → `#163d4c` | `#1f394e` | buz kayası `#8fbccc` | buz `#a9e4f2` | kutup ışığı `#6ff0c0` |

## 3. Işık dili

- **Karanlık kare:** düz, serin, hafif çimen dokulu (2–3 küçük leke). Kenar 1 birim açık ton: kareler birbirinden ayrılır ama göz yormaz.
- **Aydınlık kare:** merkezden kenara **radyal sıcak geçiş** (`aydinlikAcik` → `aydinlikKare`), kenar `aydinlikKenar`. Doku lekeleri sıcak tona döner. Aydınlık kare biraz "kabarık" görünür (üstte 1 birimlik açık iç kenar).
- **Fener:** cam kehribar, çekirdeği krem; çevresinde yumuşak hale (tahtada kare boyunun ~1,4 katı çapında, %35 saydam `#ffb648`).
- **Işık akışı:** fener konunca ışık hattın iki yönüne **kare kare** ilerler (görünüş `sanat/EFEKT.md`, hız ve ısınma süresi [`tasarim/kurallar.md` §7](../tasarim/kurallar.md#7-dokunuş-hissi-hedefleri-ajan-13-14-18-25-26-bunları-ölçer)). Akışın ön kenarında kısa, parlak bir "ışık başı" vardır; geçtiği kare karanlıktan aydınlığa yumuşakça ısınır. Işık engelde durur; engelin yüzünde küçük bir parıltı kalır.
- **Gözü kamaşma:** iki fener birbirini görürse aralarındaki hat **mercan** renge döner VE kesikli çizgiyle çizilir, dostların gözleri şaşkın ifadeye geçer (şekil + renk).
- **Renkli ışık (Dünya 8):** A ışığı mavi tonlu, B ışığı turuncu tonlu kare; ayrıca A ışığının geçtiği karede küçük daire, B'ninkinde küçük elmas işaretçik.
- **Uyuyan baykuş:** karanlık kalmalı; aydınlanırsa gözlerini açar, mercan kesikli halka çıkar.

## 4. Yazı tipi kararı
Dış yazı tipi yok. Sistem yuvarlak yığını:

```
ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif
```
- Başlık 700, gövde 500, küçük etiket 600 + harf aralığı 0.02em.
- Sayılar için `font-variant-numeric: tabular-nums` (süre ve sayaç zıplamaz).
- **Tahtadaki sayılar yazı tipiyle değil, SVG yoluyla çizilir** (`sayiliKutukSvg`): her cihazda aynı ve net.
- En küçük metin 14 px; metin–zemin karşıtlığı en az 4.5:1.

## 5. Simge dili ve "yalnızca renk değil" kuralı
- Simgeler 24×24 ızgarada, 2 birim yuvarlak uçlu çizgi, dolgusuz ya da tek düz dolgu; köşeler yuvarlak (r ≥ 2).
- Arayüz simgeleri fener temalıdır: ipucu = küçük fener, kalp = yaprak biçimli kalp, yıldız = 5 köşeli yuvarlak yıldız, not = yaprak, geri al = kıvrık ok.
- **Bilgi asla yalnızca renkle verilmez:**
  - Renkli fener A = **yuvarlak cam** + mavi; B = **elmas cam** + turuncu.
  - Renkli çiçek A = **yuvarlak yapraklar** + mavi; B = **sivri yıldız yapraklar** + turuncu.
  - İkiz kovuk çifti = renk + **şekil rozeti** (daire, üçgen, kare, elmas, yıldız, kalp, hilal, artı).
  - Hata = mercan + kesikli çizgi / ünlem şekli; tamam = yeşil + onay işareti.
  - Tek yön çit = büyük çift ok (yön şekille).
  - Dost ifadeleri de şekille ayrılır: sevinç = kapalı yay gözler + kehribar pırıltılar; şaşkın = yuvarlak açık gözler + mercan çizgiler; uyku = aşağı yay gözler + "z" yolları (yazı tipi değil).
  - Su, baykuş, ayna, çit ve kovuk karoları her dünyada kendi asıl dünyasının rengini korur (ör. su hep göl mavisi): kurallar dünyalar arası karışınca da tanınır.

## 6. Hareket ilkeleri
Süreler bu belgede yazılmaz; bütün his sayılarının tek kaynağı [`tasarim/kurallar.md` §7](../tasarim/kurallar.md#7-dokunuş-hissi-hedefleri-ajan-13-14-18-25-26-bunları-ölçer). Bu bölüm yalnız hareketin karakterini verir.
- Yumuşak ama kısa; çoğu geçişte `cubic-bezier(.2,.8,.2,1)` eğrisi.
- Sevinç zıplaması yay gibi (kısa sıkışma → zıplama → yumuşak iniş). Şaşırma: 3 hızlı küçük titreme, azarlamaz. Uyku: yavaş, sakin nefes.
- `prefers-reduced-motion` açıkken zıplama/titreme kapanır; yalnızca renk ve saydamlık geçişi kalır.

## 7. Onay ölçütleri (Ajan 24 her görsel işi bunlarla onaylar)
1. Karanlık zeminde siluet okunuyor mu (kontur görünür mü)?
2. 48 px'e küçültülünce tür hâlâ tanınıyor mu?
3. Bilgi yalnızca renkle mi veriliyor? (Öyleyse geri döner.)
4. Var olan bir karaktere benziyor mu? (Öyleyse geri döner.)
5. SVG kendi kendine yetiyor mu (xmlns var, dış referans/yazı tipi yok)?

Denetim aracı: `node sanat/araclar/onizleme.mjs` bütün dostları (4 ifade + 48 px) ve bütün karoları `sanat/onizleme/index.html` sayfasına döker; her SVG'de xmlns, dış referans, yazı tipi, XML dengesi ve tanımsız `url(#…)` denetlenir. Bir sorun bile varsa araç 1 ile çıkar.
