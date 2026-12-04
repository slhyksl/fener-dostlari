import { describe, expect, it } from 'vitest';
import { DONGU, PROFILLER, anaMotif, olcuPlani, profilAl, type MuzikProfili } from '../../../oyun/src/ses/plan.ts';
import { diziNotasi, duzeyKazanci, midiHz, tohumKaristir, tohumluRastgele } from '../../../oyun/src/ses/nota.ts';

function diziIcinde(p: MuzikProfili, midi: number): boolean {
  const aralik = (((midi - p.kok) % 12) + 12) % 12;
  return p.dizi.includes(aralik);
}

describe('nota yardımcıları', () => {
  it('midiHz ve dizi basamağı', () => {
    expect(midiHz(69)).toBeCloseTo(440);
    expect(midiHz(81)).toBeCloseTo(880);
    expect(diziNotasi(60, [0, 2, 4, 7, 9], 0)).toBe(60);
    expect(diziNotasi(60, [0, 2, 4, 7, 9], 5)).toBe(72);
    expect(diziNotasi(60, [0, 2, 4, 7, 9], -1)).toBe(57);
  });
  it('tohumlu rastgele belirlenimci ve [0,1) aralığında', () => {
    const a = tohumluRastgele(7);
    const b = tohumluRastgele(7);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(tohumKaristir(1, 2)).toBe(tohumKaristir(1, 2));
    expect(tohumKaristir(1, 2)).not.toBe(tohumKaristir(2, 1));
  });
  it('düzey kazancı kare eğri, sınırlı', () => {
    expect(duzeyKazanci(0)).toBe(0);
    expect(duzeyKazanci(1)).toBe(1);
    expect(duzeyKazanci(0.5)).toBeCloseTo(0.25);
    expect(duzeyKazanci(5)).toBe(1);
    expect(duzeyKazanci(Number.NaN)).toBe(0);
  });
});

describe('müzik profilleri', () => {
  it('8 dünya, her biri farklı ton/tempo/tını birleşimi', () => {
    expect(PROFILLER).toHaveLength(8);
    const imzalar = new Set(PROFILLER.map((p) => `${p.kok}|${p.tempo}|${p.melodi}|${p.dizi.join(',')}`));
    expect(imzalar.size).toBe(8);
    PROFILLER.forEach((p, i) => expect(p.dunya).toBe(i + 1));
  });
  it('dunya.md ruhuna uyar: Kar Köyü 3/4, diğerleri 4/4; tempolar 60..84', () => {
    for (const p of PROFILLER) {
      expect(p.olcu).toBe(p.dunya === 5 ? 3 : 4);
      expect(p.tempo).toBeGreaterThanOrEqual(60);
      expect(p.tempo).toBeLessThanOrEqual(84);
    }
  });
  it('profilAl aralık dışını kuşatır (Sonsuz Orman)', () => {
    expect(profilAl(9).dunya).toBe(1);
    expect(profilAl(0).dunya).toBe(8);
    expect(profilAl(3).dunya).toBe(3);
  });
});

describe('ölçü planlayıcısı (saf, tohumlu)', () => {
  it('aynı girdi → aynı nota dizisi', () => {
    for (const p of PROFILLER) {
      for (let o = 0; o < 40; o++) expect(olcuPlani(p, 123, o)).toEqual(olcuPlani(p, 123, o));
    }
  });

  it('farklı tohum → farklı ezgi; farklı dünya → farklı müzik', () => {
    const p = profilAl(1);
    const melodi = (pr: MuzikProfili, t: number) =>
      Array.from({ length: DONGU }, (_, o) => olcuPlani(pr, t, o).filter((n) => n.kanal === 'melodi').map((n) => n.midi)).flat();
    expect(melodi(p, 1)).not.toEqual(melodi(p, 2));
    expect(melodi(profilAl(1), 1)).not.toEqual(melodi(profilAl(2), 1));
  });

  it('melodi, ped ve bas döngüsel: 16 ölçüde bir aynen tekrar eder (Dünya 1–7)', () => {
    for (const p of PROFILLER.filter((x) => x.dunya !== 8)) {
      for (let o = 0; o < DONGU; o++) {
        const a = olcuPlani(p, 9, o).filter((n) => n.kanal !== 'bocek');
        const b = olcuPlani(p, 9, o + DONGU).filter((n) => n.kanal !== 'bocek');
        expect(b).toEqual(a);
      }
    }
  });

  it('bütün olaylar ölçü içinde, süreleri ve güçleri geçerli; melodi dizinin içinde', () => {
    for (const p of PROFILLER) {
      for (let o = 0; o < 64; o++) {
        for (const n of olcuPlani(p, 2026, o)) {
          expect(n.vurus).toBeGreaterThanOrEqual(0);
          expect(n.vurus).toBeLessThan(p.olcu);
          expect(n.sure).toBeGreaterThan(0);
          expect(n.guc).toBeGreaterThan(0);
          expect(n.guc).toBeLessThanOrEqual(1);
          expect(Number.isFinite(n.midi)).toBe(true);
          if (n.kanal === 'melodi' || n.kanal === 'bocek') {
            expect(diziIcinde(p, n.midi)).toBe(true);
            expect(n.midi).toBeGreaterThanOrEqual(40);
            expect(n.midi).toBeLessThanOrEqual(110);
          }
        }
      }
    }
  });

  it('seyrek: ölçü başına en fazla 4 melodi notası, ped her 2 ölçüde bir', () => {
    for (const p of PROFILLER) {
      for (let o = 0; o < DONGU; o++) {
        const plan = olcuPlani(p, 5, o);
        expect(plan.filter((n) => n.kanal === 'melodi').length).toBeLessThanOrEqual(4);
        expect(plan.some((n) => n.kanal === 'ped')).toBe(o % 2 === 0);
      }
    }
  });

  it('olaylar zamana göre sıralı', () => {
    const plan = olcuPlani(profilAl(7), 1, 3);
    for (let i = 1; i < plan.length; i++) expect(plan[i]!.vurus).toBeGreaterThanOrEqual(plan[i - 1]!.vurus);
  });

  it('Dünya 8: her döngüde önceki 7 dünyanın motiflerinden biri sırayla duyulur', () => {
    const p = profilAl(8);
    const motifMidi = (d: number) => anaMotif(d).map((b) => diziNotasi(p.kok, p.dizi, b));
    for (let dongu = 0; dongu < 7; dongu++) {
      const melodi = olcuPlani(p, 0, dongu * DONGU + 8).filter((n) => n.kanal === 'melodi').map((n) => n.midi);
      expect(melodi).toEqual(motifMidi(dongu + 1));
    }
  });

  it('her dünyanın ana motifi 4 nota ve belirlenimci', () => {
    for (let d = 1; d <= 8; d++) {
      expect(anaMotif(d)).toHaveLength(4);
      expect(anaMotif(d)).toEqual(anaMotif(d));
    }
  });
});
