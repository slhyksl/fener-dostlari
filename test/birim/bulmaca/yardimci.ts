// Testler için küçük yardımcılar.
import { kisitModeliKur, type KisitModeli } from '../../../bulmaca/kisit.ts';
import { seviyeAyristir, type Tahta } from '../../../bulmaca/model.ts';

export function tahtaKur(tahta: string[], ek: { mumlar?: boolean; renkli?: boolean } = {}): Tahta {
  return seviyeAyristir({ g: tahta[0]!.length, y: tahta.length, tahta, ...ek });
}

export function modelKur(tahta: string[], ek: { mumlar?: boolean; renkli?: boolean } = {}): KisitModeli {
  return kisitModeliKur(tahtaKur(tahta, ek));
}

/** "r,c" listesi, sıralı. */
export function rc(t: Tahta, hucreler: Iterable<number>): string[] {
  return Array.from(hucreler, (h) => `${Math.floor(h / t.g)},${h % t.g}`).sort();
}
