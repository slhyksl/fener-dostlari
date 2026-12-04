import { describe, it, expect } from 'vitest';
import { yeniOturum, seviyeAyristir, type OyunOlayi, type SeviyeVerisi } from '../../../oyun/src/oynanis/index.ts';

// Elle yazılmış 5×5 seviye; 0 ve 6 numaralı hücrelerdeki fenerler verilmiş.
const SEVIYE: SeviyeVerisi = {
  id: 'test-verilen',
  g: 5,
  y: 5,
  tahta: ['.#...', '..2..', '.....', '#....', '....1'],
  cozum: ['F....', '.F.F.', '.....', '..F..', '...F.'].join(''),
  verilen: ['F....', '.F...', '.....', '.....', '.....'].join(''),
};

function kur(usta = false) {
  const o = yeniOturum(SEVIYE, { usta });
  const olaylar: OyunOlayi[] = [];
  o.abone((e) => olaylar.push(e));
  return { o, olaylar };
}

describe('verilen (sabit) parçalar', () => {
  it('ayrıştırılır; çözümle uyuşmayan ya da yanlış boyutlu verilen reddedilir', () => {
    const s = seviyeAyristir(SEVIYE);
    expect(s.verilen[0]).toBe('fener');
    expect(s.verilen[8]).toBeNull();
    expect(seviyeAyristir({ ...SEVIYE, verilen: undefined }).verilen.every((p) => p === null)).toBe(true);
    expect(() => seviyeAyristir({ ...SEVIYE, verilen: '..F' + '.'.repeat(22) })).toThrow();
    expect(() => seviyeAyristir({ ...SEVIYE, verilen: 'F' })).toThrow();
  });
  it('oturum başında yerindedir ve verilenMi ile okunur', () => {
    const { o } = kur();
    expect(o.parca(0)).toBe('fener');
    expect(o.parca(6)).toBe('fener');
    expect(o.verilenMi(0)).toBe(true);
    expect(o.verilenMi(8)).toBe(false);
    expect(o.geriAlinabilir).toBe(false);
  });
  it('dokunuş ve uzun basma kaldırmaz; konamaz olayı, ceza yok', () => {
    const { o, olaylar } = kur();
    o.dokun(0);
    o.uzunBas(6);
    o.notKipiAyarla(true);
    o.dokun(0);
    expect(o.parca(0)).toBe('fener');
    expect(o.parca(6)).toBe('fener');
    expect(o.yaprak(0)).toBe(false);
    expect(o.kalp).toBe(3);
    expect(olaylar.filter((e) => e.tur === 'konamaz')).toEqual([
      { tur: 'konamaz', hucre: 0 },
      { tur: 'konamaz', hucre: 6 },
      { tur: 'konamaz', hucre: 0 },
    ]);
  });
  it('geri al verilenlere ulaşmaz; yeniden başlatınca yerindedir', () => {
    const { o } = kur();
    o.dokun(8);
    while (o.geriAl());
    expect(o.parca(0)).toBe('fener');
    expect(o.parca(8)).toBeNull();
    o.yenidenBaslat();
    expect(o.parca(6)).toBe('fener');
  });
  it('bitiş denetiminde sayılır: kalan parçalarla çözülür', () => {
    const { o, olaylar } = kur();
    for (const h of [8, 17, 23]) o.dokun(h);
    expect(o.cozuldu).toBe(true);
    expect(olaylar).toContainEqual({ tur: 'cozuldu', yildiz: 3 });
  });
  it('usta kipinde denetle verilenleri hatalı saymaz', () => {
    const { o } = kur(true);
    o.dokun(0);
    expect(o.denetle()).toEqual([]);
  });
  it('anlık görüntüden geri yüklenince verilenler yerinde kalır', () => {
    const { o } = kur();
    o.dokun(8);
    const a = JSON.parse(JSON.stringify(o.anlikGoruntu()));
    a.parcalar = '.' + a.parcalar.slice(1); // bozuk kayıt bile verileni silemez
    const { o: y } = kur();
    y.geriYukle(a);
    expect(y.parca(0)).toBe('fener');
    expect(y.parca(8)).toBe('fener');
  });
});
