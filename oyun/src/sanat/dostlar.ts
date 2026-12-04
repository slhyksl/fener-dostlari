// Fener dostları (Ajan 25). Üslup: sanat/STIL.md ("fasulye dostlar").
// Her dost 128×128 viewBox içinde, kendi kendine yeten bir SVG dizesidir:
// dış referans, yazı tipi, @import yok; `data:image/svg+xml` olarak yüklenebilir.
// Yalnızca silinebilir TypeScript: enum/namespace/parametre özelliği yok.
// Oyuncunun gördüğü ad ve kişilik metni oyun/src/dil/ dosyalarından gelir; buradaki
// `tur` alanları yalnızca iç koddur.

import { ORTAK, koyulastir, aclastir } from './palet.ts';
import { SEVINC_MS } from '../tahta/zamanlama.ts';

export type Ifade = 'normal' | 'sevinc' | 'saskin' | 'uyku';
export type RenkSecimi = 'A' | 'B';
export type Aile = 'bocek' | 'gol' | 'kus' | 'magara' | 'kar' | 'otlak' | 'kemirgen' | 'kutup';

export interface DostBilgi {
  /** Örnek: `bocek-1`. */
  id: string;
  aile: Aile;
  /** Ailedeki sıra (1–8). */
  sira: number;
  /** İç tür kodu (oyuncu metni değil). */
  tur: string;
  /** Gövde ana rengi (albüm kartı zemini vb. için). */
  renk: string;
}

/** Dostun gövde ölçüleri ve yüz yerleşimi. */
interface Olcu {
  id: string;
  cx: number;
  w: number;
  h: number;
  ust: number;
  alt: number;
  /** Göz merkezi y, gözlerin merkezden yatay uzaklığı, göz yarıçapı. */
  gy: number;
  gx: number;
  gr: number;
  /** Ağız y. */
  ay: number;
  renk: string;
  ifade: Ifade;
}

type Cizim = (c: Olcu) => string;

interface Tur {
  tur: string;
  renk: string;
  karin?: string;
  w?: number;
  h?: number;
  goz?: { y?: number; dx?: number; r?: number };
  /** Gövdenin arkası (kanat, kulak, kuyruk, anten). */
  arka?: Cizim;
  /** Gövde biçimine kırpılan desen (benek, şerit, maske). */
  desen?: Cizim;
  /** Gövdenin önü, yüzün altı (burun çevresi, yanak kesesi). */
  on?: Cizim;
  /** Yüzün üstü (gaga, perçem, bıyık). */
  ust?: Cizim;
  /** Varsayılan ağız yerine. */
  agiz?: Cizim;
  /** Ayak biçimi. */
  ayak?: 'yuvarlak' | 'kus' | 'perde' | 'yok';
  ayakRenk?: string;
  /** Feneri tutan el; varsayılan yuvarlak pati. */
  el?: Cizim;
  elRenk?: string;
  yanak?: boolean;
}

// ---------------------------------------------------------------- yardımcılar

const SW = 2.2;
const MUR = ORTAK.murekkep;

const kon = (r: string, w = SW): string =>
  `fill="${r}" stroke="${koyulastir(r)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
/** Konturlu yol. */
const P = (d: string, r: string, ek = ''): string => `<path d="${d}" ${kon(r)}${ek}/>`;
/** Konturlu elips. */
const O = (cx: number, cy: number, rx: number, ry: number, r: string, ek = ''): string =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${kon(r)}${ek}/>`;
/** Kontursuz yol. */
const p = (d: string, r: string, ek = ''): string => `<path d="${d}" fill="${r}"${ek}/>`;
/** Kontursuz elips. */
const o = (cx: number, cy: number, rx: number, ry: number, r: string, ek = ''): string =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${r}"${ek}/>`;
/** Yalnızca çizgi. */
const cz = (d: string, r: string, w = SW, ek = ''): string =>
  `<path d="${d}" fill="none" stroke="${r}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${ek}/>`;
/** x=60 eksenine göre aynalayıp iki yanı birden çizer. */
const ik = (s: string): string => `${s}<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
/** Yalnızca aynadaki (sağ) kopya. */
const sag = (s: string): string => `<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
const don = (a: number, x: number, y: number): string => ` transform="rotate(${a} ${x} ${y})"`;
const kh = (r: string, t = 0.45): string => koyulastir(r, t);

function govdeYolu(c: Olcu): string {
  const { cx, ust, alt, h } = c;
  const r = c.w / 2;
  const f = (n: number): string => (Math.round(n * 10) / 10).toString();
  return (
    `M${f(cx)},${f(ust)} ` +
    `C${f(cx + r * 0.74)},${f(ust)} ${f(cx + r)},${f(ust + h * 0.27)} ${f(cx + r)},${f(ust + h * 0.57)} ` +
    `C${f(cx + r)},${f(alt - h * 0.1)} ${f(cx + r * 0.64)},${f(alt)} ${f(cx)},${f(alt)} ` +
    `C${f(cx - r * 0.64)},${f(alt)} ${f(cx - r)},${f(alt - h * 0.1)} ${f(cx - r)},${f(ust + h * 0.57)} ` +
    `C${f(cx - r)},${f(ust + h * 0.27)} ${f(cx - r * 0.74)},${f(ust)} ${f(cx)},${f(ust)} Z`
  );
}

// ---- ortak parçalar

/** Yuvarlak kulak (sol; aynalanır). */
const kulakYuvarlak = (x: number, y: number, r: number, renk: string, ic?: string): string =>
  ik(O(x, y, r, r, renk) + (ic ? o(x, y + 1, r * 0.52, r * 0.52, ic) : ''));

/** Sivri kulak: taban merkezi (x,y), en, boy, eğim (derece). */
const kulakSivri = (x: number, y: number, en: number, boy: number, egim: number, renk: string, ic?: string): string =>
  ik(
    `<g${don(egim, x, y)}>` +
      P(`M${x - en / 2},${y} Q${x - en * 0.2},${y - boy * 0.7} ${x},${y - boy} Q${x + en * 0.2},${y - boy * 0.7} ${x + en / 2},${y} Z`, renk) +
      (ic ? p(`M${x - en * 0.24},${y - 2} Q${x - en * 0.08},${y - boy * 0.55} ${x},${y - boy * 0.72} Q${x + en * 0.08},${y - boy * 0.55} ${x + en * 0.24},${y - 2} Z`, ic) : '') +
      `</g>`,
  );

/** Uzun kulak (tavşan, sıpa). */
const kulakUzun = (x: number, y: number, en: number, boy: number, egim: number, renk: string, ic?: string, uc?: string): string =>
  `<g${don(egim, x, y)}>` +
  P(`M${x - en / 2},${y} C${x - en / 2},${y - boy * 0.6} ${x - en * 0.4},${y - boy} ${x},${y - boy} C${x + en * 0.4},${y - boy} ${x + en / 2},${y - boy * 0.6} ${x + en / 2},${y} Z`, renk) +
  (ic ? o(x, y - boy * 0.5, en * 0.22, boy * 0.36, ic) : '') +
  (uc ? p(`M${x - en * 0.36},${y - boy * 0.82} Q${x},${y - boy * 0.92} ${x + en * 0.36},${y - boy * 0.82} C${x + en * 0.3},${y - boy * 0.98} ${x - en * 0.3},${y - boy * 0.98} ${x - en * 0.36},${y - boy * 0.82} Z`, uc) : '') +
  `</g>`;

/** Burun çevresi (açık elips) ve burun ucu. */
const burunlu = (c: Olcu, alan: string, burun: string, en = 13, boy = 9): string =>
  O(60, c.gy + 11, en, boy, alan) + P(`M${55.5},${c.gy + 6} Q60,${c.gy + 4.5} ${64.5},${c.gy + 6} Q63,${c.gy + 10} 60,${c.gy + 10.5} Q57,${c.gy + 10} ${55.5},${c.gy + 6} Z`, burun);

/** Bıyık çizgileri. */
const biyik = (c: Olcu, renk: string): string =>
  ik(cz(`M47,${c.gy + 10} L33,${c.gy + 7}`, renk, 1.3) + cz(`M47,${c.gy + 13} L33,${c.gy + 14}`, renk, 1.3));

/** Sol yan kanat (kuşlar); sağ kanat feneri tutar. */
const kanatSol = (c: Olcu, renk: string, ek = ''): string => {
  const x = c.cx - c.w / 2 + 3;
  const y = c.gy + 10;
  return P(`M${x + 6},${y - 4} Q${x - 12},${y + 4} ${x - 8},${y + 24} Q${x + 2},${y + 22} ${x + 9},${y + 12} Z`, renk) + ek;
};

/** Kanat biçimli el (feneri tutar). */
const kanatEl = (renk: string): Cizim => () => P('M90,70 Q104,70 106,80 Q100,84 92,82 Z', renk);
/** Yüzgeç biçimli el. */
const yuzgecEl = (renk: string): Cizim => () => P('M90,72 Q104,68 106,80 Q99,83 91,82 Z', renk) + cz('M95,74 L101,79', kh(renk, 0.25), 1.2);

/** Gaga: ifadeye göre kapalı ya da açık. */
const gaga = (renk: string, en = 6, boy = 7): Cizim => (c) => {
  const y = c.gy + 6;
  if (c.ifade === 'sevinc' || c.ifade === 'saskin') {
    const acik = c.ifade === 'saskin' ? 4 : 3;
    return (
      P(`M${60 - en},${y} Q60,${y - 2} ${60 + en},${y} L60,${y + boy * 0.6} Z`, renk) +
      P(`M${60 - en * 0.7},${y + boy * 0.6 + acik * 0.4} L${60 + en * 0.7},${y + boy * 0.6 + acik * 0.4} L60,${y + boy + acik} Z`, kh(renk, 0.12))
    );
  }
  return P(`M${60 - en},${y} Q60,${y - 2} ${60 + en},${y} Q${60 + en * 0.3},${y + boy * 0.7} 60,${y + boy} Q${60 - en * 0.3},${y + boy * 0.7} ${60 - en},${y} Z`, renk) +
    cz(`M${60 - en * 0.6},${y + 2.4} Q60,${y + 3.4} ${60 + en * 0.6},${y + 2.4}`, kh(renk, 0.35), 1);
};

/** Yassı ördek gagası. */
const yassiGaga = (renk: string): Cizim => (c) => {
  const y = c.gy + 10;
  if (c.ifade === 'sevinc' || c.ifade === 'saskin') {
    return O(60, y - 2, 11, 4.5, renk) + O(60, y + 4, 9, 3.6, kh(renk, 0.12)) + o(60, y + 1.2, 6, 1.6, '#7a2e45');
  }
  return O(60, y, 11.5, 5.5, renk) + cz(`M51,${y} Q60,${y + 1.8} 69,${y}`, kh(renk, 0.35), 1.1) + o(56, y - 2.2, 1, 0.8, kh(renk, 0.5)) + o(64, y - 2.2, 1, 0.8, kh(renk, 0.5));
};

/** Küçük beyaz ön dişler (kunduz, dağ sıçanı). */
const disli = (c: Olcu): string => {
  const y = c.ay + (c.ifade === 'sevinc' ? 2 : 0.5);
  return agizCiz(c) + P(`M57,${y} h6 v4.6 q0,1.4 -1.4,1.4 h-3.2 q-1.4,0 -1.4,-1.4 Z`, '#fffaf0') + cz(`M60,${y + 0.5} v5`, '#d8cfc0', 0.8);
};

/** Benek dizisi. */
const benekler = (renk: string, n: Array<[number, number, number]>): string => n.map(([x, y, r]) => o(x, y, r, r, renk)).join('');

// ---------------------------------------------------------------- yüz

function gozler(c: Olcu): string {
  const s: string[] = [];
  for (const yon of [-1, 1]) {
    const x = c.cx + yon * c.gx;
    const y = c.gy;
    const r = c.gr;
    if (c.ifade === 'sevinc') {
      s.push(cz(`M${x - r},${y + 1.5} Q${x},${y - r * 1.5} ${x + r},${y + 1.5}`, MUR, 2.6));
    } else if (c.ifade === 'uyku') {
      s.push(cz(`M${x - r},${y} Q${x},${y + r * 0.95} ${x + r},${y}`, MUR, 2.4));
    } else if (c.ifade === 'saskin') {
      s.push(
        `<circle cx="${x}" cy="${y}" r="${r * 1.2}" fill="#fffaf0" stroke="${MUR}" stroke-width="1.6"/>` +
          o(x, y + 0.5, r * 0.55, r * 0.6, MUR) +
          o(x + r * 0.22, y - r * 0.12, r * 0.18, r * 0.18, ORTAK.parilti),
      );
    } else {
      s.push(
        o(x, y, r, r * 1.2, MUR) +
          o(x + r * 0.32, y - r * 0.42, r * 0.38, r * 0.38, ORTAK.parilti) +
          o(x - r * 0.3, y + r * 0.5, r * 0.22, r * 0.22, ORTAK.fenerIsik),
      );
    }
  }
  return s.join('');
}

function yanaklar(c: Olcu): string {
  const y = c.gy + c.gr + 2.5;
  const dx = c.gx + c.gr + 2.5;
  return o(c.cx - dx, y, 5, 3.2, ORTAK.yanak, ' opacity=".45"') + o(c.cx + dx, y, 5, 3.2, ORTAK.yanak, ' opacity=".45"');
}

function agizCiz(c: Olcu): string {
  const y = c.ay;
  switch (c.ifade) {
    case 'sevinc':
      return P(`M54.5,${y - 0.5} Q60,${y + 8} 65.5,${y - 0.5} Z`, '#7a2e45') + o(60, y + 3.6, 2.6, 1.6, '#ff8fa3');
    case 'saskin':
      return O(60, y + 1.5, 2.6, 3.2, '#7a2e45');
    case 'uyku':
      return cz(`M57.5,${y + 1} Q60,${y + 2.2} 62.5,${y + 1}`, MUR, 1.6);
    default:
      return cz(`M56,${y} Q58,${y + 2.6} 60,${y + 0.6} Q62,${y + 2.6} 64,${y}`, MUR, 1.7);
  }
}

// ---------------------------------------------------------------- fener

function fenerCiz(renkSecimi: RenkSecimi | undefined, ifade: Ifade): string {
  const uyku = ifade === 'uyku';
  let cam: string;
  let hale: string = ORTAK.fenerHale;
  if (renkSecimi === 'A') {
    hale = ORTAK.renkA;
    cam =
      `<circle id="fener-cam" cx="100" cy="97" r="8.5" fill="${ORTAK.renkA}" stroke="${koyulastir(ORTAK.renkA, 0.35)}" stroke-width="1.8"/>` +
      o(100, 97, 4, 4, ORTAK.renkAAcik);
  } else if (renkSecimi === 'B') {
    hale = ORTAK.renkB;
    cam =
      `<path id="fener-cam" d="M100,87.5 L109.5,97 L100,106.5 L90.5,97 Z" fill="${ORTAK.renkB}" stroke="${koyulastir(ORTAK.renkB, 0.35)}" stroke-width="1.8" stroke-linejoin="round"/>` +
      p('M100,92.5 L104.5,97 L100,101.5 L95.5,97 Z', ORTAK.renkBAcik);
  } else {
    cam =
      `<rect id="fener-cam" x="92.5" y="89" width="15" height="16" rx="5" fill="${ORTAK.fenerIsik}" stroke="#df9f4d" stroke-width="1.8"/>` +
      o(100, 97, 3.8, 4.8, ORTAK.fenerCekirdek);
  }
  const metal = '#7a5236';
  return (
    `<g id="fener">` +
    o(100, 97, 16, 16, hale, ` opacity="${uyku ? 0.14 : 0.32}"`) +
    cz('M94.5,87 Q94.5,78 100,78 Q105.5,78 105.5,87', metal, 2) +
    P('M93,86 H107 L105,89.5 H95 Z', '#9a6a46') +
    `<g${uyku ? ' opacity=".7"' : ''}>${cam}</g>` +
    P('M94,105 H106 L107.5,109 H92.5 Z', '#9a6a46') +
    `</g>`
  );
}

// ---------------------------------------------------------------- ifade süsleri

function ifadeSusu(ifade: Ifade): string {
  if (ifade === 'sevinc') {
    const yildiz = (x: number, y: number, r: number): string =>
      p(`M${x},${y - r} Q${x + r * 0.2},${y - r * 0.2} ${x + r},${y} Q${x + r * 0.2},${y + r * 0.2} ${x},${y + r} Q${x - r * 0.2},${y + r * 0.2} ${x - r},${y} Q${x - r * 0.2},${y - r * 0.2} ${x},${y - r} Z`, ORTAK.fenerIsik);
    return yildiz(18, 34, 6) + yildiz(104, 28, 5) + yildiz(110, 46, 3.4);
  }
  if (ifade === 'saskin') {
    const m = ORTAK.hata;
    return cz('M22,34 L12,28', m, 2.8) + cz('M20,44 L9,45', m, 2.8) + cz('M28,25 L23,15', m, 2.8);
  }
  if (ifade === 'uyku') {
    const z = (x: number, y: number, s: number, w: number): string => cz(`M${x},${y} h${s} l${-s},${s * 1.1} h${s}`, '#c9c4ff', w);
    return z(90, 28, 7, 2.2) + z(102, 14, 5, 1.8);
  }
  return '';
}

// ---------------------------------------------------------------- türler

const AYAK_KUS = '#e89a3c';

const TURLER: Record<string, Tur> = {
  // ================= BÖCEKLER (Dünya 1) — cilalı aile
  'bocek-1': {
    tur: 'ates-bocegi',
    renk: '#5c6399',
    karin: '#c8f27a',
    arka: (c) =>
      o(60, 108, 34, 12, '#b8f06a', ' opacity=".16"') +
      ik(O(36, 46, 13, 22, '#dcecff', ` opacity=".9"${don(-32, 36, 46)}`) + cz('M36,30 Q37,46 35,62', '#b9cbe6', 1.1, don(-32, 36, 46))) +
      ik(cz('M51,36 Q45,18 35,14', kh(c.renk), 2.2) + O(34, 13, 3.6, 3.6, '#b8f06a')),
    desen: (c) =>
      o(60, c.alt - 6, 30, 20, '#c8f27a') + o(60, c.alt - 2, 20, 12, '#efffc0') +
      cz(`M32,${c.alt - 22} Q60,${c.alt - 30} 88,${c.alt - 22}`, '#9fd456', 1.6) +
      p(`M28,${c.ust - 2} H92 V${c.ust + 18} Q60,${c.ust + 10} 28,${c.ust + 18} Z`, '#474d80'),
    ayakRenk: '#474d80',
  },
  'bocek-2': {
    tur: 'ugur-bocegi',
    renk: '#e4534b',
    w: 74,
    h: 80,
    arka: () => ik(cz('M52,40 Q47,28 42,25', '#3b3050', 2.2) + o(41.5, 24.5, 2.8, 2.8, '#3b3050')),
    desen: (c) =>
      p(`M10,${c.ust - 4} H110 V${c.ust + 20} Q60,${c.ust + 12} 10,${c.ust + 20} Z`, '#3b3050') +
      o(47, c.ust + 9, 3.6, 2.4, '#fff6e8') + o(73, c.ust + 9, 3.6, 2.4, '#fff6e8') +
      benekler('#3b3050', [[32, 62, 5.5], [88, 62, 5.5], [36, 100, 6.5], [84, 100, 6.5], [27, 82, 3.6], [93, 82, 3.6]]) +
      cz(`M60,${c.ust + 16} V${c.alt + 2}`, '#3b3050', 2),
    ayakRenk: '#3b3050',
  },
  'bocek-3': {
    tur: 'ari',
    renk: '#ffc94a',
    arka: (c) =>
      ik(O(34, 40, 12, 17, '#e8f6ff', ` opacity=".92"${don(-28, 34, 40)}`) + cz('M34,28 Q35,40 33,52', '#bcd6ea', 1.1, don(-28, 34, 40))) +
      ik(cz('M52,34 Q49,20 41,16', kh(c.renk, 0.6), 2.2) + O(40, 15.5, 3.2, 3.2, '#5a3e2b')),
    desen: (c) =>
      p(`M10,${c.alt - 30} H110 v8 H10 Z`, '#6b4a2e') +
      p(`M10,${c.alt - 15} H110 v8 H10 Z`, '#6b4a2e') +
      o(60, c.ust + 8, 20, 9, '#ffe08a'),
    ayakRenk: '#6b4a2e',
  },
  'bocek-4': {
    tur: 'kelebek',
    renk: '#7563b5',
    karin: '#a898e0',
    w: 60,
    h: 82,
    arka: (c) =>
      ik(
        P('M52,56 C32,18 4,22 8,48 C10,64 32,70 52,66 Z', '#ff9fc2') +
          P('M52,70 C32,72 14,86 22,102 C30,112 46,96 54,84 Z', '#ffc66a') +
          o(24, 44, 6, 6, '#fff3d6') + o(16, 54, 3, 3, '#fff3d6') + o(33, 93, 4.4, 4.4, '#fff3d6') +
          cz('M50,60 Q34,48 22,36', '#e07aa0', 1.2),
      ) +
      ik(cz('M54,36 Q48,18 40,17 Q34,17 36,23', kh(c.renk), 2.2)),
    ayakRenk: '#5a4a96',
  },
  'bocek-5': {
    tur: 'cekirge',
    renk: '#78c45e',
    karin: '#c9ec9a',
    w: 64,
    h: 86,
    arka: (c) =>
      ik(P('M34,98 L14,62 Q12,54 20,56 L40,86 Z', '#5ea648') + P('M14,62 L10,100 Q14,104 18,98 L20,70 Z', '#5ea648')) +
      ik(cz('M54,32 Q44,6 18,4', kh(c.renk), 2)),
    desen: (c) => p(`M10,${c.ust - 2} H110 V${c.ust + 16} Q60,${c.ust + 24} 10,${c.ust + 16} Z`, '#66b04e') + cz('M40,64 Q60,58 80,64', '#5ea648', 1.4),
    ayakRenk: '#4f8f3e',
  },
  'bocek-6': {
    tur: 'karinca',
    renk: '#c4673f',
    w: 62,
    h: 76,
    arka: (c) =>
      O(26, 104, 18, 14, kh(c.renk, 0.12)) +
      ik(cz('M33,84 L17,78 L11,88', kh(c.renk), 2.4) + cz('M32,96 L15,98 L12,108', kh(c.renk), 2.4)) +
      ik(cz('M52,44 L47,26 L33,19', kh(c.renk), 2.4) + O(32, 18.5, 3, 3, kh(c.renk, 0.3))),
    desen: (c) => p(`M10,${c.alt - 26} Q60,${c.alt - 32} 110,${c.alt - 26} V${c.alt - 22} Q60,${c.alt - 28} 10,${c.alt - 22} Z`, kh(c.renk, 0.2)),
    ayakRenk: '#8a4428',
  },
  'bocek-7': {
    tur: 'yusufcuk',
    renk: '#3fbfae',
    karin: '#a8f0e2',
    w: 64,
    goz: { r: 6 },
    arka: (c) =>
      ik(
        O(24, 56, 26, 7.5, '#e2f7ff', ` opacity=".88"${don(-14, 24, 56)}`) +
          O(26, 72, 23, 6.5, '#e2f7ff', ` opacity=".88"${don(10, 26, 72)}`) +
          cz('M48,55 L6,62', '#b4d8e6', 1, don(-14, 24, 56)),
      ) + ik(O(45, c.ust + 5, 12.5, 11.5, '#1f6f78') + o(41, c.ust + 1, 3.4, 2.6, '#bff4f0', ' opacity=".9"') + o(48, c.ust + 8, 1.6, 1.6, '#bff4f0', ' opacity=".7"')),
    desen: (c) => cz(`M60,${c.alt - 34} V${c.alt}`, '#2f9a8e', 2.2) + cz(`M48,${c.alt - 22} H72 M50,${c.alt - 12} H70`, '#2f9a8e', 1.6),
    ayakRenk: '#2f8f84',
  },
  'bocek-8': {
    tur: 'tirtil',
    renk: '#9ad35a',
    karin: '#d6f29a',
    w: 66,
    h: 80,
    ayak: 'yok',
    arka: (c) =>
      O(26, 110, 13, 10, c.renk) + O(10, 106, 10, 8, c.renk) + o(10, 103, 2.2, 2.2, '#ffb648') + o(26, 106, 2.4, 2.4, '#ffb648') +
      ik(O(28, 76, 5, 5, c.renk) + O(28, 92, 5, 5, c.renk)) +
      ik(cz('M53,38 Q51,26 46,21', kh(c.renk), 2.2) + O(45.5, 20, 3, 3, '#ffb648')),
    desen: (c) =>
      cz(`M20,${c.alt - 26} Q60,${c.alt - 20} 100,${c.alt - 26}`, '#7fb84a', 1.6) +
      cz(`M20,${c.alt - 12} Q60,${c.alt - 6} 100,${c.alt - 12}`, '#7fb84a', 1.6) +
      benekler('#ffb648', [[32, 66, 2.6], [88, 66, 2.6], [30, 90, 2.6], [90, 90, 2.6]]),
  },

  // ================= GÖL CANLILARI (Dünya 2)
  'gol-1': {
    tur: 'kurbaga',
    renk: '#6cc46a',
    karin: '#d8f2a8',
    w: 78,
    h: 70,
    goz: { y: 52, dx: 17, r: 5.4 },
    ayak: 'perde',
    arka: () => ik(O(43, 52, 12.5, 12, '#6cc46a')),
    desen: () => benekler('#58a856', [[30, 74, 4], [90, 74, 4], [38, 64, 2.6]]),
    agiz: (c) =>
      c.ifade === 'sevinc'
        ? P('M42,68 Q60,84 78,68 Z', '#7a2e45')
        : c.ifade === 'saskin'
          ? O(60, 71, 4, 4, '#7a2e45')
          : cz(`M42,67 Q60,${c.ifade === 'uyku' ? 72 : 76} 78,67`, MUR, 1.8),
  },
  'gol-2': {
    tur: 'ordek-yavrusu',
    renk: '#ffd84a',
    karin: '#fff0a0',
    w: 66,
    h: 80,
    ayak: 'perde',
    ayakRenk: '#ff9a3c',
    arka: (c) => P(`M56,${c.ust + 6} Q50,${c.ust - 10} 58,${c.ust - 12} Q60,${c.ust - 3} 64,${c.ust - 8} Q68,${c.ust} 64,${c.ust + 6} Z`, c.renk),
    on: (c) => kanatSol(c, '#f5c63c'),
    agiz: yassiGaga('#ff9a3c'),
    el: kanatEl('#f5c63c'),
  },
  'gol-3': {
    tur: 'su-samuru',
    renk: '#9a6a48',
    karin: '#e6c9a0',
    arka: (c) => kulakYuvarlak(36, c.ust + 10, 7, c.renk, '#6e4a33') + P('M34,104 Q8,114 6,96 Q14,100 30,94 Z', kh(c.renk, 0.1)),
    desen: (c) => o(60, c.gy + 4, 24, 18, '#e6c9a0'),
    on: (c) => burunlu(c, '#f2dcb8', '#3b2a2a', 12, 8) + biyik(c, '#b08a66'),
  },
  'gol-4': {
    tur: 'kaplumbaga',
    renk: '#8fd27a',
    karin: '#e6efb0',
    w: 56,
    h: 80,
    arka: () =>
      O(60, 82, 50, 38, '#8a7a3e') +
      ik(
        P('M14,70 L22,62 L32,64 L32,80 L22,86 L13,80 Z', '#b0a052') +
          P('M14,90 L22,86 L32,92 L32,106 L22,110 L15,100 Z', '#b0a052'),
      ) +
      ik(P('M36,46 L44,40 L52,44 L52,50 L40,54 Z', '#b0a052')),
    desen: (c) => cz(`M40,${c.alt - 20} Q60,${c.alt - 14} 80,${c.alt - 20}`, '#c8d890', 1.4),
  },
  'gol-5': {
    tur: 'koi',
    renk: '#fff4ea',
    ayak: 'yok',
    arka: (c) =>
      P(`M50,${c.ust + 6} Q58,${c.ust - 16} 74,${c.ust + 4} Z`, '#ff8a3c') +
      ik(P('M58,106 Q42,126 32,120 Q40,112 46,98 Z', '#ff8a3c')) +
      P('M30,92 Q12,90 10,104 Q20,106 32,100 Z', '#ffb47a'),
    desen: (c) =>
      p(`M10,${c.ust - 4} H70 Q74,${c.ust + 16} 56,${c.ust + 22} Q36,${c.ust + 26} 10,${c.ust + 20} Z`, '#ff8a3c') +
      p('M70,96 Q86,90 100,98 L100,120 L66,120 Q62,104 70,96 Z', '#ff8a3c') +
      o(38, 104, 6, 4, '#3b3050', ' opacity=".8"'),
    ust: (c) => ik(cz(`M54,${c.ay + 2} Q48,${c.ay + 8} 46,${c.ay + 14}`, '#e0a080', 1.4)),
    el: yuzgecEl('#ffb47a'),
  },
  'gol-6': {
    tur: 'kunduz',
    renk: '#8a5a3a',
    karin: '#c9a07a',
    w: 72,
    arka: (c) =>
      P('M30,96 L4,108 Q2,118 12,120 L36,108 Z', '#5b4636') + cz('M10,110 L28,102 M14,116 L32,106 M8,104 L26,116', '#3f3026', 1) +
      kulakYuvarlak(34, c.ust + 10, 6.5, c.renk, '#5e3e28'),
    on: (c) => burunlu(c, '#d6b08a', '#3b2a2a', 12, 8),
    agiz: disli,
  },
  'gol-7': {
    tur: 'semender',
    renk: '#ff8a3d',
    karin: '#ffd08a',
    w: 64,
    arka: (c) => P('M36,104 Q8,114 8,92 Q8,76 22,78 Q14,86 18,96 Q22,104 38,96 Z', c.renk) + o(14, 88, 2.4, 2.4, '#3b3050'),
    desen: (c) => benekler('#3b3050', [[38, c.ust + 14, 3.6], [80, c.ust + 12, 3], [32, 96, 3.4], [88, 96, 3.4], [60, c.ust + 6, 2.6]]),
    agiz: (c) => (c.ifade === 'normal' ? cz(`M48,${c.ay} Q60,${c.ay + 6} 72,${c.ay}`, MUR, 1.7) : agizCiz(c)),
  },
  'gol-8': {
    tur: 'kugu-yavrusu',
    renk: '#cdc6d6',
    karin: '#e8e3ee',
    w: 66,
    h: 86,
    ayak: 'perde',
    ayakRenk: '#5a566a',
    arka: (c) => ik(O(46, c.ust + 6, 8, 8, c.renk)) + O(60, c.ust - 2, 8, 8, c.renk),
    on: (c) => kanatSol(c, '#bcb4c8'),
    agiz: yassiGaga('#5a566a'),
    el: kanatEl('#bcb4c8'),
  },

  // ================= KUŞLAR (Dünya 3)
  'kus-1': {
    tur: 'baykus-yavrusu',
    renk: '#a98455',
    karin: '#e8d4ad',
    w: 72,
    goz: { r: 6.6, dx: 15 },
    ayak: 'kus',
    arka: (c) => ik(P(`M30,${c.ust + 18} L24,${c.ust - 6} L44,${c.ust + 8} Z`, c.renk)),
    desen: (c) =>
      o(60, c.alt - 16, 26, 24, '#e8d4ad') +
      cz(`M50,${c.alt - 22} l4,3 l4,-3 M62,${c.alt - 22} l4,3 l4,-3 M56,${c.alt - 12} l4,3 l4,-3`, '#c4a87a', 1.4),
    on: (c) => ik(O(45, c.gy, 12.5, 12.5, '#f0e0c0')),
    agiz: gaga('#e8a03c', 4, 6),
    el: kanatEl('#8f6e44'),
  },
  'kus-2': {
    tur: 'serce',
    renk: '#a8794f',
    karin: '#efe0c8',
    w: 66,
    h: 80,
    ayak: 'kus',
    arka: (c) => P(`M30,${c.alt - 12} L12,${c.alt + 2} L18,${c.alt - 18} Z`, '#7a5236'),
    desen: (c) =>
      p(`M10,${c.ust - 4} H110 V${c.ust + 18} Q60,${c.ust + 10} 10,${c.ust + 18} Z`, '#7a5236') +
      ik(o(36, c.gy + 6, 8, 6, '#cfc6bc')) + o(60, c.gy + 20, 6, 5, '#4a3a3a'),
    on: (c) => kanatSol(c, '#8e6440', cz(`M${c.cx - c.w / 2 - 2},${c.gy + 20} l6,-3`, '#f0e0c0', 1.6)),
    agiz: gaga('#6a5a4a', 4.5, 6),
    el: kanatEl('#8e6440'),
  },
  'kus-3': {
    tur: 'kizilgerdan',
    renk: '#8a7a62',
    karin: '#fff0dc',
    w: 74,
    h: 78,
    ayak: 'kus',
    desen: (c) => o(60, c.gy + 10, 28, 24, '#ff8a4a') + o(60, c.alt + 4, 20, 10, '#fff0dc'),
    on: (c) => kanatSol(c, '#73644e'),
    agiz: gaga('#4a3e36', 4, 6),
    el: kanatEl('#73644e'),
  },
  'kus-4': {
    tur: 'agackakan',
    renk: '#3e3b55',
    karin: '#f4f0f6',
    ayak: 'kus',
    goz: { r: 5.4 },
    arka: (c) => P(`M54,${c.ust + 6} Q46,${c.ust - 12} 64,${c.ust - 6} Q72,${c.ust - 2} 70,${c.ust + 8} Z`, '#e2524a'),
    desen: (c) =>
      o(60, c.gy + 6, 26, 18, '#f4f0f6') + p(`M30,${c.ust - 4} H90 V${c.ust + 12} Q60,${c.ust + 6} 30,${c.ust + 12} Z`, '#e2524a') +
      ik(cz(`M36,${c.gy + 4} Q40,${c.gy + 16} 50,${c.gy + 22}`, '#3e3b55', 2.4)),
    on: (c) => kanatSol(c, '#2f2d42', o(c.cx - c.w / 2 - 1, c.gy + 18, 2, 2, '#ffffff') + o(c.cx - c.w / 2 + 3, c.gy + 24, 2, 2, '#ffffff')),
    agiz: gaga('#8a8696', 4, 10),
    el: kanatEl('#2f2d42'),
  },
  'kus-5': {
    tur: 'alakarga',
    renk: '#c9a48a',
    karin: '#eadbcd',
    ayak: 'kus',
    arka: (c) => P(`M52,${c.ust + 6} Q54,${c.ust - 10} 62,${c.ust - 8} Q66,${c.ust - 2} 68,${c.ust + 6} Z`, '#e8dccf') + cz(`M56,${c.ust} l3,-6 M61,${c.ust} l2,-6`, '#3b3050', 1.2),
    desen: (c) => ik(cz(`M46,${c.gy + 7} L40,${c.gy + 17}`, '#3b3050', 2.6)),
    on: (c) =>
      kanatSol(c, '#4aa0e6') + cz(`M${c.cx - c.w / 2 - 3},${c.gy + 12} l8,-2 M${c.cx - c.w / 2 - 4},${c.gy + 18} l9,-2 M${c.cx - c.w / 2 - 3},${c.gy + 24} l8,-2`, '#1f4a7a', 1.6),
    agiz: gaga('#4a4050', 4.5, 6),
    el: kanatEl('#4aa0e6'),
  },
  'kus-6': {
    tur: 'guguk-kusu',
    renk: '#8a93a8',
    karin: '#eef1f6',
    w: 64,
    h: 84,
    ayak: 'kus',
    ayakRenk: '#f0c040',
    arka: () => P('M42,106 L18,124 Q12,124 14,118 L32,100 Z', '#6f7890') + cz('M20,118 l6,-4 M24,114 l5,-3', '#eef1f6', 1.2),
    desen: (c) =>
      o(60, c.alt - 14, 22, 24, '#eef1f6') +
      cz(`M44,${c.alt - 30} H76 M42,${c.alt - 23} H78 M42,${c.alt - 16} H78 M44,${c.alt - 9} H76`, '#8a93a8', 1.3),
    on: (c) => kanatSol(c, '#737c92'),
    agiz: gaga('#f0c040', 4, 6),
    el: kanatEl('#737c92'),
  },
  'kus-7': {
    tur: 'kumru',
    renk: '#d8bcae',
    karin: '#efdcd2',
    w: 70,
    h: 78,
    ayak: 'kus',
    ayakRenk: '#e07a7a',
    desen: (c) => ik(p(`M10,${c.gy + 10} Q30,${c.gy + 6} 34,${c.gy + 10} L34,${c.gy + 14} Q24,${c.gy + 12} 10,${c.gy + 16} Z`, '#3b3050')),
    on: (c) => kanatSol(c, '#c4a698', o(c.cx - c.w / 2 + 2, c.gy + 18, 1.8, 1.8, '#6a5a5a')),
    agiz: gaga('#6a5a5a', 4, 5),
    el: kanatEl('#c4a698'),
  },
  'kus-8': {
    tur: 'ispinoz',
    renk: '#7a8fb0',
    karin: '#e89a80',
    w: 68,
    h: 80,
    ayak: 'kus',
    desen: (c) => o(60, c.alt - 10, 38, c.h * 0.66, '#e89a80') + o(60, c.alt + 2, 18, 10, '#f6e6dc'),
    on: (c) =>
      kanatSol(c, '#4a3a40') + cz(`M${c.cx - c.w / 2 - 4},${c.gy + 14} l11,-3`, '#ffffff', 2.2) + cz(`M${c.cx - c.w / 2 - 3},${c.gy + 21} l10,-2`, '#ffffff', 1.6),
    agiz: gaga('#b4aab0', 4.5, 6),
    el: kanatEl('#4a3a40'),
  },

  // ================= MAĞARA CANLILARI (Dünya 4)
  'magara-1': {
    tur: 'yarasa',
    renk: '#6a5a8a',
    karin: '#a898c4',
    w: 64,
    h: 80,
    arka: (c) =>
      ik(
        P(`M34,${c.gy - 6} Q14,${c.gy - 22} 4,${c.gy - 4} Q10,${c.gy + 2} 12,${c.gy + 12} Q18,${c.gy + 6} 22,${c.gy + 18} Q28,${c.gy + 10} 34,${c.gy + 22} Z`, '#544870') +
          cz(`M30,${c.gy - 4} L8,${c.gy - 4} M30,${c.gy} L13,${c.gy + 12} M32,${c.gy + 4} L23,${c.gy + 18}`, '#3e3456', 1.2),
      ) + kulakSivri(40, c.ust + 12, 16, 26, -14, c.renk, '#c9a7d8'),
    on: (c) => P(`M57,${c.gy + 4} Q60,${c.gy + 2} 63,${c.gy + 4} Q60,${c.gy + 8} 57,${c.gy + 4} Z`, '#3b3050'),
  },
  'magara-2': {
    tur: 'kostebek',
    renk: '#4a4560',
    karin: '#625c7c',
    w: 74,
    goz: { r: 4.6 },
    arka: () => O(24, 92, 11, 9, '#ff9fb4') + cz('M16,86 l-4,-3 M15,92 l-5,0 M16,98 l-4,3', '#e07a92', 2),
    on: (c) => O(60, c.gy + 9, 8, 6.5, '#ff9fb4') + o(57, c.gy + 9, 1.4, 1.4, '#c45a74') + o(63, c.gy + 9, 1.4, 1.4, '#c45a74'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 6 }),
    el: () => O(100, 79, 8, 6.5, '#ff9fb4') + cz('M103,73 l3,-3 M106,77 l4,-1', '#e07a92', 1.8),
    ayakRenk: '#ff9fb4',
  },
  'magara-3': {
    tur: 'porsuk',
    renk: '#9a9aa8',
    karin: '#c4c4d0',
    w: 74,
    arka: (c) => kulakYuvarlak(34, c.ust + 12, 6, '#3b3a4a', '#f4f4f8'),
    desen: (c) =>
      p(`M50,${c.ust - 4} H70 V${c.gy + 20} Q60,${c.gy + 28} 50,${c.gy + 20} Z`, '#f4f4f8') +
      ik(p(`M38,${c.ust + 2} Q44,${c.ust - 2} 50,${c.ust} L50,${c.gy + 10} Q44,${c.gy + 14} 40,${c.gy + 8} Z`, '#3b3a4a')),
    on: (c) => P(`M56,${c.gy + 9} Q60,${c.gy + 7} 64,${c.gy + 9} Q60,${c.gy + 13} 56,${c.gy + 9} Z`, '#3b3a4a'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 3 }),
    goz: { dx: 13 },
  },
  'magara-4': {
    tur: 'aksolotl',
    renk: '#ffb3c8',
    karin: '#ffd6e2',
    w: 72,
    h: 78,
    arka: (c) =>
      ik(
        P(`M32,${c.ust + 18} Q16,${c.ust + 4} 10,${c.ust + 10} Q20,${c.ust + 14} 30,${c.ust + 24} Z`, '#ff6f9a') +
          P(`M28,${c.ust + 28} Q10,${c.ust + 22} 6,${c.ust + 30} Q18,${c.ust + 32} 28,${c.ust + 36} Z`, '#ff6f9a') +
          P(`M28,${c.ust + 40} Q12,${c.ust + 40} 10,${c.ust + 48} Q20,${c.ust + 46} 30,${c.ust + 46} Z`, '#ff6f9a'),
      ),
    agiz: (c) => (c.ifade === 'normal' ? cz(`M46,${c.ay - 1} Q60,${c.ay + 6} 74,${c.ay - 1}`, MUR, 1.7) : agizCiz(c)),
  },
  'magara-5': {
    tur: 'salyangoz',
    renk: '#d4c4a2',
    karin: '#ece0c6',
    w: 62,
    h: 74,
    ayak: 'yok',
    arka: (c) =>
      O(34, 86, 30, 30, '#d98a4a') +
      cz('M34,86 m0,-4 a4,4 0 1,1 -4,4 a8,8 0 1,1 8,8 a13,13 0 1,1 -13,-13 a19,19 0 1,1 19,19', '#a85e2a', 2) +
      p(`M18,${c.alt - 4} Q60,${c.alt + 6} 100,${c.alt - 4} L98,${c.alt + 2} Q60,${c.alt + 10} 20,${c.alt + 2} Z`, '#c4b28e') +
      ik(cz(`M52,${c.ust + 4} L46,${c.ust - 16}`, kh(c.renk, 0.2), 3.2) + O(46, c.ust - 17, 3.4, 3.4, c.renk)),
  },
  'magara-6': {
    tur: 'orumcek',
    renk: '#7a5a9a',
    karin: '#9a7aba',
    w: 70,
    h: 76,
    ayak: 'yok',
    arka: (c) =>
      ik(
        cz('M32,70 Q16,56 10,62', kh(c.renk, 0.2), 3) + cz('M30,82 Q12,76 6,84', kh(c.renk, 0.2), 3) +
          cz('M30,94 Q14,96 10,108', kh(c.renk, 0.2), 3) + cz('M36,104 Q26,112 24,120', kh(c.renk, 0.2), 3),
      ) + ik(O(40, c.ust + 8, 5, 5, c.renk)),
    desen: (c) => p(`M10,${c.ust - 4} H110 V${c.ust + 14} Q60,${c.ust + 22} 10,${c.ust + 14} Z`, '#8a6aac') + p(`M54,${c.alt - 24} L60,${c.alt - 32} L66,${c.alt - 24} L60,${c.alt - 16} Z`, '#c9a7ff'),
    on: (c) => o(52, c.gy - 10, 1.8, 2.2, MUR) + o(68, c.gy - 10, 1.8, 2.2, MUR),
  },
  'magara-7': {
    tur: 'kertenkele',
    renk: '#7ac85a',
    karin: '#d2ee9c',
    w: 64,
    h: 82,
    goz: { dx: 15 },
    arka: (c) => P('M84,110 Q114,118 118,100 Q116,90 108,94 Q110,104 96,102 Z', c.renk) + P('M34,110 Q18,100 14,108 Q12,116 26,116 Z', kh(c.renk, 0.1)),
    desen: (c) => benekler('#4f9a3e', [[60, c.ust + 6, 3.2], [44, c.ust + 14, 2.4], [76, c.ust + 14, 2.4], [32, 90, 3], [88, 90, 3]]),
    agiz: (c) => (c.ifade === 'normal' ? cz(`M48,${c.ay} Q60,${c.ay + 5} 72,${c.ay}`, MUR, 1.7) : agizCiz(c)),
  },
  'magara-8': {
    tur: 'magara-baligi',
    renk: '#f2d6e2',
    karin: '#fbeaf0',
    w: 66,
    ayak: 'yok',
    yanak: true,
    arka: (c) =>
      P(`M54,${c.ust + 6} Q60,${c.ust - 12} 72,${c.ust + 2} Z`, '#e8bccd') +
      ik(P('M58,106 Q44,124 34,118 Q42,110 48,98 Z', '#e8bccd')) +
      P('M30,90 Q12,88 10,102 Q20,104 32,98 Z', '#e8bccd') +
      ik(cz(`M50,${c.ust + 12} Q36,${c.ust - 2} 26,${c.ust + 4}`, '#d6a6b8', 1.4)),
    desen: (c) => ik(cz(`M30,${c.gy + 18} Q40,${c.gy + 26} 34,${c.gy + 34}`, '#e8bccd', 1.4)),
    el: yuzgecEl('#e8bccd'),
  },

  // ================= KAR HAYVANLARI (Dünya 5)
  'kar-1': {
    tur: 'kar-tavsani',
    renk: '#f4f6ff',
    karin: '#ffffff',
    w: 66,
    h: 78,
    arka: (c) =>
      kulakUzun(46, c.ust + 10, 14, 40, -10, c.renk, '#ffc6d2', '#3b3a4a') + sag(kulakUzun(46, c.ust + 10, 14, 40, -10, c.renk, '#ffc6d2', '#3b3a4a')),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#ff9fb4'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 1 }),
  },
  'kar-2': {
    tur: 'kar-leopari-yavrusu',
    renk: '#e4e2ea',
    karin: '#f6f5fa',
    w: 72,
    arka: (c) =>
      P('M30,104 Q4,106 6,80 Q8,64 20,66 Q14,78 16,90 Q20,98 34,96 Z', c.renk) + cz('M10,78 l6,1 M8,90 l7,0', '#6a6680', 2) +
      kulakYuvarlak(36, c.ust + 10, 7.5, c.renk, '#c9c4d6'),
    desen: (c) =>
      [[34, c.ust + 16], [86, c.ust + 16], [28, 92], [92, 92], [44, 104], [76, 104], [60, c.ust + 6]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#6a6680" stroke-width="1.8" stroke-dasharray="6 3"/>`)
        .join(''),
    on: (c) => burunlu(c, '#f6f5fa', '#c9788a', 11, 7.5) + biyik(c, '#b4b0c4'),
  },
  'kar-3': {
    tur: 'geyik-yavrusu',
    renk: '#c8844e',
    karin: '#f2dcc0',
    w: 66,
    h: 84,
    arka: (c) => ik(`<g${don(-55, 30, c.ust + 16)}>${P(`M22,${c.ust + 16} Q30,${c.ust + 2} 38,${c.ust + 16} Q30,${c.ust + 24} 22,${c.ust + 16} Z`, c.renk)}${o(30, c.ust + 15, 3.4, 5, '#f2c8b4')}</g>`),
    desen: (c) => benekler('#fff4e6', [[34, c.ust + 26, 2.6], [86, c.ust + 26, 2.6], [30, 92, 2.8], [90, 92, 2.8], [38, 104, 2.2], [82, 104, 2.2], [28, 78, 2], [92, 78, 2]]),
    on: (c) => burunlu(c, '#f2dcc0', '#3b2a2a', 11, 8),
  },
  'kar-4': {
    tur: 'boz-ayi-yavrusu',
    renk: '#8a5c3c',
    karin: '#b98a62',
    w: 78,
    h: 82,
    arka: (c) => kulakYuvarlak(32, c.ust + 12, 9, c.renk, '#c49a74'),
    on: (c) => burunlu(c, '#d6b48e', '#3b2a2a', 14, 10),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 2 }),
  },
  'kar-5': {
    tur: 'kurt-yavrusu',
    renk: '#9aa0b0',
    karin: '#e8ecf2',
    w: 70,
    arka: (c) =>
      P('M32,104 Q8,110 4,92 Q12,96 18,90 Q16,100 34,96 Z', '#8a90a2') + o(8, 94, 4, 3, '#e8ecf2') +
      kulakSivri(38, c.ust + 12, 18, 24, -18, c.renk, '#e8ecf2'),
    desen: (c) => ik(p(`M60,${c.gy - 4} Q44,${c.gy - 6} 34,${c.gy + 8} Q40,${c.gy + 22} 60,${c.gy + 22} Z`, '#e8ecf2')),
    on: (c) => burunlu(c, '#f4f6fa', '#3b3a4a', 12, 8),
  },
  'kar-6': {
    tur: 'vasak',
    renk: '#d8b080',
    karin: '#f2e2c8',
    w: 72,
    arka: (c) =>
      kulakSivri(38, c.ust + 12, 18, 22, -14, c.renk, '#f2e2c8') +
      ik(cz(`M38,${c.ust - 9} l0,-9`, '#3b3050', 2.6, don(-14, 38, c.ust + 12))) +
      ik(P(`M26,${c.gy + 2} L16,${c.gy + 6} L24,${c.gy + 10} L14,${c.gy + 16} L28,${c.gy + 18} Z`, '#f2e2c8')),
    desen: (c) => benekler('#9a6e44', [[32, c.ust + 22, 2], [88, c.ust + 22, 2], [30, 94, 2.4], [90, 94, 2.4], [40, 104, 2], [80, 104, 2]]),
    on: (c) => burunlu(c, '#fbf2e2', '#c46a5a', 11, 7.5) + biyik(c, '#b08a66'),
  },
  'kar-7': {
    tur: 'kar-kusu',
    renk: '#f4f4f8',
    karin: '#ffffff',
    w: 68,
    h: 78,
    ayak: 'kus',
    ayakRenk: '#3b3a4a',
    desen: (c) => p(`M30,${c.ust - 4} H90 V${c.ust + 12} Q60,${c.ust + 6} 30,${c.ust + 12} Z`, '#d8a878'),
    on: (c) => kanatSol(c, '#4a3e3a', o(c.cx - c.w / 2 + 1, c.gy + 12, 3, 4, '#f4f4f8')),
    agiz: gaga('#f0c040', 4, 6),
    el: kanatEl('#4a3e3a'),
  },
  'kar-8': {
    tur: 'dag-kecisi',
    renk: '#b89a78',
    karin: '#e6d6c0',
    w: 68,
    arka: (c) =>
      ik(P(`M48,${c.ust + 6} Q36,${c.ust - 16} 18,${c.ust - 6} Q16,${c.ust + 4} 24,${c.ust + 2} Q34,${c.ust - 4} 42,${c.ust + 10} Z`, '#8a7660') + cz(`M40,${c.ust - 4} l-3,4 M32,${c.ust - 6} l-2,5 M25,${c.ust - 4} l0,5`, '#6a5846', 1.2)) +
      ik(`<g${don(-70, 30, c.ust + 22)}>${P(`M22,${c.ust + 22} Q30,${c.ust + 12} 38,${c.ust + 22} Q30,${c.ust + 28} 22,${c.ust + 22} Z`, c.renk)}</g>`),
    on: (c) => burunlu(c, '#e6d6c0', '#4a3a3a', 11, 8) + P(`M56,${c.gy + 20} Q60,${c.gy + 32} 64,${c.gy + 20} Z`, '#8a7660'),
  },

  // ================= OTLAK HAYVANLARI (Dünya 6)
  'otlak-1': {
    tur: 'kuzu',
    renk: '#fbf3e4',
    w: 72,
    h: 80,
    ayakRenk: '#5a4a4a',
    arka: (c) =>
      [[30, c.ust + 14], [44, c.ust + 4], [60, c.ust], [76, c.ust + 4], [90, c.ust + 14], [26, 78], [94, 78], [26, 96], [94, 96]]
        .map(([x, y]) => O(x!, y!, 10, 10, c.renk))
        .join('') +
      ik(`<g${don(-20, 26, c.gy - 4)}>${O(26, c.gy - 4, 10, 5, '#8a7470')}</g>`),
    desen: (c) => o(60, c.gy + 6, 22, 20, '#efe0cc'),
  },
  'otlak-2': {
    tur: 'oglak',
    renk: '#f2ece4',
    karin: '#ffffff',
    w: 68,
    arka: (c) =>
      ik(P(`M50,${c.ust + 6} Q46,${c.ust - 8} 40,${c.ust - 10} Q44,${c.ust} 44,${c.ust + 8} Z`, '#a8988a')) +
      ik(`<g${don(-120, 26, c.gy - 6)}>${P(`M18,${c.gy - 6} Q26,${c.gy - 16} 34,${c.gy - 6} Q26,${c.gy + 2} 18,${c.gy - 6} Z`, '#c8925a')}</g>`),
    desen: (c) => p(`M10,${c.ust - 4} H60 V${c.gy - 10} Q40,${c.gy - 4} 10,${c.gy} Z`, '#c8925a') + o(84, 98, 10, 8, '#c8925a'),
    on: (c) => burunlu(c, '#fbf6f0', '#b07a7a', 10, 7),
  },
  'otlak-3': {
    tur: 'buzagi',
    renk: '#fbfbf6',
    w: 74,
    arka: (c) =>
      ik(O(42, c.ust + 4, 3.6, 4.4, '#e6d6b8')) +
      ik(`<g${don(-10, 26, c.gy - 8)}>${P(`M16,${c.gy - 8} Q26,${c.gy - 16} 36,${c.gy - 8} Q26,${c.gy - 2} 16,${c.gy - 8} Z`, '#5a4a52')}${o(26, c.gy - 8, 5, 2.6, '#ffb6c2')}</g>`),
    desen: (c) => p(`M58,${c.ust - 4} H110 V${c.gy - 4} Q86,${c.gy + 2} 70,${c.gy - 10} Q62,${c.ust + 8} 58,${c.ust - 4} Z`, '#5a4a52') + o(34, 100, 9, 7, '#5a4a52'),
    on: (c) => O(60, c.gy + 12, 15, 10, '#ffc2cc') + o(54, c.gy + 11, 2, 2.6, '#c46a7a') + o(66, c.gy + 11, 2, 2.6, '#c46a7a'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 5 }),
  },
  'otlak-4': {
    tur: 'tay',
    renk: '#a86a40',
    karin: '#d8a678',
    w: 66,
    h: 86,
    arka: (c) => kulakSivri(42, c.ust + 6, 12, 20, -8, c.renk, '#d8a678'),
    desen: (c) => p(`M40,${c.ust - 4} Q60,${c.ust + 24} 80,${c.ust - 4} Z`, '#4a3028') + p(`M56,${c.ust + 14} L64,${c.ust + 14} L60,${c.ust + 26} Z`, '#fff4e6'),
    ust: (c) => P(`M50,${c.ust + 4} Q56,${c.ust - 10} 66,${c.ust - 4} Q72,${c.ust + 6} 64,${c.ust + 14} Q60,${c.ust + 6} 54,${c.ust + 12} Z`, '#4a3028'),
    on: (c) => burunlu(c, '#d8a678', '#4a3028', 13, 9),
  },
  'otlak-5': {
    tur: 'domuz-yavrusu',
    renk: '#ffb4c2',
    karin: '#ffd2da',
    w: 74,
    h: 78,
    arka: (c) => ik(P(`M28,${c.ust + 18} L30,${c.ust - 2} L46,${c.ust + 8} Z`, c.renk)),
    on: (c) => O(60, c.gy + 10, 9, 7, '#ff8fa8') + o(57, c.gy + 10, 1.8, 2.6, '#c45a74') + o(63, c.gy + 10, 1.8, 2.6, '#c45a74'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 7 }),
    ayakRenk: '#e88aa0',
  },
  'otlak-6': {
    tur: 'civciv',
    renk: '#ffe066',
    karin: '#fff2b0',
    w: 60,
    h: 66,
    ayak: 'kus',
    arka: (c) => P(`M56,${c.ust + 4} Q52,${c.ust - 8} 58,${c.ust - 8} Q60,${c.ust - 2} 62,${c.ust - 9} Q68,${c.ust - 6} 64,${c.ust + 4} Z`, c.renk),
    on: (c) => kanatSol(c, '#f2cc4a'),
    agiz: gaga('#ff9a3c', 3.6, 5),
    el: kanatEl('#f2cc4a'),
  },
  'otlak-7': {
    tur: 'sipa',
    renk: '#a8a0a8',
    karin: '#e4dee2',
    w: 66,
    arka: (c) => kulakUzun(44, c.ust + 10, 13, 34, -24, c.renk, '#e4dee2', '#4a4248') + sag(kulakUzun(44, c.ust + 10, 13, 34, -24, c.renk, '#e4dee2', '#4a4248')),
    ust: (c) => P(`M54,${c.ust + 2} Q60,${c.ust - 8} 66,${c.ust + 2} Q60,${c.ust + 6} 54,${c.ust + 2} Z`, '#4a4248'),
    on: (c) => burunlu(c, '#f4f0f2', '#4a4248', 13, 9),
  },
  'otlak-8': {
    tur: 'tavsan',
    renk: '#b4845c',
    karin: '#f2e0cc',
    w: 66,
    h: 80,
    arka: (c) =>
      kulakUzun(46, c.ust + 10, 14, 38, -6, c.renk, '#f2c8c0') +
      sag(`<g${don(70, 46, c.ust + 10)}>${kulakUzun(46, c.ust + 10, 14, 34, 0, c.renk, '#f2c8c0')}</g>`),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#6a4030'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 1 }),
  },

  // ================= ORMAN KEMİRGENLERİ (Dünya 7)
  'kemirgen-1': {
    tur: 'cizgili-sincap',
    renk: '#c8844a',
    karin: '#f2dcc0',
    w: 66,
    arka: (c) =>
      P('M32,104 Q6,100 10,70 Q14,52 26,56 Q18,70 22,84 Q26,96 36,96 Z', '#a86a38') + cz('M14,72 Q16,86 24,96', '#4a3028', 2) +
      kulakYuvarlak(38, c.ust + 8, 6, c.renk, '#f2c8b4'),
    desen: (c) =>
      ik(cz(`M26,${c.gy + 4} Q30,${c.gy + 24} 34,${c.alt - 6}`, '#4a3028', 2.4) + cz(`M31,${c.gy + 4} Q35,${c.gy + 22} 38,${c.alt - 6}`, '#fff4e6', 2)) +
      ik(cz(`M40,${c.gy - 3} L50,${c.gy - 1}`, '#4a3028', 1.6)) + cz(`M60,${c.ust} V${c.gy - 12}`, '#4a3028', 2.2),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#4a3028'),
  },
  'kemirgen-2': {
    tur: 'kizil-sincap',
    renk: '#d4602e',
    karin: '#f6e2c8',
    w: 64,
    arka: (c) =>
      P('M34,106 Q-2,104 6,62 Q12,32 34,36 Q22,48 22,66 Q22,92 38,96 Z', '#e0743a') +
      kulakSivri(40, c.ust + 10, 13, 18, -6, c.renk, '#f6c2a0') +
      ik(cz(`M40,${c.ust - 7} l-2,-7 M40,${c.ust - 7} l2,-7`, '#b4481e', 2, don(-6, 40, c.ust + 10))),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#4a2418'),
  },
  'kemirgen-3': {
    tur: 'findik-faresi',
    renk: '#e0a050',
    karin: '#fbe8c8',
    w: 64,
    h: 76,
    goz: { r: 6.4 },
    arka: (c) => P('M34,108 Q8,116 6,96 Q6,84 16,84 Q14,94 20,98 Q26,102 36,100 Z', '#e8b468') + kulakYuvarlak(36, c.ust + 6, 9, c.renk, '#f6c8a8'),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#c46a5a') + biyik(c, '#c49060'),
  },
  'kemirgen-4': {
    tur: 'hamster',
    renk: '#e8a868',
    karin: '#fff6ea',
    w: 80,
    h: 74,
    arka: (c) => kulakYuvarlak(36, c.ust + 8, 6.5, c.renk, '#f6c2a8'),
    desen: (c) => o(60, c.alt - 4, 30, 26, '#fff6ea') + p(`M60,${c.ust - 2} Q54,${c.gy - 10} 60,${c.gy - 4} Q66,${c.gy - 10} 60,${c.ust - 2} Z`, '#fff6ea'),
    on: (c) => ik(O(38, c.gy + 12, 11, 9, '#fff0dc')) + P(`M57,${c.gy + 6} Q60,${c.gy + 4} 63,${c.gy + 6} Q60,${c.gy + 9} 57,${c.gy + 6} Z`, '#d47a7a'),
    yanak: false,
  },
  'kemirgen-5': {
    tur: 'gerbil',
    renk: '#d8b88a',
    karin: '#fbf4ea',
    w: 62,
    h: 86,
    arka: (c) => cz('M36,108 Q12,118 8,96 Q6,80 12,70', kh(c.renk, 0.1), 3) + P('M12,70 Q6,62 10,58 Q16,60 14,70 Z', '#8a7058') + ik(`<g${don(-20, 38, c.ust + 10)}>${O(38, c.ust + 10, 7, 10, c.renk)}${o(38, c.ust + 10, 3.6, 6, '#f2c8b4')}</g>`),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#c46a5a') + biyik(c, '#b49a78'),
  },
  'kemirgen-6': {
    tur: 'kobay',
    renk: '#fbf3e6',
    w: 80,
    h: 70,
    arka: (c) => ik(`<g${don(-30, 30, c.ust + 12)}>${O(30, c.ust + 12, 7, 5, '#c8783e')}</g>`),
    desen: (c) => p(`M10,${c.ust - 4} H56 Q52,${c.gy} 42,${c.gy + 8} Q24,${c.gy + 12} 10,${c.gy + 4} Z`, '#c8783e') + p(`M70,${c.ust - 4} H110 V${c.gy + 2} Q90,${c.gy + 4} 80,${c.gy - 6} Z`, '#4a3a40') + o(88, c.alt - 6, 14, 10, '#c8783e'),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#c46a7a'),
  },
  'kemirgen-7': {
    tur: 'ucan-sincap',
    renk: '#a89888',
    karin: '#f4ece4',
    w: 66,
    goz: { r: 6.8 },
    arka: (c) =>
      P(`M30,${c.gy + 4} Q14,${c.gy + 20} 18,${c.alt - 6} Q28,${c.alt - 12} 36,${c.alt - 4} Z`, '#8e7e70') +
      P(`M90,${c.gy + 4} Q106,${c.gy + 20} 102,${c.alt - 6} Q92,${c.alt - 12} 84,${c.alt - 4} Z`, '#8e7e70') +
      P('M50,110 Q40,124 28,122 Q34,114 46,104 Z', '#8e7e70') +
      kulakYuvarlak(38, c.ust + 8, 6, c.renk, '#f2c8b4'),
    desen: (c) => ik(o(46, c.gy, 10, 10, '#6e5e52', ' opacity=".5"')),
    on: (c) => P(`M57,${c.gy + 7} Q60,${c.gy + 5} 63,${c.gy + 7} Q60,${c.gy + 10} 57,${c.gy + 7} Z`, '#4a3a3a'),
  },
  'kemirgen-8': {
    tur: 'dag-sicani',
    renk: '#9a7050',
    karin: '#d8b892',
    w: 80,
    h: 84,
    arka: (c) => kulakYuvarlak(34, c.ust + 12, 5.5, c.renk, '#6e4e36') + P('M36,108 Q24,118 16,110 Q24,106 30,100 Z', '#6e4e36'),
    desen: (c) => p(`M10,${c.ust - 4} H110 V${c.gy - 6} Q60,${c.gy - 14} 10,${c.gy - 6} Z`, '#7a563c'),
    on: (c) => burunlu(c, '#e6d0b0', '#3b2a2a', 13, 9),
    agiz: disli,
  },

  // ================= KUTUP CANLILARI (Dünya 8)
  'kutup-1': {
    tur: 'penguen',
    renk: '#3b4a6a',
    w: 68,
    h: 86,
    ayak: 'perde',
    ayakRenk: '#ff9a3c',
    desen: (c) => p(`M60,${c.gy - 16} Q40,${c.gy - 20} 34,${c.gy - 4} Q26,${c.alt - 20} 60,${c.alt + 4} Q94,${c.alt - 20} 86,${c.gy - 4} Q80,${c.gy - 20} 60,${c.gy - 16} Z`, '#f6f6fb'),
    on: (c) => kanatSol(c, '#2e3a56'),
    agiz: gaga('#ff9a3c', 4.5, 6),
    el: yuzgecEl('#2e3a56'),
  },
  'kutup-2': {
    tur: 'fok-yavrusu',
    renk: '#f4f4fa',
    karin: '#ffffff',
    w: 78,
    h: 70,
    ayak: 'yok',
    arka: () => ik(P('M30,108 Q16,118 10,112 Q16,104 30,100 Z', '#dcdce8')),
    on: (c) => ik(O(53, c.gy + 12, 7, 5.5, '#ffffff')) + P(`M56.5,${c.gy + 6} Q60,${c.gy + 4} 63.5,${c.gy + 6} Q60,${c.gy + 10} 56.5,${c.gy + 6} Z`, '#3b3a4a') + biyik(c, '#b8b8c8'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 5 }),
    el: yuzgecEl('#dcdce8'),
  },
  'kutup-3': {
    tur: 'kutup-tilkisi',
    renk: '#f2f4fa',
    karin: '#ffffff',
    w: 70,
    arka: (c) =>
      P('M34,108 Q2,112 4,82 Q8,66 22,70 Q14,84 20,96 Q26,100 38,98 Z', '#e4e8f2') +
      kulakSivri(38, c.ust + 12, 18, 22, -18, c.renk, '#d8dcea'),
    desen: (c) => ik(p(`M10,${c.gy + 2} L30,${c.gy + 6} L22,${c.gy + 12} L34,${c.gy + 16} L10,${c.gy + 20} Z`, '#ffffff')),
    on: (c) => P(`M56.5,${c.gy + 8} Q60,${c.gy + 6} 63.5,${c.gy + 8} Q60,${c.gy + 12} 56.5,${c.gy + 8} Z`, '#3b3a4a'),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 2 }),
  },
  'kutup-4': {
    tur: 'kutup-ayisi-yavrusu',
    renk: '#f5efe0',
    karin: '#fffaf0',
    w: 76,
    h: 80,
    arka: (c) => kulakYuvarlak(33, c.ust + 12, 8, c.renk, '#e0d6c0'),
    on: (c) => burunlu(c, '#fffaf0', '#3b3a4a', 13, 9),
    agiz: (c) => agizCiz({ ...c, ay: c.ay + 2 }),
  },
  'kutup-5': {
    tur: 'mors-yavrusu',
    renk: '#b8866a',
    karin: '#d8a888',
    w: 80,
    h: 76,
    ayak: 'yok',
    arka: () => ik(P('M30,108 Q16,118 10,112 Q16,104 30,100 Z', '#9a6e56')),
    on: (c) =>
      ik(O(52, c.gy + 12, 9, 7.5, '#e6bc9c')) + P(`M56,${c.gy + 5} Q60,${c.gy + 3} 64,${c.gy + 5} Q60,${c.gy + 9} 56,${c.gy + 5} Z`, '#4a3028') +
      ik(benekler('#9a6e56', [[48, c.gy + 12, 0.9], [52, c.gy + 15, 0.9], [46, c.gy + 16, 0.9]])),
    agiz: (c) => ik(P(`M54,${c.gy + 18} Q53,${c.gy + 26} 55,${c.gy + 28} Q57,${c.gy + 24} 57,${c.gy + 18} Z`, '#fffaf0')) + (c.ifade === 'normal' ? '' : agizCiz({ ...c, ay: c.gy + 21 })),
    el: yuzgecEl('#9a6e56'),
  },
  'kutup-6': {
    tur: 'deniz-papagani',
    renk: '#3a3a52',
    karin: '#f6f6fa',
    w: 68,
    h: 80,
    ayak: 'perde',
    ayakRenk: '#ff8a3c',
    desen: (c) => ik(p(`M60,${c.gy - 12} Q38,${c.gy - 14} 34,${c.gy + 2} Q36,${c.gy + 14} 60,${c.gy + 14} Z`, '#f6f6fa')) + o(60, c.alt - 8, 22, 20, '#f6f6fa'),
    on: (c) => kanatSol(c, '#2c2c40'),
    agiz: (c) => {
      const y = c.gy + 5;
      const acik = c.ifade === 'sevinc' || c.ifade === 'saskin';
      return (
        P(`M51,${y} Q60,${y - 4} 69,${y} L60,${y + 13} Z`, '#ff8a3c') +
        p(`M53.5,${y + 3} L66.5,${y + 3} L65,${y + 5.4} L55,${y + 5.4} Z`, '#ffd24a') +
        p(`M52,${y + 0.4} Q60,${y - 3} 68,${y + 0.4} L67,${y + 2} Q60,${y - 1} 53,${y + 2} Z`, '#8a96b0') +
        (acik ? o(60, y + 14, 3, 1.6, '#7a2e45') : '')
      );
    },
    el: yuzgecEl('#2c2c40'),
  },
  'kutup-7': {
    tur: 'kar-baykusu',
    renk: '#f8f8fc',
    karin: '#ffffff',
    w: 74,
    goz: { r: 6.2, dx: 15 },
    ayak: 'kus',
    ayakRenk: '#c4c0d0',
    desen: (c) =>
      [[34, c.ust + 22], [86, c.ust + 22], [30, 96], [90, 96], [42, 106], [78, 106], [50, c.ust + 8], [70, c.ust + 8]]
        .map(([x, y]) => cz(`M${x! - 2.5},${y} q2.5,2 5,0`, '#6a6680', 1.6))
        .join(''),
    on: (c) => ik(O(45, c.gy, 12, 12, '#ffffff')),
    agiz: gaga('#4a4658', 3.6, 6),
    el: kanatEl('#e6e6f0'),
  },
  'kutup-8': {
    tur: 'ren-geyigi-yavrusu',
    renk: '#8a6a52',
    karin: '#efe6d8',
    w: 68,
    arka: (c) =>
      ik(cz(`M48,${c.ust + 6} L42,${c.ust - 14} M44,${c.ust - 4} L34,${c.ust - 10} M43,${c.ust - 10} L48,${c.ust - 20}`, '#c8a878', 3.4)) +
      ik(`<g${don(-60, 30, c.ust + 18)}>${P(`M22,${c.ust + 18} Q30,${c.ust + 6} 38,${c.ust + 18} Q30,${c.ust + 24} 22,${c.ust + 18} Z`, c.renk)}</g>`),
    desen: (c) => p(`M10,${c.alt} Q20,${c.gy + 18} 40,${c.gy + 24} L46,${c.gy + 30} L52,${c.gy + 24} L60,${c.gy + 30} L68,${c.gy + 24} L74,${c.gy + 30} L80,${c.gy + 24} Q100,${c.gy + 18} 110,${c.alt} Z`, '#efe6d8'),
    on: (c) => burunlu(c, '#d8c4a8', '#3b2a2a', 12, 8),
  },
};

/** Bilinmeyen kimlik için yedek: yalın, sıcak bir fasulye dost. */
const VARSAYILAN: Tur = {
  tur: 'varsayilan',
  renk: '#d8b8f0',
  karin: '#efe2fa',
  arka: (c) => kulakYuvarlak(38, c.ust + 6, 6, c.renk),
};

// ---------------------------------------------------------------- dışa açık

const AILELER: readonly Aile[] = ['bocek', 'gol', 'kus', 'magara', 'kar', 'otlak', 'kemirgen', 'kutup'];

/** 64 dostun sıralı listesi (aile sırası dünya sırasıdır). */
export const DOST_LISTESI: readonly DostBilgi[] = AILELER.flatMap((aile) =>
  [1, 2, 3, 4, 5, 6, 7, 8].map((sira): DostBilgi => {
    const id = `${aile}-${sira}`;
    const t = TURLER[id]!;
    return { id, aile, sira, tur: t.tur, renk: t.renk };
  }),
);

/** Kimlik tanınıyor mu? */
export function dostVarMi(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(TURLER, id);
}

function ayakCiz(c: Olcu, t: Tur): string {
  const tip = t.ayak ?? 'yuvarlak';
  if (tip === 'yok') return '';
  const renk = t.ayakRenk ?? (tip === 'kus' ? AYAK_KUS : kh(c.renk, 0.18));
  const y = c.alt - 1;
  if (tip === 'kus') {
    return ik(cz(`M46,${y - 3} V${y + 3} M46,${y + 3} l-4,3 M46,${y + 3} l0,4 M46,${y + 3} l4,3`, renk, 2.2));
  }
  if (tip === 'perde') {
    return ik(P(`M38,${y + 5} Q40,${y - 4} 46,${y - 4} Q52,${y - 4} 54,${y + 5} Q50,${y + 2} 46,${y + 5} Q42,${y + 2} 38,${y + 5} Z`, renk));
  }
  return ik(O(45, y, 9, 5, renk));
}

/**
 * Bir fener dostunun SVG dizesi.
 * @param id `bocek-1` … `kutup-8`; bilinmeyen kimlikte varsayılan dost çizilir.
 * @param ifade normal | sevinc | saskin | uyku
 * @param renkSecimi Dünya 8 renkli fener: A (mavi, yuvarlak cam) / B (turuncu, elmas cam). Verilmezse kehribar fener.
 */
export function dostSvg(id: string, ifade: Ifade = 'normal', renkSecimi?: RenkSecimi): string {
  const t = TURLER[id] ?? VARSAYILAN;
  const guvenliId = dostVarMi(id) ? id : 'varsayilan';
  const w = t.w ?? 70;
  const h = t.h ?? 84;
  const alt = 116;
  const ust = alt - h;
  const gy = t.goz?.y ?? Math.round(ust + h * 0.5);
  const c: Olcu = {
    id: guvenliId,
    cx: 60,
    w,
    h,
    ust,
    alt,
    gy,
    gx: t.goz?.dx ?? Math.round(w * 0.2),
    gr: t.goz?.r ?? 5.6,
    ay: gy + 12,
    renk: t.renk,
    ifade,
  };
  const yol = govdeYolu(c);
  const kirpId = `govde-${guvenliId}`;
  const karin = t.karin ? o(60, alt - h * 0.24, w * 0.33, h * 0.27, t.karin) : '';
  const golge = o(60, alt + 4, w * 0.46, 4.5, MUR, ' opacity=".28"');
  const el = t.el ? t.el(c) : O(100, 79, 6.5, 5.5, t.elRenk ?? t.renk);
  const govde =
    `<path d="${yol}" fill="${t.renk}"/>` +
    `<g clip-path="url(#${kirpId})">${o(60, ust + 4, w * 0.3, h * 0.12, aclastir(t.renk, 0.18), ' opacity=".55"')}${karin}${t.desen ? t.desen(c) : ''}</g>` +
    `<path d="${yol}" fill="none" stroke="${koyulastir(t.renk)}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  const yuz = gozler(c) + (t.yanak === false ? '' : yanaklar(c)) + (t.agiz ? t.agiz(c) : agizCiz(c));
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" data-dost="${guvenliId}" data-ifade="${ifade}">` +
    `<defs><clipPath id="${kirpId}"><path d="${yol}"/></clipPath></defs>` +
    golge +
    (t.arka ? t.arka(c) : '') +
    govde +
    ayakCiz(c, t) +
    (t.on ? t.on(c) : '') +
    yuz +
    (t.ust ? t.ust(c) : '') +
    fenerCiz(renkSecimi, ifade) +
    el +
    ifadeSusu(ifade) +
    `</svg>`
  );
}

/**
 * Dost animasyon süreleri (ms). Tek kaynak: `tasarim/kurallar.md` §7 "Dokunuş hissi hedefleri".
 * - `sevinc`: §7 "Dost sevinci (doğru parça) … 400 ms sürer"; koddaki karşılığı `SEVINC_MS`
 *   (oyun/src/tahta/zamanlama.ts), oradan okunur, burada yeniden yazılmaz.
 * - `titreme`, `nefes`: §7'de karşılığı YOK; mevcut değer korunur, §7'ye eklenmesi için
 *   Ajan 05'e istek bırakıldı (ofis/istekler/2026-12-04-25-dost-titreme-nefes-suresi.md).
 *   §7'ye girince buradaki sayılar oradaki değerle değiştirilir.
 */
export const DOST_SURELERI = {
  sevinc: SEVINC_MS,
  titreme: 360,
  nefes: 3200,
} as const;

/**
 * Dost animasyonları için CSS. Animasyon, SVG'yi saran öğeye sınıfla verilir:
 * `dost dost--sevinc` (tek zıplama), `dost dost--saskin` (3 küçük titreme),
 * `dost dost--uyku` (sürekli yavaş nefes). Süreler `.dost` üzerindeki CSS değişkenlerinden
 * (`--dost-sevinc`, `--dost-titreme`, `--dost-nefes`) okunur; değerleri `DOST_SURELERI`.
 * Hareket azaltma tercihinde (§7): zıplama yerine yerinde hafif parlama, titreme ve nefes kapalı.
 */
export function dostAnimasyonCss(): string {
  const s = DOST_SURELERI;
  return `
.dost{display:inline-block;transform-origin:50% 92%;will-change:transform;--dost-sevinc:${s.sevinc}ms;--dost-titreme:${s.titreme}ms;--dost-nefes:${s.nefes}ms}
.dost--sevinc{animation:dost-zipla var(--dost-sevinc) cubic-bezier(.2,.8,.2,1) 1}
.dost--saskin{animation:dost-titre var(--dost-titreme) ease-in-out 1}
.dost--uyku{animation:dost-nefes var(--dost-nefes) ease-in-out infinite}
@keyframes dost-zipla{0%{transform:translateY(0) scale(1,1)}16%{transform:translateY(0) scale(1.08,.9)}48%{transform:translateY(-16%) scale(.95,1.07)}74%{transform:translateY(0) scale(1.06,.94)}88%{transform:translateY(-2%) scale(.99,1.01)}100%{transform:translateY(0) scale(1,1)}}
@keyframes dost-titre{0%,100%{transform:translateX(0) rotate(0)}17%{transform:translateX(-4%) rotate(-3deg)}34%{transform:translateX(4%) rotate(3deg)}51%{transform:translateX(-3%) rotate(-2deg)}68%{transform:translateX(3%) rotate(2deg)}85%{transform:translateX(-1%) rotate(0)}}
@keyframes dost-nefes{0%,100%{transform:scale(1,1)}50%{transform:scale(1.025,.965)}}
@keyframes dost-parla{0%,100%{filter:none}50%{filter:brightness(1.18)}}
@media (prefers-reduced-motion:reduce){.dost{will-change:auto}.dost--saskin,.dost--uyku{animation:none}.dost--sevinc{animation:dost-parla var(--dost-sevinc) ease-in-out 1}}
`.trim();
}
