import { describe, expect, it } from 'vitest';
import {
  SURUM_ONBELLEK_ONEKI,
  UZAK_ONBELLEK,
  onbellekAdi,
  onbellekListesi,
  silinecekOnbellekler,
  swDoldur,
} from '../../../oyun/src/guncelleme/liste.ts';
import { gezinmeYedekleri, istekTuru } from '../../../oyun/src/guncelleme/sw-mantik.ts';

describe('SW önbellek listesi', () => {
  it('sw.js, surum.json, haritalar, gizli dosyalar ve aylık günlük paketler dışarıda kalır', () => {
    const l = onbellekListesi([
      'index.html',
      'assets\\ana-abc.js',
      'assets/ana-abc.js.map',
      'sw.js',
      'surum.json',
      './manifest.webmanifest',
      'uzak/ayar.json',
      'uzak/gunluk/2026-12.json',
      '.DS_Store',
      'gunluk/index.html',
    ]);
    expect(l).toEqual(['assets/ana-abc.js', 'gunluk/index.html', 'index.html', 'manifest.webmanifest', 'uzak/ayar.json']);
  });
  it('önbellek adı sürüm ve özet içerir; özet değişince ad değişir', () => {
    expect(onbellekAdi('0.2.0', 'abcdef0123456789')).toBe(`${SURUM_ONBELLEK_ONEKI}0.2.0-abcdef0123`);
    expect(onbellekAdi('0.2.0', '1111111111')).not.toBe(onbellekAdi('0.2.0', '2222222222'));
  });
  it('yalnızca eski sürüm önbellekleri silinir; uzak ve yabancı önbellekler kalır', () => {
    const guncel = onbellekAdi('0.3.0', 'bbbbbbbbbb');
    const eski = onbellekAdi('0.2.0', 'aaaaaaaaaa');
    expect(silinecekOnbellekler([eski, guncel, UZAK_ONBELLEK, 'baska-uygulama'], guncel)).toEqual([eski]);
  });
  it('swDoldur yer tutucuları (her tırnak türüyle) doldurur', () => {
    const kod = 'var l=`__FD_ONBELLEK_LISTESI__`,a="__FD_ONBELLEK_ADI__";caches.open(\'__FD_ONBELLEK_ADI__\')';
    const c = swDoldur(kod, ['index.html'], 'fd-surum-1');
    expect(c).toBe('var l=["index.html"],a="fd-surum-1";caches.open("fd-surum-1")');
  });
  it('swDoldur işaret yoksa ya da kod içe aktarma içeriyorsa derlemeyi durdurur', () => {
    expect(() => swDoldur('var a=1', [], 'x')).toThrow(/işareti yok/);
    expect(() => swDoldur('import{a}from"./b.js";"__FD_ONBELLEK_LISTESI__""__FD_ONBELLEK_ADI__"', [], 'x')).toThrow(/aktarma/);
  });
});

describe('SW istek sınıflandırma', () => {
  const kapsam = 'https://ornek.github.io/fener-dostlari/';
  it('türler', () => {
    expect(istekTuru(kapsam + 'surum.json?t=1', 'GET', 'cors', kapsam)).toBe('surum');
    expect(istekTuru(kapsam + 'uzak/ayar.json', 'GET', 'cors', kapsam)).toBe('uzak');
    expect(istekTuru(kapsam + 'uzak/gunluk/2026-12.json', 'GET', 'cors', kapsam)).toBe('uzak');
    expect(istekTuru(kapsam + 'gunluk/', 'GET', 'navigate', kapsam)).toBe('gezinme');
    expect(istekTuru(kapsam + 'assets/ana.js', 'GET', 'no-cors', kapsam)).toBe('varlik');
  });
  it('başka köken, kapsam dışı ve GET dışı istekler SW tarafından ele alınmaz', () => {
    expect(istekTuru('https://baska.org/x.js', 'GET', 'no-cors', kapsam)).toBe('dokunma');
    expect(istekTuru('https://ornek.github.io/baska-proje/', 'GET', 'navigate', kapsam)).toBe('dokunma');
    expect(istekTuru(kapsam + 'x', 'POST', 'cors', kapsam)).toBe('dokunma');
  });
  it('çevrimdışı gezinme yedekleri', () => {
    expect(gezinmeYedekleri(kapsam, kapsam)).toEqual(['index.html']);
    expect(gezinmeYedekleri(kapsam + '?gunluk=1', kapsam)).toEqual(['index.html']);
    expect(gezinmeYedekleri(kapsam + 'gunluk/', kapsam)).toEqual(['gunluk/index.html', 'index.html']);
    expect(gezinmeYedekleri(kapsam + 'olmayan', kapsam)).toEqual(['index.html']);
  });
});
