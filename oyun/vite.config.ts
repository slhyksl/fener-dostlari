import { defineConfig, type Plugin } from 'vite';
import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const kok = fileURLToPath(new URL('..', import.meta.url));

// Uzaktan içerik klasörünü (uzak/) yayın çıktısına kopyalar.
function uzakKopyala(): Plugin {
  return {
    name: 'uzak-kopyala',
    apply: 'build',
    closeBundle() {
      const kaynak = resolve(kok, 'uzak');
      if (existsSync(kaynak)) cpSync(kaynak, resolve(kok, 'dist/uzak'), { recursive: true });
    },
  };
}

export default defineConfig({
  root: resolve(kok, 'oyun'),
  base: './',
  publicDir: resolve(kok, 'oyun/public'),
  build: {
    outDir: resolve(kok, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        ana: resolve(kok, 'oyun/index.html'),
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173 },
  plugins: [uzakKopyala()],
});
