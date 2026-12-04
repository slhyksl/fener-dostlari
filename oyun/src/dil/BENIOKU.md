# Dil dosyaları (Ajan 34)

- Her dil tek dosya: `<kod>.json` (düz nesne). Anahtarlar noktalı ad alanıdır: `oyun.geriAl`, `ayarlar.baslik`.
- Değer ya bir metindir ya da çoğul nesnesidir: `{ "one": "{sayi} star", "other": "{sayi} stars" }`. Kategoriler `Intl.PluralRules` adlarıdır; `other` zorunludur. Çoğul biçim `t(anahtar, { sayi })` ile seçilir.
- Yer tutucu: `{ad}`. Kod: `t('oyun.seviye', { no: 12 })`.
- **Kaynak dil İngilizcedir (`en.json`).** Eksik anahtar önce `en`'e, o da yoksa anahtarın kendisine düşer.
- `tr.json` ve `en.json` elle yazılmıştır; ikisi de işaretsizdir.
- `_` ile başlayan anahtarlar metin değil, meta bilgidir ve `t()` tarafından okunmaz.

## Yeni dil ekleme kuralı
1. `oyun/src/dil/<kod>.json` dosyasını `en.json` anahtarlarının tamamıyla oluştur ve `dil.ts` içindeki `SOZLUKLER` listesine ekle.
2. Makineyle (ya da yapay zekâyla) çevrilen her dilin dosyasının **ilk anahtarı** şudur:
   ```json
   "_not": "makine çevirisi, gözden geçirilmeli"
   ```
   Bu işaret, ana dili o dil olan biri gözden geçirip onaylayana kadar kaldırılmaz. Onaylayan kişi ve tarih `ofis/KARARLAR.md` dosyasına yazılır.
3. `test/birim/dil/` testleri bütün dillerin `en` ile aynı anahtar kümesine sahip olduğunu ve yer tutucuların korunduğunu denetler.
4. Klasik kalem bulmacasının ticari adları hiçbir dilde kullanılmaz; oyunun kendi terimleri (fener dostu, minik mum, sayılı kütük, göz kamaşması, yaprak) çevrilir.
