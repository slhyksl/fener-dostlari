// Kusursuz Seri, kurtarma ve yardım eli (Ajan 15). Kurallar: tasarim/ekonomi/ekonomi.md §4–5.
// Saf mantık; kayıt nesnesini yerinde değiştiren fonksiyonlar `KayitYoneticisi.degistir` içinde çağrılır.
//
// Şemada karşılığı olmayan küçük durumlar (kaybedilen seri, günlük sayaçlar) V1'in genel sayaç
// tablosunda `meta.` önekiyle tutulur (basarimlar.sayaclar; bilinmeyen anahtarlar korunur).
// Ajan 16'dan V2'de kendi alanları istendi (ofis/istekler/2026-12-04-15-16-meta-alanlari.md).

import type { Kayit } from '../kayit/index.ts';
import { EKONOMI, type SeriKademesi } from './ekonomi.ts';

export const SAYAC = {
  seriKayip: 'meta.seriKayip',
  kurtarmaGun: 'meta.seriKurtarmaGun',
  kurtarmaSayisi: 'meta.seriKurtarmaSayisi',
  yardimEliGun: 'meta.yardimEliGun',
  yardimEliSayisi: 'meta.yardimEliSayisi',
} as const;

const sayac = (k: Pick<Kayit, 'basarimlar'>, ad: string): number => k.basarimlar.sayaclar[ad] ?? 0;

/** Seri sayacına göre kademe (0–5). */
export function kademeHesapla(sayacDegeri: number): number {
  let kademe = 0;
  for (const k of EKONOMI.kusursuzSeri.kademeler) if (sayacDegeri >= k.esik) kademe = Math.max(kademe, k.kademe);
  return kademe;
}

/** Kademenin avantajları; kademe 0 → avantaj yok. */
export function kademeBilgisi(kademe: number): SeriKademesi {
  const k = EKONOMI.kusursuzSeri.kademeler.find((x) => x.kademe === kademe);
  return k ?? { kademe: 0, esik: 0, isikCarpani: 1, kalkan: false, bedavaIpucu: false, gorunum: null };
}

/** Bir sonraki kademenin eşiği; en üst kademede null. */
export function sonrakiEsik(sayacDegeri: number): number | null {
  for (const k of EKONOMI.kusursuzSeri.kademeler) if (sayacDegeri < k.esik) return k.esik;
  return null;
}

export interface SeriDegisimi {
  oncekiSayac: number;
  sayac: number;
  oncekiKademe: number;
  kademe: number;
  /** Seri bu seviyede büyüdü mü? */
  buyudu: boolean;
}

/**
 * Yolculuk seviyesi bitti. Kalpler bitince kalp alınarak sürdürülen seviye seriyi bozmaz ama büyütmez.
 * (Günlük bulmaca ve etkinlik seviyeleri bu fonksiyonu çağırmaz.)
 */
export function seriIlerlet(k: Kayit, kalpAlindi: boolean): SeriDegisimi {
  const s = k.seriler.kusursuz;
  const oncekiSayac = s.sayac;
  const oncekiKademe = kademeHesapla(oncekiSayac);
  if (!kalpAlindi) s.sayac = oncekiSayac + 1;
  s.kademe = kademeHesapla(s.sayac);
  // Yeni bir seviye bitti: bekleyen kurtarma teklifi düşer.
  if (k.basarimlar.sayaclar[SAYAC.seriKayip]) k.basarimlar.sayaclar[SAYAC.seriKayip] = 0;
  return { oncekiSayac, sayac: s.sayac, oncekiKademe, kademe: s.kademe, buyudu: !kalpAlindi };
}

/**
 * Seviye kaybedildi (kalpler bitti ve oyuncu baştan başladı ya da çıktı): seri sıfırlanır.
 * Kaybedilen seri kurtarma için saklanır. Seri zaten 0 ise hiçbir şey olmaz.
 */
export function seriKaybet(k: Kayit): { kayipSayac: number; kayipKademe: number } {
  const s = k.seriler.kusursuz;
  const kayipSayac = s.sayac;
  if (kayipSayac > 0) k.basarimlar.sayaclar[SAYAC.seriKayip] = kayipSayac;
  s.sayac = 0;
  s.kademe = 0;
  return { kayipSayac, kayipKademe: kademeHesapla(kayipSayac) };
}

export interface KurtarmaTeklifi {
  /** Kurtarılabilecek seri sayacı. */
  sayac: number;
  kademe: number;
  /** Işık fiyatı: kademeBasina × kaybedilen kademe. */
  fiyat: number;
  /** Bugün kalan kurtarma hakkı. */
  kalanHak: number;
}

/** Kaybedilen seri için kurtarma teklifi; kademe 0 iken ya da günlük hak bittiyse null (önerilmez). */
export function kurtarmaTeklifi(k: Kayit, gun: number): KurtarmaTeklifi | null {
  const kayip = sayac(k, SAYAC.seriKayip);
  const kademe = kademeHesapla(kayip);
  if (kademe <= 0 || k.seriler.kusursuz.sayac > 0) return null;
  const kullanilan = sayac(k, SAYAC.kurtarmaGun) === gun ? sayac(k, SAYAC.kurtarmaSayisi) : 0;
  const kalanHak = EKONOMI.kusursuzSeri.kurtarma.gundeEnFazla - kullanilan;
  if (kalanHak <= 0) return null;
  return { sayac: kayip, kademe, fiyat: EKONOMI.harcama.seriKurtarma.kademeBasina * kademe, kalanHak };
}

/**
 * Seriyi kurtarır. `odeme`: 'isik' (fiyat düşülür; yetmezse false) ya da 'reklam' (ödül hak edilmiş olmalı).
 * Zaman baskısı yok: teklif, yeni bir seviye bitene kadar geçerlidir.
 */
export function seriKurtar(k: Kayit, gun: number, odeme: 'isik' | 'reklam'): boolean {
  const teklif = kurtarmaTeklifi(k, gun);
  if (!teklif) return false;
  if (odeme === 'isik') {
    if (k.ekonomi.isik < teklif.fiyat) return false;
    k.ekonomi.isik -= teklif.fiyat;
  }
  const sc = k.basarimlar.sayaclar;
  if (sc[SAYAC.kurtarmaGun] !== gun) {
    sc[SAYAC.kurtarmaGun] = gun;
    sc[SAYAC.kurtarmaSayisi] = 0;
  }
  sc[SAYAC.kurtarmaSayisi] = (sc[SAYAC.kurtarmaSayisi] ?? 0) + 1;
  sc[SAYAC.seriKayip] = 0;
  k.seriler.kusursuz.sayac = teklif.sayac;
  k.seriler.kusursuz.kademe = teklif.kademe;
  return true;
}

/** Yardım eli (ekonomi.json harcama.yardimEli): ipucu stoğu 0 ve ışık < ipucu fiyatı ise günde 1 bedava ipucu. */
export function yardimEliUygunMu(k: Kayit, gun: number): boolean {
  if (k.ekonomi.ipucu > 0 || k.ekonomi.isik >= EKONOMI.harcama.ipucu) return false;
  const kullanilan = sayac(k, SAYAC.yardimEliGun) === gun ? sayac(k, SAYAC.yardimEliSayisi) : 0;
  return kullanilan < EKONOMI.harcama.yardimEli.gundeEnFazla;
}

/** İpucunun nereden ödendiği. */
export type IpucuKaynagi = 'bedava' | 'stok' | 'isik' | 'yardimEli' | 'reklam';

/**
 * İpucu öder. Sıra: seviye başı bedava hak (kademe ≥ 4) → stok → (oyuncu seçerse) ışık → yardım eli.
 * `isikla`: stok yokken ışıkla ödemeye oyuncu onay verdi mi. Ödenemezse null (reklam önerilir).
 */
export function ipucuOde(k: Kayit, gun: number, secenek: { bedavaHak: boolean; isikla: boolean }): IpucuKaynagi | null {
  if (secenek.bedavaHak) return 'bedava';
  if (k.ekonomi.ipucu > 0) {
    k.ekonomi.ipucu -= 1;
    return 'stok';
  }
  if (secenek.isikla && k.ekonomi.isik >= EKONOMI.harcama.ipucu) {
    k.ekonomi.isik -= EKONOMI.harcama.ipucu;
    return 'isik';
  }
  if (yardimEliUygunMu(k, gun)) {
    const sc = k.basarimlar.sayaclar;
    if (sc[SAYAC.yardimEliGun] !== gun) {
      sc[SAYAC.yardimEliGun] = gun;
      sc[SAYAC.yardimEliSayisi] = 0;
    }
    sc[SAYAC.yardimEliSayisi] = (sc[SAYAC.yardimEliSayisi] ?? 0) + 1;
    return 'yardimEli';
  }
  return null;
}

/** Işıkla +1 kalp; yetmezse false. */
export function kalpAl(k: Kayit): boolean {
  if (k.ekonomi.isik < EKONOMI.harcama.kalp) return false;
  k.ekonomi.isik -= EKONOMI.harcama.kalp;
  return true;
}
