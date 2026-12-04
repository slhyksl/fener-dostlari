// `npm run seviye:uret`: tasarim/egri/egri.json planından Dünya 1'in ilk 30 seviyesini üretir ve
// tasarim/seviyeler/dunya-1.json dosyasına yazar. Aynı plan + aynı kod = aynı dosya (tekrarlanabilir).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { kanonikImza, seviyeUret, type UretecKurallari } from '../uretec/uretec.ts';
import type { Seviye } from '../model.ts';

const DUNYA = 1;
const ADET = 30;
/** Arka arkaya en fazla iki "zor" seviye (zor = kademe ≥ ZOR_ESIK). */
const ZOR_ESIK = 4;

interface PlanSeviye {
  no: number;
  g: number;
  y: number;
  kademe: [number, number];
  kurallar: string[];
  evre?: string;
}

const kok = new URL('../../', import.meta.url);
const egriYolu = new URL('tasarim/egri/egri.json', kok);
const cikti = new URL(`tasarim/seviyeler/dunya-${DUNYA}.json`, kok);

/** egri.json yoksa kullanılan yedek plan (görev tanımı: 1–3 öğretici, 4–6 kütük, 5×5 → 7×7, kademe 1→4 dalgalı). */
function yedekPlan(): PlanSeviye[] {
  const dalga = [1, 1, 2, 1, 2, 3, 1, 2, 3, 4, 2, 1];
  return Array.from({ length: ADET }, (_, i) => {
    const no = i + 1;
    const boyut = no <= 12 ? 5 : no <= 24 ? 6 : 7;
    const k = no <= 3 ? 1 : dalga[(no - 4) % dalga.length]!;
    return { no, g: boyut, y: boyut, kademe: [k, k] as [number, number], kurallar: no <= 3 ? ['temel'] : ['temel', 'kutuk'] };
  });
}

function planOku(): PlanSeviye[] {
  if (!existsSync(egriYolu)) return yedekPlan();
  const egri = JSON.parse(readFileSync(egriYolu, 'utf8')) as { dunyalar: { dunya: number; seviyeler: PlanSeviye[] }[] };
  const d = egri.dunyalar.find((x) => x.dunya === DUNYA);
  if (!d) return yedekPlan();
  return d.seviyeler.slice(0, ADET);
}

const plan = planOku();
const seviyeler: Seviye[] = [];
const imzalar = new Set<string>();
const uyarilar: string[] = [];
const bas = performance.now();

for (const p of plan) {
  const kutuk = p.kurallar.includes('kutuk');
  const id = `d${DUNYA}-${String(p.no).padStart(3, '0')}`;
  let bulunan: Seviye | null = null;
  // Kütüksüz deneme başarısızsa kütüğe geri düşülür (bkz. aşağıdaki uyarı).
  const denemeler: { kurallar: UretecKurallari; enFazla: number }[] = kutuk
    ? [{ kurallar: { kutuk: true }, enFazla: 2000 }]
    : [
        { kurallar: { kutuk: false, engelOrani: [0.2, 0.3] }, enFazla: 300 },
        { kurallar: { kutuk: true, silmeOrani: [0.9, 1] }, enFazla: 2000 },
      ];
  for (const [di, deneme] of denemeler.entries()) {
    for (let ek = 0; ek < 50 && !bulunan; ek++) {
      const tohum = DUNYA * 1_000_000 + p.no * 1000 + ek;
      const s = seviyeUret({ tohum, g: p.g, y: p.y, hedefKademe: p.kademe, kurallar: deneme.kurallar, enFazlaDeneme: deneme.enFazla, id });
      if (!s) continue;
      const imza = kanonikImza(s.g, s.y, s.tahta);
      if (imzalar.has(imza)) continue;
      imzalar.add(imza);
      bulunan = s;
    }
    if (bulunan) {
      if (di > 0) uyarilar.push(`${id}: yalnızca temel kuralla tek çözümlü ${p.g}×${p.y} tahta bulunamadı; sayılı kütükle üretildi.`);
      break;
    }
  }
  if (!bulunan) {
    console.error(`HATA ${id}: ${p.g}×${p.y}, kademe ${p.kademe.join('–')} için seviye üretilemedi.`);
    process.exit(1);
  }
  seviyeler.push(bulunan);
}

// arka arkaya üç zor seviye yok
for (let i = 2; i < seviyeler.length; i++) {
  if (seviyeler[i]!.kademe >= ZOR_ESIK && seviyeler[i - 1]!.kademe >= ZOR_ESIK && seviyeler[i - 2]!.kademe >= ZOR_ESIK) {
    console.error(`HATA: ${seviyeler[i - 2]!.id}–${seviyeler[i]!.id} arka arkaya üç zor seviye.`);
    process.exit(1);
  }
}

const paket = { sema: 1, dunya: DUNYA, seviyeler };
writeFileSync(cikti, JSON.stringify(paket, null, 1) + '\n');
for (const u of uyarilar) console.warn(`UYARI ${u}`);
console.log(`Üretilen seviye: ${seviyeler.length} (${Math.round(performance.now() - bas)} ms)`);
console.log(`Kademeler: ${seviyeler.map((s) => s.kademe).join(' ')}`);
