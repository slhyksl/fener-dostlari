import { describe, it, expect } from 'vitest';
import { ParcacikHavuzu, parcacikSayisi, tohumluRastgele, PARCACIK_BUTCESI } from '../../../oyun/src/efekt/parcacik.ts';
import { Kutlama, kutlamaPlani, KUTLAMA_MS, type KutlamaTahtasi } from '../../../oyun/src/efekt/kutlama.ts';
import { dusukGucMu } from '../../../oyun/src/efekt/cihaz.ts';
import type { KareZamanlayici } from '../../../oyun/src/tahta/dongu.ts';

describe('parçacık sayısı', () => {
  it('düşük güçte yarıya iner, hareket azaltmada en fazla 6, bütçe 60', () => {
    expect(parcacikSayisi(36)).toBe(36);
    expect(parcacikSayisi(36, { dusukGuc: true })).toBe(18);
    expect(parcacikSayisi(36, { hareketAzalt: true })).toBe(6);
    expect(parcacikSayisi(10, { hareketAzalt: true })).toBe(3);
    expect(parcacikSayisi(500)).toBe(PARCACIK_BUTCESI);
  });
  it('düşük güç algılama', () => {
    expect(dusukGucMu({ hardwareConcurrency: 4 })).toBe(true);
    expect(dusukGucMu({ hardwareConcurrency: 8, deviceMemory: 2 })).toBe(true);
    expect(dusukGucMu({ hardwareConcurrency: 8, deviceMemory: 8 })).toBe(false);
    expect(dusukGucMu({})).toBe(false);
  });
});

describe('parçacık havuzu', () => {
  it('sabit kapasite: fazladan doğuş en eskisinin yerine yazar', () => {
    const h = new ParcacikHavuzu(4);
    const r = tohumluRastgele(3);
    for (let i = 0; i < 10; i++) h.dogur(0, 0, 0, 40, r);
    expect(h.guncelle(10)).toBe(4);
    expect(h.kapasite).toBe(4);
  });
  it('yükselir, 0→1 doğar, ömrü bitince söner', () => {
    const h = new ParcacikHavuzu(1);
    h.dogur(100, 200, 0, 40, tohumluRastgele(5));
    const a = h.durum(0, 0)!;
    expect(a.a).toBe(0);
    const b = h.durum(0, 700)!;
    expect(b.y).toBeLessThan(200);
    expect(b.a).toBeGreaterThan(0.5);
    expect(h.guncelle(2300)).toBe(0);
    expect(h.durum(0, 2300)).toBeNull();
  });
  it('tohumlu rastgele belirlenimci', () => {
    const a = tohumluRastgele(42);
    const b = tohumluRastgele(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('kutlama', () => {
  it('plan: dostlar 600–1600 ms arasında sırayla zıplar, böcekler 400 ms sonra, toplam 2,4 sn', () => {
    const p = kutlamaPlani(8, 36);
    expect(p.bitis).toBe(KUTLAMA_MS);
    expect(p.ziplamalar[0]).toBe(600);
    expect(Math.max(...p.ziplamalar)).toBeLessThanOrEqual(1600);
    for (let i = 1; i < p.ziplamalar.length; i++) expect(p.ziplamalar[i]!).toBeGreaterThan(p.ziplamalar[i - 1]!);
    expect(Math.min(...p.bocekler)).toBeGreaterThanOrEqual(400);
    expect(Math.max(...p.bocekler)).toBeLessThan(1100);
  });

  function sahte() {
    const kayit: string[] = [];
    const tahta: KutlamaTahtasi = {
      dalgaBaslat: (m) => kayit.push(`dalga ${m}`),
      ziplat: (h, bas) => kayit.push(`zipla ${h}@${bas}`),
      parcaHucreleri: () => [0, 4, 2],
      hucreMerkezi: (h) => ({ x: (h % 5) * 50, y: Math.floor(h / 5) * 50, kare: 46 }),
      model: { n: 25, tur: new Int8Array(25) },
    };
    let saat = 1000;
    const kuyruk: ((t: number) => void)[] = [];
    const z: KareZamanlayici = { iste: (f) => kuyruk.push(f), iptal: () => {} };
    let bitti = 0;
    const k = new Kutlama({
      tahta,
      tahtaKutusu: () => ({ left: 0, top: 0 }),
      sonHucre: 4,
      renk: { cekirdek: '#fff', hale: '#ff0' },
      hareketAzalt: false,
      dusukGuc: false,
      bitti: () => bitti++,
      kareZamanlayici: z,
      saat: () => saat,
    });
    return {
      k,
      kayit,
      bitti: () => bitti,
      ilerle(ms: number) {
        saat += ms;
        const l = kuyruk.splice(0);
        for (const f of l) f(saat);
      },
    };
  }

  it('dalga son fenerden başlar, dostlar ona yakınlık sırasıyla zıplar, 2,4 sn sonra biter', () => {
    const s = sahte();
    s.k.baslat();
    expect(s.kayit[0]).toBe('dalga 4');
    expect(s.kayit.slice(1).map((x) => x.split('@')[0])).toEqual(['zipla 4', 'zipla 2', 'zipla 0']);
    for (let i = 0; i < 200 && s.bitti() === 0; i++) s.ilerle(16);
    expect(s.bitti()).toBe(1);
    expect(s.k.suruyor).toBe(false);
  });

  it('0,8 sn’den önce atlanamaz, sonra atlanır', () => {
    const s = sahte();
    s.k.baslat();
    s.ilerle(500);
    expect(s.k.atla()).toBe(false);
    s.ilerle(400);
    expect(s.k.atla()).toBe(true);
    expect(s.bitti()).toBe(1);
    expect(s.k.atla()).toBe(false);
  });
});
