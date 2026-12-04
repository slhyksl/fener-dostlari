# Görev: Oynanış botu (Ajan 29)

ÖNCE OKU: `CLAUDE.md`, `FENER_DOSTLARI_MEGA_PROMPT.md` 3.4, 6.2 (adım 5); `tasarim/egri/genel.md`, `tasarim/egri/egri.json`, `tasarim/ekonomi/ekonomi.md`; `bulmaca/cozucu/insan.ts`, `oyun/src/oynanis/index.ts` (Oturum API); `.claude/agents/29-oynanis-botu.md`.

YAZABİLECEĞİN YERLER: `test/bot/`, `ofis/raporlar/denge/`, `ofis/ajanlar/29.json`, `ofis/gunluk.jsonl` (sona ekle), kök `package.json` içinde YALNIZCA `scripts` altına `"bot": "node test/bot/calistir.ts"` satırı ekleme. Başka dosya yok. Git yok, paket yok.

YAP:
1. `test/bot/oyuncu.ts`: üç oyuncu tipi (yeni, orta, usta). Gerçek `Oturum` üzerinden oynar (yeniOturum → dokun …). Model: oyuncu her adımda insan çözücüsünün bulabildiği teknikleri tipine göre kullanır (yeni: T1–T2 rahat, T3 bazen, T4–T5 nadiren; usta: hepsi). Bulamadığında olasılıkla tahmin eder (yanlışsa kalp kaybeder) ya da ipucu ister (tipine göre). Her adım için tahmini düşünme süresi (teknik zorluğu × tip katsayısı; sabitleri dosyada açıkla). Tohumlu rastgele → tekrarlanabilir.
2. `test/bot/calistir.ts` (`npm run bot`): `tasarim/seviyeler/dunya-*.json` içindeki bütün seviyeleri her tip ile N kez (varsayılan 20) oynar. Ölçer: tahmini çözüm süresi, kalp kaybı, kalp bitme oranı, ipucu kullanımı, yıldız dağılımı. Bulur: zorluk sıçramaları (komşu seviyeye göre süre ×2'den fazla), sıkıcı düzlükler (art arda 5+ seviye neredeyse aynı süre/teknik), arka arkaya üç zor. Raporu `ofis/raporlar/denge/<tarih>-dunya-<n>.md` olarak yazar (kısa tablo + bulgular + Ajan 06 için öneriler). `--hizli` bayrağı: her tip 3 kez (döngü doğrulamasında kullanılacak).
3. `test/bot/` içinde küçük bir Vitest testi: bot bir seviyeyi oynayınca oturum `cozuldu` olur ve aynı tohum aynı sonucu verir (vitest.config yalnızca `test/birim/**` içeriyor — bu yüzden testi `test/birim/bot/bot.test.ts` olarak yaz; bu klasöre de yazabilirsin).
4. Çalıştır, raporu yaz.
DOĞRULAMA: `npx tsc --noEmit -p tsconfig.json`, `npm test`, `npm run bot`.
RAPOR: Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + raporun en önemli 3 bulgusu.
