// Günlük hediye hakları (gunlukHaklar.gunlukHediye / gunlukHediyeReklam) V2 şemasında (Ajan 16).
// Değerler meta katmanının gerçek yazma fonksiyonlarıyla üretilir; biçim tahmin edilmez.
import { describe, expect, it } from 'vitest';
import { enYeniyeTasi } from '../../../oyun/src/kayit/gecis.ts';
import { KAYIT_SURUM, kayitDenetle, kayitTamamla, yeniKayit, type Kayit } from '../../../oyun/src/kayit/sema.ts';
import { kayittanYedek, yedektenKayit } from '../../../oyun/src/kayit/yedek.ts';
import { gunlukHediyeAl, gunlukHediyeDurumu, gunlukHediyeReklamEkAl } from '../../../oyun/src/meta/odul.ts';

const GUN = 20261204;
const kopya = (x: unknown) => JSON.parse(JSON.stringify(x)) as Record<string, unknown>;

describe('günlük hediye hakları şemada', () => {
  it('yeni kayıt iki hakkı "alınmadı" varsayılanıyla taşır ve denetimden geçer', () => {
    const k = yeniKayit();
    expect(k.gunlukHaklar.gunlukHediye).toEqual({ gun: null, sayi: 0 });
    expect(k.gunlukHaklar.gunlukHediyeReklam).toEqual({ gun: null, sayi: 0 });
    expect(kayitDenetle(k)).toEqual([]);
  });

  it('alanları olmayan eski V2 kaydı açılır, sürüm artmaz, diğer haklar korunur', () => {
    const k = yeniKayit();
    k.gunlukHaklar.seriKurtarma = { gun: 20261203, sayi: 1 };
    k.ekonomi.isik = 777;
    const ham = kopya(k);
    const gh = ham.gunlukHaklar as Record<string, unknown>;
    delete gh.gunlukHediye;
    delete gh.gunlukHediyeReklam;
    expect(kayitDenetle(ham)).toContain('gunlukHaklar.gunlukHediye');
    const acik = enYeniyeTasi(ham);
    expect(acik.surum).toBe(KAYIT_SURUM);
    expect(KAYIT_SURUM).toBe(2);
    expect(acik.gunlukHaklar.gunlukHediye).toEqual({ gun: null, sayi: 0 });
    expect(acik.gunlukHaklar.gunlukHediyeReklam).toEqual({ gun: null, sayi: 0 });
    expect(acik.gunlukHaklar.seriKurtarma).toEqual({ gun: 20261203, sayi: 1 });
    expect(acik.ekonomi.isik).toBe(777);
    expect(gunlukHediyeDurumu(acik, GUN)).toMatchObject({ bedavaAlindi: false, reklamEkAlindi: false });
  });

  it('meta katmanının yazdığı değer tamamlama ve yeniden yüklemede korunur', () => {
    const k = yeniKayit();
    gunlukHediyeAl(k, GUN);
    gunlukHediyeReklamEkAl(k, GUN);
    const ham = kayitTamamla(kopya(k));
    expect(kayitDenetle(ham)).toEqual([]);
    const geri = enYeniyeTasi(kopya(k));
    expect(geri.gunlukHaklar.gunlukHediye).toEqual({ gun: GUN, sayi: 1 });
    expect(gunlukHediyeDurumu(geri, GUN)).toMatchObject({ bedavaAlindi: true, reklamEkAlindi: true });
  });

  it('denetim bozuk hediye hakkını yakalar', () => {
    for (const bozuk of ['x', null, { gun: 'dun', sayi: 1 }, { gun: null, sayi: -1 }, { gun: null }]) {
      const ham = kopya(yeniKayit());
      (ham.gunlukHaklar as Record<string, unknown>).gunlukHediyeReklam = bozuk;
      expect(kayitDenetle(ham)).toEqual(['gunlukHaklar.gunlukHediyeReklam']);
    }
  });

  it('bozuk hediye hakkı kaydı reddettirmez: varsayılana düşer, ilerleme kalır', () => {
    const k = yeniKayit();
    k.ilerleme['d1-s1'] = { yildiz: 3, cozuldu: true, deneme: 1 };
    const ham = kopya(k);
    const gh = ham.gunlukHaklar as Record<string, unknown>;
    gh.gunlukHediye = 'bozuk';
    gh.gunlukHediyeReklam = { gun: GUN, sayi: Number.NaN };
    const acik = enYeniyeTasi(ham);
    expect(acik.gunlukHaklar.gunlukHediye).toEqual({ gun: null, sayi: 0 });
    expect(acik.gunlukHaklar.gunlukHediyeReklam).toEqual({ gun: null, sayi: 0 });
    expect(acik.ilerleme['d1-s1']).toEqual({ yildiz: 3, cozuldu: true, deneme: 1 });
  });

  it('yedek dışa/içe aktarmada iki hak korunur', () => {
    const k = yeniKayit();
    gunlukHediyeAl(k, GUN);
    gunlukHediyeReklamEkAl(k, GUN);
    const geri: Kayit = yedektenKayit(kayittanYedek(k));
    expect(geri.gunlukHaklar.gunlukHediye).toEqual({ gun: GUN, sayi: 1 });
    expect(geri.gunlukHaklar.gunlukHediyeReklam).toEqual({ gun: GUN, sayi: 1 });
    expect(gunlukHediyeDurumu(geri, GUN)).toMatchObject({ bedavaAlindi: true, reklamEkAlindi: true });
    expect(gunlukHediyeAl(geri, GUN)).toBe(0);
  });

  it('alanları olmayan eski V2 yedeği içe aktarılır', () => {
    const ham = kopya(yeniKayit());
    const gh = ham.gunlukHaklar as Record<string, unknown>;
    delete gh.gunlukHediye;
    delete gh.gunlukHediyeReklam;
    const geri = yedektenKayit(kayittanYedek(ham as unknown as Kayit));
    expect(geri.gunlukHaklar.gunlukHediye).toEqual({ gun: null, sayi: 0 });
  });
});
