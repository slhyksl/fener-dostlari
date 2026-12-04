// Ödüllü reklam ve satın alma ödülleri (Ajan 15): seviye sonu ×2, günlük hediye, ipucu ekleme.
// Kurallar: tasarim/ekonomi/ekonomi.md §2, §7. Sayılar ekonomi.json'dan; burada kopya yok. Saf mantık, DOM yok.
// Reklamın günlük sınırları (×2 günde 5, hediye ekstrası günde 1) gelir katmanındadır (gelir/ayar.ts); meta yalnızca
// ödülün miktarını ve "aynı bitişte / aynı günde bir kez" kuralını tutar. Kumar benzeri hiçbir şey yok: hediye sabittir.

import type { GunlukHak, Kayit } from '../kayit/index.ts';
import { EKONOMI } from './ekonomi.ts';

/** UTC takvim günü (YYYYAAGG): günlük hediye bütün dünyada aynı anda yenilenir. */
export function gunNoUtc(tarih: Date): number {
  return tarih.getUTCFullYear() * 10000 + (tarih.getUTCMonth() + 1) * 100 + tarih.getUTCDate();
}

/** Seviye sonu ×2'nin eklediği ışık: yalnızca seviyenin kendi kazancı (seri çarpanı dahil; dünya/albüm ekleri hariç). */
export function ikiKatEki(isikSeviye: number): number {
  const n = Math.max(0, Math.floor(isikSeviye));
  return n * (EKONOMI.kazanc.seviyeSonuReklamCarpani - 1);
}

/** Satın alınan ya da ödül ipucunu stoğa ekler (yerinde). Pozitif tam sayı değilse hiçbir şey yapmaz; eklenen sayıyı döner. */
export function ipucuEkle(k: Kayit, n: number): number {
  if (!Number.isInteger(n) || n <= 0) return 0;
  k.ekonomi.ipucu += n;
  return n;
}

// ---------------------------------------------------------------- günlük hediye

/**
 * Günlük hediye hakları `kayit.gunlukHaklar.gunlukHediye` ve `.gunlukHediyeReklam` içinde (`gun`: UTC gunNoUtc).
 * Kayıt şeması bu alanları henüz varsayılanla doldurmuyor (Ajan 16'ya istek): yoksa "hiç alınmadı" sayılır.
 * `kayitTamamla` bilinmeyen alanlara dokunmadığından eski ve yeni kayıtta değer korunur.
 */
type HediyeHaklari = Kayit['gunlukHaklar'] & { gunlukHediye?: GunlukHak; gunlukHediyeReklam?: GunlukHak };
type HediyeAdi = 'gunlukHediye' | 'gunlukHediyeReklam';

function hak(k: Kayit, ad: HediyeAdi): GunlukHak {
  const h = k.gunlukHaklar as HediyeHaklari;
  const v = h[ad];
  if (v && (v.gun === null || typeof v.gun === 'number') && typeof v.sayi === 'number') return v;
  const yeni: GunlukHak = { gun: null, sayi: 0 };
  h[ad] = yeni;
  return yeni;
}

const bugunAlindi = (k: Kayit, ad: HediyeAdi, gun: number): boolean => {
  const h = (k.gunlukHaklar as HediyeHaklari)[ad];
  return !!h && h.gun === gun && h.sayi > 0;
};

export interface GunlukHediyeDurumu {
  /** Bedava hediyenin ışığı (sabit, önceden gösterilir). */
  bedava: number;
  /** Reklamla ek hediyenin ışığı (sabit). */
  reklamEk: number;
  /** Bugün bedava hediye alındı mı. */
  bedavaAlindi: boolean;
  /** Bugün reklamla ek hediye alındı mı. */
  reklamEkAlindi: boolean;
}

/** Bugünkü (UTC) günlük hediye durumu. */
export function gunlukHediyeDurumu(k: Kayit, gun: number): GunlukHediyeDurumu {
  return {
    bedava: EKONOMI.kazanc.gunlukHediye,
    reklamEk: EKONOMI.kazanc.gunlukHediyeReklamEk,
    bedavaAlindi: bugunAlindi(k, 'gunlukHediye', gun),
    reklamEkAlindi: bugunAlindi(k, 'gunlukHediyeReklam', gun),
  };
}

function hediyeVer(k: Kayit, gun: number, ad: HediyeAdi, isik: number): number {
  if (bugunAlindi(k, ad, gun) || isik <= 0) return 0;
  const h = hak(k, ad);
  h.gun = gun;
  h.sayi = 1;
  k.ekonomi.isik += isik;
  return isik;
}

/** Bedava günlük hediye (günde bir). Verilen ışık; bugün alındıysa 0. */
export function gunlukHediyeAl(k: Kayit, gun: number): number {
  return hediyeVer(k, gun, 'gunlukHediye', EKONOMI.kazanc.gunlukHediye);
}

/** Reklamla ek günlük hediye (günde bir; reklam sınırı gelir katmanında). Verilen ışık; bugün alındıysa 0. */
export function gunlukHediyeReklamEkAl(k: Kayit, gun: number): number {
  return hediyeVer(k, gun, 'gunlukHediyeReklam', EKONOMI.kazanc.gunlukHediyeReklamEk);
}
