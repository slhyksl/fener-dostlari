import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gunlukAdresi, gunlukIsaretiniKaldir, gunlukIstendi } from '../../../oyun/src/guncelleme/adres.ts';

describe('/gunluk adresi', () => {
  it('işaret ve yol algılama', () => {
    expect(gunlukIstendi('https://ornek.github.io/fener-dostlari/?gunluk=1')).toBe(true);
    expect(gunlukIstendi('https://ornek.github.io/fener-dostlari/gunluk/')).toBe(true);
    expect(gunlukIstendi('https://ornek.github.io/fener-dostlari/gunluk')).toBe(true);
    expect(gunlukIstendi('https://ornek.github.io/fener-dostlari/')).toBe(false);
    expect(gunlukIstendi('https://ornek.github.io/fener-dostlari/gunlukler/')).toBe(false);
    expect(gunlukIstendi('bozuk')).toBe(false);
  });
  it('işaret temizlenir, diğer parametreler kalır', () => {
    expect(gunlukIsaretiniKaldir('https://a.b/fd/?gunluk=1&x=2')).toBe('https://a.b/fd/?x=2');
  });
  it('paylaşım bağlantısı oyunun alt yolunu korur', () => {
    expect(gunlukAdresi('https://ornek.github.io/fener-dostlari/')).toBe('https://ornek.github.io/fener-dostlari/gunluk/');
    expect(gunlukAdresi('https://ornek.github.io/fener-dostlari/index.html?gunluk=1')).toBe('https://ornek.github.io/fener-dostlari/gunluk/');
    expect(gunlukAdresi('capacitor://localhost/')).toBeNull();
  });
  it('gunluk/index.html oyunu ?gunluk=1 ile açar (göreli, alt yolda çalışır)', () => {
    const html = readFileSync(new URL('../../../oyun/public/gunluk/index.html', import.meta.url), 'utf8');
    expect(html).toContain("location.replace(new URL('../?gunluk=1', location.href).href)");
    expect(html).toContain('url=../?gunluk=1');
  });
});

describe('manifest', () => {
  const m = JSON.parse(readFileSync(new URL('../../../oyun/public/manifest.webmanifest', import.meta.url), 'utf8'));
  it('alt yolda çalışır: start_url ve scope göreli', () => {
    expect(m.start_url).toBe('./');
    expect(m.scope).toBe('./');
    expect(m.orientation).toBe('portrait');
    expect(m.display).toBe('standalone');
  });
  it('tema renkleri palet.ts ile aynı; any ve maskable simge var', async () => {
    const { DUNYA_PALETLERI } = await import('../../../oyun/src/sanat/palet.ts');
    expect(m.theme_color).toBe(DUNYA_PALETLERI[1].gokUst);
    expect(m.background_color).toBe(DUNYA_PALETLERI[1].gokUst);
    const amaclar = m.icons.map((s: { purpose: string }) => s.purpose);
    expect(amaclar).toContain('any');
    expect(amaclar).toContain('maskable');
  });
});
