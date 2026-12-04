// Oyuncu ayarlarının CSS karşılığı (Ajan 17). Ayarların kendisi kayıttadır (KayitV1.ayarlar).
// Ayar ekranı K4'te gelir; şimdilik menüde hareket azaltma var, sol el ve yazı boyutu için
// CSS değişkenleri hazır: `--yazi-olcek`, `--el-yonu`, kök sınıflar `sol-el`, `hareket-azalt`.

import { YAZI_OLCEK_EN_AZ, YAZI_OLCEK_EN_COK, type AyarlarV1 } from '../kayit/index.ts';

export type GorunumAyarlari = Pick<AyarlarV1, 'hareketAzalt' | 'solEl' | 'yaziOlcek'>;

/** Ayarların CSS karşılığı: kök öğeye sınıflar ve değişkenler. */
export function cssKarsiligi(a: GorunumAyarlari): { siniflar: Record<string, boolean>; degiskenler: Record<string, string> } {
  const olcek = Number.isFinite(a.yaziOlcek) ? Math.min(YAZI_OLCEK_EN_COK, Math.max(YAZI_OLCEK_EN_AZ, a.yaziOlcek)) : 1;
  return {
    siniflar: { 'sol-el': a.solEl, 'hareket-azalt': a.hareketAzalt },
    degiskenler: { '--yazi-olcek': String(olcek), '--el-yonu': a.solEl ? 'row-reverse' : 'row' },
  };
}

/** CSS karşılığını belgeye uygular. */
export function ayarlariUygula(a: GorunumAyarlari, kok: HTMLElement = document.documentElement): void {
  const c = cssKarsiligi(a);
  for (const [s, v] of Object.entries(c.siniflar)) kok.classList.toggle(s, v);
  for (const [k, v] of Object.entries(c.degiskenler)) kok.style.setProperty(k, v);
}

// ---- K1 geçici (V0) biçimi: oyun artık bunu yazmaz; Ajan 16'nın geçiş testi biçimi buradan kanıtlar.

/** K1'in geçici localStorage ayar anahtarı (V0). */
export const AYAR_ANAHTARI = 'fener-dostlari.ayarlar';

/** V0 biçiminde yazar: `{surum: 1, hareketAzalt, solEl, yaziOlcek}`. Yalnızca geçiş testleri için. */
export function ayarlarKaydet(d: { setItem(k: string, v: string): void }, a: GorunumAyarlari & { surum?: number }): boolean {
  try {
    d.setItem(AYAR_ANAHTARI, JSON.stringify({ surum: 1, hareketAzalt: a.hareketAzalt, solEl: a.solEl, yaziOlcek: a.yaziOlcek }));
    return true;
  } catch {
    return false;
  }
}
