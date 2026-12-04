import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { reklamAyariOlustur, urunKatalogu } from '../../../oyun/src/gelir/ayar.ts';
import { gelirDurumuOku, yeniGelirDurumu, type GelirDurumu } from '../../../oyun/src/gelir/durum.ts';
import { gecisKarari, kalanOdullu, odulluKarari, type GecisBaglami } from '../../../oyun/src/gelir/reklamPolitikasi.ts';
import { ODULLU_KULLANIMLAR } from '../../../oyun/src/gelir/tipler.ts';
import { ayarDenetle } from '../../../oyun/src/guncelleme/uzakSema.ts';

const eko = JSON.parse(readFileSync('tasarim/ekonomi/ekonomi.json', 'utf8'));
const uzak = JSON.parse(readFileSync('uzak/ayar.json', 'utf8'));
const ayar = reklamAyariOlustur(null);
const GUN = '2027-01-10';
const T0 = Date.UTC(2027, 0, 10, 8);
const DK = 60_000;

/** Geçiş reklamına her bakımdan uygun bir durum ve bağlam. */
function uygunDurum(): GelirDurumu {
  const d = yeniGelirDurumu();
  d.oturumSayisi = 2;
  return d;
}
const uygunBaglam = (b: Partial<GecisBaglami> = {}): GecisBaglami => ({
  an: 'seviyeBitisiSonrasi',
  kip: 'yolculuk',
  cozulenSeviye: 20,
  reklamsiz: false,
  ...b,
});
const karar = (d: GelirDurumu, b: Partial<GecisBaglami> = {}, simdi = T0) => gecisKarari(ayar, d, uygunBaglam(b), simdi, GUN);

describe('reklam ayarı', () => {
  it('ekonomi.json değerlerini okur', () => {
    expect(ayar.gecis).toMatchObject({
      ilkSeviyeSayisi: eko.reklam.gecis.ilkSeviyeSayisi,
      enAzSaniye: eko.reklam.gecis.enAzSaniye,
      enAzSeviye: eko.reklam.gecis.enAzSeviye,
      gundeEnFazla: eko.reklam.gecis.gundeEnFazla,
    });
    expect(ayar.odullu.gundeEnFazla).toBe(eko.reklam.odullu.gundeEnFazla);
    expect(ayar.odullu.kullanimGundeEnFazla.seviyeSonuIkiKat).toBe(eko.reklam.odullu.seviyeSonuIkiKatGundeEnFazla);
    expect(ayar.odullu.kullanimGundeEnFazla.seriKurtarma).toBe(eko.kusursuzSeri.kurtarma.gundeEnFazla);
  });

  it('kullanım listesi ekonomi.json ile aynı', () => {
    expect([...ODULLU_KULLANIMLAR].sort()).toEqual([...eko.reklam.odullu.kullanim].sort());
  });

  it('uzak ayar reklamı seyrekleştirebilir', () => {
    const a = reklamAyariOlustur({
      gecis: { ilkSeviyeSayisi: 30, enAzSaniye: 600, enAzSeviye: 5, gundeEnFazla: 4 },
      odullu: { gundeEnFazla: 10, seviyeSonuIkiKatGundeEnFazla: 2 },
    });
    expect(a.gecis).toMatchObject({ ilkSeviyeSayisi: 30, enAzSaniye: 600, enAzSeviye: 5, gundeEnFazla: 4 });
    expect(a.odullu.gundeEnFazla).toBe(10);
    expect(a.odullu.kullanimGundeEnFazla.seviyeSonuIkiKat).toBe(2);
  });

  it('uzak ayar 2.9 tabanlarının altına inemez (doğrulanmamış girdi bile)', () => {
    const a = reklamAyariOlustur({
      gecis: { ilkSeviyeSayisi: 0, enAzSaniye: 10, enAzSeviye: 1, gundeEnFazla: 99 },
      odullu: { gundeEnFazla: 999, seviyeSonuIkiKatGundeEnFazla: 99 },
    });
    expect(a.gecis).toMatchObject({ ilkSeviyeSayisi: 15, enAzSaniye: 180, enAzSeviye: 3, gundeEnFazla: 8 });
    expect(a.odullu.gundeEnFazla).toBe(20);
    expect(a.odullu.kullanimGundeEnFazla.seviyeSonuIkiKat).toBe(5);
  });

  it('bozuk ekonomi ve bozuk uzak değer tabana düşer', () => {
    const a = reklamAyariOlustur({ gecis: { ilkSeviyeSayisi: NaN } } as never, {});
    expect(a.gecis).toMatchObject({ ilkSeviyeSayisi: 15, enAzSaniye: 180, enAzSeviye: 3, gundeEnFazla: 8 });
  });

  it('depodaki uzak/ayar.json geçerli ve aynı değerleri verir', () => {
    expect(ayarDenetle(uzak)).toEqual([]);
    expect(reklamAyariOlustur(uzak.reklam)).toEqual(ayar);
  });

  it('ürün kataloğu ekonomi.json paketleriyle aynı; reklamsız ve kozmetik kalıcı, ipucu paketi tüketilir', () => {
    const k = urunKatalogu();
    expect(k.map((u) => u.id)).toEqual(eko.satinAlma.paketler.map((p: { id: string }) => p.id));
    const bul = (id: string) => k.find((u) => u.id === id)!;
    expect(bul('reklamsiz').kalici).toBe(true);
    expect(bul('destekci').kalici).toBe(true);
    expect(bul('tema-paketi-mevsimler').kalici).toBe(true);
    expect(bul('ipucu-kucuk').kalici).toBe(false);
    expect(bul('ipucu-kucuk').icerik.ipucu).toBe(10);
  });
});

describe('geçiş reklamı kuralları', () => {
  it('her kural sağlanınca uygun', () => {
    expect(karar(uygunDurum())).toEqual({ uygun: true });
  });

  it('yalnızca seviye bitiş ekranından sonra: başta, ortada, kalp bitince, açılışta, menüde asla', () => {
    for (const an of ['seviyeBasi', 'seviyeOrtasi', 'kalpBitti', 'acilis', 'menu'] as const) {
      expect(karar(uygunDurum(), { an })).toEqual({ uygun: false, neden: 'yanlisAn' });
    }
  });

  it('ilk oturumda hiç', () => {
    const d = uygunDurum();
    d.oturumSayisi = 1;
    expect(karar(d)).toEqual({ uygun: false, neden: 'ilkOturum' });
    d.oturumSayisi = 0;
    expect(karar(d)).toEqual({ uygun: false, neden: 'ilkOturum' });
  });

  it('ilk 15 seviyede hiç; 16. seviyenin bitişinden sonra olabilir', () => {
    expect(karar(uygunDurum(), { cozulenSeviye: 1 })).toEqual({ uygun: false, neden: 'ilkSeviyeler' });
    expect(karar(uygunDurum(), { cozulenSeviye: 15 })).toEqual({ uygun: false, neden: 'ilkSeviyeler' });
    expect(karar(uygunDurum(), { cozulenSeviye: 16 })).toEqual({ uygun: true });
  });

  it('günlük bulmaca ve etkinlik sırasında hiç', () => {
    expect(karar(uygunDurum(), { kip: 'gunluk' })).toEqual({ uygun: false, neden: 'gunlukBulmaca' });
    expect(karar(uygunDurum(), { kip: 'etkinlik' })).toEqual({ uygun: false, neden: 'etkinlik' });
    expect(karar(uygunDurum(), { kip: 'sonsuzOrman' })).toEqual({ uygun: true });
  });

  it('Reklamsız alındıysa hiç', () => {
    expect(karar(uygunDurum(), { reklamsiz: true })).toEqual({ uygun: false, neden: 'reklamsiz' });
  });

  it('iki reklam arası ≥ 3 dk VE ≥ 3 seviye', () => {
    const d = uygunDurum();
    d.sonGecisMs = T0;
    // 3 seviye bitti ama 3 dk dolmadı
    d.sonGecistenBeriSeviye = 3;
    expect(karar(d, {}, T0 + 3 * DK - 1)).toEqual({ uygun: false, neden: 'sureDolmadi' });
    // 3 dk doldu ama 2 seviye
    d.sonGecistenBeriSeviye = 2;
    expect(karar(d, {}, T0 + 3 * DK)).toEqual({ uygun: false, neden: 'seviyeDolmadi' });
    // ikisi de doldu
    d.sonGecistenBeriSeviye = 3;
    expect(karar(d, {}, T0 + 3 * DK)).toEqual({ uygun: true });
    // uzun süre geçse bile seviye şartı aranır
    d.sonGecistenBeriSeviye = 0;
    expect(karar(d, {}, T0 + 600 * DK)).toEqual({ uygun: false, neden: 'seviyeDolmadi' });
  });

  it('saat geri alınırsa süre dolmamış sayılır', () => {
    const d = uygunDurum();
    d.sonGecisMs = T0;
    d.sonGecistenBeriSeviye = 10;
    expect(karar(d, {}, T0 - 3600_000)).toEqual({ uygun: false, neden: 'sureDolmadi' });
  });

  it('ödüllü reklamdan hemen sonra geçiş reklamı yok (peş peşe reklam)', () => {
    const d = uygunDurum();
    d.sonOdulluMs = T0 - 10_000;
    expect(karar(d)).toEqual({ uygun: false, neden: 'odulluSonrasi' });
    d.sonOdulluMs = T0 - ayar.gecis.odulluSonrasiEnAzSaniye * 1000;
    expect(karar(d)).toEqual({ uygun: true });
  });

  it('günde en fazla 8; ertesi gün sayaç sıfırlanır', () => {
    const d = uygunDurum();
    d.gunluk = { gun: GUN, gecis: 8, odullu: 0, kullanim: {}, baglamlar: [] };
    expect(karar(d)).toEqual({ uygun: false, neden: 'gunlukSinir' });
    expect(gecisKarari(ayar, d, uygunBaglam(), T0 + 86_400_000, '2027-01-11')).toEqual({ uygun: true });
  });
});

describe('ödüllü reklam kuralları', () => {
  it('yalnızca oyuncu isteyince', () => {
    expect(odulluKarari(ayar, yeniGelirDurumu(), { kullanim: 'ipucu', oyuncuIstedi: false }, GUN)).toEqual({
      uygun: false,
      neden: 'oyuncuIstemedi',
    });
    expect(odulluKarari(ayar, yeniGelirDurumu(), { kullanim: 'ipucu', oyuncuIstedi: true }, GUN)).toEqual({ uygun: true });
  });

  it('her kullanım açılabilir; ilk oturumda, ilk seviyelerde ve Reklamsız olsa bile (isteğe bağlı kalır)', () => {
    const d = yeniGelirDurumu();
    d.sahipOlunan = ['reklamsiz'];
    for (const k of ODULLU_KULLANIMLAR) expect(odulluKarari(ayar, d, { kullanim: k, oyuncuIstedi: true }, GUN).uygun).toBe(true);
  });

  it('günde toplam en fazla 20', () => {
    const d = yeniGelirDurumu();
    d.gunluk = { gun: GUN, gecis: 0, odullu: 20, kullanim: {}, baglamlar: [] };
    expect(odulluKarari(ayar, d, { kullanim: 'kalp', oyuncuIstedi: true }, GUN)).toEqual({ uygun: false, neden: 'gunlukSinir' });
    expect(kalanOdullu(ayar, d, 'kalp', GUN)).toBe(0);
    // ertesi gün
    expect(odulluKarari(ayar, d, { kullanim: 'kalp', oyuncuIstedi: true }, '2027-01-11').uygun).toBe(true);
    expect(kalanOdullu(ayar, d, 'kalp', '2027-01-11')).toBe(20);
  });

  it('seviye sonu ×2 günde 5, seri kurtarma günde 3, günlük hediye günde 1', () => {
    const d = yeniGelirDurumu();
    d.gunluk = { gun: GUN, gecis: 0, odullu: 9, kullanim: { seviyeSonuIkiKat: 5, seriKurtarma: 3, gunlukHediye: 1 }, baglamlar: [] };
    for (const k of ['seviyeSonuIkiKat', 'seriKurtarma', 'gunlukHediye'] as const) {
      expect(odulluKarari(ayar, d, { kullanim: k, oyuncuIstedi: true }, GUN)).toEqual({ uygun: false, neden: 'kullanimSiniri' });
      expect(kalanOdullu(ayar, d, k, GUN)).toBe(0);
    }
    expect(kalanOdullu(ayar, d, 'ipucu', GUN)).toBe(11);
  });

  it('aynı tek seferlik bağlamda ikinci ödül yok', () => {
    const d = yeniGelirDurumu();
    d.gunluk = { gun: GUN, gecis: 0, odullu: 1, kullanim: { seviyeSonuIkiKat: 1 }, baglamlar: ['seviyeSonuIkiKat:d1-s20#1'] };
    expect(odulluKarari(ayar, d, { kullanim: 'seviyeSonuIkiKat', oyuncuIstedi: true, baglam: 'd1-s20#1' }, GUN)).toEqual({
      uygun: false,
      neden: 'baglamKullanildi',
    });
    expect(odulluKarari(ayar, d, { kullanim: 'seviyeSonuIkiKat', oyuncuIstedi: true, baglam: 'd1-s21#1' }, GUN).uygun).toBe(true);
  });
});

describe('gelir durumu okuma', () => {
  it('bozuk veri varsayılana düşer, hata atmaz', () => {
    for (const ham of [null, 5, 'x', [], { oturumSayisi: -3, gunluk: 'x', verilenIslemler: [1, 'a'] }]) {
      const d = gelirDurumuOku(ham);
      expect(d.surum).toBe(1);
      expect(d.oturumSayisi).toBe(0);
    }
    expect(gelirDurumuOku({ verilenIslemler: [1, 'a'], sahipOlunan: ['reklamsiz', 'reklamsiz', 3] })).toMatchObject({
      verilenIslemler: ['a'],
      sahipOlunan: ['reklamsiz'],
    });
  });

  it('kaydedilmiş durum aynen geri okunur', () => {
    const d = yeniGelirDurumu();
    d.oturumSayisi = 4;
    d.sonGecisMs = T0;
    d.sonGecistenBeriSeviye = 2;
    d.gunluk = { gun: GUN, gecis: 1, odullu: 3, kullanim: { ipucu: 2, kalp: 1 }, baglamlar: ['kalp:x'] };
    d.verilenIslemler = ['a', 'b'];
    d.sahipOlunan = ['reklamsiz'];
    expect(gelirDurumuOku(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});
