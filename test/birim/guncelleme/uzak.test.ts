import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ayarYukle,
  bugununGunlugu,
  etkinlikleriYukle,
  gunlukPaketYukle,
  type SonIyiDepo,
  type UzakOrtam,
} from '../../../oyun/src/guncelleme/uzak.ts';
import {
  REKLAM_SINIRLARI,
  aktifFestival,
  ayarDenetle,
  etkinliklerDenetle,
  gunlukDenetle,
  type UzakEtkinlikler,
} from '../../../oyun/src/guncelleme/uzakSema.ts';
import { seviyeDenetle } from '../../../bulmaca/uretec/denetim.ts';

const oku = (yol: string) => JSON.parse(readFileSync(new URL(yol, import.meta.url), 'utf8'));
const ayar = oku('../../../uzak/ayar.json');
const etkinlikler = oku('../../../uzak/etkinlikler.json');
const ekonomi = oku('../../../tasarim/ekonomi/ekonomi.json');
const ornekGunluk = oku('./ornek-gunluk.json');

function bellekDepo(): SonIyiDepo & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, oku: (a) => m.get(a) ?? null, yaz: (a, v) => void m.set(a, v) };
}

/** Ağ yanıtı: metin ya da null (çevrimdışı). */
function ortam(yanitlar: Record<string, string | null>, depo = bellekDepo()): UzakOrtam & { depo: ReturnType<typeof bellekDepo> } {
  return {
    depo,
    async cek(yol) {
      const y = yanitlar[yol];
      if (y === undefined || y === null) throw new Error('ağ yok');
      return y;
    },
  };
}

const kopya = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('depodaki uzak dosyalar', () => {
  it('ayar.json şemaya uyar ve reklam değerleri ekonomi.json ile aynı', () => {
    expect(ayarDenetle(ayar)).toEqual([]);
    const g = ekonomi.reklam.gecis;
    expect(ayar.reklam.gecis).toEqual({
      ilkSeviyeSayisi: g.ilkSeviyeSayisi,
      enAzSaniye: g.enAzSaniye,
      enAzSeviye: g.enAzSeviye,
      gundeEnFazla: g.gundeEnFazla,
    });
    expect(ayar.reklam.odullu.gundeEnFazla).toBe(ekonomi.reklam.odullu.gundeEnFazla);
    expect(ayar.reklam.odullu.seviyeSonuIkiKatGundeEnFazla).toBe(ekonomi.reklam.odullu.seviyeSonuIkiKatGundeEnFazla);
  });
  it('etkinlikler.json şemaya uyar; ödül yolu eşikleri ekonomi.json ile aynı', () => {
    expect(etkinliklerDenetle(etkinlikler)).toEqual([]);
    expect(etkinlikler.odulYoluEsikleri).toEqual(ekonomi.festival.adimlar.map((a: { esik: number }) => a.esik));
  });
  it('şartname 2.9 tabanları ekonomi.json varsayılanlarıyla uyumlu', () => {
    expect(ekonomi.reklam.gecis.ilkSeviyeSayisi).toBeGreaterThanOrEqual(REKLAM_SINIRLARI.gecis.ilkSeviyeSayisiEnAz);
    expect(ekonomi.reklam.gecis.enAzSaniye).toBeGreaterThanOrEqual(REKLAM_SINIRLARI.gecis.enAzSaniyeEnAz);
    expect(ekonomi.reklam.gecis.enAzSeviye).toBeGreaterThanOrEqual(REKLAM_SINIRLARI.gecis.enAzSeviyeEnAz);
  });
});

describe('ayar doğrulama', () => {
  it('reklam sıklığı tabanların altına inemez', () => {
    for (const [alan, deger] of [
      ['ilkSeviyeSayisi', 10],
      ['enAzSaniye', 60],
      ['enAzSeviye', 1],
      ['gundeEnFazla', 50],
    ] as const) {
      const a = kopya(ayar);
      a.reklam.gecis[alan] = deger;
      expect(ayarDenetle(a).join()).toContain(alan);
    }
  });
  it('eksik özellik anahtarı reddedilir', () => {
    const a = kopya(ayar);
    delete a.ozellikler.festival;
    expect(ayarDenetle(a)).toContain('ozellikler.festival true/false olmalı');
  });
});

describe('uzak yükleyici', () => {
  it('ağdan gelen geçerli dosyayı kullanır ve son iyi kopya olarak saklar', async () => {
    const o = ortam({ 'uzak/ayar.json': JSON.stringify(ayar) });
    const s = await ayarYukle(o);
    expect(s.kaynak).toBe('ag');
    expect(s.veri?.reklam.gecis.enAzSaniye).toBe(180);
    expect(o.depo.m.get('ayar')).toBe(JSON.stringify(ayar));
  });

  it('bilinmeyen alanlar atılır (yeni istemci anahtarı eski istemcide hiçbir şey açmaz)', async () => {
    const a = kopya(ayar);
    a.ozellikler.yepyeniOzellik = true;
    a.gizli = 1;
    const s = await ayarYukle(ortam({ 'uzak/ayar.json': JSON.stringify(a) }));
    expect(s.kaynak).toBe('ag');
    expect(s.veri && 'yepyeniOzellik' in s.veri.ozellikler).toBe(false);
    expect(s.veri && 'gizli' in s.veri).toBe(false);
  });

  it('bozuk JSON → son iyi kopya', async () => {
    const depo = bellekDepo();
    const iyi = kopya(ayar);
    iyi.reklam.gecis.enAzSaniye = 240;
    depo.yaz('ayar', JSON.stringify(iyi));
    const s = await ayarYukle(ortam({ 'uzak/ayar.json': '{"sema":1,' }, depo));
    expect(s.kaynak).toBe('sonIyi');
    expect(s.veri?.reklam.gecis.enAzSaniye).toBe(240);
    expect(s.sorunlar.join()).toContain('JSON okunamadı');
    expect(depo.m.get('ayar')).toBe(JSON.stringify(iyi)); // bozuk dosya son iyi kopyanın üstüne yazılmaz
  });

  it('eksik alan → son iyi kopya; o da yoksa gömülü varsayılan', async () => {
    const eksik = kopya(etkinlikler);
    delete eksik.ozel;
    const depo = bellekDepo();
    const s1 = await etkinlikleriYukle(ortam({ 'uzak/etkinlikler.json': JSON.stringify(eksik) }, depo));
    expect(s1.kaynak).toBe('gomulu');
    expect(s1.veri).toEqual(etkinlikler);
    expect(s1.sorunlar).toContain('ozel dizi olmalı');
    depo.yaz('etkinlikler', JSON.stringify({ ...etkinlikler, ozel: [] }));
    const s2 = await etkinlikleriYukle(ortam({ 'uzak/etkinlikler.json': JSON.stringify(eksik) }, depo));
    expect(s2.kaynak).toBe('sonIyi');
    expect(s2.veri?.ozel).toEqual([]);
  });

  it('çevrimdışı → son iyi kopya; depo bozuksa gömülü', async () => {
    const depo = bellekDepo();
    depo.yaz('ayar', JSON.stringify(ayar));
    expect((await ayarYukle(ortam({ 'uzak/ayar.json': null }, depo))).kaynak).toBe('sonIyi');
    depo.yaz('ayar', 'çöp');
    const s = await ayarYukle(ortam({ 'uzak/ayar.json': null }, depo));
    expect(s.kaynak).toBe('gomulu');
    expect(s.sorunlar.join()).toContain('son iyi kopya okunamadı');
  });

  it('depo hiç yoksa (gizli kip) yine çalışır', async () => {
    const s = await ayarYukle({ depo: null, cek: async () => JSON.stringify(ayar) });
    expect(s.kaynak).toBe('ag');
  });
});

describe('günlük bulmaca paketi', () => {
  it('örnek paket her seviyesiyle seviyeDenetle denetiminden geçer', () => {
    expect(gunlukDenetle(ornekGunluk, '2099-01')).toEqual([]);
  });

  it('geçersiz seviye → paket reddedilir, son iyi kopya kullanılır', async () => {
    const bozuk = kopya(ornekGunluk);
    const zor = bozuk.gunler['2099-01-01'].zor;
    zor.cozum = zor.cozum.replace('F', '.'); // çözüm artık eşleşmiyor
    const depo = bellekDepo();
    depo.yaz('gunluk:2099-01', JSON.stringify(ornekGunluk));
    const s = await gunlukPaketYukle('2099-01', ortam({ 'uzak/gunluk/2099-01.json': JSON.stringify(bozuk) }, depo));
    expect(s.kaynak).toBe('sonIyi');
    expect(s.sorunlar.some((m) => m.startsWith('2099-01-01/zor'))).toBe(true);
    expect(s.veri?.gunler['2099-01-01'].zor.cozum).toBe(ornekGunluk.gunler['2099-01-01'].zor.cozum);
  });

  it('yanlış boyut ve yanlış ay reddedilir', () => {
    const p = kopya(ornekGunluk);
    p.gunler['2099-01-01'].kolay = kopya(ornekGunluk.gunler['2099-01-01'].orta);
    expect(gunlukDenetle(p, '2099-01').join()).toContain('kolay: tahta 6×6 olmalı');
    expect(gunlukDenetle(ornekGunluk, '2099-02').join()).toContain('2099-02 bekleniyordu');
    const q = kopya(ornekGunluk);
    q.gunler['2099-02-01'] = q.gunler['2099-01-01'];
    expect(gunlukDenetle(q).join()).toContain('bu aya ait');
  });

  it('paket yoksa ve gömülü yedek yoksa null; gömülü yedek verilirse o kullanılır', async () => {
    const o = ortam({});
    expect(await bugununGunlugu(new Date('2099-01-01T12:00:00Z'), o)).toBeNull();
    const g = await bugununGunlugu(new Date('2099-01-01T23:59:59Z'), o, { gomulu: ornekGunluk });
    expect(g?.kaynak).toBe('gomulu');
    expect(g?.seviyeler.zor.g).toBe(10);
  });

  it('değişmemiş paket yeniden kanıtlanmaz (açılış hızı)', async () => {
    let sayac = 0;
    const sayan = (s: Parameters<typeof seviyeDenetle>[0]) => {
      sayac++;
      return seviyeDenetle(s);
    };
    const o = ortam({ 'uzak/gunluk/2099-01.json': JSON.stringify(ornekGunluk) });
    expect((await gunlukPaketYukle('2099-01', o, { seviyeDenetle: sayan })).kaynak).toBe('ag');
    expect(sayac).toBe(3);
    expect((await gunlukPaketYukle('2099-01', o, { seviyeDenetle: sayan })).kaynak).toBe('ag');
    expect(sayac).toBe(3);
  });
});

describe('festival takvimi', () => {
  const e = etkinlikler as UzakEtkinlikler;
  it('Cuma 00:00 UTC başlar, Pazartesi 00:00 UTC biter', () => {
    // 2026-12-04 Cuma
    expect(aktifFestival(e, new Date('2026-12-03T23:59:59Z'))).toBeNull();
    const f = aktifFestival(e, new Date('2026-12-04T00:00:00Z'));
    expect(f?.id).toBe('festival-2026-12-04');
    expect(f?.bitis.toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(aktifFestival(e, new Date('2026-12-06T23:59:59Z'))?.id).toBe('festival-2026-12-04');
    expect(aktifFestival(e, new Date('2026-12-07T00:00:00Z'))).toBeNull();
  });
  it('özel etkinlik haftalık festivalin önüne geçer', () => {
    expect(aktifFestival(e, new Date('2027-01-01T10:00:00Z'))).toMatchObject({ id: 'yilbasi-2026', tema: 'kar' });
  });
  it('festival kapatılabilir (null) ve hatalı tarih reddedilir', () => {
    expect(aktifFestival({ ...e, festival: null, ozel: [] }, new Date('2026-12-05T00:00:00Z'))).toBeNull();
    const b = kopya(etkinlikler);
    b.ozel[0].bitis = '2026-12-30T00:00:00Z';
    expect(etkinliklerDenetle(b).join()).toContain("bitis basla'dan sonra olmalı");
  });
});
