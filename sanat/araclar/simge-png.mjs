// Uygulama simgesi üretimi (Ajan 27): node sanat/araclar/simge-png.mjs
//
// Kaynak: sanat/arayuz/simge.svg (yuvarlak köşeli zemin `<g id="zemin">` + içerik `<g id="icerik">`).
// Çıktılar:
//   oyun/public/simge.svg                      (kaynağın kopyası, purpose any)
//   oyun/public/simge-maskable.svg             (tam kare zemin, içerik %80 güvenli dairenin içinde)
//   oyun/public/simgeler/simge-192.png, simge-512.png         (any, köşeler saydam)
//   oyun/public/simgeler/simge-maskable-512.png               (maskable)
//   oyun/public/simgeler/apple-touch-icon-180.png             (tam kare; iOS köşeyi kendi yuvarlar)
//   oyun/public/simgeler/favicon-32.png
//
// Paket kurmaz: SVG'yi makinedeki başsız Chrome/Edge ile PNG'ye çevirir.
// Tarayıcı yolu FENER_TARAYICI ortam değişkeniyle de verilebilir. Bulunamazsa çıkış kodu 2.
//
// Önizleme kipi: node sanat/araclar/simge-png.mjs --onizleme <çıktı.png> <a.svg> [b.svg ...]
//   her SVG'yi 48, 96, 192 px'de ve maskable dairesel maskeyle yan yana tek görüntüye çizer.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const kok = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Maskable simgede içeriğin küçültme oranı: 4x4 tahtanın köşeleri %80 güvenli dairenin içinde kalır. */
export const MASKABLE_OLCEK = 0.74;

export function tarayiciBul() {
  const aday = [
    process.env.FENER_TARAYICI,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ];
  return aday.find((y) => y && existsSync(y));
}

/**
 * `<g id="zemin">` içindeki yuvarlak köşeli dikdörtgeni tam kareye çevirir ve içeriğin
 * yuvarlak köşe kırpmasını (`clip-path`) kaldırır: zemin artık tuvalin tamamıdır.
 */
function tamKareZemin(svg) {
  return svg
    .replace(/(<g id="zemin">[\s\S]*?<rect[^>]*?)\s+rx="[\d.]+"/, '$1')
    .replace(/<g id="icerik" clip-path="[^"]*">/, '<g id="icerik">');
}

/** Maskable: tam kare zemin, içerik merkez etrafında MASKABLE_OLCEK ile küçültülür. */
export function maskableYap(svg) {
  const o = MASKABLE_OLCEK;
  const k = (256 * (1 - o)).toFixed(2);
  const sonuc = tamKareZemin(svg).replace(
    /<g id="icerik">([\s\S]*)<\/g>\s*<\/svg>\s*$/,
    (_, ic) => `<g id="icerik" transform="translate(${k} ${k}) scale(${o})">${ic}</g>\n</svg>\n`,
  );
  if (!sonuc.includes(`scale(${o})`)) throw new Error('maskable: <g id="icerik"> bulunamadı');
  return sonuc;
}

/** Apple dokunmatik simgesi: tam kare zemin (iOS köşeyi kendisi yuvarlar, saydamlığı siyaha çevirir). */
export function appleYap(svg) {
  return tamKareZemin(svg);
}

const veri = (s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;

function ekranGoruntusu(tarayici, html, en, boy, cikti) {
  const gecici = mkdtempSync(join(tmpdir(), 'fener-simge-'));
  try {
    const sayfa = join(gecici, 'sayfa.html');
    writeFileSync(sayfa, html);
    mkdirSync(dirname(cikti), { recursive: true });
    execFileSync(
      tarayici,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--default-background-color=00000000',
        `--user-data-dir=${join(gecici, 'profil')}`,
        `--window-size=${en},${boy}`,
        `--screenshot=${resolve(cikti)}`,
        pathToFileURL(sayfa).href,
      ],
      { stdio: 'ignore', timeout: 60000 },
    );
    if (!existsSync(cikti)) throw new Error(`ekran görüntüsü çıkmadı: ${cikti}`);
  } finally {
    rmSync(gecici, { recursive: true, force: true });
  }
}

/** PNG başlığından en/boy okur (IHDR). */
export function pngBoyutu(dosya) {
  const b = readFileSync(dosya);
  if (b.toString('ascii', 1, 4) !== 'PNG') throw new Error(`PNG değil: ${dosya}`);
  return { en: b.readUInt32BE(16), boy: b.readUInt32BE(20) };
}

function pngCiz(tarayici, svg, boyut, cikti) {
  const html = `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}img{display:block}</style></head><body><img src="${veri(svg)}" width="${boyut}" height="${boyut}"></body></html>`;
  ekranGoruntusu(tarayici, html, boyut, boyut, cikti);
  const { en, boy } = pngBoyutu(cikti);
  if (en !== boyut || boy !== boyut) throw new Error(`${cikti}: beklenen ${boyut}x${boyut}, çıkan ${en}x${boy}`);
}

function onizleme(tarayici, cikti, dosyalar) {
  const boylar = [48, 96, 192];
  let satirlar = '';
  for (const d of dosyalar) {
    const svg = readFileSync(d, 'utf8');
    const m = maskableYap(svg);
    satirlar += `<div class="s"><b>${d.split(/[\\/]/).pop()}</b>`;
    for (const b of boylar) satirlar += `<img src="${veri(svg)}" width="${b}" height="${b}">`;
    satirlar += `<img class="m" src="${veri(m)}" width="96" height="96"><img src="${veri(m)}" width="96" height="96"></div>`;
  }
  const en = 1000;
  const boy = 40 + dosyalar.length * 220;
  const html = `<!doctype html><html><head><style>body{margin:0;padding:16px;background:#e9e6df;font:14px system-ui}.s{display:flex;align-items:center;gap:24px;height:212px}.s b{width:150px}.m{border-radius:50%}</style></head><body>${satirlar}</body></html>`;
  ekranGoruntusu(tarayici, html, en, boy, cikti);
}

function ana() {
  const tarayici = tarayiciBul();
  if (!tarayici) {
    console.error('Chrome ya da Edge bulunamadı. FENER_TARAYICI ortam değişkeniyle yol verin.');
    process.exit(2);
  }
  const arg = process.argv.slice(2);
  if (arg[0] === '--onizleme') {
    onizleme(tarayici, arg[1], arg.slice(2));
    console.log(`önizleme: ${arg[1]}`);
    return;
  }
  const kaynak = readFileSync(join(kok, 'sanat/arayuz/simge.svg'), 'utf8');
  const pub = join(kok, 'oyun/public');
  const klasor = join(pub, 'simgeler');
  const maskable = maskableYap(kaynak);
  const apple = appleYap(kaynak);
  writeFileSync(join(pub, 'simge.svg'), kaynak);
  writeFileSync(join(pub, 'simge-maskable.svg'), maskable);
  const isler = [
    [kaynak, 192, 'simge-192.png'],
    [kaynak, 512, 'simge-512.png'],
    [maskable, 512, 'simge-maskable-512.png'],
    [apple, 180, 'apple-touch-icon-180.png'],
    [kaynak, 32, 'favicon-32.png'],
  ];
  for (const [svg, boyut, ad] of isler) {
    const yol = join(klasor, ad);
    pngCiz(tarayici, svg, boyut, yol);
    console.log(`${ad}\t${boyut}x${boyut}\t${statSync(yol).size} bayt`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) ana();
