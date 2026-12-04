// Sanal ofis sunucusu (ofis/sunucu.mjs) uç testleri — Ajan 28.
// Sunucu, kendi klasörünü ofis kökü saydığı için betik geçici bir "ofis" klasörüne
// kopyalanıp orada sahte istek/rapor dosyalarıyla alt süreç olarak açılır.
// Böylece çalışan 4778 örneğine ve gerçek ofis/.adres dosyasına dokunulmaz.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { promises as fs, readFileSync, existsSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const GERCEK_SUNUCU = path.join(KOK, 'ofis', 'sunucu.mjs');
const GERCEK_ADRES = path.join(KOK, 'ofis', '.adres');

type Cevap = { kod: number; govde: string; json: () => any };

function istek(kapi: number, yol: string, sec: { yontem?: string; host?: string; basliklar?: Record<string, string>; govde?: string } = {}): Promise<Cevap> {
  return new Promise((coz, reddet) => {
    const r = http.request(
      {
        host: '127.0.0.1',
        port: kapi,
        path: yol,
        method: sec.yontem ?? 'GET',
        headers: { Host: sec.host ?? `127.0.0.1:${kapi}`, ...(sec.basliklar ?? {}) },
      },
      (res) => {
        const parcalar: Buffer[] = [];
        res.on('data', (p) => parcalar.push(p));
        res.on('end', () => {
          const govde = Buffer.concat(parcalar).toString('utf8');
          coz({ kod: res.statusCode ?? 0, govde, json: () => JSON.parse(govde) });
        });
      },
    );
    r.on('error', reddet);
    if (sec.govde) r.write(sec.govde);
    r.end();
  });
}

// Sunucuyu açar; "Sanal ofis açıldı: http://127.0.0.1:<kapi>/" satırından gerçek kapıyı okur
// (istenen kapı doluysa sunucu bir sonrakini dener).
function sunucuAc(betik: string): Promise<{ surec: ChildProcess; kapi: number }> {
  const istenen = 20000 + Math.floor(Math.random() * 30000);
  return new Promise((coz, reddet) => {
    const surec = spawn(process.execPath, [betik, `--kapi=${istenen}`], { stdio: ['ignore', 'pipe', 'pipe'] });
    let cikti = '';
    const sure = setTimeout(() => { surec.kill(); reddet(new Error('sunucu açılmadı: ' + cikti)); }, 8000);
    const oku = (p: Buffer) => {
      cikti += p.toString('utf8');
      const m = cikti.match(/açıldı: http:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { clearTimeout(sure); coz({ surec, kapi: Number(m[1]) }); }
    };
    surec.stdout!.on('data', oku);
    surec.stderr!.on('data', (p) => { cikti += p.toString('utf8'); });
    surec.on('exit', (k) => { clearTimeout(sure); reddet(new Error(`sunucu kapandı (${k}): ${cikti}`)); });
  });
}

function sunucuKapat(surec: ChildProcess | undefined): Promise<void> {
  if (!surec || surec.exitCode != null) return Promise.resolve();
  return new Promise((coz) => { surec.once('exit', () => coz()); surec.kill(); });
}

describe('ofis sunucusu (geçici kopya)', () => {
  let gecici: string;
  let ofis: string;
  let surec: ChildProcess | undefined;
  let kapi: number;

  beforeAll(async () => {
    gecici = await fs.mkdtemp(path.join(os.tmpdir(), 'fd-ofis-test-'));
    ofis = path.join(gecici, 'ofis');
    await fs.mkdir(path.join(ofis, 'istekler'), { recursive: true });
    await fs.mkdir(path.join(ofis, 'web'), { recursive: true });
    for (const t of ['denge', 'dongu', 'inceleme']) await fs.mkdir(path.join(ofis, 'raporlar', t), { recursive: true });
    await fs.copyFile(GERCEK_SUNUCU, path.join(ofis, 'sunucu.mjs'));
    await fs.writeFile(path.join(ofis, 'web', 'index.html'), '<!DOCTYPE html><p>ofis</p>');
    await fs.writeFile(path.join(gecici, 'GIZLI.md'), 'gizli-icerik');

    const ist = path.join(ofis, 'istekler');
    await fs.writeFile(path.join(ist, '2026-12-04-37-28-ofis-sunucu-testi.md'), '# İstek\n\nTest yazın.\n');
    await fs.writeFile(path.join(ist, '2026-12-04-17-zorluk.md'), '# İstek\n\nBir şey yap.\n\nYapıldı (Ajan 17).\n');
    // "Yapıldı" son paragrafta değilse istek açık sayılır.
    await fs.writeFile(path.join(ist, '2026-12-03-05-13-sure-tasi.md'), '# İstek\n\nYapıldı mı diye sor.\n\nHenüz bekliyor.\n');
    // Büyük harfli ve BOM'lu kapatma da kapalıdır.
    await fs.writeFile(path.join(ist, '2026-12-02-11-28-bom.md'), '﻿# İstek\r\n\r\nİş.\r\n\r\nYAPILDI — Ajan 28\r\n');
    await fs.writeFile(path.join(ist, 'serbest-ad.md'), 'Adı biçime uymayan istek.\n');
    await fs.writeFile(path.join(ist, 'not.txt'), 'md değil, sayılmaz');

    await fs.writeFile(path.join(ofis, 'raporlar', 'denge', 'd1.md'), '# Denge 1\n');
    await fs.writeFile(path.join(ofis, 'raporlar', 'dongu', 'dongu-1.md'), '# Döngü 1\n');

    ({ surec, kapi } = await sunucuAc(path.join(ofis, 'sunucu.mjs')));
  }, 12000);

  afterAll(async () => {
    await sunucuKapat(surec);
    if (gecici) await fs.rm(gecici, { recursive: true, force: true });
  });

  it('GET /api/istekler: alanlar, toplam ve açık sayısı', async () => {
    const c = await istek(kapi, '/api/istekler');
    expect(c.kod).toBe(200);
    const j = c.json();
    expect(j.toplam).toBe(5);
    expect(j.acik).toBe(3);
    expect(j.istekler).toHaveLength(5);
    const ada = Object.fromEntries(j.istekler.map((i: any) => [i.ad, i]));
    expect(ada['not.txt']).toBeUndefined();
    for (const i of j.istekler) {
      for (const alan of ['ad', 'zaman', 'icerik', 'tarih', 'kimden', 'kime', 'kisaAd', 'acik']) expect(i).toHaveProperty(alan);
      expect(Number.isNaN(Date.parse(i.zaman))).toBe(false);
    }
    expect(ada['2026-12-04-37-28-ofis-sunucu-testi.md']).toMatchObject({
      tarih: '2026-12-04', kimden: '37', kime: '28', kisaAd: 'ofis-sunucu-testi', acik: true,
    });
    expect(ada['2026-12-04-17-zorluk.md']).toMatchObject({ tarih: '2026-12-04', kimden: '17', kime: null, kisaAd: 'zorluk', acik: false });
    expect(ada['2026-12-03-05-13-sure-tasi.md'].acik).toBe(true);
    expect(ada['2026-12-02-11-28-bom.md'].acik).toBe(false);
    expect(ada['serbest-ad.md']).toMatchObject({ tarih: null, kimden: null, kime: null, kisaAd: 'serbest-ad', acik: true });
  });

  it('GET /api/durum: istekler özeti ve eski denge alanı', async () => {
    const c = await istek(kapi, '/api/durum');
    expect(c.kod).toBe(200);
    const j = c.json();
    expect(j.istekler).toEqual({ toplam: 5, acik: 3 });
    expect(j).toHaveProperty('denge');
    expect(j.denge).toHaveLength(1);
    expect(j.denge[0].ad).toBe('d1.md');
  });

  it('GET /api/raporlar/<tur>: üç tür de döner', async () => {
    const denge = (await istek(kapi, '/api/raporlar/denge')).json();
    expect(denge.tur).toBe('denge');
    expect(denge.raporlar).toHaveLength(1);
    expect(denge.raporlar[0]).toMatchObject({ ad: 'd1.md', icerik: '# Denge 1\n' });
    expect(typeof denge.raporlar[0].zaman).toBe('string');
    const dongu = (await istek(kapi, '/api/raporlar/dongu')).json();
    expect(dongu.raporlar.map((r: any) => r.ad)).toEqual(['dongu-1.md']);
    const inc = await istek(kapi, '/api/raporlar/inceleme');
    expect(inc.kod).toBe(200);
    expect(inc.json()).toEqual({ tur: 'inceleme', raporlar: [] });
  });

  it('geçersiz rapor türü 404', async () => {
    for (const yol of ['/api/raporlar/gizli', '/api/raporlar/DENGE', '/api/raporlar/..%2f..', '/api/raporlar/..%2f..%2fGIZLI', '/api/raporlar/', '/api/raporlar/denge/d1.md']) {
      const c = await istek(kapi, yol);
      expect(c.kod, yol).toBe(404);
      expect(c.govde).not.toContain('gizli-icerik');
    }
  });

  it('yol gezintisi 404 ve dosya sızdırmaz', async () => {
    for (const yol of ['/..%2fGIZLI.md', '/%2e%2e/GIZLI.md', '/..%5cGIZLI.md', '/../GIZLI.md', '/..%2fsunucu.mjs']) {
      const c = await istek(kapi, yol);
      expect(c.kod, yol).toBe(404);
      expect(c.govde).not.toContain('gizli-icerik');
      expect(c.govde).not.toContain('Sanal Ofis sunucusu');
    }
    // Ofisin kendi sayfası açılıyor (denetimin boşuna geçmediğini gösterir).
    const ana = await istek(kapi, '/');
    expect(ana.kod).toBe(200);
    expect(ana.govde).toContain('ofis');
  });

  it('yanlış Host 403', async () => {
    for (const host of ['ornek.com', `127.0.0.1:${kapi + 1}`, `evil.127.0.0.1:${kapi}`]) {
      const c = await istek(kapi, '/api/istekler', { host });
      expect(c.kod, host).toBe(403);
    }
    expect((await istek(kapi, '/api/istekler', { host: `localhost:${kapi}` })).kod).toBe(200);
  });

  it('GET-only uçlara POST 405', async () => {
    for (const yol of ['/api/istekler', '/api/raporlar/denge']) {
      const c = await istek(kapi, yol, { yontem: 'POST', basliklar: { 'Content-Type': 'application/json' }, govde: '{}' });
      expect(c.kod, yol).toBe(405);
    }
  });

  it('/api/kontrol: yabancı Origin ile POST 403, kontrol.json yazılmaz', async () => {
    const govde = JSON.stringify({ tur: 'duraklat' });
    const c = await istek(kapi, '/api/kontrol', {
      yontem: 'POST',
      basliklar: { Origin: 'http://kotu.ornek', 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(govde)) },
      govde,
    });
    expect(c.kod).toBe(403);
    expect(existsSync(path.join(ofis, 'kontrol.json'))).toBe(false);
    // Aynı istek kendi Origin'iyle kabul edilir (geçici klasörde).
    const iyi = await istek(kapi, '/api/kontrol', {
      yontem: 'POST',
      basliklar: { Origin: `http://127.0.0.1:${kapi}`, 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(govde)) },
      govde,
    });
    expect(iyi.kod).toBe(200);
    expect(iyi.json().komut.tur).toBe('duraklat');
  });

  it('--kapi ile açılan örnek .adres yazmaz', () => {
    expect(existsSync(path.join(ofis, '.adres'))).toBe(false);
  });
});

describe('gerçek ofis/sunucu.mjs --kapi ile', () => {
  it('ofis/.adres dosyasını değiştirmez', async () => {
    const once = existsSync(GERCEK_ADRES) ? readFileSync(GERCEK_ADRES, 'utf8') : null;
    const { surec, kapi } = await sunucuAc(GERCEK_SUNUCU);
    try {
      // Yalnızca okuyan bir uç: gerçek ofis verisine yazmaz.
      expect((await istek(kapi, '/api/istekler')).kod).toBe(200);
    } finally {
      await sunucuKapat(surec);
    }
    const sonra = existsSync(GERCEK_ADRES) ? readFileSync(GERCEK_ADRES, 'utf8') : null;
    expect(sonra).toBe(once);
  }, 12000);
});
