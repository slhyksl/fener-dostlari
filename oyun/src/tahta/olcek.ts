// Tahta ölçeği ve dokunuş → hücre eşlemesi (Ajan 13). Saf TypeScript, DOM yok.

/** Cihaz piksel oranının üst sınırı (pil ve bellek; oyun/MIMARI.md). */
export const EN_FAZLA_DPR = 2;
/** Dokunma alanı hedefi (CSS px, şartname 2.2). */
export const DOKUNMA_HEDEFI = 44;
/** Büyük tahtalarda (10×10) kabul edilen en küçük kare (CSS px). */
export const EN_KUCUK_KARE = 32;

/** Tahtanın kap içindeki yerleşimi (hepsi CSS px). */
export interface Olcek {
  /** Bir karenin kenarı. */
  kare: number;
  /** Kareler arası boşluk. */
  bosluk: number;
  /** Tahtanın sol üst köşesi (kabın içinde). */
  x: number;
  y: number;
  /** Tahtanın toplam genişliği ve yüksekliği. */
  genislik: number;
  yukseklik: number;
  g: number;
  ys: number;
}

/** Cihaz piksel oranını [1, 2] aralığına sınırlar. */
export function dprSinirla(dpr: number | undefined): number {
  if (!dpr || !Number.isFinite(dpr) || dpr < 1) return 1;
  return Math.min(EN_FAZLA_DPR, dpr);
}

/**
 * `kapG × kapY` alanına `g × y` kareli tahtayı ortalayarak sığdırır.
 * Kenar payı kare boyunun %4'ü kadar boşluk bırakır; kareler tam piksele yuvarlanır (bulanıklık olmaz).
 */
export function tahtaOlcegi(kapG: number, kapY: number, g: number, y: number, kenarPay = 8): Olcek {
  const alanG = Math.max(0, kapG - kenarPay * 2);
  const alanY = Math.max(0, kapY - kenarPay * 2);
  // adım = kare + boşluk; boşluk = kare * 0.06
  const adim = Math.max(1, Math.min(alanG / g, alanY / y));
  const bosluk = Math.max(1, Math.round(adim * 0.06));
  const kare = Math.max(1, Math.floor(adim - bosluk));
  const genislik = g * kare + (g - 1) * bosluk;
  const yukseklik = y * kare + (y - 1) * bosluk;
  return {
    kare,
    bosluk,
    x: Math.round((kapG - genislik) / 2),
    y: Math.round((kapY - yukseklik) / 2),
    genislik,
    yukseklik,
    g,
    ys: y,
  };
}

/** Hücrenin sol üst köşesi (CSS px, kap içinde). */
export function hucreKosesi(o: Olcek, hucre: number): { x: number; y: number } {
  const c = hucre % o.g;
  const r = (hucre / o.g) | 0;
  return { x: o.x + c * (o.kare + o.bosluk), y: o.y + r * (o.kare + o.bosluk) };
}

/** Hücrenin merkezi (CSS px, kap içinde). */
export function hucreMerkezi(o: Olcek, hucre: number): { x: number; y: number } {
  const k = hucreKosesi(o, hucre);
  return { x: k.x + o.kare / 2, y: k.y + o.kare / 2 };
}

/**
 * Kap içindeki bir noktayı hücreye eşler. Kareler arası boşluklar ve tahtanın dış kenarı
 * (yarım kare paya kadar) en yakın kareye gider; daha uzaktaki dokunuş -1 döner.
 */
export function noktadanHucre(o: Olcek, px: number, py: number): number {
  const adim = o.kare + o.bosluk;
  const pay = Math.max(o.kare / 2, DOKUNMA_HEDEFI / 2);
  if (px < o.x - pay || py < o.y - pay || px > o.x + o.genislik + pay || py > o.y + o.yukseklik + pay) return -1;
  const c = Math.min(o.g - 1, Math.max(0, Math.floor((px - o.x + o.bosluk / 2) / adim)));
  const r = Math.min(o.ys - 1, Math.max(0, Math.floor((py - o.y + o.bosluk / 2) / adim)));
  return r * o.g + c;
}

/** Ölçek dokunma ölçütünü karşılıyor mu: kare ≥ 44 px ya da (büyük tahtalarda) ≥ 32 px. */
export function dokunmaUygun(o: Olcek): boolean {
  return o.kare + o.bosluk >= DOKUNMA_HEDEFI || o.kare >= EN_KUCUK_KARE;
}
