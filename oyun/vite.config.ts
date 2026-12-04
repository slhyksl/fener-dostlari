import { defineConfig, type Plugin } from 'vite';
import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { relative, resolve } from 'node:path';
import { onbellekAdi, onbellekListesi, swDoldur } from './src/guncelleme/liste.ts';

const kok = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(kok, 'dist');

// Derleme anında gömülen sürüm bilgisi (oyun/src/guncelleme/denetleyici.ts derlemeSurumu).
const surumBilgisi = JSON.parse(readFileSync(resolve(kok, 'oyun/public/surum.json'), 'utf8')) as { surum: string };

function dosyalariTopla(klasor: string, taban: string): string[] {
  const cikti: string[] = [];
  for (const ad of readdirSync(klasor)) {
    const yol = resolve(klasor, ad);
    if (statSync(yol).isDirectory()) cikti.push(...dosyalariTopla(yol, taban));
    else cikti.push(relative(taban, yol).replace(/\\/g, '/'));
  }
  return cikti;
}

/**
 * Yayın çıktısını PWA için tamamlar (Ajan 19):
 * 1. oyun/src/guncelleme/sw.ts → dist/sw.js (ayrı giriş, hash'siz ad).
 * 2. uzak/ → dist/uzak/.
 * 3. manifest adı/açıklaması dil dosyasında varsa oradan (pwa.ad, pwa.kisaAd, pwa.aciklama).
 * 4. dist/ dosya listesi + içerik özeti → sw.js içine önbellek listesi ve sürüm adlı önbellek adı.
 * Sıralı olsun diye hepsi tek closeBundle içindedir (closeBundle eklentiler arasında paralel çalışabilir).
 */
function pwa(): Plugin {
  let cikti = dist;
  return {
    name: 'fd-pwa',
    apply: 'build',
    configResolved(c) {
      cikti = resolve(c.root, c.build.outDir);
    },
    buildStart() {
      this.emitFile({ type: 'chunk', id: resolve(kok, 'oyun/src/guncelleme/sw.ts'), fileName: 'sw.js' });
    },
    closeBundle() {
      const uzak = resolve(kok, 'uzak');
      // Yalnızca klasörler ve .json dosyaları (SEMA.md gibi belgeler yayına çıkmaz).
      if (existsSync(uzak))
        cpSync(uzak, resolve(cikti, 'uzak'), { recursive: true, filter: (k) => statSync(k).isDirectory() || k.endsWith('.json') });

      const manifestYolu = resolve(cikti, 'manifest.webmanifest');
      const trYolu = resolve(kok, 'oyun/src/dil/tr.json');
      if (existsSync(manifestYolu) && existsSync(trYolu)) {
        const m = JSON.parse(readFileSync(manifestYolu, 'utf8')) as Record<string, unknown>;
        const tr = JSON.parse(readFileSync(trYolu, 'utf8')) as Record<string, unknown>;
        const eslem: Record<string, string> = { name: 'pwa.ad', short_name: 'pwa.kisaAd', description: 'pwa.aciklama' };
        for (const [alan, anahtar] of Object.entries(eslem)) if (typeof tr[anahtar] === 'string') m[alan] = tr[anahtar];
        writeFileSync(manifestYolu, JSON.stringify(m, null, 2) + '\n');
      }

      const swYolu = resolve(cikti, 'sw.js');
      const liste = onbellekListesi(dosyalariTopla(cikti, cikti));
      const ozet = createHash('sha256');
      for (const d of liste) ozet.update(d).update('\0').update(readFileSync(resolve(cikti, d)));
      ozet.update(readFileSync(swYolu));
      const ad = onbellekAdi(surumBilgisi.surum, ozet.digest('hex'));
      writeFileSync(swYolu, swDoldur(readFileSync(swYolu, 'utf8'), liste, ad));
    },
  };
}

export default defineConfig({
  root: resolve(kok, 'oyun'),
  base: './',
  publicDir: resolve(kok, 'oyun/public'),
  define: {
    __OYUN_SURUM__: JSON.stringify(surumBilgisi),
  },
  build: {
    outDir: dist,
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        ana: resolve(kok, 'oyun/index.html'),
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173 },
  plugins: [pwa()],
});
