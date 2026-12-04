import { describe, it, expect } from 'vitest';
import { dprSinirla, tahtaOlcegi, noktadanHucre, hucreMerkezi, dokunmaUygun } from '../../../oyun/src/tahta/olcek.ts';

describe('ölçek', () => {
  it('cihaz piksel oranı 1..2 aralığına sınırlanır', () => {
    expect(dprSinirla(3)).toBe(2);
    expect(dprSinirla(1.5)).toBe(1.5);
    expect(dprSinirla(0.5)).toBe(1);
    expect(dprSinirla(undefined)).toBe(1);
    expect(dprSinirla(NaN)).toBe(1);
  });

  it('360 px genişlikte 5×5 tahta kare ve ortalı, kareler ≥ 44 px', () => {
    const o = tahtaOlcegi(360, 360, 5, 5);
    expect(o.genislik).toBe(o.yukseklik);
    expect(o.x).toBe(Math.round((360 - o.genislik) / 2));
    expect(o.kare).toBeGreaterThanOrEqual(44);
    expect(o.x + o.genislik).toBeLessThanOrEqual(360);
    expect(dokunmaUygun(o)).toBe(true);
  });

  it('10×10 tahtada 360 px ekranda kare ≥ 32 px (kabul ölçütü)', () => {
    const o = tahtaOlcegi(360, 360, 10, 10);
    expect(o.kare).toBeGreaterThanOrEqual(32);
    expect(dokunmaUygun(o)).toBe(true);
  });

  it('tablete ölçeklenir ve dikdörtgen kapta kısa kenara sığar', () => {
    const k = tahtaOlcegi(360, 360, 6, 6).kare;
    const b = tahtaOlcegi(768, 700, 6, 6);
    expect(b.kare).toBeGreaterThan(k * 1.8);
    expect(b.yukseklik).toBeLessThanOrEqual(700);
    expect(b.y).toBeGreaterThanOrEqual(0);
  });

  it('dokunuş → hücre: merkez, boşluk ve kenar en yakın kareye; uzak dokunuş -1', () => {
    const o = tahtaOlcegi(360, 360, 5, 5);
    for (const h of [0, 7, 12, 24]) {
      const m = hucreMerkezi(o, h);
      expect(noktadanHucre(o, m.x, m.y)).toBe(h);
    }
    // sol üst dış kenar → 0, sağ alt dış kenar → 24
    expect(noktadanHucre(o, o.x - 5, o.y - 5)).toBe(0);
    expect(noktadanHucre(o, o.x + o.genislik + 5, o.y + o.yukseklik + 5)).toBe(24);
    // iki kare arasındaki boşluğun ortası bir kareye düşer
    const a = hucreMerkezi(o, 0);
    const bosluk = o.x + o.kare + o.bosluk / 2;
    expect([0, 1]).toContain(noktadanHucre(o, bosluk, a.y));
    expect(noktadanHucre(o, -200, -200)).toBe(-1);
  });
});
