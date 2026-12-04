import { describe, it, expect } from 'vitest';
import { DOST_LISTESI, DOST_SURELERI, dostSvg, dostVarMi, dostAnimasyonCss, type Ifade } from '../../../oyun/src/sanat/dostlar.ts';
import { SEVINC_MS, DOST_TITREME_MS, DOST_NEFES_MS } from '../../../oyun/src/tahta/zamanlama.ts';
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

  it('animasyon CSS dış kaynak içermez', () => {
    expect(dostAnimasyonCss()).not.toMatch(/@import|url\(/);
  });
});

/** `@media (prefers-reduced-motion:reduce){...}` bloğunun içi ve bloğun dışında kalan CSS. */
function hareketAzaltmaBlogu(css: string): { ic: string; dis: string } {
  const bas = css.indexOf('@media (prefers-reduced-motion:reduce){');
  expect(bas).toBeGreaterThanOrEqual(0);
  const ac = css.indexOf('{', bas);
  let derinlik = 0;
  let son = -1;
  for (let i = ac; i < css.length; i++) {
    if (css[i] === '{') derinlik++;
    else if (css[i] === '}' && --derinlik === 0) {
      son = i;
      break;
    }
  }
  expect(son).toBeGreaterThan(ac);
  return { ic: css.slice(ac + 1, son), dis: css.slice(0, bas) + css.slice(son + 1) };
}

/** Kural gövdesi: `.secici{...}` içindeki metin (ilk eşleşme). */
function kural(css: string, secici: string): string {
  const m = new RegExp(`(?:^|[}\\s])${secici.replace(/[.-]/g, '\\$&')}\\{([^}]*)\\}`).exec(css);
  expect(m, `${secici} kuralı yok`).not.toBeNull();
  return m![1]!;
}

describe('dost animasyon süreleri (tasarim/kurallar.md §7)', () => {
  it('sevinç süresi §7 ile aynı: 400 ms, koddaki tek kaynak SEVINC_MS', () => {
    expect(SEVINC_MS).toBe(400);
    expect(DOST_SURELERI.sevinc).toBe(SEVINC_MS);
  });

  it('titreme 360 ms, nefes 3200 ms döngü (§7); tek kaynak zamanlama.ts', () => {
    expect(DOST_TITREME_MS).toBe(360);
    expect(DOST_NEFES_MS).toBe(3200);
    expect(DOST_SURELERI.titreme).toBe(DOST_TITREME_MS);
    expect(DOST_SURELERI.nefes).toBe(DOST_NEFES_MS);
  });

  it('süreler .dost üzerindeki CSS değişkenlerinden gelir, animasyonlarda sabit süre yok', () => {
    const { dis } = hareketAzaltmaBlogu(dostAnimasyonCss());
    const dost = kural(dis, '.dost');
    expect(dost).toContain(`--dost-sevinc:${DOST_SURELERI.sevinc}ms`);
    expect(dost).toContain(`--dost-titreme:${DOST_SURELERI.titreme}ms`);
    expect(dost).toContain(`--dost-nefes:${DOST_SURELERI.nefes}ms`);
    expect(kural(dis, '.dost--sevinc')).toMatch(/animation:dost-zipla var\(--dost-sevinc\) /);
    expect(kural(dis, '.dost--saskin')).toMatch(/animation:dost-titre var\(--dost-titreme\) /);
    expect(kural(dis, '.dost--uyku')).toMatch(/animation:dost-nefes var\(--dost-nefes\) /);
    // animation kısaltmalarında sayı olarak süre yazılmaz (s/ms ile biten sayı yok).
    for (const m of dis.matchAll(/animation:([^;}]*)/g)) expect(m[1]).not.toMatch(/\d(?:\.\d+)?m?s\b/);
  });

  it('hareket azaltmada: zıplama yerine yerinde hafif parlama, titreme ve nefes kapalı', () => {
    const { ic } = hareketAzaltmaBlogu(dostAnimasyonCss());
    const sevinc = kural(ic, '.dost--sevinc');
    expect(sevinc).toMatch(/animation:dost-parla var\(--dost-sevinc\) /);
    expect(sevinc).not.toContain('dost-zipla');
    expect(ic).toMatch(/\.dost--saskin,\.dost--uyku\{animation:none\}/);
    // parlama yalnızca ışıkla oynar, dostu yerinden oynatmaz.
    const parla = /@keyframes dost-parla\{(.*?)\}\}/.exec(dostAnimasyonCss());
    expect(parla).not.toBeNull();
    expect(parla![1]).toContain('filter');
    expect(parla![1]).not.toContain('transform');
  });
});
