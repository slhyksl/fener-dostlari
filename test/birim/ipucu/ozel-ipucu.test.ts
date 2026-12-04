// Kurala özgü ipucu cümleleri (Ajan 12, K2): Ajan 10'un `Adim.ozel` gerekçeleri ipucuna nasıl çevriliyor.
// Her tür için elle kurulmuş küçük bir tahtada çözücünün gerçek gerekçesi (ozelGerekceler / teknikAdimi)
// kullanılır; ek olarak D3–D8'in ilk seviyelerinde oyuncunun gördüğü ipucu denetlenir.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { adimdanIpucu, ipucuVer, IPUCU_ANAHTARLARI, type Ipucu } from '../../../bulmaca/ipucu/ipucu.ts';
import { teknikAdimi, type Adim, type Gerekce } from '../../../bulmaca/cozucu/insan.ts';
import { OZEL_GEREKCE_TURLERI, ozelGerekceler } from '../../../bulmaca/cozucu/ozel.ts';
import { secenekBul, type KisitModeli } from '../../../bulmaca/kisit.ts';
import { cozumuAyristir, type ParcaTuru, type Seviye } from '../../../bulmaca/model.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';
import { modelKur } from '../bulmaca/yardimci.ts';

type Ek = { mumlar?: boolean; renkli?: boolean };

function ref(km: KisitModeli, hucre: number, tur: ParcaTuru) {
  return { secenek: secenekBul(km, hucre, tur), hucre, tur };
}

/** Elle kurulan adıma çözücünün kurala özgü gerekçelerini ekleyip ipucuna çevirir. */
function ipucu(tahta: string[], ek: Ek, a: (km: KisitModeli) => Omit<Adim, 'ozel'>): Ipucu {
  const km = modelKur(tahta, ek);
  const adim: Adim = a(km);
  adim.ozel = ozelGerekceler(km, adim);
  return adimdanIpucu(adim);
}

const t2 = (km: KisitModeli, bas: number, tur: ParcaTuru, hedef: number): Omit<Adim, 'ozel'> => ({
  teknik: 'T2',
  acilan: [ref(km, bas, tur)],
  kapanan: [],
  gerekce: { tur: 'tek-isik', hucre: hedef } as Gerekce,
});

function seviye(d: number, no = 1): Seviye {
  const j = JSON.parse(readFileSync(new URL(`../../../tasarim/seviyeler/dunya-${d}.json`, import.meta.url), 'utf8')) as { seviyeler: Seviye[] };
  return j.seviyeler[no - 1]!;
}

/** Seviyede ipuçlarını art arda uygular; kurala özgü (anahtar ya da ek) ilk ipucunu döndürür. */
function ilkOzelIpucu(s: Seviye): Ipucu | null {
  const acik: { hucre: number; tur: ParcaTuru }[] = [];
  for (let i = 0; i < s.g * s.y; i++) {
    const ip = ipucuVer(s, acik);
    if (ip.ozel) return ip;
    if (ip.tur !== 'koy') return null;
    ip.hucreler.forEach((h, j) => acik.push({ hucre: h, tur: ip.parcalar![j]! }));
  }
  return null;
}

describe('kurala özgü gerekçe → ipucu cümlesi (elle kurulmuş tahtalar)', () => {
  it('su-aydinlanmali: T2 hedef su ise ana cümle su cümlesi olur', () => {
    const ip = ipucuVer({ g: 2, y: 1, tahta: ['~.'] }, []);
    expect(ip.tur).toBe('koy');
    expect(ip.hucreler).toEqual([1]);
    expect(ip.anahtar).toBe('ipucu.ozel.suAydinlanmali');
    expect(ip.ozel).toBe('su-aydinlanmali');
    expect(ip.vurgula).toContain(0);
  });

  it('su-ustunden: ışık suyun üstünden geçiyorsa ek cümle', () => {
    const ip = ipucu(['.~.'], {}, (km) => t2(km, 0, 'fener', 2));
    expect(ip.anahtar).toBe('ipucu.t2.tekIsik');
    expect(ip.ek?.anahtar).toBe('ipucu.ozel.suUstunden');
    expect(ip.vurgula).toEqual([2, 1]);
  });

  it('baykus-gorur: T1 baykuş cümlesinin yerine; yansıyan hat ek cümle', () => {
    const ip = ipucu(['.\\', '#o'], {}, (km) => ({ teknik: 'T1', acilan: [], kapanan: [ref(km, 0, 'fener')], gerekce: { tur: 'baykus', baykus: 3 } }));
    expect(ip.tur).toBe('yaprak');
    expect(ip.anahtar).toBe('ipucu.ozel.baykusGorur');
    expect(ip.ek?.anahtar).toBe('ipucu.ozel.yansiyanHat');
    expect(ip.vurgula).toEqual([3, 1]);
  });

  it('yansiyan-hat: aynadan dönen ışıkla aydınlatma', () => {
    const ip = ipucu(['.\\', '#.'], {}, (km) => t2(km, 0, 'fener', 3));
    expect(ip.ek?.anahtar).toBe('ipucu.ozel.yansiyanHat');
    expect(ip.ozel).toBe('yansiyan-hat');
  });

  it('tek-yon: çitten ok yönünde; geri yönde görülüyorsa öbür cümle', () => {
    const ileri = ipucu(['.>.'], {}, (km) => t2(km, 0, 'fener', 2));
    expect(ileri.ek?.anahtar).toBe('ipucu.ozel.tekYon');
    const geri = ipucu(['.>.'], {}, (km) => ({ teknik: 'T3', acilan: [], kapanan: [ref(km, 0, 'fener')], gerekce: { tur: 'isikta', fener: 2, parca: 'fener' } }));
    expect(geri.tur).toBe('yaprak');
    expect(geri.anahtar).toBe('ipucu.t3.isikta');
    expect(geri.ek?.anahtar).toBe('ipucu.ozel.tekYonGerisi');
  });

  it('kovuk-gecis: kovuk ve eşi vurgulanır', () => {
    const ip = ipucu(['.a#a.'], {}, (km) => t2(km, 0, 'fener', 4));
    expect(ip.ek?.anahtar).toBe('ipucu.ozel.kovukGecis');
    expect(ip.vurgula).toEqual([4, 1, 3]);
  });

  it('mum-menzil: hedefe yalnızca fener ulaşır', () => {
    const ip = ipucu(['....'], { mumlar: true }, (km) => t2(km, 0, 'fener', 3));
    expect(ip.parca).toBe('fener');
    expect(ip.anahtar).toBe('ipucu.ozel.mumMenzil');
  });

  it('dolu-tur-belirsiz: B2 eleme adımı "buraya koy" demez, yaprak cümlesi olur', () => {
    const km = modelKur(['1..'], { mumlar: true });
    const ip = adimdanIpucu(teknikAdimi(km, new Int8Array(km.m), 'T1')[0]!);
    expect(ip.tur).toBe('yaprak');
    expect(ip.hucreler).toEqual([2, 2]);
    expect(ip.anahtar).toBe('ipucu.ozel.doluTurBelirsiz');
    expect(ip.vurgula).toEqual([0, 1]);
    const km3 = modelKur(['~.1', '#..'], { mumlar: true });
    const ip3 = adimdanIpucu(teknikAdimi(km3, new Int8Array(km3.m), 'T3')[0]!);
    expect(ip3.anahtar).toBe('ipucu.ozel.doluTurBelirsizKutuk');
    expect(ip3.degiskenler.sayi).toBe(1);
  });

  it('ayni-renk: yalnızca aynı renk çakışır', () => {
    const ip = ipucu(['.A.'], { renkli: true }, (km) => ({ teknik: 'T3', acilan: [], kapanan: [ref(km, 2, 'fenerA')], gerekce: { tur: 'isikta', fener: 0, parca: 'fenerA' } }));
    expect(ip.ek?.anahtar).toBe('ipucu.ozel.ayniRenk');
  });

  it('cicek-rengi: renge göre iki cümle', () => {
    expect(ipucu(['.A.'], { renkli: true }, (km) => t2(km, 0, 'fenerA', 1)).anahtar).toBe('ipucu.ozel.cicekRengiA');
    expect(ipucu(['.B.'], { renkli: true }, (km) => t2(km, 0, 'fenerB', 1)).anahtar).toBe('ipucu.ozel.cicekRengiB');
  });

  it('dolu-renk-belirsiz: kütük sayımında rengi belirsiz fener', () => {
    const km = modelKur(['~.1', '#..'], { renkli: true });
    const ip = adimdanIpucu(teknikAdimi(km, new Int8Array(km.m), 'T3')[0]!);
    expect(ip.tur).toBe('yaprak');
    expect(ip.anahtar).toBe('ipucu.ozel.doluRenkBelirsizKutuk');
    expect(ip.vurgula).toEqual([2, 1]);
    // Kütüksüz çeşit: aynı adımın gerekçesi tek-isik olsaydı
    const a = teknikAdimi(km, new Int8Array(km.m), 'T3')[0]!;
    const ip2 = adimdanIpucu({ ...a, gerekce: { tur: 'tek-isik', hucre: 0 } });
    expect(ip2.anahtar).toBe('ipucu.ozel.doluRenkBelirsiz');
  });

  it('11 türün hepsi bir anahtara çevrilir ve her anahtar tr/en sözlüğünde var', () => {
    expect(OZEL_GEREKCE_TURLERI).toHaveLength(11);
    const ozelAnahtarlar = IPUCU_ANAHTARLARI.filter((a) => a.startsWith('ipucu.ozel.'));
    expect(ozelAnahtarlar.length).toBeGreaterThanOrEqual(15);
    for (const dil of ['tr', 'en'] as const) for (const a of ozelAnahtarlar) expect(sozluk(dil)[a], `${dil} ${a}`).toBeDefined();
  });
});

describe('dünyaların ilk seviyelerinde kurala özgü ipucu', () => {
  it.each([
    [3, 'ipucu.ozel.baykusGorur'],
    [4, 'ipucu.ozel.yansiyanHat'],
    [5, 'ipucu.ozel.mumKisa'],
    [7, 'ipucu.ozel.kovukGecis'],
    [8, 'ipucu.ozel.ayniRenk'],
  ])('D%i 1. seviye: %s', (d, beklenen) => {
    const ip = ilkOzelIpucu(seviye(d));
    expect(ip).not.toBeNull();
    expect(ip!.tur).toBe('koy');
    expect(ip!.ek?.anahtar ?? ip!.anahtar).toBe(beklenen);
    // Önerilen parça çözümde var
    const cozum = new Set(cozumuAyristir(seviye(d).cozum).map((p) => `${p.hucre}:${p.tur}`));
    expect(cozum.has(`${ip!.hucreler[0]}:${ip!.parca}`)).toBe(true);
  });

  it('D2–D8 her dünyada ipuçlarının bir kısmı kurala özgü; hepsi bilinen anahtar ve çözümle tutarlı', () => {
    for (let d = 2; d <= 8; d++) {
      let ozelli = 0;
      for (let no = 1; no <= 10; no++) {
        const s = seviye(d, no);
        const cozum = new Set(cozumuAyristir(s.cozum).map((p) => `${p.hucre}:${p.tur}`));
        const acik: { hucre: number; tur: ParcaTuru }[] = [];
        for (let i = 0; i < s.g * s.y; i++) {
          const ip = ipucuVer(s, acik);
          expect(IPUCU_ANAHTARLARI, `${s.id} ${ip.anahtar}`).toContain(ip.anahtar);
          if (ip.ek) expect(IPUCU_ANAHTARLARI).toContain(ip.ek.anahtar);
          if (ip.ozel) ozelli++;
          if (ip.tur !== 'koy') break;
          ip.hucreler.forEach((h, j) => {
            expect(cozum.has(`${h}:${ip.parcalar![j]}`), s.id).toBe(true);
            acik.push({ hucre: h, tur: ip.parcalar![j]! });
          });
        }
      }
      expect(ozelli, `D${d}`).toBeGreaterThan(0);
    }
  });
});
