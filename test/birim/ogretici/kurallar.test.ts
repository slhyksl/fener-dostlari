// Kural tanıtım kartları (Ajan 12, K2): hangi seviyede hangi kart, kayıtta "görüldü" işareti, metinler.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { acikKurallar, dunyaKurali, gosterilecekKart, KURALLAR, kuralSayacAdi, seviyedeKuralVar, type KuralAdi } from '../../../oyun/src/ogretici/kurallar.ts';
import { OyunKaydi, type KayitSahibi } from '../../../oyun/src/arayuz/kayitKoprusu.ts';
import { kayitDenetle, yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';
import type { Seviye } from '../../../bulmaca/model.ts';

function dunya(d: number): Seviye[] {
  return (JSON.parse(readFileSync(new URL(`../../../tasarim/seviyeler/dunya-${d}.json`, import.meta.url), 'utf8')) as { seviyeler: Seviye[] }).seviyeler;
}

const hicGorulmedi = () => false;

describe('kural kartı ne zaman çıkar', () => {
  it('D2–D8: dünyanın 1. seviyesinde o dünyanın kuralı', () => {
    const beklenen: Record<number, KuralAdi> = { 2: 'su', 3: 'baykus', 4: 'ayna', 5: 'mum', 6: 'cit', 7: 'kovuk', 8: 'renk' };
    for (let d = 2; d <= 8; d++) expect(gosterilecekKart(dunya(d)[0]!, d, hicGorulmedi)?.ad, `D${d}`).toBe(beklenen[d]);
  });

  it('D1: 1. seviyede kart yok (parmak işaretli öğretici değişmez); kütük ilk geldiği seviyede', () => {
    const d1 = dunya(1);
    expect(gosterilecekKart(d1[0]!, 1, hicGorulmedi)).toBeNull();
    const ilkKutuk = d1.findIndex((s) => seviyedeKuralVar(s, 'kutuk'));
    expect(ilkKutuk).toBeGreaterThan(0);
    for (let i = 0; i < ilkKutuk; i++) expect(gosterilecekKart(d1[i]!, 1, hicGorulmedi)).toBeNull();
    expect(gosterilecekKart(d1[ilkKutuk]!, 1, hicGorulmedi)?.ad).toBe('kutuk');
  });

  it('görülen kart bir daha çıkmaz; kuralı içermeyen seviyede de çıkmaz', () => {
    expect(gosterilecekKart(dunya(2)[0]!, 2, (ad) => ad === 'su')).toBeNull();
    expect(gosterilecekKart({ tahta: ['....', '.#..'] }, 2, hicGorulmedi)).toBeNull();
  });

  it('seviyede kural var mı: hücre karakterlerinden ve mumlar/renkli bayraklarından', () => {
    const s = { tahta: ['.~o/', '>a1A'] };
    for (const ad of ['temel', 'kutuk', 'su', 'baykus', 'ayna', 'cit', 'kovuk', 'renk'] as const) expect(seviyedeKuralVar(s, ad), ad).toBe(true);
    expect(seviyedeKuralVar(s, 'mum')).toBe(false);
    expect(seviyedeKuralVar({ tahta: ['..'], mumlar: true }, 'mum')).toBe(true);
    expect(seviyedeKuralVar({ tahta: ['\\.'] }, 'ayna')).toBe(true);
    expect(seviyedeKuralVar({ tahta: ['.#'] }, 'ayna')).toBe(false);
  });
});

describe('kural listesi ve metinler', () => {
  it('menüdeki liste o dünyaya kadar açılmış kurallar', () => {
    expect(acikKurallar(1).map((k) => k.ad)).toEqual(['temel', 'kutuk']);
    expect(acikKurallar(4).map((k) => k.ad)).toEqual(['temel', 'kutuk', 'su', 'baykus', 'ayna']);
    expect(acikKurallar(8)).toHaveLength(9);
    expect(dunyaKurali(9)).toBeNull();
  });

  it('mum ve renk kartları dokunarak tür değiştirmeyi de anlatır', () => {
    expect(KURALLAR.filter((k) => k.dokunAnahtar).map((k) => k.ad)).toEqual(['mum', 'renk']);
  });

  it('her kart metni tr ve en sözlüğünde var', () => {
    const anahtarlar = [...KURALLAR.flatMap((k) => [k.anahtar, ...(k.dokunAnahtar ? [k.dokunAnahtar] : [])]), 'ogretici.yeniKural', 'ogretici.anladim', 'ogretici.kurallar'];
    for (const dil of ['tr', 'en'] as const) for (const a of anahtarlar) expect(sozluk(dil)[a], `${dil} ${a}`).toBeTypeOf('string');
  });
});

describe('kayıtta görüldü işareti', () => {
  function sahte(): KayitSahibi & { yazim: number } {
    const kayit: Kayit = yeniKayit();
    return {
      kayit,
      yazim: 0,
      degistir(f) {
        f(kayit);
        this.yazim++;
      },
      hemenYaz: () => Promise.resolve(),
    };
  }

  it('kapatılan kart sayaç tablosunda 1 olur, eşgüçlü; kayıt denetimden geçer', () => {
    const y = sahte();
    const k = new OyunKaydi(y);
    const ad = kuralSayacAdi('su');
    expect(k.kuralGorulduMu(ad)).toBe(false);
    k.kuralGoruldu(ad);
    k.kuralGoruldu(ad);
    expect(k.kuralGorulduMu(ad)).toBe(true);
    expect(y.kayit.basarimlar.sayaclar[ad]).toBe(1);
    expect(y.yazim).toBe(1);
    expect(kayitDenetle(y.kayit)).toEqual([]);
  });
});

describe('parça türü rozeti (tahta ve kart)', () => {
  it('mum, mavi ve turuncu fener için ayrı şekilli rozet; renk STIL koduyla aynı', async () => {
    const { parcaRozetiSvg } = await import('../../../oyun/src/sanat/ortam.ts');
    const { ORTAK } = await import('../../../oyun/src/sanat/palet.ts');
    const mum = parcaRozetiSvg('mum');
    const a = parcaRozetiSvg('fenerA');
    const b = parcaRozetiSvg('fenerB');
    expect(new Set([mum, a, b]).size).toBe(3);
    expect(a).toContain(ORTAK.renkA);
    expect(a).toContain('<circle cx="12" cy="12" r="6.2"');
    expect(b).toContain(ORTAK.renkB);
    expect(b).toMatch(/<path d="M12,4\.8 L19\.2,12/);
    for (const s of [mum, a, b]) expect(s).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  });
});
