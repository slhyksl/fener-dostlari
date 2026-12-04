// Kısıt modeli: seçenekler, çakışmalar, kapsama (≥1) ve sayı (=n) kısıtları, baykuş yasakları.
import { aydinlatilanlar } from './isik.ts';
import {
  BAYKUS, CICEK, PARCA_RENK, SAYI, aydinlanmali, parcaKonur,
  type ParcaTuru, type Tahta,
} from './model.ts';

/**
 * Genel kısıt: `secenekler` içinden açık olanların sayısı [min, max] aralığında olmalı.
 * - kapsama: aydınlanması gereken hücre (min 1, max sonsuz). Renkli çiçekte yalnızca kendi rengi.
 * - sayi: sayılı kütüğün dört komşusu (min = max = n).
 */
export interface Kisit {
  tur: 'kapsama' | 'sayi';
  /** Kısıtın ait olduğu hücre (aydınlanacak hücre ya da kütük). */
  hucre: number;
  min: number;
  max: number;
  secenekler: Int32Array;
}

export interface KisitModeli {
  tahta: Tahta;
  /** Seçenek sayısı. */
  m: number;
  /** Seçeneğin hücresi. */
  secHucre: Int32Array;
  /** Seçeneğin parça türü. */
  secTur: ParcaTuru[];
  /** Seçenek açılırsa aydınlanan hücreler. */
  isik: Int32Array[];
  /** Seçenekle birlikte açık olamayan seçenekler (aynı hücre ya da birbirini gören aynı grup). */
  cakisma: Int32Array[];
  kisitlar: Kisit[];
  /** Seçeneğin geçtiği kısıtların indeksleri. */
  secKisit: Int32Array[];
  /** Baştan kapalı seçenek (baykuşu aydınlatıyor). */
  yasak: Uint8Array;
  /** Yasak nedeni olan baykuş hücresi, yoksa -1. */
  yasakBaykus: Int32Array;
  /** Hücredeki seçenekler. */
  hucreSecenek: Int32Array[];
  /** Verilen (baştan açık, kaldırılamaz) seçenekler. */
  verilen: Int32Array;
}

/** İki parça türü aynı çakışma grubunda mı? Renksiz parça herkesle; renkli yalnızca kendi rengiyle. */
export function ayniGrup(a: ParcaTuru, b: ParcaTuru): boolean {
  const ra = PARCA_RENK[a];
  const rb = PARCA_RENK[b];
  return ra === 0 || rb === 0 || ra === rb;
}

/** Tahtadan kısıt modelini kurar. */
export function kisitModeliKur(t: Tahta): KisitModeli {
  const secHucre: number[] = [];
  const secTur: ParcaTuru[] = [];
  const hucreSecenekL: number[][] = Array.from({ length: t.n }, () => []);
  for (let i = 0; i < t.n; i++) {
    if (!parcaKonur(t, i)) continue;
    for (const p of t.parcalar) {
      hucreSecenekL[i]!.push(secHucre.length);
      secHucre.push(i);
      secTur.push(p);
    }
  }
  const m = secHucre.length;
  const isik: Int32Array[] = new Array(m);
  const yasak = new Uint8Array(m);
  const yasakBaykus = new Int32Array(m).fill(-1);
  // hücre -> onu aydınlatan seçenekler
  const aydinlatanL: number[][] = Array.from({ length: t.n }, () => []);
  for (let s = 0; s < m; s++) {
    const l = aydinlatilanlar(t, secHucre[s]!, secTur[s]!);
    isik[s] = l;
    for (const h of l) {
      aydinlatanL[h]!.push(s);
      if (t.tur[h] === BAYKUS && !yasak[s]) {
        yasak[s] = 1;
        yasakBaykus[s] = h;
      }
    }
  }
  // çakışmalar
  const cakismaL: number[][] = Array.from({ length: m }, () => []);
  const damga = new Int32Array(m).fill(-1);
  for (let a = 0; a < m; a++) {
    damga[a] = a;
    const ekle = (b: number): void => {
      if (damga[b] === a) return;
      damga[b] = a;
      cakismaL[a]!.push(b);
    };
    for (const b of hucreSecenekL[secHucre[a]!]!) ekle(b);
    // a'nın aydınlattığı hücredeki seçenekler
    for (const h of isik[a]!) {
      for (const b of hucreSecenekL[h]!) if (ayniGrup(secTur[a]!, secTur[b]!)) ekle(b);
    }
    // a'nın hücresini aydınlatan seçenekler (tek yön çit ve aynalar yüzünden simetrik olmayabilir)
    for (const b of aydinlatanL[secHucre[a]!]!) if (ayniGrup(secTur[a]!, secTur[b]!)) ekle(b);
  }
  for (let a = 0; a < m; a++) cakismaL[a]!.sort((x, y) => x - y);

  const kisitlar: Kisit[] = [];
  for (let h = 0; h < t.n; h++) {
    if (aydinlanmali(t, h)) {
      let l = aydinlatanL[h]!;
      if (t.tur[h] === CICEK) l = l.filter((s) => PARCA_RENK[secTur[s]!] === t.cicekRenk[h]);
      kisitlar.push({ tur: 'kapsama', hucre: h, min: 1, max: 1 << 20, secenekler: Int32Array.from(l) });
    } else if (t.tur[h] === SAYI) {
      const l: number[] = [];
      const r = (h / t.g) | 0;
      const c = h % t.g;
      if (r > 0) l.push(...hucreSecenekL[h - t.g]!);
      if (c < t.g - 1) l.push(...hucreSecenekL[h + 1]!);
      if (r < t.y - 1) l.push(...hucreSecenekL[h + t.g]!);
      if (c > 0) l.push(...hucreSecenekL[h - 1]!);
      const n = t.sayi[h]!;
      kisitlar.push({ tur: 'sayi', hucre: h, min: n, max: n, secenekler: Int32Array.from(l.sort((a, b) => a - b)) });
    }
  }
  const secKisitL: number[][] = Array.from({ length: m }, () => []);
  kisitlar.forEach((k, ki) => {
    for (const s of k.secenekler) secKisitL[s]!.push(ki);
  });
  return {
    tahta: t,
    m,
    secHucre: Int32Array.from(secHucre),
    secTur,
    isik,
    cakisma: cakismaL.map((l) => Int32Array.from(l)),
    kisitlar,
    secKisit: secKisitL.map((l) => Int32Array.from(l)),
    yasak,
    yasakBaykus,
    hucreSecenek: hucreSecenekL.map((l) => Int32Array.from(l)),
    verilen: Int32Array.from(
      t.verilen.map((v) => {
        const s = hucreSecenekL[v.hucre]!.find((x) => secTur[x] === v.tur);
        if (s === undefined) throw new Error(`verilen parça için seçenek yok (${v.hucre})`);
        return s;
      }),
    ),
  };
}

/** (hücre, tür) seçeneğinin indeksi; yoksa -1. */
export function secenekBul(km: KisitModeli, hucre: number, tur: ParcaTuru): number {
  const l = km.hucreSecenek[hucre];
  if (!l) return -1;
  for (const s of l) if (km.secTur[s] === tur) return s;
  return -1;
}
