import { describe, it, expect } from 'vitest';
import {
  yeniOturum,
  seviyeAyristir,
  yildizHesapla,
  type OyunOlayi,
  type Oturum,
  type OturumSecenekleri,
  type Parca,
  type SeviyeVerisi,
} from '../../../oyun/src/oynanis/index.ts';

// Elle yazılmış 5×5 seviye. Hücre = satır*5 + sütun.
// Durum makinesi yalnızca `cozum` ile karşılaştırır; ışık kuralı burada sınanmaz.
const TEMEL: SeviyeVerisi = {
  id: 'test-5x5',
  g: 5,
  y: 5,
  tahta: ['.#...', '..2..', '.....', '#....', '....1'],
  cozum: ['F....', '.F.F.', '.....', '..F..', '...F.'].join(''),
};
const COZUM_HUCRELERI = [0, 6, 8, 17, 23];

const MUMLU: SeviyeVerisi = { ...TEMEL, id: 'test-mum', cozum: TEMEL.cozum.replace(/F/, 'm') };
const RENKLI: SeviyeVerisi = {
  ...TEMEL,
  id: 'test-renk',
  cozum: ['A....', '.B.A.', '.....', '..B..', '...A.'].join(''),
};

function kur(v: SeviyeVerisi = TEMEL, s: OturumSecenekleri = {}) {
  let zaman = 1000;
  const saat = { ileri: (ms: number) => (zaman += ms) };
  const o = yeniOturum(v, { saat: () => zaman, ...s });
  const olaylar: OyunOlayi[] = [];
  o.abone((e) => olaylar.push(e));
  const turler = () => olaylar.map((e) => e.tur).filter((t) => t !== 'degisti');
  return { o, olaylar, turler, saat };
}

function hepsiniKoy(o: Oturum, haric: number[] = []) {
  for (const h of COZUM_HUCRELERI) if (!haric.includes(h)) o.dokun(h);
}

describe('seviye ayrıştırma', () => {
  it('boyut, hücre ve çözüm okunur; dünya döngüsü çıkarılır', () => {
    const s = seviyeAyristir(TEMEL);
    expect(s.hucreler).toHaveLength(25);
    expect(s.hucreler[7]).toBe('2');
    expect(s.cozum[0]).toBe('fener');
    expect(s.dongu).toEqual(['fener']);
    expect(seviyeAyristir(MUMLU).dongu).toEqual(['fener', 'mum']);
    expect(seviyeAyristir(RENKLI).dongu).toEqual(['fenerA', 'fenerB']);
    expect(seviyeAyristir({ ...TEMEL, mumlar: true }).dongu).toEqual(['fener', 'mum']);
  });
  it('tutarsız seviyeyi reddeder', () => {
    expect(() => seviyeAyristir({ ...TEMEL, tahta: TEMEL.tahta.slice(1) })).toThrow();
    expect(() => seviyeAyristir({ ...TEMEL, cozum: 'F' })).toThrow();
    expect(() => seviyeAyristir({ ...TEMEL, cozum: '.F' + TEMEL.cozum.slice(2) })).toThrow(); // engelde parça
    expect(() => seviyeAyristir({ ...TEMEL, cozum: 'X' + TEMEL.cozum.slice(1) })).toThrow();
  });
});

describe('dokunuş ve kalp (yolculuk)', () => {
  it('doğru parça konur, ikinci dokunuş kaldırır (serbest)', () => {
    const { o, turler } = kur();
    o.dokun(0);
    expect(o.parca(0)).toBe('fener');
    o.dokun(0);
    expect(o.parca(0)).toBeNull();
    expect(o.kalp).toBe(3);
    expect(turler()).toEqual(['kondu', 'kaldirildi']);
  });
  it('yanlış yerde parça geri seker ve 1 kalp gider', () => {
    const { o, olaylar } = kur();
    o.dokun(2);
    expect(o.parca(2)).toBeNull();
    expect(o.kalp).toBe(2);
    expect(o.kalpKaybi).toBe(1);
    expect(olaylar).toContainEqual({ tur: 'yanlis', hucre: 2, parca: 'fener' });
    expect(o.geriAlinabilir).toBe(false); // yanlış hamle geçmişe girmez
  });
  it('konamayan hücreye dokunuş cezasızdır', () => {
    const { o, turler } = kur();
    o.dokun(1);
    o.dokun(7);
    expect(o.kalp).toBe(3);
    expect(turler()).toEqual(['konamaz', 'konamaz']);
  });
  it('kalp bitince kalpBitti, hamleler kilitlenir; kalpEkle ile kaldığı yerden sürer', () => {
    const { o, turler } = kur();
    o.dokun(0);
    o.dokun(2);
    o.dokun(3);
    o.dokun(4);
    expect(o.kalp).toBe(0);
    expect(turler()).toContain('kalpBitti');
    expect(o.kilitli).toBe(true);
    o.dokun(6);
    expect(o.parca(6)).toBeNull();
    o.kalpEkle();
    expect(o.kilitli).toBe(false);
    expect(o.parca(0)).toBe('fener');
    o.dokun(6);
    expect(o.parca(6)).toBe('fener');
  });
  it('yenidenBaslat tahtayı ve kalpleri sıfırlar', () => {
    const { o } = kur();
    o.dokun(0);
    o.dokun(2);
    o.ipucuKullanildi();
    o.yenidenBaslat();
    expect(o.parca(0)).toBeNull();
    expect(o.kalp).toBe(3);
    expect(o.kalpKaybi).toBe(0);
    expect(o.ipucuSayisi).toBe(0);
    expect(o.geriAlinabilir).toBe(false);
  });
});

describe('döngülü dünyalar ve oturma', () => {
  it('mum dünyası: boş → fener → mum → boş; denetim oturunca yapılır', () => {
    const { o } = kur(MUMLU);
    o.dokun(0);
    expect(o.parca(0)).toBe('fener');
    expect(o.bekleyenHucre).toBe(0);
    o.dokun(0);
    expect(o.parca(0)).toBe('mum');
    o.dokun(0);
    expect(o.parca(0)).toBeNull();
    o.dokun(0);
    o.dokun(0); // mum (doğru)
    o.oturt();
    expect(o.bekleyenHucre).toBeNull();
    expect(o.parca(0)).toBe('mum');
    expect(o.kalp).toBe(3);
  });
  it('yanlış tür oturunca geri seker, önceki duruma döner', () => {
    const { o, olaylar } = kur(MUMLU);
    o.dokun(0); // fener, çözüm mum
    o.oturt();
    expect(o.parca(0)).toBeNull();
    expect(o.kalp).toBe(2);
    expect(olaylar).toContainEqual({ tur: 'yanlis', hucre: 0, parca: 'fener' });
  });
  it('başka hücreye dokunmak bekleyeni oturtur', () => {
    const { o } = kur(MUMLU);
    o.dokun(6); // fener (doğru)
    o.dokun(8);
    expect(o.bekleyenHucre).toBe(8);
    expect(o.parca(6)).toBe('fener');
    expect(o.kalp).toBe(3);
  });
  it('boşa dönen dizi denetlenmez', () => {
    const { o } = kur(MUMLU);
    o.dokun(2);
    o.dokun(2);
    o.dokun(2);
    o.oturt();
    expect(o.kalp).toBe(3);
  });
  it('renkli dünya: boş → A → B → boş; yanlış renk yanlıştır', () => {
    const { o } = kur(RENKLI);
    o.dokun(6);
    expect(o.parca(6)).toBe('fenerA');
    o.dokun(6);
    expect(o.parca(6)).toBe('fenerB');
    o.oturt();
    expect(o.parca(6)).toBe('fenerB');
    expect(o.kalp).toBe(3);
    o.dokun(8);
    o.dokun(8); // B, çözüm A
    o.oturt();
    expect(o.parca(8)).toBeNull();
    expect(o.kalp).toBe(2);
  });
  it('bekleyen varken geri al bekleyeni iptal eder', () => {
    const { o } = kur(MUMLU);
    o.dokun(6);
    o.oturt();
    o.dokun(6); // fener → mum bekliyor
    o.geriAl();
    expect(o.bekleyenHucre).toBeNull();
    expect(o.parca(6)).toBe('fener');
    expect(o.kalp).toBe(3);
  });
});

describe('not kipi (yaprak)', () => {
  it('uzun bas yaprak koyar/kaldırır; parçalı hücrede bir şey yapmaz', () => {
    const { o } = kur();
    o.uzunBas(2);
    expect(o.yaprak(2)).toBe(true);
    o.uzunBas(2);
    expect(o.yaprak(2)).toBe(false);
    o.dokun(0);
    o.uzunBas(0);
    expect(o.yaprak(0)).toBe(false);
    expect(o.parca(0)).toBe('fener');
  });
  it('yapraklı hücreye dokunmak yaprağı kaldırır, parça koymaz, ceza yok', () => {
    const { o } = kur();
    o.uzunBas(2);
    o.dokun(2);
    expect(o.yaprak(2)).toBe(false);
    expect(o.parca(2)).toBeNull();
    expect(o.kalp).toBe(3);
  });
  it('not kipi açıkken dokunuş yaprak koyar, parça koymaz', () => {
    const { o } = kur();
    o.notKipiAyarla(true);
    o.dokun(0);
    expect(o.yaprak(0)).toBe(true);
    expect(o.parca(0)).toBeNull();
    o.dokun(0);
    expect(o.yaprak(0)).toBe(false);
    o.notKipiAyarla();
    expect(o.notKipi).toBe(false);
  });
});

describe('geri al / ileri al', () => {
  it('parça ve yaprak hamleleri sınırsız geri ve ileri alınır', () => {
    const { o } = kur();
    o.dokun(0);
    o.uzunBas(2);
    o.dokun(6);
    o.dokun(0); // kaldır
    expect(o.geriAl()).toBe(true);
    expect(o.parca(0)).toBe('fener');
    o.geriAl();
    expect(o.parca(6)).toBeNull();
    o.geriAl();
    expect(o.yaprak(2)).toBe(false);
    o.geriAl();
    expect(o.parca(0)).toBeNull();
    expect(o.geriAl()).toBe(false);
    o.ileriAl();
    o.ileriAl();
    o.ileriAl();
    o.ileriAl();
    expect(o.parca(0)).toBeNull();
    expect(o.parca(6)).toBe('fener');
    expect(o.yaprak(2)).toBe(true);
    expect(o.ileriAl()).toBe(false);
  });
  it('yeni hamle ileri yığınını siler', () => {
    const { o } = kur();
    o.dokun(0);
    o.geriAl();
    o.dokun(6);
    expect(o.ileriAlinabilir).toBe(false);
  });
  it('geri al kaybedilen kalbi geri vermez', () => {
    const { o } = kur();
    o.dokun(0);
    o.dokun(2);
    o.geriAl();
    expect(o.kalp).toBe(2);
    expect(o.parca(0)).toBeNull();
  });
});

describe('bitiş ve yıldız', () => {
  it('yıldız kuralı (kurallar.md 6.5): ipucu → 1, hata → 2, ikisi de yok → 3', () => {
    expect(yildizHesapla({ ipucuSayisi: 0, hataSayisi: 0 })).toBe(3);
    expect(yildizHesapla({ ipucuSayisi: 0, hataSayisi: 2 })).toBe(2);
    expect(yildizHesapla({ ipucuSayisi: 1, hataSayisi: 0 })).toBe(1);
    expect(yildizHesapla({ ipucuSayisi: 1, hataSayisi: 1 })).toBe(1);
  });
  it('kusursuz bitiş 3 yıldız ve cozuldu olayı', () => {
    const { o, olaylar } = kur();
    hepsiniKoy(o);
    expect(o.cozuldu).toBe(true);
    expect(olaylar).toContainEqual({ tur: 'cozuldu', yildiz: 3 });
    expect(o.yildiz).toBe(3);
    o.dokun(0); // çözüldükten sonra hamle yok
    expect(o.parca(0)).toBe('fener');
  });
  it('kalp kaybıyla 2, ipucuyla 1 yıldız', () => {
    const a = kur();
    a.o.dokun(2);
    hepsiniKoy(a.o);
    expect(a.o.yildiz).toBe(2);
    const b = kur();
    b.o.ipucuKullanildi();
    hepsiniKoy(b.o);
    expect(b.o.yildiz).toBe(1);
  });
  it('çözüldükten sonra hamle yok; geri al sonrası da tamamlanır', () => {
    const { o } = kur();
    hepsiniKoy(o, [23]);
    o.dokun(23);
    o.dokun(23); // çözülmüştü; artık hamle kabul edilmez
    expect(o.cozuldu).toBe(true);
    const { o: o2 } = kur();
    hepsiniKoy(o2, [23]);
    o2.uzunBas(22);
    o2.geriAl();
    expect(o2.cozuldu).toBe(false);
    o2.dokun(23);
    expect(o2.cozuldu).toBe(true);
  });
});

describe('usta kipi', () => {
  // Basit ışık: dört yöne düz, yalnızca '.' hücrelerinden geçer.
  const sv = seviyeAyristir(TEMEL);
  const gorunurluk = (h: number, _p: Parca) => {
    const out: number[] = [];
    const r0 = Math.floor(h / 5);
    const c0 = h % 5;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      let r = r0 + dr;
      let c = c0 + dc;
      while (r >= 0 && r < 5 && c >= 0 && c < 5 && sv.hucreler[r * 5 + c] === '.') {
        out.push(r * 5 + c);
        r += dr;
        c += dc;
      }
    }
    return out;
  };

  it('kalp yok, yanlış parçalar tahtada kalır', () => {
    const { o, turler } = kur(TEMEL, { usta: true });
    expect(o.kip).toBe('usta');
    o.dokun(2);
    expect(o.parca(2)).toBe('fener');
    expect(turler()).not.toContain('yanlis');
  });
  it('denetle hatalı hücreleri döndürür ve başarısız denetimi sayar', () => {
    const { o } = kur(TEMEL, { kip: 'usta' });
    o.dokun(0);
    o.dokun(2);
    expect(o.denetle()).toEqual([2]);
    expect(o.basarisizDenetim).toBe(1);
    o.dokun(2);
    expect(o.denetle()).toEqual([]);
    expect(o.basarisizDenetim).toBe(1);
  });
  it('gorunurluk verilirse birbirini gören parçalar da hatalıdır', () => {
    const { o } = kur(TEMEL, { kip: 'usta', gorunurluk });
    o.dokun(0);
    o.dokun(5); // 0 ile aynı sütun, arada engel yok
    expect(o.cakisanlar()).toEqual([0, 5]);
    expect(o.denetle()).toEqual([0, 5]);
  });
  it('çözümle aynı tahta çözülür; yıldız başarısız denetime bağlı', () => {
    const { o } = kur(TEMEL, { kip: 'usta' });
    o.dokun(2);
    o.denetle();
    o.dokun(2);
    hepsiniKoy(o);
    expect(o.cozuldu).toBe(true);
    expect(o.yildiz).toBe(2);
  });
  it('fazla parça varken çözülmüş sayılmaz', () => {
    const { o } = kur(TEMEL, { kip: 'usta' });
    o.dokun(2);
    hepsiniKoy(o);
    expect(o.cozuldu).toBe(false);
    o.dokun(2);
    expect(o.cozuldu).toBe(true);
    expect(o.yildiz).toBe(3);
  });
});

describe('süre ve günlük bulmaca', () => {
  it('süre duraklat/sürdür ile ölçülür, çözülünce durur', () => {
    const { o, saat } = kur();
    saat.ileri(5000);
    o.duraklat();
    saat.ileri(60000);
    expect(o.gecenMs()).toBe(5000);
    o.surdur();
    saat.ileri(1000);
    expect(o.gecenMs()).toBe(6000);
    hepsiniKoy(o);
    saat.ileri(9000);
    expect(o.gecenMs()).toBe(6000);
  });
  it('günlük: kalp yok, her yanlış +10 sn', () => {
    const { o, saat } = kur(TEMEL, { kip: 'gunluk' });
    for (let i = 0; i < 5; i++) o.dokun(2);
    expect(o.kilitli).toBe(false);
    expect(o.kalp).toBe(0);
    expect(o.cezaSaniye).toBe(50);
    saat.ileri(3000);
    expect(o.toplamSaniye()).toBe(53);
    hepsiniKoy(o);
    expect(o.yildiz).toBe(2);
  });
  it('ceza süresi seçenekle değişir', () => {
    const { o } = kur(TEMEL, { kip: 'gunluk', cezaSaniye: 5 });
    o.dokun(2);
    expect(o.cezaSaniye).toBe(5);
  });
});

describe('anlık görüntü', () => {
  it('JSON üzerinden geri yüklenir, geçmiş korunur', () => {
    const { o, saat } = kur();
    o.dokun(0);
    o.dokun(2);
    o.uzunBas(3);
    o.dokun(6);
    o.geriAl();
    o.ipucuKullanildi();
    saat.ileri(4000);
    const json = JSON.stringify(o.anlikGoruntu());

    const { o: y } = kur();
    y.geriYukle(JSON.parse(json));
    expect(y.parca(0)).toBe('fener');
    expect(y.parca(6)).toBeNull();
    expect(y.yaprak(3)).toBe(true);
    expect(y.kalp).toBe(2);
    expect(y.ipucuSayisi).toBe(1);
    expect(y.gecenMs()).toBe(4000);
    expect(y.ileriAl()).toBe(true);
    expect(y.parca(6)).toBe('fener');
    y.geriAl();
    y.geriAl();
    expect(y.yaprak(3)).toBe(false);
  });
  it('oturmamış tür kaydedilmez', () => {
    const { o } = kur(MUMLU);
    o.dokun(6);
    expect(o.anlikGoruntu().parcalar[6]).toBe('.');
  });
  it('başka seviyeye ya da kipe ait görüntü reddedilir', () => {
    const { o } = kur();
    const a = o.anlikGoruntu();
    expect(() => kur(MUMLU).o.geriYukle(a)).toThrow();
    expect(() => kur(TEMEL, { usta: true }).o.geriYukle(a)).toThrow();
    expect(() => kur().o.geriYukle({ ...a, surum: 99 })).toThrow();
  });
});

describe('abonelik', () => {
  it('abonelikten çıkınca olay gelmez', () => {
    const o = yeniOturum(TEMEL);
    let sayi = 0;
    const cik = o.abone(() => sayi++);
    o.dokun(0);
    const once = sayi;
    cik();
    o.dokun(6);
    expect(once).toBeGreaterThan(0);
    expect(sayi).toBe(once);
  });
});
