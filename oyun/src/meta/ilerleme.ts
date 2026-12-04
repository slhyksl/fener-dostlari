// Yolculuk ilerlemesi (Ajan 15): seviye açılma, dünya kapısı, yıldız toplamları. Saf mantık.
// Kayıt yalnızca okunur; ışık tanesi hiçbir koşula girmez ("para avantaj sağlamaz").

import type { Kayit } from '../kayit/index.ts';
import { EKONOMI } from './ekonomi.ts';

/** Dünya sayısı (şartname 2.4). */
export const DUNYA_SAYISI = 8;
/** Dünya başına seviye (tasarim/egri/egri.json; testte denetlenir). */
export const DUNYA_SEVIYE = 75;

type Okunan = Pick<Kayit, 'ilerleme'>;

/** `d1-001` biçiminde seviye kimliği. */
export function seviyeKimligi(dunya: number, no: number): string {
  return `d${dunya}-${String(no).padStart(3, '0')}`;
}

/** Kimlikten dünya ve seviye numarası; yolculuk seviyesi değilse null. */
export function kimlikCoz(id: string): { dunya: number; no: number } | null {
  const m = /^d(\d+)-(\d{3,})$/.exec(id);
  if (!m) return null;
  return { dunya: Number(m[1]), no: Number(m[2]) };
}

/** Seviyenin kayıttaki en iyi yıldızı (çözülmüşse en az 1). */
export function seviyeYildizi(k: Okunan, id: string): number {
  const s = k.ilerleme[id];
  if (!s) return 0;
  const y = Math.max(0, Math.min(3, Math.round(s.yildiz || 0)));
  return s.cozuldu || y > 0 ? Math.max(1, y) : 0;
}

/** Seviye çözülmüş mü? */
export function cozulduMu(k: Okunan, dunya: number, no: number): boolean {
  return seviyeYildizi(k, seviyeKimligi(dunya, no)) > 0;
}

/** Bir dünyanın seviyelerinden toplanan yıldız. */
export function dunyaYildizi(k: Okunan, dunya: number): number {
  let t = 0;
  for (const id of Object.keys(k.ilerleme)) {
    const c = kimlikCoz(id);
    if (c && c.dunya === dunya) t += seviyeYildizi(k, id);
  }
  return t;
}

/** Bütün yolculuk yıldızı. */
export function toplamYildiz(k: Okunan): number {
  let t = 0;
  for (const id of Object.keys(k.ilerleme)) if (kimlikCoz(id)) t += seviyeYildizi(k, id);
  return t;
}

/** Bir dünyada çözülen seviye sayısı. */
export function dunyaCozulen(k: Okunan, dunya: number): number {
  let t = 0;
  for (const id of Object.keys(k.ilerleme)) {
    const c = kimlikCoz(id);
    if (c && c.dunya === dunya && seviyeYildizi(k, id) > 0) t++;
  }
  return t;
}

export interface KapiDurumu {
  dunya: number;
  acik: boolean;
  /** Önceki dünyanın son (75.) seviyesi bitti mi? */
  oncekiBitti: boolean;
  /** Şimdiki toplam yıldız. */
  yildiz: number;
  /** Gereken toplam yıldız: (k−1) × kapiBasina. */
  gereken: number;
}

/**
 * Dünya kapısı (ekonomi.md §3): dünya k (k ≥ 2), dünya k−1'in 75. seviyesi bitmiş VE
 * toplam yıldız ≥ (k−1) × kapiBasina ise açılır. Her bitiş ≥ 1★ olduğundan kapı tek başına hiç tıkamaz.
 */
export function kapiDurumu(k: Okunan, dunya: number): KapiDurumu {
  const yildiz = toplamYildiz(k);
  if (dunya <= 1) return { dunya, acik: dunya === 1, oncekiBitti: true, yildiz, gereken: 0 };
  const gereken = (dunya - 1) * EKONOMI.yildiz.dunyaKapisi.kapiBasina;
  const oncekiBitti = dunya <= DUNYA_SAYISI && cozulduMu(k, dunya - 1, DUNYA_SEVIYE) && dunyaAcikMi(k, dunya - 1);
  return { dunya, acik: oncekiBitti && yildiz >= gereken, oncekiBitti, yildiz, gereken };
}

/** Dünya açık mı? */
export function dunyaAcikMi(k: Okunan, dunya: number): boolean {
  if (dunya < 1 || dunya > DUNYA_SAYISI) return false;
  if (dunya === 1) return true;
  return kapiDurumu(k, dunya).acik;
}

/** Seviye açık mı: dünya açık ve (ilk seviye ya da bir öncekisi çözülmüş). Sıralı açılma. */
export function seviyeAcikMi(k: Okunan, dunya: number, no: number): boolean {
  if (no < 1 || no > DUNYA_SEVIYE || !dunyaAcikMi(k, dunya)) return false;
  return no === 1 || cozulduMu(k, dunya, no - 1);
}

/** En son açık dünya. */
export function sonAcikDunya(k: Okunan): number {
  let d = 1;
  while (d < DUNYA_SAYISI && dunyaAcikMi(k, d + 1)) d++;
  return d;
}

/**
 * Oynanacak sıradaki seviye: açık dünyalarda çözülmemiş ilk açık seviye.
 * `mevcut(d)`: o dünyanın pakette olan seviye sayısı (paket henüz üretilmemişse 0).
 * Hiçbiri yoksa (hepsi çözülmüş ya da paket eksik) son çözülebilir seviye; o da yoksa null.
 */
export function siradakiSeviye(k: Okunan, mevcut: (dunya: number) => number): { dunya: number; no: number } | null {
  let son: { dunya: number; no: number } | null = null;
  for (let d = 1; d <= DUNYA_SAYISI; d++) {
    if (!dunyaAcikMi(k, d)) break;
    const n = Math.min(DUNYA_SEVIYE, mevcut(d));
    for (let no = 1; no <= n; no++) {
      if (!seviyeAcikMi(k, d, no)) break;
      if (!cozulduMu(k, d, no)) return { dunya: d, no };
      son = { dunya: d, no };
    }
  }
  return son;
}
