import { describe, it, expect } from 'vitest';
import { cakismaCiftleri, gorunurlukOlustur } from '../../../oyun/src/tahta/cakisma.ts';
import { seviyeAyristir } from '../../../bulmaca/model.ts';
import type { Parca } from '../../../oyun/src/oynanis/index.ts';

describe('çakışma çiftleri', () => {
  const t = seviyeAyristir({ g: 4, y: 2, tahta: ['..#.', '....'] });
  const gor = gorunurlukOlustur(t);
  const bos = (): (Parca | null)[] => new Array<Parca | null>(8).fill(null);

  it('aynı hatta engelsiz iki fener çakışır (simetrik, tek çift)', () => {
    const p = bos();
    p[4] = 'fener';
    p[7] = 'fener';
    expect(cakismaCiftleri(gor, p)).toEqual([[4, 7]]);
  });
  it('engel ışığı keser: çakışma yok', () => {
    const p = bos();
    p[0] = 'fener';
    p[3] = 'fener';
    expect(cakismaCiftleri(gor, p)).toEqual([]);
  });
  it('renkli fenerlerde yalnızca aynı renk çakışır', () => {
    const p = bos();
    p[4] = 'fenerA';
    p[7] = 'fenerB';
    expect(cakismaCiftleri(gor, p)).toEqual([]);
    p[7] = 'fenerA';
    expect(cakismaCiftleri(gor, p)).toEqual([[4, 7]]);
  });
});
