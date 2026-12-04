// Fener dostları albümü (Ajan 15): açılma koşulları, sayfa ödülleri, seçili dost, festival dostu.
// Koşullar tasarim/dostlar.json'dan (Ajan 08) okunur. Dost yalnızca görünüştür: güç farkı yok.
// Işık tanesi hiçbir koşula girmez ("para avantaj sağlamaz").

import dostlarJson from '../../../tasarim/dostlar.json';
import type { Kayit } from '../kayit/index.ts';
import { EKONOMI } from './ekonomi.ts';
import { dunyaAcikMi, dunyaYildizi } from './ilerleme.ts';

export type AcilmaKosulu =
  | { tur: 'dunyaGiris'; dunya: number }
  | { tur: 'dunyaYildiz'; dunya: number; esik: number }
  | { tur: 'gunlukBulmaca'; adet: number }
  | { tur: 'festival'; sira: number };

export interface AlbumDostu {
  id: string;
  aile: string;
  /** Ailedeki sıra (1–8). */
  sira: number;
  acilma: AcilmaKosulu;
}

interface HamDost {
  id: string;
  aile: string;
  acilma: AcilmaKosulu;
}

/** Aile kimlikleri dünya sırasıyla (albüm sayfaları). */
export const AILELER: readonly string[] = (dostlarJson as { aileler: { id: string; dunya: number }[] }).aileler
  .slice()
  .sort((a, b) => a.dunya - b.dunya)
  .map((a) => a.id);

/** 64 dost, albüm sırasıyla. */
export const ALBUM: readonly AlbumDostu[] = (dostlarJson as { dostlar: HamDost[] }).dostlar.map((d) => ({
  id: d.id,
  aile: d.aile,
  sira: Number(d.id.split('-')[1]),
  acilma: d.acilma,
}));

/** Bir ailenin (sayfanın) dostları. */
export function sayfaDostlari(aile: string): AlbumDostu[] {
  return ALBUM.filter((d) => d.aile === aile);
}

/** Henüz oyunda olmayan özelliklere bağlı koşullar (arayüz "yakında" yazar). */
export const YAKINDA_KOSULLAR: ReadonlySet<AcilmaKosulu['tur']> = new Set(['gunlukBulmaca', 'festival']);

/** Toplam çözülen günlük bulmaca (her zorluk ayrı; geriye dönük dahil). */
export function gunlukCozulen(k: Pick<Kayit, 'gunluk'>): number {
  let t = 0;
  for (const g of Object.values(k.gunluk)) t += Object.keys(g).length;
  return t;
}

export interface KosulDurumu {
  tamam: boolean;
  mevcut: number;
  gerekli: number;
  /** Koşulun dayandığı özellik henüz yok. */
  yakinda: boolean;
}

/** Bir dostun açılma koşulunun durumu (açılmış olup olmadığından bağımsız). */
export function kosulDurumu(k: Kayit, d: AlbumDostu): KosulDurumu {
  const a = d.acilma;
  switch (a.tur) {
    case 'dunyaGiris': {
      const acik = dunyaAcikMi(k, a.dunya);
      return { tamam: acik, mevcut: acik ? 1 : 0, gerekli: 1, yakinda: false };
    }
    case 'dunyaYildiz': {
      const y = dunyaYildizi(k, a.dunya);
      return { tamam: y >= a.esik, mevcut: y, gerekli: a.esik, yakinda: false };
    }
    case 'gunlukBulmaca': {
      const n = gunlukCozulen(k);
      return { tamam: n >= a.adet, mevcut: n, gerekli: a.adet, yakinda: YAKINDA_KOSULLAR.has(a.tur) };
    }
    case 'festival':
      // Yalnızca festival ödül yolu verir (festivalDostuVer).
      return { tamam: k.album.acilan.includes(d.id), mevcut: 0, gerekli: 1, yakinda: YAKINDA_KOSULLAR.has(a.tur) };
  }
}

export interface AlbumGuncellemesi {
  yeniDostlar: string[];
  /** Bu güncellemede tamamlanan sayfalar (aile kimliği). */
  tamamSayfalar: string[];
  tumAlbum: boolean;
  /** Verilen toplam ışık (yeni dost + sayfa + bütün albüm). */
  isik: number;
}

function dostEkle(k: Kayit, id: string, g: AlbumGuncellemesi): void {
  if (k.album.acilan.includes(id)) return;
  const aileOnce = new Set(k.album.acilan);
  k.album.acilan.push(id);
  g.yeniDostlar.push(id);
  const odul = EKONOMI.kazanc.album;
  g.isik += odul.yeniDost;
  const aile = ALBUM.find((d) => d.id === id)?.aile;
  if (aile) {
    const sayfa = sayfaDostlari(aile);
    if (sayfa.every((d) => d.id === id || aileOnce.has(d.id))) {
      g.tamamSayfalar.push(aile);
      g.isik += odul.sayfaTamam;
    }
  }
  if (ALBUM.every((d) => k.album.acilan.includes(d.id))) {
    g.tumAlbum = true;
    g.isik += odul.tumAlbum;
  }
  if (!k.album.secili) k.album.secili = id;
}

const bosGuncelleme = (): AlbumGuncellemesi => ({ yeniDostlar: [], tamamSayfalar: [], tumAlbum: false, isik: 0 });

/**
 * Koşulu sağlanan bütün dostları açar ve ödülleri (ekonomi.json kazanc.album) ışığa ekler.
 * Ödül her dost/sayfa için yalnızca bir kez verilir: açılma geri alınmaz.
 */
export function albumGuncelle(k: Kayit): AlbumGuncellemesi {
  const g = bosGuncelleme();
  for (const d of ALBUM) {
    if (d.acilma.tur === 'festival' || k.album.acilan.includes(d.id)) continue;
    if (kosulDurumu(k, d).tamam) dostEkle(k, d.id, g);
  }
  k.ekonomi.isik += g.isik;
  return g;
}

/**
 * Festival ödül yolunun dost adımı (ekonomi.json festival.adimlar, `siradaki-festival-dostu`):
 * sırası en küçük, henüz açılmamış festival dostu verilir; hepsi açıksa yedek ışık.
 */
export function festivalDostuVer(k: Kayit): AlbumGuncellemesi & { dost: string | null } {
  const g = bosGuncelleme();
  const siradaki = ALBUM.filter((d) => d.acilma.tur === 'festival' && !k.album.acilan.includes(d.id)).sort(
    (a, b) => (a.acilma as { sira: number }).sira - (b.acilma as { sira: number }).sira,
  )[0];
  if (siradaki) {
    dostEkle(k, siradaki.id, g);
    k.ekonomi.isik += g.isik;
    return { ...g, dost: siradaki.id };
  }
  const adim = EKONOMI.festival.adimlar.find((a) => a.dost === 'siradaki-festival-dostu');
  g.isik = adim?.yedek?.isik ?? 0;
  k.ekonomi.isik += g.isik;
  return { ...g, dost: null };
}

/** Tahtada feneri taşıyan dost: seçili ve açılmış olan; yoksa ilk açılan; o da yoksa Işıltı. */
export function seciliDost(k: Pick<Kayit, 'album'>): string {
  const { secili, acilan } = k.album;
  if (secili && acilan.includes(secili)) return secili;
  return acilan[0] ?? ALBUM[0]!.id;
}

/** Dost seçer; yalnızca açılmış dost seçilebilir. */
export function dostSec(k: Kayit, id: string): boolean {
  if (!k.album.acilan.includes(id)) return false;
  k.album.secili = id;
  return true;
}
