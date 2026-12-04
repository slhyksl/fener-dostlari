import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coz, cozumSay, cozumuDiziyeCevir } from '../../../bulmaca/cozucu/kesin.ts';
import { insanCoz, sonrakiAdim } from '../../../bulmaca/cozucu/insan.ts';
import { kisitModeliKur } from '../../../bulmaca/kisit.ts';
import { cozumuAyristir, seviyeAyristir, type Seviye } from '../../../bulmaca/model.ts';
import { seviyeDenetle } from '../../../bulmaca/uretec/denetim.ts';
import { seviyeUret } from '../../../bulmaca/uretec/uretec.ts';

const km = (tahta: string[], verilen?: string) =>
  kisitModeliKur(seviyeAyristir({ g: tahta[0]!.length, y: tahta.length, tahta, verilen }));

describe('verilen parçalar (SEMA `verilen`)', () => {
  it('model: verilen yalnızca boş çimende ve seviyenin parça türünde olabilir', () => {
    expect(km(['.#.'], 'F..').verilen.length).toBe(1);
    expect(() => km(['.#.'], '.F.')).toThrow();
    expect(() => km(['.#.'], 'm..')).toThrow();
    expect(() => km(['.#.'], 'F.')).toThrow();
  });

  it('kesin çözücü verilenleri baştan açık sayar', () => {
    expect(cozumSay(km(['...']), 100)).toBe(3);
    expect(cozumSay(km(['...'], '.F.'), 100)).toBe(1);
    expect(cozumuDiziyeCevir(km(['...'], '.F.'), coz(km(['...'], '.F.'))!)).toBe('.F.');
    expect(cozumSay(km(['...'], 'F.F'), 100)).toBe(0); // verilenler birbirini görüyor
  });

  it('insan çözücüsü verilenlerden başlar ve onları adım saymaz', () => {
    const m = km(['....', '#.##'], 'F.......');
    const r = insanCoz(m);
    expect(r.cozuldu).toBe(true);
    for (const a of r.adimlar) expect(a.acilan.some((x) => x.hucre === 0)).toBe(false); // verilen yeniden konmaz;
    expect(r.durum[m.verilen[0]!]).toBe(1);
  });

  const ogretici = seviyeUret({ tohum: 5, g: 5, y: 5, hedefKademe: [1, 1], kurallar: { kutuk: false, ogretici: { kalanHamle: [2, 3] } }, id: 'o' })!;

  it('üreteç öğretici kipi: sayısız tahta, verilen ⊂ çözüm, kalan hamle hedefte, denetimden geçer', () => {
    expect(ogretici).not.toBeNull();
    expect(ogretici.tahta.join('')).not.toMatch(/[0-4]/);
    const v = cozumuAyristir(ogretici.verilen!);
    const c = cozumuAyristir(ogretici.cozum);
    expect(v.length).toBeGreaterThan(0);
    for (const p of v) expect(c).toContainEqual(p);
    expect(c.length - v.length).toBeGreaterThanOrEqual(2);
    expect(c.length - v.length).toBeLessThanOrEqual(3);
    expect(seviyeDenetle(ogretici)).toEqual([]);
    // verilenler olmadan tek çözüm yok
    const { verilen: _v, ...cipla } = ogretici;
    expect(seviyeDenetle(cipla as Seviye).join()).toContain('birden çok çözümü var');
  });

  it('sonrakiAdim verilen olmayan bir parça önerir; kalanlar konunca bitti', () => {
    const verilenler = new Set(cozumuAyristir(ogretici.verilen!).map((p) => p.hucre));
    const r = sonrakiAdim(ogretici, []);
    expect(r.durum).toBe('adim');
    if (r.durum === 'adim') for (const a of r.adim.acilan) expect(verilenler.has(a.hucre)).toBe(false);
    const kalan = cozumuAyristir(ogretici.cozum).filter((p) => !verilenler.has(p.hucre));
    expect(sonrakiAdim(ogretici, kalan)).toEqual({ durum: 'bitti' });
  });

  it('denetim bozuk verileni yakalar', () => {
    const c = ogretici.cozum;
    const disarida = c.indexOf('.', 0);
    const bozuk = ogretici.verilen!.slice(0, disarida) + 'F' + ogretici.verilen!.slice(disarida + 1);
    expect(seviyeDenetle({ ...ogretici, verilen: bozuk }).join()).toContain('verilen');
    expect(seviyeDenetle({ ...ogretici, verilen: c }).join()).toContain('hamle kalmıyor');
    expect(seviyeDenetle({ ...ogretici, verilen: 'F' }).join()).toContain('verilen uzunluğu');
  });

  it('Dünya 1: 1–3 yalnızca temel kural + verilen (kalan hamle 1–2, 2–3, 3–4); kütük 4. seviyede başlar', () => {
    const paket = JSON.parse(readFileSync(new URL('../../../tasarim/seviyeler/dunya-1.json', import.meta.url), 'utf8')) as { seviyeler: Seviye[] };
    const hamle: [number, number][] = [[1, 2], [2, 3], [3, 4]];
    paket.seviyeler.slice(0, 3).forEach((s, i) => {
      expect(s.tahta.join('')).not.toMatch(/[0-4]/);
      const kalan = cozumuAyristir(s.cozum).length - cozumuAyristir(s.verilen!).length;
      expect(kalan).toBeGreaterThanOrEqual(hamle[i]![0]);
      expect(kalan).toBeLessThanOrEqual(hamle[i]![1]);
    });
    expect(paket.seviyeler[3]!.verilen).toBeUndefined();
    expect(paket.seviyeler.slice(3, 6).some((s) => /[0-4]/.test(s.tahta.join('')))).toBe(true);
  });
});
