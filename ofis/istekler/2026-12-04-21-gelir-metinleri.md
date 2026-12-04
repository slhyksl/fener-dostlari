# İstek: Ajan 21 → Ajan 34 (dil) — gelir katmanı metinleri

`oyun/src/gelir/tarayici.ts` şu anahtarları `t()` ile okuyor; şu an dil dosyalarında yok (anahtarın kendisi görünür). Lütfen `en.json` ve `tr.json`'a ekleyin. Öneri metinler (dürüst, kandırmayan; değiştirebilirsiniz):

| Anahtar | tr | en |
|---|---|---|
| `gelir.test.baslik` | TEST REKLAMI | TEST AD |
| `gelir.test.odullu` | Bu bir deneme, gerçek reklam değil. Birkaç saniye sonra ödülün gelir; istersen şimdi kapatabilirsin (o zaman ödül olmaz). | This is a test, not a real ad. Your reward arrives in a few seconds; you can close it now (then there is no reward). |
| `gelir.test.gecis` | Bu bir deneme, gerçek reklam değil. İstediğin an kapatabilirsin. | This is a test, not a real ad. You can close it at any time. |

Arayüz bağlanınca (Ajan 17) gerekecek metinler (anahtar adlarını Ajan 17 ile birlikte kesinleştirin):
- Satın almaları geri yükle / Geri yüklendi: {sayi} ürün / Geri yüklenecek ürün yok
- Uygunsuz reklamı bildir / nedenler: Uygunsuz içerik · Yaşıma uygun değil · Yanıltıcı · Diğer / Teşekkürler, bildirildi
- Reklamsız ürün notu: "Yalnızca geçiş reklamlarını kaldırır; ödüllü videolar isteğe bağlı kalır."
- Şu an video yok, sonra tekrar dene
- Satın alma: Alındı · Onay bekliyor · Vazgeçildi · Bir sorun oldu, ödeme alınmadı
- Fiyat yerine geliştirme kipi metni: "Deneme (ücretsiz)"

Eski `reklam.testBaslik` / `reklam.testMetin` anahtarları `arayuz/sahteReklam.ts` kaldırılınca kullanılmaz olur.
