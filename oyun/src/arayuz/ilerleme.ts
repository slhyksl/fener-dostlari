// Yolculuk ilerlemesinin arayüz görünümü (Ajan 17). Kalıcı kayıt Ajan 16'nın KayitYoneticisi'ndedir
// (oyun/src/kayit); burada yalnızca o kayıttan türetilen saf yardımcılar var.

import type { Kayit } from '../kayit/index.ts';

export interface SeviyeKaydi {
  /** En iyi yıldız (1–3). */
  yildiz: 1 | 2 | 3;
}

export interface Ilerleme {
  /** Seviye kimliği → kayıt (yalnızca çözülmüş seviyeler). */
  seviyeler: Record<string, SeviyeKaydi>;
  /** En son açılan seviyenin kimliği. */
  son: string | null;
}

/** Boş ilerleme. */
export function bosIlerleme(): Ilerleme {
  return { seviyeler: {}, son: null };
}

/** Kayıttan arayüz ilerlemesi: çözülmüş seviyeler (yıldız en az 1 sayılır). */
export function kayittanIlerleme(k: Pick<Kayit, 'ilerleme' | 'sonSeviye'>): Ilerleme {
  const il = bosIlerleme();
  for (const [id, s] of Object.entries(k.ilerleme)) {
    if (!s || !(s.cozuldu || s.yildiz > 0)) continue;
    il.seviyeler[id] = { yildiz: Math.min(3, Math.max(1, Math.round(s.yildiz))) as 1 | 2 | 3 };
  }
  il.son = k.sonSeviye;
  return il;
}

/** Sıradaki (index) seviye açık mı: ilki her zaman; diğerleri bir öncekisi çözülmüşse. */
export function seviyeAcikMi(il: Ilerleme, kimlikler: readonly string[], i: number): boolean {
  if (i <= 0) return true;
  if (i >= kimlikler.length) return false;
  return il.seviyeler[kimlikler[i - 1]!] !== undefined;
}

/** Açılışta oynanacak seviye: çözülmemiş ilk seviye; hepsi çözülmüşse sonuncu. */
export function baslangicSeviyesi(il: Ilerleme, kimlikler: readonly string[]): number {
  for (let i = 0; i < kimlikler.length; i++) if (!il.seviyeler[kimlikler[i]!]) return i;
  return Math.max(0, kimlikler.length - 1);
}

/**
 * Açılış seviyesi: son açılan seviye hâlâ açık ve çözülmemişse (ya da yarıda kalmış oturumu varsa) o,
 * değilse çözülmemiş ilk seviye. İlk açılışta 0 (Dünya 1 Seviye 1).
 */
export function acilisSeviyesi(il: Ilerleme, kimlikler: readonly string[], surenOturumId: string | null = null): number {
  const sure = surenOturumId ? kimlikler.indexOf(surenOturumId) : -1;
  if (sure >= 0 && seviyeAcikMi(il, kimlikler, sure)) return sure;
  const son = il.son ? kimlikler.indexOf(il.son) : -1;
  if (son >= 0 && seviyeAcikMi(il, kimlikler, son) && !il.seviyeler[il.son!]) return son;
  return baslangicSeviyesi(il, kimlikler);
}

// ---- K1 geçici (V0) biçimi: oyun artık bunu yazmaz; Ajan 16'nın geçiş testi biçimi buradan kanıtlar.

/** K1'in geçici localStorage ilerleme anahtarı (V0). */
export const ILERLEME_ANAHTARI = 'fener-dostlari.ilerleme';

/** Yıldızı ekler; daha önce daha çok yıldız varsa korunur (ilerleme asla azalmaz). */
export function yildizKaydet(il: Ilerleme, id: string, yildiz: 1 | 2 | 3): Ilerleme {
  const once = il.seviyeler[id]?.yildiz ?? 0;
  const yeni = Math.max(once, yildiz) as 1 | 2 | 3;
  return { ...il, seviyeler: { ...il.seviyeler, [id]: { yildiz: yeni } } };
}

/** V0 biçiminde yazar: `{surum: 1, seviyeler: {id: {yildiz}}, son}`. Yalnızca geçiş testleri için. */
export function ilerlemeKaydet(d: { setItem(k: string, v: string): void }, il: Ilerleme): boolean {
  try {
    d.setItem(ILERLEME_ANAHTARI, JSON.stringify({ surum: 1, seviyeler: il.seviyeler, son: il.son }));
    return true;
  } catch {
    return false;
  }
}
