// `npm run seviye:dogrula`: depodaki her seviyeyi yeniden kanıtlar. Bir hata bile varsa çıkış kodu 1.
// Denetimler: şema, tek çözüm, `cozum` eşleşmesi, tahminsiz (T1–T5) çözülebilirlik, kademe ve teknik
// eşleşmesi, kopya yokluğu (döndürme/aynalama dahil kanonik imza), `verilen` parçalar (çözümün alt kümesi,
// verilenlerle tek çözüm, oyuncuya en az bir hamle).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { seviyeDenetle } from '../uretec/denetim.ts';
import { kanonikImza } from '../uretec/uretec.ts';
import type { Seviye } from '../model.ts';

const kok = new URL('../../', import.meta.url);
const klasorler = [new URL('tasarim/seviyeler/', kok), new URL('uzak/gunluk/', kok)];

const hatalar: string[] = [];
const imzalar = new Map<string, string>();
let toplam = 0;

function denetle(s: Seviye, nerede: string): void {
  toplam++;
  const ad = `${nerede} ${s?.id ?? '?'}`;
  for (const h of seviyeDenetle(s)) hatalar.push(`${ad}: ${h}`);
  if (s && Array.isArray(s.tahta) && typeof s.g === 'number' && typeof s.y === 'number') {
    try {
      const imza = kanonikImza(s.g, s.y, s.tahta);
      const onceki = imzalar.get(imza);
      if (onceki) hatalar.push(`${ad}: ${onceki} ile aynı tahta (döndürülmüş/aynalı kopya)`);
      else imzalar.set(imza, ad);
    } catch {
      // şema hatası zaten yazıldı
    }
  }
}

for (const klasor of klasorler) {
  if (!existsSync(klasor)) continue;
  for (const dosya of readdirSync(klasor).filter((d) => d.endsWith('.json')).sort()) {
    let veri: unknown;
    try {
      veri = JSON.parse(readFileSync(new URL(dosya, klasor), 'utf8'));
    } catch (e) {
      hatalar.push(`${dosya}: JSON okunamadı (${(e as Error).message})`);
      continue;
    }
    const v = veri as { sema?: number; seviyeler?: Seviye[]; gunler?: Record<string, Record<string, Seviye>> };
    if (v.sema !== 1) hatalar.push(`${dosya}: sema 1 olmalı`);
    if (Array.isArray(v.seviyeler)) {
      const idler = new Set<string>();
      for (const s of v.seviyeler) {
        if (idler.has(s.id)) hatalar.push(`${dosya} ${s.id}: id tekrarı`);
        idler.add(s.id);
        denetle(s, dosya);
      }
    } else if (v.gunler && typeof v.gunler === 'object') {
      for (const [gun, kume] of Object.entries(v.gunler)) for (const [zorluk, s] of Object.entries(kume)) denetle(s, `${dosya} ${gun}/${zorluk}`);
    } else hatalar.push(`${dosya}: 'seviyeler' ya da 'gunler' yok`);
  }
}

for (const h of hatalar) console.error(`HATA ${h}`);
const hataliSeviye = new Set(hatalar.map((h) => h.split(':')[0])).size;
console.log(`Doğrulanan seviye: ${toplam - hataliSeviye}${hatalar.length ? ` (hatalı: ${hataliSeviye}/${toplam})` : ''}`);
if (hatalar.length) process.exit(1);
