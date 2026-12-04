// B1 (K2 incelemesi): tek bir geçersiz alan ya da daha yeni sürüm ilerlemeyi silmemeli; son geçerli yedek ezilmemeli.
import { describe, expect, it, vi } from 'vitest';
import { BellekDeposu } from '../../../oyun/src/kayit/depo.ts';
import { enYeniyeTasi, enYeniyeTasiOnararak } from '../../../oyun/src/kayit/gecis.ts';
import { BASLANGIC, KAYIT_SURUM, kayitDenetle, kayitOnar, yeniKayit, type Kayit } from '../../../oyun/src/kayit/sema.ts';
import {
  ANA_ANAHTAR,
  BOZUK_ONEK,
  KURTARMA_ONCESI_ONEK,
  KayitYoneticisi,
  YEDEK_SAYISI,
  yedekAnahtari,
} from '../../../oyun/src/kayit/yonetici.ts';

const SAAT = () => new Date('2026-12-04T12:00:00.000Z');
const SEVIYE = 40;
const ISIK = 999;

/** İnceleyicinin kaydı: 40 seviye 3★, 999 ışık, yazım sayacı 50. */
function ozgun(): Record<string, any> {
  const k: any = yeniKayit(new Date('2026-12-01T00:00:00Z'));
  for (let i = 1; i <= SEVIYE; i++) k.ilerleme[`d1-${String(i).padStart(3, '0')}`] = { yildiz: 3, cozuldu: true, deneme: 1 };
  k.ekonomi.isik = ISIK;
  k.yazimSayaci = 50;
  return k;
}

const ucYildizSayisi = (k: { ilerleme: Record<string, { yildiz: number }> }) =>
  Object.values(k.ilerleme).filter((s) => s.yildiz === 3).length;

/** Ana kayıt ve üç yedek yuvası aynı (bozuk) içerikle doldurulur; yükler ve oyuncu 3 kez daha yazar. */
async function senaryo(boz: (k: Record<string, any>) => void) {
  const depo = new BellekDeposu();
  const k = ozgun();
  boz(k);
  const m = JSON.stringify(k);
  depo.veri.set(ANA_ANAHTAR, m);
  for (let i = 0; i < YEDEK_SAYISI; i++) depo.veri.set(yedekAnahtari(i), m);
  const once = new Map(depo.veri);
  const yaz = vi.spyOn(depo, 'yaz');
  const y = new KayitYoneticisi(depo, { saat: SAAT });
  const s = await y.yukle();
  const yuklenen = structuredClone(y.kayit);
  for (let i = 0; i < 4; i++) {
    y.degistir((x) => (x.ekonomi.isik += 1));
    await y.hemenYaz();
  }
  const yedekler = [...Array(YEDEK_SAYISI).keys()].map((i) => JSON.parse(depo.veri.get(yedekAnahtari(i))!) as Kayit);
  return { depo, y, s, yuklenen, yedekler, once, yaz, m };
}

const ALAN_BOZULMALARI: [string, (k: Record<string, any>) => void, string, (k: Kayit) => void][] = [
  ['ekonomi.isik = -1', (k) => (k.ekonomi.isik = -1), 'ekonomi.isik', (k) => expect(k.ekonomi.isik).toBe(0)],
  // NaN JSON'da null olur: değer bilinemez, başlangıç değerine döner; ilerleme kalır.
  ['ekonomi.isik = NaN', (k) => (k.ekonomi.isik = NaN), 'ekonomi.isik', (k) => expect(k.ekonomi.isik).toBe(BASLANGIC.isik)],
  [
    'ilerleme.d1-001.yildiz = 4',
    (k) => (k.ilerleme['d1-001'].yildiz = 4),
    'ilerleme.d1-001',
    (k) => {
      expect(k.ilerleme['d1-001']).toEqual({ yildiz: 3, cozuldu: true, deneme: 1 });
      expect(k.ekonomi.isik).toBe(ISIK);
    },
  ],
  [
    'ayarlar.ses = 1.2',
    (k) => (k.ayarlar.ses = 1.2),
    'ayarlar.ses',
    (k) => {
      expect(k.ayarlar.ses).toBe(1);
      expect(k.ekonomi.isik).toBe(ISIK);
    },
  ],
];

describe('B1: alan düzeyinde onarım (ilerleme korunur)', () => {
  for (const [ad, boz, yol, deger] of ALAN_BOZULMALARI) {
    it(ad, async () => {
      const { depo, s, yuklenen, yedekler, m } = await senaryo(boz);
      expect(s.kaynak).toBe('ana');
      expect(s.saltOkunur).toBe(false);
      expect(s.onarilan).toEqual([yol]);
      expect(ucYildizSayisi(yuklenen)).toBe(SEVIYE);
      deger(yuklenen);
      expect(kayitDenetle(yuklenen)).toEqual([]);
      // özgün bozuk kayıt saklandı
      expect(s.bozukAnahtar).toMatch(new RegExp(`^${BOZUK_ONEK}`));
      expect(depo.veri.get(s.bozukAnahtar!)).toBe(m);
      // 4 yazımdan sonra yedeklerin hepsi geçerli ve özgün ilerlemeyi taşıyor
      for (const yd of yedekler) {
        expect(kayitDenetle(yd)).toEqual([]);
        expect(ucYildizSayisi(yd)).toBe(SEVIYE);
      }
      // sayaç geriye gitmedi
      expect(JSON.parse(depo.veri.get(ANA_ANAHTAR)!).yazimSayaci).toBeGreaterThan(50);
    });
  }

  it('sağlam kayıtta onarım yok, bozuk kopya da yok', async () => {
    const { depo, s, yuklenen } = await senaryo(() => {});
    expect(s).toMatchObject({ kaynak: 'ana', onarilan: [], bozukAnahtar: null, saltOkunur: false });
    expect(yuklenen.ekonomi.isik).toBe(ISIK);
    expect([...depo.veri.keys()].some((a) => a.startsWith(BOZUK_ONEK) || a.startsWith(KURTARMA_ONCESI_ONEK))).toBe(false);
  });
});

describe('B1: daha yeni sürüm (surum: 3) salt okunur açılır', () => {
  it('hiçbir şey yazılmaz; ilerleme bellekte görünür; yedekler özgün kalır', async () => {
    const { depo, s, y, yuklenen, yedekler, once, yaz } = await senaryo((k) => (k.surum = KAYIT_SURUM + 1));
    expect(s).toMatchObject({ kaynak: 'ana', saltOkunur: true, kayitSurumu: KAYIT_SURUM + 1, bozukAnahtar: null });
    expect(y.saltOkunur).toBe(true);
    expect(ucYildizSayisi(yuklenen)).toBe(SEVIYE);
    expect(yuklenen.ekonomi.isik).toBe(ISIK);
    expect(yaz).not.toHaveBeenCalled();
    expect(depo.veri).toEqual(once);
    for (const yd of yedekler) expect(ucYildizSayisi(yd)).toBe(SEVIYE);
  });

  it('ana kayıt kökten bozuk, yedek yeni sürümden: yine salt okunur', async () => {
    const depo = new BellekDeposu();
    const k = ozgun();
    k.surum = KAYIT_SURUM + 1;
    depo.veri.set(ANA_ANAHTAR, '{"surum":2,"ilerl');
    depo.veri.set(yedekAnahtari(1), JSON.stringify(k));
    const once = new Map(depo.veri);
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s).toMatchObject({ kaynak: 'yedek', saltOkunur: true });
    expect(ucYildizSayisi(y.kayit)).toBe(SEVIYE);
    y.degistir((x) => (x.ekonomi.isik = 1));
    await y.hemenYaz();
    expect(depo.veri).toEqual(once);
  });
});

describe('B1: son geçerli yedek ezilmez', () => {
  it('ana kökten bozuk, yedeklerden biri geçerli: 3+ yazımdan sonra özgün yedek kurtarmaOncesi kopyasında durur', async () => {
    const depo = new BellekDeposu();
    const iyi = JSON.stringify(ozgun());
    depo.veri.set(ANA_ANAHTAR, '{"surum":2,"ilerl');
    depo.veri.set(yedekAnahtari(0), 'çöp');
    depo.veri.set(yedekAnahtari(1), iyi);
    depo.veri.set(yedekAnahtari(2), '[]');
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s.kaynak).toBe('yedek');
    expect(ucYildizSayisi(y.kayit)).toBe(SEVIYE);
    for (let i = 0; i < 5; i++) {
      y.degistir((x) => (x.ekonomi.isik += 1));
      await y.hemenYaz();
    }
    const koruma = [...depo.veri.keys()].filter((a) => a.startsWith(KURTARMA_ONCESI_ONEK));
    expect(koruma).toHaveLength(1);
    const kopya = JSON.parse(depo.veri.get(koruma[0]!)!);
    expect(kopya[yedekAnahtari(1)]).toBe(iyi);
    expect(kopya[yedekAnahtari(0)]).toBe('çöp');
    expect(depo.veri.get(s.bozukAnahtar!)).toBe('{"surum":2,"ilerl');
  });

  it('her şey kökten bozuk, yeni kayda düşülür: eski yuvaların kopyası korunur, sayaç en büyükten sürer', async () => {
    const depo = new BellekDeposu();
    depo.veri.set(ANA_ANAHTAR, 'x');
    depo.veri.set(yedekAnahtari(0), '{"surum":"iki","yazimSayaci":70}');
    depo.veri.set(yedekAnahtari(1), 'y');
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s.kaynak).toBe('yeni');
    for (let i = 0; i < 3; i++) {
      y.degistir((x) => (x.ekonomi.isik += 1));
      await y.hemenYaz();
    }
    expect(y.kayit.yazimSayaci).toBeGreaterThan(70);
    const koruma = [...depo.veri.keys()].filter((a) => a.startsWith(KURTARMA_ONCESI_ONEK));
    expect(JSON.parse(depo.veri.get(koruma[0]!)!)).toEqual({
      [yedekAnahtari(0)]: '{"surum":"iki","yazimSayaci":70}',
      [yedekAnahtari(1)]: 'y',
    });
  });

  it('bellekteki kayıt geçersizse ana kayıt yazılır ama döner yedekler dönmez', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    y.degistir((k) => (k.ilerleme['d1-001'] = { yildiz: 3, cozuldu: true, deneme: 1 }));
    await y.hemenYaz();
    const yedeklerOnce = [...Array(YEDEK_SAYISI).keys()].map((i) => depo.veri.get(yedekAnahtari(i)));
    for (let i = 0; i < 4; i++) {
      y.degistir((k) => (k.ekonomi.isik = NaN));
      await y.hemenYaz();
    }
    expect([...Array(YEDEK_SAYISI).keys()].map((i) => depo.veri.get(yedekAnahtari(i)))).toEqual(yedeklerOnce);
    expect(JSON.parse(depo.veri.get(ANA_ANAHTAR)!).ekonomi.isik).toBeNull();
    // sonraki yüklemede ana kayıt onarılır, ilerleme kalır
    const y2 = new KayitYoneticisi(depo, { saat: SAAT });
    const s2 = await y2.yukle();
    expect(s2.onarilan).toEqual(['ekonomi.isik']);
    expect(y2.kayit.ilerleme['d1-001']!.yildiz).toBe(3);
  });
});

describe('kayitOnar / enYeniyeTasiOnararak', () => {
  it('geçerli kayda dokunmaz', () => {
    const k = ozgun();
    k.seriler.kusursuz.kademe = -2; // denetim alt sınır koymuyor: onarım da dokunmamalı
    k.ayarlar.yaziOlcek = 1.4;
    const once = structuredClone(k);
    expect(kayitOnar(k, SAAT())).toEqual([]);
    expect(k).toEqual(once);
  });

  it('bozuk girdileri tek tek düşürür ya da kıstırır, bilinmeyen alanları taşır', () => {
    const k = ozgun();
    k.ilerleme['d1-002'] = 'çöp';
    k.ilerleme['d1-003'] = 2; // K1 biçimi: düz yıldız
    k.ilerleme['d1-004'] = { yildiz: '2', cozuldu: 'evet', deneme: -1 };
    k.album.acilan = ['a', 5, 'b'];
    k.basarimlar.sayaclar = { iyi: 3, kotu: 'x' };
    k.gunluk = { '2026-12-01': { kolay: { sureMs: 1, hata: 0 }, zor: 'x' }, '2026-12-02': 4 };
    k.ayarlar = 'bozuk';
    k.gelecekAlan = { x: 1 };
    const { kayit, onarilan } = enYeniyeTasiOnararak(k, SAAT());
    expect(kayitDenetle(kayit)).toEqual([]);
    expect(kayit.ilerleme['d1-002']).toBeUndefined();
    expect(kayit.ilerleme['d1-003']).toEqual({ yildiz: 2, cozuldu: true, deneme: 1 });
    expect(kayit.ilerleme['d1-004']).toEqual({ yildiz: 2, cozuldu: true, deneme: 0 });
    expect(Object.keys(kayit.ilerleme)).toHaveLength(SEVIYE - 1);
    expect(kayit.album.acilan).toEqual(['a', 'b']);
    expect(kayit.basarimlar.sayaclar).toEqual({ iyi: 3 });
    expect(kayit.gunluk).toEqual({ '2026-12-01': { kolay: { sureMs: 1, hata: 0 } } });
    expect(kayit.ayarlar).toEqual(yeniKayit().ayarlar);
    expect((kayit as unknown as Record<string, unknown>).gelecekAlan).toEqual({ x: 1 });
    expect(kayit.ekonomi.isik).toBe(ISIK);
    expect(onarilan).toEqual(
      expect.arrayContaining(['ayarlar', 'ilerleme.d1-002', 'ilerleme.d1-003', 'ilerleme.d1-004', 'album.acilan', 'gunluk.2026-12-02']),
    );
    // katı yol (içe aktarma) hâlâ reddeder
    expect(() => enYeniyeTasi(k, SAAT())).toThrow();
    // girdiye dokunulmadı
    expect(k.ilerleme['d1-002']).toBe('çöp');
  });

  it('kök bozuksa onarmaz, atar', () => {
    expect(() => enYeniyeTasiOnararak([], SAAT())).toThrow();
    expect(() => enYeniyeTasiOnararak({ yok: 1 }, SAAT())).toThrow();
    expect(() => enYeniyeTasiOnararak({ surum: KAYIT_SURUM + 1 }, SAAT())).toThrow(/daha yeni/);
  });
});
