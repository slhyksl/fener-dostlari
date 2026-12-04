// Sürüm akışı (Ajan 22): npm run surum -- <yeni> "<tr yenilik>" "<en yenilik>" ["<tr 2>" "<en 2>" ...]
// Günceller: oyun/public/surum.json, kök package.json (ve varsa package-lock.json) sürümü, DEGISIKLIKLER.md.
// Yeni sürüm şimdikinden büyük olmalı; her yayında oyuncunun fark edeceği en az bir yenilik yazılır (şartname 4.1).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KALIP = /^(\d+)\.(\d+)\.(\d+)$/;

/** a < b → -1, eşit → 0, a > b → 1. */
export function karsilastir(a, b) {
  const pa = KALIP.exec(a);
  const pb = KALIP.exec(b);
  if (!pa || !pb) throw new Error(`geçersiz sürüm: ${!pa ? a : b}`);
  for (let i = 1; i <= 3; i++) {
    const d = Number(pa[i]) - Number(pb[i]);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** Komut satırı argümanlarını ayrıştırır. */
export function argumanlariAyristir(argv) {
  const [yeni, ...maddeler] = argv;
  if (!yeni || !KALIP.test(yeni)) throw new Error('kullanım: npm run surum -- <MAJOR.MINOR.PATCH> "<tr yenilik>" "<en yenilik>" [...]');
  if (maddeler.length === 0 || maddeler.length % 2 !== 0) throw new Error('her yenilik için bir Türkçe ve bir İngilizce metin gerekir (çiftler hâlinde)');
  const tr = [];
  const en = [];
  for (let i = 0; i < maddeler.length; i += 2) {
    const a = maddeler[i].trim();
    const b = maddeler[i + 1].trim();
    if (!a || !b) throw new Error('boş yenilik metni');
    tr.push(a);
    en.push(b);
  }
  return { yeni, yenilikler: { tr, en } };
}

/** JSON dosyasında yalnızca en üstteki "version" alanlarını metin olarak değiştirir (biçim korunur). */
function surumAlaniniDegistir(metin, eski, yeni, enFazla) {
  let sayac = 0;
  return metin.replace(/("version":\s*")([^"]*)(")/g, (tam, a, deger, c) => {
    if (sayac >= enFazla || deger !== eski) return tam;
    sayac++;
    return a + yeni + c;
  });
}

/**
 * Sürümü yükseltir. `kok` proje köküdür. Dönen nesne yazılan dosyaları listeler.
 * @param {{ kok: string, yeni: string, yenilikler: { tr: string[], en: string[] }, tarih?: string }} s
 */
export function surumYukselt(s) {
  const tarih = s.tarih ?? new Date().toISOString().slice(0, 10);
  const surumYolu = resolve(s.kok, 'oyun/public/surum.json');
  const paketYolu = resolve(s.kok, 'package.json');
  const kilitYolu = resolve(s.kok, 'package-lock.json');
  const degisiklikYolu = resolve(s.kok, 'DEGISIKLIKLER.md');

  const surum = JSON.parse(readFileSync(surumYolu, 'utf8'));
  const paketMetni = readFileSync(paketYolu, 'utf8');
  const paket = JSON.parse(paketMetni);
  const eski = surum.surum;
  if (karsilastir(s.yeni, eski) <= 0) throw new Error(`yeni sürüm (${s.yeni}) şimdikinden (${eski}) büyük olmalı`);

  const yazilan = [];
  writeFileSync(surumYolu, JSON.stringify({ surum: s.yeni, tarih, yenilikler: s.yenilikler }, null, 2) + '\n');
  yazilan.push(surumYolu);

  writeFileSync(paketYolu, surumAlaniniDegistir(paketMetni, paket.version, s.yeni, 1));
  yazilan.push(paketYolu);

  if (existsSync(kilitYolu)) {
    const kilit = readFileSync(kilitYolu, 'utf8');
    const kilitSurum = JSON.parse(kilit).version;
    // Üst düzey "version" ve packages[""].version: dosyadaki ilk iki eşleşme.
    writeFileSync(kilitYolu, surumAlaniniDegistir(kilit, kilitSurum, s.yeni, 2));
    yazilan.push(kilitYolu);
  }

  const bolum = `## ${s.yeni} — ${tarih}\n${s.yenilikler.tr.map((m) => `- ${m}`).join('\n')}\n`;
  const eskiMetin = existsSync(degisiklikYolu) ? readFileSync(degisiklikYolu, 'utf8') : '# Değişiklikler\n';
  const baslik = /^# .*\n+/.exec(eskiMetin);
  const yeniMetin = baslik
    ? eskiMetin.slice(0, baslik[0].length) + bolum + '\n' + eskiMetin.slice(baslik[0].length)
    : `# Değişiklikler\n\n${bolum}\n${eskiMetin}`;
  writeFileSync(degisiklikYolu, yeniMetin);
  yazilan.push(degisiklikYolu);
  return { eski, yeni: s.yeni, tarih, yazilan };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { yeni, yenilikler } = argumanlariAyristir(process.argv.slice(2));
    const kok = fileURLToPath(new URL('../../', import.meta.url));
    const r = surumYukselt({ kok, yeni, yenilikler });
    console.log(`Sürüm ${r.eski} → ${r.yeni} (${r.tarih})`);
    for (const y of r.yazilan) console.log(`  yazıldı: ${y}`);
  } catch (e) {
    console.error(`HATA ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
