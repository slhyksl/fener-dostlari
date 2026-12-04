# Meta (Ajan 15)

Yolculuk ilerlemesi, ışık tanesi ekonomisi, Kusursuz Seri, yardım eli ve albüm. Saf TypeScript (DOM yok).
Değerler `tasarim/ekonomi/ekonomi.json` (Ajan 07) ve `tasarim/dostlar.json` (Ajan 08) içe aktarılarak okunur; sayı kopyalanmaz.

## Kullanım
```ts
import { Meta } from '../meta/index.ts';
const meta = new Meta(yonetici);            // KayitYoneticisi (ya da {kayit, degistir})
meta.seviyeAcikMi(1, 12);
const s = meta.seviyeBitti({ id: 'd1-012', yildiz: 3, kalpAlindi: false });
// s.isik, s.isikSeviye, s.isikDunya, s.isikAlbum, s.seri {oncekiSayac, sayac, oncekiKademe, kademe, buyudu}, s.album.yeniDostlar
meta.seviyeKaybedildi();                    // kalpler bitti, baştan başlandı ya da çıkıldı
meta.kurtarmaTeklifi();                     // {fiyat, kademe, kalanHak} | null
meta.seriKurtar('isik' | 'reklam');
meta.ipucuOde({ bedavaHak, isikla });       // 'bedava' | 'stok' | 'isik' | 'yardimEli' | null (→ reklam öner)
meta.kalpAl();                              // 30 ışıkla +1 kalp
meta.albumGuncelle(); meta.dostSec(id); meta.seciliDost();
// Ödüller (odul.ts)
meta.ikiKatTeklifi(id);                     // son bitişin ×2 eki (0 → düğme yok)
meta.isikIkiKat(id);                        // ödüllü reklam sonrası; eklenen ışık, bitiş başına bir kez
meta.gunlukHediye();                        // {bedava, reklamEk, bedavaAlindi, reklamEkAlindi} (UTC günü)
meta.gunlukHediyeAl(); meta.gunlukHediyeReklamEk();  // verilen ışık; bugün alındıysa 0
meta.ipucuEkle(n);                          // satın alma / ödül ipucu (saf: ipucuEkle(k, n))
```
Bütün değişiklikler `degistir` üzerinden; seviye sonunda arayüz ayrıca `hemenYaz()` çağırır.

## Kurallar (kaynak: ekonomi.md)
- **Açılma:** dünya içinde sıralı. **Dünya kapısı:** dünya k, k−1'in 75. seviyesi + toplam yıldız ≥ (k−1)×70. Hiç tıkamaz (testli).
- **Kazanç:** ilk çözüm `seviyeIlk[★] + dünya eki`; tekrar: yıldız farkı, artış yoksa `seviyeTekrar`. Seri çarpanı seviye kazancına uygulanır ve **yukarı** yuvarlanır (K1'de de hissedilsin). Dünya bitişi 75. seviyenin ilk çözümünde.
- **Kusursuz Seri:** seviye bitince +1; kalpler bitip kalp alınarak sürdürülen seviye büyütmez, bozmaz. Kayıp = kalpler bittikten sonra baştan başlamak ya da çıkmak; seri 0 olur ve kurtarma teklifi (15 × kademe ışık ya da reklam, günde 3, süre baskısı yok) bir sonraki seviye bitişine kadar durur. Gönüllü "baştan başla" (kalpler varken) kayıp sayılmaz.
- **Seviye başı avantajlar:** `meta.avantajlar()` → `bedavaIpucu` (kademe ≥ 4; arayüz seviye başına 1 hak tutar), `kalkan` (kademe ≥ 2; oturumda uygulanması Ajan 14'e istendi), `gorunum`.
- **Yardım eli:** stok 0 ve ışık < ipucu fiyatı iken günde 1 bedava ipucu (sorgusuz, reklamsız).
- **Albüm:** `dunyaGiris` / `dunyaYildiz` koşulları kendiliğinden açılır; `gunlukBulmaca` kayıttaki günlük sonuç sayısıyla hesaplanır (özellik gelene dek arayüz "yakında" yazar); `festival` yalnızca `festivalDostuVer()` ile (60. böcek adımı; hepsi açıksa yedek ışık). Yeni dost / sayfa tamam / bütün albüm ödülü bir kez.
- **Seviye sonu ×2:** yalnızca seviyenin kendi kazancı (`isikSeviye`, seri çarpanı dahil; dünya bitişi ve albüm ışığı hariç) `seviyeSonuReklamCarpani − 1` kez daha eklenir. Hak yalnızca bellekte, son `seviyeBitti` için ve bir kez (sonuç penceresi kapanınca anlamı kalmaz). Günde 5 sınırı ve `${seviyeId}#${deneme}` bağlamı gelir katmanında.
- **Günlük hediye:** sabit `kazanc.gunlukHediye` (bedava) ve `kazanc.gunlukHediyeReklamEk` (reklamla), ikisi de UTC gününde bir kez; rastgele hiçbir şey yok.
- **Para avantaj sağlamaz:** ışık ve ipucu hiçbir açılma koşuluna girmez (testli).

## Kayıt
Kayıt V2 alanları (Ajan 16): kaybedilen seri `seriler.kusursuz.kayip`, günlük haklar `gunlukHaklar.seriKurtarma` / `gunlukHaklar.yardimEli` (`{gun: gunNo, sayi}`). V1'deki `basarimlar.sayaclar['meta.*']` değerleri geçişte buraya taşındı (`kayit/gecis.ts`).
Günlük hediye `gunlukHaklar.gunlukHediye` / `gunlukHaklar.gunlukHediyeReklam` (`gun`: UTC `gunNoUtc`). Şema bu alanları henüz varsayılanla doldurmuyor (Ajan 16'ya istek: `ofis/istekler/2026-12-04-15-16-hediye-alanlari.md`); meta yoksa "alınmadı" sayar, `kayitTamamla` bilinmeyen alanı koruduğu için değer yeniden yüklemede kalır (testli).
