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
`sonuc.gelirBirlesti`: eski `fd.gelir` deposundan kayda yeni bir şey alındı.
`sonuc.bozukAnahtar` doluysa arayüz "kaydın kurtarıldı" bildirimi gösterebilir (metin `dil/` dosyasından).
`sonuc.onarilan`: alan düzeyinde onarılan alan yolları (boş = onarım yok).
`sonuc.saltOkunur` / `sonuc.kayitSurumu`: kayıt bu oyunun bildiğinden yeni bir şemadan; arayüz "oyunu güncelle" demeli (aşağıda).
İçe aktarmadan sonra sayfa yeniden yüklenmeli: gelir yöneticisi durumu bellekte tutar, yeniden okumazsa içe aktarılan birleşimi ezer (K2 B6).

## Kurtarma (K2 B1)
Kural: hiçbir yükleme ilerlemeyi silmez, son geçerli yedek hiçbir durumda kaybolmaz.
1. **Daha yeni sürüm** (`surum > KAYIT_SURUM`, yayın geri alındı): diske **hiçbir şey yazılmaz** (salt okunur kip; `yonetici.saltOkunur`).
   Kayıt bellekte şimdiki şemaya yorumlanır (`ileriSurumuOku`), oyun oynanır ama değişiklikler kalıcı değildir.
   `yedekDisaAktar` diskteki özgün kaydı verir; `yedekIceAktar` `GecisHatasi('surum')` atar.
2. **Geçersiz alan**: kayıt atılmaz, `enYeniyeTasiOnararak` → `kayitOnar` alan düzeyinde onarır: sayı sınırına kıstırılır
   (sayı değilse varsayılan), yanlış tür varsayılana döner, tanınmayan tek bir ilerleme/günlük/görev girdisi tek başına düşer.
   Geçerli değerlere ve bilinmeyen alanlara dokunulmaz. Özgün ham kayıt `bozukKayit-*`'a saklanır.
   Kurtarmaya yalnızca kök bozuksa (JSON değil, nesne değil, sürüm yok) geçilir. İçe aktarma katı kalır (`enYeniyeTasi`).
3. **Yedek koruma**: ana kayıt temiz açılmadıysa, ilk yazımdan önce yedek yuvalarının ham metinleri
   `kurtarmaOncesi-<zaman>` anahtarına tek JSON nesnesi olarak saklanır (ana kayıtla aynı olanlar hariç). Yeni kayıt ya da
   kurtarılan kayıt `yazimSayaci`'nı görülen en büyük sayaçtan sürdürür. Döner yedek yalnızca `kayitDenetle`'den geçen kayıtla
   döner: bellekteki kayıt geçersizse yalnızca ana kayıt yazılır.

## Depo
IndexedDB (`fener-dostlari` veritabanı, `kayit` deposu) → açılamazsa `localStorage` (`fd.kayit:` önekli) → o da yoksa bellek. Seçim sessizdir.

Anahtarlar: `kayit` (ana), `kayit.yedek.0..2` (döner yedek, her başarılı yazımda sıradaki yuva; en yeni `yazimSayaci` kazanır),
`bozukKayit-<ISO zaman>` (okunamayan ya da onarılan ana kaydın özgün metni; silinmez), `kurtarmaOncesi-<ISO zaman>` (kurtarma
anında yedek yuvalarının kopyası; silinmez), `iceAktarimOncesi-<ISO zaman>` (içe aktarmadan önceki kayıt).
İçe aktarma ilerlemeyi yedektekiyle değiştirir; sahip olunan ürünler, verilen işlem kimlikleri ve kozmetikler cihazdaki kayıttan korunur (birleşim).

## Şema
`sema.ts` → `KayitV2` (`Kayit`). V1'e göre yeni alanlar:
- `seriler.kusursuz.kayip` — kaybedilen Kusursuz Seri sayacı (kurtarma teklifi; 0 = yok).
- `gunlukHaklar.seriKurtarma` / `gunlukHaklar.yardimEli` — `{ gun: YYYYAAGG sayı | null, sayi }` (meta `gunNo`).
- `gunlukHaklar.gunlukHediye` / `gunlukHaklar.gunlukHediyeReklam` — aynı biçim, ama `gun` **UTC** (meta `gunNoUtc`). V2 içinde sonradan eklendi (sürüm artmadı): alanı olmayan kayıtta `kayitTamamla` varsayılanı doldurur, bozuk değer kaydı reddettirmez, varsayılana düşer.
- `gelir` — `GelirDurumu` (`gelir/durum.ts`, Ajan 21): reklam sayaçları, verilen işlem kimlikleri, kalıcı haklar.
  Yüklemede `gelirDurumuOku` süzgecinden geçer: bozuk alt alan varsayılana düşer, kayıt bozuk sayılmaz.
- `kozmetik.sahip` — sahip olunan kozmetik kimlikleri; `kozmetikEkle(k, ids)` ile eşgüçlü eklenir.

Bilinmeyen alanlar korunur; eksik alanlar `yeniKayit()` varsayılanlarıyla tamamlanır.
Başlangıç ekonomisi `BASLANGIC` sabitindedir (testte `tasarim/ekonomi/ekonomi.json` `baslangic` ile eşitliği denetlenir).

## Gelir durumu (V2)
`kayitGelirDeposu(yonetici)` → `GelirDeposu`: gelir yöneticisi durumu kaydın `gelir` alanına yazar, her yazım hemen diske gider.
Tarayıcıda: `tarayiciGeliri({ ..., depo: kayitGelirDeposu(yonetici) })`. Eski `localStorage fd.gelir` anahtarı her yüklemede
`gelirBirlestir` ile kayda birleştirilir (sahiplik ve işlem kimlikleri birleşim, sayaçlar en büyük; eşgüçlü) ve silinmez.

## Geçmiş sürümler
- V0 → V1: K1 geçici localStorage verisi (aşağıda).
- V1 → V2: `basarimlar.sayaclar` içindeki `meta.seriKayip`, `meta.seriKurtarmaGun/Sayisi`, `meta.yardimEliGun/Sayisi`
  (`V1_META_SAYACLARI`) kendi alanlarına taşınır ve sayaç tablosundan çıkarılır; diğer sayaçlar yerinde kalır.
  Gerçek V1 örneği: `test/birim/kayit/ornekler/v1.json` (V1 koduyla üretildi); zincir testleri `test/birim/kayit/v2.test.ts`.

## Yeni sürüm eklemek
1. `sema.ts`: `KayitV(n+1)` arayüzü, `KAYIT_SURUM = n+1`, `Kayit = KayitV(n+1)`, `yeniKayit` ve `kayitDenetle` güncellenir.
2. `gecis.ts`: `gecisler[n] = (vn) => v(n+1)` eklenir. Geçiş hiçbir ilerlemeyi silmez; bilinmeyen alanları taşır.
3. `test/birim/kayit/`: eski sürümün gerçek örnek kaydı `ornekler/` altına (o sürümün koduyla üretilmiş) konur; zincirin en yeniye geçişi ve ilerlemenin korunduğu test edilir.

## V0 (K1 geçici verisi)
Arayüzün K1'deki `localStorage` anahtarları: `fener-dostlari.ilerleme` (`{surum, seviyeler:{id:{yildiz}}, son}`) ve
`fener-dostlari.ayarlar` (`{hareketAzalt, solEl, yaziOlcek}`). Ana kayıt da yedek de yoksa bunlar V1'e taşınır.
Eski anahtarlar silinmez. Taşımadan sonra arayüz ilerlemeyi ve ayarları yalnızca `KayitYoneticisi` üzerinden okuyup yazmalıdır.
