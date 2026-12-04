// Oynanış için küçük seviye ayrıştırıcısı (tasarim/seviyeler/SEMA.md).
// Yalnızca tahta boyutu, hücre karakterleri ve `cozum` dizesi okunur;
// ışık ve kısıt hesabı bulmaca/ katmanının işidir.

import { PARCA_KARAKTER, PARCA_TURLERI, type ParcaTuru } from '../../../bulmaca/model.ts';

/** Oyuncunun koyabildiği parça türü (bulmaca/model.ts `ParcaTuru`). */
export type Parca = ParcaTuru;

/** SEMA.md'deki seviye nesnesinin oynanışın kullandığı kısmı. */
export interface SeviyeVerisi {
  id: string;
  g: number;
  y: number;
  tahta: readonly string[];
  cozum: string;
  /** Başta yerinde duran, kaldırılamayan parçalar (`cozum` biçiminde). */
  verilen?: string;
  mumlar?: boolean;
  renkli?: boolean;
}

/** Ayrıştırılmış, oynanışa hazır seviye. Hücre numarası = satır * g + sütun. */
export interface OyunSeviyesi {
  id: string;
  g: number;
  y: number;
  /** Hücre karakterleri, satırlar art arda. */
  hucreler: readonly string[];
  /** Her hücre için çözümdeki parça (yoksa null). */
  cozum: readonly (Parca | null)[];
  /** Her hücre için verilen (sabit) parça, yoksa null. Verilenler çözümün parçasıdır. */
  verilen: readonly (Parca | null)[];
  /** Dokunuşla dönülen parça türleri (boş hariç), sırasıyla. */
  dongu: readonly Parca[];
}

/** Çözüm karakteri → parça; tablo bulmaca/model.ts'den türetilir. */
const COZUM_KARAKTERI: ReadonlyMap<string, Parca | null> = new Map<string, Parca | null>([
  ['.', null],
  ...PARCA_TURLERI.map((p): [string, Parca] => [PARCA_KARAKTER[p], p]),
]);

/** Parçayı çözüm dizesindeki karakterine çevirir (null → '.'). */
export function parcaKarakteri(p: Parca | null): string {
  return p === null ? '.' : PARCA_KARAKTER[p];
}

/** Çözüm karakterini parçaya çevirir; tanınmayan karakterde hata atar. */
export function karakterdenParca(k: string): Parca | null {
  const p = COZUM_KARAKTERI.get(k);
  if (p === undefined) throw new Error(`Bilinmeyen parça karakteri: ${k}`);
  return p;
}

/** Bu hücre karakterine parça konabilir mi (yalnızca boş çimen). */
export function parcaKonabilir(hucreKarakteri: string): boolean {
  return hucreKarakteri === '.';
}

/** SEMA.md biçimindeki seviyeyi ayrıştırır ve tutarlılığını denetler. */
export function seviyeAyristir(v: SeviyeVerisi): OyunSeviyesi {
  const { g, y } = v;
  if (!Number.isInteger(g) || !Number.isInteger(y) || g < 1 || y < 1) {
    throw new Error(`Geçersiz tahta boyutu: ${g}x${y}`);
  }
  if (v.tahta.length !== y) throw new Error(`Tahta ${y} satır olmalı, ${v.tahta.length} geldi`);
  const hucreler: string[] = [];
  for (const satir of v.tahta) {
    if (satir.length !== g) throw new Error(`Satır ${g} karakter olmalı: "${satir}"`);
    hucreler.push(...satir);
  }
  if (v.cozum.length !== g * y) throw new Error(`Çözüm ${g * y} karakter olmalı`);
  const cozum = [...v.cozum].map(karakterdenParca);
  cozum.forEach((p, i) => {
    if (p !== null && !parcaKonabilir(hucreler[i]!)) {
      throw new Error(`Çözümde parça konamayan hücrede parça var: ${i}`);
    }
  });
  let verilen: (Parca | null)[] = new Array<Parca | null>(g * y).fill(null);
  if (v.verilen !== undefined) {
    if (v.verilen.length !== g * y) throw new Error(`Verilen ${g * y} karakter olmalı`);
    verilen = [...v.verilen].map(karakterdenParca);
    verilen.forEach((p, i) => {
      if (p !== null && cozum[i] !== p) throw new Error(`Verilen parça çözümle uyuşmuyor: ${i}`);
    });
  }
  const mumlu = v.mumlar === true || cozum.includes('mum');
  const renkli = v.renkli === true || cozum.includes('fenerA') || cozum.includes('fenerB');
  if (mumlu && renkli) throw new Error('Mum ve renk aynı seviyede olamaz');
  const dongu: Parca[] = renkli ? ['fenerA', 'fenerB'] : mumlu ? ['fener', 'mum'] : ['fener'];
  return { id: v.id, g, y, hucreler, cozum, verilen, dongu };
}
