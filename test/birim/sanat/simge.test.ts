// Uygulama simgesi ve manifest testleri (Ajan 28, istek: ofis/istekler/2026-12-04-27-simge-testi.md).
// Betik içe aktarılınca tarayıcı başlatmaz (ana() yalnızca doğrudan çalıştırılınca çalışır).
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Betiğin tür bildirimi (.d.mts) yok; literal olmayan yol TS7016 hatasını önler, türü burada veriyoruz.
// Bildirim eklenince düz `import { ... } from '../../../sanat/araclar/simge-png.mjs'` yazılabilir.
interface SimgeBetigi {
  maskableYap(svg: string): string;
  pngBoyutu(dosya: string): { en: number; boy: number };
  MASKABLE_OLCEK: number;
}
const betikYolu: string = '../../../sanat/araclar/simge-png.mjs';
const { maskableYap, pngBoyutu, MASKABLE_OLCEK } = (await import(betikYolu)) as SimgeBetigi;

const kok = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const pub = join(kok, 'oyun/public');
const kaynakYolu = join(kok, 'sanat/arayuz/simge.svg');

interface Simge {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

function manifest(): { icons: Simge[] } {
  return JSON.parse(readFileSync(join(pub, 'manifest.webmanifest'), 'utf8')) as { icons: Simge[] };
}

/** PNG yığınlarını dolaşır: IHDR renk türü ve tRNS (saydamlık yığını) var mı. */
function pngSaydamlik(dosya: string): { renkTuru: number; trns: boolean } {
  const b = readFileSync(dosya);
  const renkTuru = b[25]!;
  let trns = false;
  let i = 8;
  while (i + 8 <= b.length) {
    const uzunluk = b.readUInt32BE(i);
    const tur = b.toString('ascii', i + 4, i + 8);
    if (tur === 'tRNS') trns = true;
    if (tur === 'IEND') break;
    i += 12 + uzunluk;
  }
  return { renkTuru, trns };
}

describe('manifest simgeleri', () => {
  it('manifest geçerli JSON ve icons dizisi dolu', () => {
    const m = manifest();
    expect(Array.isArray(m.icons)).toBe(true);
    expect(m.icons.length).toBeGreaterThan(0);
  });

  it('her simge dosyası oyun/public altında var', () => {
    for (const s of manifest().icons) expect(existsSync(join(pub, s.src)), s.src).toBe(true);
  });

  it('PNG simgelerin başlıktaki boyutu sizes ile aynı', () => {
    const pngler = manifest().icons.filter((s) => s.type === 'image/png');
    expect(pngler.length).toBeGreaterThan(0);
    for (const s of pngler) {
      const { en, boy } = pngBoyutu(join(pub, s.src));
      expect(s.sizes.split(/\s+/), s.src).toContain(`${en}x${boy}`);
    }
  });

  it('en az bir any ve bir maskable PNG var', () => {
    const pngler = manifest().icons.filter((s) => s.type === 'image/png');
    const amac = (s: Simge) => (s.purpose ?? 'any').split(/\s+/);
    expect(pngler.some((s) => amac(s).includes('any'))).toBe(true);
    expect(pngler.some((s) => amac(s).includes('maskable'))).toBe(true);
  });
});

describe('simge PNG dosyaları', () => {
  const beklenen: [string, number][] = [
    ['simge-192.png', 192],
    ['simge-512.png', 512],
    ['simge-maskable-512.png', 512],
    ['apple-touch-icon-180.png', 180],
    ['favicon-32.png', 32],
  ];
  for (const [ad, boyut] of beklenen) {
    it(`${ad} var ve ${boyut}x${boyut}`, () => {
      const yol = join(pub, 'simgeler', ad);
      expect(existsSync(yol)).toBe(true);
      expect(pngBoyutu(yol)).toEqual({ en: boyut, boy: boyut });
    });
  }

  it('maskable ve apple PNG saydamlıksız (renk türü RGB, tRNS yok)', () => {
    for (const ad of ['simge-maskable-512.png', 'apple-touch-icon-180.png']) {
      const { renkTuru, trns } = pngSaydamlik(join(pub, 'simgeler', ad));
      // 4: gri+alfa, 6: RGBA. 0/2/3 türlerinde saydamlık yalnızca tRNS yığınıyla gelir.
      expect([0, 2, 3], ad).toContain(renkTuru);
      expect(trns, ad).toBe(false);
    }
  });

  it('pngBoyutu PNG olmayan dosyayı reddeder', () => {
    expect(() => pngBoyutu(kaynakYolu)).toThrow();
  });
});

describe('maskable dönüşümü', () => {
  const kaynak = readFileSync(kaynakYolu, 'utf8');
  const sonuc: string = maskableYap(kaynak);

  it('zemin rect üzerinde rx yok, clip-path yok, içerik küçültülmüş', () => {
    const zemin = /<g id="zemin">[\s\S]*?<rect[^>]*>/.exec(sonuc);
    expect(zemin).not.toBeNull();
    expect(zemin![0]).not.toMatch(/\srx="/);
    expect(sonuc).not.toContain('clip-path');
    expect(sonuc).toMatch(new RegExp(`<g id="icerik" transform="[^"]*scale\\(${MASKABLE_OLCEK}\\)">`));
  });

  it('4x4 tahta köşesi %80 güvenli dairenin içinde', () => {
    // Tahta 64..448: köşe merkezden (256) 192 birim uzakta (her eksende).
    expect(192 * MASKABLE_OLCEK * Math.SQRT2).toBeLessThanOrEqual(204.8);
  });

  it('içerik grubu bulunamazsa hata verir', () => {
    expect(() => maskableYap('<svg></svg>')).toThrow();
  });

  it('oyun/public/simge-maskable.svg kaynaktan üretilenle aynı', () => {
    expect(readFileSync(join(pub, 'simge-maskable.svg'), 'utf8')).toBe(sonuc);
  });
});

describe('kaynak tutarlılığı', () => {
  it('oyun/public/simge.svg = sanat/arayuz/simge.svg', () => {
    expect(readFileSync(join(pub, 'simge.svg'), 'utf8')).toBe(readFileSync(kaynakYolu, 'utf8'));
  });
});
