# Görev: Stil rehberi, dostlar ve ortam (Ajan 24, 25, 26)

ÖNCE OKU: `FENER_DOSTLARI_MEGA_PROMPT.md` bölüm 2 (2.4, 2.5, 2.8, 2.10), `CLAUDE.md`, `oyun/MIMARI.md`, `tasarim/seviyeler/SEMA.md`, `.claude/agents/24-*.md`, `25-*.md`, `26-*.md`.

YAZABİLECEĞİN YERLER: `sanat/`, `oyun/src/sanat/`, `ofis/ajanlar/24.json`, `25.json`, `26.json`, `ofis/gunluk.jsonl` (sona ekle). Paket yok, git yok.

SINIRLAR: Görseller kodla üretilen SVG dizeleri; dış dosya/yazı tipi yok. Özgün üslup; sevimli, sıcak, bebeksi değil (13+). Bilgi yalnızca renkle verilmez (renkli fener A yuvarlak, B elmas/yıldız gibi şekil farkı).

1. 24 → `sanat/STIL.md` (üslup, kontur kararı, hex palet: gece zemini, karanlık kare, aydınlık kare, fener ışığı, vurgu, şaşırma rengi, 8 dünya palet kayması; ışık dili; sistem yazı tipi yığını; simge dili) + `oyun/src/sanat/palet.ts` (dünya başına palet nesnesi).
2. 25 → `oyun/src/sanat/dostlar.ts`: `dostSvg(id, ifade: 'normal'|'sevinc'|'saskin'|'uyku', renkSecimi?: 'A'|'B'): string` — 128×128 viewBox, kendi kendine yeten SVG; dost küçük fener taşır (`<g id="fener">`). Ortak gövde şablonu + tür özellikleri. Kimlik/türler:
   bocek-1..8: ateş böceği, uğur böceği, arı, kelebek, çekirge, karınca, yusufçuk, tırtıl
   gol-1..8: kurbağa, ördek yavrusu, su samuru, kaplumbağa, koi balığı, kunduz, semender, kuğu yavrusu
   kus-1..8: baykuş yavrusu, serçe, kızılgerdan, ağaçkakan, alakarga, guguk kuşu, kumru, ispinoz
   magara-1..8: yarasa, köstebek, porsuk, aksolotl, salyangoz, örümcek, kertenkele, mağara balığı
   kar-1..8: kar tavşanı, kar leoparı yavrusu, geyik yavrusu, boz ayı yavrusu, kurt yavrusu, vaşak, kar kuşu, dağ keçisi
   otlak-1..8: kuzu, oğlak, buzağı, tay, domuz yavrusu, civciv, sıpa, tavşan
   kemirgen-1..8: çizgili sincap, kızıl sincap, fındık faresi, hamster, gerbil, kobay, uçan sincap, dağ sıçanı
   kutup-1..8: penguen, fok yavrusu, kutup tilkisi, kutup ayısı yavrusu, mors yavrusu, deniz papağanı, kar baykuşu, ren geyiği yavrusu
   ZORUNLU: bocek ailesi 8'i tam ve cilalı. HEDEF: 64'ü aynı üslupta, siluetle ayırt edilebilir. Bilinmeyen id → varsayılan. `DOST_LISTESI` ve `dostAnimasyonCss()` (sevinç zıplama, şaşırma titreme, uyku nefes) dışa aktar.
3. 26 → `oyun/src/sanat/ortam.ts`: 8 dünya için 64×64 karolar: karanlık/aydınlık kare, engeller (dünyaya göre çalı/kaya/kütük), `sayiliKutukSvg(n)` (sayı çok net), su, uyuyan baykuş, ayna / ve \, tek yön çit 4 yön, ikiz kovuk (harfe göre renk + işaret), renkli çiçek A/B (renk + şekil), not yaprağı; `dunyaArkaPlanSvg(dunya)` (dikey, gece, hafif). API: `karoSvg(tur, dunya, ek?)`. `sanat/EFEKT.md`: ışık akışı, ateş böceği parçacıkları, kutlama efekti tarifi (renk, boyut, süre, eğri). Efekt kodu yazma.
4. `sanat/araclar/onizleme.mjs`: `node sanat/araclar/onizleme.mjs` → `sanat/onizleme/index.html` (bütün dostlar 4 ifade + bütün karolar). TS dosyalarını Node doğrudan içe aktarır: yalnızca silinebilir sözdizimi, `.ts` uzantılı içe aktarma. `sanat/onizleme/.gitignore` içine `*`.
   Her SVG `xmlns` içerir, `data:image/svg+xml` olarak yüklenebilir (dış referans, @import, font yok); XML dengesi denetlensin.
5. `npx tsc --noEmit -p tsconfig.json` hatasız.

RAPOR: her ajan için Durum / Yaptığım / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + dışa açık fonksiyon imzaları.
