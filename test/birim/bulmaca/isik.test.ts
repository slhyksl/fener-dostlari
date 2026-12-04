import { describe, expect, it } from 'vitest';
import { aydinlatilanlar, isikYollari } from '../../../bulmaca/isik.ts';
import type { ParcaTuru } from '../../../bulmaca/model.ts';
import { rc, tahtaKur } from './yardimci.ts';

function isik(tahta: string[], r: number, c: number, tur: ParcaTuru = 'fener', ek = {}): string[] {
  const t = tahtaKur(tahta, ek);
  return rc(t, aydinlatilanlar(t, r * t.g + c, tur));
}

describe('ışık tablosu', () => {
  it('boş çimen: dört yöne tahta kenarına kadar, kendi hücresi dahil', () => {
    expect(isik(['...', '...', '...'], 1, 1)).toEqual(['0,1', '1,0', '1,1', '1,2', '2,1']);
  });
  it('engel ve sayılı kütük ışığı durdurur ve aydınlanmaz', () => {
    expect(isik(['..#..'], 0, 0)).toEqual(['0,0', '0,1']);
    expect(isik(['..2..'], 0, 0)).toEqual(['0,0', '0,1']);
  });
  it('su: geçer ve aydınlanır', () => {
    expect(isik(['.~..'], 0, 0)).toEqual(['0,0', '0,1', '0,2', '0,3']);
  });
  it('baykuş: aydınlanır ve ışığı durdurur', () => {
    expect(isik(['.o..'], 0, 0)).toEqual(['0,0', '0,1']);
  });
  it("ayna '/': sağa giden ışın yukarı döner, ayna hücresi aydınlanmaz", () => {
    expect(isik(['...', '...', '../'], 2, 0)).toEqual(['0,0', '0,2', '1,0', '1,2', '2,0', '2,1']);
  });
  it("ayna '\\': sağa giden ışın aşağı döner", () => {
    expect(isik(['..\\', '...', '...'], 0, 0)).toEqual(['0,0', '0,1', '1,0', '1,2', '2,0', '2,2']);
  });
  it('tek yön çit: yalnızca ok yönünde geçirir', () => {
    expect(isik(['.>.'], 0, 0)).toEqual(['0,0', '0,2']);
    expect(isik(['.<.'], 0, 0)).toEqual(['0,0']);
    expect(isik(['.<.'], 0, 2)).toEqual(['0,0', '0,2']);
  });
  it('ikiz kovuk: eşinden aynı yönde çıkar', () => {
    expect(isik(['.a.', '...', '.a.'], 0, 0)).toEqual(['0,0', '1,0', '2,0', '2,2']);
  });
  it('renkli çiçek: geçer ve aydınlanır', () => {
    expect(isik(['.A.'], 0, 0, 'fenerA', { renkli: true })).toEqual(['0,0', '0,1', '0,2']);
  });
  it('mum: her yöne en fazla 2 adım', () => {
    expect(isik(['......'], 0, 0, 'mum', { mumlar: true })).toEqual(['0,0', '0,1', '0,2']);
  });
  it('mum + ayna: ayna hücresi 1 adım', () => {
    expect(isik(['....', '....', './..'], 2, 0, 'mum', { mumlar: true })).toEqual(['0,0', '1,0', '1,1', '2,0']);
  });
  it('mum + kovuk: ışınlanma adım saymaz', () => {
    expect(isik(['.a.a..'], 0, 0, 'mum', { mumlar: true })).toEqual(['0,0', '0,4']);
  });
  it('ayna döngüsü sonsuz yürümez', () => {
    expect(isik(['/.\\', '...', '\\./'], 0, 1)).toEqual(['0,1', '1,0', '1,1', '1,2', '2,1']);
  });
});

describe('ışık yolları', () => {
  it('her hücreye kaçıncı adımda varıldığını verir', () => {
    const t = tahtaKur(['....']);
    expect(isikYollari(t, 0, 'fener').map((a) => [a.hucre, a.adim])).toEqual([[0, 0], [1, 1], [2, 2], [3, 3]]);
  });
  it('kovuk hücreleri aydınlanmaz olarak listelenir, eşten sonrası bir sonraki adım', () => {
    const t = tahtaKur(['.a.a.']);
    const y = isikYollari(t, 0, 'fener');
    expect(y.map((a) => [a.hucre, a.adim, a.aydinlanir])).toEqual([[0, 0, true], [1, 1, false], [3, 1, false], [4, 2, true]]);
  });
});
