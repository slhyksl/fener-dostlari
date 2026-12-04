// Dokunuş hissi zamanlamaları (tasarim/kurallar.md bölüm 7). Saf TypeScript.

/** Işığın kare başına hızı (ms). */
export const ADIM_MS = 35;
/** Bir ışının en uzun akış süresi (ms). */
export const ISIN_EN_UZUN_MS = 300;
/** Karanlıktan aydınlığa ısınma (ms). */
export const ISINMA_MS = 120;
/** Parça belirme (0.6 → 1.1 → 1.0) süresi (ms). */
export const BELIRME_MS = 180;
/** Yanlış hamlede geri sekme süresi (ms). */
export const GERI_SEKME_MS = 250;
/** Dost sevinci süresi (ms). */
export const SEVINC_MS = 400;
/** Dost şaşırma görünümü süresi (ms). */
export const SASKIN_MS = 520;
/** Dost şaşırma titremesi, tek sefer (ms). §7 "dost şaşırma titremesi … 360 ms". */
export const DOST_TITREME_MS = 360;
/** Dost uyku nefesi döngüsü, sürekli (ms). §7 "Dost uyku nefesi (boşta) … 3,2 sn döngü". */
export const DOST_NEFES_MS = 3200;
/** Konamaz hücre titremesi (ms). */
export const TITREME_MS = 220;
/** Uzun basma eşiği (ms). */
export const UZUN_BASMA_MS = 380;
/** Çakışma hattının titrediği süre; sonra kesikli mercan hat durağan kalır (ms). */
export const CAKISMA_TITREME_MS = 1200;

/** Bir ışının adım süresi: `min(35, 300 / uzunluk)`. Hareket azaltmada 0 (anında). */
export function adimSuresi(uzunluk: number, hareketAzalt = false): number {
  if (hareketAzalt) return 0;
  if (uzunluk <= 0) return ADIM_MS;
  return Math.min(ADIM_MS, ISIN_EN_UZUN_MS / uzunluk);
}

/** 0..1 aralığına kırpar. */
export function kirp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** Isınma eğrisi: geçen süreye göre 0..1 (yumuşak çıkış). Süre 0 ise anında 1. */
export function isinma(gecen: number, sure = ISINMA_MS): number {
  if (gecen < 0) return 0;
  if (sure <= 0) return 1;
  const x = kirp01(gecen / sure);
  return 1 - (1 - x) * (1 - x);
}

/** Parça belirme ölçeği: 0.6 → 1.1 → 1.0 (yay benzeri). */
export function belirmeOlcegi(gecen: number, sure = BELIRME_MS): number {
  if (sure <= 0 || gecen >= sure) return 1;
  if (gecen <= 0) return 0.6;
  const x = gecen / sure;
  if (x < 0.6) {
    const a = x / 0.6;
    return 0.6 + 0.5 * (1 - (1 - a) * (1 - a));
  }
  const b = (x - 0.6) / 0.4;
  return 1.1 - 0.1 * b * (2 - b);
}

/** Zıplama yüksekliği (kare oranı): kısa sıkışma, zıplama, yumuşak iniş. */
export function ziplamaYuksekligi(gecen: number, sure = SEVINC_MS): number {
  if (gecen <= 0 || gecen >= sure) return 0;
  const x = gecen / sure;
  return Math.sin(Math.PI * x) * 0.22 * (1 - x * 0.3);
}
