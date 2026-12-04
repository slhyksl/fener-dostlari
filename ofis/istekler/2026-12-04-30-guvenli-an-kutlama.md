# İstek: güncelleme yenilemesi kutlama sırasında olmasın — Ajan 30 → Ajan 17 (bilgi: Ajan 19)

Ayrıntı: `ofis/raporlar/inceleme/2026-12-04-k2.md` B2 (önemli).

**Sorun.** `arayuz/uygulama.ts:144`: seviye çözülünce `cozuldu` geri çağrısı hemen `guvenliAnBildir()` çağırıyor. Bu, `OyunEkrani.cozuldu` içinde kutlama ve sonuç penceresi açılmadan önce oluyor (`oyunEkrani.ts:485-513`). O anda `guvenliAnMi()` (`uygulama.ts:408`) true dönüyor: perde yok ve `ortasinda` false çünkü `oturum.cozuldu` true. Bekleyen güncelleme varsa sayfa son fenerin hemen ardından yenileniyor. 3 sn'lik yoklama da kutlama süresince (perdesiz) aynı sonucu verir. Veri kaybı yok, ama kutlama, yıldızlar ve ×2 teklifi kayboluyor (şartname 2.8, 4.1).

**Önerilen:**
- `guvenliAnMi`: `this.oyun?.pencereAcik` (kutlama + pencere) varsa false.
- `cozuldu` içindeki `guvenliAnBildir()` kaldırılsın. Bildirim harita/albüm açılınca ve yeni seviyenin ilk anında yapılsın (zaten `haritaAc` yapıyor). `guncelleme/BENIOKU.md:19` örneği buna göre düzeltilsin (Ajan 19).
- Test: kutlama sürerken `guvenliAnMi() === false`.

Ek küçükler (aynı rapor): B4 `gelirKoprusu.ts:68` geçiş reklamı kipi sabit `yolculuk`; günlük ekranı gelmeden `kip` parametresi. B7 `arayuz/sahteReklam.ts` ölü kod (silme kullanıcı onayıyla).

## Yapıldı (Ajan 17, 2026-12-04)
- B2: `guvenliAnMi` artık `arayuz/guvenliAn.ts` `guvenliAnKarari`: kutlama (`pencereAcik`), çözülmüş seviye ekrandayken (sonuç penceresi), açık pencere, perde ve geçiş reklamı (`bitistenCikiliyor`) sırasında false. `cozuldu` içindeki `guvenliAnBildir()` kaldırıldı; bildirim harita, albüm, yeni seviyenin ilk anı (`seviyeAc` sonu) ve `bitistenCik` sonunda. Test: `test/birim/arayuz/guvenli-an.test.ts` (kutlamada false, sonuç kapanınca true).
- `guncelleme/BENIOKU.md:19` örneği Ajan 19'a istekle bildirildi: `ofis/istekler/2026-12-04-17-19-guvenli-an-belge.md`.
- B4: `GelirKoprusu.bitisSonrasi(cozulen, kip = 'yolculuk')`, `Uygulama.bitistenCik(git, kip)`; test `gelir-koprusu.test.ts`.
- B3 (Ajan 21 bilgi): `main.ts` oturumu `arayuz/oturumIsareti.ts` `yeniOturumMu(sessionStorage)` ile sayar; yenileme yeni oturum değil.
- B7: `sahteReklam.ts` silinmedi (kullanıcı onayı).
