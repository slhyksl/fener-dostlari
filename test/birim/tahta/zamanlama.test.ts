import { describe, it, expect } from 'vitest';
import { adimSuresi, isinma, belirmeOlcegi, ziplamaYuksekligi, ADIM_MS, ISIN_EN_UZUN_MS, DOST_TITREME_MS, DOST_NEFES_MS } from '../../../oyun/src/tahta/zamanlama.ts';

describe('ışık zamanlaması (kurallar.md 7)', () => {
  it('kısa hatta 35 ms/kare, uzun hatta toplam ≤ 300 ms', () => {
    expect(adimSuresi(4)).toBe(ADIM_MS);
    expect(adimSuresi(8)).toBe(ADIM_MS);
    expect(adimSuresi(10)).toBe(30);
    expect(adimSuresi(20) * 20).toBeLessThanOrEqual(ISIN_EN_UZUN_MS);
  });
  it('hareket azaltmada akış anında', () => {
    expect(adimSuresi(5, true)).toBe(0);
    expect(isinma(0, 0)).toBe(1);
  });
  it('ısınma 120 ms içinde 0 → 1, monoton', () => {
    expect(isinma(-1)).toBe(0);
    expect(isinma(0)).toBe(0);
    expect(isinma(60)).toBeGreaterThan(0.5);
    expect(isinma(120)).toBe(1);
    let once = 0;
    for (let t = 0; t <= 120; t += 10) {
      expect(isinma(t)).toBeGreaterThanOrEqual(once);
      once = isinma(t);
    }
  });
  it('parça belirme 0.6 → 1.1 → 1.0', () => {
    expect(belirmeOlcegi(0)).toBeCloseTo(0.6);
    expect(belirmeOlcegi(108)).toBeCloseTo(1.1, 2);
    expect(belirmeOlcegi(180)).toBe(1);
  });
  it('zıplama sıfırdan başlayıp sıfıra iner', () => {
    expect(ziplamaYuksekligi(0)).toBe(0);
    expect(ziplamaYuksekligi(200)).toBeGreaterThan(0.1);
    expect(ziplamaYuksekligi(400)).toBe(0);
  });
  it('dost titreme ve nefes süreleri §7 ile aynı (360 ms, 3,2 sn)', () => {
    expect(DOST_TITREME_MS).toBe(360);
    expect(DOST_NEFES_MS).toBe(3200);
  });
});
