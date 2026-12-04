// Tahta modeli ve seviye ayrıştırma (tasarim/seviyeler/SEMA.md). Saf TypeScript.

/** Hücre türü kodları (Int8Array içinde tutulur). */
export const BOS = 0;
export const ENGEL = 1;
export const SAYI = 2;
export const SU = 3;
export const BAYKUS = 4;
export const AYNA_EGIK = 5; // '/'
export const AYNA_TERS = 6; // '\'
export const CIT = 7;
export const KOVUK = 8;
export const CICEK = 9;

/** Yönler: 0 yukarı, 1 sağ, 2 aşağı, 3 sol. */
export const YUKARI = 0;
export const SAG = 1;
export const ASAGI = 2;
export const SOL = 3;
export const DY: readonly number[] = [-1, 0, 1, 0];
export const DX: readonly number[] = [0, 1, 0, -1];

/** Parça türleri. Sıra sabittir; indeksleri kısıt modelinde kullanılır. */
export type ParcaTuru = 'fener' | 'mum' | 'fenerA' | 'fenerB';
export const PARCA_TURLERI: readonly ParcaTuru[] = ['fener', 'mum', 'fenerA', 'fenerB'];
/** Çözüm dizisindeki karakter (SEMA: F, m, A, B). */
export const PARCA_KARAKTER: Record<ParcaTuru, string> = { fener: 'F', mum: 'm', fenerA: 'A', fenerB: 'B' };
/** Parçanın rengi: 0 renksiz, 1 A, 2 B. */
export const PARCA_RENK: Record<ParcaTuru, number> = { fener: 0, mum: 0, fenerA: 1, fenerB: 2 };
/** Parçanın menzili (adım). Sonsuz için büyük sayı. */
export const PARCA_MENZIL: Record<ParcaTuru, number> = { fener: 1 << 20, mum: 2, fenerA: 1 << 20, fenerB: 1 << 20 };

/** Şemadaki seviye kaydı. */
export interface Seviye {
  id: string;
  tohum: number;
  g: number;
  y: number;
  tahta: string[];
  kademe: number;
  teknikler: Record<string, number>;
  cozum: string;
  /** D5+: minik mum kullanılabilir. */
  mumlar?: boolean;
  /** D8: renkli fenerler (fenerA/fenerB) kullanılır. */
  renkli?: boolean;
  /** Öğretici: başta yerinde duran, kaldırılamayan parçalar (`cozum` biçiminde). Çözücüde baştan açık. */
  verilen?: string;
}

/** Ayrıştırılmış tahta. Bütün diziler hücre indeksiyle (satır * g + sütun). */
export interface Tahta {
  g: number;
  y: number;
  n: number;
  tur: Int8Array;
  /** Sayılı kütüğün sayısı, yoksa -1. */
  sayi: Int8Array;
  /** Tek yön çitin ok yönü, yoksa -1. */
  citYon: Int8Array;
  /** Kovuğun eşinin indeksi, yoksa -1. */
  kovukEs: Int32Array;
  /** Kovuk harfi (a–h), yoksa ''. Yalnızca çizim ve kanonik imza için. */
  kovukHarf: string[];
  /** Renkli çiçeğin rengi: 1 A, 2 B, yoksa 0. */
  cicekRenk: Int8Array;
  /** Bu seviyede kullanılabilen parça türleri. */
  parcalar: ParcaTuru[];
  /** Verilen (baştan konmuş, kaldırılamaz) parçalar; yoksa boş. */
  verilen: { hucre: number; tur: ParcaTuru }[];
}

const CIT_KARAKTER: Record<string, number> = { '^': YUKARI, '>': SAG, v: ASAGI, '<': SOL };

/** Bir karakter geçerli bir hücre karakteri mi? */
export function gecerliKarakter(c: string): boolean {
  return /^[.#0-4~o/\\><^va-hAB]$/.test(c);
}

/** Seviyeyi (ya da yalnızca tahta satırlarını) tahta modeline çevirir. Hatalı girdide istisna atar. */
export function seviyeAyristir(seviye: Pick<Seviye, 'g' | 'y' | 'tahta' | 'mumlar' | 'renkli' | 'verilen'>): Tahta {
  const { g, y, tahta } = seviye;
  if (!Number.isInteger(g) || !Number.isInteger(y) || g < 1 || y < 1) throw new Error('geçersiz boyut');
  if (tahta.length !== y) throw new Error(`tahta ${y} satır olmalı, ${tahta.length} var`);
  const n = g * y;
  const tur = new Int8Array(n);
  const sayi = new Int8Array(n).fill(-1);
  const citYon = new Int8Array(n).fill(-1);
  const kovukEs = new Int32Array(n).fill(-1);
  const kovukHarf: string[] = new Array<string>(n).fill('');
  const cicekRenk = new Int8Array(n);
  const kovuklar = new Map<string, number[]>();
  for (let r = 0; r < y; r++) {
    const satir = tahta[r]!;
    if (satir.length !== g) throw new Error(`satır ${r} ${g} karakter olmalı`);
    for (let c = 0; c < g; c++) {
      const ch = satir[c]!;
      const i = r * g + c;
      if (ch === '.') tur[i] = BOS;
      else if (ch === '#') tur[i] = ENGEL;
      else if (ch >= '0' && ch <= '4') {
        tur[i] = SAYI;
        sayi[i] = ch.charCodeAt(0) - 48;
      } else if (ch === '~') tur[i] = SU;
      else if (ch === 'o') tur[i] = BAYKUS;
      else if (ch === '/') tur[i] = AYNA_EGIK;
      else if (ch === '\\') tur[i] = AYNA_TERS;
      else if (ch in CIT_KARAKTER) {
        tur[i] = CIT;
        citYon[i] = CIT_KARAKTER[ch]!;
      } else if (ch >= 'a' && ch <= 'h') {
        tur[i] = KOVUK;
        kovukHarf[i] = ch;
        const l = kovuklar.get(ch) ?? [];
        l.push(i);
        kovuklar.set(ch, l);
      } else if (ch === 'A' || ch === 'B') {
        tur[i] = CICEK;
        cicekRenk[i] = ch === 'A' ? 1 : 2;
      } else throw new Error(`geçersiz hücre karakteri '${ch}' (${r},${c})`);
    }
  }
  for (const [harf, l] of kovuklar) {
    if (l.length !== 2) throw new Error(`kovuk '${harf}' tam iki kez olmalı`);
    kovukEs[l[0]!] = l[1]!;
    kovukEs[l[1]!] = l[0]!;
  }
  const parcalar: ParcaTuru[] = seviye.renkli ? ['fenerA', 'fenerB'] : ['fener'];
  if (seviye.mumlar) parcalar.push('mum');
  let verilen: { hucre: number; tur: ParcaTuru }[] = [];
  if (seviye.verilen !== undefined) {
    if (typeof seviye.verilen !== 'string' || seviye.verilen.length !== n) throw new Error('verilen uzunluğu g×y olmalı');
    verilen = cozumuAyristir(seviye.verilen);
    for (const v of verilen) {
      if (tur[v.hucre] !== BOS) throw new Error(`verilen parça boş çimende değil (${v.hucre})`);
      if (!parcalar.includes(v.tur)) throw new Error(`verilen parça türü bu seviyede yok (${v.tur})`);
    }
  }
  return { g, y, n, tur, sayi, citYon, kovukEs, kovukHarf, cicekRenk, parcalar, verilen };
}

/** Hücreye parça konabilir mi? (yalnızca boş çimen) */
export function parcaKonur(t: Tahta, i: number): boolean {
  return t.tur[i] === BOS;
}

/** Hücre aydınlanmalı mı? (boş, su, çiçek) */
export function aydinlanmali(t: Tahta, i: number): boolean {
  const k = t.tur[i];
  return k === BOS || k === SU || k === CICEK;
}

/** Işık bu hücrede durur mu (hücreye hiç girmeden)? engel ve sayılı kütük. */
export function isikDurdurur(t: Tahta, i: number): boolean {
  const k = t.tur[i];
  return k === ENGEL || k === SAYI;
}

/** Çözüm dizisini (SEMA `cozum`) {hucre, tur} listesine çevirir. */
export function cozumuAyristir(cozum: string): { hucre: number; tur: ParcaTuru }[] {
  const l: { hucre: number; tur: ParcaTuru }[] = [];
  for (let i = 0; i < cozum.length; i++) {
    const ch = cozum[i]!;
    if (ch === '.') continue;
    const tur = PARCA_TURLERI.find((p) => PARCA_KARAKTER[p] === ch);
    if (!tur) throw new Error(`geçersiz çözüm karakteri '${ch}'`);
    l.push({ hucre: i, tur });
  }
  return l;
}

/** {hucre, tur} listesinden çözüm dizisi üretir. */
export function cozumDizisi(n: number, parcalar: readonly { hucre: number; tur: ParcaTuru }[]): string {
  const a = new Array<string>(n).fill('.');
  for (const p of parcalar) a[p.hucre] = PARCA_KARAKTER[p.tur];
  return a.join('');
}
