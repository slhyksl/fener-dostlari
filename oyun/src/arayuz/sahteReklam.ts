// Sahte ödüllü reklam sağlayıcısı (Ajan 17, geçici; gelir katmanı Ajan 21'de gelir).
// Dürüst: "deneme" olduğunu söyler, 1 sn bekler, kapatma düğmesi baştan görünür.
// Kapatılırsa ödül verilmez.

import { t } from '../dil/dil.ts';
import { pencereAc } from './pencere.ts';

/** Ödüllü reklamın sonucunu verir: true ise ödül hak edildi. */
export type OdulluReklam = (metin?: string) => Promise<boolean>;

/** Bekleme süresi (ms). */
export const SAHTE_REKLAM_MS = 1000;

/** Sahte (test) ödüllü reklam. */
export const sahteOdulluReklam: OdulluReklam = (metin) =>
  new Promise<boolean>((coz) => {
    let bitti = false;
    const p = pencereAc({
      baslik: t('reklam.testBaslik'),
      kapatilabilir: true,
      sinif: 'pencere-reklam',
      kapaninca: () => {
        window.clearTimeout(z);
        if (!bitti) coz(false);
      },
    });
    const m = document.createElement('p');
    m.textContent = metin ?? t('reklam.testMetin');
    const cubuk = document.createElement('div');
    cubuk.className = 'reklam-cubuk';
    cubuk.style.setProperty('--sure', `${SAHTE_REKLAM_MS}ms`);
    cubuk.appendChild(document.createElement('span'));
    p.govde.append(m, cubuk);
    const z = window.setTimeout(() => {
      bitti = true;
      coz(true);
      p.kapat();
    }, SAHTE_REKLAM_MS);
  });
