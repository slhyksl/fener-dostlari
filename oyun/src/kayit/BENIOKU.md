# Kayıt (Ajan 16)

Cihazda kalan oyuncu kaydı. Tek giriş noktası `index.ts`.

## Kullanım
```ts
import { kayitBaslat } from '../kayit/index.ts';
const { yonetici, sonuc } = await kayitBaslat(); // asla hata atmaz
yonetici.kayit.ilerleme['d1-001'];               // okuma
yonetici.degistir((k) => { k.ekonomi.isik += 5; }); // değişiklik; en fazla 1 sn'de bir yazılır
await yonetici.hemenYaz();                        // seviye sonu gibi önemli anlarda
const metin = yonetici.yedekDisaAktar();          // base64 JSON
await yonetici.yedekIceAktar(metin);              // GecisHatasi atabilir: kod = bicim | surum | dogrulama
```
`sonuc.kaynak`: `ana` | `yedek` (ana bozuktu, kurtarıldı) | `v0` (K1 geçici verisi taşındı) | `yeni`.
`sonuc.bozukAnahtar` doluysa arayüz "kaydın kurtarıldı" bildirimi gösterebilir (metin `dil/` dosyasından).

## Depo
IndexedDB (`fener-dostlari` veritabanı, `kayit` deposu) → açılamazsa `localStorage` (`fd.kayit:` önekli) → o da yoksa bellek. Seçim sessizdir.

Anahtarlar: `kayit` (ana), `kayit.yedek.0..2` (döner yedek, her başarılı yazımda sıradaki yuva; en yeni `yazimSayaci` kazanır),
`bozukKayit-<ISO zaman>` (okunamayan ana kayıt; silinmez), `iceAktarimOncesi-<ISO zaman>` (içe aktarmadan önceki kayıt).

## Şema
`sema.ts` → `KayitV1`. Bilinmeyen alanlar korunur; eksik alanlar `yeniKayit()` varsayılanlarıyla tamamlanır.
Başlangıç ekonomisi `BASLANGIC` sabitindedir (testte `tasarim/ekonomi/ekonomi.json` `baslangic` ile eşitliği denetlenir).

## Yeni sürüm eklemek
1. `sema.ts`: `KayitV2` arayüzü, `KAYIT_SURUM = 2`, `Kayit = KayitV2`, `yeniKayit` ve `kayitDenetle` güncellenir.
2. `gecis.ts`: `gecisler[1] = (v1) => v2` eklenir. Geçiş hiçbir ilerlemeyi silmez; bilinmeyen alanları taşır.
3. `test/birim/kayit/`: V1 örnek kaydının V2'ye geçişi ve ilerlemenin korunduğu test edilir.

## V0 (K1 geçici verisi)
Arayüzün K1'deki `localStorage` anahtarları: `fener-dostlari.ilerleme` (`{surum, seviyeler:{id:{yildiz}}, son}`) ve
`fener-dostlari.ayarlar` (`{hareketAzalt, solEl, yaziOlcek}`). Ana kayıt da yedek de yoksa bunlar V1'e taşınır.
Eski anahtarlar silinmez. Taşımadan sonra arayüz ilerlemeyi ve ayarları yalnızca `KayitYoneticisi` üzerinden okuyup yazmalıdır.
