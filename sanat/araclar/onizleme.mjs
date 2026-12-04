// Sanat önizlemesi: node sanat/araclar/onizleme.mjs → sanat/onizleme/index.html
// Bütün dostları 4 ifadeyle, bütün karoları 8 dünyada ve arka planları tek sayfada gösterir.
// Her SVG'yi denetler: xmlns, dış referans/yazı tipi/@import yok, XML etiket dengesi.
// Bir denetim bile geçmezse çıkış kodu 1 olur.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dostSvg, DOST_LISTESI, dostAnimasyonCss } from '../../oyun/src/sanat/dostlar.ts';
import { karoSvg, sayiliKutukSvg, dunyaArkaPlanSvg, KOVUK_ISARETLERI } from '../../oyun/src/sanat/ortam.ts';
import { DUNYA_PALETLERI } from '../../oyun/src/sanat/palet.ts';

const kok = dirname(fileURLToPath(import.meta.url));
const cikti = join(kok, '..', 'onizleme');

const hatalar = [];
let sayac = 0;

/** Basit XML dengesi denetimi: açılan her etiket aynı adla kapanmalı. */
function xmlDengeli(s) {
  const yigin = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  let m;
  let son = 0;
  while ((m = re.exec(s))) {
    const arada = s.slice(son, m.index);
    if (arada.includes('<') || arada.includes('>')) return `etiket dışında açı ayracı: ${arada.slice(0, 40)}`;
    son = re.lastIndex;
    const [, kapanis, ad, , kendi] = m;
    if (kendi) continue;
    if (kapanis) {
      const ust = yigin.pop();
      if (ust !== ad) return `beklenen </${ust}>, gelen </${ad}>`;
    } else {
      yigin.push(ad);
    }
  }
  if (s.slice(son).trim()) return 'sonda artık metin';
  if (yigin.length) return `kapanmamış: ${yigin.join(',')}`;
  return '';
}

function denetle(ad, s) {
  sayac++;
  const sorun = [];
  if (!s.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')) sorun.push('xmlns yok');
  if (/https?:\/\/(?!www\.w3\.org\/2000\/svg")/.test(s)) sorun.push('dış adres');
  if (/@import|@font-face|font-family|<text|<image|xlink:href|href=/.test(s)) sorun.push('yazı tipi/dış referans');
  if (/NaN|undefined/.test(s)) sorun.push('NaN/undefined');
  const x = xmlDengeli(s);
  if (x) sorun.push(`XML: ${x}`);
  // id'ye yapılan her url(#...) başvurusu aynı SVG içinde tanımlı olmalı
  for (const [, id] of s.matchAll(/url\(#([^)]+)\)/g)) {
    if (!s.includes(`id="${id}"`)) sorun.push(`tanımsız url(#${id})`);
  }
  if (sorun.length) hatalar.push(`${ad}: ${sorun.join('; ')}`);
  return s;
}

const veri = (s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
const img = (ad, s, boy, sinif = '') => `<figure class="${sinif}"><img src="${veri(denetle(ad, s))}" width="${boy}" height="${boy}" alt="${ad}"><figcaption>${ad}</figcaption></figure>`;

// ---- dostlar
const IFADELER = ['normal', 'sevinc', 'saskin', 'uyku'];
let dostHtml = '';
let aile = '';
for (const d of DOST_LISTESI) {
  if (d.aile !== aile) {
    aile = d.aile;
    dostHtml += `<h3>${aile}</h3>`;
  }
  dostHtml += `<div class="satir"><b>${d.id}<br><small>${d.tur}</small></b>`;
  for (const i of IFADELER) dostHtml += img(`${d.id} ${i}`, dostSvg(d.id, i), 96);
  dostHtml += img(`${d.id} 48px`, dostSvg(d.id, 'normal'), 48, 'kucuk');
  dostHtml += `</div>`;
}
// renkli fener ve bilinmeyen kimlik
let ekHtml = '';
ekHtml += img('kutup-1 A', dostSvg('kutup-1', 'normal', 'A'), 96);
ekHtml += img('kutup-1 B', dostSvg('kutup-1', 'normal', 'B'), 96);
ekHtml += img('bocek-1 A sevinc', dostSvg('bocek-1', 'sevinc', 'A'), 96);
ekHtml += img('bilinmeyen-id', dostSvg('yok-99', 'normal'), 96);
// animasyon örneği
const anim = IFADELER.slice(1)
  .map((i) => `<figure><span class="dost dost--${i}" data-tekrar="${i}"><img src="${veri(dostSvg('bocek-1', i))}" width="96" height="96" alt=""></span><figcaption>${i}</figcaption></figure>`)
  .join('');

// ---- karolar
let karoHtml = '';
for (const no of Object.keys(DUNYA_PALETLERI).map(Number)) {
  karoHtml += `<h3>Dünya ${no}</h3><div class="satir">`;
  karoHtml += img('karanlik', karoSvg('karanlik', no), 64);
  karoHtml += img('aydinlik', karoSvg('aydinlik', no), 64);
  karoHtml += img('engel', karoSvg('engel', no), 64);
  karoHtml += img('engel cali', karoSvg('engel', no, 'cali'), 64);
  karoHtml += img('engel kaya', karoSvg('engel', no, 'kaya'), 64);
  karoHtml += img('engel kutuk', karoSvg('engel', no, 'kutuk'), 64);
  for (let n = 0; n <= 4; n++) karoHtml += img(`sayili ${n}`, sayiliKutukSvg(n, no), 64);
  karoHtml += img('sayili 2 tamam', sayiliKutukSvg(2, no, 'tamam'), 64);
  karoHtml += img('sayili 3 asim', sayiliKutukSvg(3, no, 'asim'), 64);
  karoHtml += img('su', karoSvg('su', no), 64);
  karoHtml += img('su aydinlik', karoSvg('su', no, 'aydinlik'), 64);
  karoHtml += img('baykus', karoSvg('baykus', no), 64);
  karoHtml += img('baykus uyanik', karoSvg('baykus', no, { aydinlik: true }), 64);
  karoHtml += img('ayna /', karoSvg('ayna', no, '/'), 64);
  karoHtml += img('ayna \\', karoSvg('ayna', no, '\\'), 64);
  for (const y of ['>', '<', '^', 'v']) karoHtml += img(`cit ${y}`, karoSvg('cit', no, y), 64);
  for (const h of Object.keys(KOVUK_ISARETLERI)) karoHtml += img(`kovuk ${h}`, karoSvg('kovuk', no, h), 64);
  karoHtml += img('cicek A', karoSvg('cicek', no, 'A'), 64);
  karoHtml += img('cicek B', karoSvg('cicek', no, 'B'), 64);
  karoHtml += img('cicek A isik', karoSvg('cicek', no, { renk: 'A', aydinlik: true }), 64);
  karoHtml += img('cicek B isik', karoSvg('cicek', no, { renk: 'B', aydinlik: true }), 64);
  karoHtml += img('not', karoSvg('not', no), 64);
  karoHtml += `</div>`;
}

// ---- küçük örnek tahta (Dünya 1)
const tahta = ['..#..', '.1...', '...~.', '#..2.', '.....'];
let tahtaHtml = '<div class="tahta">';
for (const [y, satir] of tahta.entries()) {
  for (const [x, k] of [...satir].entries()) {
    const s = k === '#' ? karoSvg('engel', 1) : /[0-4]/.test(k) ? sayiliKutukSvg(Number(k), 1) : k === '~' ? karoSvg('su', 2) : karoSvg(y === 1 || x === 4 ? 'aydinlik' : 'karanlik', 1);
    tahtaHtml += `<img src="${veri(s)}" width="56" height="56" alt="">`;
  }
}
tahtaHtml += '</div>';

// ---- arka planlar
let apHtml = '<div class="satir">';
for (const no of Object.keys(DUNYA_PALETLERI).map(Number)) {
  apHtml += `<figure><img src="${veri(denetle(`arkaplan ${no}`, dunyaArkaPlanSvg(no)))}" width="135" height="240" alt=""><figcaption>Dünya ${no}</figcaption></figure>`;
}
apHtml += '</div>';

const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Fener Dostları — sanat önizlemesi</title>
<style>
body{margin:0;padding:24px;background:#171c3c;color:#f7f0e3;font:500 14px ui-rounded,"Segoe UI",system-ui,sans-serif}
h2{margin-top:32px}h3{margin:18px 0 6px;color:#ffd76a}
.satir{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.satir>b{width:120px;font-weight:600}
figure{margin:0;text-align:center}figcaption{font-size:11px;opacity:.7}
.kucuk img{background:#283056;border-radius:8px}
.tahta{display:grid;grid-template-columns:repeat(5,56px);gap:0;margin:8px 0}
.tahta img{display:block}
.hata{background:#ff7a6b;color:#2a2238;padding:8px 12px;border-radius:8px}
${dostAnimasyonCss()}
</style></head><body>
<h1>Fener Dostları — sanat önizlemesi</h1>
<p>${sayac} SVG denetlendi. ${hatalar.length ? `<span class="hata">${hatalar.length} sorun</span>` : 'Hepsi geçti.'} Üretim: ${new Date().toISOString()}</p>
<h2>Animasyon (tıkla: yeniden oynat)</h2><div class="satir">${anim}</div>
<h2>Renkli fener ve bilinmeyen kimlik</h2><div class="satir">${ekHtml}</div>
<h2>Örnek tahta</h2>${tahtaHtml}
<h2>Dostlar (normal, sevinç, şaşkın, uyku, 48 px)</h2>${dostHtml}
<h2>Karolar</h2>${karoHtml}
<h2>Arka planlar</h2>${apHtml}
<script>
document.querySelectorAll('[data-tekrar]').forEach(function(e){e.addEventListener('click',function(){var s=e.className;e.className='dost';void e.offsetWidth;e.className=s;});});
</script>
</body></html>`;

mkdirSync(cikti, { recursive: true });
writeFileSync(join(cikti, 'index.html'), html);
console.log(`${sayac} SVG denetlendi, ${hatalar.length} sorun. Yazıldı: ${join(cikti, 'index.html')}`);
if (hatalar.length) {
  for (const h of hatalar) console.error('  - ' + h);
  process.exitCode = 1;
}
