import { describe, it, expect } from 'vitest';
import { IsikDurumu, birikimParlakligi, type YolAdimi } from '../../../oyun/src/tahta/isikDurumu.ts';
import { isikYollari } from '../../../bulmaca/isik.ts';
import { seviyeAyristir } from '../../../bulmaca/model.ts';

// 1×5 hat: fener 0'da, ışık 1..4'e adım adım gider.
const hat: YolAdimi[] = [0, 1, 2, 3, 4].map((h) => ({ hucre: h, adim: h, aydinlanir: true }));

describe('ışık durumu', () => {
  it('kareler adım sırasıyla tek tek ısınır (35 ms/kare)', () => {
    const d = new IsikDurumu(5);
    const c = d.ciktiOlustur();
    d.ekle(0, hat, 1000);
    d.hesapla(1000 + 35 * 2 + 1, c); // 2. kareye yeni vardı
    expect(c.isik[0]).toBeGreaterThan(c.isik[1]!);
    expect(c.isik[1]).toBeGreaterThan(c.isik[2]!);
    expect(c.isik[3]).toBe(0);
    expect(c.isik[4]).toBe(0);
    expect(c.parilti[2]).toBeGreaterThan(0.9); // akış başı
    d.hesapla(1000 + 4 * 35 + 120, c);
    for (let i = 0; i < 5; i++) expect(c.isik[i]).toBe(1);
  });

  it('akış biter, animasyon durur', () => {
    const d = new IsikDurumu(5);
    d.ekle(0, hat, 0);
    expect(d.animasyonVar(10)).toBe(true);
    expect(d.animasyonVar(4 * 35 + 120 + 70 + 1)).toBe(false);
    expect(d.akisBitisi(0)).toBe(140);
  });

  it('birden çok kaynak birikir ama ışık 1’i aşmaz; birikim parıltısı sınırlı', () => {
    const d = new IsikDurumu(5);
    const c = d.ciktiOlustur();
    d.ekle(0, hat, 0);
    d.ekle(4, hat.map((a) => ({ ...a, adim: 4 - a.adim })), 0);
    d.hesapla(10_000, c);
    expect(Math.max(...c.isik)).toBe(1);
    expect(c.birikim[2]).toBe(2);
    expect(birikimParlakligi(1)).toBe(0);
    expect(birikimParlakligi(10)).toBeLessThanOrEqual(0.35);
  });

  it('kaldırılınca ışık uçtan parçaya doğru geri çekilir ve kaynak silinir', () => {
    const d = new IsikDurumu(5);
    const c = d.ciktiOlustur();
    d.ekle(0, hat, 0);
    d.cikar(0, 1000);
    d.hesapla(1000 + 60, c);
    expect(c.isik[4]).toBeLessThan(c.isik[0]!); // uç önce söner
    expect(d.animasyonVar(1060)).toBe(true);
    d.hesapla(5000, c);
    expect(Math.max(...c.isik)).toBe(0);
    expect(d.kaynakHucreleri()).toEqual([]);
    expect(d.animasyonVar(5001)).toBe(false);
  });

  it('hareket azaltmada ışık anında yanar ve söner', () => {
    const d = new IsikDurumu(5);
    const c = d.ciktiOlustur();
    d.ekle(0, hat, 0, true);
    d.hesapla(0, c);
    expect([...c.isik]).toEqual([1, 1, 1, 1, 1]);
    d.cikar(0, 1, true);
    d.hesapla(1, c);
    expect(Math.max(...c.isik)).toBe(0);
  });

  it('gerçek ışık yollarıyla: engel ışığı durdurur', () => {
    const t = seviyeAyristir({ g: 3, y: 1, tahta: ['.#.'] });
    const yollar = isikYollari(t, 0, 'fener');
    const d = new IsikDurumu(3);
    const c = d.ciktiOlustur();
    d.ekle(0, yollar, 0);
    d.hesapla(1000, c);
    expect(c.isik[0]).toBe(1);
    expect(c.isik[1]).toBe(0); // engel
    expect(c.isik[2]).toBe(0); // engelin ardı
  });
});
