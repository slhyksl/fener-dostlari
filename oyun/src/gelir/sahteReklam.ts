// Sahte (test) reklam sağlayıcısı (Ajan 21). DOM'suz çekirdek: görünüm ve zamanlayıcı dışarıdan verilir.
// Dürüst yer tutucu: görünüm açıkça "TEST REKLAMI" der, kapatma düğmesi baştan görünür, 2–3 sn sürer.
// Ödüllü reklam süre dolmadan kapatılırsa ödül yok (ceza da yok). Ağ yok, veri gönderilmez.
import {
  GERCEK_ZAMANLAYICI,
  type GecisReklamSonucu,
  type OdulluReklamSonucu,
  type ReklamBildirimi,
  type ReklamSaglayici,
  type Zamanlayici,
} from './tipler.ts';

/** Sahte reklamın süresi (ms). Görev tanımı: 2–3 sn. */
export const SAHTE_REKLAM_MS = 2500;

export interface SahteReklamPenceresi {
  /** Görünümü koddan kapatır (süre doldu). `kapaninca` çağrılmaz. */
  kapat(): void;
}

/**
 * Görünüm sözleşmesi: açıkça test reklamı olduğunu yazar, kapatma düğmesi açıldığı anda görünür ve çalışır,
 * oyuncu kapatırsa `kapaninca` bir kez çağrılır.
 */
export interface SahteReklamGorunumu {
  ac(s: { tur: 'odullu' | 'gecis'; sureMs: number; kapaninca: () => void }): SahteReklamPenceresi;
}

export interface SahteReklamSecenekleri {
  gorunum: SahteReklamGorunumu;
  sureMs?: number;
  zamanlayici?: Zamanlayici;
  kimlikUret?: () => string;
}

export interface SahteReklamSaglayici extends ReklamSaglayici {
  /** Oyun içinden yapılan bildirimler (yalnızca bellekte; test ve geliştirme için). */
  readonly bildirimler: readonly ReklamBildirimi[];
}

let sayac = 0;
const varsayilanKimlik = () => `sahte-${Date.now().toString(36)}-${(++sayac).toString(36)}`;

export function sahteReklamSaglayici(s: SahteReklamSecenekleri): SahteReklamSaglayici {
  const sure = s.sureMs ?? SAHTE_REKLAM_MS;
  const z = s.zamanlayici ?? GERCEK_ZAMANLAYICI;
  const kimlikUret = s.kimlikUret ?? varsayilanKimlik;
  const bildirimler: ReklamBildirimi[] = [];

  /** Görünümü açar; süre dolarsa true, oyuncu önce kapatırsa false. */
  function goster(tur: 'odullu' | 'gecis'): Promise<boolean> {
    return new Promise<boolean>((coz) => {
      let bitti = false;
      let zk: unknown = null;
      const p = s.gorunum.ac({
        tur,
        sureMs: sure,
        kapaninca: () => {
          if (bitti) return;
          bitti = true;
          if (zk !== null) z.iptal(zk);
          coz(false);
        },
      });
      zk = z.zamanla(() => {
        if (bitti) return;
        bitti = true;
        p.kapat();
        coz(true);
      }, sure);
    });
  }

  return {
    ad: 'sahte',
    bildirmeYolu: 'oyunIci',
    bildirimler,
    async odulluGoster(): Promise<OdulluReklamSonucu> {
      const tamam = await goster('odullu');
      return tamam ? { durum: 'tamamlandi', islemKimligi: kimlikUret() } : { durum: 'yarida' };
    },
    async gecisGoster(): Promise<GecisReklamSonucu> {
      await goster('gecis');
      return { durum: 'gosterildi' };
    },
    async bildir(b) {
      bildirimler.push({ ...b });
    },
  };
}
