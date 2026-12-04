import { describe, expect, it } from 'vitest';
import { coz, cozumSay, cozumuDiziyeCevir } from '../../../bulmaca/cozucu/kesin.ts';
import type { KisitModeli } from '../../../bulmaca/kisit.ts';
import { rastgeleKur } from '../../../bulmaca/uretec/rastgele.ts';
import { modelKur } from './yardimci.ts';

/** Kaba kuvvet: her hücreye "boş" ya da bir seçenek; geçerli dizilimleri sayar. */
function kabaSay(km: KisitModeli): number {
  const hucreler = km.hucreSecenek.map((l, h) => ({ h, l: Array.from(l) })).filter((x) => x.l.length > 0);
  const acik = new Uint8Array(km.m);
  let sayi = 0;
  const gecerli = (): boolean => {
    for (let s = 0; s < km.m; s++) {
      if (!acik[s]) continue;
      if (km.yasak[s]) return false;
      for (const c of km.cakisma[s]!) if (acik[c]) return false;
    }
    for (const k of km.kisitlar) {
      let n = 0;
      for (const s of k.secenekler) n += acik[s]!;
      if (n < k.min || n > k.max) return false;
    }
    return true;
  };
  const yuru = (i: number): void => {
    if (i === hucreler.length) {
      if (gecerli()) sayi++;
      return;
    }
    yuru(i + 1);
    for (const s of hucreler[i]!.l) {
      acik[s] = 1;
      yuru(i + 1);
      acik[s] = 0;
    }
  };
  yuru(0);
  return sayi;
}

describe('kesin çözücü', () => {
  it('küçük tahtalarda çözüm sayısı', () => {
    expect(cozumSay(modelKur(['...']), 100)).toBe(3);
    expect(cozumSay(modelKur(['.#.']), 100)).toBe(1);
    expect(cozumSay(modelKur(['..', '..']), 100)).toBe(2);
    expect(cozumSay(modelKur(['.0.']), 100)).toBe(0);
  });

  it('sınırda durur', () => {
    expect(cozumSay(modelKur(['....', '....', '....']), 2)).toBe(2);
  });

  it('mumlu satır: 5 fener + ortada tek mum + birbirine yetişmeyen 3 mum çifti', () => {
    expect(cozumSay(modelKur(['.....'], { mumlar: true }), 100)).toBe(9);
  });

  it('renkli: kısıtlar sağlandıktan sonra kalan seçeneklerde de dallanır, her çözüm bir kez', () => {
    // yalnız A (3) + yalnız B (3) + A ve B farklı hücrelerde (6) = 12
    expect(cozumSay(modelKur(['...'], { renkli: true }), 100)).toBe(12);
  });

  it('rastgele küçük tahtalarda kaba kuvvetle aynı sayıyı verir', () => {
    const rng = rastgeleKur(42);
    const kar = '......##0123~o/\\<>^v'.split('');
    for (let t = 0; t < 150; t++) {
      const g = rng.aralik(2, 4);
      const y = rng.aralik(2, 3);
      const ek = t % 3 === 0 ? { mumlar: true } : t % 3 === 1 ? { renkli: true } : {};
      const tahta = Array.from({ length: y }, () => Array.from({ length: g }, () => kar[rng.tam(kar.length)]!).join(''));
      const km = modelKur(tahta, ek);
      expect(cozumSay(km, 10_000), tahta.join('/')).toBe(kabaSay(km));
    }
  });

  it('coz bulduğu çözümü SEMA dizisine çevirir', () => {
    const km = modelKur(['.#.']);
    expect(cozumuDiziyeCevir(km, coz(km)!)).toBe('F.F');
    expect(coz(modelKur(['.0.']))).toBeNull();
  });
});
