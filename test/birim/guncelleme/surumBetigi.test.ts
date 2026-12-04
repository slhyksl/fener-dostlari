import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { argumanlariAyristir, surumYukselt } from '../../../oyun/araclar/surum.mjs';
import { surumBilgisiDenetle } from '../../../oyun/src/guncelleme/surum.ts';

const klasorler: string[] = [];
afterEach(() => {
  for (const k of klasorler.splice(0)) rmSync(k, { recursive: true, force: true });
});

function sahteProje(): string {
  const kok = mkdtempSync(join(tmpdir(), 'fd-surum-'));
  klasorler.push(kok);
  mkdirSync(join(kok, 'oyun/public'), { recursive: true });
  writeFileSync(
    join(kok, 'oyun/public/surum.json'),
    JSON.stringify({ surum: '0.2.0', tarih: '2026-12-04', yenilikler: { tr: ['eski'], en: ['old'] } }),
  );
  writeFileSync(
    join(kok, 'package.json'),
    '{\n  "name": "x",\n  "version": "0.2.0",\n  "devDependencies": {\n    "y": "^1.0.0"\n  }\n}\n',
  );
  writeFileSync(
    join(kok, 'package-lock.json'),
    '{\n  "name": "x",\n  "version": "0.1.0",\n  "packages": {\n    "": {\n      "version": "0.1.0"\n    },\n    "node_modules/y": {\n      "version": "0.1.0"\n    }\n  }\n}\n',
  );
  writeFileSync(join(kok, 'DEGISIKLIKLER.md'), '# Değişiklikler\n\n## 0.2.0 — 2026-12-04\n- eski\n');
  return kok;
}

describe('sürüm betiği (npm run surum)', () => {
  it('argümanları tr/en çiftleri olarak ayrıştırır', () => {
    expect(argumanlariAyristir(['0.3.0', 'a', 'b', 'c', 'd'])).toEqual({ yeni: '0.3.0', yenilikler: { tr: ['a', 'c'], en: ['b', 'd'] } });
    expect(() => argumanlariAyristir(['0.3.0', 'yalnız tr'])).toThrow(/çiftler/);
    expect(() => argumanlariAyristir(['v3'])).toThrow(/kullanım/);
    expect(() => argumanlariAyristir(['0.3.0'])).toThrow(/çiftler/);
  });

  it('surum.json, package.json, kilit dosyası ve DEGISIKLIKLER.md güncellenir', () => {
    const kok = sahteProje();
    const r = surumYukselt({ kok, yeni: '0.3.0', yenilikler: { tr: ['Yeni dünya'], en: ['New world'] }, tarih: '2026-12-10' });
    expect(r.eski).toBe('0.2.0');
    const surum = JSON.parse(readFileSync(join(kok, 'oyun/public/surum.json'), 'utf8'));
    expect(surum).toEqual({ surum: '0.3.0', tarih: '2026-12-10', yenilikler: { tr: ['Yeni dünya'], en: ['New world'] } });
    expect(surumBilgisiDenetle(surum)).toEqual([]);
    const paket = readFileSync(join(kok, 'package.json'), 'utf8');
    expect(JSON.parse(paket).version).toBe('0.3.0');
    expect(paket).toContain('"y": "^1.0.0"'); // biçim ve bağımlılıklar korunur
    const kilit = JSON.parse(readFileSync(join(kok, 'package-lock.json'), 'utf8'));
    expect(kilit.version).toBe('0.3.0');
    expect(kilit.packages[''].version).toBe('0.3.0');
    expect(kilit.packages['node_modules/y'].version).toBe('0.1.0'); // bağımlılık sürümüne dokunulmaz
    const d = readFileSync(join(kok, 'DEGISIKLIKLER.md'), 'utf8');
    expect(d).toBe('# Değişiklikler\n\n## 0.3.0 — 2026-12-10\n- Yeni dünya\n\n## 0.2.0 — 2026-12-04\n- eski\n');
  });

  it('eski ya da aynı sürüme izin vermez ve hiçbir dosyayı değiştirmez', () => {
    const kok = sahteProje();
    const once = readFileSync(join(kok, 'oyun/public/surum.json'), 'utf8');
    expect(() => surumYukselt({ kok, yeni: '0.2.0', yenilikler: { tr: ['x'], en: ['x'] } })).toThrow(/büyük olmalı/);
    expect(() => surumYukselt({ kok, yeni: '0.1.9', yenilikler: { tr: ['x'], en: ['x'] } })).toThrow(/büyük olmalı/);
    expect(readFileSync(join(kok, 'oyun/public/surum.json'), 'utf8')).toBe(once);
  });
});
