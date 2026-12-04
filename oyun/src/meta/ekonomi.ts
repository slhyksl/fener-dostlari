// Işık tanesi ekonomisi (Ajan 15). Bütün değerler tasarim/ekonomi/ekonomi.json'dan (Ajan 07) okunur;
// burada sayı kopyalanmaz. Saf mantık: DOM yok.

import ekonomiJson from '../../../tasarim/ekonomi/ekonomi.json';

export interface SeriKademesi {
  kademe: number;
  esik: number;
  isikCarpani: number;
  kalkan: boolean;
  bedavaIpucu: boolean;
  gorunum: string | null;
}

/** Ekonominin meta katmanının kullandığı kısmı (tip denetimli görünüm). */
export interface EkonomiTablosu {
  yildiz: { dunyaKapisi: { kapiBasina: number } };
  kazanc: {
    seviyeIlk: Record<'1' | '2' | '3', number>;
    seviyeDunyaEki: number[];
    seviyeTekrar: number;
    dunyaBitis: number;
    seviyeSonuReklamCarpani: number;
    gunlukHediye: number;
    gunlukHediyeReklamEk: number;
    album: { yeniDost: number; sayfaTamam: number; tumAlbum: number };
  };
  harcama: {
    ipucu: number;
    kalp: number;
    seriKurtarma: { kademeBasina: number };
    yardimEli: { gundeEnFazla: number };
  };
  kusursuzSeri: {
    kademeler: SeriKademesi[];
    kurtarma: { gundeEnFazla: number };
  };
  festival: { adimlar: { esik: number; dost?: string; yedek?: { isik?: number } }[] };
}

/** Ekonomi tablosu (ekonomi.json). */
export const EKONOMI: EkonomiTablosu = ekonomiJson as unknown as EkonomiTablosu;

/** Dünyanın seviye ilk bitiş ekini verir (D1–2: 0 … D7–8: 3). */
export function dunyaEki(dunya: number): number {
  return EKONOMI.kazanc.seviyeDunyaEki[dunya - 1] ?? 0;
}

const ilkKazanc = (yildiz: number): number =>
  yildiz <= 0 ? 0 : EKONOMI.kazanc.seviyeIlk[String(Math.min(3, yildiz)) as '1' | '2' | '3'];

export interface SeviyeKazancGirdisi {
  dunya: number;
  /** Önceki en iyi yıldız (0 = hiç çözülmemiş). */
  onceki: number;
  /** Bu çözümün yıldızı (1–3). */
  yeni: number;
  /** Kusursuz Seri ışık çarpanı (1 = yok). */
  carpan?: number;
}

/**
 * Seviye bitişinin ışık kazancı (ekonomi.md §2):
 * ilk çözüm → seviyeIlk[yıldız] + dünya eki; tekrar ve yıldız arttı → yalnızca fark;
 * tekrar ve yıldız artmadı → seviyeTekrar. Seri çarpanı yukarı yuvarlanır (K1'de de hissedilsin).
 */
export function seviyeKazanci(g: SeviyeKazancGirdisi): number {
  const yeni = Math.max(1, Math.min(3, Math.round(g.yeni)));
  let taban: number;
  if (g.onceki <= 0) taban = ilkKazanc(yeni) + dunyaEki(g.dunya);
  else if (yeni > g.onceki) taban = ilkKazanc(yeni) - ilkKazanc(g.onceki);
  else taban = EKONOMI.kazanc.seviyeTekrar;
  const carpan = g.carpan ?? 1;
  return carpan > 1 ? Math.ceil(taban * carpan - 1e-9) : taban;
}

/** Yerel takvim günü sayısı (YYYYAAGG): günde-bir sınırları için. */
export function gunNo(tarih: Date): number {
  return tarih.getFullYear() * 10000 + (tarih.getMonth() + 1) * 100 + tarih.getDate();
}
