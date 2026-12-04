// Seviye sonu ×2 ve günlük hediye: arayüz köprüsü + meta (Ajan 15 / 17). Ödül yalnızca oyuncu düğmeye basıp
// reklam tamamlanınca verilir; yarıda kapatma hiçbir şey kaybettirmez; aynı bitiş/gün ikinci kez ödüllenmez.
import { describe, expect, it } from 'vitest';
import { reklamAyariOlustur, urunKatalogu } from '../../../oyun/src/gelir/ayar.ts';
import { sahteSatinAlma } from '../../../oyun/src/gelir/sahteSatinAlma.ts';
import type { OdulluReklamSonucu } from '../../../oyun/src/gelir/tipler.ts';
import { gelirYoneticisiOlustur } from '../../../oyun/src/gelir/yonetici.ts';
import { yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import { EKONOMI, Meta, seviyeKimligi } from '../../../oyun/src/meta/index.ts';
import { GelirKoprusu, gunlukHediyeSecenekleri, teslimUygula } from '../../../oyun/src/arayuz/gelirKoprusu.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';
import { elleReklam, sahteSaat } from '../gelir/yardimci.ts';

function kur(odullu?: () => OdulluReklamSonucu) {
  const saat = sahteSaat();
  const reklam = elleReklam(odullu);
  const kopru = new GelirKoprusu();
  const katalog = urunKatalogu();
  const y = gelirYoneticisiOlustur({
    reklam: reklam.s,
    satinAlma: sahteSatinAlma({ etkin: false, kalicilar: [] }),
    ayar: reklamAyariOlustur(null),
    katalog,
    depo: null,
    saat: saat.saat,
    odulVer: kopru.odulVer,
    teslimEt: () => undefined,
  });
  kopru.bagla(y);
  const k: Kayit = yeniKayit();
  const meta = new Meta({ kayit: k, degistir: (f) => f(k) }, () => new Date(saat.saat()));
  return { kopru, meta, k };
}

describe('seviye sonu ×2 bağlantısı', () => {
  it('reklam tamamlanınca seviye kazancı kadar ışık eklenir; aynı bitiş ikinci kez ödüllenmez', async () => {
    const { kopru, meta, k } = kur();
    const id = seviyeKimligi(1, 1);
    const s = meta.seviyeBitti({ id, yildiz: 3, kalpAlindi: false });
    const once = k.ekonomi.isik;
    expect(kopru.kalan('seviyeSonuIkiKat')).toBeGreaterThan(0);
    const d = await kopru.izle('seviyeSonuIkiKat', () => meta.isikIkiKat(id) > 0, `${id}#1`);
    expect(d).toBe('odul');
    expect(k.ekonomi.isik).toBe(once + s.isikSeviye);
    // İkinci deneme: meta teklif vermez (düğme görünmez); zorlansa da ödül uygulanmaz.
    expect(meta.ikiKatTeklifi(id)).toBe(0);
    const d2 = await kopru.izle('seviyeSonuIkiKat', () => meta.isikIkiKat(id) > 0, `${id}#2`);
    expect(d2).not.toBe('odul');
    expect(k.ekonomi.isik).toBe(once + s.isikSeviye);
  });

  it('yarıda kapatılan reklam: ışık eklenmez, kazanılan ışık kaybolmaz, teklif sürer', async () => {
    const { kopru, meta, k } = kur(() => ({ durum: 'yarida' }));
    const id = seviyeKimligi(1, 1);
    const s = meta.seviyeBitti({ id, yildiz: 2, kalpAlindi: false });
    const once = k.ekonomi.isik;
    const d = await kopru.izle('seviyeSonuIkiKat', () => meta.isikIkiKat(id) > 0, `${id}#1`);
    expect(d).toBe('yarida');
    expect(k.ekonomi.isik).toBe(once);
    expect(meta.ikiKatTeklifi(id)).toBe(s.isikSeviye);
  });
});

describe('günlük hediye bağlantısı', () => {
  it('seçenekler: bedava alınmadıysa; reklam yalnızca ek alınmadıysa ve hak varsa', () => {
    const d = { bedava: 10, reklamEk: 10, bedavaAlindi: false, reklamEkAlindi: false };
    expect(gunlukHediyeSecenekleri(d, 1)).toEqual({ bedava: true, reklam: true });
    expect(gunlukHediyeSecenekleri(d, 0)).toEqual({ bedava: true, reklam: false });
    expect(gunlukHediyeSecenekleri({ ...d, bedavaAlindi: true, reklamEkAlindi: true }, 1)).toEqual({ bedava: false, reklam: false });
  });

  it('bedava hediye + reklamla ek: ikisi de günde bir kez', async () => {
    const { kopru, meta, k } = kur();
    const i0 = k.ekonomi.isik;
    expect(meta.gunlukHediyeAl()).toBe(EKONOMI.kazanc.gunlukHediye);
    expect(kopru.kalan('gunlukHediye')).toBe(1);
    const d = await kopru.izle('gunlukHediye', () => meta.gunlukHediyeReklamEk() > 0);
    expect(d).toBe('odul');
    expect(k.ekonomi.isik).toBe(i0 + EKONOMI.kazanc.gunlukHediye + EKONOMI.kazanc.gunlukHediyeReklamEk);
    expect(kopru.kalan('gunlukHediye')).toBe(0);
    expect(gunlukHediyeSecenekleri(meta.gunlukHediye(), kopru.kalan('gunlukHediye'))).toEqual({ bedava: false, reklam: false });
  });
});

describe('satın alma teslimi meta ipucuEkle ile', () => {
  it('ipucu eklenir; geri yüklemede (ipucu 0) eklenmez', () => {
    const k = yeniKayit();
    const i0 = k.ekonomi.ipucu;
    const tes = { urunId: 'ipucu-kucuk', islemKimligi: 'i1', ipucu: 10, kozmetik: [], gecisReklamiKapali: false, geriYukleme: false };
    teslimUygula(k, tes);
    teslimUygula(k, { ...tes, ipucu: 0, geriYukleme: true });
    expect(k.ekonomi.ipucu).toBe(i0 + 10);
  });
});

describe('dil anahtarları', () => {
  it('yeni ödül metinleri her dilde var', () => {
    const anahtarlar = ['odullu.ikiKat', 'odullu.hediye', 'sonuc.ikiKatAlindi', 'hediye.baslik', 'hediye.metin', 'hediye.al', 'hediye.alindi', 'hediye.verildi'];
    for (const dil of ['tr', 'en'] as const) {
      const s = sozluk(dil) as Record<string, unknown>;
      for (const a of anahtarlar) expect(s[a], `${dil}:${a}`).toBeTruthy();
    }
  });
});
