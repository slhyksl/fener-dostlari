import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { surumBilgisiDenetle, surumGecerli, surumKarsilastir, yeniliklerSec, type SurumBilgisi } from '../../../oyun/src/guncelleme/surum.ts';
import { SW_BEKLEMEYI_ATLA, derlemeSurumu } from '../../../oyun/src/guncelleme/denetleyici.ts';
import { BEKLEMEYI_ATLA } from '../../../oyun/src/guncelleme/sw-mantik.ts';
import { acilisYenilikleri } from '../../../oyun/src/guncelleme/index.ts';

const bilgi: SurumBilgisi = {
  surum: '0.3.0',
  tarih: '2026-12-05',
  yenilikler: { tr: ['Yeni dünya'], en: ['New world'] },
};

describe('sürüm karşılaştırma', () => {
  it('sayısal karşılaştırır (sözlük sırası değil)', () => {
    expect(surumKarsilastir('0.10.0', '0.9.9')).toBe(1);
    expect(surumKarsilastir('1.0.0', '1.0.0')).toBe(0);
    expect(surumKarsilastir('1.2.3', '1.2.4')).toBe(-1);
    expect(surumKarsilastir('2.0.0', '10.0.0')).toBe(-1);
  });
  it('null ve bozuk sürüm her geçerli sürümden eskidir', () => {
    expect(surumKarsilastir(null, '0.0.1')).toBe(-1);
    expect(surumKarsilastir('0.0.1', undefined)).toBe(1);
    expect(surumKarsilastir('v1.0', '0.0.1')).toBe(-1);
    expect(surumKarsilastir(null, 'bozuk')).toBe(0);
  });
  it('biçim denetimi', () => {
    expect(surumGecerli('1.2.3')).toBe(true);
    expect(surumGecerli('1.2')).toBe(false);
    expect(surumGecerli('1.2.3-beta')).toBe(false);
  });
});

describe('surum.json şeması', () => {
  it('depodaki surum.json geçerli', () => {
    const d = JSON.parse(readFileSync(new URL('../../../oyun/public/surum.json', import.meta.url), 'utf8'));
    expect(surumBilgisiDenetle(d)).toEqual([]);
  });
  it('eksik alan ve boş yenilik reddedilir', () => {
    expect(surumBilgisiDenetle({ surum: '1.0.0', tarih: '2026-12-04' })).toContain('yenilikler nesne değil');
    expect(surumBilgisiDenetle({ ...bilgi, yenilikler: { tr: [], en: ['x'] } }).length).toBeGreaterThan(0);
    expect(surumBilgisiDenetle({ ...bilgi, yenilikler: { tr: ['x'] } })).toContain('yenilikler.en yok');
    expect(surumBilgisiDenetle('metin')).toEqual(['nesne değil']);
  });
});

describe('Yenilikler seçimi', () => {
  it('ilk kurulumda (null) pencere açılmaz', () => {
    expect(yeniliklerSec(bilgi, null, 'tr')).toBeNull();
  });
  it('eski sürümden gelende istenen dilde maddeler', () => {
    expect(yeniliklerSec(bilgi, '0.2.0', 'tr')).toEqual({ surum: '0.3.0', tarih: '2026-12-05', maddeler: ['Yeni dünya'] });
  });
  it('bilinmeyen dilde İngilizceye düşer', () => {
    expect(yeniliklerSec(bilgi, '0.2.0', 'ja')?.maddeler).toEqual(['New world']);
  });
  it('aynı ya da daha yeni sürüm görüldüyse açılmaz', () => {
    expect(yeniliklerSec(bilgi, '0.3.0', 'tr')).toBeNull();
    expect(yeniliklerSec(bilgi, '0.4.0', 'tr')).toBeNull();
  });
  it('geliştirmede (gömülü sürüm yok) hiçbir şey gösterilmez ve işaretlenmez', () => {
    expect(derlemeSurumu().surum).toBe('0.0.0');
    expect(acilisYenilikleri('0.1.0', 'tr')).toEqual({ yenilikler: null, isaretle: null });
  });
});

describe('sayfa ↔ servis çalışanı iletisi', () => {
  it('iki taraftaki sabit aynı', () => {
    expect(SW_BEKLEMEYI_ATLA).toBe(BEKLEMEYI_ATLA);
  });
});
