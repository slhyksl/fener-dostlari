import { describe, it, expect } from 'vitest';
import { svgSorunlari } from './svg-denetim.ts';

const X = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"';

describe('SVG denetçisi kendini sınar', () => {
  it('geçerli SVG temiz', () => {
    expect(svgSorunlari(`<svg ${X}><defs><clipPath id="k"><rect width="2"/></clipPath></defs><g clip-path="url(#k)"><path d="M0,0"/></g></svg>`)).toEqual([]);
  });
  it.each([
    ['xmlns yok', '<svg viewBox="0 0 8 8"><g/></svg>'],
    ['kapanmamış', `<svg ${X}><g></svg>`],
    ['yanlış kapanış', `<svg ${X}><g></rect></svg>`],
    ['dış url', `<svg ${X}><rect fill="url(http://x/y)"/></svg>`],
    ['dış href', `<svg ${X}><use href="x.svg#a"/></svg>`],
    ['betik', `<svg ${X}><script>1</script></svg>`],
    ['yazı', `<svg ${X}><text>1</text></svg>`],
    ['yinelenen id', `<svg ${X}><g id="a"/><g id="a"/></svg>`],
    ['tanımsız başvuru', `<svg ${X}><g clip-path="url(#yok)"/></svg>`],
    ['iki kök', `<svg ${X}></svg><svg ${X}></svg>`],
  ])('%s yakalanır', (_ad, svg) => {
    expect(svgSorunlari(svg).length).toBeGreaterThan(0);
  });
});
