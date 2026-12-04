// Oynanış botu (Ajan 29): üç oyuncu tipi seviyeyi gerçek `Oturum` üzerinden oynar.
//
// Model: oyuncunun kafasında, insan çözücüsünün kullandığı seçenek durumu tutulur
// (BILINMIYOR / ACIK / KAPALI). Her turda oyuncu teknikleri kolaydan zora (T1 → T5) tarar;
// o teknikle yapılabilecek bir adım varsa tipin "fark etme olasılığı" ile görür ve uygular.
// Açılan seçenekler tahtaya `dokun()` ile konur (doğru olduklarından kalp gitmez); yalnızca
// eleme yapan adımlar tahtaya dokunmaz, yalnızca süre harcatır.
// Hiçbir şey fark edemediği turda oyuncu bir süre bakmaya devam eder; sabrı tükenince
// tipine göre ya ipucu ister ya da tahmin eder. Yanlış tahmin kalp götürür.
// Kalpler biterse kalp eklenip sürdürülür (ödüllü reklam / ışık tanesi yerine) ve bu sayılır.
// Bütün rastgelelik tohumludur: aynı (seviye, tip, tohum) her zaman aynı sonucu verir.
// Süre oturuma verilen sahte saatle ölçülür: oturum.gecenMs() = tahmini düşünme + dokunma süresi.

import { kisitModeliKur, type KisitModeli } from '../../bulmaca/kisit.ts';
import { seviyeAyristir as tahtaAyristir, type Seviye } from '../../bulmaca/model.ts';
import { ACIK, BILINMIYOR, KAPALI } from '../../bulmaca/cozucu/kesin.ts';
import { teknikAdimi, TEKNIKLER, type Adim, type Teknik } from '../../bulmaca/cozucu/insan.ts';
import { rastgeleKur, type Rastgele } from '../../bulmaca/uretec/rastgele.ts';
import { yeniOturum, type Oturum, type Parca } from '../../oyun/src/oynanis/index.ts';

export type OyuncuTipi = 'yeni' | 'orta' | 'usta';
export const OYUNCU_TIPLERI: readonly OyuncuTipi[] = ['yeni', 'orta', 'usta'];

export interface TipAyari {
  /** Bir turda, bu teknikle bir adım varken oyuncunun onu fark etme olasılığı. */
  farketme: Record<Teknik, number>;
  /** Süre katsayısı: aynı adımı ne kadar yavaş/hızlı düşünür (orta = 1). */
  sureKatsayisi: number;
  /** Hiçbir şey göremediği kaç turdan sonra ipucu ya da tahmine başvurur. */
  sabir: number;
  /** Sabrı tükenince ipucu isteme olasılığı (kalanı tahmin). */
  ipucuEgilimi: number;
}

/**
 * Tip ayarları. Gerekçe (görev tanımı K1 ve tasarim/ekonomi/ekonomi.md bölüm 9):
 * - yeni: T1–T2 rahat görür, T3'ü bazen, T4–T5'i nadiren; yavaş (×1.6); sabrı kısa, ipucuna daha yatkın.
 * - orta: T1–T3 neredeyse her zaman, T4 yarı yarıya, T5 ara sıra; ölçek (×1.0).
 * - usta: hepsini görür (T5 de çoğunlukla); hızlı (×0.6); ipucu nadiren, sabırlı.
 */
export const TIP_AYARLARI: Record<OyuncuTipi, TipAyari> = {
  yeni: {
    farketme: { T1: 0.9, T2: 0.85, T3: 0.5, T4: 0.12, T5: 0.04 },
    sureKatsayisi: 1.6,
    sabir: 2,
    ipucuEgilimi: 0.5,
  },
  orta: {
    farketme: { T1: 0.97, T2: 0.95, T3: 0.85, T4: 0.5, T5: 0.2 },
    sureKatsayisi: 1.0,
    sabir: 3,
    ipucuEgilimi: 0.3,
  },
  usta: {
    farketme: { T1: 1, T2: 1, T3: 0.97, T4: 0.9, T5: 0.7 },
    sureKatsayisi: 0.6,
    sabir: 5,
    ipucuEgilimi: 0.1,
  },
};

/**
 * Süre sabitleri (saniye, orta oyuncu için; tipin `sureKatsayisi` ile çarpılır).
 * - TEKNIK_SURE: bir adımı fark edip kavramak. T3 en ucuzu: ışık tahtada görünür,
 *   "ışıktaki yere konmaz" bakınca anlaşılır. T4 iki kısıtı birlikte okumak, T5 kafada deneme.
 * - TARAMA_HUCRE: her turda tahtayı gözle taramak, hücre başına (büyük tahta daha uzun sürer).
 * - BOS_TUR: hiçbir şey göremeyen turda ek bakma süresi.
 * - IPUCU: ipucu penceresini okumak. TAHMIN: tahmin kararını vermek.
 * - DOKUNUS: parça başına dokunma (tipten bağımsız; katsayı uygulanmaz).
 */
export const TEKNIK_SURE: Record<Teknik, number> = { T1: 3, T2: 4, T3: 1.5, T4: 12, T5: 30 };
export const TARAMA_HUCRE = 0.04;
export const BOS_TUR = 6;
export const IPUCU = 6;
export const TAHMIN = 3;
export const DOKUNUS = 0.6;
/** Sonsuz döngüye karşı tur sınırı (hiçbir seviye buna yaklaşmamalı). */
const TUR_SINIRI = 2000;

export interface OyunSonucu {
  seviyeId: string;
  tip: OyuncuTipi;
  tohum: number;
  cozuldu: boolean;
  /** Tahmini çözüm süresi (sn). */
  sureSn: number;
  kalpKaybi: number;
  /** Kalpler en az bir kez bitti mi. */
  kalpBitti: boolean;
  /** Kalpler bitince eklenen kalp sayısı. */
  eklenenKalp: number;
  ipucu: number;
  tahmin: number;
  yildiz: 1 | 2 | 3 | null;
  /** Teknik → oyuncunun kendi fark ederek uyguladığı adım sayısı. */
  teknikler: Record<string, number>;
  /** Oyuncunun kendi kullandığı en zor teknik (0 = hiç). */
  enZorTeknik: number;
  tur: number;
}

/** Botun okuduğu seviye kaydı (tasarim/seviyeler/SEMA.md). */
export type BotSeviyesi = Pick<Seviye, 'id' | 'g' | 'y' | 'tahta' | 'cozum' | 'mumlar' | 'renkli' | 'verilen'>;

function cozumKumesi(km: KisitModeli, cozum: string): Set<number> {
  const k = new Set<number>();
  const kar: Record<string, Parca> = { F: 'fener', m: 'mum', A: 'fenerA', B: 'fenerB' };
  for (let s = 0; s < km.m; s++) {
    const p = kar[cozum[km.secHucre[s]!]!];
    if (p !== undefined && p === km.secTur[s]) k.add(s);
  }
  return k;
}

/** Hücreye istenen parçayı koyar: türü bulana kadar dokunur, sonra oturtur. */
function parcaKoy(o: Oturum, hucre: number, tur: Parca): number {
  let dokunus = 0;
  // Döngü en çok 2 tür + boş; güvenlik için 4 deneme.
  while (o.parca(hucre) !== tur && dokunus < 4 && !o.kilitli && !o.cozuldu) {
    o.dokun(hucre);
    dokunus++;
  }
  o.oturt();
  return dokunus;
}

/** Bir seviyeyi verilen tip ve tohumla oynar. */
export function oyna(seviye: BotSeviyesi, tip: OyuncuTipi, tohum: number): OyunSonucu {
  const ayar = TIP_AYARLARI[tip];
  const r: Rastgele = rastgeleKur(tohum);
  const km = kisitModeliKur(tahtaAyristir(seviye));
  const cozum = cozumKumesi(km, seviye.cozum);
  let saatMs = 0;
  const bekle = (sn: number): void => {
    saatMs += Math.round(sn * 1000);
  };
  const o = yeniOturum({ ...seviye }, { saat: () => saatMs });
  const d = new Int8Array(km.m);
  for (const s of km.verilen) d[s] = ACIK;

  const teknikler: Record<string, number> = {};
  let enZor = 0;
  let ipucu = 0;
  let tahmin = 0;
  let eklenenKalp = 0;
  let kalpBitti = false;
  let bosTur = 0;
  let tur = 0;
  const tarama = km.tahta.n * TARAMA_HUCRE;

  const adimUygula = (a: Adim): void => {
    for (const x of a.kapanan) if (d[x.secenek] === BILINMIYOR) d[x.secenek] = KAPALI;
    for (const x of a.acilan) {
      d[x.secenek] = ACIK;
      if (o.parca(x.hucre) !== x.tur) bekle(DOKUNUS * parcaKoy(o, x.hucre, x.tur));
    }
  };

  const kalpDenetle = (): void => {
    if (o.kilitli) {
      kalpBitti = true;
      eklenenKalp++;
      o.kalpEkle(1);
    }
  };

  while (!o.cozuldu && tur < TUR_SINIRI) {
    tur++;
    bekle(tarama * ayar.sureKatsayisi);
    // 1) Teknikleri kolaydan zora tara. Bakarak görülen T1–T3 birlikte taranır; oyuncu
    //    T4'e ancak tahtada T1–T3 adımı kalmadığında, T5'e ancak T4 adımı da kalmadığında geçer
    //    (kolay bir adımı kaçıran oyuncu o turda zor tekniğe sıçramaz).
    let bulunan: Adim | null = null;
    let kolayVar = false;
    for (const t of TEKNIKLER) {
      if ((t === 'T4' || t === 'T5') && kolayVar) break;
      const adim = teknikAdimi(km, d, t)[0];
      if (!adim) continue;
      kolayVar = true;
      if (r.sayi() < ayar.farketme[t]) {
        bulunan = adim;
        break;
      }
    }
    if (bulunan) {
      bosTur = 0;
      const t = bulunan.teknik;
      bekle(TEKNIK_SURE[t] * ayar.sureKatsayisi);
      teknikler[t] = (teknikler[t] ?? 0) + 1;
      enZor = Math.max(enZor, TEKNIKLER.indexOf(t) + 1);
      adimUygula(bulunan);
      continue;
    }
    // 2) Hiçbir şey görmedi: bir süre daha bakar.
    bosTur++;
    bekle(BOS_TUR * ayar.sureKatsayisi);
    if (bosTur <= ayar.sabir) continue;
    bosTur = 0;
    // 3) Sabır tükendi: ipucu ya da tahmin.
    if (r.sayi() < ayar.ipucuEgilimi) {
      ipucu++;
      o.ipucuKullanildi();
      bekle(IPUCU * ayar.sureKatsayisi);
      const yerlesim = ipucuAdimi(km, d, cozum);
      if (yerlesim) adimUygula(yerlesim);
      continue;
    }
    const s = tahminSec(km, d, r);
    if (s < 0) continue;
    tahmin++;
    bekle(TAHMIN * ayar.sureKatsayisi);
    const hucre = km.secHucre[s]!;
    const parca = km.secTur[s]! as Parca;
    if (cozum.has(s)) {
      d[s] = ACIK;
      bekle(DOKUNUS * parcaKoy(o, hucre, parca));
    } else {
      // Yanlış tahmin: parça geri seker, kalp gider; oyuncu bu seçeneğin yanlış olduğunu öğrenir.
      bekle(DOKUNUS * parcaKoy(o, hucre, parca));
      d[s] = KAPALI;
      kalpDenetle();
    }
  }

  return {
    seviyeId: seviye.id,
    tip,
    tohum,
    cozuldu: o.cozuldu,
    sureSn: o.gecenMs() / 1000,
    kalpKaybi: o.kalpKaybi,
    kalpBitti,
    eklenenKalp,
    ipucu,
    tahmin,
    yildiz: o.yildiz,
    teknikler,
    enZorTeknik: enZor,
    tur,
  };
}

/**
 * İpucunun gösterdiği adım: en düşük teknikle bulunan ilk adım (ipucu motoru gibi).
 * Hiçbir teknik ilerlemiyorsa çözümden henüz konmamış bir parça açılır.
 */
function ipucuAdimi(km: KisitModeli, d: Int8Array, cozum: Set<number>): Adim | null {
  for (const t of TEKNIKLER) {
    const a = teknikAdimi(km, d, t)[0];
    if (a) return a;
  }
  for (const s of cozum) {
    if (d[s] !== ACIK) {
      return {
        teknik: 'T5',
        acilan: [{ secenek: s, hucre: km.secHucre[s]!, tur: km.secTur[s]! }],
        kapanan: [],
        gerekce: { tur: 'tek-isik', hucre: km.secHucre[s]! },
      };
    }
  }
  return null;
}

/**
 * Tahmin: insan gibi en sıkışık yeri seçer: henüz aydınlanmamış hücreler içinde onu
 * aydınlatabilecek bilinmeyen seçeneği en az olanı; o seçenekler arasından rastgele biri.
 * Böyle bir hücre yoksa bilinmeyen herhangi bir seçenek. Seçenek yoksa -1.
 */
function tahminSec(km: KisitModeli, d: Int8Array, r: Rastgele): number {
  // Işığın içindeki ya da dolu hücredeki yere tahmin yapılmaz: oyuncu ışığı tahtada görür.
  const makul = (s: number): boolean => {
    if (d[s] !== BILINMIYOR) return false;
    for (const c of km.cakisma[s]!) if (d[c] === ACIK) return false;
    return true;
  };
  let enIyi: number[] | null = null;
  for (const k of km.kisitlar) {
    if (k.tur !== 'kapsama') continue;
    let acik = 0;
    const bil: number[] = [];
    for (const s of k.secenekler) {
      if (d[s] === ACIK) acik++;
      else if (makul(s)) bil.push(s);
    }
    if (acik > 0 || bil.length === 0) continue;
    if (!enIyi || bil.length < enIyi.length) enIyi = bil;
  }
  if (enIyi) return enIyi[r.tam(enIyi.length)]!;
  const bil: number[] = [];
  for (let s = 0; s < km.m; s++) if (makul(s)) bil.push(s);
  return bil.length ? bil[r.tam(bil.length)]! : -1;
}
