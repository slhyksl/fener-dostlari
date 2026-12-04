// Tahta sesleri (Ajan 13): oturum olayı → ses çağrıları (eşleme: oyun/src/ses/BENIOKU.md).
// Saf plan fonksiyonları + bağımlılık olarak verilen çalıcı; testte sahte çalıcı kullanılır.

import type { SesAdi, SesSecenegi } from '../ses/index.ts';
import { adimSuresi } from './zamanlama.ts';
import type { YolAdimi } from './isikDurumu.ts';

/** Tahtanın ses çalmak için kullandığı fonksiyon (`oyun/src/ses` `oynat`). */
export type SesCalici = (ad: SesAdi, secenek?: SesSecenegi) => void;

export interface SesIstegi {
  ad: SesAdi;
  secenek?: SesSecenegi;
}

/**
 * Parça konunca çalınacak sesler: `fenerKondu` (adim = yeni aydınlanan hücre sayısı) ve ışık akışı
 * boyunca her adım için bir `isik` sesi, ışın başlarken gecikmeyle tek seferde planlanır.
 * Hareket azaltmada (akış anında) yalnızca `fenerKondu`.
 * @param yollar parçanın ışık yolları (adım 0 parçanın kendi hücresi)
 * @param onceAydinlik parça konmadan önce zaten aydınlık olan hücreler
 */
export function konmaSesleri(yollar: readonly YolAdimi[], onceAydinlik: ReadonlySet<number>, hareketAzalt: boolean): SesIstegi[] {
  let yeni = 0;
  let enUzun = 0;
  const adimlar = new Set<number>();
  for (const a of yollar) {
    if (a.aydinlanir && !onceAydinlik.has(a.hucre)) yeni++;
    if (a.adim > enUzun) enUzun = a.adim;
    if (a.adim > 0) adimlar.add(a.adim);
  }
  const l: SesIstegi[] = [{ ad: 'fenerKondu', secenek: { adim: yeni } }];
  if (hareketAzalt) return l;
  const kareMs = adimSuresi(enUzun);
  for (const i of [...adimlar].sort((a, b) => a - b)) {
    l.push({ ad: 'isik', secenek: { adim: i - 1, gecikme: (i * kareMs) / 1000 } });
  }
  return l;
}
