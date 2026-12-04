// Yedek dışa/içe aktarma biçimi (Ajan 16): base64(UTF-8 JSON), sürüm alanlı.
import { enYeniyeTasi, GecisHatasi } from './gecis.ts';
import { nesneMi, type Kayit } from './sema.ts';

/** Yedek zarfının tür imi. */
export const YEDEK_TURU = 'fener-dostlari-yedek';
/** Yedek zarfının biçim sürümü (kayıt şeması sürümünden ayrı). */
export const YEDEK_BICIM = 1;

function base64Kodla(metin: string): string {
  const b = new TextEncoder().encode(metin);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

function base64Coz(metin: string): string {
  const s = atob(metin.replace(/\s+/g, ''));
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(b);
}

/** Kaydı paylaşılabilir yedek metnine çevirir. */
export function kayittanYedek(kayit: Kayit, simdi: Date = new Date()): string {
  const zarf = { tur: YEDEK_TURU, bicim: YEDEK_BICIM, surum: kayit.surum, zaman: simdi.toISOString(), kayit };
  return base64Kodla(JSON.stringify(zarf));
}

/**
 * Yedek metnini çözer, kaydı en yeni sürüme taşır ve doğrular.
 * Geçersizse `GecisHatasi` atar (`kod`: bicim | surum | dogrulama); arayüz kodu `t()` ile metne çevirir.
 */
export function yedektenKayit(metin: string, simdi: Date = new Date()): Kayit {
  let zarf: unknown;
  try {
    zarf = JSON.parse(base64Coz(metin.trim()));
  } catch {
    throw new GecisHatasi('bicim', 'Yedek metni çözülemedi');
  }
  if (!nesneMi(zarf) || zarf.tur !== YEDEK_TURU || !nesneMi(zarf.kayit)) throw new GecisHatasi('bicim', 'Yedek zarfı tanınmadı');
  return enYeniyeTasi(zarf.kayit, simdi);
}
