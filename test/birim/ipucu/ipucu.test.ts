import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { adimdanIpucu, ipucuVer, IPUCU_ANAHTARLARI, type Ipucu } from '../../../bulmaca/ipucu/ipucu.ts';
import { cozumuAyristir, type ParcaTuru, type Seviye } from '../../../bulmaca/model.ts';
import type { Adim, Celiski } from '../../../bulmaca/cozucu/insan.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';

const dunya1 = JSON.parse(readFileSync(new URL('../../../tasarim/seviyeler/dunya-1.json', import.meta.url), 'utf8')) as {
  seviyeler: Seviye[];
};

type Parca = { hucre: number; tur: ParcaTuru };
const anahtar = (p: Parca): string => `${p.hucre}:${p.tur}`;

/** İpuçlarını art arda uygular; her ipucunu ve son durumu döndürür. */
function ipuclariylaOyna(s: Seviye): { ipuclari: Ipucu[]; acik: Parca[] } {
  const acik: Parca[] = [];
  const ipuclari: Ipucu[] = [];
  for (let i = 0; i <= s.g * s.y; i++) {
    const ip = ipucuVer(s, acik);
    ipuclari.push(ip);
    if (ip.tur !== 'koy') break;
    ip.hucreler.forEach((h, j) => acik.push({ hucre: h, tur: ip.parcalar![j]! }));
  }
  return { ipuclari, acik };
}

describe('ipucu motoru — Dünya 1 seviyeleri', () => {
  const oyunlar = dunya1.seviyeler.map((s) => ({ s, ...ipuclariylaOyna(s) }));

  it('her önerilen parça çözümde var ve ipuçları art arda uygulanınca seviye biter', () => {
    expect(oyunlar.length).toBeGreaterThan(0);
    for (const { s, ipuclari, acik } of oyunlar) {
      const cozum = new Set(cozumuAyristir(s.cozum).map(anahtar));
      const verilen = new Set(cozumuAyristir(s.verilen ?? '.'.repeat(s.g * s.y)).map(anahtar));
      for (const ip of ipuclari.slice(0, -1)) {
        expect(ip.tur, s.id).toBe('koy');
        expect(ip.hucreler.length, s.id).toBeGreaterThan(0);
        expect(ip.parca).toBe(ip.parcalar![0]);
        ip.hucreler.forEach((h, j) => {
          const p = anahtar({ hucre: h, tur: ip.parcalar![j]! });
          expect(cozum.has(p), `${s.id} ${p}`).toBe(true);
          expect(verilen.has(p), `${s.id} verilen yeniden önerildi ${p}`).toBe(false);
        });
      }
      expect(ipuclari.at(-1)!.tur, s.id).toBe('bitti');
      const konan = new Set([...acik.map(anahtar), ...verilen]);
      expect(konan, s.id).toEqual(cozum);
    }
  });

  it('her ipucunun gerekçe vurgusu tahtanın içinde ve anahtarı bilinen listede', () => {
    for (const { s, ipuclari } of oyunlar) {
      for (const ip of ipuclari) {
        expect(IPUCU_ANAHTARLARI, `${s.id} ${ip.anahtar}`).toContain(ip.anahtar);
        for (const h of [...ip.vurgula, ...ip.hucreler]) {
          expect(h).toBeGreaterThanOrEqual(0);
          expect(h).toBeLessThan(s.g * s.y);
        }
        if (ip.tur === 'koy') expect(ip.vurgula.length, `${s.id} ${ip.anahtar}`).toBeGreaterThan(0);
      }
    }
  });

  // Dünya 1'in ilk 30 seviyesi (eğri v2) T4/T5 gerektirmez; dayanak davranışı burada elle kurulmuş
  // T4 ve T5 gerektiren iki 5×5 tahtayla da sınanır (seviyeUret ile üretildi, T5 = iki turluk deneme).
  const elle: Seviye[] = [
    { id: 'elle-t4', tohum: 0, g: 5, y: 5, kademe: 2, teknikler: { T1: 3, T2: 2, T3: 4, T4: 1 },
      tahta: ['....1', '..1..', '.....', '..0..', '2....'], cozum: '..F......F...F.F.....F...' },
    { id: 'elle-t5', tohum: 0, g: 5, y: 5, kademe: 4, teknikler: { T1: 5, T2: 3, T3: 4, T4: 1, T5: 1 },
      tahta: ['....0', '.0...', '.1.2.', '...#.', '0....'], cozum: 'F.......F.....F.F.....F..' },
  ];

  it('dayanak: koy ipucunun görünmeyen (T4/T5) elemeleri yaprak, hücreleri çözümde yok', () => {
    let toplam = 0;
    for (const { s, ipuclari } of [...oyunlar, ...elle.map((s) => ({ s, ...ipuclariylaOyna(s) }))]) {
      const cozum = new Set(cozumuAyristir(s.cozum).map(anahtar));
      for (const ip of ipuclari) {
        if (ip.tur !== 'koy') {
          expect(ip.dayanak).toBeUndefined();
          continue;
        }
        expect(Array.isArray(ip.dayanak)).toBe(true);
        for (const d of ip.dayanak!) {
          toplam++;
          expect(d.tur).toBe('yaprak');
          expect(['T4', 'T5']).toContain(d.teknik);
          expect(IPUCU_ANAHTARLARI).toContain(d.anahtar);
          d.hucreler.forEach((h, j) => expect(cozum.has(anahtar({ hucre: h, tur: d.parcalar![j]! })), `${s.id} ${h}`).toBe(false));
        }
      }
    }
    // En azından elle kurulmuş tahtalarda T4/T5 dayanağı var; dayanak boş kalmamalı.
    expect(toplam).toBeGreaterThanOrEqual(3);
  });

  it('yanlış parça konmuşsa onu gösterir', () => {
    const s = dunya1.seviyeler[5]!;
    const cozum = new Set(cozumuAyristir(s.cozum).map((p) => p.hucre));
    const bos = s.tahta.join('').split('').findIndex((c, i) => c === '.' && !cozum.has(i));
    expect(bos).toBeGreaterThanOrEqual(0);
    const ip = ipucuVer(s, [{ hucre: bos, tur: 'fener' }]);
    expect(ip.tur).toBe('yanlis');
    expect(ip.hucreler).toEqual([bos]);
    expect(ip.anahtar.startsWith('ipucu.yanlis.')).toBe(true);
  });

  it('yanlış parça doğru bir feneri görüyorsa nedeni göz kamaşması', () => {
    // 3×1 tahta, tek çözüm ortada fener; sağ uca konan ikinci fener ortadakini görür.
    const s = { g: 3, y: 1, tahta: ['...'], cozum: '.F.' };
    const ip = ipucuVer(s, [{ hucre: 1, tur: 'fener' }, { hucre: 2, tur: 'fener' }]);
    expect(ip.tur).toBe('yanlis');
    expect(ip.hucreler).toEqual([2]);
    expect(ip.anahtar).toBe('ipucu.yanlis.gorusme');
    expect(ip.vurgula).toEqual([1]);
  });

  it('kütüğü taşıran yanlış parçada nedeni kütük', () => {
    // Tek çözüm: 0 ve 3. Kütüğün (1) öbür yanına (2) fener konursa kütük 2 olur.
    const s = { g: 4, y: 2, tahta: ['.1..', '####'], cozum: 'F..F....' };
    const ip = ipucuVer(s, [{ hucre: 0, tur: 'fener' }, { hucre: 2, tur: 'fener' }]);
    expect(ip.tur).toBe('yanlis');
    expect(ip.hucreler).toEqual([2]);
    expect(ip.anahtar).toBe('ipucu.yanlis.kutuk');
    expect(ip.vurgula).toEqual([1]);
    expect(ip.degiskenler).toEqual({ sayi: 1 });
  });

  it('bütün parçalar yerindeyse bitti', () => {
    const s = dunya1.seviyeler[0]!;
    expect(ipucuVer(s, cozumuAyristir(s.cozum)).tur).toBe('bitti');
  });
});

describe('adımdan ipucu', () => {
  const r = (hucre: number) => ({ secenek: hucre, hucre, tur: 'fener' as const });
  const adim = (a: Partial<Adim> & Pick<Adim, 'gerekce' | 'teknik'>): Adim => ({ acilan: [], kapanan: [], ...a });

  it('kütük-tam: koy, vurgu kütük, sayı kalan boş yer', () => {
    const ip = adimdanIpucu(adim({ teknik: 'T1', acilan: [r(3), r(5)], gerekce: { tur: 'kutuk-tam', kutuk: 4, sayi: 3, bos: 2 } }));
    expect(ip).toMatchObject({ tur: 'koy', hucreler: [3, 5], parca: 'fener', vurgula: [4], anahtar: 'ipucu.t1.kutukTam', teknik: 'T1' });
    expect(ip.degiskenler).toEqual({ sayi: 2, kutukSayi: 3 });
  });

  it('eleme adımı yaprak olur', () => {
    const ip = adimdanIpucu(adim({ teknik: 'T3', kapanan: [r(1), r(2)], gerekce: { tur: 'isikta', fener: 0, parca: 'fener' } }));
    expect(ip).toMatchObject({ tur: 'yaprak', hucreler: [1, 2], vurgula: [0], anahtar: 'ipucu.t3.isikta' });
    expect(ip.parca).toBeUndefined();
  });

  it('T4 kütük sayımı koy ve yaprak için ayrı anahtar', () => {
    const g = { tur: 'kutuk-sayim' as const, kutuk: 7, sayi: 2 };
    expect(adimdanIpucu(adim({ teknik: 'T4', acilan: [r(1)], gerekce: g })).anahtar).toBe('ipucu.t4.kutukSayimKoy');
    expect(adimdanIpucu(adim({ teknik: 'T4', kapanan: [r(1)], gerekce: g })).anahtar).toBe('ipucu.t4.kutukSayimYaprak');
  });

  it('T5 denemesi: varsayım ve çelişkiye göre anahtar, vurgu çelişkinin yeri', () => {
    const celiskiler: Celiski[] = [
      { tur: 'karanlik', hucre: 9 },
      { tur: 'kutuk', kutuk: 9, sayi: 1 },
      { tur: 'gorusme', a: 8, b: 9 },
      { tur: 'baykus', baykus: 9 },
      { tur: 'ikilem', hucre: 9 },
    ];
    for (const c of celiskiler) {
      const kapa = adimdanIpucu(adim({ teknik: 'T5', kapanan: [r(2)], gerekce: { tur: 'deneme', varsayim: r(2), deger: 'acik', celiski: c } }));
      expect(kapa.tur).toBe('yaprak');
      expect(kapa.anahtar).toBe(`ipucu.t5.koysaydik.${c.tur}`);
      expect(kapa.vurgula).toContain(9);
      const ac = adimdanIpucu(adim({ teknik: 'T5', acilan: [r(2)], gerekce: { tur: 'deneme', varsayim: r(2), deger: 'kapali', celiski: c } }));
      expect(ac.tur).toBe('koy');
      expect(ac.anahtar).toBe(`ipucu.t5.bossaydik.${c.tur}`);
    }
    // Yedek çelişkide hücre -1 olabilir: vurguya girmez.
    const ip = adimdanIpucu(adim({ teknik: 'T5', kapanan: [r(2)], gerekce: { tur: 'deneme', varsayim: r(2), deger: 'acik', celiski: { tur: 'karanlik', hucre: -1 } } }));
    expect(ip.vurgula).toEqual([]);
  });

  it('her gerekçe ve teknik birleşimi bilinen bir anahtar üretir', () => {
    const durumlar: Adim[] = [
      adim({ teknik: 'T1', kapanan: [r(1)], gerekce: { tur: 'baykus', baykus: 0 } }),
      adim({ teknik: 'T1', kapanan: [r(1)], gerekce: { tur: 'sifir-kutuk', kutuk: 0, sayi: 0 } }),
      adim({ teknik: 'T2', acilan: [r(1)], gerekce: { tur: 'tek-isik', hucre: 0 } }),
      adim({ teknik: 'T3', kapanan: [r(1)], gerekce: { tur: 'kutuk-doldu', kutuk: 0, sayi: 2 } }),
      adim({ teknik: 'T4', kapanan: [r(1)], gerekce: { tur: 'baykus', baykus: 0 } }),
      adim({ teknik: 'T4', kapanan: [r(1)], gerekce: { tur: 'isikta', fener: 0, parca: 'fener' } }),
      adim({ teknik: 'T4', kapanan: [r(1)], gerekce: { tur: 'karanlik-birakir', hucre: 0 } }),
      adim({ teknik: 'T4', kapanan: [r(1)], gerekce: { tur: 'kutugu-bozar', kutuk: 0, sayi: 1 } }),
    ];
    for (const a of durumlar) expect(IPUCU_ANAHTARLARI).toContain(adimdanIpucu(a).anahtar);
  });
});

describe('ipucu metinleri', () => {
  it('her ipucu anahtarı tr ve en sözlüğünde var', () => {
    for (const kod of ['tr', 'en'] as const) {
      const s = sozluk(kod);
      for (const k of IPUCU_ANAHTARLARI) expect(s[k], `${kod}:${k}`).toBeDefined();
    }
  });
  it('sözlükteki her ipucu.* anahtarı motorda kullanılıyor (ölü metin yok)', () => {
    for (const kod of ['tr', 'en'] as const) {
      const fazla = Object.keys(sozluk(kod)).filter((k) => k.startsWith('ipucu.') && !IPUCU_ANAHTARLARI.includes(k));
      expect(fazla, kod).toEqual([]);
    }
  });
});
