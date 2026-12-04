// K2 (Ajan 10): B2 hücre düzeyi çıkarım (mumlu/renkli) ve kurala özgü gerekçeler.
import { describe, expect, it } from 'vitest';
import { ACIK } from '../../../bulmaca/cozucu/kesin.ts';
import { doluHucreler, sonrakiAdim, teknikAdimi, type Adim } from '../../../bulmaca/cozucu/insan.ts';
import { OZEL_GEREKCE_TURLERI, ozelGerekceler } from '../../../bulmaca/cozucu/ozel.ts';
import { secenekBul, type KisitModeli } from '../../../bulmaca/kisit.ts';
import { isikYolu } from '../../../bulmaca/isik.ts';
import type { ParcaTuru } from '../../../bulmaca/model.ts';
import { modelKur, rc } from './yardimci.ts';

function r(km: KisitModeli, hucre: number, tur: ParcaTuru) {
  return { secenek: secenekBul(km, hucre, tur), hucre, tur };
}

describe('B2 — hücre düzeyi çıkarım', () => {
  it('dört boş komşulu 4 kütük: mumlu seviyede dört hücre de dolu (tür belirsiz)', () => {
    const tahta = ['#####', '##.##', '#.4.#', '##.##', '#####'];
    const km = modelKur(tahta, { mumlar: true });
    const dolu = doluHucreler(km, new Int8Array(km.m));
    expect(rc(km.tahta, [...dolu.keys()].filter((h) => dolu[h]! >= 0))).toEqual(['1,2', '2,1', '2,3', '3,2']);
    // tek türlü seviyede hücre düzeyi kural çalışmaz (eski davranış: T1 doğrudan açar)
    const tek = modelKur(tahta);
    expect([...doluHucreler(tek, new Int8Array(tek.m))].every((x) => x === -1)).toBe(true);
    expect(teknikAdimi(tek, new Int8Array(tek.m), 'T1')[0]!.acilan).toHaveLength(4);
  });

  it('T1: kütüğün tek komşusu dolu; fener de mum da olsa gördüğü yer kapanır', () => {
    const km = modelKur(['1..'], { mumlar: true });
    const a = teknikAdimi(km, new Int8Array(km.m), 'T1')[0]!;
    expect(a.gerekce.tur).toBe('kutuk-tam');
    expect(a.acilan).toEqual([]);
    expect(a.kapanan.map((x) => `${x.hucre}${x.tur}`).sort()).toEqual(['2fener', '2mum']);
    expect(a.ozel).toEqual([{ kural: 'mum', tur: 'dolu-tur-belirsiz', hucre: 1 }]);
  });

  it('T1: kütüğün dolu komşusunda tek tür kaldıysa o tür açılır', () => {
    const km = modelKur(['1..'], { mumlar: true });
    const d = new Int8Array(km.m);
    d[secenekBul(km, 1, 'mum')] = -1;
    const a = teknikAdimi(km, d, 'T1')[0]!;
    expect(a.acilan.map((x) => `${x.hucre}${x.tur}`)).toEqual(['1fener']);
  });

  it('T2: suyu aydınlatabilecek tek hücre dolu; her türde gördüğü yer kapanır', () => {
    const km = modelKur(['~.', '#.'], { mumlar: true });
    const a = teknikAdimi(km, new Int8Array(km.m), 'T2')[0]!;
    expect(a.gerekce).toEqual({ tur: 'tek-isik', hucre: 0 });
    expect(a.kapanan.map((x) => `${x.hucre}${x.tur}`).sort()).toEqual(['3fener', '3mum']);
  });

  it('T3: dolu (tür belirsiz) hücre kütüğün sayısını doldurur, kalan komşu boş', () => {
    const km = modelKur(['~.1', '#..'], { mumlar: true });
    const a = teknikAdimi(km, new Int8Array(km.m), 'T3')[0]!;
    expect(a.gerekce).toEqual({ tur: 'kutuk-doldu', kutuk: 2, sayi: 1 });
    expect(a.kapanan.map((x) => `${x.hucre}${x.tur}`).sort()).toEqual(['5fener', '5mum']);
  });

  it('renkli: dolu hücre rengi belirsizken kütük sayımına girer', () => {
    // (0,1) suyu aydınlatabilecek tek hücre → dolu (A ya da B); kütük 1 doldu → (1,2) boş
    const km = modelKur(['~.1', '#..'], { renkli: true });
    const a = teknikAdimi(km, new Int8Array(km.m), 'T3')[0]!;
    expect(a.kapanan.map((x) => `${x.hucre}${x.tur}`).sort()).toEqual(['5fenerA', '5fenerB']);
    expect(a.ozel?.[0]).toEqual({ kural: 'renk', tur: 'dolu-renk-belirsiz', hucre: 1 });
  });
});

describe('kurala özgü gerekçeler', () => {
  it('bütün türler listede', () => {
    expect(OZEL_GEREKCE_TURLERI).toHaveLength(11);
  });

  it('su: aydınlanmalı (sonrakiAdim ipucuna ekler)', () => {
    const s = sonrakiAdim({ g: 2, y: 1, tahta: ['~.'] }, []);
    expect(s.durum).toBe('adim');
    if (s.durum === 'adim') expect(s.adim.ozel).toContainEqual({ kural: 'su', tur: 'su-aydinlanmali', su: 0 });
  });

  it('su üstünden görüş', () => {
    const km = modelKur(['.~.']);
    const a: Adim = { teknik: 'T3', acilan: [], kapanan: [r(km, 2, 'fener')], gerekce: { tur: 'isikta', fener: 0, parca: 'fener' } };
    expect(ozelGerekceler(km, a)).toContainEqual({ kural: 'su', tur: 'su-ustunden', su: 1 });
  });

  it('baykuş: yansıyan ışıkla görmek de yasak', () => {
    const km = modelKur(['.\\', '#o']);
    const a: Adim = { teknik: 'T1', acilan: [], kapanan: [r(km, 0, 'fener')], gerekce: { tur: 'baykus', baykus: 3 } };
    const o = ozelGerekceler(km, a);
    expect(o).toContainEqual({ kural: 'baykus', tur: 'baykus-gorur', baykus: 3 });
    expect(o[0]).toEqual({ kural: 'ayna', tur: 'yansiyan-hat', ayna: 1 });
  });

  it('kovuk geçişi', () => {
    const km = modelKur(['.a#a.']);
    const a: Adim = { teknik: 'T3', acilan: [], kapanan: [r(km, 4, 'fener')], gerekce: { tur: 'isikta', fener: 0, parca: 'fener' } };
    expect(ozelGerekceler(km, a)[0]).toEqual({ kural: 'kovuk', tur: 'kovuk-gecis', kovuk: 1, es: 3 });
  });

  it('çit: tek yönlü görüş, iki yönlü çakışma', () => {
    const km = modelKur(['.>.']);
    const a: Adim = { teknik: 'T3', acilan: [], kapanan: [r(km, 0, 'fener')], gerekce: { tur: 'isikta', fener: 2, parca: 'fener' } };
    expect(ozelGerekceler(km, a)[0]).toEqual({ kural: 'cit', tur: 'tek-yon', cit: 1, gerisi: true });
  });

  it('mum: menzil 2, hedefe yalnızca fener ulaşır', () => {
    const km = modelKur(['....'], { mumlar: true });
    const a: Adim = { teknik: 'T2', acilan: [r(km, 0, 'fener')], kapanan: [], gerekce: { tur: 'tek-isik', hucre: 3 } };
    expect(ozelGerekceler(km, a)).toContainEqual({ kural: 'mum', tur: 'mum-menzil', hucre: 0, hedef: 3 });
  });

  it('renk: çiçek rengi ve aynı renk çakışması', () => {
    const km = modelKur(['.A.'], { renkli: true });
    const t2: Adim = { teknik: 'T2', acilan: [r(km, 0, 'fenerA')], kapanan: [], gerekce: { tur: 'tek-isik', hucre: 1 } };
    expect(ozelGerekceler(km, t2)).toContainEqual({ kural: 'renk', tur: 'cicek-rengi', cicek: 1, renk: 1 });
    const t3: Adim = { teknik: 'T3', acilan: [], kapanan: [r(km, 2, 'fenerA')], gerekce: { tur: 'isikta', fener: 0, parca: 'fenerA' } };
    expect(ozelGerekceler(km, t3)).toContainEqual({ kural: 'renk', tur: 'ayni-renk', renk: 1 });
  });

  it('ışık yolu: kovukta giriş ve eş birlikte, varmıyorsa null', () => {
    const km = modelKur(['.a#a.']);
    expect(isikYolu(km.tahta, 0, 'fener', 4)).toEqual([1, 3, 4]);
    expect(isikYolu(km.tahta, 4, 'fener', 2)).toBeNull();
    expect(ACIK).toBe(1);
  });
});
