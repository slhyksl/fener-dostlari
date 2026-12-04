// Güncelleme ve uzak içerik modülünün dışa açık yüzü (Ajan 19). Ayrıntı: BENIOKU.md
// Not: sw.ts, sw-mantik.ts ve liste.ts buradan dışa açılmaz (servis çalışanı ve derleme içindir).
export {
  guncellemeBaslat,
  derlemeSurumu,
  DENETIM_ARALIGI_MS,
  type GuncellemeDenetleyicisi,
  type GuncellemeOlayi,
  type GuncellemeSecenekleri,
} from './denetleyici.ts';
export { surumKarsilastir, yeniliklerSec, type SurumBilgisi, type Yenilikler } from './surum.ts';
export { ayarYukle, etkinlikleriYukle, gunlukPaketYukle, bugununGunlugu, type UzakSonuc, type UzakKaynakTuru } from './uzak.ts';
export {
  aktifFestival,
  utcGun,
  REKLAM_SINIRLARI,
  OZELLIK_ANAHTARLARI,
  type UzakAyar,
  type UzakEtkinlikler,
  type GunlukPaket,
  type GunlukZorluk,
  type OzellikAnahtari,
} from './uzakSema.ts';
export { gunlukIstendi, gunlukIsaretiniKaldir, gunlukAdresi } from './adres.ts';

import { derlemeSurumu } from './denetleyici.ts';
import { yeniliklerSec, type Yenilikler } from './surum.ts';

/**
 * Açılışta çağrılır: bu derlemenin yenilikleri gösterilmeli mi? `sonSurumGoruldu` kayıttaki alandır.
 * Dönen `isaretle` null değilse kayda `sonSurumGoruldu` olarak yazılmalıdır (pencere kapanınca ya da hemen).
 * Geliştirme sunucusunda (sürüm gömülmemiş, 0.0.0) hiçbir şey gösterilmez ve işaretlenmez.
 */
export function acilisYenilikleri(sonSurumGoruldu: string | null, dil: string): { yenilikler: Yenilikler | null; isaretle: string | null } {
  const b = derlemeSurumu();
  if (b.surum === '0.0.0') return { yenilikler: null, isaretle: null };
  const yenilikler = yeniliklerSec(b, sonSurumGoruldu, dil);
  return { yenilikler, isaretle: sonSurumGoruldu === b.surum ? null : b.surum };
}
