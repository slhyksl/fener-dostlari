// Ortam karoları ve dünya arka planları (Ajan 26). Üslup: sanat/STIL.md.
// Her karo 64×64 viewBox içinde, kendi kendine yeten bir SVG dizesidir
// (xmlns var; dış referans, yazı tipi, @import yok). Sayılar yol olarak çizilir.
// Yalnızca silinebilir TypeScript.

import { ORTAK, dunyaPaleti, koyulastir, aclastir, karistir, type DunyaPaleti } from './palet.ts';

export type KaroTuru =
  | 'karanlik'
  | 'aydinlik'
  | 'engel'
  | 'kutuk'
  | 'sayili'
  | 'su'
  | 'baykus'
  | 'ayna'
  | 'cit'
  | 'kovuk'
  | 'cicek'
  | 'not';

export type EngelCesidi = 'cali' | 'kaya' | 'kutuk';
export type SayiDurumu = 'normal' | 'tamam' | 'asim';

/**
 * Karoya özgü ek bilgi. Kısaltma olarak düz değer de verilebilir:
 * sayili → sayı (0–4); ayna → '/' ya da '\\'; cit → '>' '<' '^' 'v';
 * kovuk → harf 'a'–'h'; cicek → 'A' | 'B'; engel → 'cali' | 'kaya' | 'kutuk'.
 */
export interface KaroEk {
  n?: number;
  yon?: string;
  harf?: string;
  renk?: 'A' | 'B';
  engel?: EngelCesidi;
  /** Su, çiçek, baykuş için: kare ışık alıyor mu. */
  aydinlik?: boolean;
  /** Sayılı kütük durumu: tamam (yeşil + onay) / asim (mercan + kesikli halka). */
  durum?: SayiDurumu;
}

const BOYUT = 64;
const SW = 2;

const kon = (r: string, w = SW): string =>
  `fill="${r}" stroke="${koyulastir(r)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const P = (d: string, r: string, ek = ''): string => `<path d="${d}" ${kon(r)}${ek}/>`;
const O = (cx: number, cy: number, rx: number, ry: number, r: string, ek = ''): string =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${kon(r)}${ek}/>`;
const p = (d: string, r: string, ek = ''): string => `<path d="${d}" fill="${r}"${ek}/>`;
const o = (cx: number, cy: number, rx: number, ry: number, r: string, ek = ''): string =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${r}"${ek}/>`;
const cz = (d: string, r: string, w = SW, ek = ''): string =>
  `<path d="${d}" fill="none" stroke="${r}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${ek}/>`;

const svg = (icerik: string, ad: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOYUT} ${BOYUT}" width="${BOYUT}" height="${BOYUT}" data-karo="${ad}">${icerik}</svg>`;

// ---------------------------------------------------------------- tabanlar

/** Kareler arası gece zemini + yuvarlak köşeli kare. */
function karanlikTaban(pl: DunyaPaleti): string {
  return (
    `<rect width="64" height="64" fill="${pl.zemin}"/>` +
    `<rect x="2" y="2" width="60" height="60" rx="8" fill="${pl.karanlikKare}" stroke="${pl.karanlikKenar}" stroke-width="1"/>` +
    o(18, 20, 6, 3, pl.karanlikDoku, ' opacity=".55"') +
    o(44, 46, 7, 3.4, pl.karanlikDoku, ' opacity=".55"') +
    o(46, 16, 3, 1.6, pl.karanlikDoku, ' opacity=".45"')
  );
}

function aydinlikTaban(pl: DunyaPaleti): string {
  const gid = `ay-${pl.no}`;
  return (
    `<defs><radialGradient id="${gid}" cx="50%" cy="45%" r="62%">` +
    `<stop offset="0" stop-color="${pl.aydinlikAcik}"/><stop offset="1" stop-color="${pl.aydinlikKare}"/></radialGradient></defs>` +
    `<rect width="64" height="64" fill="${pl.zemin}"/>` +
    `<rect x="2" y="2" width="60" height="60" rx="8" fill="url(#${gid})" stroke="${pl.aydinlikKenar}" stroke-width="1"/>` +
    cz('M9,4.5 H55', aclastir(pl.aydinlikAcik, 0.5), 1, ' opacity=".8"') +
    o(18, 20, 6, 3, pl.aydinlikDoku, ' opacity=".5"') +
    o(44, 46, 7, 3.4, pl.aydinlikDoku, ' opacity=".5"') +
    o(46, 16, 3, 1.6, pl.aydinlikDoku, ' opacity=".4"')
  );
}

/** Engel altı: zemin rengine gömülü koyu kare (ışık almaz). */
function engelTaban(pl: DunyaPaleti): string {
  return (
    `<rect width="64" height="64" fill="${pl.zemin}"/>` +
    `<rect x="2" y="2" width="60" height="60" rx="8" fill="${karistir(pl.karanlikKare, pl.zemin, 0.55)}"/>`
  );
}

// ---------------------------------------------------------------- engeller

function cali(pl: DunyaPaleti): string {
  return (
    o(32, 54, 24, 4, ORTAK.murekkep, ' opacity=".3"') +
    O(20, 38, 13, 13, pl.engelKoyu) +
    O(44, 38, 13, 13, pl.engelKoyu) +
    O(32, 28, 15, 15, pl.engel) +
    O(19, 42, 11, 11, pl.engel) +
    O(45, 42, 11, 11, pl.engel) +
    O(32, 44, 13, 10, pl.engel) +
    o(28, 22, 5, 3.4, pl.engelAcik, ' opacity=".85"') +
    o(16, 37, 3.4, 2.4, pl.engelAcik, ' opacity=".75"') +
    o(42, 36, 3, 2, pl.engelAcik, ' opacity=".7"') +
    o(24, 46, 1.8, 1.8, pl.vurgu, ' opacity=".9"') +
    o(40, 30, 1.6, 1.6, pl.vurgu, ' opacity=".9"')
  );
}

function kaya(pl: DunyaPaleti, karli: boolean): string {
  return (
    o(32, 54, 24, 4, ORTAK.murekkep, ' opacity=".3"') +
    P('M10,50 Q8,34 18,26 Q26,14 38,16 Q52,18 55,32 Q58,46 52,52 Q32,56 10,50 Z', pl.kaya) +
    P('M38,50 Q46,40 54,44 Q56,50 52,52 Z', pl.kayaKoyu) +
    cz('M22,30 Q28,24 34,24', pl.kayaAcik, 2.4) +
    cz('M28,40 l6,4 M40,30 l3,6', pl.kayaKoyu, 1.4) +
    (karli ? P('M14,30 Q22,16 38,16 Q50,18 54,30 Q46,26 40,30 Q32,24 24,30 Q18,28 14,30 Z', '#f4f8ff') : '')
  );
}

function kutukGovde(pl: DunyaPaleti): string {
  return (
    o(32, 56, 24, 4, ORTAK.murekkep, ' opacity=".3"') +
    P('M10,22 V48 Q32,60 54,48 V22 Z', pl.kutuk) +
    cz('M18,30 V50 M30,32 V54 M42,30 V52', pl.kutukKoyu, 1.4) +
    O(32, 22, 22, 11, pl.kutukUst) +
    `<ellipse cx="32" cy="22" rx="15" ry="7" fill="none" stroke="${karistir(pl.kutukUst, pl.kutuk, 0.35)}" stroke-width="1.2"/>` +
    `<ellipse cx="32" cy="22" rx="8" ry="3.6" fill="none" stroke="${karistir(pl.kutukUst, pl.kutuk, 0.35)}" stroke-width="1.2"/>`
  );
}

/** Dünyanın varsayılan engel çeşidi. */
export function dunyaEngeli(dunya: number): EngelCesidi {
  return ({ 1: 'cali', 2: 'cali', 3: 'cali', 4: 'kaya', 5: 'kaya', 6: 'cali', 7: 'kutuk', 8: 'kaya' } as Record<number, EngelCesidi>)[dunya] ?? 'cali';
}

// ---------------------------------------------------------------- sayılar (yol)

/** 0–4 rakamlarının yolları, 64'lük karoda (32,24) merkezli, yaklaşık 22 birim boy. */
const RAKAM: Record<number, string> = {
  0: 'M32,13 C40,13 41,19 41,24 C41,29 40,35 32,35 C24,35 23,29 23,24 C23,19 24,13 32,13 Z',
  1: 'M26,18 L33,13 V35 M26,35 H40',
  2: 'M24,18 Q26,13 32,13 Q40,13 40,20 Q40,25 24,35 H41',
  3: 'M24,15 Q32,11 38,15 Q42,20 32,23.5 Q42,24 41,30 Q38,37 24,33',
  4: 'M36,35 V13 L23,29 H42',
};

/**
 * Sayılı kütük karosu. Sayı yazı tipiyle değil, kalın yolla çizilir (her cihazda aynı).
 * @param durum tamam: yeşil halka + onay işareti; asim: mercan kesikli halka + ünlem.
 */
export function sayiliKutukSvg(n: number, dunya = 1, durum: SayiDurumu = 'normal'): string {
  const pl = dunyaPaleti(dunya);
  const sayi = Math.max(0, Math.min(4, Math.round(n)));
  let isaret = '';
  if (durum === 'tamam') {
    isaret =
      `<ellipse cx="32" cy="24" rx="20" ry="16" fill="none" stroke="${ORTAK.basari}" stroke-width="2.4"/>` +
      `<circle cx="52" cy="50" r="8" ${kon(ORTAK.basari, 1.6)}/>` + cz('M48,50 l3,3 l5,-6', ORTAK.murekkep, 2.2);
  } else if (durum === 'asim') {
    isaret =
      `<ellipse cx="32" cy="24" rx="20" ry="16" fill="none" stroke="${ORTAK.hata}" stroke-width="2.4" stroke-dasharray="4 3"/>` +
      `<circle cx="52" cy="50" r="8" ${kon(ORTAK.hata, 1.6)}/>` + cz('M52,45 V51', ORTAK.murekkep, 2.4) + `<circle cx="52" cy="55" r="1.4" fill="${ORTAK.murekkep}"/>`;
  }
  return svg(
    engelTaban(pl) +
      kutukGovde(pl) +
      // sayının açık ince halesi (kütük üstünde de, kenarda da okunur)
      cz(RAKAM[sayi]!, pl.kutukUst, 8.5) +
      cz(RAKAM[sayi]!, pl.kutukSayi, 5) +
      isaret,
    `sayili-${sayi}`,
  );
}

// ---------------------------------------------------------------- özel karolar

function su(pl: DunyaPaleti, aydinlik: boolean): string {
  // Su her dünyada aynı göl mavisidir (Dünya 2 paleti); kural sonraki dünyalarda da görünür.
  const gol = dunyaPaleti(2);
  const renk = aydinlik ? karistir(gol.ozel, pl.aydinlikAcik, 0.45) : karistir(gol.ozel, pl.karanlikKare, 0.55);
  const parilti = aydinlik ? pl.aydinlikAcik : gol.ozelAcik;
  return (
    (aydinlik ? aydinlikTaban(pl) : karanlikTaban(pl)) +
    P('M8,32 Q8,10 30,10 Q56,10 56,30 Q56,54 32,54 Q8,54 8,32 Z', renk) +
    cz('M18,26 Q24,22 30,26 Q36,30 42,26', parilti, 2, ' opacity=".85"') +
    cz('M22,38 Q28,34 34,38 Q40,42 46,38', parilti, 2, ' opacity=".7"') +
    o(44, 18, 2.4, 1.4, '#ffffff', ' opacity=".8"')
  );
}

function baykus(pl: DunyaPaleti, uyanik: boolean): string {
  const tuy = dunyaPaleti(3).ozel;
  const karin = dunyaPaleti(3).ozelAcik;
  const goz = uyanik
    ? `<circle cx="25" cy="30" r="4" fill="#fffaf0" stroke="${ORTAK.murekkep}" stroke-width="1.4"/><circle cx="39" cy="30" r="4" fill="#fffaf0" stroke="${ORTAK.murekkep}" stroke-width="1.4"/>` +
      o(25, 30.5, 2, 2, ORTAK.murekkep) + o(39, 30.5, 2, 2, ORTAK.murekkep)
    : cz('M21,30 Q25,33 29,30 M35,30 Q39,33 43,30', ORTAK.murekkep, 2);
  return (
    (uyanik ? aydinlikTaban(pl) : karanlikTaban(pl)) +
    o(32, 56, 16, 3, ORTAK.murekkep, ' opacity=".3"') +
    P('M18,22 L16,10 L26,17 Z', tuy) + P('M46,22 L48,10 L38,17 Z', tuy) +
    P('M32,12 C46,12 50,24 50,36 C50,50 42,56 32,56 C22,56 14,50 14,36 C14,24 18,12 32,12 Z', tuy) +
    o(32, 44, 11, 10, karin) +
    O(25, 30, 7, 7, karin) + O(39, 30, 7, 7, karin) +
    goz +
    P('M30,35 L34,35 L32,39 Z', '#e8a03c') +
    (uyanik
      ? `<circle cx="32" cy="34" r="27" fill="none" stroke="${ORTAK.hata}" stroke-width="2.6" stroke-dasharray="5 4"/>`
      : cz('M46,14 h5 l-5,5 h5', '#c9c4ff', 1.6) + cz('M53,6 h3.4 l-3.4,3.4 h3.4', '#c9c4ff', 1.3))
  );
}

function ayna(pl: DunyaPaleti, yon: string): string {
  const kristal = dunyaPaleti(4).ozel;
  const acik = dunyaPaleti(4).ozelAcik;
  // '/' sol alttan sağ üste; '\' için yatay ayna.
  const g = yon === '\\' ? ' transform="matrix(-1 0 0 1 64 0)"' : '';
  return (
    karanlikTaban(pl) +
    `<g${g}>` +
    o(32, 34, 26, 6, kristal, ' opacity=".18" transform="rotate(-45 32 32)"') +
    P('M8,50 L14,56 L56,14 L50,8 Z', kristal) +
    p('M11,51 L50,12 L52,14 L13,53 Z', acik, ' opacity=".9"') +
    P('M6,58 L6,48 L16,58 Z', karistir(kristal, pl.karanlikKare, 0.5)) +
    P('M58,6 L58,16 L48,6 Z', karistir(kristal, pl.karanlikKare, 0.5)) +
    o(40, 22, 2, 2, '#ffffff') +
    `</g>`
  );
}

function cit(pl: DunyaPaleti, yon: string): string {
  const aci = ({ '>': 0, v: 90, '<': 180, '^': 270 } as Record<string, number>)[yon] ?? 0;
  const ahsap = dunyaPaleti(6).ozel;
  return (
    engelTaban(pl) +
    `<g transform="rotate(${aci} 32 32)">` +
    // direkler (ok yönüne dik çit)
    P('M8,10 h7 v44 h-7 Z', ahsap) +
    P('M49,10 h7 v44 h-7 Z', ahsap) +
    P('M6,18 H58 v6 H6 Z', karistir(ahsap, pl.zemin, 0.2)) +
    P('M6,40 H58 v6 H6 Z', karistir(ahsap, pl.zemin, 0.2)) +
    // büyük çift ok: yön şekille okunur
    P('M18,20 L32,32 L18,44 L18,37 L24,32 L18,27 Z', ORTAK.metinAcik) +
    P('M32,20 L46,32 L32,44 L32,37 L38,32 L32,27 Z', ORTAK.metinAcik) +
    `</g>`
  );
}

/** İkiz kovuk çiftlerinin rengi ve şekil rozeti (harf a–h). */
export const KOVUK_ISARETLERI: Readonly<Record<string, { renk: string; sekil: string }>> = {
  a: { renk: '#ff9f5a', sekil: 'daire' },
  b: { renk: '#7fe0c8', sekil: 'ucgen' },
  c: { renk: '#c9a7ff', sekil: 'kare' },
  d: { renk: '#ffd76a', sekil: 'elmas' },
  e: { renk: '#ff8fa3', sekil: 'yildiz' },
  f: { renk: '#8fd0ff', sekil: 'kalp' },
  g: { renk: '#b8f06a', sekil: 'hilal' },
  h: { renk: '#f7f0e3', sekil: 'arti' },
};

/** 24'lük rozet içinde (12,12) merkezli şekil yolu. */
function rozetSekli(sekil: string): string {
  switch (sekil) {
    case 'daire':
      return 'M12,6 A6,6 0 1,1 12,18 A6,6 0 1,1 12,6 Z';
    case 'ucgen':
      return 'M12,5.5 L18.5,17.5 H5.5 Z';
    case 'kare':
      return 'M6.5,6.5 H17.5 V17.5 H6.5 Z';
    case 'elmas':
      return 'M12,4.5 L19,12 L12,19.5 L5,12 Z';
    case 'yildiz':
      return 'M12,4.5 L14.2,9.6 L19.6,9.9 L15.4,13.3 L16.8,18.6 L12,15.6 L7.2,18.6 L8.6,13.3 L4.4,9.9 L9.8,9.6 Z';
    case 'kalp':
      return 'M12,18.5 C5,13.5 5,7 9,6.5 C10.8,6.3 12,7.8 12,9 C12,7.8 13.2,6.3 15,6.5 C19,7 19,13.5 12,18.5 Z';
    case 'hilal':
      return 'M15,5.5 A7,7 0 1,0 15,18.5 A5.4,5.4 0 1,1 15,5.5 Z';
    default:
      return 'M10,5.5 H14 V10 H18.5 V14 H14 V18.5 H10 V14 H5.5 V10 H10 Z';
  }
}

function kovuk(pl: DunyaPaleti, harf: string): string {
  const k = KOVUK_ISARETLERI[harf] ?? KOVUK_ISARETLERI.a!;
  const govde = dunyaPaleti(7).kutuk;
  return (
    engelTaban(pl) +
    o(32, 56, 24, 4, ORTAK.murekkep, ' opacity=".3"') +
    P('M10,56 Q12,30 14,10 H50 Q52,30 54,56 Z', govde) +
    cz('M20,14 Q19,34 18,54 M46,14 Q47,34 47,54', koyulastir(govde, 0.25), 1.2) +
    O(32, 34, 12, 15, dunyaPaleti(7).ozel) +
    o(32, 36, 8, 11, '#1a1020') +
    // içten gelen çift rengi
    o(32, 40, 5, 6, k.renk, ' opacity=".55"') +
    `<ellipse cx="32" cy="34" rx="12" ry="15" fill="none" stroke="${k.renk}" stroke-width="2.4"/>` +
    // şekil rozeti (renk + şekil)
    `<g transform="translate(38 38)"><circle cx="12" cy="12" r="11" ${kon(k.renk, 1.6)}/>` +
    `<path d="${rozetSekli(k.sekil)}" fill="${ORTAK.murekkep}"/></g>`
  );
}

function cicek(pl: DunyaPaleti, renk: 'A' | 'B', aydinlik: boolean): string {
  const ana = renk === 'A' ? ORTAK.renkA : ORTAK.renkB;
  const acik = renk === 'A' ? ORTAK.renkAAcik : ORTAK.renkBAcik;
  let yapraklar = '';
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    yapraklar +=
      renk === 'A'
        ? `<g transform="rotate(${a} 32 30)">${O(32, 18, 7, 9, ana)}</g>`
        : `<g transform="rotate(${a} 32 30)">${P('M32,8 L37,24 L27,24 Z', ana)}</g>`;
  }
  return (
    (aydinlik ? aydinlikTaban(pl) : karanlikTaban(pl)) +
    cz('M32,40 Q30,50 32,58', '#4f8f45', 2.6) +
    P('M32,50 Q22,44 18,50 Q24,56 32,52 Z', '#6aa85a') +
    yapraklar +
    O(32, 30, 6.5, 6.5, acik) +
    // merkez işareti: A daire, B elmas (renk körü için ikinci ipucu)
    (renk === 'A' ? o(32, 30, 2.6, 2.6, koyulastir(ana, 0.4)) : p('M32,26.5 L35.5,30 L32,33.5 L28.5,30 Z', koyulastir(ana, 0.4)))
  );
}

function notYapragi(pl: DunyaPaleti): string {
  return (
    karanlikTaban(pl) +
    `<g transform="rotate(-30 32 32)">` +
    P('M32,14 C46,20 46,40 32,50 C18,40 18,20 32,14 Z', ORTAK.notYaprak) +
    cz('M32,18 V48 M32,28 l-6,-4 M32,28 l6,-4 M32,38 l-6,-4 M32,38 l6,-4', ORTAK.notYaprakKoyu, 1.4) +
    `</g>`
  );
}

// ---------------------------------------------------------------- dışa açık

function ekCoz(ek: string | number | KaroEk | undefined): KaroEk {
  if (ek === undefined) return {};
  if (typeof ek === 'number') return { n: ek };
  if (typeof ek === 'string') {
    if (ek === 'A' || ek === 'B') return { renk: ek };
    if (ek === 'cali' || ek === 'kaya' || ek === 'kutuk') return { engel: ek };
    if (ek === 'aydinlik') return { aydinlik: true };
    if (/^[a-h]$/.test(ek)) return { harf: ek };
    if (/^[0-4]$/.test(ek)) return { n: Number(ek) };
    return { yon: ek };
  }
  return ek;
}

/**
 * Bir tahta karosunun SVG dizesi (64×64).
 * @param tur karo türü
 * @param dunya 1–8 (palet ve engel malzemesi buna göre)
 * @param ek türe özgü bilgi (bkz. KaroEk)
 */
export function karoSvg(tur: KaroTuru, dunya: number, ek?: string | number | KaroEk): string {
  const pl = dunyaPaleti(dunya);
  const e = ekCoz(ek);
  switch (tur) {
    case 'karanlik':
      return svg(karanlikTaban(pl), 'karanlik');
    case 'aydinlik':
      return svg(aydinlikTaban(pl), 'aydinlik');
    case 'engel': {
      const cesit = e.engel ?? dunyaEngeli(pl.no);
      const ic = cesit === 'kaya' ? kaya(pl, pl.no === 5 || pl.no === 8) : cesit === 'kutuk' ? kutukGovde(pl) : cali(pl);
      return svg(engelTaban(pl) + ic, `engel-${cesit}`);
    }
    case 'kutuk':
      return svg(engelTaban(pl) + kutukGovde(pl), 'kutuk');
    case 'sayili':
      return sayiliKutukSvg(e.n ?? 0, pl.no, e.durum ?? 'normal');
    case 'su':
      return svg(su(pl, e.aydinlik === true), 'su');
    case 'baykus':
      return svg(baykus(pl, e.aydinlik === true), 'baykus');
    case 'ayna':
      return svg(ayna(pl, e.yon === '\\' ? '\\' : '/'), 'ayna');
    case 'cit':
      return svg(cit(pl, e.yon ?? '>'), 'cit');
    case 'kovuk':
      return svg(kovuk(pl, e.harf ?? 'a'), 'kovuk');
    case 'cicek':
      return svg(cicek(pl, e.renk ?? 'A', e.aydinlik === true), 'cicek');
    case 'not':
      return svg(notYapragi(pl), 'not');
    default:
      return svg(karanlikTaban(pl), 'karanlik');
  }
}

/**
 * Parça türü rozeti (24×24): tahtada ve kural kartında dostun köşesine çizilir; dost yalnızca görünüş olduğu için
 * tür şekille de okunur. mum: beyaz mum + alev; fenerA: mavi daire; fenerB: turuncu elmas (STIL.md §3, renk + şekil).
 */
export function parcaRozetiSvg(tur: 'mum' | 'fenerA' | 'fenerB'): string {
  const zemin = `<circle cx="12" cy="12" r="11" fill="${ORTAK.murekkep}" stroke="#f7f0e3" stroke-width="1.6"/>`;
  let ic: string;
  if (tur === 'mum') {
    ic =
      `<path d="M8.6,10.5 H15.4 V19 H8.6 Z" fill="#f7f0e3" stroke="${koyulastir('#f7f0e3')}" stroke-width="1" stroke-linejoin="round"/>` +
      `<path d="M12,3.6 C14.2,6 14.2,8.4 12,9.4 C9.8,8.4 9.8,6 12,3.6 Z" fill="${ORTAK.fenerIsik}"/>`;
  } else if (tur === 'fenerA') {
    ic = `<circle cx="12" cy="12" r="6.2" fill="${ORTAK.renkA}" stroke="#f7f0e3" stroke-width="1.2"/>`;
  } else {
    ic = `<path d="M12,4.8 L19.2,12 L12,19.2 L4.8,12 Z" fill="${ORTAK.renkB}" stroke="#f7f0e3" stroke-width="1.2" stroke-linejoin="round"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" data-rozet="${tur}">${zemin}${ic}</svg>`;
}

/** Bütün karo türleri (önizleme ve testler için). */
export const KARO_TURLERI: readonly KaroTuru[] = ['karanlik', 'aydinlik', 'engel', 'kutuk', 'sayili', 'su', 'baykus', 'ayna', 'cit', 'kovuk', 'cicek', 'not'];

// ---------------------------------------------------------------- arka plan

/** Tohumlu, deterministik sözde rastgele (her açılışta aynı yıldızlar). */
function tohumlu(tohum: number): () => number {
  let s = tohum >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Ağaç siluet sırası (yuvarlak taçlı). */
function agaclar(y: number, renk: string, r: () => number, buyuk: number): string {
  let d = `M0,640 V${y}`;
  let x = 0;
  while (x < 360) {
    const w = buyuk * (0.7 + r() * 0.6);
    const h = buyuk * (0.8 + r() * 0.9);
    d += ` Q${x + w * 0.1},${y - h} ${x + w / 2},${y - h} Q${x + w * 0.9},${y - h} ${x + w},${y}`;
    x += w;
  }
  return p(`${d} V640 Z`, renk);
}

/** Yumuşak tepeler. */
function tepeler(y: number, renk: string, dalga: number, r: () => number): string {
  let d = `M0,640 V${y}`;
  for (let x = 0; x < 360; x += 120) {
    d += ` Q${x + 60},${y - dalga * (0.6 + r() * 0.8)} ${x + 120},${y}`;
  }
  return p(`${d} V640 Z`, renk);
}

/**
 * Dünyanın dikey (360×640) gece arka planı. `preserveAspectRatio="xMidYMid slice"`
 * ile her ekran oranını doldurur. Hafif: degrade + yıldızlar + 2 siluet katmanı.
 */
export function dunyaArkaPlanSvg(dunya: number): string {
  const pl = dunyaPaleti(dunya);
  const r = tohumlu(pl.no * 7919);
  const gid = `gok-${pl.no}`;
  let yildizlar = '';
  for (let i = 0; i < 46; i++) {
    const x = Math.round(r() * 360);
    const y = Math.round(r() * 380);
    const b = (0.6 + r() * 1.2).toFixed(1);
    yildizlar += `<circle cx="${x}" cy="${y}" r="${b}" fill="${pl.yildiz}" opacity="${(0.35 + r() * 0.55).toFixed(2)}"/>`;
  }
  let ozel = '';
  let yakin = '';
  switch (pl.no) {
    case 2:
      ozel = p('M0,500 H360 V640 H0 Z', karistir(pl.ozel, pl.gokAlt, 0.7)) + cz('M40,540 h60 M200,520 h90 M120,580 h70', pl.ozelAcik, 2, ' opacity=".35"');
      yakin = agaclar(500, pl.siluet, r, 34) + cz('M30,640 V560 M38,640 V570 M320,640 V550 M330,640 V566', pl.siluet, 4);
      break;
    case 4:
      ozel = p(Array.from({ length: 9 }, (_, i) => `M${i * 42 + 6},0 L${i * 42 + 22},${60 + r() * 90} L${i * 42 + 38},0 Z`).join(' '), pl.siluet);
      yakin = tepeler(560, pl.siluet, 50, r) + p('M60,560 L76,500 L92,560 Z M270,560 L290,486 L306,560 Z', pl.ozel, ' opacity=".55"');
      break;
    case 5:
      ozel = tepeler(470, pl.siluetUzak, 70, r);
      yakin =
        tepeler(540, '#dfe8f8', 40, r) +
        p('M70,540 v-36 l22,-20 l22,20 v36 Z M240,540 v-30 l18,-16 l18,16 v30 Z', pl.siluet) +
        o(92, 520, 4, 5, ORTAK.fenerIsik) + o(258, 524, 3.5, 4.5, ORTAK.fenerIsik);
      break;
    case 6:
      ozel = tepeler(470, pl.siluetUzak, 60, r);
      yakin = tepeler(540, pl.siluet, 50, r) + cz('M20,560 V530 M60,556 V526 M100,552 V522 M14,540 H106', pl.ozel, 3, ' opacity=".6"');
      break;
    case 7:
      ozel = tepeler(440, pl.siluetUzak, 110, r);
      yakin = agaclar(540, pl.siluet, r, 46) + o(80, 600, 10, 14, '#0b0710') + o(300, 610, 8, 11, '#0b0710');
      break;
    case 8: {
      const perde = (y: number, renk: string, op: string): string =>
        cz(`M-10,${y} Q90,${y - 60} 180,${y - 10} Q270,${y + 40} 370,${y - 30}`, renk, 26, ` opacity="${op}"`);
      ozel = perde(170, pl.vurgu, '.16') + perde(210, '#8fd0ff', '.12');
      yakin = tepeler(560, pl.siluet, 30, r) + p('M40,560 L70,470 L104,560 Z M230,560 L262,492 L300,560 Z', pl.kaya, ' opacity=".6"');
      break;
    }
    default:
      // 1 ve 3: orman
      ozel = agaclar(470, pl.siluetUzak, r, 46);
      yakin = agaclar(560, pl.siluet, r, 40);
  }
  const ay = pl.no === 4 ? '' : `<circle cx="282" cy="96" r="22" fill="${pl.yildiz}" opacity=".85"/><circle cx="292" cy="90" r="20" fill="${pl.gokUst}" opacity=".9"/>`;
  const atesBocekleri =
    pl.no === 1 || pl.no === 3
      ? Array.from({ length: 8 }, () => `<circle cx="${Math.round(r() * 360)}" cy="${Math.round(400 + r() * 200)}" r="2" fill="${pl.vurgu}" opacity=".7"/>`).join('')
      : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" data-arkaplan="${pl.no}">` +
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pl.gokUst}"/><stop offset="1" stop-color="${pl.gokAlt}"/></linearGradient></defs>` +
    `<rect width="360" height="640" fill="url(#${gid})"/>` +
    yildizlar +
    ay +
    ozel +
    yakin +
    atesBocekleri +
    `</svg>`
  );
}
