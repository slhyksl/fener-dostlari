// Fener Dostları — giriş noktası (Ajan 17). İlk açılışta kayıt/izin/reklam yok:
// kayıt sessizce yüklenir ve oyun doğrudan Dünya 1 Seviye 1'i (ya da kalınan yeri) açar.
// Dünya seviye paketleri tembel yüklenir (arayuz/seviyePaketleri.ts).

import './arayuz/stil.css';
import { aktifDil, dilSec, t } from './dil/dil.ts';
import { reklamAyariOlustur } from './gelir/index.ts';
import { tarayiciGeliri } from './gelir/tarayici.ts';
import { acilisYenilikleri, ayarYukle, guncellemeBaslat, gunlukIsaretiniKaldir, gunlukIstendi } from './guncelleme/index.ts';
import { kayitBaslat, kayitGelirDeposu } from './kayit/index.ts';
import { sesAyarlariniUygula, sesKur } from './ses/index.ts';
import { GelirKoprusu, teslimUygula } from './arayuz/gelirKoprusu.ts';
import { OyunKaydi } from './arayuz/kayitKoprusu.ts';
import { kaliciBildirim } from './arayuz/bildirim.ts';
import { tarayiciOturumDeposu, yeniOturumMu } from './arayuz/oturumIsareti.ts';
import { Uygulama } from './arayuz/uygulama.ts';

async function baslat(): Promise<void> {
  const kap = document.getElementById('uygulama');
  if (!kap) return;
  const { yonetici, sonuc } = await kayitBaslat();
  // Ses: ilk dokunuşta açılır (tarayıcı kuralı); düzeyler kayıttan.
  sesKur();
  sesAyarlariniUygula(yonetici.kayit.ayarlar);
  const dil = yonetici.kayit.ayarlar.dil;
  if (dil) dilSec(dil);
  document.documentElement.lang = aktifDil();
  // Gelir katmanı (Ajan 21): sahte reklam; satın alma yalnızca geliştirme kipinde. Durum oyuncu kaydında (yedekle taşınır).
  const gelirKoprusu = new GelirKoprusu();
  const gelir = tarayiciGeliri({
    depo: kayitGelirDeposu(yonetici),
    odulVer: gelirKoprusu.odulVer,
    teslimEt: (tes) => {
      yonetici.degistir((k) => teslimUygula(k, tes));
      void yonetici.hemenYaz();
    },
  });
  gelirKoprusu.bagla(gelir);
  // Oturum yalnızca sekmenin ilk yüklemesinde sayılır; güncelleme ya da elle yenileme yeni oturum değildir (K2 B3).
  if (yeniOturumMu(tarayiciOturumDeposu())) gelir.oturumBasladi(); // ilk oturumda geçiş reklamı yok
  void gelir.bekleyenleriIsle();
  // Uzak ayar gelirse reklam sıklığı ondan (yalnızca seyrekleşebilir; tabanlar gelir/ayar.ts'de).
  void ayarYukle()
    .then((u) => {
      if (u.veri?.reklam) gelir.ayarGuncelle(reklamAyariOlustur(u.veri.reklam));
    })
    .catch(() => undefined);
  const uygulama = new Uygulama(kap, null, new OyunKaydi(yonetici), gelirKoprusu);

  // /gunluk: .../gunluk/ → ../?gunluk=1. Günlük ekranı ayrı iş; şimdilik harita açılır.
  const gunluk = gunlukIstendi(location.href);
  if (gunluk) history.replaceState(null, '', gunlukIsaretiniKaldir(location.href));

  await uygulama.baslat(sonuc.kaynak === 'yedek' || sonuc.bozukAnahtar !== null);
  if (gunluk) uygulama.gunlukAc();

  // Yenilikler: ilk ekran göründükten sonra bir kez; pencere kapanınca sürüm işaretlenir.
  const { yenilikler, isaretle } = acilisYenilikleri(yonetici.kayit.sonSurumGoruldu, aktifDil());
  const isaretleKaydet = () => {
    if (isaretle) yonetici.degistir((k) => {
      k.sonSurumGoruldu = isaretle;
    });
  };
  if (yenilikler) uygulama.yeniliklerGoster(yenilikler, isaretleKaydet);
  else isaretleKaydet();

  // Otomatik güncelleme (Ajan 19): yeni sürüm güvenli anda (seviye ortasında değil, pencere yok) kayıt yazılıp yenilenir.
  const guncelleme = guncellemeBaslat({
    guvenliMi: () => uygulama.guvenliAnMi(),
    hemenYaz: () => yonetici.hemenYaz(),
  });
  uygulama.guvenliAnDinle(() => guncelleme.guvenliAnBildir());

  // Kayıt bu oyunun bildiğinden yeni bir sürümden: hiçbir şey yazılmaz. Sakin, kalıcı bildirim ve hemen güncelleme
  // denetimi; yeni sürüm gelince yenileme ilerlemeyi diskte yerinde bulur.
  if (sonuc.saltOkunur) {
    kaliciBildirim(t('kayit.saltOkunur'), t('genel.tamam'), 'saltOkunur');
    void guncelleme.simdiDenetle().catch(() => null);
  }
}

void baslat();
