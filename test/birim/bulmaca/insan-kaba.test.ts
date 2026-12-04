// B10 (kod incelemesi 2026-12-04-k1): insan çözücüsünün sağlamlığı kaba kuvvetle karşılaştırılır.
// Küçük tahtalarda (bütün dünya kuralları karışık) bütün geçerli dizilimler sayılır:
// - insan çözücüsü "çözüldü" diyorsa tahtanın tam bir çözümü vardır ve o, kaba kuvvetin bulduğudur;
// - birden çok çözümlü ya da çözümsüz tahtada asla "çözüldü" demez;
// - yol boyunca açtığı her seçenek tek çözümde açık, kapattığı her seçenek kapalıdır.
import { describe, expect, it } from 'vitest';
import { ACIK, KAPALI } from '../../../bulmaca/cozucu/kesin.ts';
import { insanCoz, sonrakiAdim, T5_TUR } from '../../../bulmaca/cozucu/insan.ts';
import type { KisitModeli } from '../../../bulmaca/kisit.ts';
import { rastgeleKur } from '../../../bulmaca/uretec/rastgele.ts';
import { modelKur } from './yardimci.ts';

/** Bütün geçerli dizilimler (açık seçenek kümeleri); `sinir` aşılınca durur. */
function kabaCozumler(km: KisitModeli, sinir: number): Uint8Array[] {
  const hucreler = km.hucreSecenek.map((l) => Array.from(l)).filter((l) => l.length > 0);
  const acik = new Uint8Array(km.m);
  const r: Uint8Array[] = [];
  const gecerli = (): boolean => {
    for (let s = 0; s < km.m; s++) {
      if (!acik[s]) continue;
      if (km.yasak[s]) return false;
      for (const c of km.cakisma[s]!) if (acik[c]) return false;
    }
    for (const s of km.verilen) if (!acik[s]) return false;
    for (const k of km.kisitlar) {
      let n = 0;
      for (const s of k.secenekler) n += acik[s]!;
      if (n < k.min || n > k.max) return false;
    }
    return true;
  };
  const yuru = (i: number): void => {
    if (r.length >= sinir) return;
    if (i === hucreler.length) {
      if (gecerli()) r.push(acik.slice());
      return;
    }
    yuru(i + 1);
    for (const s of hucreler[i]!) {
      acik[s] = 1;
      yuru(i + 1);
      acik[s] = 0;
    }
  };
  yuru(0);
  return r;
}

describe('insan çözücüsü — kaba kuvvet karşılaştırması (B10)', () => {
  it('rastgele küçük tahtalarda yanlış çözüm, yanlış eleme ya da çok çözümlü "çözüldü" yok', () => {
    const rng = rastgeleKur(10);
    const kar = '.......##0123~o/\\<>^v'.split('');
    let cozulen = 0;
    let tekCozumlu = 0;
    // B2: çok türlü (mum / renkli) tek çözümlü tahtalarda da tahmin yok; hücre düzeyi adımlar gerçekten çalışıyor
    const cokTurlu = { mum: 0, renkli: 0, hucreAdimi: 0 };
    for (let t = 0; t < 1500; t++) {
      const g = rng.aralik(2, 4);
      const y = rng.aralik(2, 4);
      const ek = t % 4 === 0 ? { mumlar: true } : t % 4 === 1 ? { renkli: true } : {};
      const kume = t % 4 === 1 ? [...kar, 'A', 'B'] : kar; // çiçek yalnızca renkli seviyede anlamlı
      const tahta = Array.from({ length: y }, () => Array.from({ length: g }, () => kume[rng.tam(kume.length)]!).join(''));
      const km = modelKur(tahta, ek);
      if (km.hucreSecenek.filter((l) => l.length > 0).length > 10) continue;
      const kaba = kabaCozumler(km, 2);
      const insan = insanCoz(km);
      const ad = `${tahta.join('/')} ${JSON.stringify(ek)}`;
      if (kaba.length === 1) {
        tekCozumlu++;
        if (ek.mumlar) cokTurlu.mum++;
        if (ek.renkli) cokTurlu.renkli++;
        const tek = kaba[0]!;
        for (const a of insan.adimlar) {
          if (a.ozel?.some((o) => o.tur === 'dolu-tur-belirsiz' || o.tur === 'dolu-renk-belirsiz')) cokTurlu.hucreAdimi++;
          for (const x of a.acilan) expect(tek[x.secenek], `${ad} ${a.teknik} açtı`).toBe(1);
          for (const x of a.kapanan) expect(tek[x.secenek], `${ad} ${a.teknik} kapattı`).toBe(0);
        }
        if (insan.cozuldu) {
          cozulen++;
          for (let s = 0; s < km.m; s++) expect(insan.durum[s], ad).toBe(tek[s] ? ACIK : KAPALI);
        }
      } else {
        expect(insan.cozuldu, `${ad}: ${kaba.length} çözüm`).toBe(false);
      }
    }
    // örneklem anlamlı olsun
    expect(tekCozumlu).toBeGreaterThan(80);
    expect(cozulen).toBeGreaterThan(40);
    expect(cokTurlu.mum + cokTurlu.renkli).toBeGreaterThan(3);
  });

  it('B2: mumlu ve renkli tek çözümlü tahtalarda hücre düzeyi adımlar tahmin yapmaz, çözümle tutarlı', () => {
    const rng = rastgeleKur(52);
    const kar = ['.', '.', '.', '#', '#', '1', '1', '2', '2', '3', '~', 'o', '/', '\\'];
    const say = { mum: 0, renkli: 0, cozulen: 0, hucreAdimi: 0 };
    for (let t = 0; t < 20000; t++) {
      const g = rng.aralik(2, 4);
      const y = rng.aralik(2, 4);
      const renkli = t % 2 === 1;
      const ek = renkli ? { renkli: true } : { mumlar: true };
      const kume = renkli ? [...kar, 'A', 'B'] : kar;
      const tahta = Array.from({ length: y }, () => Array.from({ length: g }, () => kume[rng.tam(kume.length)]!).join(''));
      const km = modelKur(tahta, ek);
      if (km.hucreSecenek.filter((l) => l.length > 0).length > 8) continue;
      const kaba = kabaCozumler(km, 2);
      const insan = insanCoz(km);
      const ad = `${tahta.join('/')} ${JSON.stringify(ek)}`;
      if (kaba.length !== 1) {
        expect(insan.cozuldu, ad).toBe(false);
        continue;
      }
      if (renkli) say.renkli++;
      else say.mum++;
      const tek = kaba[0]!;
      for (const a of insan.adimlar) {
        if (a.ozel?.some((o) => o.tur === 'dolu-tur-belirsiz' || o.tur === 'dolu-renk-belirsiz')) say.hucreAdimi++;
        for (const x of a.acilan) expect(tek[x.secenek], `${ad} ${a.teknik} açtı`).toBe(1);
        for (const x of a.kapanan) expect(tek[x.secenek], `${ad} ${a.teknik} kapattı`).toBe(0);
      }
      if (insan.cozuldu) {
        say.cozulen++;
        for (let s = 0; s < km.m; s++) expect(insan.durum[s], ad).toBe(tek[s] ? ACIK : KAPALI);
      }
    }
    expect(say.mum).toBeGreaterThan(20);
    expect(say.renkli).toBeGreaterThan(30);
    expect(say.hucreAdimi).toBeGreaterThan(2);
    expect(say.cozulen).toBe(say.mum + say.renkli);
  });

  it(`T5 varsayımı yalnızca T1–T3 ile en fazla ${T5_TUR} tur yayar (KARARLAR.md, Ajan 05)`, () => {
    expect(T5_TUR).toBe(2);
  });
});

describe('sonrakiAdim — bozuk çözüm (B9)', () => {
  it('çözümde tahtaya konamayan parça varsa hata atar', () => {
    // (0,1) engel; çözüm oraya fener koyuyor
    expect(() => sonrakiAdim({ g: 3, y: 1, tahta: ['.#.'], cozum: '.F.' }, [])).toThrow();
  });
});
