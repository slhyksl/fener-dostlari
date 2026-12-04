/**
 * Saf yardımcılar: nota → frekans, dizi basamağı → MIDI, tohumlu rastgele.
 * DOM ve Web Audio'ya bağımlı değildir; Node'da test edilir.
 */

/** MIDI nota numarasını Hz'e çevirir (A4 = 69 = 440 Hz). */
export function midiHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Dizinin `basamak`ıncı notasını verir; dizinin dışına taşan basamaklar oktav atlar.
 * Örn. majör pentatonik [0,2,4,7,9], kök 60: basamak 5 → 72.
 */
export function diziNotasi(kok: number, dizi: readonly number[], basamak: number): number {
  const n = dizi.length;
  const oktav = Math.floor(basamak / n);
  const i = ((basamak % n) + n) % n;
  return kok + oktav * 12 + dizi[i]!;
}

/** Majör pentatonik (efektlerin ortak dizisi: hiçbir iki nota birbirini kirletmez). */
export const PENTATONIK: readonly number[] = [0, 2, 4, 7, 9];

/** mulberry32: küçük, hızlı, belirlenimci rastgele üreteç. Değer [0,1). */
export function tohumluRastgele(tohum: number): () => number {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** İki sayıdan kararlı bir tohum karıştırır. */
export function tohumKaristir(a: number, b: number): number {
  let h = (a ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (b + 0x7f4a7c15), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** 0..1 ayar düzeyini işitsel olarak doğal bir kazanca çevirir (kare eğri). */
export function duzeyKazanci(duzey: number): number {
  if (!Number.isFinite(duzey)) return 0;
  const d = Math.min(1, Math.max(0, duzey));
  return d * d;
}
