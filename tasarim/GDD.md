# Fener Dostları — Oyun Tasarım Belgesi (GDD)

Sürüm 1 · 2026-12-04 · Sahibi: Ajan 03 (Baş Tasarımcı) · Ana şartname: `FENER_DOSTLARI_MEGA_PROMPT.md` (çelişkide şartname kazanır; bilinçli sapmalar §9'da gerekçesiyle)

Bu belge kısa tutulur: **ne** olduğunu söyler ve ayrıntının **nerede** olduğunu gösterir. Her konu için tek doğru kaynak aşağıdaki tablodadır; bir sayı iki yerde yazılıysa makine dosyası (JSON) geçerlidir.

## 1. Tek doğru kaynaklar

| Konu | Belge | Makine dosyası | Sahibi |
|---|---|---|---|
| Hücre karakterleri, seviye biçimi | [seviyeler/SEMA.md](seviyeler/SEMA.md) | `seviyeler/dunya-*.json` | 04 + 11 |
| Kurallar, birleşimler, dokunuş, kalp, his hedefleri | [kurallar.md](kurallar.md) | — | 05 |
| Zorluk eğrisi (600 seviye) | [egri/genel.md](egri/genel.md), `egri/dunya-1..8.md` | [egri/egri.json](egri/egri.json) | 06 |
| Ekonomi, reklam, satın alma | [ekonomi/ekonomi.md](ekonomi/ekonomi.md) | [ekonomi/ekonomi.json](ekonomi/ekonomi.json) | 07 |
| 64 dost, 8 dünya havası | [dunya.md](dunya.md) | [dostlar.json](dostlar.json) | 08 |
| Günlük bulmaca, takvim, lig, festival, sezon | [etkinlik/etkinlik.md](etkinlik/etkinlik.md) | [etkinlik/gorevler.json](etkinlik/gorevler.json), [etkinlik/basarimlar.json](etkinlik/basarimlar.json) | 09 |
| Görsel üslup, palet | `../sanat/STIL.md` | `oyun/src/sanat/palet.ts` | 24 |
| Mimari | `../oyun/MIMARI.md` | — | 04 |

## 2. Oyun tek cümlede

Gece ormanına fener taşıyan sevimli dostlarını yerleştir, her köşeyi aydınlat, ama iki fener birbirinin gözünü almasın. Hibrit-casual mantık bulmacası; tek parmak, dikey ekran, seviye başına 30–120 sn; kitle 13+ (bebeksi değil).

## 3. Çekirdek döngü

1. **Seviye (30–120 sn):** boş kareye dokun → fener; ışık hat boyunca akar (35 ms/kare); bütün açılacak kareler aydınlanınca orman kutlaması (2.4 sn). Yanlış parça geri seker, 1 kalp gider (3 kalp; zamanla dolan can yok). Ayrıntı: kurallar.md §2, §6, §7.
2. **Oturum (5–20 dk):** yolculuk haritasında seviyeler, günlük bulmaca, 3 günlük görev, Kusursuz Seri.
3. **Gün / hafta / ay:** giriş serisi, günlük bulmaca + takvim kupası, haftalık lig, hafta sonu Ateş Böceği Festivali, aylık sezon albümü, 64 dostluk albüm.

## 4. Kurallar (özet)

Çekirdek: parça yalnızca boş çimene konur; ışın engel/kütük/tahta kenarına kadar yürür; parçalar ışığı durdurmaz; bütün açılacak kareler aydınlanmalı; aynı çakışma grubundaki iki parça birbirini görmemeli (çakışma simetrik). Sayılı kütük dört dik komşudaki parça sayısını (her tür 1) söyler. Her seviye tek çözümlü ve T1–T5 ile tahminsiz.

| Dünya | Kural adı | Özü |
|---|---|---|
| 1 Ateş Böceği Ormanı | `temel`, `kutuk` | 1–3 yalnız temel (verilen parçalarla), kütük 4'te |
| 2 Nilüfer Gölü | `su` | parça konmaz, aydınlanmalı, ışık geçer |
| 3 Baykuş Korusu | `baykus` | karanlık kalmalı; baykuşu gören parça konamaz |
| 4 Kristal Mağara | `ayna` | ışık 90° döner; ayna hücresi aydınlanmaz |
| 5 Kar Köyü | `mum` | her yöne en fazla 2 adım; çakışma fenerle aynı |
| 6 Rüzgârlı Tepe | `cit` | ışık yalnız ok yönünde geçer; çakışma yine simetrik |
| 7 Kovuk Vadisi | `kovuk` | eşinden aynı yönde çıkar; ışınlanma 0 adım |
| 8 Kuzey Işıkları Adası | `renk` | yalnız aynı renk çakışır; çiçek kendi rengini ister; A = mavi daire, B = turuncu elmas |

Dokunma döngüleri: mumlu seviyede boş → fener → mum → boş; renkli seviyede boş → A → B → boş; döngülü dünyada 450 ms sonra "oturur" ve denetlenir. Uzun basma (380 ms) ya da not kipi = yaprak (cezasız). Yasak birleşim: `mum` + `renk`.

## 5. İlerleme ve içerik

- 8 dünya × 75 = **600 seviye**, 6 bloklu eğri; her blok yeni kural ya da yeni kullanımla açılır (en uzun aralık 15). Evreler tanıt/pekiştir/karıştır/zirve/nefes; arka arkaya üç zor yok (betikle denetlendi). Tahta 5×5 → 10×10 (`g ≤ y`).
- Dünya kapısı: önceki dünyanın 75. seviyesi + (k−1)×70 yıldız; her bitiş ≥ 1★ olduğundan kapı hiç tıkamaz (ekonomi.md §3).
- **Sonsuz Orman:** 2. dünya bitince açılır; cihazda üretim.
- **Albüm:** 8 aile × 8 dost. Her ailenin 1. dostu dünyaya girişte bedava; 2/3/5/7/8. dostlar o dünyanın yıldızlarıyla (30/70/120/170/210), 4. dost toplam günlük bulmaca sayısıyla, 6. dost festivalle (kaçırılan sonra yeniden sunulur). Dost yalnızca görünüştür.

## 6. Meta ve ekonomi (özet)

- Para birimi **ışık tanesi**; **satılmaz**. Kazanç: seviye (3/4/5 + dünya eki), günlük bulmaca, görevler, giriş serisi, albüm, lig, festival, başarımlar. Harcama: ipucu 20, kalp 30, seri kurtarma 15×kademe, seri dondurucu 80, kozmetik 500–1600.
- **Kusursuz Seri** 5 kademe (3/7/12/20/30): ışık çarpanı, kalkan, bedava ipucu, hale. Kalp alıp sürdürmek seriyi bozmaz ama büyütmez.
- **Yardım eli:** ipucuna hiçbir yoldan ulaşamayan oyuncuya günde 1 bedava ipucu.
- 30 günlük benzetim (4 oyuncu tipi × reklamlı/reklamsız): hiçbir tipte ilerleme durmuyor (ekonomi.md §9).
- **Reklam:** geçiş yalnızca seviye bitişinden sonra; ilk oturum ve ilk 15 seviyede yok; ≥ 3 dk ve ≥ 3 seviye ara; günlük bulmaca/etkinlik/seviye ortası yok; şerit yok. Ödüllü reklam her zaman isteğe bağlı.
- **Satın alma:** reklamsız, ipucu paketleri, kozmetik paketler; fiyat mağaza kademesi; içerik önceden gösterilir; geri yükleme var.

## 7. Etkinlikler (özet)

- **Günlük bulmaca:** herkes için aynı Kolay 6×6 / Orta 8×8 / Zor 10×10; UTC; kalp yok, yanlış +10 sn; takvim + aylık bronz/gümüş/altın kupa (geriye dönük çözüm kupaya sayılır, sıralamaya girmez); çözümü ele vermeyen paylaşım kartı + `/gunluk` bağlantısı.
- **Haftalık lig:** Bronz → Gümüş → Altın → Elmas → Fener Ustası; 30–50 kişi; puan = haftalık yıldız; %20 yükselir/%20 düşer; "orman sakini" botları açıkça işaretli ve terfi yeri almaz.
- **Ateş Böceği Festivali:** Cuma–Pazartesi 00:00 UTC (72 saat); böcek = yıldız; 10 adımlı görünür ödül yolu; 60. böcekte festival dostu.
- **Sezon albümü:** aylık 8 pul, bedava; o aya özel kozmetik ertesi yıl yeniden kazanılabilir.
- **Görevler:** günde 3 (30'luk havuz); **başarımlar:** 63.

## 8. His ve ilk 60 saniye

His en önemli kalite ölçütüdür (şartname 2.8). Sayısal hedefler kurallar.md §7'dedir: dokunuş → görsel ≤ 50 ms, ışık 35 ms/kare (ışın ≤ 300 ms), hücre ısınması 120 ms, yanlışta azarlama yok (kırmızı yanıp sönme, sallanma yok), kutlama 2.4 sn (0.8 sn'den sonra atlanabilir), titreşim desenleri, hareket azaltma seçeneği. İlk açılışta kayıt/izin/reklam yok; D1-1 verilen parçalarla yazısız öğretir ve ilk dakika içinde ilk kutlama görülür.

## 9. Şartnameden sapmalar ve yorumlar (gerekçeli)

| Konu | Şartname | Karar | Gerekçe |
|---|---|---|---|
| Kalp alıp sürdürme ve seri | 2.5 "kalpleri bitirmeden geçilen seviyeler seriyi büyütür"; kaybedince sıfırlanır | +1 kalp ile sürdürülen seviye seriyi bozmaz ama büyütmez | Şartnameyi harfiyen uygular; kalp almak "kaybetmek" sayılmaz. |
| Dünya kapısı | 2.5 yıldızlarla açılan yol | Eşik 70/dünya, pratikte hiç tıkamaz | Şartname 1. öncelik: alışkanlık + tıkanmasız ilerleme; yıldız asıl olarak dostları açar. |
| Hafta sonu etkinliği | 2.5 "hafta sonu" | Cuma 00:00 – Pazartesi 00:00 UTC | Her saat diliminde tam bir hafta sonu kapsansın; orta oyuncu festival dostuna ulaşabilsin. |
| Günlük bulmaca kuralları | 2.6 boyutlar | Yalnızca temel, kütük, su, baykuş, ayna | Herkese aynı bulmaca: yolculukta geride olan oyuncu da oynayabilsin; ilk görülen kural için 1 öğretici tahta. |
| Usta kipi yıldızı | 2.3 tanımlamıyor | 3★ = ipucusuz ve başarısız denetimsiz | Kalp olmayan kipte 3★'ın karşılığı. |
| Renkli fener kodu | 4 erişilebilirlik: şekil farkı | A = mavi daire, B = turuncu elmas | STIL.md ve palet.ts ile tek kod; renk körü oyuncu şekille ayırır. |
| Paylaşımda ödül | — | Paylaşım ödülsüz | Paylaşmayı ödülle zorlamak kandırıcı tasarıma yakın; platform kuralları riski. |
| Çizim motoru | 4 PixiJS | Canvas 2D | Ajan 04 kararı (KARARLAR.md). |

Dünya/kural listesi (şartname 2.4) **değiştirilmedi**.

## 10. Tutarlılık denetimi (2026-12-04, Ajan 03)

| Denetim | Nasıl | Sonuç |
|---|---|---|
| egri.json kuralları (75×8, no sırası, boyut 5–10 ve g ≤ y, kademe 1–10, kural adları, `temel` her yerde, mum+renk yok, arka arkaya 3 zor yok, yenilik aralığı ≤ 15, D1 1–3 temel / 4 kütük) | betik | 600 seviye, 0 ihlal |
| dunya-N.md tabloları ↔ egri.json | betik, satır satır | 600/600 aynı |
| kurallar.md ↔ SEMA.md ↔ MIMARI.md ↔ `bulmaca/isik.ts` | okuma | uyumlu (su geçirir ve aydınlanır; ayna aydınlanmaz; baykuşu gören parça yasak; mum 2 adım, kovuk ışınlanması 0 adım) |
| kurallar.md ↔ STIL.md | okuma | renk kodu eşitlendi; **ışık akış süresi farklı** (STIL 45 ms/kare + 180 ms ısınma, kurallar 35 ms/kare + 120 ms). Karar: his hedefi kurallar.md'dedir (05); STIL.md düzeltilecek (Ajan 24'e iş). |
| ekonomi.json ↔ etkinlik / dostlar / görevler | okuma + JSON ayrıştırma | festival dostu adımı (60), görev ödülleri (5/10/15), takvim ve lig ödülleri, sezon kozmetikleri eşleşiyor |
| Kesin sınırlar 2.10 | okuma | çark, kutu, rastgele ödül, sahte geri sayım yok; ışık satılmaz; kişisel veri yok; bot rakipler açık işaretli; klasik bulmacanın ticari adı hiçbir belgede oyun terimi değil |

## 11. Açık konular ve başka ajanlara iş

- **Ad:** "Fener Dostları / Lantern Pals" çalışma adı; son karar kullanıcıda (SORULAR.md madde 2). Ajan 35'in uyarısı (Fenerbahçe çağrışımı, "Pals" + sevimli yaratık = Palworld çağrışımı) not edildi.
- **Ajan 35 istekleri (03'e):** kitle 13+ ve "çocuk" ifadesi yok → bu belge ve dunya.md uyar; uygulama içinde serbest web gezintisi yok (yalnızca gizlilik bağlantısı dış tarayıcıda) → Ajan 17; günlük hediye sabit ve önceden görünür → ekonomi.json (10 ışık). Mağaza görsellerinde bulmaca öne çıksın → Ajan 27, 33.
- **Ajan 24:** STIL.md §3 ışık akışını 35 ms/kare (ışın ≤ 300 ms) ve ısınmayı 120 ms yap (kurallar.md §7).
- **Ajan 34:** dostlar.json (ad/tür/kişilik), dunya.md (giriş/bitiş), gorevler.json, basarimlar.json metinlerini dil dosyalarına taşı (anahtarlar belgelerde).
- **Ajan 14 / 15:** seri kuralı (kalp alıp sürdürülen seviye seriyi büyütmez), kalkan, yardım eli, festival 60. adım dostu.
- **Ajan 11:** günlük bulmaca kural alt kümesi (etkinlik.md §1.1); egri.json `kademe` aralıkları üretecin kabul ölçütü.
- **Ajan 19 / 04:** `uzak/etkinlikler.json` şeması (öneri etkinlik.md §5).
- **Ajan 29:** benzetim varsayımlarını (ekonomi.md §9) ve egri hedef sürelerini (genel.md §7) botla ölç.

## 12. Değişiklik kaydı
- v1 (2026-12-04): ilk GDD; 05–09 belgeleri bağlandı, tutarlılık denetimi yapıldı.
