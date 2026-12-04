// Tohumlu, hızlı, platform bağımsız rastgele sayı üreteci (mulberry32). Yalnızca 32 bit tamsayı işlemleri.

export interface Rastgele {
  /** [0, 1) aralığında sayı. */
  sayi(): number;
  /** [0, n) aralığında tamsayı. */
  tam(n: number): number;
  /** [a, b] aralığında tamsayı. */
  aralik(a: number, b: number): number;
  /** Diziyi yerinde karıştırır (Fisher–Yates) ve döndürür. */
  karistir<T>(dizi: T[]): T[];
  /** Ham 32 bit işaretsiz tamsayı. */
  ham(): number;
}

/** Tohumdan üreteç kurar. Aynı tohum her platformda aynı diziyi verir. */
export function rastgeleKur(tohum: number): Rastgele {
  let a = tohum >>> 0;
  const ham = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const sayi = (): number => ham() / 4294967296;
  const tam = (n: number): number => Math.floor(sayi() * n);
  return {
    ham,
    sayi,
    tam,
    aralik: (x, y) => x + tam(y - x + 1),
    karistir<T>(dizi: T[]): T[] {
      for (let i = dizi.length - 1; i > 0; i--) {
        const j = tam(i + 1);
        const t = dizi[i]!;
        dizi[i] = dizi[j]!;
        dizi[j] = t;
      }
      return dizi;
    },
  };
}

/** Bir tohum ve sıra numarasından bağımsız alt tohum türetir (karıştırma işlevi). */
export function altTohum(tohum: number, i: number): number {
  let h = (Math.imul(tohum >>> 0, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
