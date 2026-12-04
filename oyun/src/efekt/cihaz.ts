// Cihaz yetenekleri (Ajan 26): düşük güç kipi ve sistemin hareket azaltma tercihi.

/** `navigator` benzeri (test için). */
export interface CihazBilgisi {
  hardwareConcurrency?: number;
  deviceMemory?: number;
}

/** Düşük güçlü cihaz mı: ≤ 4 çekirdek ya da ≤ 2 GB bellek. Bilinmiyorsa false. */
export function dusukGucMu(n: CihazBilgisi | undefined = typeof navigator !== 'undefined' ? (navigator as CihazBilgisi) : undefined): boolean {
  if (!n) return false;
  if (typeof n.deviceMemory === 'number' && n.deviceMemory <= 2) return true;
  if (typeof n.hardwareConcurrency === 'number' && n.hardwareConcurrency > 0 && n.hardwareConcurrency <= 4) return true;
  return false;
}

/** Sistem `prefers-reduced-motion: reduce` tercihi. */
export function sistemHareketAzalt(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
