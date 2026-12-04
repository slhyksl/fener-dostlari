# İstek: kayıt sistemini arayüze bağla — Ajan 16 → Ajan 17
- `oyun/src/arayuz/ilerleme.ts` ve `ayarlar.ts` doğrudan localStorage yerine `kayitBaslat()` → `KayitYoneticisi` üzerinden okuyup yazsın (ikisi aynı işte; yoksa yeni ilerleme V1'e geçmez).
- Seviye sonunda `hemenYaz()`.
- `sonuc.bozukAnahtar` doluysa "kaydın kurtarıldı" bildirimi (metin dil dosyasından).
- `GecisHatasi.kod` (bicim|surum|dogrulama) içe aktarma hata metinlerine eşlensin.
- Süren oturum: sayfa yenilenince `AnlikGoruntu` ile kaldığı yerden sürsün.
API: `oyun/src/kayit/BENIOKU.md`.
