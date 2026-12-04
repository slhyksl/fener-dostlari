import { describe, expect, it } from 'vitest';
import { secenekBul } from '../../../bulmaca/kisit.ts';
import { modelKur } from './yardimci.ts';

describe('kısıt modeli', () => {
  it('yalnızca boş çimene seçenek açılır; tür başına bir seçenek', () => {
    const km = modelKur(['.#~o', '/>a.', 'a2..'], { mumlar: true });
    const hucreler = new Set(Array.from(km.secHucre));
    expect([...hucreler].sort((a, b) => a - b)).toEqual([0, 7, 10, 11]);
    expect(km.m).toBe(8);
  });

  it('çakışma simetriktir ve tek yön çitte de geçerlidir', () => {
    const km = modelKur(['.>.']);
    const a = secenekBul(km, 0, 'fener');
    const b = secenekBul(km, 2, 'fener');
    expect(Array.from(km.cakisma[a]!)).toContain(b);
    expect(Array.from(km.cakisma[b]!)).toContain(a);
    for (let s = 0; s < km.m; s++) for (const c of km.cakisma[s]!) expect(Array.from(km.cakisma[c]!)).toContain(s);
  });

  it('aynı hücredeki seçenekler çakışır; parça kendini görmesi çakışma değildir', () => {
    const km = modelKur(['..'], { mumlar: true });
    const f = secenekBul(km, 0, 'fener');
    const m = secenekBul(km, 0, 'mum');
    expect(Array.from(km.cakisma[f]!)).toContain(m);
    expect(Array.from(km.cakisma[f]!)).not.toContain(f);
  });

  it('farklı renkler çakışmaz, aynı renkler çakışır', () => {
    const km = modelKur(['...'], { renkli: true });
    const a0 = secenekBul(km, 0, 'fenerA');
    expect(Array.from(km.cakisma[a0]!)).toContain(secenekBul(km, 2, 'fenerA'));
    expect(Array.from(km.cakisma[a0]!)).not.toContain(secenekBul(km, 2, 'fenerB'));
  });

  it('baykuşu aydınlatan seçenek baştan yasak', () => {
    const km = modelKur(['.o..', '....']);
    expect(km.yasak[secenekBul(km, 0, 'fener')]).toBe(1);
    expect(km.yasakBaykus[secenekBul(km, 0, 'fener')]).toBe(1);
    expect(km.yasak[secenekBul(km, 4, 'fener')]).toBe(0);
  });

  it('kapsama: boş, su ve çiçek; çiçekte yalnızca kendi rengi', () => {
    const km = modelKur(['.A~'], { renkli: true });
    const cicek = km.kisitlar.find((k) => k.hucre === 1)!;
    expect(cicek.tur).toBe('kapsama');
    expect(Array.from(cicek.secenekler).map((s) => km.secTur[s])).toEqual(['fenerA']);
    expect(km.kisitlar.find((k) => k.hucre === 2)!.secenekler.length).toBe(2);
  });

  it('sayı kısıtı: dört dik komşudaki bütün seçenekler, min = max = n', () => {
    const km = modelKur(['...', '.2.', '...'], { mumlar: true });
    const k = km.kisitlar.find((x) => x.tur === 'sayi')!;
    expect(k.min).toBe(2);
    expect(k.max).toBe(2);
    expect(new Set(Array.from(k.secenekler).map((s) => km.secHucre[s]))).toEqual(new Set([1, 3, 5, 7]));
    expect(k.secenekler.length).toBe(8);
  });
});
