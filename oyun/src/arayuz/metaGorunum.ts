// Meta ekranlarının saf yardımcıları (Ajan 17): dil anahtarları, harita yerleşimi, seri göstergesi.
// DOM yok; testte doğrudan denetlenir.

import type { AlbumDostu, KosulDurumu } from '../meta/index.ts';
import { kademeHesapla, sonrakiEsik, EKONOMI } from '../meta/index.ts';
import type { Degiskenler } from '../dil/dil.ts';

/** Dost kimliğinin dil anahtarı parçası: `bocek-1` → `bocek1` (anahtar biçimi: `dost.bocek1.ad`). */
export function dostAnahtari(id: string): string {
  return id.replace(/-/g, '');
}

/** Dost metin anahtarları. */
export function dostMetinleri(id: string): { ad: string; tur: string; kisilik: string } {
  const s = dostAnahtari(id);
  return { ad: `dost.${s}.ad`, tur: `dost.${s}.tur`, kisilik: `dost.${s}.kisilik` };
}

/** Dünya adı anahtarı (`dunya.d1.ad`). */
export function dunyaAdiAnahtari(dunya: number): string {
  return `dunya.d${dunya}.ad`;
}

/** Kilitli dostun açılma koşulu cümlesi (anahtar + değişkenler). */
export function kosulMetni(d: AlbumDostu, durum: KosulDurumu): { anahtar: string; degiskenler: Degiskenler } {
  const a = d.acilma;
  switch (a.tur) {
    case 'dunyaGiris':
      return { anahtar: 'album.kosul.dunyaGiris', degiskenler: { dunya: a.dunya } };
    case 'dunyaYildiz':
      return { anahtar: 'album.kosul.dunyaYildiz', degiskenler: { dunya: a.dunya, esik: a.esik, mevcut: Math.min(durum.mevcut, a.esik) } };
    case 'gunlukBulmaca':
      return { anahtar: 'album.kosul.gunlukBulmaca', degiskenler: { adet: a.adet, mevcut: Math.min(durum.mevcut, a.adet) } };
    case 'festival':
      return { anahtar: 'album.kosul.festival', degiskenler: {} };
  }
}

/** Harita düğümleri arası dikey aralık (px). */
export const DUGUM_ARALIK = 84;
/** Harita yolunun üst/alt payı (px). */
export const YOL_PAY = 56;

/** Haritada seviye düğümünün konumu: x yüzde (yılan gibi kıvrılan yol), y piksel. */
export function dugumKonumu(no: number): { x: number; y: number } {
  const x = 50 + 30 * Math.sin((no - 1) * 0.78);
  return { x: Math.round(x * 10) / 10, y: YOL_PAY + (no - 1) * DUGUM_ARALIK };
}

/** n düğümlü yolun yüksekliği (px). */
export function yolYuksekligi(n: number): number {
  return n <= 0 ? 0 : YOL_PAY * 2 + (n - 1) * DUGUM_ARALIK;
}

/** Düğümlerden geçen yumuşak SVG yolu (viewBox: 0..100 × 0..yükseklik). */
export function yolCizgisi(n: number): string {
  if (n <= 0) return '';
  const p = Array.from({ length: n }, (_, i) => dugumKonumu(i + 1));
  let d = `M${p[0]!.x},${p[0]!.y}`;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!;
    const b = p[i]!;
    const orta = (a.y + b.y) / 2;
    d += ` C${a.x},${orta} ${b.x},${orta} ${b.x},${b.y}`;
  }
  return d;
}

export interface SeriGostergesi {
  sayac: number;
  kademe: number;
  /** Kademe sayısı (5). */
  enCok: number;
  /** Bir sonraki kademeye ilerleme 0..1 (en üstte 1). */
  oran: number;
  sonrakiEsik: number | null;
}

/** Kusursuz Seri göstergesinin verisi. */
export function seriGostergesi(sayac: number): SeriGostergesi {
  const kademe = kademeHesapla(sayac);
  const kademeler = EKONOMI.kusursuzSeri.kademeler;
  const esik = sonrakiEsik(sayac);
  const alt = kademeler.find((k) => k.kademe === kademe)?.esik ?? 0;
  const oran = esik === null ? 1 : Math.max(0, Math.min(1, (sayac - alt) / (esik - alt)));
  return { sayac, kademe, enCok: kademeler.length, oran, sonrakiEsik: esik };
}
