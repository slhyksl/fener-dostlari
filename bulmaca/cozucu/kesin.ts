// Kesin çözücü: üç durumlu seçenekler, sayaçlı yayılım, iz ile geri alma, ikili dallanma.
import type { KisitModeli } from '../kisit.ts';
import { cozumDizisi } from '../model.ts';

/** Seçenek durumu. */
export const BILINMIYOR = 0;
export const ACIK = 1;
export const KAPALI = -1;

interface Arama {
  km: KisitModeli;
  durum: Int8Array;
  ac: Int32Array; // kısıttaki açık sayısı
  bil: Int32Array; // kısıttaki bilinmeyen sayısı
  iz: Int32Array;
  izUzun: number;
  kKuyruk: Int32Array;
  kKuyrukta: Uint8Array;
  kBas: number;
  kSon: number;
  sKuyruk: Int32Array; // açılan, çakışmaları kapatılacak seçenekler
  sBas: number;
  sSon: number;
}

function aramaKur(km: KisitModeli): Arama {
  const K = km.kisitlar.length;
  const bil = new Int32Array(K);
  for (let k = 0; k < K; k++) bil[k] = km.kisitlar[k]!.secenekler.length;
  return {
    km,
    durum: new Int8Array(km.m),
    ac: new Int32Array(K),
    bil,
    iz: new Int32Array(km.m),
    izUzun: 0,
    kKuyruk: new Int32Array(K + 1),
    kKuyrukta: new Uint8Array(K),
    kBas: 0,
    kSon: 0,
    sKuyruk: new Int32Array(km.m + 1),
    sBas: 0,
    sSon: 0,
  };
}

function kEkle(a: Arama, k: number): void {
  if (a.kKuyrukta[k]) return;
  a.kKuyrukta[k] = 1;
  a.kKuyruk[a.kSon] = k;
  a.kSon = (a.kSon + 1) % a.kKuyruk.length;
}

/** Seçeneği ata; zaten tersine atanmışsa false. */
function ata(a: Arama, s: number, v: number): boolean {
  const d = a.durum[s]!;
  if (d !== BILINMIYOR) return d === v;
  a.durum[s] = v;
  a.iz[a.izUzun++] = s;
  const ks = a.km.secKisit[s]!;
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i]!;
    a.bil[k]!--;
    if (v === ACIK) a.ac[k]!++;
    kEkle(a, k);
  }
  if (v === ACIK) {
    a.sKuyruk[a.sSon] = s;
    a.sSon = (a.sSon + 1) % a.sKuyruk.length;
  }
  return true;
}

function kuyrukTemizle(a: Arama): void {
  while (a.kBas !== a.kSon) {
    a.kKuyrukta[a.kKuyruk[a.kBas]!] = 0;
    a.kBas = (a.kBas + 1) % a.kKuyruk.length;
  }
  a.sBas = a.sSon;
}

/** Sabit noktaya kadar yayar; çelişkide false (kuyruklar temizlenir). */
function yay(a: Arama): boolean {
  const { km, durum } = a;
  for (;;) {
    if (a.sBas !== a.sSon) {
      const s = a.sKuyruk[a.sBas]!;
      a.sBas = (a.sBas + 1) % a.sKuyruk.length;
      const c = km.cakisma[s]!;
      for (let i = 0; i < c.length; i++) {
        if (!ata(a, c[i]!, KAPALI)) {
          kuyrukTemizle(a);
          return false;
        }
      }
      continue;
    }
    if (a.kBas !== a.kSon) {
      const k = a.kKuyruk[a.kBas]!;
      a.kBas = (a.kBas + 1) % a.kKuyruk.length;
      a.kKuyrukta[k] = 0;
      const ks = km.kisitlar[k]!;
      const ac = a.ac[k]!;
      const bil = a.bil[k]!;
      if (ac > ks.max || ac + bil < ks.min) {
        kuyrukTemizle(a);
        return false;
      }
      if (bil === 0) continue;
      let v = 0;
      if (ac === ks.max) v = KAPALI;
      else if (ac + bil === ks.min) v = ACIK;
      if (v !== 0) {
        const l = ks.secenekler;
        for (let i = 0; i < l.length; i++) {
          if (durum[l[i]!] === BILINMIYOR) ata(a, l[i]!, v);
        }
      }
      continue;
    }
    return true;
  }
}

function geriAl(a: Arama, isaret: number): void {
  const { km, durum } = a;
  while (a.izUzun > isaret) {
    const s = a.iz[--a.izUzun]!;
    const v = durum[s]!;
    durum[s] = BILINMIYOR;
    const ks = km.secKisit[s]!;
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i]!;
      a.bil[k]!++;
      if (v === ACIK) a.ac[k]!--;
    }
  }
}

/** Dallanacak seçenek: en az bilinmeyenli karşılanmamış kısıttan; yoksa herhangi bir bilinmeyen; yoksa -1. */
function dalSec(a: Arama): number {
  const { km, durum } = a;
  let enIyi = -1;
  let enAz = 1 << 30;
  for (let k = 0; k < km.kisitlar.length; k++) {
    const ks = km.kisitlar[k]!;
    if (a.ac[k]! < ks.min && a.bil[k]! < enAz) {
      enAz = a.bil[k]!;
      enIyi = k;
      if (enAz <= 2) break;
    }
  }
  if (enIyi >= 0) {
    const l = km.kisitlar[enIyi]!.secenekler;
    for (let i = 0; i < l.length; i++) if (durum[l[i]!] === BILINMIYOR) return l[i]!;
  }
  for (let s = 0; s < km.m; s++) if (durum[s] === BILINMIYOR) return s;
  return -1;
}

/** Başlangıç durumunu kurar (yasaklar kapalı, seviyenin verilen parçaları açık, `baslangic` açık/kapalıları); çelişkide null. */
function baslat(km: KisitModeli, baslangic?: Int8Array): Arama | null {
  const a = aramaKur(km);
  for (let k = 0; k < km.kisitlar.length; k++) kEkle(a, k);
  for (let s = 0; s < km.m; s++) if (km.yasak[s]) ata(a, s, KAPALI);
  // verilen parçalar baştan açık (yasaklıysa ya da birbiriyle çakışıyorsa çözüm yok)
  for (const s of km.verilen) if (!ata(a, s, ACIK)) return null;
  if (baslangic) {
    for (let s = 0; s < km.m; s++) {
      const v = baslangic[s]!;
      if (v !== BILINMIYOR && !ata(a, s, v)) return null;
    }
  }
  return yay(a) ? a : null;
}

/**
 * Çözüm sayısı, en çok `sinir` kadar sayılır (tek çözüm kanıtı için sinir = 2 yeter).
 * Her çözüm tam bir kez sayılır: her dal bir seçeneği açık ya da kapalı sabitler, dallar ayrıktır;
 * kısıtlar karşılandıktan sonra kalan bilinmeyenler üzerinden de dallanılır.
 * `ilk` verilirse bulunan ilk çözümün açık seçenekleri oraya yazılır.
 */
export function cozumSay(km: KisitModeli, sinir = 2, baslangic?: Int8Array, ilk?: number[]): number {
  const a = baslat(km, baslangic);
  if (!a) return 0;
  let sayi = 0;
  const ara = (): void => {
    const s = dalSec(a);
    if (s < 0) {
      if (sayi === 0 && ilk) {
        ilk.length = 0;
        for (let i = 0; i < km.m; i++) if (a.durum[i] === ACIK) ilk.push(i);
      }
      sayi++;
      return;
    }
    for (const v of [ACIK, KAPALI]) {
      const isaret = a.izUzun;
      if (ata(a, s, v) && yay(a)) ara();
      geriAl(a, isaret);
      if (sayi >= sinir) return;
    }
  };
  ara();
  return sayi;
}

/** Bir çözüm bulur: açık seçeneklerin listesi; çözüm yoksa null. */
export function coz(km: KisitModeli, baslangic?: Int8Array): number[] | null {
  const ilk: number[] = [];
  return cozumSay(km, 1, baslangic, ilk) > 0 ? ilk : null;
}

/** Açık seçenek listesini SEMA `cozum` dizisine çevirir. */
export function cozumuDiziyeCevir(km: KisitModeli, acik: readonly number[]): string {
  return cozumDizisi(km.tahta.n, acik.map((s) => ({ hucre: km.secHucre[s]!, tur: km.secTur[s]! })));
}
