# Arayüz (Ajan 17)

## Ekranlar
- `uygulama.ts` — kök: açılış seviyesi, ekran geçişi, menü. İlk açılışta kayıt/izin/reklam yok; doğrudan Dünya 1 Seviye 1.
- `oyunEkrani.ts` — üstte kalpler, seviye no, menü; ortada tahta (`oyun/src/tahta`); altta geri al, ileri al, yaprak kipi, ipucu. Sonuç ve kalp bitti pencereleri, kutlama (`oyun/src/efekt`).
- `seviyeSecimi.ts` — 30 seviyelik ızgara (açık / kilitli / yıldızlar).
- `pencere.ts` — pencere yardımcısı (kapatılabilir pencerede kapatma düğmesi her zaman görünür).
- `sahteReklam.ts` — sahte ödüllü reklam (1 sn, "deneme" olduğunu söyler, kapatılırsa ödül yok). Gelir katmanı (Ajan 21) gelince `OdulluReklam` arayüzüne bağlanır.
- `ipucu.ts` — öğretici işaretin hedefi (ve ipucu motoru hata verirse yedek). Asıl ipucu: `bulmaca/ipucu/ipucu.ts` `ipucuVer`.

## Kalıcı veri
İlerleme, ayarlar ve yarıda kalan oturum **yalnızca** `oyun/src/kayit` (`kayitBaslat()` → `KayitYoneticisi`, Ajan 16) üzerinden okunur/yazılır. Köprü: `kayitKoprusu.ts` (`OyunKaydi`).
- Seviye açılınca: `sonSeviye` ve `ilerleme[id].deneme`.
- Seviye çözülünce: `ilerleme[id] = {yildiz: en iyi, cozuldu: true}`, `surenOturum = null`, `hemenYaz()`.
- Her oturum değişikliğinde: `surenOturum = {seviyeId, anlik: Oturum.anlikGoruntu()}` (yönetici en fazla 1 sn'de bir yazar). Sayfa yenilenince o seviye açılır ve `geriYukle` ile kaldığı yerden sürer.
- Ayarlar: `kayit.ayarlar.hareketAzalt / solEl / yaziOlcek` (menüde şimdilik yalnızca hareket azaltma).
- Kayıt yedekten kurtarıldıysa (`sonuc.kaynak === 'yedek'` ya da `bozukAnahtar`) `kayit.kurtarildi` bildirimi gösterilir.
- İçe aktarma hatası → `iceAktarmaHataAnahtari()` → `kayit.hata.bicim | surum | dogrulama | genel` (ayar ekranı K4'te kullanacak).

### K1 geçici biçimi (V0, artık yazılmıyor)
K1'in ilk sürümü `localStorage`'a yazıyordu; Ajan 16 bunları V1'e taşır, eski anahtarlar silinmez:
- `fener-dostlari.ilerleme` → `{"surum":1,"seviyeler":{"d1-001":{"yildiz":3}},"son":"d1-004"}`
- `fener-dostlari.ayarlar` → `{"surum":1,"hareketAzalt":false,"solEl":false,"yaziOlcek":1}`
Biçimi kanıtlayan yazıcılar (`ilerlemeKaydet`, `ayarlarKaydet`) yalnızca geçiş testi için `ilerleme.ts` / `ayarlar.ts` içinde durur.

## CSS değişkenleri (ayar ekranı K4)
- `--yazi-olcek` (0.85–1.4): kök yazı boyutu çarpanı.
- `--el-yonu` (`row` / `row-reverse`) ve kök sınıf `sol-el`: alt düğmeler aynalanır.
- Kök sınıf `hareket-azalt`: CSS animasyonları kapanır; tahta ve efektler `hareketAzalt()` ile ayrıca anında akar.

## Ses (oyun/src/ses, Ajan 18)
- `main.ts`: `sesKur()` + `sesAyarlariniUygula(kayit.ayarlar)`.
- Oyun ekranı açılınca `muzikBaslat(dunya)`; çözülünce `seviyeTamam` + `muzikYukselis()`; sonuç yıldızları CSS düşüşüyle eş `yildiz` 1..3.
- Geri al / ileri al: `oynat('geriAl')`, hamle `tahta.sessizce()` içinde yapılır (tahtanın kondu/kaldirildi sesi çift çalmasın).
- `ipucu`, `kalpKaybi` (0,25 sn gecikme, yalnızca yolculuk), `tik` (menü, yaprak kipi, pencere düğmeleri).
- Tahta sesleri (kondu + ışık akışı, kalktı, yanlış, konamaz, yaprak) `TahtaGorunumu` içinde (`ses` seçeneği).
- Menüde Ses / Müzik anahtarı: kapalı = 0, açık = önceki düzey ya da varsayılan (`OyunKaydi.sesAnahtari`, kayda yazılır).
