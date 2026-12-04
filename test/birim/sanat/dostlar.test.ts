import { describe, it, expect } from 'vitest';
import { DOST_LISTESI, dostSvg, dostVarMi, dostAnimasyonCss, type Ifade } from '../../../oyun/src/sanat/dostlar.ts';
import { svgSorunlari } from './svg-denetim.ts';

const IFADELER: Ifade[] = ['normal', 'sevinc', 'saskin', 'uyku'];

describe('fener dostları', () => {
  it('64 benzersiz kimlik, 8 aile × 8', () => {
    expect(DOST_LISTESI).toHaveLength(64);
    expect(new Set(DOST_LISTESI.map((d) => d.id)).size).toBe(64);
    const aileler = new Map<string, number>();
    for (const d of DOST_LISTESI) aileler.set(d.aile, (aileler.get(d.aile) ?? 0) + 1);
    expect(aileler.size).toBe(8);
    for (const n of aileler.values()) expect(n).toBe(8);
    for (const d of DOST_LISTESI) {
      expect(dostVarMi(d.id)).toBe(true);
      expect(d.renk).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('64 kimlik × 4 ifade geçerli, kendi kendine yeten SVG', () => {
    const hatalar: string[] = [];
    for (const d of DOST_LISTESI)
      for (const ifade of IFADELER) {
        const svg = dostSvg(d.id, ifade);
        for (const s of svgSorunlari(svg)) hatalar.push(`${d.id}/${ifade}: ${s}`);
        if (!svg.includes(`data-dost="${d.id}"`) || !svg.includes(`data-ifade="${ifade}"`)) hatalar.push(`${d.id}/${ifade}: veri özniteliği`);
      }
    expect(hatalar).toEqual([]);
  });

  it('ifadeler birbirinden farklı çizilir', () => {
    for (const d of DOST_LISTESI) expect(new Set(IFADELER.map((i) => dostSvg(d.id, i))).size).toBe(4);
  });

  it('aynı girdi her seferinde aynı çıktıyı verir', () => {
    expect(dostSvg('bocek-1', 'sevinc')).toBe(dostSvg('bocek-1', 'sevinc'));
  });

  it('renkli fener A yuvarlak, B elmas camlı; renk dışında şekille de ayrılır', () => {
    for (const d of DOST_LISTESI) {
      const a = dostSvg(d.id, 'normal', 'A');
      const b = dostSvg(d.id, 'normal', 'B');
      expect(svgSorunlari(a)).toEqual([]);
      expect(svgSorunlari(b)).toEqual([]);
      expect(a).toMatch(/<circle id="fener-cam"/);
      expect(b).toMatch(/<path id="fener-cam" d="M[^"]*Z"/);
      expect(a).not.toBe(b);
      expect(a).not.toBe(dostSvg(d.id, 'normal'));
    }
  });

  it('bilinmeyen kimlikte varsayılan dost çizilir', () => {
    expect(dostVarMi('yok-99')).toBe(false);
    const svg = dostSvg('yok-99', 'saskin');
    expect(svgSorunlari(svg)).toEqual([]);
    expect(svg).toContain('data-dost="varsayilan"');
    expect(svg).not.toContain('yok-99');
    expect(dostSvg('<script>', 'normal')).not.toContain('<script');
  });

  it('animasyon CSS hareket azaltma tercihine uyar', () => {
    const css = dostAnimasyonCss();
    expect(css).toContain('prefers-reduced-motion');
    expect(css).not.toMatch(/@import|url\(/);
  });
});
