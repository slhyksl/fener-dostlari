// Kusursuz Seri kalkanı (Ajan 14; istek 2026-12-04-15-14-seri-kalkani).
import { describe, expect, it } from 'vitest';
import { yeniOturum, type OyunOlayi, type OturumSecenekleri, type SeviyeVerisi } from '../../../oyun/src/oynanis/index.ts';

const TEMEL: SeviyeVerisi = {
  id: 'test-5x5',
  g: 5,
  y: 5,
  tahta: ['.#...', '..2..', '.....', '#....', '....1'],
  cozum: ['F....', '.F.F.', '.....', '..F..', '...F.'].join(''),
};
const COZUM_HUCRELERI = [0, 6, 8, 17, 23];
const YANLIS = 2; // boş ve çözümde parça yok

function kur(s: OturumSecenekleri = {}) {
  let zaman = 1000;
  const o = yeniOturum(TEMEL, { saat: () => zaman, ...s });
  const olaylar: OyunOlayi[] = [];
  o.abone((e) => olaylar.push(e));
  return { o, olaylar, ileri: (ms: number) => (zaman += ms) };
}

describe('seri kalkanı', () => {
  it('kalkanla ilk yanlış kalp götürmez, kalp kaybı sayılmaz; 3★ korunur', () => {
    const { o, olaylar } = kur({ kalkan: true });
    expect(o.kalkanHazir).toBe(true);
    o.dokun(YANLIS);
    expect(o.parca(YANLIS)).toBeNull(); // parça yine geri seker
    expect(o.kalp).toBe(3);
    expect(o.kalpKaybi).toBe(0);
    expect(o.kalkanHazir).toBe(false);
    expect(o.kalkanKullanildi).toBe(true);
    expect(olaylar).toContainEqual({ tur: 'yanlis', hucre: YANLIS, parca: 'fener', kalkan: true });
    expect(olaylar.map((e) => e.tur)).not.toContain('kalpBitti');
    for (const h of COZUM_HUCRELERI) o.dokun(h);
    expect(o.yildiz).toBe(3);
  });

  it('ikinci yanlış kalp götürür (seviye başına 1)', () => {
    const { o, olaylar } = kur({ kalkan: true });
    o.dokun(YANLIS);
    o.dokun(YANLIS);
    expect(o.kalp).toBe(2);
    expect(o.kalpKaybi).toBe(1);
    expect(olaylar.filter((e) => e.tur === 'yanlis')).toEqual([
      { tur: 'yanlis', hucre: YANLIS, parca: 'fener', kalkan: true },
      { tur: 'yanlis', hucre: YANLIS, parca: 'fener' },
    ]);
    for (const h of COZUM_HUCRELERI) o.dokun(h);
    expect(o.yildiz).toBe(2);
  });

  it('kalkan verilmezse davranış eskisi gibi', () => {
    const { o, olaylar } = kur();
    expect(o.kalkanHazir).toBe(false);
    o.dokun(YANLIS);
    expect(o.kalp).toBe(2);
    expect(olaylar).toContainEqual({ tur: 'yanlis', hucre: YANLIS, parca: 'fener' });
  });

  it('yalnızca yolculuk kipinde: günlük bulmacada ceza, usta kipinde sayaç değişmez', () => {
    const g = kur({ kip: 'gunluk', kalkan: true, cezaSaniye: 10 });
    expect(g.o.kalkanHazir).toBe(false);
    g.o.dokun(YANLIS);
    expect(g.o.yanlisSayisi).toBe(1);
    expect(g.o.toplamSaniye()).toBeGreaterThanOrEqual(10);
    expect(g.olaylar).toContainEqual({ tur: 'yanlis', hucre: YANLIS, parca: 'fener' });
    expect(kur({ kip: 'usta', kalkan: true }).o.kalkanHazir).toBe(false);
  });

  it('anlık görüntüyle yenilemede kalkan yeniden verilmez; eski görüntüde alan yoksa harcanmamış sayılır', () => {
    const { o } = kur({ kalkan: true });
    o.dokun(YANLIS);
    const a = o.anlikGoruntu();
    expect(a.kalkanKullanildi).toBe(true);
    const yeni = kur({ kalkan: true }).o;
    yeni.geriYukle(JSON.parse(JSON.stringify(a)));
    expect(yeni.kalkanHazir).toBe(false);
    yeni.dokun(YANLIS);
    expect(yeni.kalp).toBe(2);

    const eski = kur({ kalkan: true }).o;
    const { kalkanKullanildi: _k, ...eskiGoruntu } = kur().o.anlikGoruntu();
    eski.geriYukle(eskiGoruntu);
    expect(eski.kalkanHazir).toBe(true);
  });

  it('baştan başlatmak kalkanı geri vermez', () => {
    const { o } = kur({ kalkan: true });
    o.dokun(YANLIS);
    o.yenidenBaslat();
    expect(o.kalp).toBe(3);
    expect(o.kalkanHazir).toBe(false);
    o.dokun(YANLIS);
    expect(o.kalp).toBe(2);
  });
});
