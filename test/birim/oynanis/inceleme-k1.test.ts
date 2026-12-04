// İnceleme bulguları B5 ve B6 (ofis/raporlar/inceleme/2026-12-04-k1.md).
import { describe, it, expect } from 'vitest';
import { ayniGrup, parcaKarakteri, karakterdenParca, yeniOturum, type SeviyeVerisi } from '../../../oyun/src/oynanis/index.ts';
import { ayniGrup as bulmacaAyniGrup } from '../../../bulmaca/kisit.ts';
import { PARCA_TURLERI, PARCA_KARAKTER } from '../../../bulmaca/model.ts';

const SEVIYE: SeviyeVerisi = {
  id: 'test-5x5',
  g: 5,
  y: 5,
  tahta: ['.#...', '..2..', '.....', '#....', '....1'],
  cozum: ['F....', '.F.F.', '.....', '..F..', '...F.'].join(''),
};

describe('B5: parça tanımları bulmaca/ katmanından gelir', () => {
  it('ayniGrup bulmaca/kisit.ts ile aynı fonksiyon', () => {
    expect(ayniGrup).toBe(bulmacaAyniGrup);
    expect(ayniGrup('fenerA', 'fenerB')).toBe(false);
    expect(ayniGrup('fenerA', 'fenerA')).toBe(true);
    expect(ayniGrup('fener', 'mum')).toBe(true);
  });
  it('çözüm karakterleri bulmaca/model.ts tablosuyla birebir', () => {
    for (const p of PARCA_TURLERI) {
      expect(parcaKarakteri(p)).toBe(PARCA_KARAKTER[p]);
      expect(karakterdenParca(PARCA_KARAKTER[p])).toBe(p);
    }
    expect(karakterdenParca('.')).toBeNull();
    expect(() => karakterdenParca('constructor')).toThrow();
  });
});

describe('B6: oturum tutarlılığı', () => {
  it('denetle yalnızca usta kipinde başarısız denetim sayar', () => {
    for (const kip of ['yolculuk', 'gunluk'] as const) {
      const o = yeniOturum(SEVIYE, { kip });
      o.dokun(0);
      // yolculuk/günlükte yanlış parça tahtada kalmaz; yine de denetim sayaç değiştirmemeli
      expect(o.denetle()).toEqual([]);
      expect(o.basarisizDenetim).toBe(0);
    }
    const u = yeniOturum(SEVIYE, { kip: 'usta' });
    u.dokun(2);
    expect(u.denetle()).toEqual([2]);
    expect(u.basarisizDenetim).toBe(1);
  });
  it('kalpler bitmişken geri al / ileri al çalışmaz; kalp eklenince çalışır', () => {
    const o = yeniOturum(SEVIYE);
    o.dokun(0);
    o.dokun(6);
    o.geriAl(); // ileri yığınında 6 var
    o.dokun(2);
    o.dokun(3);
    o.dokun(4);
    expect(o.kilitli).toBe(true);
    expect(o.geriAlinabilir).toBe(false);
    expect(o.ileriAlinabilir).toBe(false);
    expect(o.geriAl()).toBe(false);
    expect(o.ileriAl()).toBe(false);
    expect(o.parca(0)).toBe('fener');
    expect(o.parca(6)).toBeNull();
    o.kalpEkle();
    expect(o.ileriAl()).toBe(true);
    expect(o.parca(6)).toBe('fener');
    expect(o.geriAl()).toBe(true);
    expect(o.parca(6)).toBeNull();
  });
});
