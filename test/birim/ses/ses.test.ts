import { afterEach, describe, expect, it } from 'vitest';
import {
  SES_ADLARI,
  _sesSifirla,
  muzikBaslat,
  muzikDuzeyi,
  muzikDurdur,
  muzikYukselis,
  olaySesi,
  olayiSeslendir,
  oynat,
  sesAyarlariniUygula,
  sesDuzeyi,
  sesKur,
} from '../../../oyun/src/ses/index.ts';

afterEach(() => _sesSifirla());

describe('Web Audio olmayan ortam (Node)', () => {
  it('bütün API sessizce hiçbir şey yapmaz, hata atmaz', () => {
    expect(typeof (globalThis as { AudioContext?: unknown }).AudioContext).toBe('undefined');
    expect(() => {
      sesKur();
      sesKur();
      sesAyarlariniUygula({ ses: 0.8, muzik: 0.6 });
      for (const ad of SES_ADLARI) oynat(ad, { adim: 3, perde: 2, gecikme: 0.1 });
      muzikBaslat(1);
      muzikBaslat(8, 42);
      muzikYukselis();
      muzikDurdur();
      olayiSeslendir({ tur: 'cozuldu', yildiz: 3 });
    }).not.toThrow();
  });

  it('düzeyler 0..1 aralığına sınırlanır', () => {
    expect(sesDuzeyi(1.7)).toBe(1);
    expect(sesDuzeyi(-2)).toBe(0);
    expect(muzikDuzeyi(Number.NaN)).toBe(0);
    expect(muzikDuzeyi(0.4)).toBe(0.4);
    expect(muzikDuzeyi()).toBe(0.4);
  });
});

describe('oyun olayı → ses eşlemesi', () => {
  const parca = 'fener' as const;
  it('her olay türünün beklenen sesi var; degisti/bekliyor sessiz', () => {
    expect(olaySesi({ tur: 'kondu', hucre: 0, parca })?.ad).toBe('fenerKondu');
    expect(olaySesi({ tur: 'kaldirildi', hucre: 0, parca })?.ad).toBe('fenerKalkti');
    expect(olaySesi({ tur: 'yanlis', hucre: 0, parca })?.ad).toBe('yanlis');
    expect(olaySesi({ tur: 'konamaz', hucre: 0 })?.ad).toBe('konamaz');
    expect(olaySesi({ tur: 'yaprak', hucre: 0, var: true })).toEqual({ ad: 'yaprak', secenek: { adim: 1 } });
    expect(olaySesi({ tur: 'yaprak', hucre: 0, var: false })).toEqual({ ad: 'yaprak', secenek: { adim: 0 } });
    expect(olaySesi({ tur: 'kalpBitti' })?.ad).toBe('kalpKaybi');
    expect(olaySesi({ tur: 'cozuldu', yildiz: 2 })?.ad).toBe('seviyeTamam');
    expect(olaySesi({ tur: 'degisti' })).toBeNull();
    expect(olaySesi({ tur: 'bekliyor', hucre: 1, parca: null })).toBeNull();
  });
});
