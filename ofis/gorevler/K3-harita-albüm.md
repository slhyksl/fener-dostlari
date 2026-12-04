# Görev: Yolculuk haritası, yıldız ilerlemesi, albüm ve ışık tanesi (Ajan 15 → Ajan 17)

ÖNCE OKU: `CLAUDE.md` (Ortak dersler!), `FENER_DOSTLARI_MEGA_PROMPT.md` 2.5, 2.8, 2.10; `tasarim/GDD.md`, `tasarim/ekonomi/ekonomi.json` + `ekonomi.md`, `tasarim/dostlar.json`, `tasarim/dunya.md`, `tasarim/egri/egri.json` (dünya başına seviye listesi); `oyun/src/kayit/BENIOKU.md` + `sema.ts`, `oyun/src/arayuz/BENIOKU.md`, `oyun/src/sanat/dostlar.ts`, `ortam.ts`, `palet.ts`; `ofis/istekler/2026-12-04-03-15-seri-kalkan.md`, `2026-12-04-03-34-dil-tasima.md`.

YAZABİLECEĞİN YERLER: `oyun/src/meta/`, `oyun/src/arayuz/`, `oyun/src/dil/*.json` (yalnızca anahtar ekle; yazmadan hemen önce oku), `test/birim/meta/`, `test/birim/arayuz/`, `ofis/istekler/`, `ofis/ajanlar/15.json`, `17.json`, `ofis/gunluk.jsonl` (sona ekle). `oyun/src/kayit/` şemasında alan gerekiyorsa DEĞİŞTİRME — mevcut V1 alanlarını kullan; eksik varsa `ofis/istekler/` altına Ajan 16'ya istek bırak. `oyun/src/guncelleme/`, `oyun/public/`, `oyun/vite.config.ts`, `oyun/index.html`, `oyun/src/main.ts` şu an Ajan 19'un elinde — dokunma (main.ts'e kanca gerekiyorsa istek bırak). `bulmaca/` ve `tasarim/seviyeler/` başka ajanın (600 seviye üretiliyor) — yalnızca oku; seviye paketlerini `import.meta.glob` ile dünya başına tembel yükle ki yeni dünya dosyaları eklendiğinde kod değişmesin ve ilk yükleme küçük kalsın.

## Ajan 15 — `oyun/src/meta/` (saf mantık, DOM yok)
- İlerleme: seviye açılma (sıralı), dünya kapısı (GDD'deki "hiç tıkamayan dünya kapısı" kuralı), yıldız toplamları (dünya/toplam).
- Işık tanesi ekonomisi: kazanç (seviye, yıldız, ilk çözüm vs tekrar), harcama (ipucu, kalp) — değerler `ekonomi.json`'dan (JSON içe aktar, kopyalama).
- Kusursuz Seri (5 kademe, avantajlar, kalp alınarak sürdürülen seviye seriyi büyütmez, kayıpta sıfırlanır, ışık tanesiyle kurtarma — ödüllü reklam K5'te), yardım eli (günde 1 bedava ipucu, ekonomi.md'deki koşulla).
- Albüm: `dostlar.json` açılma koşullarından yıldız ile açılanlar (günlük bulmaca ve festival koşulları şimdilik "yakında" olarak hesaplanır ama veri modeli hazır), seçili dost (tahtada feneri o dost taşır — görsel fark, güç farkı yok), sayfa tamamlama ödülü.
- Hepsi kayıt `KayitYoneticisi.degistir` üzerinden; testler (`test/birim/meta/`): açılma, kapı, ekonomi akışı, seri kuralları, albüm koşulları, "para avantaj sağlamaz".

## Ajan 17 — ekranlar
- **Yolculuk haritası:** dikey kaydırılan, dünyalar arasında ilerleyen yol; seviye düğümleri (yıldızlar, kilit), dünya başlıkları ve dünya arka planı (`dunyaArkaPlanSvg`); geçerli seviyede seçili dost bekliyor. Mevcut 30'luk seviye seçimi ekranının yerine geçer. İlk açılış davranışı DEĞİŞMEZ: ilk kez açan oyuncu doğrudan seviye 1'e girer; harita, ilk seviye çözülünce görünür.
- **Albüm ekranı:** 8 sayfa × 8 dost; açılanlar renkli + adı + kişiliği (dil dosyasından — `dostlar.json` metinlerini `dost.<id>.ad`, `dost.<id>.kisilik`, `dost.<id>.tur` anahtarlarıyla tr/en dil dosyalarına taşı: bu, 03-34-dil-tasima isteğini de kapatır); kilitliler siluet + açılma koşulu; dost seçimi.
- **Üst şerit:** ışık tanesi sayacı, Kusursuz Seri göstergesi (kademe); sonuç penceresinde kazanılan ışık tanesi ve seri artışı tatmin edici animasyonla.
- Oyun ekranında tahtadaki fenerleri seçili dost taşır (her parça için aynı dost ya da dünyanın ailesinden sırayla — karar ver, KARARLAR'a yazılması için raporda belirt).
- Tahta altındaki boşluk (K1 görsel notu): oyun ekranında tahta ile düğmeler arasında seçili dost + seri/ilerleme göstergesi; ekranı dengele.
- Kandırıcı tasarım yok; satın alma yok (K5).

DOĞRULAMA: tsc, npm test, npm run derle (ilk yükleme JS boyutunu raporla; seviye paketleri ayrı parçada mı), tarayıcıda uçtan uca: ilk açılış → seviye 1 → harita → seviye 2 → albüm → dost seçimi → tahtada yeni dost; ekran görüntülerini scratchpad'e kaydet, konsol hatası yok.
RAPOR: her ajan için Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + ekran görüntüsü yolları.
