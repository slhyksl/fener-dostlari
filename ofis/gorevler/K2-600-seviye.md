# Görev: 600 seviyelik üretim hattı (Ajan 10 + Ajan 11)

ÖNCE OKU: `CLAUDE.md` (özellikle Ortak dersler), `FENER_DOSTLARI_MEGA_PROMPT.md` 2.4, 3; `tasarim/kurallar.md`, `tasarim/egri/genel.md`, `tasarim/egri/egri.json`, `tasarim/egri/dunya-*.md`; `ofis/raporlar/inceleme/2026-12-04-k1.md` (B2, B8); `ofis/istekler/2026-12-04-30-t5-derinlik.md`, `ofis/istekler/2026-12-04-03-11-gunluk-kurallar.md`.

YAZABİLECEĞİN YERLER: `bulmaca/` (ipucu/ hariç; ipucu yalnızca içe aktar), `tasarim/seviyeler/` (SEMA.md'ye ek gerekiyorsa `verilen` örneğindeki gibi küçük ve geriye uyumlu ek + `ofis/KARARLAR.md` satırı), `tasarim/egri/` (yalnızca üretimde ortaya çıkan zorunlu ayarlamalar; değişikliği `genel.md` §8 kayda yaz), `test/birim/bulmaca/`, `uzak/gunluk/`, `ofis/raporlar/denge/`, `ofis/istekler/`, `ofis/ajanlar/10.json`, `11.json`, `ofis/gunluk.jsonl` (sona ekle). Git yok, paket yok. `oyun/` başka ajanların — dokunma.

## Ajan 10
1. B2: mumlu seviyelerde (D5) T1/T2/T4 hücre düzeyinde çalışsın: "bu hücrede bir parça olmalı (türü henüz belli değil)" çıkarımı; kütük sayısı parça (fener ya da mum) sayar. Renkli (D8) için de "bu hücre dolu, renk belli değil" ve çiçek kapsaması. Kaba kuvvet karşılaştırma testleri D2–D8 kurallarını kapsasın (zaten var; mum ve renkli için insan çözücüsünün tahmin yapmadığını da sınasın).
2. Her dünya kuralı için en az bir "kuralın kendine özgü" teknik/gerekçe türü (ipucu motorunun cümleye çevirebileceği): su (fener konamaz ama aydınlanmalı → tek aydınlatıcı), baykuş (onu gören hücrelere konamaz), ayna (yansıyan hat), çit (tek yön), kovuk (geçiş), mum (menzil 2), renk (aynı renk çakışır, çiçek rengi). Gerekce türlerini genişlet; ipucu motoru için `ofis/istekler/` altına Ajan 12'ye yeni gerekçe türlerinin listesini bırak.
3. B8: kanonik imza `verilen`, `mumlar`, `renkli`, kovuk eşleşmesini hesaba katsın; doğrulama aracı kimlik tekrarını bütün paketler arasında arasın.

## Ajan 11
1. Üreteç D2–D8 özel hücrelerini yerleştirsin (su, baykuş, ayna, çit, kovuk çiftleri, renkli çiçek) — `egri.json` seviye kurallarına göre; her kuralın tanıtım seviyelerinde (her dünyanın başı) `verilen`li 2–3 küçük öğretici tahta (şartname 3.5: "yeni kural 2–3 küçük tahtada yaparak öğretilir").
2. `npm run seviye:uret`: 8 dünya × 75 = 600 seviye, `tasarim/seviyeler/dunya-1.json` … `dunya-8.json`. Dünya 1'in mevcut 1–30'u DEĞİŞMESİN (oyuncu ilerlemesi id'lere bağlı); 31–75 eklenir. Tekrarlanabilir; uzun sürüyorsa ilerleme yazsın ve dünya başına ayrı çalıştırılabilsin (`-- --dunya 3`). Hedef: toplam üretim < 10 dk.
3. Günlük bulmaca paketleri: `uzak/gunluk/YYYY-AA.json` — 2026-12-01'den başlayarak en az 400 gün (Kolay 6×6, Orta 8×8, Zor 10×10; kurallar yalnızca temel, kütük, su, baykuş, ayna — Ajan 09 kararı). Tohum tarihten türetilir; yolculuk seviyeleriyle kanonik çakışma yok. `npm run gunluk:uret` (package.json scripts'e YALNIZCA bu satırı ekleyebilirsin) ya da `seviye:uret` içinde.
4. `npm run seviye:dogrula` 600 seviye + bütün günlük paketleri kanıtlasın; süre raporu (CI'da çalışacak; < 3 dk hedef, aşarsa günlükleri örneklemeyle değil tam ama paralelsiz hızlandır).
5. Oynanış botu (`npm run bot`) her dünya için rapor yazsın (bot kodu `test/bot/` — Ajan 29'un; çalıştır ama kodu değiştirme; bot yeni kuralları oynayamıyorsa `ofis/istekler/` altına Ajan 29 için istek bırak). Sıçrama/üç zor/düzlük varsa ilgili dünyayı ayarla (en fazla 2 tur), kalanını raporla.
DOĞRULAMA: tsc, npm test, seviye:uret (iki kez aynı), seviye:dogrula, bot. Süreleri raporla.
RAPOR: her ajan için Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + dünya başına seviye sayısı, kademe dağılımı, üretim süresi tablosu.
