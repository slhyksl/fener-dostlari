// `npm run seviye:dogrula`: depodaki her seviyeyi yeniden kanıtlar. Bir hata bile varsa çıkış kodu 1.
// Denetimler: şema, tek çözüm, `cozum` eşleşmesi, tahminsiz (T1–T5) çözülebilirlik, kademe ve teknik
// eşleşmesi, `verilen` parçalar (çözümün alt kümesi, verilenlerle tek çözüm, oyuncuya en az bir hamle);
// bütün paketler arasında (dünyalar + günlükler) kimlik tekrarı ve kopya tahta (B8: kanonik imza
// döndürme/aynalama, mum/renkli bayrağı ve verilen parçaları kapsar). Sonunda süre raporu yazar.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { seviyeDenetle } from '../uretec/denetim.ts';
import { kanonikImza } from '../uretec/uretec.ts';
import type { Seviye } from '../model.ts';

const kok = new URL('../../', import.meta.url);
const klasorler = [new URL('tasarim/seviyeler/', kok), new URL('uzak/gunluk/', kok)];

/** Hatalar seviye anahtarına göre (B8: sayım ayrıştırmaya değil anahtara dayanır). */
const hatalar = new Map<string, string[]>();
const imzalar = new Map<string, string>();
const idler = new Map<string, string>();
let toplam = 0;
const sureler: { dosya: string; adet: number; ms: number }[] = [];
const bas = performance.now();

function hata(anahtar: string, h: string): void {
  const l = hatalar.get(anahtar) ?? [];
  l.push(h);
  hatalar.set(anahtar, l);
}

function denetle(s: Seviye, nerede: string): void {
  toplam++;
  const ad = `${nerede} ${s?.id ?? '?'}`;
  for (const h of seviyeDenetle(s)) hata(ad, h);
  if (!s || typeof s !== 'object') return;
  if (typeof s.id === 'string') {
    const onceki = idler.get(s.id);
    if (onceki) hata(ad, `kimlik tekrarı (${onceki})`);
    else idler.set(s.id, ad);
  }
  if (Array.isArray(s.tahta) && typeof s.g === 'number' && typeof s.y === 'number') {
    try {
      const imza = kanonikImza(s.g, s.y, s.tahta, { verilen: s.verilen, mumlar: s.mumlar, renkli: s.renkli });
      const onceki = imzalar.get(imza);
      if (onceki) hata(ad, `${onceki} ile aynı tahta (döndürülmüş/aynalı kopya)`);
      else imzalar.set(imza, ad);
    } catch {
      // şema hatası zaten yazıldı
    }
  }
}

for (const klasor of klasorler) {
  if (!existsSync(klasor)) continue;
  for (const dosya of readdirSync(klasor).filter((d) => d.endsWith('.json')).sort()) {
    const t0 = performance.now();
    const once = toplam;
    let veri: unknown;
    try {
      veri = JSON.parse(readFileSync(new URL(dosya, klasor), 'utf8'));
    } catch (e) {
      hata(dosya, `JSON okunamadı (${(e as Error).message})`);
      continue;
    }
    const v = veri as { sema?: number; seviyeler?: Seviye[]; gunler?: Record<string, Record<string, Seviye>> };
    if (v.sema !== 1) hata(dosya, 'sema 1 olmalı');
    if (Array.isArray(v.seviyeler)) {
      for (const s of v.seviyeler) denetle(s, dosya);
    } else if (v.gunler && typeof v.gunler === 'object') {
      for (const [gun, kume] of Object.entries(v.gunler)) for (const [zorluk, s] of Object.entries(kume)) denetle(s, `${dosya} ${gun}/${zorluk}`);
    } else hata(dosya, "'seviyeler' ya da 'gunler' yok");
    sureler.push({ dosya, adet: toplam - once, ms: performance.now() - t0 });
  }
}

for (const [ad, l] of hatalar) for (const h of l) console.error(`HATA ${ad}: ${h}`);
const sure = performance.now() - bas;
if (process.argv.includes('--sure')) for (const x of sureler) console.log(`  ${x.dosya}: ${x.adet} seviye, ${(x.ms / 1000).toFixed(1)} sn`);
console.log(
  `Doğrulanan seviye: ${toplam - hatalar.size}${hatalar.size ? ` (hatalı: ${hatalar.size}/${toplam})` : ''} · ${sureler.length} paket · ${(sure / 1000).toFixed(1)} sn`,
);
if (hatalar.size) process.exit(1);
