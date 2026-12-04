# Görev: Açıklamalı ipucu motoru (Ajan 12)

ÖNCE OKU: `CLAUDE.md`, `FENER_DOSTLARI_MEGA_PROMPT.md` 2.3 (İpucu), 3.2, 3.5; `tasarim/kurallar.md`; `bulmaca/cozucu/insan.ts` (özellikle `sonrakiAdim`, `Adim`, `Gerekce` türleri); `oyun/src/dil/dil.ts` ve `BENIOKU.md`; `.claude/agents/12-ipucu-muhendisi.md`.

YAZABİLECEĞİN YERLER: `bulmaca/ipucu/`, `test/birim/ipucu/`, `oyun/src/dil/tr.json` ve `en.json` (YALNIZCA `ipucu.*` anahtarları ekle; başka ajan da aynı dosyaya anahtar ekliyor olabilir — dosyayı yazmadan hemen önce yeniden oku, tek seferde oku-ekle-yaz, var olan anahtarlara dokunma), `ofis/ajanlar/12.json`, `ofis/gunluk.jsonl` (sona ekle). `bulmaca/` içindeki diğer dosyalar başka ajanındır (şu an `verilen` desteği ekleniyor) — yalnızca içe aktar.

YAP:
1. `bulmaca/ipucu/ipucu.ts`: `ipucuVer(seviye, acikParcalar: {hucre, tur}[]): Ipucu` → `{ tur: 'koy'|'yaprak'|'yanlis'|'bitti'|'yok', hucreler: number[], tur?: ParcaTuru, vurgula: number[] (gerekçenin dayandığı kütük/hücreler), anahtar: string (dil anahtarı, ör. 'ipucu.T1.sayiDolu'), degiskenler: Record<string,string|number> }`. Saf TS (DOM yok). `insan.ts` `sonrakiAdim`'ı kullan; konma adımı varsa onu, yoksa en faydalı kapatma adımını (yaprak önerisi) ver. Oyuncunun yanlış parçası varsa (`yanlis`) onu göster.
2. Her teknik ve gerekçe türü için kısa, sade, öğretici tek cümle (tr + en). Örnek: "Bu kütüğün yanında yalnızca iki boş yer kaldı; ikisi de fener olmalı." Teknik T5 için: "Buraya fener koysaydık şu kare hiç aydınlanamazdı." gibi. Cümleler cevabı değil NEDENİ anlatsın.
3. Testler: üretilmiş seviyelerde (`tasarim/seviyeler/dunya-1.json`) her adımda ipucunun önerdiği hamlenin çözümle tutarlı olduğu, ipucuları art arda uygulayınca seviyenin bittiği; her ipucu anahtarının tr ve en'de bulunduğu.
DOĞRULAMA: `npx tsc --noEmit -p tsconfig.json`, `npm test`.
RAPOR: Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + dışa açık API.
