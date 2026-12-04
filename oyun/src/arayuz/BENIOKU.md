# Arayüz (Ajan 17)

## Ekranlar
- `uygulama.ts` — kök: açılış seviyesi, ekran geçişi, menü. İlk açılışta kayıt/izin/reklam yok; doğrudan Dünya 1 Seviye 1.
- `oyunEkrani.ts` — üstte kalpler, seviye no, menü; ortada tahta (`oyun/src/tahta`); altta geri al, ileri al, yaprak kipi, ipucu. Sonuç ve kalp bitti pencereleri, kutlama (`oyun/src/efekt`).
- `seviyeSecimi.ts` — 30 seviyelik ızgara (açık / kilitli / yıldızlar).
- `pencere.ts` — pencere yardımcısı (kapatılabilir pencerede kapatma düğmesi her zaman görünür).
- `sahteReklam.ts` — K1'in geçici sahte reklamı; artık hiçbir yerden içe aktarılmıyor (yerini `gelir/` aldı). Silme kullanıcı onayı ister.
- `gelirKoprusu.ts` — gelir katmanı (Ajan 21) köprüsü, DOM'suz: `GelirKoprusu` (ödüllü reklam `izle/kalan`, `odulVer`, `seviyeBitti`, `bitisSonrasi`), `teslimUygula`, `cozulenSeviyeSayisi`, `odulluSonucAnahtari`.
- `bildirim.ts` — kısa bildirim (uygulama ve oyun ekranı ortak).
- `ipucu.ts` — öğretici işaretin hedefi (ve ipucu motoru hata verirse yedek). Asıl ipucu: `bulmaca/ipucu/ipucu.ts` `ipucuVer`.

## Kalıcı veri
İlerleme, ayarlar ve yarıda kalan oturum **yalnızca** `oyun/src/kayit` (`kayitBaslat()` → `KayitYoneticisi`, Ajan 16) üzerinden okunur/yazılır. Köprü: `kayitKoprusu.ts` (`OyunKaydi`).
- Seviye açılınca: `sonSeviye` ve `ilerleme[id].deneme`.
- Seviye çözülünce: `ilerleme[id] = {yildiz: en iyi, cozuldu: true}`, `surenOturum = null`, `hemenYaz()`.
- Her oturum değişikliğinde: `surenOturum = {seviyeId, anlik: Oturum.anlikGoruntu()}` (yönetici en fazla 1 sn'de bir yazar). Sayfa yenilenince o seviye açılır ve `geriYukle` ile kaldığı yerden sürer.
- Ayarlar: `kayit.ayarlar.hareketAzalt / solEl / yaziOlcek` (menüde şimdilik yalnızca hareket azaltma).
- Kayıt yedekten kurtarıldıysa (`sonuc.kaynak === 'yedek'` ya da `bozukAnahtar`) `kayit.kurtarildi` bildirimi gösterilir.
- İçe aktarma hatası → `iceAktarmaHataAnahtari()` → `kayit.hata.bicim | surum | dogrulama | genel` (ayar ekranı K4'te kullanacak).
- Salt okunur kayıt (`sonuc.saltOkunur`, diskte daha yeni şema): `main.ts` kalıcı şerit `kaliciBildirim(t('kayit.saltOkunur'))` (Tamam ile kapanır, geri sayım yok) + `guncelleme.simdiDenetle()`. `OyunKaydi.saltOkunur`.
- Yedek içe aktarma ekranı (henüz yok) şunları kullanmalı: düğme `yedekIceAktarmaGorunur(kayit.saltOkunur)` iken görünür; işlem `yedekIceAktarVeYenile(yonetici, metin, () => location.reload())` → başarılıysa yeniden yükleme (K2 B6: gelir yöneticisi bayat kalmasın), hata → dil anahtarı.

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

## K3: harita, albüm, meta (Ajan 17)
- `harita.ts` — yolculuk haritası (dünya başlığı + arka plan, kıvrılan yol, düğüm yıldız/kilit, geçerli seviyede seçili dost, kilitli dünyada kapı kartı). `seviyeSecimi.ts` artık kullanılmıyor (silme kullanıcı onayı ister).
- `albumEkrani.ts` — 8 sayfa × 8 dost; açılan: renkli + ad + kişilik (ayrıntı penceresi), kilitli: siluet + koşul ("yakında" etiketli koşullar); "Feneri o taşısın" ile seçim.
- `ustSerit.ts` — `IsikSayaci` (sayarak yükselir), `SeriGostergesiOgesi` (alev + 5 çentik + sonraki kademeye çubuk).
- `seviyePaketleri.ts` — `import.meta.glob` ile dünya paketleri ayrı parçalar, tembel yüklenir.
- `metaGorunum.ts` — saf yardımcılar (dil anahtarları `dost.<id tiresiz>.ad|tur|kisilik`, `aile.<id>.ad`, `dunya.d<n>.ad|giris|bitis`; harita yerleşimi; seri göstergesi).
- Açılış: süren oturum → o seviye; hiç çözülmüş seviye yok → D1-1; değilse harita. Tahtadaki bütün fenerleri seçili dost taşır.
- Ekonomi pencereleri `uygulama.ts`: ipucu (bedava hak / stok / yardım eli sorgusuz; yoksa reklam ya da 20 ışık), kalp bitti (reklam ya da 30 ışık), seri kurtarma (kalpler bittikten sonra baştan başlayınca ya da çıkınca; süre baskısı yok).
- Güncelleme (Ajan 19): `guvenliAnMi()` → `guvenliAn.ts` `guvenliAnKarari` (DOM'suz, testli). Güvenli: harita, albüm, yeni seviyenin ilk anı (hamle yok), sonuç penceresi kapandıktan sonra. Güvensiz: seviye ortası, kutlama, sonuç penceresi (çözülmüş seviye ekrandayken), açık pencere, geçiş reklamı. `guvenliAnDinle()` dinleyicisi harita, albüm, `seviyeAc` sonu ve `bitistenCik` sonunda çağrılır; seviye çözülünce **çağrılmaz** (K2 B2). `yeniliklerGoster()`, `gunlukAc()` (şimdilik harita).

## Gelir bağlantısı (Ajan 21 katmanı; şartname 2.9, 2.10)
- `main.ts`: `tarayiciGeliri({ depo: kayitGelirDeposu(yonetici), odulVer: kopru.odulVer, teslimEt })`; `teslimEt` → `teslimUygula` (ipucu + `kozmetikEkle`, eşgüçlü) + `hemenYaz`. Açılışta bir kez `oturumBasladi()`, `bekleyenleriIsle()`; uzak ayar gelirse `ayarGuncelle`.
- Seviye çözülünce `seviyeBitti()`. Bitiş ekranında Sonraki / Tekrar / Harita → önce `bitisSonrasi(cozulen, kip)` (`gecisDene`, an `seviyeBitisiSonrasi`; `kip` varsayılan `yolculuk`, günlük ekranı `'gunluk'` geçmeli → politika reklam göstermez), reklam kapanınca sonraki ekran. Başka hiçbir yerde geçiş reklamı sorulmaz.
- Oturum: `main.ts` `gelir.oturumBasladi()` yalnızca `yeniOturumMu(sessionStorage)` true iken (`oturumIsareti.ts`); güncelleme ya da elle yenileme yeni oturum sayılmaz (K2 B3).
- Ödüllü reklam yalnızca düğmeyle: ipucu ödeme, kalp bitti, seri kurtarma pencerelerinde `kalan(k) > 0` iken "Reklam izle: …" düğmesi ve altında "Bugün N reklam hakkın kaldı". Ödülü düğmenin bıraktığı iş verir (`odulVer` → tam bir kez); yarıda kapatma sessiz; yok/hata → `gelir.videoYok`.
- Menü (ayarlar): "Satın almaları geri yükle" yalnızca `satinAlmaGorunur()` (üretim web'de gizli); "Uygunsuz reklamı bildir" `bildirmeYolu() === 'oyunIci'` iken, son reklam yoksa pasif + açıklama; neden penceresi → `reklamBildir`.
- Seri kalkanı: `yeniOturum(veri, { kalkan: meta.avantajlar().kalkan })`; hazırken kalplerin yanında kalkan simgesi; kalkanlı yanlışta `oyun.kalkanKarsiladi` bildirimi, kalp kaybı sesi/duyurusu yok, dost şaşırır.
- Seviye sonu ×2: sonuç penceresinde `meta.ikiKatTeklifi(id) > 0` ve `kalan('seviyeSonuIkiKat') > 0` iken "Reklam izle: ışığı ikiye katla (+N)" + kalan hak; ödül `meta.isikIkiKat(id)` (bağlam `${id}#${deneme}`), sonra sonuçtaki toplam büyür. Basmamak hiçbir şey kaybettirmez.
- Günlük hediye: haritanın üst şeridinde hediye düğmesi (bugün alınacak bir şey yoksa gizli) → pencere: sabit miktar önceden yazılı, "Al: +10 ışık" ve isteğe bağlı "Reklam izle: +10 ışık daha" (`gunlukHediyeSecenekleri`). Çark/kutu yok.
- Satın alma teslimi ipucuyu `meta ipucuEkle` ile ekler.
