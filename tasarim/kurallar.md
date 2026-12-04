# Kurallar ve Mekanik (Ajan 05)

Sürüm 1.2 · 2026-12-04 · Sahibi: Ajan 05 · Üst belge: [GDD.md](GDD.md) · Hücre karakterleri: [seviyeler/SEMA.md](seviyeler/SEMA.md)

Bu belge **tek doğru kaynaktır**: kural motoru (Ajan 14), çözücü (Ajan 10), üreteç (Ajan 11), ipucu (Ajan 12) ve tahta (Ajan 13) burada yazanı uygular. Bir davranış burada yoksa önce buraya yazılır, sonra koda girer. Her kural SEMA.md'deki hücre karakterleriyle birebir eşleşir.

Oyunda ve metinlerde yalnızca kendi terimlerimiz kullanılır: **fener dostu / fener**, **minik mum**, **sayılı kütük**, **göz kamaşması**, **yaprak**.

---

## 1. Terimler

| Terim | Anlamı |
|---|---|
| **Parça** | Oyuncunun koyduğu şey: `fener` (F), `mum` (m), renkli fener `fenerA` (A) / `fenerB` (B). Parçaya oyunda "fener dostu" denir; dost yalnızca görünüştür, güç farkı yoktur. |
| **Işın** | Bir parçanın dört yöne (yukarı, sağ, aşağı, sol) yürüyen ışığı. |
| **Aydınlatmak** | Işının bir hücreye girmesi. Parçanın kendi hücresi de aydınlıktır. |
| **Görmek** | A parçasının ışını B'nin hücresine giriyorsa "A, B'yi görür". |
| **Çakışma (göz kamaşması)** | A, B'yi görüyor **ya da** B, A'yı görüyorsa ve ikisi aynı çakışma grubundaysa ikisi birlikte duramaz. Çakışma her zaman **simetriktir**. |
| **Açılacak hücre** | Aydınlanması zorunlu hücre: boş çimen `.`, su `~`, renkli çiçek `A`/`B` (renk şartıyla). |
| **Karanlık hücre** | Hiçbir ışının girmemesi zorunlu hücre: uyuyan baykuş `o`. |

## 2. Çekirdek kural (Dünya 1'den itibaren her yerde)

1. Tahta `g × y` hücredir (5×5 – 10×10).
2. Oyuncu parçayı yalnızca **boş çimen** (`.`) hücresine koyar. Başka hiçbir hücreye parça konmaz.
3. Bir parçanın ışını kendi hücresinden dört yöne, **tahta kenarına ya da ışığı durduran bir hücreye** kadar yürür. Durduran hücreye girmez (o hücre aydınlanmaz).
4. **Parçalar ışığı durdurmaz.** Işın başka bir parçanın hücresinden geçip devam eder (çakışma olsa da olmasa da).
5. **Bütün açılacak hücreler aydınlanmalı.**
6. **Hiçbir iki parça çakışmamalı** (aynı çakışma grubundaki iki parça birbirini görmemeli).
7. Bir parça kendi ışınıyla kendi hücresine geri dönerse (ayna/kovuk döngüsü) bu çakışma **sayılmaz**.
8. Seviye, 5–7'nin hepsi ve aşağıdaki dünya kurallarının hepsi aynı anda sağlandığında **çözülmüş** olur.
9. **Verilen parçalar** (SEMA `verilen`; D1 1–3 ve kural öğretici tahtaları): seviye başında yerindedir, çözümün parçasıdır, oyuncu kaldıramaz ve geri alamaz; dokunulunca "konamaz" titreşimi (ceza yok). Işıkları açılışta yumuşakça yanar.
10. Her seviyenin **tam bir çözümü** vardır ve T1–T5 teknikleriyle **tahminsiz** çözülür (kanıt: Ajan 10 kesin + insan çözücüsü).

## 3. Sayılı kütük (`0`–`4`) — Dünya 1, seviye 4'ten itibaren

- Engel gibi davranır: parça konmaz, aydınlanması gerekmez, **ışığı durdurur**.
- Üstündeki sayı, **dört dik komşusundaki** (yukarı, sağ, aşağı, sol; çapraz değil) parça sayısının **tam** değeridir.
- **Her parça türü 1 sayılır**: fener, mum, renkli A, renkli B.
- Kovuk üstünden ya da ayna üstünden "komşuluk" yoktur; yalnızca fiziksel dört komşu sayılır.
- Sayısız engel (`#`) hiçbir şey söylemez.

## 4. Sekiz dünya kuralı

Her dünyanın kuralı o dünyada tanıtılır; sonraki dünyalar eskileri karıştırır (bkz. [egri/genel.md](egri/genel.md)).

### 4.1 Dünya 1 — Ateş Böceği Ormanı: temel kural + sayılı kütük
Bölüm 2 ve 3. Kural adları: `temel`, `kutuk`.

### 4.2 Dünya 2 — Nilüfer Gölü: su birikintisi `~` (kural adı `su`)
- Parça **konmaz**.
- **Aydınlanmalıdır** (açılacak hücre).
- Işın üstünden **geçer** ve aydınlatır; durmaz.
- Su üstünden iki parça birbirini görür → çakışır.
- Su, sayılı kütüğün komşusu olabilir; parça içermediği için sayıya 0 katar.

### 4.3 Dünya 3 — Baykuş Korusu: uyuyan baykuş `o` (kural adı `baykus`)
- Parça konmaz.
- **Karanlık kalmalıdır**: hiçbir ışın baykuş hücresine giremez.
- Bu yüzden **baykuşu gören bir parça konamaz** (yasak hamle). Oyunda bu hamle yanlış hamle sayılır (bölüm 6) ve dost "şşş" yapar.
- Işın baykuşa çarptığında durur (baykuşun ötesine ışık hiçbir zaman geçmez; zaten geçmesine izin veren hamle yasaktır).
- Baykuş, aynalı ya da kovuklu bir yoldan da görülemez: yansıyan / ışınlanan ışın baykuşa varıyorsa o parça da yasaktır.

### 4.4 Dünya 4 — Kristal Mağara: ayna kristali `/` `\` (kural adı `ayna`)
- Parça konmaz. **Aynanın hücresi aydınlanmaz** ve aydınlanması gerekmez.
- Ayna iki yüzlüdür; ışın hangi yandan gelirse gelsin 90° döner ve bir sonraki hücreye geçer:

| Gelen yön → | `/` sonrası | `\` sonrası |
|---|---|---|
| sağa (→) | yukarı (↑) | aşağı (↓) |
| sola (←) | aşağı (↓) | yukarı (↑) |
| yukarı (↑) | sağa (→) | sola (←) |
| aşağı (↓) | sola (←) | sağa (→) |

- Yansıyan ışın her bakımdan normal ışındır: aydınlatır, parça görür (çakışma doğurur), baykuşa çarparsa yasaktır.
- Döngü: aynı (hücre, yön) ikinci kez ziyaret edilirse ışın biter.

### 4.5 Dünya 5 — Kar Köyü: minik mum (kural adı `mum`)
- İkinci parça türü. Boş çimene konur.
- Işını **her yöne en fazla 2 adım** gider. **Adım** = ışının girdiği her hücre (boş, su, çiçek, ayna, çit, kovuk hücresi dahil). Kovuktan eşine ışınlanma **ek adım saymaz** (ışın eşin hücresinden devam eder; eşten sonraki hücre bir sonraki adımdır).
  - Örnek: mumun sağında ayna varsa 1. adım ayna hücresi (aydınlanmaz), 2. adım aynadan döndükten sonraki hücre.
- Durduran hücreler (engel, kütük, baykuş, ters çit) mumu da durdurur.
- **Çakışma, fenerle aynıdır** ve simetriktir: fener ile mum, mum ile mum aynı çakışma grubundadır. Fener 5 hücre ötedeki mumu görüyorsa ikisi çakışır, mum fenere ulaşamasa bile.
- Mum sayılı kütükte 1 sayılır.
- Hangi hücreye fener, hangisine mum geleceği çözümün parçasıdır; yanlış tür yanlış hamledir (bölüm 6).

### 4.6 Dünya 6 — Rüzgârlı Tepe: tek yön çit `>` `<` `^` `v` (kural adı `cit`)
- Parça konmaz, aydınlanması gerekmez.
- **Yalnızca ok yönünde hareket eden ışın** çit hücresine girer ve aynı yönde geçip devam eder. Diğer üç yönden gelen ışın çite girmeden durur.
- Görme tek yönlü olabilir (A, B'yi çitten görür; B, A'yı göremez) ama **çakışma yine de simetriktir**: biri diğerini görüyorsa ikisi çakışır.
- Mum için çit hücresi 1 adımdır.

### 4.7 Dünya 7 — Kovuk Vadisi: ikiz kovuk `a`–`h` (kural adı `kovuk`)
- Aynı harfli iki hücre bir çifttir. Parça konmaz, aydınlanması gerekmez.
- Işın, hangi yönden gelirse gelsin bir kovuğa girdiğinde **eşinin hücresinden aynı yönde** çıkar ve eşten sonraki hücreye yürür.
- Eşten sonraki hücre tahta dışıysa ya da ışığı durduruyorsa ışın orada biter.
- Işınlanan ışın başka bir kovuğa girerse yeniden ışınlanır; aynı (hücre, yön) ikinci kez gelirse biter.
- Kovuk komşuluk sağlamaz (sayılı kütük için de, çakışma için de yalnızca ışın yolu önemlidir).

### 4.8 Dünya 8 — Kuzey Işıkları Adası: renkli fenerler (kural adı `renk`)
- Renkli seviyelerde iki parça türü vardır: **fenerA** (Buz: buz mavisi `#45b7f0`, yuvarlak/daire işaret) ve **fenerB** (Güneş: gün turuncusu `#ff9a3c`, elmas işaret); renk ve şekil kodu sanat/STIL.md §3 ve oyun/src/sanat/palet.ts ile aynıdır. Renk her zaman **şekille de** ayırt edilir (erişilebilirlik).
- Menzil fener gibidir (sınırsız).
- **Yalnızca aynı renkler çakışır.** A ile B birbirini görebilir; sorun yoktur.
- Boş çimen ve su **herhangi bir renkle** aydınlanır.
- **Renkli çiçek** `A` / `B`: parça konmaz; **kendi renginden en az bir ışın** almalıdır. Öbür rengin ışığını da alabilir (yasak değildir). Işın çiçeğin üstünden geçer.
- Renkli seviyelerde düz fener ve mum **kullanılmaz**. Kural `renk` ve `mum` aynı seviyede hiçbir zaman bulunmaz.
- Sayılı kütük her iki rengi de 1 sayar.

## 5. Kural birleşimleri — karar tablosu

| Birleşim | Karar |
|---|---|
| ayna + kovuk | Yansıyan ışın kovuğa girerse yeni yönüyle eşinden çıkar. Kovuktan çıkan ışın aynaya çarparsa döner. Her ikisinde de (hücre, yön) döngü koruması geçerli. |
| ayna + mum | Ayna hücresi 1 adım. Mumun bitişiğindeki ayna, mumun o yönde yalnızca 1 hücre daha aydınlatabilmesi demektir. |
| kovuk + mum | Kovuk hücresine giriş 1 adım; ışınlanma 0 adım; eşten sonraki hücre 1 adım. Yani mum → kovuk → (eş) → hücre: 2 adımda biter. |
| çit + mum | Çit hücresi 1 adım (yalnızca ok yönünde girilebilir). |
| su + mum | Su hücresi 1 adım ve aydınlanır. |
| ayna + baykuş / kovuk + baykuş | Dolaylı yoldan baykuşa varan ışın da yasaktır; o parça konamaz. |
| ayna + çit | Aynadan dönen ışının yeni yönü çitin okuyla aynıysa geçer, değilse durur. |
| kovuk + çit | Eşten çıkan ışının yönü çitin okuyla karşılaştırılır. |
| su + renk | Su hangi renkle olursa olsun aydınlanır. |
| renk + ayna / kovuk / çit | Işın rengini korur. Çakışma yalnızca aynı renk arasında. |
| renk + baykuş | Hiçbir rengin ışını baykuşa giremez. |
| renk + mum | **Yasak birleşim**: üreteç bu ikisini aynı seviyeye koymaz. |
| kütük + her şey | Kütük ışığı durdurur; yalnızca dört dik komşudaki parçaları sayar (her tür 1). |
| parça kendini görür | Çakışma değildir (döngü). |
| ışık tahta dışına | Biter. Tahta kenarı sarmaz. |
| baykuş + mum | Mum baykuşa 2 adımdan uzaksa (yolu boyunca) yasak değildir; yalnızca ışının gerçekten girdiği hücreler önemlidir. |

## 6. Dokunuş ve kontrol

### 6.1 Normal kip
| Hareket | Sonuç |
|---|---|
| Boş çimene dokun (tek parça türlü dünya) | Fener konur. |
| Parçaya dokun (tek parça türlü dünya) | Parça kaldırılır. |
| Boş çimene / parçaya dokun (**mumlu seviye**) | Tür döngüsü: **boş → fener → mum → boş**. |
| Boş çimene / parçaya dokun (**renkli seviye**) | Tür döngüsü: **boş → fenerA → fenerB → boş**. |
| Yapraklı hücreye dokun | Yaprak kalkar, parça **konmaz** (yanlışlıkla koymaya karşı). |
| Uzun bas (≥ 380 ms) boş hücreye | Yaprak koy. Yapraklı hücrede: yaprağı kaldır. Parçalı hücrede: hiçbir şey. |
| Parça konamayan hücreye dokun (engel, su, ayna…) | Hücre hafifçe titrer, ses yok, ceza yok. |
| Not kipi düğmesi açıkken dokun | Yaprak koy/kaldır (parça hiç konmaz). |

- **Döngülü dünyalarda denetim gecikmesi:** aynı hücreye son dokunuştan **450 ms** sonra tür "oturur" ve ancak o zaman denetlenir. Böylece oyuncu fener→mum geçerken cezalandırılmaz. Oturmadan önce hücre küçük bir halkayla bekleme gösterir. Son tür "boş" ise denetim yoktur.
- Geri al / ileri al sınırsız ve ücretsizdir; parça koyma, kaldırma ve yaprakları kapsar. Geri sekmiş yanlış hamleler geçmişe girmez; geri al kalbi geri vermez.
- Yaprak koymak hiçbir zaman ceza getirmez; doğru bir parçanın yerine yaprak konması da cezasızdır.

### 6.2 Kalp kuralı (yolculuk, Sonsuz Orman, etkinlik seviyeleri)
- Her seviye **3 kalple** başlar.
- Oturan parça **çözümle karşılaştırılır**:
  - **Yanlış yer**: çözümde o hücrede parça yok → yanlış.
  - **Yanlış tür**: çözümde o hücrede başka tür var (fener yerine mum, A yerine B) → yanlış.
  - **Yasak hamle**: baykuşu görmek → yanlış (zaten çözümde olamaz).
- Yanlışta: dost şaşırır, parça **geri seker** (konmaz), **1 kalp gider**. Tahta değişmez.
- Doğru parçalar kalır; bu yüzden normal kipte tahtada çakışma hiç oluşmaz.
- Kalpler biterse "Kalpler bitti" penceresi: (a) ödüllü reklamla +1 kalp, (b) ışık tanesiyle +1 kalp (fiyat: [ekonomi.json](ekonomi/ekonomi.json)), (c) baştan başla. (a)/(b) seçilirse tahta korunur, kaldığı yerden sürülür. Zamanla dolan can sistemi yoktur.
- Kalp alıp sürdürmek Kusursuz Seriyi bozmaz ama o seviye seriyi **büyütmez** (seri yalnızca kalpler bitmeden geçilen seviyelerle büyür, şartname 2.5). "Baştan başla" ya da seviyeden çıkmak seriyi sıfırlar; kurtarma önerilir (bkz. [ekonomi.md](ekonomi/ekonomi.md)).

### 6.3 Günlük bulmaca
Kalp yok. Her yanlış hamle (aynı tanım) parçayı geri sektirir ve süreye **+10 sn** ekler.

### 6.4 Usta kipi (ayarlardan)
- Anında denetim ve kalp kapalıdır. Yanlış parçalar tahtada kalır; çakışan parçalar gözleri kamaşmış görünür (görsel, cezasız).
- **Denetle** düğmesi: kuralları denetler, kaç hatalı parça olduğunu söyler (hangileri olduğunu değil). Her başarısız denetim bir "hata" sayılır.
- Tahta bütün kuralları sağladığı anda seviye çözülür.
- Yıldız: 1★ bitirmek, 2★ ipucusuz, 3★ ipucusuz ve başarısız denetimsiz.

### 6.5 Yıldız (yolculuk)
1★ bitirmek · 2★ ipucu kullanmadan bitirmek · 3★ ipucu kullanmadan ve hiç kalp kaybetmeden bitirmek. Yıldızlar birikimlidir (3★ = üç yıldız). Süre baskısı yoktur.

## 7. Dokunuş hissi hedefleri (Ajan 13, 14, 18, 25, 26 bunları ölçer)

| Ölçüt | Hedef |
|---|---|
| Dokunuştan ilk görsel geri bildirime | ≤ 50 ms (en fazla 3 kare, 60 FPS) |
| Parça belirme (ölçek 0.6 → 1.1 → 1.0) | 180 ms, yay benzeri yumuşama |
| Işığın hat boyunca akışı | **35 ms/kare**; bir ışın en fazla 300 ms sürer (uzun hatlarda kare süresi kısalır: `min(35, 300 / uzunluk)`) |
| Hücre ısınma (karanlıktan aydınlığa) | 120 ms, ışın hücreye girdiği anda başlar |
| Ayna / kovuk geçişinde | ayna parıltısı 80 ms; kovukta 60 ms "yut-çıkar" duraksaması (toplam ışın süresine dahil) |
| Dost sevinci (doğru parça) | ışın bitince 0–150 ms içinde başlar, 400 ms sürer |
| Dost şaşırması (yanlış) | dokunuştan ≤ 80 ms; geri sekme 250 ms; kalp kırılma 300 ms; tahta sallanmaz, kırmızı yanıp sönme yok (azarlama yok) |
| — geri sekme (açıklama) | **Dostun değil, yanlış konan parçanın** hareketidir: parça hücreye hızla konar, yukarı sıçrar ve söner. Hareket 250 ms, ardından en fazla 80 ms sönme kuyruğu (toplam ≤ 330 ms). Sekerken parçanın dostu şaşkın yüzlüdür. |
| — dost şaşırma titremesi | Bilgi alanındaki dost: 3 küçük sağa-sola titreme (en çok %4 kayma, 3°), **360 ms, tek sefer**, yumuşak giriş-çıkış. Dokunuştan ≤ 80 ms içinde başlar. Kalp kırılmasıyla (300 ms) aynı anda biter gibi durur; daha hızlı ya da büyük olmaz (azarlama hissi vermesin). |
| — dost şaşkın yüzü (tahtada) | Şaşkın ifade **520 ms** görünür kalır, sonra normale döner. Titremeden (360 ms) ve sekmeden (≤ 330 ms) uzundur: hareket bittikten sonra yüz bir an daha okunur. Hücre çakışma hattındaysa çakışma sürdükçe şaşkın kalır. |
| Dost uyku nefesi (boşta) | Sürekli, yavaş: **3,2 sn döngü** (dakikada ~19 nefes, dinlenen nefes aralığında), ölçek en çok %2,5 eni / %3,5 boyu; yumuşak giriş-çıkış. Dikkat çekmez, yalnızca "canlı" gösterir. |
| Konamaz hücre titremesi | Yalnız o kare, 3 küçük yatay sarsıntı, **220 ms**; tahta sallanmaz. |
| Çakışma hattı | **1200 ms** titrer, sonra kesikli mercan hat durağan kalır. |
| Döngülü dünyada oturma gecikmesi | 450 ms |
| Uzun basma eşiği | 380 ms |
| Son parça → kutlama | 0–600 ms orman dalgası (son parçadan dışa doğru), 400–1800 ms ateş böcekleri havalanır, 600–1600 ms dostlar zıplar, müzik yükselir; **toplam 2.4 sn** sonra sonuç ekranı. 0.8 sn'den sonra dokunarak atlanabilir. |
| Titreşim (destekleniyorsa, ayarlardan kapatılır) | parça koy 10 ms · yaprak 5 ms · yanlış 2 × 30 ms (40 ms ara) · kutlama 3 × 20 ms (80 ms ara) |
| Ses | parça sesi perdesi aydınlanan yeni hücre sayısıyla yükselir; yanlışta yumuşak "hı?" tonu, alçak perdeli değil |
| Hareket azaltma açık | ışık akışı anında (0 ms), parçacıklar %30, zıplama yerine hafif parlama (aynı süre, 400 ms). Dost titremesi ve uyku nefesi **kapalı** (dost durağan), şaşkın yüz yine 520 ms görünür. Geri sekmede sıçrama ve ölçek yok, parça yerinde söner (aynı süre). Konamaz hücre ve çakışma hattı titremez; çakışma hattı doğrudan durağan kesikli çizilir. |
| Kare hızı | Kutlama dahil 60 FPS hedef; asla 45'in altı |

## 8. Değişiklik kaydı
- v1 (2026-12-04): ilk tam tanım; SEMA.md v1 ve MIMARI.md ile uyumlu. Yeni kararlar: döngülü dokunuş + 450 ms oturma; parçalar ışığı durdurmaz; renk + mum yasak birleşim; mum adım sayımı; yapraklı hücreye dokunuş parça koymaz.
- v1.1 (2026-12-04, Ajan 03 onayı): verilen parçalar kuralı eklendi (§2.9, SEMA `verilen`). Kalp alıp sürdürülen seviye Kusursuz Seriyi büyütmez. Renkli fener kodu STIL.md ve palet.ts ile eşitlendi (A = mavi daire, B = turuncu elmas). Işık akışı ve ısınma süreleri için bu belge geçerlidir (35 ms/kare, 120 ms); STIL.md'deki 45/180 ms için Ajan 24'e istek bırakıldı.
- v1.2 (2026-12-04, Ajan 25 isteği): §7'ye dost şaşırma titremesi (360 ms), tahtada şaşkın yüz (520 ms), dost uyku nefesi (3,2 sn döngü), konamaz hücre titremesi (220 ms) ve çakışma hattı titremesi (1200 ms) eklendi; kodda kullanılan değerler his hedefleriyle karşılaştırıldı, değişiklik gerekmedi. "Geri sekme 250 ms"nin yanlış konan parçanın hareketi olduğu (dostun titremesi değil, + ≤ 80 ms sönme) açıklandı. Hareket azaltmadaki davranış yazıldı.
