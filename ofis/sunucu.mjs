// Fener Dostları — Sanal Ofis sunucusu (Ajan 37)
// Dış bağımlılık yok. Yalnızca 127.0.0.1 üzerinde dinler.
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const OFIS = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.dirname(OFIS);
const WEB = path.join(OFIS, 'web');
const AJANLAR = path.join(OFIS, 'ajanlar');
const AJAN_TANIM = path.join(KOK, '.claude', 'agents');
const KONTROL = path.join(OFIS, 'kontrol.json');
const GUNLUK = path.join(OFIS, 'gunluk.jsonl');
const DENGE = path.join(OFIS, 'raporlar', 'denge');

const HOST = '127.0.0.1';
const ILK_KAPI = 4778;
const DENEME = 20;
const GOVDE_SINIR = 16 * 1024;
const METIN_SINIR = 2000;
let kapi = ILK_KAPI;

const TURLER = {
  png: 'image/png', svg: 'image/svg+xml', ico: 'image/x-icon', json: 'application/json; charset=utf-8',
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8', txt: 'text/plain; charset=utf-8', webp: 'image/webp',
  woff2: 'font/woff2',
};

// ---------- yardımcılar ----------
async function metinOku(dosya) {
  try { return await fs.readFile(dosya, 'utf8'); } catch { return null; }
}
async function jsonOku(dosya) {
  const m = await metinOku(dosya);
  if (m == null) return null;
  try { return JSON.parse(m.replace(/^﻿/, '')); } catch { return null; }
}
async function atomikYaz(dosya, metin) {
  const gecici = `${dosya}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(gecici, metin, 'utf8');
  for (let i = 0; ; i++) {
    try { await fs.rename(gecici, dosya); return; }
    catch (e) {
      // Windows'ta dosya başka süreçte açıkken rename kısa süre EPERM/EBUSY verebilir.
      if (i >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) {
        await fs.rm(gecici, { force: true }).catch(() => {});
        throw e;
      }
      await new Promise((r) => setTimeout(r, 40 * (i + 1)));
    }
  }
}
function gonder(res, kod, govde, tur = 'application/json; charset=utf-8') {
  const veri = typeof govde === 'string' || Buffer.isBuffer(govde) ? govde : JSON.stringify(govde);
  res.writeHead(kod, {
    'Content-Type': tur,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
  });
  res.end(veri);
}
const hata = (res, kod, mesaj) => gonder(res, kod, { hata: mesaj });

// ---------- veri toplama ----------
async function ajanlariOku() {
  let adlar;
  try { adlar = await fs.readdir(AJANLAR); } catch { return null; }
  const liste = [];
  for (const ad of adlar.filter((a) => /^\d+\.json$/.test(a))) {
    const j = await jsonOku(path.join(AJANLAR, ad));
    if (j && typeof j === 'object') liste.push(j);
  }
  liste.sort((a, b) => String(a.no ?? '').localeCompare(String(b.no ?? ''), 'tr', { numeric: true }));
  return liste;
}
async function gunlukOku(sinir = 200) {
  const m = await metinOku(GUNLUK);
  if (m == null) return null;
  const satirlar = m.split(/\r?\n/).filter((s) => s.trim());
  const cikti = [];
  for (const s of satirlar.slice(-sinir)) {
    try { const j = JSON.parse(s); if (j && typeof j === 'object') cikti.push(j); } catch { /* bozuk satır atlanır */ }
  }
  return cikti;
}
async function dengeOku() {
  let adlar;
  try { adlar = await fs.readdir(DENGE); } catch { return null; }
  const dosyalar = [];
  for (const ad of adlar.filter((a) => a.toLowerCase().endsWith('.md'))) {
    try {
      const st = await fs.stat(path.join(DENGE, ad));
      dosyalar.push({ ad, zaman: st.mtimeMs });
    } catch { /* yok say */ }
  }
  dosyalar.sort((a, b) => b.zaman - a.zaman || b.ad.localeCompare(a.ad));
  const cikti = [];
  for (const d of dosyalar.slice(0, 10)) {
    cikti.push({ ad: d.ad, zaman: new Date(d.zaman).toISOString(), icerik: (await metinOku(path.join(DENGE, d.ad))) ?? '' });
  }
  return cikti;
}
async function durumTopla() {
  const [durum, kontrol, ajanlar, isler, hatalar, gunluk, kararlar, sorular, denge] = await Promise.all([
    jsonOku(path.join(OFIS, 'durum.json')),
    jsonOku(KONTROL),
    ajanlariOku(),
    jsonOku(path.join(OFIS, 'isler.json')),
    jsonOku(path.join(OFIS, 'hatalar.json')),
    gunlukOku(),
    metinOku(path.join(OFIS, 'KARARLAR.md')),
    metinOku(path.join(OFIS, 'SORULAR.md')),
    dengeOku(),
  ]);
  return { durum, kontrol, ajanlar, isler, hatalar, gunluk, kararlar, sorular, denge, sunucuZamani: new Date().toISOString() };
}
async function ajanAyrinti(no) {
  const ajan = await jsonOku(path.join(AJANLAR, `${no}.json`));
  let ogrendiklerim = null;
  try {
    const ad = (await fs.readdir(AJAN_TANIM)).find((a) => a.startsWith(`${no}-`) && a.endsWith('.md'));
    if (ad) {
      const m = await metinOku(path.join(AJAN_TANIM, ad));
      const i = m ? m.search(/^##\s+Öğrendiklerim\s*$/m) : -1;
      if (i >= 0) {
        const sonrasi = m.slice(i).replace(/^##\s+Öğrendiklerim\s*\r?\n?/, '');
        const sonraki = sonrasi.search(/^##\s/m);
        ogrendiklerim = (sonraki >= 0 ? sonrasi.slice(0, sonraki) : sonrasi).trim();
      }
    }
  } catch { /* tanım klasörü yok */ }
  return { ajan, ogrendiklerim };
}

// ---------- kontrol ----------
const VARSAYILAN_KONTROL = () => ({
  durum: 'calisiyor', esZamanliAjan: 4, otomatikGonderim: true, odaOnceligi: {}, dinlenenAjanlar: [], komutlar: [],
});
const tamsayiSinirla = (d, alt, ust) => {
  const n = Math.round(Number(d));
  if (!Number.isFinite(n)) return null;
  return Math.min(ust, Math.max(alt, n));
};
const ajanNo = (d) => {
  const s = String(d ?? '').trim();
  if (!/^\d{1,2}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 99 ? String(n).padStart(2, '0') : null;
};
const metin = (d) => (typeof d === 'string' && d.trim() ? d.trim().slice(0, METIN_SINIR) : null);

// Komutu uygular; { veri, olay } ya da { hata } döner.
function komutUygula(k, tur, veri) {
  veri = veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : {};
  switch (tur) {
    case 'duraklat': return { veri: {}, olay: 'Stüdyoyu duraklatma komutu verdi' };
    case 'devam': return { veri: {}, olay: 'Devam komutu verdi' };
    case 'dur': return { veri: {}, olay: 'DUR komutu verdi' };
    case 'simdi-yayinla': return { veri: {}, olay: 'Şimdi yayınla komutu verdi' };
    case 'es-zamanli': {
      const d = tamsayiSinirla(veri.deger, 1, 8);
      if (d == null) return { hata: 'deger sayı olmalı' };
      k.esZamanliAjan = d;
      return { veri: { deger: d }, olay: `Eş zamanlı ajan sayısını ${d} yaptı` };
    }
    case 'oda-onceligi': {
      const oda = typeof veri.oda === 'string' ? veri.oda.trim().slice(0, 60) : '';
      const d = tamsayiSinirla(veri.deger, 1, 5);
      if (!oda || d == null) return { hata: 'oda ve deger gerekli' };
      if (!k.odaOnceligi || typeof k.odaOnceligi !== 'object') k.odaOnceligi = {};
      if (Object.keys(k.odaOnceligi).length && !(oda in k.odaOnceligi)) return { hata: 'bilinmeyen oda' };
      k.odaOnceligi[oda] = d;
      return { veri: { oda, deger: d }, olay: `${oda} önceliğini ${d} yaptı` };
    }
    case 'otomatik-gonderim': {
      if (typeof veri.acik !== 'boolean') return { hata: 'acik true/false olmalı' };
      k.otomatikGonderim = veri.acik;
      return { veri: { acik: veri.acik }, olay: `Otomatik gönderimi ${veri.acik ? 'açtı' : 'kapattı'}` };
    }
    case 'dinlendir':
    case 'uyandir': {
      const no = ajanNo(veri.no);
      if (!no) return { hata: 'geçersiz ajan no' };
      const liste = Array.isArray(k.dinlenenAjanlar) ? k.dinlenenAjanlar.map(String) : [];
      k.dinlenenAjanlar = tur === 'dinlendir'
        ? (liste.includes(no) ? liste : [...liste, no].sort())
        : liste.filter((x) => x !== no);
      return { veri: { no }, olay: `Ajan ${no} için ${tur === 'dinlendir' ? 'dinlendir' : 'uyandır'} komutu verdi` };
    }
    case 'ajana-not': {
      const no = ajanNo(veri.no);
      const m = metin(veri.metin);
      if (!no || !m) return { hata: 'no ve metin gerekli' };
      return { veri: { no, metin: m }, olay: `Ajan ${no} için not bıraktı` };
    }
    case 'yeni-fikir': {
      const m = metin(veri.metin);
      if (!m) return { hata: 'metin gerekli' };
      return { veri: { metin: m }, olay: `Yeni fikir bıraktı: ${m.slice(0, 80)}` };
    }
    default: return null;
  }
}

// Eşzamanlı POST'lar birbirinin yazdığını ezmesin diye sıraya alınır.
let kuyruk = Promise.resolve();
const sirala = (is) => { const p = kuyruk.then(is, is); kuyruk = p.catch(() => {}); return p; };

async function kontrolPost(govde) {
  const { tur, veri } = govde ?? {};
  if (typeof tur !== 'string') return { kod: 400, govde: { hata: 'tur gerekli' } };
  return sirala(async () => {
    let k = await jsonOku(KONTROL);
    if (!k || typeof k !== 'object' || Array.isArray(k)) k = VARSAYILAN_KONTROL();
    const sonuc = komutUygula(k, tur, veri);
    if (sonuc == null) return { kod: 400, govde: { hata: 'bilinmeyen tür' } };
    if (sonuc.hata) return { kod: 400, govde: { hata: sonuc.hata } };
    if (!Array.isArray(k.komutlar)) k.komutlar = [];
    const zaman = new Date().toISOString();
    const komut = { id: randomUUID(), tur, veri: sonuc.veri, zaman, uygulandi: false };
    k.komutlar.push(komut);
    await atomikYaz(KONTROL, JSON.stringify(k, null, 2) + '\n');
    const satir = { zaman, ajan: 'kullanici', olay: sonuc.olay };
    await fs.appendFile(GUNLUK, JSON.stringify(satir) + '\n', 'utf8').catch(() => {});
    return { kod: 200, govde: { tamam: true, komut, kontrol: k } };
  });
}

// ---------- istek işleme ----------
function hostGecerli(req) {
  const h = String(req.headers.host ?? '').toLowerCase();
  return h === `127.0.0.1:${kapi}` || h === `localhost:${kapi}`;
}
function originGecerli(req) {
  const o = req.headers.origin;
  if (!o) return true;
  return o === `http://127.0.0.1:${kapi}` || o === `http://localhost:${kapi}`;
}
function govdeOku(req) {
  return new Promise((coz, reddet) => {
    let boy = 0; const parcalar = [];
    req.on('data', (p) => {
      boy += p.length;
      if (boy > GOVDE_SINIR) { reddet(Object.assign(new Error('büyük'), { kod: 413 })); req.destroy(); return; }
      parcalar.push(p);
    });
    req.on('end', () => coz(Buffer.concat(parcalar).toString('utf8')));
    req.on('error', reddet);
  });
}
async function statik(req, res, yol) {
  let goreli;
  try { goreli = decodeURIComponent(yol); } catch { return hata(res, 400, 'geçersiz yol'); }
  if (goreli.includes('\0')) return hata(res, 400, 'geçersiz yol');
  if (goreli === '/' || goreli === '') goreli = '/index.html';
  const tam = path.resolve(WEB, '.' + path.posix.normalize(goreli.replace(/\\/g, '/')));
  if (tam !== WEB && !tam.startsWith(WEB + path.sep)) return hata(res, 403, 'yasak');
  try {
    const st = await fs.stat(tam);
    if (!st.isFile()) return hata(res, 404, 'bulunamadı');
    const veri = await fs.readFile(tam);
    const uzanti = path.extname(tam).slice(1).toLowerCase();
    gonder(res, 200, req.method === 'HEAD' ? '' : veri, TURLER[uzanti] ?? 'application/octet-stream');
  } catch { hata(res, 404, 'bulunamadı'); }
}

async function isle(req, res) {
  if (!hostGecerli(req)) return hata(res, 403, 'host reddedildi');
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${kapi}`);
  const yol = url.pathname;

  if (yol === '/api/durum' && req.method === 'GET') return gonder(res, 200, await durumTopla());

  const ajanEs = yol.match(/^\/api\/ajan\/(\d{1,2})$/);
  if (ajanEs && req.method === 'GET') {
    const no = ajanNo(ajanEs[1]);
    if (!no) return hata(res, 400, 'geçersiz no');
    const a = await ajanAyrinti(no);
    if (!a.ajan) return hata(res, 404, 'ajan yok');
    return gonder(res, 200, a);
  }

  if (yol === '/api/kontrol') {
    if (req.method !== 'POST') return hata(res, 405, 'yalnızca POST');
    if (!originGecerli(req)) return hata(res, 403, 'origin reddedildi');
    const ct = String(req.headers['content-type'] ?? '');
    if (!ct.toLowerCase().startsWith('application/json')) return hata(res, 415, 'JSON bekleniyor');
    if (Number(req.headers['content-length'] ?? 0) > GOVDE_SINIR) return hata(res, 413, 'gövde çok büyük');
    let govde;
    try { govde = JSON.parse(await govdeOku(req)); }
    catch (e) { return hata(res, e.kod === 413 ? 413 : 400, e.kod === 413 ? 'gövde çok büyük' : 'geçersiz JSON'); }
    const s = await kontrolPost(govde);
    return gonder(res, s.kod, s.govde);
  }

  if (yol.startsWith('/api/')) return hata(res, 404, 'bulunamadı');
  if (req.method !== 'GET' && req.method !== 'HEAD') return hata(res, 405, 'izin yok');
  return statik(req, res, yol);
}

const sunucu = http.createServer((req, res) => {
  isle(req, res).catch((e) => {
    console.error('[ofis] istek hatası:', e?.message ?? e);
    if (!res.headersSent) hata(res, 500, 'sunucu hatası'); else res.end();
  });
});
sunucu.requestTimeout = 15000;

function dinle(deneme = 0) {
  kapi = ILK_KAPI + deneme;
  const acildi = async () => {
    sunucu.removeListener('error', basarisiz);
    sunucu.on('error', (e) => console.error('[ofis] hata:', e.message));
    const adres = `http://${HOST}:${kapi}/`;
    console.log(`Sanal ofis açıldı: ${adres}`);
    await fs.writeFile(path.join(OFIS, '.adres'), adres + '\n', 'utf8').catch((e) => console.error('[ofis] .adres yazılamadı:', e.message));
  };
  // Başarısız denemenin dinleyicileri bir sonraki denemeye taşınmasın.
  const basarisiz = (e) => {
    sunucu.removeListener('listening', acildi);
    if (e.code === 'EADDRINUSE' && deneme + 1 < DENEME) { dinle(deneme + 1); return; }
    console.error('[ofis] sunucu açılamadı:', e.message);
    process.exit(1);
  };
  sunucu.once('error', basarisiz);
  sunucu.once('listening', acildi);
  sunucu.listen(kapi, HOST);
}
dinle();

const kapat = () => { sunucu.close(() => process.exit(0)); setTimeout(() => process.exit(0), 1000).unref(); };
process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
