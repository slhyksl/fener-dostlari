# Görev: Bulmaca motoru (Ajan 10 → Ajan 11)

ÖNCE OKU: `CLAUDE.md`, `oyun/MIMARI.md` (bulmaca çekirdeği tasarımı — uy), `tasarim/seviyeler/SEMA.md` (seviye şeması — uy), `FENER_DOSTLARI_MEGA_PROMPT.md` bölüm 2.1, 2.4, 3; `.claude/agents/10-cozucu-muhendisi.md`, `11-uretec-muhendisi.md`.

YAZABİLECEĞİN YERLER: `bulmaca/`, `tasarim/seviyeler/` (SEMA.md hariç; değişiklik gerekirse `ofis/istekler/`), `test/birim/bulmaca/`, `ofis/ajanlar/10.json`, `11.json`, `ofis/gunluk.jsonl` (yalnızca sona ekle). Paket kurma, git kullanma.

TEKNİK: `bulmaca/` saf TS (DOM/Node yok; `bulmaca/araclar/` hariç). `.ts` uzantılı içe aktarma, yalnızca silinebilir sözdizimi (enum/namespace/parametre özelliği yok) — araçlar `node dosya.ts` ile çalışır. `npx tsc --noEmit -p tsconfig.json` hatasız. Hızlı: tipli diziler, iz ile geri alma.

## A — Ajan 10 (çözücü)
1. `bulmaca/model.ts`: SEMA'daki bütün hücre türleri, `seviyeAyristir(seviye)`. Parça türleri: fener, mum, fenerA, fenerB.
2. `bulmaca/isik.ts`: her seçenek (hücre, tür) için aydınlattığı hücreler (engel, su, baykuş, ayna, tek yön çit, kovuk, mum menzili 2). Ayrıca `isikYollari(tahta, hucre, tur)`: her aydınlanan hücreye ışığın kaçıncı adımda vardığı (çizimde ışık akışı için).
3. `bulmaca/kisit.ts`: seçenekler, çakışmalar, kapsama (≥1), sayı (=n), baykuş yasakları, renkli çiçek kapsaması.
4. `bulmaca/cozucu/kesin.ts`: `cozumSay(model, sinir=2)`, `coz(...)`. Üç durum + yayılım + ikili dallanma (aç/kapat). Kısıtlar sağlandıktan sonra bilinmeyen seçenek kalırsa (renkli fenerlerde mümkün) onlarda da dallan. Her çözüm tam bir kez sayılır.
5. `bulmaca/cozucu/insan.ts`: T1 sıfırlı kütük / sayı = boş komşu; T2 bir hücreyi aydınlatabilecek tek seçenek; T3 dolu kütüğün kalanları ve açık fenerin gördükleri kapalı; T4 iki kısıtın birlikte okunması (X açılırsa doğrudan çakışmalarıyla bir kapsama boşalıyor ya da sayı tutamıyorsa X kapalı; birbirini gören komşu çiftleri üzerinden sayım çıkarımı); T5 iki adımlık deneme (X'i varsay, T1–T4 ile sabit noktaya yay, çelişkiyse tersi). Her adımda en düşük teknik. Çıktı: adım listesi (teknik, seçenekler, gerekçe verisi — ipucu motoru cümleye çevirecek), çözüldü mü, teknik sayıları, kademe 1–10 (formülü dosyada açıkla). `sonrakiAdim(seviye, acikSecenekler)` — ipucu için; konma adımını tercih eder.
6. Testler `test/birim/bulmaca/`: ışık tablosu (her hücre türü), çözüm sayımı, teknik teşhisi, kesin ve insan çözücüsünün aynı çözümü bulması.

## B — Ajan 11 (üreteç)
1. `bulmaca/uretec/rastgele.ts`: tohumlu, platform bağımsız RNG.
2. `bulmaca/uretec/uretec.ts`: `seviyeUret({ tohum, g, y, hedefKademe:[min,max], kurallar })`: engel (≤%30, simetri tercihli, anlamsız tek karelik boşluk yok) → fener dizilimi → bütün engellere sayı → tek çözüm kalacak şekilde sayı sil → insan çözücüsüyle derecele → hedef dışındaysa sonraki alt-tohum. Aynı tohum = aynı seviye. Döndürülmüş/aynalı kopya için kanonik imza. K1'de temel + kütük, ama `kurallar` ile genişletilebilir.
3. `bulmaca/araclar/uret.ts` (`npm run seviye:uret`): `tasarim/seviyeler/dunya-1.json` → Dünya 1'in ilk 30 seviyesi. 1–3 küçük öğretici (5×5, yalnızca temel kural, kademe 1); sayılı kütük 4–6'da gelir; 6×6, 7×7'ye yavaş geçiş; kademe 1→4 dalgalı, arka arkaya üç zor yok. `tasarim/egri/egri.json` varsa ondan oku. Tekrarlanabilir.
4. `bulmaca/araclar/dogrula.ts` (`npm run seviye:dogrula`, taslağın yerine): her seviye için şema, tek çözüm, `cozum` eşleşmesi, tahminsiz çözülebilirlik, kademe eşleşmesi, kopya yokluğu. Hata → çıkış 1. Sonunda "Doğrulanan seviye: N".
5. Üret ve doğrula.

DOĞRULAMA: `npx tsc --noEmit -p tsconfig.json`, `npm test`, `npm run seviye:uret`, `npm run seviye:dogrula`. 8×8 ve 10×10 üretim süresini ölç (8×8 hedef < 300 ms).

RAPOR: her ajan için Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + oyun tarafının kullanacağı dışa açık fonksiyon imzaları.
