import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Seviye } from '../../../bulmaca/model.ts';
import { seviyeDenetle } from '../../../bulmaca/uretec/denetim.ts';
import { altTohum, rastgeleKur } from '../../../bulmaca/uretec/rastgele.ts';
import { kabulUyar, kanonikImza, kuralKullanildi, seviyeUret, type KabulOlcutu, type UretecKurallari } from '../../../bulmaca/uretec/uretec.ts';
import { seviyeInsanCoz } from '../../../bulmaca/cozucu/insan.ts';
import { kisitModeliKur } from '../../../bulmaca/kisit.ts';
import { seviyeAyristir } from '../../../bulmaca/model.ts';

describe('rastgele sayı üreteci', () => {
  it('platformdan bağımsız sabit dizi (mulberry32)', () => {
    const r = rastgeleKur(1);
    expect([r.ham(), r.ham(), r.ham()]).toEqual([2693262067, 11749833, 2265367787]);
    expect(altTohum(1, 0)).toBe(857305552);
    expect(altTohum(123456, 7)).toBe(2225428273);
  });
  it('aralık sınırlar içinde', () => {
    const r = rastgeleKur(9);
    for (let i = 0; i < 1000; i++) {
      const x = r.aralik(3, 5);
      expect(x).toBeGreaterThanOrEqual(3);
      expect(x).toBeLessThanOrEqual(5);
    }
  });
});

describe('seviye üreteci', () => {
  it('aynı tohum aynı seviye', () => {
    const a = seviyeUret({ tohum: 99, g: 6, y: 6, hedefKademe: [1, 4] });
    const b = seviyeUret({ tohum: 99, g: 6, y: 6, hedefKademe: [1, 4] });
    expect(a).not.toBeNull();
    expect(a).toEqual(b);
  });
  it('ürettiği seviye denetimden geçer, kademe hedefte, engel ≤ %30', () => {
    for (const [g, y, h] of [[5, 5, [1, 2]], [6, 6, [2, 4]], [7, 7, [3, 6]]] as [number, number, [number, number]][]) {
      const s = seviyeUret({ tohum: g * 31, g, y, hedefKademe: h, id: 'deneme' })!;
      expect(s).not.toBeNull();
      expect(seviyeDenetle(s)).toEqual([]);
      expect(s.kademe).toBeGreaterThanOrEqual(h[0]);
      expect(s.kademe).toBeLessThanOrEqual(h[1]);
      const engel = s.tahta.join('').replace(/[^#0-4]/g, '').length;
      expect(engel).toBeLessThanOrEqual(Math.floor(g * y * 0.3));
    }
  });
  it('8×8 üretimi 300 ms bütçesinde (ortalama)', () => {
    const bas = performance.now();
    let n = 0;
    for (let t = 1; t <= 5; t++) if (seviyeUret({ tohum: t, g: 8, y: 8, hedefKademe: [1, 10] })) n++;
    expect(n).toBe(5);
    expect((performance.now() - bas) / 5).toBeLessThan(300);
  });
});

describe('kanonik imza', () => {
  const dondur = (t: string[]): string[] => {
    // saat yönünde 90°: yeni[r][c] = eski[y-1-c][r]; aynalar ve oklar da döner
    const y = t.length;
    const g = t[0]!.length;
    const ok: Record<string, string> = { '^': '>', '>': 'v', v: '<', '<': '^', '/': '\\', '\\': '/' };
    return Array.from({ length: g }, (_, r) => Array.from({ length: y }, (_, c) => {
      const ch = t[y - 1 - c]![r]!;
      return ok[ch] ?? ch;
    }).join(''));
  };
  const aynala = (t: string[]): string[] => {
    const ok: Record<string, string> = { '>': '<', '<': '>', '/': '\\', '\\': '/' };
    return t.map((s) => [...s].reverse().map((ch) => ok[ch] ?? ch).join(''));
  };
  const tahta = ['.#..2', '/..>.', '.a.o.', '...a\\', '~.A.1', '..^..'];
  it('döndürme ve aynalama aynı imzayı verir', () => {
    const imza = kanonikImza(5, 6, tahta);
    let t = tahta;
    for (let i = 0; i < 4; i++) {
      t = dondur(t);
      expect(kanonikImza(t[0]!.length, t.length, t)).toBe(imza);
      const a = aynala(t);
      expect(kanonikImza(a[0]!.length, a.length, a)).toBe(imza);
    }
  });
  it('farklı tahta farklı imza; kovuk harfi adı fark etmez', () => {
    expect(kanonikImza(3, 1, ['.#.'])).not.toBe(kanonikImza(3, 1, ['#..']));
    expect(kanonikImza(4, 1, ['a..a'])).toBe(kanonikImza(4, 1, ['c..c']));
  });
});

describe('seviye denetimi', () => {
  const paket = JSON.parse(readFileSync(new URL('../../../tasarim/seviyeler/dunya-1.json', import.meta.url), 'utf8')) as { seviyeler: Seviye[] };
  it('depodaki Dünya 1 paketi geçer ve kopya yok', () => {
    expect(paket.seviyeler.length).toBeGreaterThanOrEqual(30);
    for (const s of paket.seviyeler) expect(seviyeDenetle(s), s.id).toEqual([]);
    const imzalar = new Set(paket.seviyeler.map((s) => kanonikImza(s.g, s.y, s.tahta)));
    expect(imzalar.size).toBe(paket.seviyeler.length);
  });
  it('bozulmuş seviyeyi yakalar', () => {
    const s = paket.seviyeler[5]!;
    expect(seviyeDenetle({ ...s, kademe: s.kademe + 1 }).join()).toContain('kademe');
    expect(seviyeDenetle({ ...s, cozum: s.cozum.replace('F', '.') }).join()).toContain('cozum');
    const sayisiz = s.tahta.map((r) => r.replace(/[0-4]/g, '#'));
    expect(seviyeDenetle({ ...s, tahta: sayisiz }).join()).toMatch(/çözüm/);
    expect(seviyeDenetle({ ...s, tahta: ['x'] }).length).toBeGreaterThan(0);
  });
});

describe('kabul ölçütleri (eğri v2: enYuksekTeknik, zorAdim, sayiliKutuk, sifirKutuk, teknikAdim)', () => {
  const s = { tahta: ['0.1', '#.2'], teknikler: { T1: 2, T3: 5, T4: 1 } };
  it('kabulUyar her alanı ayrı denetler', () => {
    expect(kabulUyar(s, undefined)).toBe(true);
    expect(kabulUyar(s, { enYuksekTeknik: [4, 4] })).toBe(true);
    expect(kabulUyar(s, { enYuksekTeknik: [0, 3] })).toBe(false);
    expect(kabulUyar(s, { zorAdim: [1, 1] })).toBe(true);
    expect(kabulUyar(s, { zorAdim: [2, 3] })).toBe(false);
    expect(kabulUyar(s, { sayiliKutuk: [3, 3] })).toBe(true); // 0, 1, 2 (düz engel sayılmaz)
    expect(kabulUyar(s, { sayiliKutuk: [4, 9] })).toBe(false);
    expect(kabulUyar(s, { sifirKutuk: [1, 1] })).toBe(true);
    expect(kabulUyar(s, { sifirKutuk: [0, 0] })).toBe(false);
    expect(kabulUyar(s, { teknikAdim: { T3: [0, 5] } })).toBe(true);
    expect(kabulUyar(s, { teknikAdim: { T3: [0, 4] } })).toBe(false);
    expect(kabulUyar(s, { teknikAdim: { T2: [1, 3] } })).toBe(false);
  });
  it('üreteç ölçütü tutmayan seviyeyi kabul etmez', () => {
    const kabul: KabulOlcutu = { enYuksekTeknik: [0, 3], sayiliKutuk: [3, 6], sifirKutuk: [1, 2], teknikAdim: { T3: [0, 6] } };
    const v = seviyeUret({ tohum: 5, g: 6, y: 6, hedefKademe: [1, 10], kabul, enFazlaDeneme: 4000 })!;
    expect(v).not.toBeNull();
    expect(kabulUyar(v, kabul)).toBe(true);
    expect(Math.max(...Object.keys(v.teknikler).map((t) => Number(t.slice(1))))).toBeLessThanOrEqual(3);
  });
});

describe('eğri planı ve Dünya 1 paketi uyumu', () => {
  const egri = JSON.parse(readFileSync(new URL('../../../tasarim/egri/egri.json', import.meta.url), 'utf8')) as {
    dunyalar: { dunya: number; seviyeler: ({ no: number; g: number; y: number; kademe: [number, number] } & KabulOlcutu)[] }[];
  };
  const plan = egri.dunyalar.find((d) => d.dunya === 1)!.seviyeler;
  const paket = JSON.parse(readFileSync(new URL('../../../tasarim/seviyeler/dunya-1.json', import.meta.url), 'utf8')) as { seviyeler: Seviye[] };
  it('her üretilmiş seviye planın boyutuna, kademesine ve kabul ölçütüne uyar', () => {
    for (const s of paket.seviyeler) {
      const p = plan.find((x) => x.no === Number(s.id.slice(-3)))!;
      expect([s.g, s.y], s.id).toEqual([p.g, p.y]);
      expect(s.kademe, s.id).toBeGreaterThanOrEqual(p.kademe[0]);
      expect(s.kademe, s.id).toBeLessThanOrEqual(p.kademe[1]);
      if (!s.verilen) expect(kabulUyar(s, p), s.id).toBe(true);
    }
  });
  it('dunya-1.md seviye tablosu egri.json ile aynı (no, boyut, kademe)', () => {
    const md = readFileSync(new URL('../../../tasarim/egri/dunya-1.md', import.meta.url), 'utf8');
    const satirlar = md.split(/\r?\n/).filter((l) => /^\| \d+( ★)? \| \d+×\d+ \|/.test(l));
    expect(satirlar.length).toBe(plan.length);
    satirlar.forEach((l, i) => {
      const h = l.split('|').map((x) => x.trim());
      const p = plan[i]!;
      expect(h[1]!.replace(' ★', ''), l).toBe(String(p.no));
      expect(h[2], l).toBe(`${p.g}×${p.y}`);
      expect(h[3], l).toBe(p.kademe[0] === p.kademe[1] ? `${p.kademe[0]}` : `${p.kademe[0]}–${p.kademe[1]}`);
    });
  });
});

describe('K2: 8 dünya paketi eğri planıyla uyumlu', () => {
  const egri = JSON.parse(readFileSync(new URL('../../../tasarim/egri/egri.json', import.meta.url), 'utf8')) as {
    dunyalar: { dunya: number; seviyeler: { no: number; g: number; y: number; kademe: [number, number] }[] }[];
  };
  for (const d of egri.dunyalar) {
    it(`Dünya ${d.dunya}: 75 seviye, boyut ve kademe plandaki gibi, md tablosu egri.json ile aynı`, () => {
      const paket = JSON.parse(readFileSync(new URL(`../../../tasarim/seviyeler/dunya-${d.dunya}.json`, import.meta.url), 'utf8')) as { seviyeler: Seviye[] };
      expect(paket.seviyeler.length).toBe(75);
      expect(d.seviyeler.length).toBe(75);
      paket.seviyeler.forEach((s, i) => {
        const p = d.seviyeler[i]!;
        expect(s.id).toBe(`d${d.dunya}-${String(p.no).padStart(3, '0')}`);
        expect([s.g, s.y], s.id).toEqual([p.g, p.y]);
        expect(s.kademe, s.id).toBeGreaterThanOrEqual(p.kademe[0]);
        expect(s.kademe, s.id).toBeLessThanOrEqual(p.kademe[1]);
      });
      const md = readFileSync(new URL(`../../../tasarim/egri/dunya-${d.dunya}.md`, import.meta.url), 'utf8');
      const satirlar = md.split(/\r?\n/).filter((l) => /^\| \d+( ★)? \| \d+×\d+ \|/.test(l));
      expect(satirlar.length).toBe(75);
      satirlar.forEach((l, i) => {
        const h = l.split('|').map((x) => x.trim());
        const p = d.seviyeler[i]!;
        expect(h[3], l).toBe(p.kademe[0] === p.kademe[1] ? `${p.kademe[0]}` : `${p.kademe[0]}–${p.kademe[1]}`);
      });
    });
  }
});

describe('K2: dünya kuralları üreteci (D2–D8)', () => {
  const say = (s: Seviye, re: RegExp): number => (s.tahta.join('').match(re) ?? []).length;
  it('özel hücreleri yerleştirir, seviye denetimden geçer ve kural çözüme girer', () => {
    const durumlar: [UretecKurallari, RegExp][] = [
      [{ ozel: { su: [2, 3] }, gerekli: ['su'], engelOrani: [0.08, 0.22] }, /~/g],
      [{ ozel: { baykus: [1, 2] }, gerekli: ['baykus'], engelOrani: [0.08, 0.22] }, /o/g],
      [{ ozel: { ayna: [2, 3] }, gerekli: ['ayna'], engelOrani: [0.08, 0.22] }, /[/\\]/g],
      [{ ozel: { cit: [2, 3] }, gerekli: ['cit'], engelOrani: [0.08, 0.22] }, /[<>^v]/g],
      [{ ozel: { kovuk: [1, 1] }, gerekli: ['kovuk'], engelOrani: [0.08, 0.22] }, /[a-h]/g],
    ];
    for (const [k, re] of durumlar) {
      const s = seviyeUret({ tohum: 11, g: 7, y: 7, hedefKademe: [1, 10], kurallar: k, enFazlaDeneme: 3000, id: 'k2' });
      expect(s, JSON.stringify(k)).not.toBeNull();
      expect(seviyeDenetle(s!), JSON.stringify(k)).toEqual([]);
      expect(say(s!, re)).toBeGreaterThanOrEqual(k.ozel![Object.keys(k.ozel!)[0] as 'su']![0]);
      const km = kisitModeliKur(seviyeAyristir(s!));
      expect(kuralKullanildi(km, seviyeInsanCoz(s!).adimlar, s!.cozum, k.gerekli![0]!), JSON.stringify(k)).toBe(true);
    }
  });
  it('mumlu seviye: çözümde mum var, her parçanın türü zorunlu (tek çözüm)', () => {
    const s = seviyeUret({ tohum: 3, g: 6, y: 6, hedefKademe: [1, 10], kurallar: { mumlar: true, gerekli: ['mum'] }, enFazlaDeneme: 3000, id: 'm' })!;
    expect(s).not.toBeNull();
    expect(s.mumlar).toBe(true);
    expect(s.cozum).toContain('m');
    expect(seviyeDenetle(s)).toEqual([]);
  });
  it('renkli seviye: iki renk de var, çiçekler kendi rengini alır, tek çözüm', () => {
    const s = seviyeUret({ tohum: 3, g: 7, y: 7, hedefKademe: [1, 10], kurallar: { renkli: true, ozel: { cicek: [2, 4] }, gerekli: ['renk'] }, enFazlaDeneme: 3000, id: 'r' })!;
    expect(s).not.toBeNull();
    expect(s.renkli).toBe(true);
    expect(s.cozum).toMatch(/A/);
    expect(s.cozum).toMatch(/B/);
    expect(say(s, /[AB]/g)).toBeGreaterThan(0);
    expect(seviyeDenetle(s)).toEqual([]);
  });
  it('çiçeksiz renkli seviye renk simetrisini verilen parçayla kırar', () => {
    const s = seviyeUret({ tohum: 4, g: 6, y: 6, hedefKademe: [1, 10], kurallar: { renkli: true, gerekli: ['renk'] }, enFazlaDeneme: 3000, id: 'r0' })!;
    expect(s).not.toBeNull();
    expect(s.verilen).toMatch(/[AB]/);
    expect(seviyeDenetle(s)).toEqual([]);
  });
  it('aynı tohum aynı özel kurallı seviye', () => {
    const k: UretecKurallari = { ozel: { ayna: [2, 3], su: [2, 2] }, engelOrani: [0.08, 0.22] };
    expect(seviyeUret({ tohum: 8, g: 7, y: 7, hedefKademe: [1, 10], kurallar: k })).toEqual(seviyeUret({ tohum: 8, g: 7, y: 7, hedefKademe: [1, 10], kurallar: k }));
  });
});

describe('B8: kanonik imza parça türlerini ve verilenleri kapsar', () => {
  it('mumlu/renkli bayrak ve verilen farkı imzayı değiştirir; döndürmede verilen de döner', () => {
    const t = ['..#', '...', '#..'];
    expect(kanonikImza(3, 3, t)).not.toBe(kanonikImza(3, 3, t, { mumlar: true }));
    expect(kanonikImza(3, 3, t, { renkli: true })).not.toBe(kanonikImza(3, 3, t, { mumlar: true }));
    expect(kanonikImza(3, 3, t, { verilen: 'F........' })).not.toBe(kanonikImza(3, 3, t, { verilen: '.F.......' }));
    // 180° döndürme: tahta aynı kalır, verilen köşesi karşı köşeye geçer
    expect(kanonikImza(3, 3, t, { verilen: 'F........' })).toBe(kanonikImza(3, 3, t, { verilen: '........F' }));
  });
});
