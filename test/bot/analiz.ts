// Oynanış botu sonuçlarının özeti ve denge bulguları (Ajan 29). Saf fonksiyonlar; testi test/birim/bot/.

import type { OyunSonucu, OyuncuTipi } from './oyuncu.ts';

export type Evre = 'tanit' | 'pekistir' | 'karistir' | 'zirve' | 'nefes';

/** Orta oyuncu için hedef süre aralıkları (sn), tasarim/egri/genel.md bölüm 7. */
export const HEDEF_SURE: Record<Evre, [number, number]> = {
  tanit: [20, 45],
  pekistir: [40, 75],
  karistir: [60, 100],
  zirve: [90, 150],
  nefes: [25, 50],
};

/** Bulgu eşikleri (görev tanımı K1 ve genel.md bölüm 7). */
export const ESIK = {
  /** Komşu seviyeye göre orta süre bu kattan fazla artarsa sıçrama. */
  sicrama: 2,
  /** Düzlük: en az bu kadar ardışık seviye. */
  duzlukUzunluk: 5,
  /** Düzlük (süre): bütün seviyeler pencere ortalamasının ±%10'u içinde. */
  duzlukSure: 0.1,
  /** Düzlük (teknik): aynı boyut ve aynı en zor teknik, süre ±%25 içinde. */
  duzlukTeknikSure: 0.25,
  /** Zor: orta süre dünya ortancasının bu katı ya da üstü. */
  zorSureKati: 1.5,
  /** Zor: yeni oyuncunun kalpleri bu oranda ya da daha sık bitiyor. */
  zorKalpBitme: 0.25,
};

export interface TipOzeti {
  oyun: number;
  cozulmeOrani: number;
  ortSure: number;
  ortancaSure: number;
  ortKalpKaybi: number;
  kalpBitmeOrani: number;
  ortIpucu: number;
  /** [1★, 2★, 3★] oyun sayısı. */
  yildiz: [number, number, number];
  /** En sık görülen "kullandığı en zor teknik" (0–5). */
  enZorTeknik: number;
}

export interface SeviyeOzeti {
  id: string;
  no: number;
  boyut: string;
  kademe: number;
  evre: Evre | null;
  /** egri.json'daki kademe aralığı [alt, üst], yoksa null. */
  planKademe?: [number, number] | null;
  tipler: Record<OyuncuTipi, TipOzeti>;
}

function ortalama(l: readonly number[]): number {
  return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
}

export function ortanca(l: readonly number[]): number {
  if (!l.length) return 0;
  const s = [...l].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** Bir seviyenin bir tipteki oyunlarını özetler. */
export function tipOzetle(l: readonly OyunSonucu[]): TipOzeti {
  const yildiz: [number, number, number] = [0, 0, 0];
  const teknikSay = new Map<number, number>();
  for (const s of l) {
    if (s.yildiz) yildiz[s.yildiz - 1]++;
    teknikSay.set(s.enZorTeknik, (teknikSay.get(s.enZorTeknik) ?? 0) + 1);
  }
  let enZorTeknik = 0;
  let enCok = -1;
  for (const [t, n] of [...teknikSay].sort((a, b) => a[0] - b[0])) {
    if (n > enCok) {
      enCok = n;
      enZorTeknik = t;
    }
  }
  const sureler = l.map((s) => s.sureSn);
  return {
    oyun: l.length,
    cozulmeOrani: l.length ? l.filter((s) => s.cozuldu).length / l.length : 0,
    ortSure: ortalama(sureler),
    ortancaSure: ortanca(sureler),
    ortKalpKaybi: ortalama(l.map((s) => s.kalpKaybi)),
    kalpBitmeOrani: l.length ? l.filter((s) => s.kalpBitti).length / l.length : 0,
    ortIpucu: ortalama(l.map((s) => s.ipucu)),
    yildiz,
    enZorTeknik,
  };
}

export type Bulgu =
  | { tur: 'sicrama'; onceki: number; sonraki: number; oran: number }
  | { tur: 'duzluk'; bas: number; son: number; neden: 'sure' | 'teknik' }
  | { tur: 'ucZor'; bas: number; son: number }
  | { tur: 'hedefDisi'; no: number; evre: Evre; sure: number; hedef: [number, number] };

/** Orta oyuncunun ortalama süresi (bulguların ölçütü). */
const sure = (s: SeviyeOzeti): number => s.tipler.orta.ortSure;

/** Komşu seviyeye göre orta süresi ×ESIK.sicrama'dan fazla artan seviyeler. */
export function sicramalar(l: readonly SeviyeOzeti[]): Bulgu[] {
  const r: Bulgu[] = [];
  for (let i = 1; i < l.length; i++) {
    const a = sure(l[i - 1]!);
    const b = sure(l[i]!);
    if (a > 0 && b / a > ESIK.sicrama) r.push({ tur: 'sicrama', onceki: l[i - 1]!.no, sonraki: l[i]!.no, oran: b / a });
  }
  return r;
}

function surePenceresiDuz(p: readonly SeviyeOzeti[], pay: number): boolean {
  const o = ortalama(p.map(sure));
  return o > 0 && p.every((s) => Math.abs(sure(s) - o) <= pay * o);
}

function teknikPenceresiDuz(p: readonly SeviyeOzeti[]): boolean {
  const ilk = p[0]!;
  return (
    p.every((s) => s.boyut === ilk.boyut && s.tipler.orta.enZorTeknik === ilk.tipler.orta.enZorTeknik) &&
    surePenceresiDuz(p, ESIK.duzlukTeknikSure)
  );
}

/** Art arda en az ESIK.duzlukUzunluk seviye: neredeyse aynı süre ya da aynı boyut + aynı teknik. Örtüşen pencereler birleştirilir. */
export function duzlukler(l: readonly SeviyeOzeti[]): Bulgu[] {
  const r: Bulgu[] = [];
  const n = ESIK.duzlukUzunluk;
  let i = 0;
  while (i + n <= l.length) {
    const p = l.slice(i, i + n);
    const neden = surePenceresiDuz(p, ESIK.duzlukSure) ? 'sure' : teknikPenceresiDuz(p) ? 'teknik' : null;
    if (!neden) {
      i++;
      continue;
    }
    let son = i + n; // dışlayıcı
    while (son < l.length) {
      const q = l.slice(i, son + 1);
      if (neden === 'sure' ? surePenceresiDuz(q, ESIK.duzlukSure) : teknikPenceresiDuz(q)) son++;
      else break;
    }
    r.push({ tur: 'duzluk', bas: l[i]!.no, son: l[son - 1]!.no, neden });
    i = son;
  }
  return r;
}

/** Ölçülen zorluk: orta süre ≥ ortanca × kat ya da yeni oyuncunun kalpleri sık bitiyor. */
export function zorMu(s: SeviyeOzeti, dunyaOrtancasi: number): boolean {
  return sure(s) >= ESIK.zorSureKati * dunyaOrtancasi || s.tipler.yeni.kalpBitmeOrani >= ESIK.zorKalpBitme;
}

/** Arka arkaya üç (ya da daha fazla) zor seviye. */
export function ucZorlar(l: readonly SeviyeOzeti[]): Bulgu[] {
  const m = ortanca(l.map(sure));
  const r: Bulgu[] = [];
  let bas = -1;
  for (let i = 0; i <= l.length; i++) {
    const zor = i < l.length && zorMu(l[i]!, m);
    if (zor && bas < 0) bas = i;
    if (!zor && bas >= 0) {
      if (i - bas >= 3) r.push({ tur: 'ucZor', bas: l[bas]!.no, son: l[i - 1]!.no });
      bas = -1;
    }
  }
  return r;
}

/** Orta oyuncu süresi evresinin hedef aralığının dışında kalan seviyeler. */
export function hedefDisilar(l: readonly SeviyeOzeti[]): Bulgu[] {
  const r: Bulgu[] = [];
  for (const s of l) {
    if (!s.evre) continue;
    const h = HEDEF_SURE[s.evre];
    const t = sure(s);
    if (t < h[0] || t > h[1]) r.push({ tur: 'hedefDisi', no: s.no, evre: s.evre, sure: t, hedef: h });
  }
  return r;
}

export function butunBulgular(l: readonly SeviyeOzeti[]): Bulgu[] {
  return [...sicramalar(l), ...duzlukler(l), ...ucZorlar(l), ...hedefDisilar(l)];
}

