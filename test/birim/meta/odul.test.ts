import { describe, it, expect } from 'vitest';
import { kayitDenetle, yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import { kayitTamamla } from '../../../oyun/src/kayit/sema.ts';
import {
  EKONOMI,
  Meta,
  gunNoUtc,
  gunlukHediyeAl,
  gunlukHediyeDurumu,
  gunlukHediyeReklamEkAl,
  ikiKatEki,
  ipucuEkle,
  seviyeKimligi,
} from '../../../oyun/src/meta/index.ts';
import ekonomiJson from '../../../tasarim/ekonomi/ekonomi.json';

function sahip(k: Kayit) {
  return { kayit: k, degistir: (f: (x: Kayit) => void) => f(k) };
}

describe('seviye sonu ×2', () => {
  it('ek, ekonomi.json çarpanıyla seviye kazancı kadar', () => {
    expect(EKONOMI.kazanc.seviyeSonuReklamCarpani).toBe(ekonomiJson.kazanc.seviyeSonuReklamCarpani);
    expect(ikiKatEki(5)).toBe(5 * (ekonomiJson.kazanc.seviyeSonuReklamCarpani - 1));
    expect(ikiKatEki(0)).toBe(0);
  });

  it('yalnızca seviye kazancını ikiye katlar, bitiş başına bir kez', () => {
    const k = yeniKayit();
    const m = new Meta(sahip(k));
    const id = seviyeKimligi(1, 1);
    const s = m.seviyeBitti({ id, yildiz: 3, kalpAlindi: false });
    const once = k.ekonomi.isik;
    expect(m.ikiKatTeklifi(id)).toBe(s.isikSeviye);
    expect(m.ikiKatTeklifi(seviyeKimligi(1, 2))).toBe(0);
    expect(m.isikIkiKat(seviyeKimligi(1, 2))).toBe(0);
    expect(m.isikIkiKat(id)).toBe(s.isikSeviye);
    expect(k.ekonomi.isik).toBe(once + s.isikSeviye);
    // İkinci kez verilmez.
    expect(m.ikiKatTeklifi(id)).toBe(0);
    expect(m.isikIkiKat(id)).toBe(0);
    expect(k.ekonomi.isik).toBe(once + s.isikSeviye);
  });

  it('dünya bitişi ve albüm ışığı katlanmaz', () => {
    const k = yeniKayit();
    for (let no = 1; no < 75; no++) k.ilerleme[seviyeKimligi(1, no)] = { yildiz: 3, cozuldu: true, deneme: 1 };
    const m = new Meta(sahip(k));
    const id = seviyeKimligi(1, 75);
    const s = m.seviyeBitti({ id, yildiz: 3, kalpAlindi: false });
    expect(s.isikDunya).toBeGreaterThan(0);
    expect(m.isikIkiKat(id)).toBe(s.isikSeviye);
  });

  it('yeni bitiş eski hakkı düşürür; aynı seviyenin tekrarında yeni hak doğar', () => {
    const k = yeniKayit();
    const m = new Meta(sahip(k));
    const a = seviyeKimligi(1, 1);
    m.seviyeBitti({ id: a, yildiz: 1, kalpAlindi: false });
    m.seviyeBitti({ id: seviyeKimligi(1, 2), yildiz: 1, kalpAlindi: false });
    expect(m.isikIkiKat(a)).toBe(0);
    const t = m.seviyeBitti({ id: a, yildiz: 1, kalpAlindi: false });
    expect(t.isikSeviye).toBe(EKONOMI.kazanc.seviyeTekrar);
    expect(m.isikIkiKat(a)).toBe(EKONOMI.kazanc.seviyeTekrar);
  });
});

describe('günlük hediye', () => {
  it('sabit miktarlar ekonomi.json’dan, önceden görünür', () => {
    const d = gunlukHediyeDurumu(yeniKayit(), 20261204);
    expect(d).toEqual({
      bedava: ekonomiJson.kazanc.gunlukHediye,
      reklamEk: ekonomiJson.kazanc.gunlukHediyeReklamEk,
      bedavaAlindi: false,
      reklamEkAlindi: false,
    });
  });

  it('bedava hediye UTC gününde bir kez; ertesi gün yeniden', () => {
    const k = yeniKayit();
    const i0 = k.ekonomi.isik;
    expect(gunlukHediyeAl(k, 20261204)).toBe(EKONOMI.kazanc.gunlukHediye);
    expect(gunlukHediyeAl(k, 20261204)).toBe(0);
    expect(k.ekonomi.isik).toBe(i0 + EKONOMI.kazanc.gunlukHediye);
    expect(gunlukHediyeDurumu(k, 20261204).bedavaAlindi).toBe(true);
    expect(gunlukHediyeDurumu(k, 20261205).bedavaAlindi).toBe(false);
    expect(gunlukHediyeAl(k, 20261205)).toBe(EKONOMI.kazanc.gunlukHediye);
  });

  it('reklamla ek hediye ayrı sayılır, günde bir kez', () => {
    const k = yeniKayit();
    expect(gunlukHediyeReklamEkAl(k, 20261204)).toBe(EKONOMI.kazanc.gunlukHediyeReklamEk);
    expect(gunlukHediyeReklamEkAl(k, 20261204)).toBe(0);
    expect(gunlukHediyeDurumu(k, 20261204)).toMatchObject({ bedavaAlindi: false, reklamEkAlindi: true });
    expect(gunlukHediyeAl(k, 20261204)).toBe(EKONOMI.kazanc.gunlukHediye);
  });

  it('gün UTC’dir: yerel saat dilimi değil', () => {
    expect(gunNoUtc(new Date('2026-12-04T23:30:00Z'))).toBe(20261204);
    expect(gunNoUtc(new Date('2026-12-05T00:00:00Z'))).toBe(20261205);
  });

  it('Meta saatine göre gün değişir', () => {
    const k = yeniKayit();
    let simdi = new Date('2026-12-04T23:59:00Z');
    const m = new Meta(sahip(k), () => simdi);
    expect(m.gunlukHediyeAl()).toBe(EKONOMI.kazanc.gunlukHediye);
    expect(m.gunlukHediyeAl()).toBe(0);
    expect(m.gunlukHediyeReklamEk()).toBe(EKONOMI.kazanc.gunlukHediyeReklamEk);
    expect(m.gunlukHediye()).toMatchObject({ bedavaAlindi: true, reklamEkAlindi: true });
    simdi = new Date('2026-12-05T00:01:00Z');
    expect(m.gunlukHediye()).toMatchObject({ bedavaAlindi: false, reklamEkAlindi: false });
    expect(m.gunlukHediyeAl()).toBe(EKONOMI.kazanc.gunlukHediye);
  });

  it('kayıt tamamlama ve denetimi hediye alanlarını korur (eski kayıt alanı olmadan açılır)', () => {
    const k = yeniKayit();
    gunlukHediyeAl(k, 20261204);
    const ham = JSON.parse(JSON.stringify(k)) as Record<string, unknown>;
    kayitTamamla(ham);
    expect(kayitDenetle(ham)).toEqual([]);
    const geri = ham as unknown as Kayit;
    expect(gunlukHediyeDurumu(geri, 20261204).bedavaAlindi).toBe(true);
    // Alanı hiç olmayan (eski) kayıt: alınmamış sayılır.
    const eski = yeniKayit();
    expect(gunlukHediyeDurumu(eski, 20261204).bedavaAlindi).toBe(false);
  });

  it('bozuk hediye alanı hata atmaz, alınmamış sayılır', () => {
    const k = yeniKayit();
    (k.gunlukHaklar as unknown as Record<string, unknown>).gunlukHediye = 'bozuk';
    expect(gunlukHediyeDurumu(k, 20261204).bedavaAlindi).toBe(false);
    expect(gunlukHediyeAl(k, 20261204)).toBe(EKONOMI.kazanc.gunlukHediye);
  });
});

describe('ipucu ekleme', () => {
  it('pozitif tam sayı ekler; geçersizde hiçbir şey yapmaz', () => {
    const k = yeniKayit();
    const i0 = k.ekonomi.ipucu;
    expect(ipucuEkle(k, 10)).toBe(10);
    expect(ipucuEkle(k, 0)).toBe(0);
    expect(ipucuEkle(k, -3)).toBe(0);
    expect(ipucuEkle(k, 1.5)).toBe(0);
    expect(k.ekonomi.ipucu).toBe(i0 + 10);
    const m = new Meta(sahip(k));
    expect(m.ipucuEkle(1)).toBe(1);
    expect(m.ipucuStok).toBe(i0 + 11);
  });
});
