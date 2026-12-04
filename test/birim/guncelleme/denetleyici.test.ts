import { describe, expect, it } from 'vitest';
import {
  SW_BEKLEMEYI_ATLA,
  guncellemeBaslat,
  type GuncellemeOlayi,
  type SwKabi,
  type SwKaydi,
} from '../../../oyun/src/guncelleme/denetleyici.ts';
import { sahteSaat } from './sahteSaat.ts';

const yeni = { surum: '0.3.0', tarih: '2026-12-05', yenilikler: { tr: ['x'], en: ['x'] } };
const ayni = { ...yeni, surum: '0.2.0' };

/** Söz zincirlerini boşalt. */
const bosalt = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

function sahteSw(baslangicta: { controller: boolean; waiting: boolean }) {
  const iletiler: unknown[] = [];
  const dinleyiciler: Record<string, (() => void)[]> = {};
  const bekleyen = { postMessage: (m: unknown) => iletiler.push(m) };
  let kurulanDinleyici: (() => void) | null = null;
  const kurulan = {
    state: 'installing',
    addEventListener: (_t: 'statechange', f: () => void) => {
      kurulanDinleyici = f;
    },
  };
  const kayit: SwKaydi & { waiting: typeof bekleyen | null; installing: typeof kurulan | null } = {
    waiting: baslangicta.waiting ? bekleyen : null,
    installing: null,
    async update() {
      // Sunucuda yeni sw.js var: kurulum başlar, biter, bekler.
      kayit.installing = kurulan;
      for (const f of dinleyiciler.updatefound ?? []) f();
      kurulan.state = 'installed';
      kayit.waiting = bekleyen;
      kurulanDinleyici?.();
    },
    addEventListener(t: 'updatefound', f: () => void) {
      (dinleyiciler[t] ??= []).push(f);
    },
  };
  const kapDinleyici: (() => void)[] = [];
  const kap: SwKabi & { controller: unknown } = {
    controller: baslangicta.controller ? {} : null,
    register: async () => kayit,
    addEventListener: (_t: 'controllerchange', f: () => void) => kapDinleyici.push(f),
  };
  return { kap, kayit, iletiler, controllerDegisti: () => kapDinleyici.forEach((f) => f()) };
}

function kur(o: {
  uzak: unknown | (() => Promise<unknown>);
  sw: ReturnType<typeof sahteSw> | null;
  guvenli: () => boolean;
  hemenYaz?: () => Promise<void>;
}) {
  const saat = sahteSaat();
  const olaylar: GuncellemeOlayi[] = [];
  const sira: string[] = [];
  let yenilemeSayisi = 0;
  const oturum = new Map<string, string>();
  const d = guncellemeBaslat({
    yerelSurum: '0.2.0',
    guvenliMi: o.guvenli,
    hemenYaz:
      o.hemenYaz ??
      (async () => {
        sira.push('yaz');
      }),
    olay: (x) => olaylar.push(x),
    guvenliAnAraligiMs: 1000,
    ortam: {
      surumCek: typeof o.uzak === 'function' ? (o.uzak as () => Promise<unknown>) : async () => o.uzak,
      sw: o.sw?.kap ?? null,
      yenile: () => {
        yenilemeSayisi++;
        sira.push('yenile');
      },
      zamanlayici: saat.z,
      oturum: { al: (a) => oturum.get(a) ?? null, koy: (a, v) => void oturum.set(a, v) },
    },
  });
  return { d, saat, olaylar, sira, yenilemeSayisi: () => yenilemeSayisi };
}

describe('güncelleme denetleyicisi', () => {
  it('aynı sürümde hiçbir şey yapmaz', async () => {
    const sw = sahteSw({ controller: true, waiting: false });
    const k = kur({ uzak: ayni, sw, guvenli: () => true });
    await bosalt();
    expect(k.olaylar).toEqual([]);
    expect(k.yenilemeSayisi()).toBe(0);
    k.d.durdur();
  });

  it('yeni sürüm: SW günceller, güvenli anı bekler, önce kaydı yazar sonra yeniler', async () => {
    const sw = sahteSw({ controller: true, waiting: false });
    let seviyeOrtasi = true;
    const k = kur({ uzak: yeni, sw, guvenli: () => !seviyeOrtasi });
    await bosalt();
    expect(k.olaylar.map((o) => o.tur)).toEqual(['yeniSurum', 'hazir']);
    expect(k.d.bekliyor).toBe(true);
    k.saat.ilerle(30_000);
    await bosalt();
    expect(k.sira).toEqual([]); // seviye ortasında kayıt bile yazılmaz, yenileme yok
    seviyeOrtasi = false;
    k.d.guvenliAnBildir();
    await bosalt();
    expect(k.sira).toEqual(['yaz']);
    expect(sw.iletiler).toEqual([{ tur: SW_BEKLEMEYI_ATLA }]);
    sw.controllerDegisti();
    expect(k.sira).toEqual(['yaz', 'yenile']);
    k.d.durdur();
  });

  it('kayıt yazılamazsa yenilemez', async () => {
    const sw = sahteSw({ controller: true, waiting: true });
    const k = kur({
      uzak: yeni,
      sw,
      guvenli: () => true,
      hemenYaz: async () => {
        throw new Error('disk dolu');
      },
    });
    await bosalt();
    k.saat.ilerle(10_000);
    expect(k.yenilemeSayisi()).toBe(0);
    expect(sw.iletiler).toEqual([]);
    expect(k.olaylar.some((o) => o.tur === 'hata' && o.nerede === 'hemenYaz')).toBe(true);
    k.d.durdur();
  });

  it('çevrimdışıyken sessizce bekler, 10 dakika sonra yeniden dener', async () => {
    const sw = sahteSw({ controller: true, waiting: false });
    let cevrimici = false;
    let cagri = 0;
    const k = kur({
      uzak: async () => {
        cagri++;
        if (!cevrimici) throw new Error('ağ yok');
        return yeni;
      },
      sw,
      guvenli: () => true,
    });
    await bosalt();
    expect(cagri).toBe(1);
    expect(k.yenilemeSayisi()).toBe(0);
    cevrimici = true;
    k.saat.ilerle(10 * 60 * 1000);
    await bosalt();
    expect(cagri).toBe(2);
    expect(sw.iletiler.length).toBe(1);
    k.d.durdur();
  });

  it('bozuk surum.json yenileme tetiklemez', async () => {
    const k = kur({ uzak: { surum: '9.9.9' }, sw: null, guvenli: () => true });
    await bosalt();
    expect(k.yenilemeSayisi()).toBe(0);
    expect(k.olaylar[0]).toMatchObject({ tur: 'hata', nerede: 'surum.json' });
    k.d.durdur();
  });

  it('SW yoksa güvenli anda düz yenileme, aynı hedefe oturumda bir kez', async () => {
    const k = kur({ uzak: yeni, sw: null, guvenli: () => true });
    await bosalt();
    expect(k.sira).toEqual(['yaz', 'yenile']);
    await k.d.simdiDenetle();
    await bosalt();
    expect(k.yenilemeSayisi()).toBe(1);
    k.d.durdur();
  });

  it('ilk kurulumda bekleyen SW için yenileme yapılmaz', async () => {
    const sw = sahteSw({ controller: false, waiting: true });
    const k = kur({ uzak: ayni, sw, guvenli: () => true });
    await bosalt();
    expect(k.yenilemeSayisi()).toBe(0);
    expect(sw.iletiler).toEqual([]);
    k.d.durdur();
  });
});
