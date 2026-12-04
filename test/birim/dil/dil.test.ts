import { describe, it, expect, afterEach } from 'vitest';
import {
  t,
  dilSec,
  aktifDil,
  varsayilanDil,
  yerlestir,
  sozluk,
  DILLER,
  KAYNAK_DIL,
} from '../../../oyun/src/dil/dil.ts';

const metinAnahtarlari = (kod: (typeof DILLER)[number]) =>
  Object.keys(sozluk(kod)).filter((k) => !k.startsWith('_')).sort();
const yerTutucular = (m: unknown) => [...JSON.stringify(m).matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort();

afterEach(() => {
  dilSec('tr');
});

describe('sözlükler', () => {
  it('her dil kaynak dil ile aynı anahtar kümesine sahip', () => {
    for (const kod of DILLER) expect(metinAnahtarlari(kod)).toEqual(metinAnahtarlari(KAYNAK_DIL));
  });
  it('anahtarlar noktalı ad alanı biçiminde', () => {
    for (const k of metinAnahtarlari(KAYNAK_DIL)) expect(k).toMatch(/^[a-z][A-Za-z0-9]*(\.[a-z][A-Za-z0-9]*)+$/);
  });
  it('her çevirinin yer tutucuları kaynakla aynı', () => {
    const en = sozluk(KAYNAK_DIL);
    for (const kod of DILLER)
      for (const k of metinAnahtarlari(kod)) expect(yerTutucular(sozluk(kod)[k]), `${kod}:${k}`).toEqual(yerTutucular(en[k]));
  });
  it('çoğul nesnelerde other zorunlu', () => {
    for (const kod of DILLER)
      for (const m of Object.values(sozluk(kod))) if (typeof m !== 'string') expect(typeof m.other).toBe('string');
  });
  it('tr ve en işaretsiz (elle yazılmış); kaynak dil en', () => {
    expect(KAYNAK_DIL).toBe('en');
    expect(sozluk('en')._not).toBeUndefined();
    expect(sozluk('tr')._not).toBeUndefined();
  });
});

describe('t()', () => {
  it('etkin dilde metin verir, dil değişince değişir', () => {
    dilSec('tr');
    expect(aktifDil()).toBe('tr');
    expect(t('oyun.geriAl')).toBe('Geri al');
    dilSec('en');
    expect(t('oyun.geriAl')).toBe('Undo');
  });
  it('desteklenmeyen dil seçilmez', () => {
    dilSec('en');
    expect(dilSec('xx')).toBe(false);
    expect(aktifDil()).toBe('en');
  });
  it('yer tutucu doldurulur', () => {
    dilSec('tr');
    expect(t('oyun.seviye', { no: 12 })).toBe('Seviye 12');
    expect(yerlestir('{a} ve {b}', { a: 1 })).toBe('1 ve {b}');
  });
  it('çoğul biçim sayıya göre seçilir', () => {
    dilSec('en');
    expect(t('sonuc.yildiz', { sayi: 1 })).toBe('1 star');
    expect(t('sonuc.yildiz', { sayi: 3 })).toBe('3 stars');
    dilSec('tr');
    expect(t('sonuc.yildiz', { sayi: 3 })).toBe('3 yıldız');
  });
  it('bilinmeyen anahtar ve meta anahtar kendisine düşer', () => {
    expect(t('yok.boyle')).toBe('yok.boyle');
    expect(t('_not')).toBe('_not');
  });
});

describe('varsayılan dil', () => {
  it('Türkçe tarayıcıda tr, diğerlerinde en', () => {
    expect(varsayilanDil(['tr-TR', 'en'])).toBe('tr');
    expect(varsayilanDil(['tr'])).toBe('tr');
    expect(varsayilanDil(['de-DE', 'tr'])).toBe('en');
    expect(varsayilanDil(['en-US'])).toBe('en');
    expect(varsayilanDil([])).toBe('en');
  });
});
