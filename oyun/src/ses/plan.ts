/**
 * Prosedürel ortam müziği planlayıcısı (saf, belirlenimci).
 *
 * `olcuPlani(profil, tohum, olcu)` aynı girdiye her zaman aynı nota dizisini verir.
 * Çalma işi `muzik.ts`'tedir; burada yalnızca "ne, ne zaman" hesaplanır.
 * Müzik ruhları `tasarim/dunya.md` belgesinden alınmıştır.
 */
import { diziNotasi, tohumKaristir, tohumluRastgele } from './nota.ts';

/** Melodi / bas tınısı (sentez tarifleri `tini.ts` içindedir). */
export type Tini =
  | 'kalimba'
  | 'pizz'
  | 'marimba'
  | 'celesta'
  | 'klarinet'
  | 'cam'
  | 'vibrafon'
  | 'muzikKutusu'
  | 'gitar'
  | 'flut'
  | 'fagot'
  | 'yumusakBas';

/** Uzun ped tınısı. */
export type PedTini = 'sicak' | 'yayli' | 'cam' | 'akordeon' | 'koro';

/** Hafif arka plan vurmalısı. */
export type Vurmali = 'cirCir' | 'damla' | 'ayakUcu' | 'kristalDamla' | 'cingirak' | 'ruzgar' | 'ahsap' | 'parilti';

export interface MuzikProfili {
  dunya: number;
  /** Vuruş/dk. */
  tempo: number;
  /** Ölçüdeki vuruş sayısı. */
  olcu: 3 | 4;
  /** Melodinin kök notası (MIDI). */
  kok: number;
  /** Dizi aralıkları (yarım ses, kökten). */
  dizi: readonly number[];
  /** Akor kökleri, dizi basamağı olarak; her 2 ölçüde bir değişir. */
  ilerleme: readonly number[];
  melodi: Tini;
  ped: PedTini;
  bas: Tini | null;
  vurmali: Vurmali;
  /** Yarım vuruş başına melodi notası olasılığı (seyrek: 0.1–0.3). */
  yogunluk: number;
  /** Ölçü başına ateş böceği tınısı olasılığı. */
  bocek: number;
  /** Yankı (gecikme geri beslemesi) 0..0.5. */
  yanki: number;
}

/** 8 dünyanın müzik ruhu (tasarim/dunya.md). Kökler birbirinden farklıdır. */
export const PROFILLER: readonly MuzikProfili[] = [
  // 1 Ateş Böceği Ormanı: pizzicato + kalimba, ≈72, majör pentatonik, cırcır böcekleri.
  { dunya: 1, tempo: 72, olcu: 4, kok: 65, dizi: [0, 2, 4, 7, 9], ilerleme: [0, 3, 4, 2], melodi: 'kalimba', ped: 'sicak', bas: 'pizz', vurmali: 'cirCir', yogunluk: 0.22, bocek: 0.45, yanki: 0.25 },
  // 2 Nilüfer Gölü: su damlası, marimba, uzun yaylı pedal, ≈66, Lidya rengi.
  { dunya: 2, tempo: 66, olcu: 4, kok: 62, dizi: [0, 2, 4, 6, 7, 9, 11], ilerleme: [0, 1, 0, 4], melodi: 'marimba', ped: 'yayli', bas: null, vurmali: 'damla', yogunluk: 0.18, bocek: 0.35, yanki: 0.35 },
  // 3 Baykuş Korusu: klarinet + çelesta, ayak ucunda bas, ≈60, sıcak minör pentatonik.
  { dunya: 3, tempo: 60, olcu: 4, kok: 64, dizi: [0, 3, 5, 7, 10], ilerleme: [0, 2, 3, 1], melodi: 'celesta', ped: 'sicak', bas: 'klarinet', vurmali: 'ayakUcu', yogunluk: 0.16, bocek: 0.3, yanki: 0.3 },
  // 4 Kristal Mağara: cam çanlar, yankılı vibrafon, ≈70, tam ton motifleri.
  { dunya: 4, tempo: 70, olcu: 4, kok: 67, dizi: [0, 2, 4, 6, 8, 10], ilerleme: [0, 1, 0, 5], melodi: 'vibrafon', ped: 'cam', bas: null, vurmali: 'kristalDamla', yogunluk: 0.15, bocek: 0.4, yanki: 0.45 },
  // 5 Kar Köyü: müzik kutusu, çok hafif çıngırak, akustik gitar, ≈76, 3/4.
  { dunya: 5, tempo: 76, olcu: 3, kok: 70, dizi: [0, 2, 4, 7, 9], ilerleme: [0, 3, 4, 0], melodi: 'muzikKutusu', ped: 'sicak', bas: 'gitar', vurmali: 'cingirak', yogunluk: 0.26, bocek: 0.25, yanki: 0.2 },
  // 6 Rüzgârlı Tepe: flüt + akordeon, rüzgâr dokusu, ≈84, Miksolidya.
  { dunya: 6, tempo: 84, olcu: 4, kok: 67, dizi: [0, 2, 4, 5, 7, 9, 10], ilerleme: [0, 6, 3, 0], melodi: 'flut', ped: 'akordeon', bas: 'yumusakBas', vurmali: 'ruzgar', yogunluk: 0.24, bocek: 0.2, yanki: 0.15 },
  // 7 Kovuk Vadisi: tahta perküsyon, pizzicato yaylılar, fagot, ≈78, Dorian, oyunbaz.
  { dunya: 7, tempo: 78, olcu: 4, kok: 62, dizi: [0, 2, 3, 5, 7, 9, 10], ilerleme: [0, 3, 0, 6], melodi: 'pizz', ped: 'yayli', bas: 'fagot', vurmali: 'ahsap', yogunluk: 0.26, bocek: 0.25, yanki: 0.15 },
  // 8 Kuzey Işıkları Adası: cam armonika pedi, yavaş koro, seyrek çan, ≈64; eski motifler döner.
  { dunya: 8, tempo: 64, olcu: 4, kok: 66, dizi: [0, 2, 4, 7, 9], ilerleme: [0, 4, 3, 1], melodi: 'cam', ped: 'koro', bas: null, vurmali: 'parilti', yogunluk: 0.14, bocek: 0.45, yanki: 0.4 },
];

/** Dünya numarasına (1..8) göre profil; aralık dışı değerler kuşatılır (Sonsuz Orman için). */
export function profilAl(dunya: number): MuzikProfili {
  const n = PROFILLER.length;
  const i = ((Math.floor(dunya) - 1) % n + n) % n;
  return PROFILLER[i]!;
}

export type Kanal = 'ped' | 'melodi' | 'bas' | 'bocek' | 'vurmali';

export interface NotaOlayi {
  kanal: Kanal;
  /** Ölçü başından uzaklık (vuruş). */
  vurus: number;
  /** Süre (vuruş). */
  sure: number;
  midi: number;
  /** 0..1 */
  guc: number;
}

/** Döngü uzunluğu (ölçü). Melodi ve ped bu uzunlukta tekrar eder; ateş böcekleri tekrar etmez. */
export const DONGU = 16;

/** Bir dünyanın 4 notalık ana motifi (dizi basamağı olarak). Dünya 8 bunları sırayla anar. */
export function anaMotif(dunya: number): number[] {
  const r = tohumluRastgele(tohumKaristir(0x4d07, dunya));
  const m: number[] = [];
  let b = 2 + Math.floor(r() * 3);
  for (let i = 0; i < 4; i++) {
    m.push(b);
    let adim = Math.floor(r() * 5) - 2;
    if (adim === 0) adim = 1;
    b = Math.max(0, Math.min(7, b + adim));
  }
  return m;
}

const MELODI_EN_ALT = 0;
const MELODI_EN_UST = 8;

/**
 * Bir ölçünün nota olayları. Saf ve belirlenimci.
 * @param tohum oturum tohumu (aynı dünya, farklı tohum → farklı ama aynı ruhta müzik)
 * @param olcu 0'dan başlayan mutlak ölçü numarası
 */
export function olcuPlani(profil: MuzikProfili, tohum: number, olcu: number): NotaOlayi[] {
  const p = profil;
  const d = ((olcu % DONGU) + DONGU) % DONGU;
  const olaylar: NotaOlayi[] = [];
  const akorBasamak = p.ilerleme[Math.floor(d / 2) % p.ilerleme.length]!;
  const akorKok = diziNotasi(p.kok - 12, p.dizi, akorBasamak);

  // Ped: her 2 ölçüde bir, iki ölçü boyunca süren yumuşak akor (kök, beşli, dizinin bir üst sesi).
  if (d % 2 === 0) {
    const sure = p.olcu * 2;
    olaylar.push({ kanal: 'ped', vurus: 0, sure, midi: akorKok - 12, guc: 0.5 });
    olaylar.push({ kanal: 'ped', vurus: 0, sure, midi: akorKok - 5, guc: 0.4 });
    olaylar.push({ kanal: 'ped', vurus: 0, sure, midi: diziNotasi(p.kok - 12, p.dizi, akorBasamak + 2), guc: 0.32 });
  }

  // Bas: ölçü başında; Baykuş Korusu'nda "ayak ucunda" her vuruşta.
  if (p.bas !== null) {
    if (p.vurmali === 'ayakUcu') {
      for (let v = 0; v < p.olcu; v++) {
        const b = diziNotasi(p.kok - 24, p.dizi, akorBasamak + (v % 2 === 0 ? 0 : 2));
        olaylar.push({ kanal: 'bas', vurus: v, sure: 0.5, midi: b, guc: v === 0 ? 0.45 : 0.3 });
      }
    } else {
      olaylar.push({ kanal: 'bas', vurus: 0, sure: p.olcu === 3 ? 1 : 1.5, midi: akorKok - 12, guc: 0.45 });
      if (p.olcu === 3) {
        olaylar.push({ kanal: 'bas', vurus: 1, sure: 0.5, midi: akorKok - 5, guc: 0.22 });
        olaylar.push({ kanal: 'bas', vurus: 2, sure: 0.5, midi: akorKok - 5, guc: 0.22 });
      } else {
        olaylar.push({ kanal: 'bas', vurus: 2, sure: 1, midi: akorKok - 5, guc: 0.3 });
      }
    }
  }

  // Melodi: döngü içindeki ölçüye bağlı tohum → 16 ölçüde bir aynı ezgi.
  const r = tohumluRastgele(tohumKaristir((tohum ^ (p.dunya * 0x1f1f)) >>> 0, d));
  const motifOlcusu = d === 0 || d === 8;
  if (motifOlcusu) {
    // Dünya 8: her döngüde önceki 7 dünyadan birinin motifi sırayla duyulur.
    let motif = anaMotif(p.dunya);
    if (p.dunya === 8 && d === 8) {
      const dongu = Math.floor(olcu / DONGU);
      motif = anaMotif((((dongu % 7) + 7) % 7) + 1);
    }
    const adim = p.olcu / motif.length;
    motif.forEach((b, i) => {
      olaylar.push({ kanal: 'melodi', vurus: i * adim, sure: adim * 1.5, midi: diziNotasi(p.kok, p.dizi, b), guc: 0.5 });
    });
  } else {
    const nefes = d % 4 === 3; // her 4. ölçü nefes: daha seyrek
    const olasilik = p.yogunluk * (nefes ? 0.35 : 1);
    let basamak = 2 + Math.floor(r() * 4);
    let sayac = 0;
    const yuvalar = p.olcu * 2;
    for (let y = 0; y < yuvalar && sayac < 3; y++) {
      if (r() >= olasilik) continue;
      basamak += Math.floor(r() * 5) - 2;
      if (basamak < MELODI_EN_ALT) basamak = MELODI_EN_ALT + 1;
      if (basamak > MELODI_EN_UST) basamak = MELODI_EN_UST - 1;
      const kalan = p.olcu - y / 2;
      const sure = Math.min(kalan, 1 + Math.floor(r() * 3) * 0.5);
      olaylar.push({ kanal: 'melodi', vurus: y / 2, sure, midi: diziNotasi(p.kok, p.dizi, basamak), guc: 0.32 + r() * 0.18 });
      sayac++;
    }
  }

  // Vurmalı doku: döngüye bağlı.
  const rv = tohumluRastgele(tohumKaristir((tohum ^ 0x7a11) >>> 0, d * 31 + p.dunya));
  switch (p.vurmali) {
    case 'cirCir':
      if (rv() < 0.5) olaylar.push({ kanal: 'vurmali', vurus: Math.floor(rv() * p.olcu * 2) / 2, sure: 0.25, midi: 100, guc: 0.12 });
      break;
    case 'damla':
    case 'kristalDamla':
      for (let i = 0; i < 2; i++) {
        if (rv() < 0.4) olaylar.push({ kanal: 'vurmali', vurus: Math.floor(rv() * p.olcu * 4) / 4, sure: 0.25, midi: diziNotasi(p.kok + 12, p.dizi, Math.floor(rv() * p.dizi.length)), guc: 0.16 });
      }
      break;
    case 'ayakUcu':
      break; // bas zaten yürüyor
    case 'cingirak':
      if (d % 2 === 0) olaylar.push({ kanal: 'vurmali', vurus: 0, sure: 0.5, midi: 96, guc: 0.06 });
      break;
    case 'ruzgar':
      if (d % 4 === 0) olaylar.push({ kanal: 'vurmali', vurus: 0, sure: p.olcu * 4, midi: 0, guc: 0.1 });
      break;
    case 'ahsap':
      for (let v = 0; v < p.olcu; v++) {
        if (v === 0 || rv() < 0.35) olaylar.push({ kanal: 'vurmali', vurus: v + (rv() < 0.3 ? 0.5 : 0), sure: 0.25, midi: v === 0 ? 76 : 83, guc: v === 0 ? 0.16 : 0.1 });
      }
      break;
    case 'parilti':
      if (rv() < 0.3) olaylar.push({ kanal: 'vurmali', vurus: Math.floor(rv() * p.olcu), sure: 2, midi: diziNotasi(p.kok + 24, p.dizi, 0), guc: 0.12 });
      break;
  }

  // Ateş böceği tınıları: mutlak ölçüye bağlı (döngü tekrarını yumuşatır), çok yüksek ve çok hafif.
  const rb = tohumluRastgele(tohumKaristir((tohum ^ 0xb0c3) >>> 0, olcu * 8 + p.dunya));
  if (rb() < p.bocek) {
    const v = Math.floor(rb() * p.olcu * 4) / 4;
    const j = Math.floor(rb() * p.dizi.length);
    const m = diziNotasi(p.kok + 24, p.dizi, j);
    olaylar.push({ kanal: 'bocek', vurus: v, sure: 0.5, midi: m, guc: 0.14 });
    if (rb() < 0.4 && v + 0.25 < p.olcu) {
      olaylar.push({ kanal: 'bocek', vurus: v + 0.25, sure: 0.5, midi: diziNotasi(p.kok + 24, p.dizi, j + 1), guc: 0.1 });
    }
  }

  olaylar.sort((a, b) => a.vurus - b.vurus);
  return olaylar;
}

/** Saniye cinsinden bir vuruşun süresi. */
export function vurusSuresi(profil: MuzikProfili): number {
  return 60 / profil.tempo;
}
