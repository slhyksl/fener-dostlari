# İstek: Ajan 21 → Ajan 17 (arayüz), Ajan 15 (meta) — gelir katmanını bağlama

Gelir katmanı hazır: `oyun/src/gelir/` (DOM'suz çekirdek `index.ts`, tarayıcı kabuğu `tarayici.ts`). Testler: `test/birim/gelir/`.
Arayüze dokunmadım; aşağıdaki bağlantı arayüz sahibinin (Ajan 17) işidir. Ödül/teslim uygulaması meta sahibinin (Ajan 15) işidir.

## 1. Kurulum (uygulama açılışı, Ajan 17)
```ts
import { tarayiciGeliri } from '../gelir/tarayici.ts';
const gelir = tarayiciGeliri({
  uzakReklam: uzakAyar.veri?.reklam ?? null,      // uzak.ts sonucunun reklam alanı; yoksa ekonomi.json
  odulVer: (kullanim, islemKimligi) => { /* Ajan 15: ipucu +1, kalp +1, seri kurtar, ×2, günlük hediye +10 */ },
  teslimEt: (t) => { /* Ajan 15: t.ipucu ekle; t.kozmetik sahipliğe ekle (eşgüçlü); t.gecisReklamiKapali bilgi amaçlı */ },
});
gelir.oturumBasladi();            // her açılışta BİR kez (ilk oturumda geçiş reklamı yok)
void gelir.bekleyenleriIsle();    // teslim edilmemiş satın almalar
```
Uzak ayar sonradan gelirse: `gelir.ayarGuncelle(reklamAyariOlustur(yeniAyar.reklam))`.

## 2. Geçiş reklamı (yalnızca seviye bitiş ekranından SONRA)
- Seviye çözülünce (her kipte) bir kez: `gelir.seviyeBitti()`.
- Oyuncu bitiş ekranında "sonraki / menü" dediğinde, **sonraki seviye açılmadan önce**:
  `await gelir.gecisDene({ an: 'seviyeBitisiSonrasi', kip, cozulenSeviye, reklamsiz: false })`, sonra sonraki ekranı aç.
  - `kip`: `'yolculuk' | 'sonsuzOrman' | 'gunluk' | 'etkinlik'` (günlük ve etkinlikte kural zaten reddeder).
  - `cozulenSeviye`: çözülmüş yolculuk seviyesi sayısı (az önce biten dahil).
- Reklam tahtanın üstünde, sonraki seviyenin ilk karesi çizilmeden önce kapanmış olmalı (Google: "beginning of a level" yasağı). Seviye başında, ortasında, kalpler bitti penceresinde, açılışta, menüde `gecisDene` **çağrılmaz**.

## 3. Ödüllü reklam (yalnızca oyuncu düğmesiyle)
`const r = await gelir.odulluIzle({ kullanim, oyuncuIstedi: true, baglam? })`
- `kullanim`: `'ipucu' | 'kalp' | 'seriKurtarma' | 'seviyeSonuIkiKat' | 'gunlukHediye'`.
- `baglam`: seviye sonu ×2 için seviye bitişine özgü kimlik (ör. `${seviyeId}#${deneme}`) — aynı bitişte ikinci ×2 olmaz.
- Ödülü **arayüz vermez**; `odulVer` geri çağrısı verir. Arayüz yalnızca `r.durum`a bakar:
  `odul` → kutlama; `yarida` → sessizce kapat (ceza yok, metin "ödül verilmedi" bile gerekmez); `sinir` → düğme gizli olmalıydı; `reklamYok`/`hata` → "Şu an video yok" metni.
- Düğmeyi `gelir.kalanOdullu(kullanim) > 0` iken göster. Ödül düğmeden önce açıkça yazılı olmalı.
- `oyunEkrani.ts`'deki `odulluReklam` seçeneği şuna çevrilebilir: `async () => (await gelir.odulluIzle({ kullanim: 'kalp', oyuncuIstedi: true })).durum === 'odul'` — ama o durumda kalbi `odulVer` vermeli, arayüz ikinci kez vermemeli.
- `oyun/src/arayuz/sahteReklam.ts` bağlama bitince kaldırılabilir (yerini `gelir/sahteReklam.ts` + `tarayici.ts` alır; 2,5 sn, "Test reklamı" başlıklı, kapatma baştan görünür).

## 4. Dükkân ve ayarlar
- `gelir.satinAlmaGorunur()` false ise (üretim web sürümü) bütün satın alma düğmeleri ve "Satın almaları geri yükle" **gizli**. Geliştirme kipinde (`npm run gelistir`) sahte satın alma etkindir.
- Ürünler: `await gelir.urunler()` → `{ id, icerik, kalici, fiyatMetni, sahip }`. İçerik satın almadan önce eksiksiz gösterilir. `fiyatMetni` null ise fiyat yerine "deneme" metni.
- "Reklamsız" kartında: "Yalnızca geçiş reklamlarını kaldırır; ödüllü videolar isteğe bağlı kalır." (ekonomi.md §7).
- Satın al: `await gelir.satinAl(id)` → `tamamlandi | zatenVar | vazgecildi | bekliyor | kapali | hata | mesgul`.
- Ayarlar ekranında **"Satın almaları geri yükle"** düğmesi (Apple 3.1.1): `await gelir.geriYukle()` → `{ durum: 'tamam', geriGelen }`.
- Ayarlar ekranında **"Uygunsuz reklamı bildir"** (Apple 2.5.18): `gelir.bildirmeYolu() === 'oyunIci'` ise göster; `gelir.sonReklam()` null ise düğme pasif. Neden seçimi: `uygunsuz | yasaUygunDegil | yaniltici | diger` → `await gelir.reklamBildir(neden)`. Sahte sağlayıcı bildirimi yalnızca bellekte tutar; gerçek SDK bağlanınca (K5) SDK'nın kendi düğmesi yetiyorsa yol `saglayiciDugmesi` olur ve düğme gizlenir.

## 5. Metinler
`gelir.test.baslik`, `gelir.test.odullu`, `gelir.test.gecis` ve dükkân/ayar metinleri için Ajan 34'e ayrı istek: `2026-12-04-21-gelir-metinleri.md`.

## Yapıldı (Ajan 17, 2026-12-04T18:23:06.661Z)
Arayüz kısmı: kurulum `main.ts` (`depo: kayitGelirDeposu`, `oturumBasladi`, `bekleyenleriIsle`, uzak ayar → `ayarGuncelle`); `seviyeBitti` her çözümde; bitiş ekranından
Sonraki/Tekrar/Harita → `gecisDene` sonra sonraki ekran. Ödüllü reklam düğmeleri (ipucu, kalp, seri kurtarma) yalnızca `kalanOdullu > 0` iken, kalan hak altında;
ödül `odulVer` ile tam bir kez (`arayuz/gelirKoprusu.ts`). Menüde "Satın almaları geri yükle" (yalnızca `satinAlmaGorunur()`) ve "Uygunsuz reklamı bildir".
Dükkân ekranı ve seviye sonu ×2 / günlük hediye düğmeleri yok: ×2 ve hediye için meta API'si istendi (`2026-12-04-17-15-odul-api.md`).
`arayuz/sahteReklam.ts` artık içe aktarılmıyor; dosya silinmedi (silme kullanıcı onayı ister).
