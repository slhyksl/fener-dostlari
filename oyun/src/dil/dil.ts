// Dil katmanı: oyuncunun gördüğü bütün metinler buradan gelir.
// Anahtarlar noktalı ad alanıdır (`oyun.geriAl`). Kaynak dil İngilizcedir.

import trSozluk from './tr.json';
import enSozluk from './en.json';

/** Tek bir metin ya da çoğul biçimleri (Intl.PluralRules kategorileri; `other` zorunlu). */
export type Metin = string | (Partial<Record<Intl.LDMLPluralRule, string>> & { other: string });
/** Bir dilin sözlüğü. `_` ile başlayan anahtarlar meta bilgidir (ör. `_not`), metin değildir. */
export type Sozluk = Record<string, Metin>;
export type DilKodu = 'tr' | 'en';
export type Degiskenler = Record<string, string | number>;

/** Kaynak (son düşme) dili. */
export const KAYNAK_DIL: DilKodu = 'en';

const SOZLUKLER: Record<DilKodu, Sozluk> = {
  tr: trSozluk as Sozluk,
  en: enSozluk as Sozluk,
};

/** Desteklenen dil kodları. */
export const DILLER = Object.keys(SOZLUKLER) as DilKodu[];

/** Tarayıcı dil listesinden varsayılan dili seçer: Türkçe ise tr, değilse en. */
export function varsayilanDil(tercihler?: readonly string[]): DilKodu {
  const liste =
    tercihler ??
    (typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : []);
  const ilk = (liste[0] ?? '').toLowerCase();
  return ilk === 'tr' || ilk.startsWith('tr-') ? 'tr' : 'en';
}

let aktif: DilKodu = varsayilanDil();
const kurallar = new Map<DilKodu, Intl.PluralRules>();

/** Desteklenen bir dil kodu mu. */
export function desteklenir(kod: string): kod is DilKodu {
  return (DILLER as string[]).includes(kod);
}

/** Etkin dili değiştirir; desteklenmeyen kodda false döner ve dil değişmez. */
export function dilSec(kod: string): boolean {
  if (!desteklenir(kod)) return false;
  aktif = kod;
  return true;
}

/** Etkin dil kodu. */
export function aktifDil(): DilKodu {
  return aktif;
}

function cogulKurali(kod: DilKodu): Intl.PluralRules {
  let k = kurallar.get(kod);
  if (!k) {
    k = new Intl.PluralRules(kod);
    kurallar.set(kod, k);
  }
  return k;
}

function bul(kod: DilKodu, anahtar: string): Metin | undefined {
  const s = SOZLUKLER[kod];
  // Yalnızca sözlüğün kendi anahtarları: `constructor`, `toString` gibi prototip adları metin değildir.
  if (anahtar.startsWith('_') || !Object.hasOwn(s, anahtar)) return undefined;
  const m = s[anahtar];
  return typeof m === 'string' || (typeof m === 'object' && m !== null && typeof m.other === 'string') ? m : undefined;
}

/**
 * Anahtarın etkin dildeki metnini verir. Eksikse kaynak dile (en), o da yoksa anahtarın kendisine düşer.
 * `{ad}` yer tutucuları `degiskenler` ile doldurulur; çoğul metinde biçim `degiskenler.sayi` ile seçilir.
 */
export function t(anahtar: string, degiskenler?: Degiskenler): string {
  let kod: DilKodu = aktif;
  let m = bul(kod, anahtar);
  if (m === undefined && kod !== KAYNAK_DIL) {
    kod = KAYNAK_DIL;
    m = bul(kod, anahtar);
  }
  if (m === undefined) return anahtar;
  let metin: string;
  if (typeof m === 'string') {
    metin = m;
  } else {
    const sayi = Number(degiskenler?.sayi ?? 0);
    metin = m[cogulKurali(kod).select(sayi)] ?? m.other;
  }
  return degiskenler ? yerlestir(metin, degiskenler) : metin;
}

/** `{ad}` yer tutucularını doldurur; verilmeyen yer tutucu olduğu gibi kalır. */
export function yerlestir(metin: string, degiskenler: Degiskenler): string {
  return metin.replace(/\{(\w+)\}/g, (tam, ad: string) =>
    Object.prototype.hasOwnProperty.call(degiskenler, ad) ? String(degiskenler[ad]) : tam,
  );
}

/** Test ve denetim araçları için bir dilin sözlüğü (salt okunur kullanın). */
export function sozluk(kod: DilKodu): Readonly<Sozluk> {
  return SOZLUKLER[kod];
}
