import { describe, it, expect } from 'vitest';
import {
  KARO_TURLERI,
  karoSvg,
  sayiliKutukSvg,
  dunyaArkaPlanSvg,
  dunyaEngeli,
  type KaroEk,
  type KaroTuru,
  type SayiDurumu,
} from '../../../oyun/src/sanat/ortam.ts';
import { svgSorunlari } from './svg-denetim.ts';

const DUNYALAR = [1, 2, 3, 4, 5, 6, 7, 8];

/** Her karo türü için denenecek ekler (SEMA.md hücre karakterleri). */
const EKLER: Record<KaroTuru, (string | number | KaroEk | undefined)[]> = {
  karanlik: [undefined],
  aydinlik: [undefined],
  engel: [undefined, 'cali', 'kaya', 'kutuk'],
  kutuk: [undefined],
  sayili: [0, 1, 2, 3, 4],
  su: [undefined, { aydinlik: true }],
  baykus: [undefined, { aydinlik: true }],
  ayna: ['/', '\\'],
  cit: ['>', '<', '^', 'v'],
  kovuk: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
  cicek: ['A', 'B', { renk: 'A', aydinlik: true }, { renk: 'B', aydinlik: true }],
  not: [undefined],
};

describe('ortam karoları', () => {
  it('her karo türü, her ekiyle, 8 dünyada geçerli SVG', () => {
    expect([...KARO_TURLERI].sort()).toEqual(Object.keys(EKLER).sort());
    const hatalar: string[] = [];
    for (const dunya of DUNYALAR)
      for (const tur of KARO_TURLERI)
        for (const ek of EKLER[tur]) {
          const svg = karoSvg(tur, dunya, ek);
          for (const s of svgSorunlari(svg)) hatalar.push(`d${dunya}/${tur}/${JSON.stringify(ek)}: ${s}`);
          if (!/viewBox="0 0 64 64"/.test(svg)) hatalar.push(`d${dunya}/${tur}: 64×64 değil`);
        }
    expect(hatalar).toEqual([]);
  });

  it('ek değerleri çizimi değiştirir (ayna yönü, çit yönü, kovuk harfi, çiçek rengi)', () => {
    expect(karoSvg('ayna', 4, '/')).not.toBe(karoSvg('ayna', 4, '\\'));
    expect(new Set(['>', '<', '^', 'v'].map((y) => karoSvg('cit', 6, y))).size).toBe(4);
    expect(new Set('abcdefgh'.split('').map((h) => karoSvg('kovuk', 7, h))).size).toBe(8);
    expect(karoSvg('cicek', 8, 'A')).not.toBe(karoSvg('cicek', 8, 'B'));
    expect(karoSvg('su', 2)).not.toBe(karoSvg('su', 2, { aydinlik: true }));
  });

  it('dünya engeli tanımlı ve dünyalar farklı paletle çizilir', () => {
    for (const d of DUNYALAR) expect(['cali', 'kaya', 'kutuk']).toContain(dunyaEngeli(d));
    expect(new Set(DUNYALAR.map((d) => karoSvg('karanlik', d))).size).toBe(8);
  });

  it('bilinmeyen dünya numarası çökmez, geçerli SVG verir', () => {
    expect(svgSorunlari(karoSvg('engel', 99))).toEqual([]);
    expect(svgSorunlari(karoSvg('karanlik', 0))).toEqual([]);
  });

  it('8 dünyanın arka planı geçerli SVG', () => {
    for (const d of DUNYALAR) {
      const svg = dunyaArkaPlanSvg(d);
      expect(svgSorunlari(svg), `d${d}`).toEqual([]);
      expect(svg).toBe(dunyaArkaPlanSvg(d)); // tohumlu, deterministik
    }
  });
});

describe('sayılı kütük', () => {
  const DURUMLAR: SayiDurumu[] = ['normal', 'tamam', 'asim'];

  it('0–4 × 3 durum × 8 dünya geçerli SVG, yazı tipi kullanmaz', () => {
    const hatalar: string[] = [];
    for (const d of DUNYALAR)
      for (let n = 0; n <= 4; n++)
        for (const durum of DURUMLAR)
          for (const s of svgSorunlari(sayiliKutukSvg(n, d, durum))) hatalar.push(`d${d}/${n}/${durum}: ${s}`);
    expect(hatalar).toEqual([]);
  });

  it('her sayı ve her durum farklı çizilir', () => {
    expect(new Set([0, 1, 2, 3, 4].map((n) => sayiliKutukSvg(n))).size).toBe(5);
    expect(new Set(DURUMLAR.map((s) => sayiliKutukSvg(2, 1, s))).size).toBe(3);
  });

  it('tamam ve aşım durumu renkten başka şekille de ayrılır', () => {
    const tamam = sayiliKutukSvg(2, 1, 'tamam');
    const asim = sayiliKutukSvg(2, 1, 'asim');
    expect(asim).toContain('stroke-dasharray'); // kesikli halka
    expect(tamam).not.toContain('stroke-dasharray');
  });

  it('karoSvg("sayili") ile aynı çizim; aralık dışı sayı 0–4\'e kıstırılır', () => {
    expect(karoSvg('sayili', 3, { n: 4, durum: 'tamam' })).toBe(sayiliKutukSvg(4, 3, 'tamam'));
    expect(sayiliKutukSvg(9)).toBe(sayiliKutukSvg(4));
    expect(sayiliKutukSvg(-1)).toBe(sayiliKutukSvg(0));
  });
});
