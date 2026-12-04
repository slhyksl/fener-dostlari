# Görev: Tasarım belgeleri (Ajan 03 yönetiminde 05–09)

ÖNCE OKU: `FENER_DOSTLARI_MEGA_PROMPT.md` (tamamı), `CLAUDE.md`, `oyun/MIMARI.md`, `tasarim/seviyeler/SEMA.md` (hücre ve kurallar kesinleşti — uy), `.claude/agents/03-*.md`, `05-*.md`…`09-*.md`.

YAZABİLECEĞİN YERLER: `tasarim/GDD.md`, `tasarim/kurallar.md`, `tasarim/egri/`, `tasarim/ekonomi/`, `tasarim/dostlar.json`, `tasarim/dunya.md`, `tasarim/etkinlik/`, `ofis/ajanlar/03.json`, `05.json`…`09.json`, `ofis/gunluk.jsonl` (sona ekle). Kod yok, paket yok, git yok.

1. 05 → `tasarim/kurallar.md`: çekirdek + kütük + 8 dünya kuralı SEMA ile bire bir (su aydınlanmalı ve ışığı geçirir; baykuşu gören parça konamaz; ayna hücresi aydınlanmaz; mum her yöne en fazla 2 adım, fenerle aynı çakışma; renkli fenerlerde yalnızca aynı renkler çakışır, çiçek kendi renginden ışık ister). Dokunma döngüleri (boş→fener→mum→boş; boş→A→B→boş), uzun basma/not kipi = yaprak, kalp kuralı. Dokunuş hissi sayısal hedefleri (ışık akış ms/kare, tepki süreleri, kutlama süresi, titreşim). Kural birleşimlerindeki belirsizlikleri karara bağla.
2. 06 → `tasarim/egri/genel.md`, `dunya-1.md`…`dunya-8.md` (75 seviye tablosu: no, boyut 5×5→en fazla 10×10, kademe aralığı, kurallar, evre tanit/pekistir/karistir/zirve/nefes; yeni kural en geç 12–15 seviyede; arka arkaya üç zor yok; D1: 1–3 temel öğretici, kütük 4–6'da) + `tasarim/egri/egri.json`: `{ "dunyalar": [ { "dunya":1, "seviyeler":[ {"no":1,"g":5,"y":5,"kademe":[1,1],"kurallar":["temel"],"evre":"tanit"} ] } ] }`. Kural adları: temel, kutuk, su, baykus, ayna, mum, cit, kovuk, renk.
3. 07 → `tasarim/ekonomi/ekonomi.md` + `ekonomi.json`: ışık tanesi kazanç/harcama, yıldızlar, Kusursuz Seri 5 kademe, giriş serisi, reklam sıklığı (şartname 2.9), satın alma paketleri (kademe adı; kumar yok). İlk gün/hafta/ay simülasyonu, tıkanma yok.
4. 08 → `tasarim/dostlar.json` + `tasarim/dunya.md`. Kimlik/türler SABİT:
   bocek-1..8: ateş böceği, uğur böceği, arı, kelebek, çekirge, karınca, yusufçuk, tırtıl
   gol-1..8: kurbağa, ördek yavrusu, su samuru, kaplumbağa, koi balığı, kunduz, semender, kuğu yavrusu
   kus-1..8: baykuş yavrusu, serçe, kızılgerdan, ağaçkakan, alakarga, guguk kuşu, kumru, ispinoz
   magara-1..8: yarasa, köstebek, porsuk, aksolotl, salyangoz, örümcek, kertenkele, mağara balığı
   kar-1..8: kar tavşanı, kar leoparı yavrusu, geyik yavrusu, boz ayı yavrusu, kurt yavrusu, vaşak, kar kuşu, dağ keçisi
   otlak-1..8: kuzu, oğlak, buzağı, tay, domuz yavrusu, civciv, sıpa, tavşan
   kemirgen-1..8: çizgili sincap, kızıl sincap, fındık faresi, hamster, gerbil, kobay, uçan sincap, dağ sıçanı
   kutup-1..8: penguen, fok yavrusu, kutup tilkisi, kutup ayısı yavrusu, mors yavrusu, deniz papağanı, kar baykuşu, ren geyiği yavrusu
   Her dost: id, aile, tür (tr/en), ad (tr/en; özgün, marka benzemez), kişilik (tr/en), makinece okunur açılma koşulu, renk ipucu (hex). Her ailenin 1. dostu dünyaya girişte bedava. `dunya.md`: 8 dünyanın havası, palet önerisi, müzik ruhu, giriş/bitiş metinleri (tr/en).
5. 09 → `tasarim/etkinlik/etkinlik.md` + `gorevler.json` (≥20) + `basarimlar.json` (≥40): günlük bulmaca (3 zorluk, UTC, +10 sn, takvim, aylık kupa, çözümü ele vermeyen paylaşım kartı), haftalık lig (Bronz…Fener Ustası, 30–50 kişi, "orman sakini" botlar açık işaretli), hafta sonu Ateş Böceği Festivali, aylık sezon albümü.
6. 03 → `tasarim/GDD.md`: hepsini bağlayan kısa tasarım belgesi; tutarlılık denetimi; şartnameden sapma varsa gerekçe.

Klasik kalem bulmacasının ticari adı (Light Up, Akari) oyun terimi olarak kullanılmaz. Kesin sınırlar (2.10) geçerli. Oyuncu metinleri tr+en.

RAPOR: her ajan için Durum / Yaptığım / Değişen dosyalar / Doğrulama (JSON'ları `node -e` ile ayrıştır) / Doğrulayamadığım / Başkasına iş / Öğrendiğim.
