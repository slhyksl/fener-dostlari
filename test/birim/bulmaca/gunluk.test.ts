// K2: günlük bulmaca üreteci (bulmaca/araclar/gunluk.ts).
import { describe, expect, it } from 'vitest';
import { gunKurallari, gunler, gunlukUret, gunTohumu, ZORLUKLAR } from '../../../bulmaca/araclar/gunluk.ts';
import { seviyeDenetle } from '../../../bulmaca/uretec/denetim.ts';

describe('günlük bulmaca üreteci', () => {
  it('tohum tarihten türetilir ve zorluğa göre ayrışır', () => {
    expect(gunTohumu('2026-12-04', 'kolay')).toBe(202612040);
    expect(gunTohumu('2026-12-04', 'zor')).toBe(202612042);
  });
  it('400 gün ay sonuna tamamlanır, aylara bölünür', () => {
    const a = gunler('2026-12-01', 400);
    const toplam = [...a.values()].reduce((t, l) => t + l.length, 0);
    expect(toplam).toBeGreaterThanOrEqual(400);
    expect([...a.keys()][0]).toBe('2026-12');
    const son = [...a.values()].at(-1)!;
    expect(son.at(-1)!.gun).toBe('2028-01-31');
    expect(a.get('2027-02')!.length).toBe(28);
  });
  it('kurallar yalnızca su, baykuş, ayna; orta en fazla 1, zor en fazla 2 (Ajan 09)', () => {
    for (let g = 0; g < 30; g++) {
      expect(gunKurallari(g, 'kolay')).toEqual([]);
      expect(gunKurallari(g, 'orta').length).toBeLessThanOrEqual(1);
      expect(gunKurallari(g, 'zor').length).toBeLessThanOrEqual(2);
      for (const z of ZORLUKLAR) for (const k of gunKurallari(g, z)) expect(['su', 'baykus', 'ayna']).toContain(k);
    }
  });
  it('bir günün kolay ve orta bulmacası tekrarlanabilir, boyutu doğru ve denetimden geçer', () => {
    for (const z of ['kolay', 'orta'] as const) {
      const a = gunlukUret('2026-12-03', 2, z, () => false)!;
      const b = gunlukUret('2026-12-03', 2, z, () => false)!;
      expect(a).not.toBeNull();
      expect(a.seviye).toEqual(b.seviye);
      expect(a.seviye.id).toBe(`g2026-12-03-${z}`);
      expect(a.seviye.g).toBe(z === 'kolay' ? 6 : 8);
      expect(a.seviye.mumlar ?? false).toBe(false);
      expect(a.seviye.renkli ?? false).toBe(false);
      expect(seviyeDenetle(a.seviye)).toEqual([]);
    }
  });
  it('kaçınılan (kopya) seviye atlanır', () => {
    const a = gunlukUret('2026-12-03', 2, 'kolay', () => false)!;
    const b = gunlukUret('2026-12-03', 2, 'kolay', (s) => s.tahta.join() === a.seviye.tahta.join())!;
    expect(b.seviye.tahta).not.toEqual(a.seviye.tahta);
  });
});
