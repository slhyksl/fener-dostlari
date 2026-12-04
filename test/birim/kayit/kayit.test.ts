import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BellekDeposu, YerelDepo, depoSec } from '../../../oyun/src/kayit/depo.ts';
import { AYAR_ANAHTARI, ayarlarKaydet } from '../../../oyun/src/arayuz/ayarlar.ts';
import { ILERLEME_ANAHTARI, bosIlerleme, ilerlemeKaydet, yildizKaydet } from '../../../oyun/src/arayuz/ilerleme.ts';
import {
  GecisHatasi,
  V0_AYAR_ANAHTARI,
  V0_ILERLEME_ANAHTARI,
  enYeniyeTasi,
  v0Ayristir,
} from '../../../oyun/src/kayit/gecis.ts';
import { BASLANGIC, KAYIT_SURUM, kayitDenetle, yeniKayit } from '../../../oyun/src/kayit/sema.ts';
import { kayittanYedek, yedektenKayit } from '../../../oyun/src/kayit/yedek.ts';
import {
  ANA_ANAHTAR,
  BOZUK_ONEK,
  ICE_AKTARIM_ONCESI_ONEK,
  KayitYoneticisi,
  YEDEK_SAYISI,
  yedekAnahtari,
} from '../../../oyun/src/kayit/yonetici.ts';

const SAAT = () => new Date('2026-12-04T12:00:00.000Z');

/** Tohumlu rastgele (mulberry32). */
function rastgele(tohum: number) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class SahteStorage {
  m = new Map<string, string>();
  bozuk = false;
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.bozuk) throw new Error('QuotaExceededError');
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

afterEach(() => {
  vi.useRealTimers();
});

describe('şema', () => {
  it('yeni kayıt geçerli ve başlangıç değerleri ekonomi.json ile aynı', () => {
    const k = yeniKayit();
    expect(kayitDenetle(k)).toEqual([]);
    expect(k.surum).toBe(KAYIT_SURUM);
    expect(k.oyuncu.kimlik).toMatch(/^[0-9a-f-]{36}$/);
    expect(k.oyuncu.takmaAd).toBe('');
    const eko = JSON.parse(readFileSync('tasarim/ekonomi/ekonomi.json', 'utf8'));
    expect({ ...BASLANGIC }).toEqual(eko.baslangic);
  });

  it('iki yeni kaydın kimliği farklı', () => {
    expect(yeniKayit().oyuncu.kimlik).not.toBe(yeniKayit().oyuncu.kimlik);
  });

  it('eksik alanlar tamamlanır, bilinmeyen alanlar korunur', () => {
    const ham = {
      surum: 1,
      gelecekAlani: { a: [1, 2] },
      ayarlar: { ses: 0.1, yeniAyar: 'x' },
      ilerleme: { 'd1-001': { yildiz: 2, cozuldu: true, deneme: 4, notlar: 'kalsın' } },
    };
    const k = enYeniyeTasi(ham, SAAT()) as unknown as Record<string, any>;
    expect(k.gelecekAlani).toEqual({ a: [1, 2] });
    expect(k.ayarlar.yeniAyar).toBe('x');
    expect(k.ayarlar.ses).toBe(0.1);
    expect(k.ayarlar.muzik).toBe(0.6);
    expect(k.ilerleme['d1-001'].notlar).toBe('kalsın');
    expect(k.ekonomi.isik).toBe(BASLANGIC.isik);
    expect(ham).not.toHaveProperty('ekonomi'); // girdiye dokunulmaz
  });

  it('yanlış türde alan doğrulamayı düşürür', () => {
    expect(() => enYeniyeTasi({ surum: 1, ilerleme: 'bozuk' })).toThrow(GecisHatasi);
    expect(() => enYeniyeTasi({ surum: 1, ilerleme: { a: { yildiz: 5, cozuldu: true, deneme: 1 } } })).toThrow(GecisHatasi);
    expect(() => enYeniyeTasi({ surum: 99 })).toThrow(/daha yeni/);
    expect(() => enYeniyeTasi({ yok: 1 })).toThrow(GecisHatasi);
  });
});

describe('V0 → V1 geçişi', () => {
  it('anahtarlar arayüzün K1 geçici depolamasıyla aynı', () => {
    expect(V0_ILERLEME_ANAHTARI).toBe(ILERLEME_ANAHTARI);
    expect(V0_AYAR_ANAHTARI).toBe(AYAR_ANAHTARI);
  });

  it('K1 biçimi (ilerleme + ayarlar) taşınır', () => {
    // arayüzün kendi yazıcısıyla üretilen gerçek metin
    const d = new SahteStorage();
    ilerlemeKaydet(d, { ...yildizKaydet(yildizKaydet(bosIlerleme(), 'd1-001', 3), 'd1-002', 1), son: 'd1-003' });
    ayarlarKaydet(d, { surum: 1, hareketAzalt: true, solEl: true, yaziOlcek: 1.25 });
    const v0 = v0Ayristir(d.getItem(ILERLEME_ANAHTARI), d.getItem(AYAR_ANAHTARI))!;
    const k = enYeniyeTasi(v0, SAAT());
    expect(k.surum).toBe(KAYIT_SURUM);
    expect(k.ilerleme['d1-001']).toEqual({ yildiz: 3, cozuldu: true, deneme: 1 });
    expect(k.ilerleme['d1-002']).toEqual({ yildiz: 1, cozuldu: true, deneme: 1 });
    expect(Object.keys(k.ilerleme)).toHaveLength(2);
    expect(k.sonSeviye).toBe('d1-003');
    expect(k.ayarlar).toMatchObject({ hareketAzalt: true, solEl: true, yaziOlcek: 1.25 });
    expect(kayitDenetle(k)).toEqual([]);
  });

  it('yalnızca ayar ya da yalnızca ilerleme varsa da taşınır; aralık dışı yazı ölçeği kırpılır', () => {
    expect(enYeniyeTasi(v0Ayristir(null, '{"yaziOlcek":9}')!, SAAT()).ayarlar.yaziOlcek).toBe(1.4);
    expect(v0Ayristir(null, null)).toBeNull();
    expect(v0Ayristir('bozuk{', null)).toBeNull();
  });

  it('hoşgörülü biçimler: düz harita, dizi', () => {
    expect(v0Ayristir('{"d1-001":2,"d1-002":"3"}')!.seviyeler).toEqual({
      'd1-001': { yildiz: 2, cozuldu: true, deneme: 1 },
      'd1-002': { yildiz: 3, cozuldu: true, deneme: 1 },
    });
    expect(Object.keys(v0Ayristir('[{"id":"d1-004","yildiz":1}]')!.seviyeler)).toEqual(['d1-004']);
  });

  it('hiçbir geçiş ilerlemeyi silmez: rastgele dolu V0 kayıtlarında bütün yıldızlar korunur', () => {
    for (let tohum = 1; tohum <= 200; tohum++) {
      const r = rastgele(tohum);
      const seviyeler: Record<string, unknown> = {};
      const beklenen: Record<string, number> = {};
      const n = 1 + Math.floor(r() * 120);
      for (let i = 0; i < n; i++) {
        const id = `d${1 + Math.floor(r() * 8)}-${String(1 + Math.floor(r() * 75)).padStart(3, '0')}`;
        const y = Math.floor(r() * 4);
        beklenen[id] = y;
        const bicim = Math.floor(r() * 3);
        seviyeler[id] = bicim === 0 ? y : bicim === 1 ? { yildiz: y } : { yildiz: y, cozuldu: y > 0 || r() < 0.5, deneme: Math.floor(r() * 9) };
      }
      const metin = r() < 0.5 ? JSON.stringify({ surum: 1, seviyeler, son: null }) : JSON.stringify(seviyeler);
      const k = enYeniyeTasi(v0Ayristir(metin)!, SAAT());
      expect(kayitDenetle(k)).toEqual([]);
      for (const [id, y] of Object.entries(beklenen)) {
        expect(k.ilerleme[id]?.yildiz, `tohum ${tohum} ${id}`).toBe(y);
        if (y > 0) expect(k.ilerleme[id]!.cozuldu).toBe(true);
      }
    }
  });

  it('yönetici ana kayıt yoksa V0 ilerlemesini alır ve hemen yazar', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT, v0Oku: () => ({ ilerleme: '{"surum":1,"seviyeler":{"d1-001":{"yildiz":2}},"son":"d1-002"}', ayarlar: '{"surum":1,"solEl":true,"yaziOlcek":1.2}' }) });
    const s = await y.yukle();
    expect(s.kaynak).toBe('v0');
    expect(y.kayit.ilerleme['d1-001']!.yildiz).toBe(2);
    expect(y.kayit.sonSeviye).toBe('d1-002');
    expect(y.kayit.ayarlar.solEl).toBe(true);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ilerleme['d1-001'].yildiz).toBe(2);
    // ikinci açılışta V0 yeniden okunmaz, ana kayıt kullanılır
    const y2 = new KayitYoneticisi(depo, { saat: SAAT, v0Oku: () => ({ ilerleme: '{"d1-001":0}', ayarlar: null }) });
    expect((await y2.yukle()).kaynak).toBe('ana');
    expect(y2.kayit.ilerleme['d1-001']!.yildiz).toBe(2);
  });
});

describe('yükleme ve kurtarma', () => {
  it('boş depoda yeni kayıt oluşturur', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    expect((await y.yukle()).kaynak).toBe('yeni');
    expect(await depo.oku(ANA_ANAHTAR)).not.toBeNull();
  });

  it('bilinmeyen alanlar yükle → değiştir → yaz döngüsünde korunur', async () => {
    const depo = new BellekDeposu();
    const k = yeniKayit(SAAT()) as unknown as Record<string, any>;
    k.gelecekAlani = { sezon: 3 };
    k.ayarlar.gelecekAyari = true;
    await depo.yaz([[ANA_ANAHTAR, JSON.stringify(k)]]);
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    expect((await y.yukle()).kaynak).toBe('ana');
    y.degistir((x) => (x.ekonomi.isik = 5));
    await y.hemenYaz();
    const yazilan = JSON.parse((await depo.oku(ANA_ANAHTAR))!);
    expect(yazilan.gelecekAlani).toEqual({ sezon: 3 });
    expect(yazilan.ayarlar.gelecekAyari).toBe(true);
    expect(yazilan.oyuncu.kimlik).toBe(k.oyuncu.kimlik);
  });

  it('ana anahtardaki eski sürüm geçirilir ve yeni sürümle yazılır', async () => {
    const depo = new BellekDeposu();
    await depo.yaz([[ANA_ANAHTAR, '{"surum":0,"seviyeler":{"d1-005":{"yildiz":2}}}']]);
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s).toMatchObject({ kaynak: 'ana', oncekiSurum: 0 });
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!)).toMatchObject({ surum: KAYIT_SURUM, ilerleme: { 'd1-005': { yildiz: 2 } } });
  });

  it('döner yedek: her yazımda sıradaki yuva, en fazla 3', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    for (let i = 0; i < 7; i++) {
      y.degistir((k) => (k.ekonomi.isik = 100 + i));
      await y.hemenYaz();
    }
    const yedekler = (await depo.anahtarlar()).filter((a) => a.startsWith('kayit.yedek.'));
    expect(yedekler.length).toBe(YEDEK_SAYISI);
    const isiklar = await Promise.all(
      [...Array(YEDEK_SAYISI).keys()].map(async (i) => JSON.parse((await depo.oku(yedekAnahtari(i)))!).ekonomi.isik),
    );
    expect(isiklar.sort()).toEqual([104, 105, 106]);
  });

  it('bozuk JSON: bozuk veri saklanır, en yeni geçerli yedeğe dönülür', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    for (const isik of [10, 20, 30]) {
      y.degistir((k) => {
        k.ekonomi.isik = isik;
        k.ilerleme['d1-001'] = { yildiz: 3, cozuldu: true, deneme: 1 };
      });
      await y.hemenYaz();
    }
    // en yeni yedeği de boz: bir öncekine dönmeli
    const sayac = y.kayit.yazimSayaci;
    await depo.yaz([
      [ANA_ANAHTAR, '{"surum":1,"ilerl'],
      [yedekAnahtari(sayac % YEDEK_SAYISI), 'çöp'],
    ]);
    const y2 = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y2.yukle();
    expect(s.kaynak).toBe('yedek');
    expect(y2.kayit.ekonomi.isik).toBe(20);
    expect(y2.kayit.ilerleme['d1-001']!.yildiz).toBe(3);
    expect(s.bozukAnahtar).toMatch(new RegExp(`^${BOZUK_ONEK}`));
    expect(await depo.oku(s.bozukAnahtar!)).toBe('{"surum":1,"ilerl');
    // kurtarılan kayıt ana kayda yazıldı
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(20);
  });

  it('doğrulama başarısızsa alan düzeyinde onarır; özgün bozuk veri silinmez', async () => {
    const depo = new BellekDeposu();
    await depo.yaz([[ANA_ANAHTAR, '{"surum":1,"ekonomi":{"isik":"çok"}}']]);
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s.kaynak).toBe('ana');
    expect(s.onarilan).toEqual(['ekonomi.isik']);
    expect(y.kayit.ekonomi.isik).toBe(BASLANGIC.isik);
    expect(await depo.oku(s.bozukAnahtar!)).toBe('{"surum":1,"ekonomi":{"isik":"çok"}}');
    // aynı zamanda ikinci bozukluk üzerine yazmaz
    await depo.yaz([[ANA_ANAHTAR, 'x']]);
    const s2 = await new KayitYoneticisi(depo, { saat: SAAT }).yukle();
    expect(s2.bozukAnahtar).not.toBe(s.bozukAnahtar);
    expect(await depo.oku(s.bozukAnahtar!)).toBe('{"surum":1,"ekonomi":{"isik":"çok"}}');
  });

  it('daha yeni sürümden kayıt üzerine yazılmaz: diske hiçbir yazım yok, salt okunur kip', async () => {
    const depo = new BellekDeposu();
    const ileri = '{"surum":7,"yazimSayaci":9,"ilerleme":{"d1-001":{"yildiz":3,"cozuldu":true,"deneme":1}},"yeniAlan":1}';
    await depo.yaz([
      [ANA_ANAHTAR, ileri],
      [yedekAnahtari(0), ileri],
    ]);
    const once = new Map(depo.veri);
    const yaz = vi.spyOn(depo, 'yaz');
    const y = new KayitYoneticisi(depo, { saat: SAAT, eskiGelirOku: () => ({ sahipOlunan: ['reklamsiz'] }) });
    const s = await y.yukle();
    expect(s).toMatchObject({ saltOkunur: true, kayitSurumu: 7, bozukAnahtar: null });
    expect(y.saltOkunur).toBe(true);
    // ilerleme bellekte görünür
    expect(y.kayit.ilerleme['d1-001']!.yildiz).toBe(3);
    for (let i = 0; i < 4; i++) {
      y.degistir((k) => (k.ekonomi.isik += 1));
      await y.hemenYaz();
    }
    await expect(y.yedekIceAktar(y.yedekDisaAktar())).rejects.toMatchObject({ kod: 'surum' });
    expect(yaz).not.toHaveBeenCalled();
    expect(depo.veri).toEqual(once);
    // dışa aktarma diskteki özgün (yeni sürümlü) kaydı taşır
    expect(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(y.yedekDisaAktar()), (c) => c.charCodeAt(0)))).kayit).toEqual(
      JSON.parse(ileri),
    );
  });

  it('yazım hatası oyunu durdurmaz, sonra yeniden dener', async () => {
    vi.useFakeTimers();
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    depo.yazimBozuk = true;
    y.degistir((k) => (k.ekonomi.isik = 77));
    await y.hemenYaz();
    expect(y.sonHata).not.toBeNull();
    expect(y.bekleyenVar).toBe(true);
    depo.yazimBozuk = false;
    await vi.advanceTimersByTimeAsync(1000);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(77);
    expect(y.sonHata).toBeNull();
  });
});

describe('birleştirilmiş yazım', () => {
  it('değişiklikler birleştirilir, saniyede en fazla bir yazım', async () => {
    vi.useFakeTimers();
    const depo = new BellekDeposu();
    const yaz = vi.spyOn(depo, 'yaz');
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    yaz.mockClear();
    for (let i = 0; i < 50; i++) y.degistir((k) => (k.ekonomi.isik = i));
    await vi.advanceTimersByTimeAsync(999);
    expect(yaz).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(yaz).toHaveBeenCalledTimes(1);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(49);
    await vi.advanceTimersByTimeAsync(5000);
    expect(yaz).toHaveBeenCalledTimes(1); // değişiklik yoksa yazım yok
  });

  it('sayfa gizlenince ve pagehide olayında hemen yazar', async () => {
    vi.useFakeTimers();
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    const belge = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    const pencere = new EventTarget();
    const coz = y.sayfaGizlenincekiYaziyaBagla(belge, pencere);

    y.degistir((k) => (k.ekonomi.isik = 1));
    belge.dispatchEvent(new Event('visibilitychange')); // görünürken yazmaz
    await vi.advanceTimersByTimeAsync(0);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(BASLANGIC.isik);
    belge.visibilityState = 'hidden';
    belge.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(1);

    y.degistir((k) => (k.ekonomi.isik = 2));
    pencere.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(2);

    coz();
    y.degistir((k) => (k.ekonomi.isik = 3));
    pencere.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).ekonomi.isik).toBe(2);
  });
});

describe('yedek dışa/içe aktarma', () => {
  it('gidiş-dönüş: Türkçe karakterli takma ad ve bilinmeyen alanlar dahil', () => {
    const k = yeniKayit(SAAT());
    k.oyuncu.takmaAd = 'Işıl Çağrı 🌟';
    k.ilerleme['d2-010'] = { yildiz: 2, cozuldu: true, deneme: 3 };
    (k as unknown as Record<string, unknown>).gelecek = { x: 1 };
    const metin = kayittanYedek(k, SAAT());
    expect(metin).toMatch(/^[A-Za-z0-9+/=]+$/);
    const zarf = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(metin), (c) => c.charCodeAt(0))));
    expect(zarf.surum).toBe(KAYIT_SURUM);
    expect(yedektenKayit(metin, SAAT())).toEqual(k);
  });

  it('bozuk ya da yabancı yedek reddedilir', () => {
    expect(() => yedektenKayit('!!!')).toThrow(GecisHatasi);
    expect(() => yedektenKayit(btoa('{"tur":"baska"}'))).toThrow(GecisHatasi);
    try {
      yedektenKayit(btoa(JSON.stringify({ tur: 'fener-dostlari-yedek', kayit: { surum: 1, ilerleme: 5 } })));
      expect.unreachable();
    } catch (e) {
      expect((e as GecisHatasi).kod).toBe('dogrulama');
    }
  });

  it('eski sürümlü yedek içe aktarılırken geçirilir', () => {
    const metin = btoa(JSON.stringify({ tur: 'fener-dostlari-yedek', surum: 0, kayit: { surum: 0, seviyeler: { 'd1-003': { yildiz: 3 } } } }));
    expect(yedektenKayit(metin, SAAT()).ilerleme['d1-003']!.yildiz).toBe(3);
  });

  it('yönetici: içe aktarma kaydı değiştirir, öncekini saklar; geçersizde dokunmaz', async () => {
    const depo = new BellekDeposu();
    const a = new KayitYoneticisi(depo, { saat: SAAT });
    await a.yukle();
    a.degistir((k) => (k.ilerleme['d1-001'] = { yildiz: 1, cozuldu: true, deneme: 1 }));
    await a.hemenYaz();

    const baska = yeniKayit(SAAT());
    baska.ilerleme['d3-050'] = { yildiz: 3, cozuldu: true, deneme: 2 };
    await a.yedekIceAktar(kayittanYedek(baska));
    expect(a.kayit.ilerleme['d3-050']!.yildiz).toBe(3);
    const onceki = (await depo.anahtarlar()).find((x) => x.startsWith(ICE_AKTARIM_ONCESI_ONEK))!;
    expect(JSON.parse((await depo.oku(onceki))!).ilerleme['d1-001'].yildiz).toBe(1);

    const b = new KayitYoneticisi(depo, { saat: SAAT });
    await b.yukle();
    expect(b.kayit.ilerleme['d3-050']!.yildiz).toBe(3);
    await expect(b.yedekIceAktar('çöp')).rejects.toBeInstanceOf(GecisHatasi);
    expect(b.kayit.ilerleme['d3-050']!.yildiz).toBe(3);
    expect(yedektenKayit(b.yedekDisaAktar(), SAAT())).toEqual(b.kayit);
  });
});

describe('depo seçimi', () => {
  it('IndexedDB açılamazsa localStorage, o da yoksa bellek', async () => {
    const bozukIdb = { open: () => { throw new Error('gizli pencere'); } } as unknown as IDBFactory;
    const yerel = new SahteStorage();
    expect((await depoSec({ indexedDB: bozukIdb, localStorage: yerel })).tur).toBe('yerel');
    yerel.bozuk = true;
    expect((await depoSec({ indexedDB: bozukIdb, localStorage: yerel })).tur).toBe('bellek');
    expect((await depoSec({})).tur).toBe('bellek');
  });

  it('YerelDepo önekli anahtarla yazar ve okur, V0 anahtarlarına dokunmaz', async () => {
    const s = new SahteStorage();
    s.setItem('fener-dostlari.ilerleme', '{"d1-001":3}');
    const d = new YerelDepo(s);
    await d.yaz([['kayit', 'a']]);
    expect(await d.oku('kayit')).toBe('a');
    expect(await d.anahtarlar()).toEqual(['kayit']);
    expect(s.getItem('fener-dostlari.ilerleme')).toBe('{"d1-001":3}');
  });
});
