// Sürüm bilgisi (surum.json) şeması, sürüm karşılaştırma ve "Yenilikler" seçimi (Ajan 19). Saf TypeScript.

/** `oyun/public/surum.json` biçimi. */
export interface SurumBilgisi {
  /** MAJOR.MINOR.PATCH */
  surum: string;
  /** YYYY-AA-GG */
  tarih: string;
  /** Dil kodu → oyuncunun fark edeceği yenilik maddeleri. `en` ve `tr` zorunludur. */
  yenilikler: Record<string, string[]>;
}

const SURUM_KALIBI = /^(\d+)\.(\d+)\.(\d+)$/;
const TARIH_KALIBI = /^\d{4}-\d{2}-\d{2}$/;

/** Geçerli bir MAJOR.MINOR.PATCH sürüm metni mi? */
export function surumGecerli(s: unknown): s is string {
  return typeof s === 'string' && SURUM_KALIBI.test(s);
}

/**
 * a < b → negatif, a = b → 0, a > b → pozitif. Geçersiz sürüm en küçük sayılır
 * (null/bozuk "son görülen" her geçerli sürümden eskidir).
 */
export function surumKarsilastir(a: string | null | undefined, b: string | null | undefined): number {
  const pa = typeof a === 'string' ? SURUM_KALIBI.exec(a) : null;
  const pb = typeof b === 'string' ? SURUM_KALIBI.exec(b) : null;
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;
  for (let i = 1; i <= 3; i++) {
    const d = Number(pa[i]) - Number(pb[i]);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** surum.json içeriğini denetler; boş dizi = geçerli. */
export function surumBilgisiDenetle(x: unknown): string[] {
  const h: string[] = [];
  if (!x || typeof x !== 'object' || Array.isArray(x)) return ['nesne değil'];
  const o = x as Record<string, unknown>;
  if (!surumGecerli(o.surum)) h.push('surum MAJOR.MINOR.PATCH değil');
  if (typeof o.tarih !== 'string' || !TARIH_KALIBI.test(o.tarih)) h.push('tarih YYYY-AA-GG değil');
  const y = o.yenilikler;
  if (!y || typeof y !== 'object' || Array.isArray(y)) h.push('yenilikler nesne değil');
  else {
    for (const dil of ['tr', 'en']) if (!(dil in y)) h.push(`yenilikler.${dil} yok`);
    for (const [dil, maddeler] of Object.entries(y)) {
      if (!Array.isArray(maddeler) || maddeler.length === 0 || !maddeler.every((m) => typeof m === 'string' && m.trim() !== ''))
        h.push(`yenilikler.${dil} boş olmayan metin dizisi değil`);
    }
  }
  return h;
}

/** Arayüzün "Yenilikler" penceresinde göstereceği veri. Pencere başlığı ve düğmeler dil dosyasından gelir. */
export interface Yenilikler {
  surum: string;
  tarih: string;
  maddeler: string[];
}

/**
 * Bu derlemenin yeniliklerini gösterme zamanı mı? `sonGoruldu` kayıttaki `sonSurumGoruldu` alanıdır.
 * - `sonGoruldu` null → ilk kurulum: pencere açılmaz (arayüz yine de `sonSurumGoruldu`'yu bu sürüme yazar).
 * - `sonGoruldu` < bu sürüm → maddeler istenen dilde, yoksa İngilizce.
 */
export function yeniliklerSec(bilgi: SurumBilgisi, sonGoruldu: string | null, dil: string): Yenilikler | null {
  if (sonGoruldu === null) return null;
  if (surumKarsilastir(sonGoruldu, bilgi.surum) >= 0) return null;
  const maddeler = bilgi.yenilikler[dil] ?? bilgi.yenilikler.en ?? [];
  if (maddeler.length === 0) return null;
  return { surum: bilgi.surum, tarih: bilgi.tarih, maddeler: [...maddeler] };
}
