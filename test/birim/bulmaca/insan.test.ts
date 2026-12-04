import { describe, expect, it } from 'vitest';
import { ACIK, BILINMIYOR, KAPALI, coz, cozumSay } from '../../../bulmaca/cozucu/kesin.ts';
import {
  TEKNIKLER, insanCoz, kademeHesapla, sonrakiAdim, teknikAdimi, type Adim,
} from '../../../bulmaca/cozucu/insan.ts';
import { secenekBul, type KisitModeli } from '../../../bulmaca/kisit.ts';
import { seviyeUret } from '../../../bulmaca/uretec/uretec.ts';
import { modelKur } from './yardimci.ts';

function ilk(km: KisitModeli, teknik: (typeof TEKNIKLER)[number], d = new Int8Array(km.m)): Adim | undefined {
  return teknikAdimi(km, d, teknik)[0];
}

describe('teknik teşhisi', () => {
  it('T1: sıfırlı kütük komşuları kapatır', () => {
    const km = modelKur(['...', '.0.', '...']);
    const a = ilk(km, 'T1')!;
    expect(a.gerekce).toEqual({ tur: 'sifir-kutuk', kutuk: 4, sayi: 0 });
    expect(a.kapanan.map((r) => r.hucre).sort()).toEqual([1, 3, 5, 7]);
  });
  it('T1: sayı = boş komşu sayısı ise hepsi açılır', () => {
    const a = ilk(modelKur(['.2.']), 'T1')!;
    expect(a.gerekce.tur).toBe('kutuk-tam');
    expect(a.acilan.map((r) => r.hucre)).toEqual([0, 2]);
  });
  it('T1: baykuşu aydınlatan yerler', () => {
    expect(ilk(modelKur(['.o.']), 'T1')!.gerekce).toEqual({ tur: 'baykus', baykus: 1 });
  });
  it('T2: hücreyi aydınlatabilecek tek seçenek', () => {
    const km = modelKur(['.#.']);
    expect(ilk(km, 'T1')).toBeUndefined();
    const a = ilk(km, 'T2')!;
    expect(a.gerekce).toEqual({ tur: 'tek-isik', hucre: 0 });
    expect(a.acilan.map((r) => r.hucre)).toEqual([0]);
  });
  it('T3: açık fenerin gördükleri ve dolu kütüğün kalanları kapanır', () => {
    let km = modelKur(['...']);
    let d = new Int8Array(km.m);
    d[secenekBul(km, 0, 'fener')] = ACIK;
    expect(ilk(km, 'T3', d)!.gerekce).toEqual({ tur: 'isikta', fener: 0, parca: 'fener' });
    km = modelKur(['.1.', '#.#']);
    d = new Int8Array(km.m);
    d[secenekBul(km, 0, 'fener')] = ACIK;
    const a = ilk(km, 'T3', d)!;
    expect(a.gerekce).toEqual({ tur: 'kutuk-doldu', kutuk: 1, sayi: 1 });
    expect(a.kapanan.map((r) => r.hucre).sort()).toEqual([2, 4]);
  });
  it('T4: konursa kütüğü bozan yer kapanır (T1–T3 burada ilerleyemez)', () => {
    // (1,1)'e fener konursa kütüğün iki komşusu (0,1) ve (1,0) birden ışıkta kalır → kütük 1 tutamaz
    const km = modelKur(['1..', '..#']);
    for (const t of ['T1', 'T2', 'T3'] as const) expect(ilk(km, t)).toBeUndefined();
    const a = ilk(km, 'T4')!;
    expect(a.gerekce).toEqual({ tur: 'kutugu-bozar', kutuk: 0, sayi: 1 });
    expect(a.kapanan.map((r) => r.hucre)).toEqual([4]);
  });
  it('T4: kütük sayımı (birbirini gören komşu çiftleri)', () => {
    const km = modelKur(['..#.', '.1..']);
    for (const t of ['T1', 'T2', 'T3'] as const) expect(ilk(km, t)).toBeUndefined();
    const a = ilk(km, 'T4')!;
    expect(a.gerekce).toEqual({ tur: 'kutuk-sayim', kutuk: 5, sayi: 1 });
    expect(a.acilan.map((r) => r.hucre)).toEqual([6]);
    expect(a.kapanan.map((r) => r.hucre).sort()).toEqual([1, 4]);
    for (const r of a.kapanan) {
      const d2 = new Int8Array(km.m);
      d2[r.secenek] = ACIK;
      expect(cozumSay(km, 1, d2)).toBe(0);
    }
  });
  it('T5: varsayım çelişkiye varınca tersi uygulanır; T1–T4 o durumda ilerleyemez', () => {
    let bulundu = false;
    for (let t = 1; t < 60 && !bulundu; t++) {
      const s = seviyeUret({ tohum: t, g: 7, y: 7, hedefKademe: [4, 10] });
      if (!s) continue;
      const km = modelKur(s.tahta);
      const d = new Int8Array(km.m);
      for (const a of insanCoz(km).adimlar) {
        if (a.teknik === 'T5') {
          for (const alt of ['T1', 'T2', 'T3', 'T4'] as const) expect(ilk(km, alt, d)).toBeUndefined();
          expect(a.gerekce.tur).toBe('deneme');
          bulundu = true;
          break;
        }
        for (const r of a.acilan) d[r.secenek] = ACIK;
        for (const r of a.kapanan) d[r.secenek] = KAPALI;
      }
    }
    expect(bulundu).toBe(true);
  });
});

describe('kademe formülü', () => {
  it('belgelenen örnekler', () => {
    expect(kademeHesapla(3, { T1: 4, T2: 3, T3: 2 }, 36, 1, true)).toBe(1);
    expect(kademeHesapla(4, { T4: 1 }, 36, 1, true)).toBe(2);
    expect(kademeHesapla(4, { T4: 2 }, 49, 1, true)).toBe(4);
    expect(kademeHesapla(5, { T5: 3 }, 64, 1, true)).toBe(6);
    expect(kademeHesapla(5, { T5: 9 }, 100, 5, true)).toBe(10);
    expect(kademeHesapla(1, {}, 25, 1, false)).toBe(10);
  });
});

/** Üretilmiş seviyeler üzerinde: her adım doğru, her adımda en düşük teknik, kesin ile aynı çözüm. */
describe('insan çözücüsü ile kesin çözücü', () => {
  const seviyeler = [
    ...[1, 2, 3, 4, 5, 6].map((t) => seviyeUret({ tohum: t, g: 5, y: 5, hedefKademe: [1, 10] })!),
    ...[11, 12, 13, 14].map((t) => seviyeUret({ tohum: t, g: 7, y: 7, hedefKademe: [3, 10] })!),
    ...[21, 22].map((t) => seviyeUret({ tohum: t, g: 8, y: 8, hedefKademe: [5, 10] })!),
  ];
  const kullanilan = new Set<string>();

  it.each(seviyeler.map((s, i) => [i, s] as const))('seviye %i', (_i, s) => {
    const km = modelKur(s.tahta);
    expect(cozumSay(km, 2)).toBe(1);
    const kesin = new Set(coz(km)!);
    const sonuc = insanCoz(km);
    expect(sonuc.cozuldu).toBe(true);
    for (let x = 0; x < km.m; x++) expect(sonuc.durum[x] === ACIK).toBe(kesin.has(x));
    // adımları yeniden oyna
    const d = new Int8Array(km.m);
    for (const a of sonuc.adimlar) {
      kullanilan.add(a.teknik);
      const sira = TEKNIKLER.indexOf(a.teknik);
      for (const alt of TEKNIKLER.slice(0, sira)) expect(teknikAdimi(km, d, alt), `${a.teknik} yerine ${alt}`).toEqual([]);
      for (const r of a.acilan) {
        expect(kesin.has(r.secenek)).toBe(true);
        d[r.secenek] = ACIK;
      }
      for (const r of a.kapanan) {
        expect(kesin.has(r.secenek)).toBe(false);
        d[r.secenek] = KAPALI;
      }
    }
    expect(Array.from(d).includes(BILINMIYOR)).toBe(false);
  });

  it('örneklerde T1–T5 tekniklerinin hepsi görüldü', () => {
    expect([...kullanilan].sort()).toEqual(['T1', 'T2', 'T3', 'T4', 'T5']);
  });
});

describe('sonrakiAdim (ipucu)', () => {
  const s = seviyeUret({ tohum: 7, g: 6, y: 6, hedefKademe: [1, 10] })!;
  const km = modelKur(s.tahta);
  const cozum = coz(km)!.map((x) => ({ hucre: km.secHucre[x]!, tur: km.secTur[x]! }));

  it('boş tahtada bir koyma adımı önerir ve önerilen parça çözümdedir', () => {
    const r = sonrakiAdim(s, []);
    expect(r.durum).toBe('adim');
    if (r.durum !== 'adim') return;
    expect(r.adim.acilan.length).toBeGreaterThan(0);
    for (const a of r.adim.acilan) expect(cozum.some((c) => c.hucre === a.hucre && c.tur === a.tur)).toBe(true);
  });
  it('yanlış parçayı bildirir', () => {
    const bos = Array.from({ length: km.tahta.n }, (_, i) => i).find(
      (h) => km.hucreSecenek[h]!.length > 0 && !cozum.some((c) => c.hucre === h),
    )!;
    const r = sonrakiAdim(s, [{ hucre: bos, tur: 'fener' }]);
    expect(r).toEqual({ durum: 'yanlis', yanlislar: [{ secenek: secenekBul(km, bos, 'fener'), hucre: bos, tur: 'fener' }] });
  });
  it('bütün parçalar konduysa bitti', () => {
    expect(sonrakiAdim(s, cozum)).toEqual({ durum: 'bitti' });
  });
  it('çözümün bir kısmı konmuşken önerilen adım yeni bir parçadır', () => {
    const r = sonrakiAdim(s, cozum.slice(0, 2));
    expect(r.durum).toBe('adim');
    if (r.durum === 'adim') for (const a of r.adim.acilan) expect(cozum.slice(0, 2).some((c) => c.hucre === a.hucre)).toBe(false);
  });
});
