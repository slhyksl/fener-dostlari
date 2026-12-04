// Fener Dostları — giriş noktası (Ajan 17). İlk açılışta kayıt/izin/reklam yok:
// kayıt sessizce yüklenir ve oyun doğrudan Dünya 1 Seviye 1'i (ya da kalınan yeri) açar.
// Dünya seviye paketleri tembel yüklenir (arayuz/seviyePaketleri.ts).

import './arayuz/stil.css';
import { aktifDil, dilSec } from './dil/dil.ts';
import { acilisYenilikleri, guncellemeBaslat, gunlukIsaretiniKaldir, gunlukIstendi } from './guncelleme/index.ts';
import { kayitBaslat } from './kayit/index.ts';
import { sesAyarlariniUygula, sesKur } from './ses/index.ts';
import { OyunKaydi } from './arayuz/kayitKoprusu.ts';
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
  const uygulama = new Uygulama(kap, null, new OyunKaydi(yonetici));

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
}

void baslat();
