# Döngü 1 raporu — K0 + K1'in büyük kısmı

2026-12-04 · Ajan 38 (Arşivci) · kaynaklar: `git log`, `ofis/gunluk.jsonl`, `ofis/ajanlar/*.json`, `ofis/KARARLAR.md`, `ofis/istekler/`, `ofis/raporlar/inceleme/2026-12-04-k1.md`, `ofis/raporlar/denge/`, çalışma ağacındaki kayda geçmemiş değişiklikler.

## Ne bitti (git'e kayıtlı, 23 kayıt)

**K0 — kurulum**
- Proje iskeleti, 38 ajan tanımı, ofis dosyaları, yayın akışı (f0d2d60); mimari belge, seviye şeması (f2a24a5); sanal ofis (239b90e). Canlı: GitHub Pages.

**K1 — oynanabilir çekirdek**
- Bulmaca motoru: ışık tablosu, kesin + insan çözücüsü (T1–T5), tohumlu üreteç, doğrulama; Dünya 1'in 30 seviyesi (3a224a6). Verilen (sabit) parça desteği; seviye 1–3 yalnızca temel kuralla öğretici (4759a00).
- Tasarım: GDD, kurallar, 600 seviyelik eğri, ekonomi, 64 dost, etkinlik/görev/başarım tabloları (074f268).
- Sanat: stil rehberi, 64 dost × 4 ifade, 8 dünyanın karo ve arka planları, efekt tarifi (3cd95ef); SVG denetim testleri (ffd7d51).
- Oynanış durum makinesi + dil altyapısı tr/en (2b4e571); verilen parçalar oynanışta (ffd7d51).
- İpucu motoru: sonraki mantıklı adım + nedenini anlatan cümle (0849d7a).
- Oynanış botu: üç oyuncu tipi, Dünya 1 denge raporu (eb90456).
- Kayıt sistemi (K2'den öne alındı): IndexedDB, sürümlü şema, geçiş, bozuk kayıt kurtarma, yedek (b96a47a).
- Kod incelemesi K1 ve düzeltmeleri B5–B7 (79664f0, cf404e3).
- Oynanabilir ilk ekran: Canvas tahta, ışık akışı, efekt, kutlama, ipucu baloncuğu, seviye seçimi, kayıt bağlantısı (a810ab4).
- Ses: Web Audio ile kodla üretilen efektler ve 8 dünyanın ortam müziği (1d2bdcf); olay bağlama 13/17'de.
- Mağaza: ad denetimi ve uyumluluk raporu, resmi kaynaklı (611afff).

**Kayda geçmemiş, sürüyor (çalışma ağacı)**
- Ajan 06/11: Dünya 1 eğrisinin denge raporuna göre yeniden planı ve yeniden üretimi (`tasarim/egri/*`, `dunya-1.json`, `uret.ts`, `uretec.ts`).
- T5 düzeltmesi başlamış: `insan.ts`'te global `AC/BIL` durumu kaldırılmış (B3). T5 derinlik sınırı (B1) kayda geçmedi; Ajan 10'un durum dosyası "bekliyor".
- Ajan 13: tahta kancaları (`oyun/src/tahta/*`). Ajan 19/22: PWA ve sürüm betiği başladı.

## İyi gidenler
- **Kanıta dayalı çalışma.** Ajan 30 kurallar belgesinden bağımsız kaba kuvvet çözücüyle ≈6.800 tahtada 0 fark buldu; Ajan 10/11 "sayısız 5×5 tek çözüm vermiyor" savını 200 000 denemeyle ölçtü. Bu ölçüm, şemaya `verilen` alanı kararını tek turda getirdi.
- **Ölç → düzelt döngüsü çalıştı.** Bot denge raporu sıçramaları gösterdi, Ajan 06 aynı döngüde yeniden planlamaya başladı. İnceleme bulguları (B5–B7) aynı döngüde kapandı.
- **Görev tanımları dosyadaydı.** Oturum kesintisinden sonra `ofis/gorevler/` yarım işi (motor, tasarım, sanat) kaybetmeden yeniden başlattı. Ajan 03 ve 10 yarım dosyaları betikle denetleyip devraldı.
- **Kesin sınırlar erken denetlendi.** Uyumluluk raporu (reklam yerleşimi, kitle 13+, veri beyanı) kod yazılmadan önce geldi. Ajan 09 paylaşım ödülünü kandırıcı tasarım saydı ve kaldırdı.
- **Pil kuralı korundu.** Tarayıcıda ölçüldü: sonuç ekranında 3 sn boyunca 0 rAF. İlk yükleme JS 152 KB (gzip 51 KB), bütçenin çok altında.

## Kötü gidenler
1. **Oturum kesintisi.** Sanat, motor ve tasarım işleri yarıda kaldı ve yeniden başlatıldı (günlükte 16:59–17:04 "yeniden başladı" satırları). Kayıp küçüktü çünkü görevler dosyadaydı, ama yarım dosyaları yeniden denetlemek zaman aldı.
2. **Eşzamanlı yazım riski.** Dil json'larına (34, 12, 17) ve `tasarim/seviyeler/dunya-1.json`'a (11, 14) birden çok ajan aynı zaman aralığında yazdı. Bu döngüde kayıp görülmedi ama bunu engelleyen bir kural da yoktu.
3. **`ofis/istekler/` yazma izni eksikti.** Birçok ajanın görev tanımı istekler klasörünü yazılabilir yerler arasında saymadığı için istekler günlükte ya da raporda kaldı (ör. Ajan 03'ün 5 iş devri yalnızca günlük satırı olarak duruyor, istek dosyası yok).
4. **Eğri sıçramaları.** İlk Dünya 1 planı, botun ölçümünde 18→19 (×3.7) ve 26→27 (×3.5) sıçrama, 19–23 ve 27–30 arasında üst üste zor seviyeler, 3–9 arasında düzlük ve 13 hedef dışı seviye üretti. Eğri plan aşamasında süre modeliyle sınanmadan üretime gitti.
5. **Tek kaynak ihlali.** His süreleri üç yerde ayrıştı (kurallar.md §7: 35 ms/120 ms; STIL.md ve EFEKT.md: 45 ms/180 ms, kutlama 1,8 sn ve 2,4 sn). Karar verildi ama sanat belgeleri hâlâ eski sayıları taşıyor.
6. **Satır sonu gürültüsü.** `git diff` `insan.ts` için 1007 satır değişiklik gösteriyor; satır sonları yok sayılınca gerçek değişiklik 71 satır. `.gitattributes` yok, `core.autocrlf` false. İnceleme ve birleştirme zorlaşıyor.
7. **Araç asılması.** Bash aracında stdin bekleyen komut (`python3 -`) asılı kaldı.

## İstekler (`ofis/istekler/`, 12 dosya)

| İstek | Kime | Durum | Kanıt |
|---|---|---|---|
| 01-sanat-testleri | 28 | **Kapandı** | ffd7d51; 28 "sanat birim testleri teslim" |
| 01-verilen-parcalar | 14, 13, 17 | **Büyük ölçüde kapandı** | 14 teslim (ffd7d51), 13 kaide (günlük 17:32), 17 ilk ekran. Seviye 1'de dokunma ipucunun verilenlerin aydınlatmadığı karelere yönlendiği denetlenmedi. |
| 10-ogretici-temel-kural | 06 (03, 05, 12) | **Kapandı** | KARARLAR: `verilen` alanı; 4759a00 |
| 30-t5-derinlik | 10 | **Açık, sürüyor** | Karar verildi (KARARLAR, 05: T5 içinde yalnızca T1–T3, en çok 2 tur). Kodda yalnızca B3 kısmı görünüyor, kayda geçmedi. B2 (mumlu T1/T2) D5'ten önce. |
| 05-his-sayilari | 24 | **Açık** | `sanat/STIL.md:68` hâlâ 45 ms / 180 ms |
| 26-kutlama-ve-efekt-sureleri | 05, 26 | **Açık** | `sanat/EFEKT.md:21-22` hâlâ 45 ms / 180 ms; kod kurallar.md'ye uyuyor |
| 16-kayit-baglama | 17 | **Kısmen kapandı** | `ilerleme.ts`, `kayitKoprusu.ts`, `main.ts` kaydı kullanıyor (a810ab4). `ayarlar.ts`'te V0 localStorage anahtarı duruyor (geçiş için olabilir); süren oturumun yenilemede sürmesi ve hata metni eşlemesi denetlenmedi. |
| 13-tahta-kancalari | 18, 23, 12, 32 | **Açık** | Ses modülü teslim edildi ama olay bağlama 13/17'ye geri döndü; T4/T5 `dayanak` gösterimi kararı bekliyor; gerçek cihazda kare süresi ölçülmedi. |
| 35-kitle-gorseller | 03 (24, 27, 33) | **Açık (K5'e kadar engel değil)** | Ad sorusu `ofis/SORULAR.md` 2 |
| 35-reklam | 21 | **Açık (K3+)** | Reklam katmanı yazılmadı |
| 35-siralama-gizlilik | 20 | **Açık (K3+)** | Çevrimiçi katman yazılmadı |
| 35-uzak-guncelleme | 19 (23) | **Açık, ilgili iş başladı** | 19 PWA işine başladı (günlük 17:33) |

Dosyası olmayan devirler (yalnızca günlükte, Ajan 03, 17:13): dostlar/dünya/görev/başarım metinlerinin dil dosyalarına taşınması (34), seri/kalkan/yardım eli/festival dostu (15), günlük bulmaca kural alt kümesi (11). Bunlar takip dışı kalma riski taşıyor.

## Sonraki döngü için 3 öneri
1. **Ortak dosyalara tek sahip ve sıra.** Orkestra her görevde dokunulacak ortak dosyaları (dil json'ları, `dunya-*.json`, `egri.json`) yazar; aynı dosyaya yazan iki iş aynı anda dağıtılmaz. Görev şablonunda `ofis/istekler/` her zaman yazılabilir. Yalnızca günlükte duran devirler (Ajan 03'ün üç işi) istek dosyasına çevrilir.
2. **Eğriyi üretimden önce sına; açık sayı ayrışmalarını kapat.** Ajan 06 yeni planı üretime vermeden önce botun süre modeliyle kuru koşu yapsın (sıçrama ≤ ×2, ardışık zor ≤ 3). Ajan 24/26 STIL.md ve EFEKT.md'deki süreleri kaldırıp kurallar.md §7'ye bağlasın. T5 sınırı kayda geçip Dünya 1 `seviye:dogrula` ile yeniden kanıtlansın.
3. **Satır sonlarını sabitle, kayda geçmemiş işleri kapat.** Ajan 04/22 `.gitattributes` (`* text=auto eol=lf`) eklesin ki diff'ler gerçek değişikliği göstersin. Süren 06/11/13 değişiklikleri derleme + test + `seviye:dogrula` geçince ayrı kayıtlarla kayda geçsin.

## İşlenen dersler
- 24 ajan dosyasının Öğrendiklerim bölümüne 29 ders eklendi (01'e orkestra gözlemleri dahil).
- `CLAUDE.md` Ortak dersler: 8 kural (istekler izni, ortak dosyada yeniden okuma, ters bölü, stdin, kaldırmadan önce grep, dil anahtarı biçimi, his sayılarının tek kaynağı, yarım işi devralma).
