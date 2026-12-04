// İnsan çözücüsü: yalnızca bir insanın uygulayabileceği tekniklerle (T1–T5) adım adım çözer,
// adımları gerekçesiyle kaydeder ve zorluk kademesini hesaplar. Durum: seçenek başına
// BILINMIYOR / ACIK / KAPALI. Her adımda en düşük kademeli ilerleme yapan teknik uygulanır.
import { kisitModeliKur, secenekBul, type KisitModeli } from '../kisit.ts';
import {
  AYNA_EGIK, AYNA_TERS, BAYKUS, CICEK, CIT, KOVUK, SAYI, SU,
  cozumuAyristir, seviyeAyristir, type ParcaTuru, type Seviye,
} from '../model.ts';
import { ACIK, BILINMIYOR, KAPALI, coz } from './kesin.ts';
import { ozelGerekceler, type OzelGerekce } from './ozel.ts';

export type { OzelGerekce } from './ozel.ts';

export type Teknik = 'T1' | 'T2' | 'T3' | 'T4' | 'T5';
export const TEKNIKLER: readonly Teknik[] = ['T1', 'T2', 'T3', 'T4', 'T5'];

/** Bir seçeneğe oyun tarafından da okunabilir başvuru. */
export interface SecenekRef {
  secenek: number;
  hucre: number;
  tur: ParcaTuru;
}

/** Çelişkinin nedeni (T5 denemesinde ya da yanlış durumda). */
export type Celiski =
  | { tur: 'karanlik'; hucre: number } // hücre artık hiç aydınlanamıyor
  | { tur: 'kutuk'; kutuk: number; sayi: number } // kütüğün sayısı tutamıyor
  | { tur: 'gorusme'; a: number; b: number } // iki açık parça birbirini görüyor (hücreler)
  | { tur: 'baykus'; baykus: number } // açık parça baykuşu aydınlatıyor
  | { tur: 'ikilem'; hucre: number }; // aynı seçenek hem açık hem kapalı çıktı

/** Adımın gerekçesi (ipucu motoru bunu cümleye çevirir). Hücreler indeks: satır * g + sütun. */
export type Gerekce =
  | { tur: 'baykus'; baykus: number } // T1: bu yerler baykuşu aydınlatır
  | { tur: 'sifir-kutuk'; kutuk: number; sayi: 0 } // T1
  | { tur: 'kutuk-tam'; kutuk: number; sayi: number; bos: number } // T1: sayı = kalan boş komşu
  | { tur: 'tek-isik'; hucre: number } // T2: bu hücreyi aydınlatabilecek tek yer
  | { tur: 'kutuk-doldu'; kutuk: number; sayi: number } // T3
  | { tur: 'isikta'; fener: number; parca: ParcaTuru } // T3: açık parçanın gördüğü yerler
  | { tur: 'karanlik-birakir'; hucre: number } // T4: X konursa bu hücre aydınlanamaz
  | { tur: 'kutugu-bozar'; kutuk: number; sayi: number } // T4: X konursa kütük tutamaz
  | { tur: 'kutuk-sayim'; kutuk: number; sayi: number } // T4: kütüğün olası dizilimleri sayılarak
  | { tur: 'deneme'; varsayim: SecenekRef; deger: 'acik' | 'kapali'; celiski: Celiski }; // T5

export interface Adim {
  teknik: Teknik;
  acilan: SecenekRef[];
  kapanan: SecenekRef[];
  gerekce: Gerekce;
  /**
   * Kurala özgü ek gerekçeler (su, baykuş, ayna, çit, kovuk, mum, renk; bkz. ozel.ts). İsteğe bağlı:
   * hücre düzeyindeki adımlar (B2) bunu her zaman taşır; `sonrakiAdim` ipucu için bütün adımlara ekler.
   */
  ozel?: OzelGerekce[];
}

export interface InsanSonuc {
  cozuldu: boolean;
  adimlar: Adim[];
  /** Teknik → kaç adımda kullanıldı (yalnızca kullanılanlar). */
  teknikler: Record<string, number>;
  /** 0 = hiç teknik gerekmedi; 1–5 = en yüksek teknik. */
  enYuksek: number;
  kademe: number;
  /** Son durum (seçenek başına). */
  durum: Int8Array;
}

// ---------------------------------------------------------------- yardımcılar

/** Kısıt k'nin seçeneklerinden kaçı açık, kaçı bilinmiyor. Durumsuz (B3): sonuç dönüş değeridir. */
function say(km: KisitModeli, d: Int8Array, k: number): { ac: number; bil: number } {
  const l = km.kisitlar[k]!.secenekler;
  let ac = 0;
  let bil = 0;
  for (let i = 0; i < l.length; i++) {
    const v = d[l[i]!];
    if (v === ACIK) ac++;
    else if (v === BILINMIYOR) bil++;
  }
  return { ac, bil };
}

function ref(km: KisitModeli, s: number): SecenekRef {
  return { secenek: s, hucre: km.secHucre[s]!, tur: km.secTur[s]! };
}

function bilinmeyenler(km: KisitModeli, d: Int8Array, l: Int32Array): number[] {
  const r: number[] = [];
  for (let i = 0; i < l.length; i++) if (d[l[i]!] === BILINMIYOR) r.push(l[i]!);
  return r;
}

/** Kısıt k bu durumda ihlal ediliyor mu? İhlalse çelişki nedeni. */
function kisitIhlal(km: KisitModeli, d: Int8Array, k: number): Celiski | null {
  const ks = km.kisitlar[k]!;
  const { ac, bil } = say(km, d, k);
  if (ac > ks.max || ac + bil < ks.min) {
    return ks.tur === 'kapsama' ? { tur: 'karanlik', hucre: ks.hucre } : { tur: 'kutuk', kutuk: ks.hucre, sayi: ks.min };
  }
  return null;
}

/** Durumda açık bir çelişki var mı? */
export function celiskiBul(km: KisitModeli, d: Int8Array): Celiski | null {
  for (let k = 0; k < km.kisitlar.length; k++) {
    const c = kisitIhlal(km, d, k);
    if (c) return c;
  }
  for (let s = 0; s < km.m; s++) {
    if (d[s] !== ACIK) continue;
    if (km.yasak[s]) return { tur: 'baykus', baykus: km.yasakBaykus[s]! };
    for (const c of km.cakisma[s]!) if (d[c] === ACIK) return { tur: 'gorusme', a: km.secHucre[s]!, b: km.secHucre[c]! };
  }
  return null;
}

/** Adımı duruma uygular; aynı seçenek ters değere zorlanıyorsa false. */
function uygula(d: Int8Array, a: Adim): boolean {
  let tamam = true;
  for (const r of a.acilan) {
    if (d[r.secenek] === KAPALI) tamam = false;
    d[r.secenek] = ACIK;
  }
  for (const r of a.kapanan) {
    if (d[r.secenek] === ACIK) tamam = false;
    d[r.secenek] = KAPALI;
  }
  return tamam;
}

// ---------------------------------------------------------------- hücre düzeyi (B2)
// Mumlu (fener/mum) ve renkli (A/B) seviyelerde bir hücrenin birden çok seçeneği vardır. İnsan
// "burada bir parça olmalı, türü henüz belli değil" diye düşünür; seçenek modeli bunu tek seçenekle
// ifade edemez. Bu bilgi durumdan her seferinde yeniden türetilir (durum dizisi seçenek başına kalır,
// oyun ve bot aynı diziyi kullanır). Tek türlü seviyelerde bu kurallar hiç çalışmaz: sonuçlar eskisiyle aynı.

/** Seviyede hücre başına birden çok parça türü var mı? */
function cokTurlu(km: KisitModeli): boolean {
  return km.tahta.parcalar.length > 1;
}

const kutukHucreOnbellek = new WeakMap<KisitModeli, Int32Array[]>();
/** Kısıt k sayılı kütükse parça konabilen komşu hücreleri (seçenek sırasıyla, tekrarsız). */
function kutukHucreleri(km: KisitModeli, k: number): Int32Array {
  let l = kutukHucreOnbellek.get(km);
  if (!l) {
    l = km.kisitlar.map((ks) => {
      if (ks.tur !== 'sayi') return new Int32Array(0);
      const h: number[] = [];
      for (const s of ks.secenekler) if (!h.includes(km.secHucre[s]!)) h.push(km.secHucre[s]!);
      return Int32Array.from(h);
    });
    kutukHucreOnbellek.set(km, l);
  }
  return l[k]!;
}

/** Hücrede açık seçenek var mı; kapalı olmayan seçenek sayısı. */
function hucreDurum(km: KisitModeli, d: Int8Array, h: number): { acik: boolean; olasi: number } {
  let acik = false;
  let olasi = 0;
  for (const s of km.hucreSecenek[h]!) {
    if (d[s] === ACIK) acik = true;
    if (d[s] !== KAPALI) olasi++;
  }
  return { acik, olasi };
}

/**
 * Türü belirsiz dolu hücreler: açık seçeneği olmayan, en az iki seçeneği kapalı olmayan ve
 * (a) sayısı, kapalı olmayan komşu hücre sayısına eşit bir kütüğün komşusu olan, ya da
 * (b) aydınlanması gereken bir hücreyi aydınlatabilecek tek hücre olan hücreler.
 * `neden[h]`: dolu olmayı gerektiren kısıtın indeksi, değilse -1. Tek türlü seviyede hepsi -1.
 */
export function doluHucreler(km: KisitModeli, d: Int8Array): Int32Array {
  const neden = new Int32Array(km.tahta.n).fill(-1);
  if (!cokTurlu(km)) return neden;
  const belirsiz = (h: number): boolean => {
    const x = hucreDurum(km, d, h);
    return !x.acik && x.olasi >= 2;
  };
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur === 'sayi') {
      const hs = kutukHucreleri(km, k);
      let c = 0;
      for (const h of hs) if (hucreDurum(km, d, h).olasi > 0) c++;
      if (c !== ks.min) continue;
      for (const h of hs) if (neden[h] < 0 && belirsiz(h)) neden[h] = k;
    } else {
      let hucre = -1;
      let tek = true;
      let acik = false;
      for (const s of ks.secenekler) {
        if (d[s] === ACIK) acik = true;
        if (d[s] !== BILINMIYOR) continue;
        const h = km.secHucre[s]!;
        if (hucre < 0) hucre = h;
        else if (hucre !== h) tek = false;
      }
      if (acik || !tek || hucre < 0) continue;
      if (neden[hucre] < 0 && belirsiz(hucre)) neden[hucre] = k;
    }
  }
  return neden;
}

/**
 * Dolu olduğu bilinen (türü belirsiz) hücre h, hangi türde olursa olsun bu seçenekleri görür:
 * h'nin kapalı olmayan bütün seçeneklerinin çakışma kümelerinin kesişimi (h'nin kendi seçenekleri hariç), bilinmeyenler.
 * `turler` verilirse yalnızca o seçenekler üzerinden kesişim alınır.
 */
function doluGordukleri(km: KisitModeli, d: Int8Array, h: number, turler?: readonly number[]): number[] {
  const l = turler ?? Array.from(km.hucreSecenek[h]!).filter((s) => d[s] !== KAPALI);
  if (l.length === 0) return [];
  let kume = Array.from(km.cakisma[l[0]!]!).filter((x) => d[x] === BILINMIYOR && km.secHucre[x] !== h);
  for (let i = 1; i < l.length && kume.length; i++) {
    const c = km.cakisma[l[i]!]!;
    kume = kume.filter((x) => c.includes(x));
  }
  return kume;
}

function doluOzel(km: KisitModeli, h: number): OzelGerekce {
  return km.tahta.parcalar.includes('mum') ? { kural: 'mum', tur: 'dolu-tur-belirsiz', hucre: h } : { kural: 'renk', tur: 'dolu-renk-belirsiz', hucre: h };
}

// ---------------------------------------------------------------- teknikler
// Her teknik `hepsi` false ise bulduğu ilk adımı, true ise bütün adımları döndürür.

/** T1: baykuşu aydınlatan yerler; sıfırlı kütük; sayısı kalan boş komşu sayısına eşit kütük. */
function t1(km: KisitModeli, d: Int8Array, hepsi: boolean): Adim[] {
  const r: Adim[] = [];
  const islenen = new Set<number>();
  for (let s = 0; s < km.m; s++) {
    if (!km.yasak[s] || d[s] !== BILINMIYOR) continue;
    const b = km.yasakBaykus[s]!;
    if (islenen.has(b)) continue;
    islenen.add(b);
    const kapanan: SecenekRef[] = [];
    for (let x = s; x < km.m; x++) if (km.yasak[x] && km.yasakBaykus[x] === b && d[x] === BILINMIYOR) kapanan.push(ref(km, x));
    r.push({ teknik: 'T1', acilan: [], kapanan, gerekce: { tur: 'baykus', baykus: b } });
    if (!hepsi) return r;
  }
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur !== 'sayi') continue;
    const n = say(km, d, k);
    if (n.bil === 0) continue;
    const bil = bilinmeyenler(km, d, ks.secenekler);
    if (ks.max === 0) {
      r.push({ teknik: 'T1', acilan: [], kapanan: bil.map((s) => ref(km, s)), gerekce: { tur: 'sifir-kutuk', kutuk: ks.hucre, sayi: 0 } });
    } else if (n.ac + n.bil === ks.min) {
      r.push({ teknik: 'T1', acilan: bil.map((s) => ref(km, s)), kapanan: [], gerekce: { tur: 'kutuk-tam', kutuk: ks.hucre, sayi: ks.min, bos: n.bil } });
    } else continue;
    if (!hepsi) return r;
  }
  if (!cokTurlu(km)) return r;
  // B2, hücre düzeyi: kütüğün sayısı, parça konabilecek komşu hücre sayısına eşit → hepsi dolu (tür belirsiz olabilir).
  // Tek seçeneği kalan hücre açılır; türü belirsiz hücrenin her türde gördüğü yerler kapanır.
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur !== 'sayi' || ks.min === 0) continue;
    const hs = kutukHucreleri(km, k);
    const olasiHucre: number[] = [];
    for (const h of hs) if (hucreDurum(km, d, h).olasi > 0) olasiHucre.push(h);
    if (olasiHucre.length !== ks.min) continue;
    const acilan: SecenekRef[] = [];
    const kapanan = new Set<number>();
    const ozel: OzelGerekce[] = [];
    let bos = 0;
    for (const h of olasiHucre) {
      const x = hucreDurum(km, d, h);
      if (x.acik) continue;
      bos++;
      const l = Array.from(km.hucreSecenek[h]!).filter((s) => d[s] !== KAPALI);
      if (l.length === 1) acilan.push(ref(km, l[0]!));
      else {
        const gor = doluGordukleri(km, d, h);
        for (const s of gor) kapanan.add(s);
        if (gor.length) ozel.push(doluOzel(km, h));
      }
    }
    if (acilan.length === 0 && kapanan.size === 0) continue;
    // Tek seçenekli hücre zaten eski kurala düşmediyse (karışık durum) burada açılır.
    const a: Adim = { teknik: 'T1', acilan, kapanan: [...kapanan].sort((x, y) => x - y).map((s) => ref(km, s)), gerekce: { tur: 'kutuk-tam', kutuk: ks.hucre, sayi: ks.min, bos } };
    if (ozel.length) a.ozel = ozel;
    r.push(a);
    if (!hepsi) return r;
  }
  return r;
}

/** T2: bir hücreyi aydınlatabilecek tek seçenek kaldıysa açılır. */
function t2(km: KisitModeli, d: Int8Array, hepsi: boolean): Adim[] {
  const r: Adim[] = [];
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur !== 'kapsama') continue;
    const n = say(km, d, k);
    if (n.ac !== 0 || n.bil !== 1) continue;
    const s = bilinmeyenler(km, d, ks.secenekler)[0]!;
    r.push({ teknik: 'T2', acilan: [ref(km, s)], kapanan: [], gerekce: { tur: 'tek-isik', hucre: ks.hucre } });
    if (!hepsi) return r;
  }
  if (!cokTurlu(km)) return r;
  // B2, hücre düzeyi: hücreyi aydınlatabilecek tek bir hücre kaldı (orada birden çok tür olabilir) →
  // o hücre dolu; hangi türde olursa olsun gördüğü yerler kapanır.
  const islenen = new Set<number>();
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur !== 'kapsama') continue;
    const n = say(km, d, k);
    if (n.ac !== 0 || n.bil < 2) continue;
    const bil = bilinmeyenler(km, d, ks.secenekler);
    const h = km.secHucre[bil[0]!]!;
    if (islenen.has(h) || bil.some((s) => km.secHucre[s] !== h)) continue;
    islenen.add(h);
    const x = hucreDurum(km, d, h);
    if (x.acik || x.olasi < 2) continue;
    const gor = doluGordukleri(km, d, h);
    if (gor.length === 0) continue;
    r.push({ teknik: 'T2', acilan: [], kapanan: gor.map((s) => ref(km, s)), gerekce: { tur: 'tek-isik', hucre: ks.hucre }, ozel: [doluOzel(km, h)] });
    if (!hepsi) return r;
  }
  return r;
}

/** T3: sayısı dolan kütüğün kalan komşuları kapalı; açık parçanın gördüğü seçenekler kapalı. */
function t3(km: KisitModeli, d: Int8Array, hepsi: boolean): Adim[] {
  const r: Adim[] = [];
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur !== 'sayi' || ks.max === 0) continue;
    const n = say(km, d, k);
    if (n.bil === 0 || n.ac !== ks.max) continue;
    const bil = bilinmeyenler(km, d, ks.secenekler);
    r.push({ teknik: 'T3', acilan: [], kapanan: bil.map((s) => ref(km, s)), gerekce: { tur: 'kutuk-doldu', kutuk: ks.hucre, sayi: ks.max } });
    if (!hepsi) return r;
  }
  if (cokTurlu(km)) {
    // B2, hücre düzeyi: açık parçalar + türü belirsiz dolu hücreler kütüğün sayısını doldurdu → kalan komşular boş.
    const dolu = doluHucreler(km, d);
    for (let k = 0; k < km.kisitlar.length; k++) {
      const ks = km.kisitlar[k]!;
      if (ks.tur !== 'sayi' || ks.max === 0) continue;
      const hs = kutukHucreleri(km, k);
      let bilinen = 0;
      let belirsizVar = false;
      const kalan: number[] = [];
      for (const h of hs) {
        if (hucreDurum(km, d, h).acik) bilinen++;
        else if (dolu[h]! >= 0) {
          bilinen++;
          belirsizVar = true;
        } else for (const s of km.hucreSecenek[h]!) if (d[s] === BILINMIYOR) kalan.push(s);
      }
      if (!belirsizVar || bilinen !== ks.max || kalan.length === 0) continue;
      const ozel = Array.from(hs).filter((h) => dolu[h]! >= 0).map((h) => doluOzel(km, h));
      r.push({ teknik: 'T3', acilan: [], kapanan: kalan.map((s) => ref(km, s)), gerekce: { tur: 'kutuk-doldu', kutuk: ks.hucre, sayi: ks.max }, ozel });
      if (!hepsi) return r;
    }
  }
  for (let s = 0; s < km.m; s++) {
    if (d[s] !== ACIK) continue;
    const bil = bilinmeyenler(km, d, km.cakisma[s]!);
    if (bil.length === 0) continue;
    r.push({ teknik: 'T3', acilan: [], kapanan: bil.map((x) => ref(km, x)), gerekce: { tur: 'isikta', fener: km.secHucre[s]!, parca: km.secTur[s]! } });
    if (!hepsi) return r;
  }
  return r;
}

/**
 * Geçici atama: `ac` açılır, `kapa` kapanır, açılanların çakışmaları kapanır; dokunulan
 * kısıtlardan biri ihlal ediliyorsa ilk ihlali döndürür. Durum her durumda geri yüklenir.
 */
// Kısıt damgaları modele bağlı tutulur (B3): paylaşılan değişebilir dizi yok, modeller birbirini etkilemez.
const damgalar = new WeakMap<KisitModeli, { d: Int32Array; n: number }>();
function varsayimDenetle(km: KisitModeli, d: Int8Array, ac: readonly number[], kapa: readonly number[]): Celiski | null {
  let damgaK = damgalar.get(km);
  if (!damgaK) {
    damgaK = { d: new Int32Array(km.kisitlar.length), n: 0 };
    damgalar.set(km, damgaK);
  }
  const damga = ++damgaK.n;
  const degisen: number[] = [];
  let sonuc: Celiski | null = null;
  const yaz = (s: number, v: number): void => {
    if (d[s] === BILINMIYOR) {
      d[s] = v;
      degisen.push(s);
    } else if (d[s] !== v && !sonuc) {
      sonuc = v === ACIK ? { tur: 'ikilem', hucre: km.secHucre[s]! } : { tur: 'gorusme', a: km.secHucre[s]!, b: km.secHucre[s]! };
    }
  };
  for (const s of ac) yaz(s, ACIK);
  for (const s of kapa) yaz(s, KAPALI);
  for (const s of ac) {
    for (const c of km.cakisma[s]!) {
      if (d[c] === ACIK && !sonuc) sonuc = { tur: 'gorusme', a: km.secHucre[s]!, b: km.secHucre[c]! };
      else if (d[c] === BILINMIYOR) {
        d[c] = KAPALI;
        degisen.push(c);
      }
    }
  }
  if (!sonuc) {
    outer: for (const s of degisen) {
      for (const k of km.secKisit[s]!) {
        if (damgaK.d[k] === damga) continue;
        damgaK.d[k] = damga;
        const c = kisitIhlal(km, d, k);
        if (c) {
          sonuc = c;
          break outer;
        }
      }
    }
  }
  for (const s of degisen) d[s] = BILINMIYOR;
  return sonuc;
}

/**
 * T4: iki kısıtın birlikte okunması.
 * (a) X açılırsa (doğrudan çakışmalarıyla birlikte) bir hücre aydınlanamaz ya da bir kütük tutamazsa X kapalı.
 * (b) Kütük sayımı: kütüğün kalan komşularından sayıyı tamamlayan, birbirini görmeyen ve
 *     komşu kısıtları bozmayan bütün dizilimler sayılır; hepsinde olan açık, hiçbirinde olmayan kapalı.
 * Hiç dizilim kalmazsa durum çelişkilidir ('celiski').
 */
function t4(km: KisitModeli, d: Int8Array, hepsi: boolean): Adim[] | 'celiski' {
  const r: Adim[] = [];
  for (let s = 0; s < km.m; s++) {
    if (d[s] !== BILINMIYOR) continue;
    const c = varsayimDenetle(km, d, [s], []);
    if (!c || c.tur === 'ikilem') continue;
    let gerekce: Gerekce;
    if (c.tur === 'karanlik') gerekce = { tur: 'karanlik-birakir', hucre: c.hucre };
    else if (c.tur === 'kutuk') gerekce = { tur: 'kutugu-bozar', kutuk: c.kutuk, sayi: c.sayi };
    else if (c.tur === 'gorusme') gerekce = { tur: 'isikta', fener: c.b, parca: km.secTur[s]! };
    else gerekce = { tur: 'baykus', baykus: c.baykus };
    r.push({ teknik: 'T4', acilan: [], kapanan: [ref(km, s)], gerekce });
    if (!hepsi) return r;
  }
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (ks.tur !== 'sayi') continue;
    const n = say(km, d, k);
    if (n.bil === 0) continue;
    const gerek = ks.min - n.ac;
    const bil = bilinmeyenler(km, d, ks.secenekler);
    if (gerek < 0 || gerek > bil.length) return 'celiski';
    const hepsindeSay = new Int32Array(bil.length);
    // B2: hücre başına, hücrenin (herhangi bir türle) dolu olduğu dizilim sayısı
    const hucreSay = new Map<number, number>();
    let gecerli = 0;
    const secim: number[] = [];
    const dene = (bas: number): void => {
      if (secim.length === gerek) {
        const ac = secim.map((i) => bil[i]!);
        const kapa = bil.filter((_, i) => !secim.includes(i));
        if (varsayimDenetle(km, d, ac, kapa)) return;
        gecerli++;
        for (const i of secim) {
          hepsindeSay[i]!++;
          const h = km.secHucre[bil[i]!]!;
          hucreSay.set(h, (hucreSay.get(h) ?? 0) + 1);
        }
        return;
      }
      for (let i = bas; i <= bil.length - (gerek - secim.length); i++) {
        secim.push(i);
        dene(i + 1);
        secim.pop();
      }
    };
    dene(0);
    if (gecerli === 0) return 'celiski';
    const acilan: SecenekRef[] = [];
    const kapanan: SecenekRef[] = [];
    for (let i = 0; i < bil.length; i++) {
      if (hepsindeSay[i] === gecerli) acilan.push(ref(km, bil[i]!));
      else if (hepsindeSay[i] === 0) kapanan.push(ref(km, bil[i]!));
    }
    let ozel: OzelGerekce[] | undefined;
    if (cokTurlu(km)) {
      // Her dizilimde dolu olan ama türü değişen hücre: hangi türde olursa olsun gördüğü yerler kapanır.
      const kapali = new Set([...kapanan.map((x) => x.secenek), ...bil]);
      for (const [h, say_] of hucreSay) {
        if (say_ !== gecerli) continue;
        const turler = bil.filter((s, i) => km.secHucre[s] === h && hepsindeSay[i]! > 0);
        if (turler.length < 2) continue;
        const gor = doluGordukleri(km, d, h, turler).filter((s) => !kapali.has(s));
        for (const s of gor) {
          kapali.add(s);
          kapanan.push(ref(km, s));
        }
        if (gor.length) (ozel ??= []).push(doluOzel(km, h));
      }
    }
    if (acilan.length === 0 && kapanan.length === 0) continue;
    const a4: Adim = { teknik: 'T4', acilan, kapanan, gerekce: { tur: 'kutuk-sayim', kutuk: ks.hucre, sayi: ks.min } };
    if (ozel) a4.ozel = ozel;
    r.push(a4);
    if (!hepsi) return r;
  }
  return r;
}

/**
 * T5 içindeki sınırlı yayılım (KARARLAR.md, Ajan 05, 2026-12-04; şartname 3.2 "iki adımlık deneme"):
 * yalnızca T1–T3, en fazla T5_TUR tur. Her turda o anda görülen bütün T1–T3 adımları birlikte uygulanır.
 * Bu sınırda çelişki çıkmıyorsa deneme başarısızdır; daha derini tahmin sayılır.
 */
export const T5_TUR = 2;
function yayilim(km: KisitModeli, d: Int8Array): Celiski | null {
  for (let tur = 0; tur < T5_TUR; tur++) {
    const c = celiskiBul(km, d);
    if (c) return c;
    const adimlar = [...t1(km, d, true), ...t2(km, d, true), ...t3(km, d, true)];
    if (adimlar.length === 0) return null;
    for (const a of adimlar) {
      if (!uygula(d, a)) return { tur: 'ikilem', hucre: (a.acilan[0] ?? a.kapanan[0])!.hucre };
    }
  }
  return celiskiBul(km, d);
}

/** T5: X'i varsay, T1–T3 ile en fazla iki tur yay; çelişki çıkarsa tersini uygula. */
function t5(km: KisitModeli, d: Int8Array): Adim[] {
  for (const v of [ACIK, KAPALI]) {
    for (let s = 0; s < km.m; s++) {
      if (d[s] !== BILINMIYOR) continue;
      const d2 = d.slice();
      d2[s] = v;
      const c = yayilim(km, d2);
      if (!c) continue;
      const tersi = ref(km, s);
      return [{
        teknik: 'T5',
        acilan: v === KAPALI ? [tersi] : [],
        kapanan: v === ACIK ? [tersi] : [],
        gerekce: { tur: 'deneme', varsayim: tersi, deger: v === ACIK ? 'acik' : 'kapali', celiski: c },
      }];
    }
  }
  return [];
}

/** En düşük kademeli ilerleme yapan tekniğin ilk adımı; yoksa null. */
function sonrakiTeknikAdimi(km: KisitModeli, d: Int8Array): Adim | null {
  let a = t1(km, d, false);
  if (a.length) return a[0]!;
  a = t2(km, d, false);
  if (a.length) return a[0]!;
  a = t3(km, d, false);
  if (a.length) return a[0]!;
  const a4 = t4(km, d, false);
  if (a4 !== 'celiski' && a4.length) return a4[0]!;
  if (a4 === 'celiski') return null;
  a = t5(km, d);
  return a.length ? a[0]! : null;
}

/**
 * Tek bir tekniğin bu durumda bulduğu ilk adım (ilerleme yoksa boş dizi). Durum değişmez.
 * Testler ve ipucu motoru "bu teknik burada işe yarıyor mu?" sorusu için kullanır.
 */
export function teknikAdimi(km: KisitModeli, d: Int8Array, teknik: Teknik): Adim[] {
  if (teknik === 'T1') return t1(km, d, false);
  if (teknik === 'T2') return t2(km, d, false);
  if (teknik === 'T3') return t3(km, d, false);
  if (teknik === 'T4') {
    const a = t4(km, d, false);
    return a === 'celiski' ? [] : a;
  }
  return t5(km, d);
}

function bilinmeyenVar(d: Int8Array): boolean {
  for (let i = 0; i < d.length; i++) if (d[i] === BILINMIYOR) return true;
  return false;
}

// ---------------------------------------------------------------- zorluk

/** Tahtadaki kural sayısı: sayılı kütük, su, baykuş, ayna, çit, kovuk, çiçek, mum, renkli. */
export function kuralSayisi(km: KisitModeli): number {
  const t = km.tahta;
  const var_ = new Set<string>();
  for (let i = 0; i < t.n; i++) {
    const k = t.tur[i];
    if (k === SAYI) var_.add('sayi');
    else if (k === SU) var_.add('su');
    else if (k === BAYKUS) var_.add('baykus');
    else if (k === AYNA_EGIK || k === AYNA_TERS) var_.add('ayna');
    else if (k === CIT) var_.add('cit');
    else if (k === KOVUK) var_.add('kovuk');
    else if (k === CICEK) var_.add('cicek');
  }
  if (t.parcalar.includes('mum')) var_.add('mum');
  if (t.parcalar.includes('fenerA')) var_.add('renkli');
  return var_.size;
}

/**
 * Zorluk kademesi (1–10):
 *   kademe = taban + yoğunluk + boyut + kural, 1..10 arasına kırpılır; çözülemiyorsa 10.
 *   taban    : en yüksek teknik T1–T3 → 1, T4 → 2, T5 → 4
 *   yoğunluk : en yüksek T4 ise T4 adımı ≥2 → +1, ≥5 → +2;
 *              en yüksek T5 ise T5 adımı ≥2 → +1, ≥4 → +2, ≥7 → +3
 *   boyut    : hücre sayısı ≥49 (7×7) → +1, ≥81 (9×9) → +2
 *   kural    : tahtadaki kural sayısı − 1 (en az 0, en çok 2)
 * Örnek: 6×6 yalnızca T1–T3 → 1; 6×6 tek T4 → 2; 7×7 iki T4 → 4; 8×8 üç T5 → 6.
 */
export function kademeHesapla(enYuksek: number, teknikler: Record<string, number>, hucreSayisi: number, kurallar: number, cozuldu: boolean): number {
  if (!cozuldu) return 10;
  let k = enYuksek >= 5 ? 4 : enYuksek === 4 ? 2 : 1;
  if (enYuksek === 4) {
    const n = teknikler['T4'] ?? 0;
    k += n >= 5 ? 2 : n >= 2 ? 1 : 0;
  } else if (enYuksek === 5) {
    const n = teknikler['T5'] ?? 0;
    k += n >= 7 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
  }
  k += hucreSayisi >= 81 ? 2 : hucreSayisi >= 49 ? 1 : 0;
  k += Math.min(2, Math.max(0, kurallar - 1));
  return Math.max(1, Math.min(10, k));
}

// ---------------------------------------------------------------- dışa açık

/** Kısıt modelini insan teknikleriyle çözer. `baslangic` verilirse oradan başlar; seviyenin verilen parçaları her durumda açıktır. */
export function insanCoz(km: KisitModeli, baslangic?: Int8Array): InsanSonuc {
  const d = baslangic ? baslangic.slice() : new Int8Array(km.m);
  for (const s of km.verilen) d[s] = ACIK; // verilen parçalar baştan konmuş
  const adimlar: Adim[] = [];
  while (bilinmeyenVar(d)) {
    const a = sonrakiTeknikAdimi(km, d);
    if (!a) break;
    uygula(d, a);
    adimlar.push(a);
  }
  const cozuldu = !bilinmeyenVar(d) && celiskiBul(km, d) === null;
  const teknikler: Record<string, number> = {};
  let enYuksek = 0;
  for (const a of adimlar) {
    teknikler[a.teknik] = (teknikler[a.teknik] ?? 0) + 1;
    enYuksek = Math.max(enYuksek, TEKNIKLER.indexOf(a.teknik) + 1);
  }
  const kademe = kademeHesapla(enYuksek, teknikler, km.tahta.n, kuralSayisi(km), cozuldu);
  return { cozuldu, adimlar, teknikler, enYuksek, kademe, durum: d };
}

/** Seviyeyi (şema kaydı) insan çözücüsüyle çözer. */
export function seviyeInsanCoz(seviye: Pick<Seviye, 'g' | 'y' | 'tahta' | 'mumlar' | 'renkli' | 'verilen'>): InsanSonuc {
  return insanCoz(kisitModeliKur(seviyeAyristir(seviye)));
}

/** Adıma kurala özgü gerekçeleri ekler (varsa olanlarla birleştirir). */
function ozelEkle(km: KisitModeli, a: Adim): Adim {
  const ek = ozelGerekceler(km, a);
  if (!ek.length) return a;
  return { ...a, ozel: [...(a.ozel ?? []), ...ek] };
}

export type SonrakiAdimSonucu =
  | { durum: 'adim'; adim: Adim; hazirlik: Adim[] }
  | { durum: 'yanlis'; yanlislar: SecenekRef[] }
  | { durum: 'bitti' }
  | { durum: 'takildi' };

/**
 * İpucu için: oyuncunun koyduğu parçalarla başlayıp bir sonraki mantıklı adımı döndürür.
 * Parça koyma adımı tercih edilir: önce gereken eleme adımları `hazirlik` içinde verilir.
 * Oyuncunun çözümde olmayan parçaları varsa `yanlis` döner. Bütün çözüm parçaları konmuşsa `bitti`.
 */
export function sonrakiAdim(
  seviye: Pick<Seviye, 'g' | 'y' | 'tahta' | 'mumlar' | 'renkli' | 'verilen' | 'cozum'> | Pick<Seviye, 'g' | 'y' | 'tahta' | 'mumlar' | 'renkli' | 'verilen'>,
  acikSecenekler: readonly { hucre: number; tur: ParcaTuru }[],
): SonrakiAdimSonucu {
  const km = kisitModeliKur(seviyeAyristir(seviye));
  let cozum: Set<number>;
  if ('cozum' in seviye && typeof seviye.cozum === 'string') {
    cozum = new Set(
      cozumuAyristir(seviye.cozum).map((p) => {
        const s = secenekBul(km, p.hucre, p.tur);
        // B9: çözümde tahtaya konamayan parça varsa seviye bozuktur; sessizce yanlış ipucu vermek yerine dur.
        if (s < 0) throw new Error(`sonrakiAdim: çözümdeki ${p.tur} (hücre ${p.hucre}) bu tahtada konamaz`);
        return s;
      }),
    );
  } else {
    cozum = new Set(coz(km) ?? []);
  }
  const d = new Int8Array(km.m);
  for (const s of km.verilen) d[s] = ACIK;
  const yanlislar: SecenekRef[] = [];
  for (const p of acikSecenekler) {
    const s = secenekBul(km, p.hucre, p.tur);
    if (s < 0 || !cozum.has(s)) yanlislar.push({ secenek: s, hucre: p.hucre, tur: p.tur });
    else d[s] = ACIK;
  }
  if (yanlislar.length) return { durum: 'yanlis', yanlislar };
  let hepsi = true;
  for (const s of cozum) if (d[s] !== ACIK) hepsi = false;
  if (hepsi) return { durum: 'bitti' };
  const hazirlik: Adim[] = [];
  while (bilinmeyenVar(d)) {
    const a = sonrakiTeknikAdimi(km, d);
    if (!a) break;
    if (a.acilan.length) return { durum: 'adim', adim: ozelEkle(km, a), hazirlik };
    uygula(d, a);
    hazirlik.push(a);
  }
  // Koyma adımı bulunamadı: ilk eleme adımını öner.
  if (hazirlik.length) return { durum: 'adim', adim: ozelEkle(km, hazirlik[0]!), hazirlik: [] };
  return { durum: 'takildi' };
}
