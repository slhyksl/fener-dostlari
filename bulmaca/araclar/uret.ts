// `npm run seviye:uret`: tasarim/egri/egri.json planından Dünya 1'in ilk 30 seviyesini üretir ve
// tasarim/seviyeler/dunya-1.json dosyasına yazar. Aynı plan + aynı kod = aynı dosya (tekrarlanabilir).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { kabulUyar, kanonikImza, seviyeUret, type KabulOlcutu, type UretecKurallari } from '../uretec/uretec.ts';
import type { Seviye } from '../model.ts';

const DUNYA = 1;
const ADET = 30;
/** Arka arkaya en fazla iki "zor" seviye (zor = kademe ≥ ZOR_ESIK). */
const ZOR_ESIK = 4;
/** Öğretici (yalnızca temel kurallı) seviyelerde oyuncuya kalan hamle aralığı. */
const OGRETICI_HAMLE: Record<number, [number, number]> = { 1: [1, 2], 2: [2, 3], 3: [3, 4] };

interface PlanSeviye {
  no: number;
  g: number;
  y: number;
  kademe: [number, number];
  kurallar: string[];
  evre?: string;
  /** Kabul ölçütleri (genel.md §5): verilmeyen denetlenmez. */
  enYuksekTeknik?: [number, number];
  zorAdim?: [number, number];
  sayiliKutuk?: [number, number];
  sifirKutuk?: [number, number];
  teknikAdim?: KabulOlcutu['teknikAdim'];
}

/** Plan satırından üretecin kabul ölçütü. */
function planKabul(p: PlanSeviye): KabulOlcutu {
  const k: KabulOlcutu = {};
  if (p.enYuksekTeknik) k.enYuksekTeknik = p.enYuksekTeknik;
  if (p.zorAdim) k.zorAdim = p.zorAdim;
  if (p.sayiliKutuk) k.sayiliKutuk = p.sayiliKutuk;
  if (p.sifirKutuk) k.sifirKutuk = p.sifirKutuk;
  if (p.teknikAdim) k.teknikAdim = p.teknikAdim;
  return k;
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
const bas = performance.now();

for (const p of plan) {
  const kutuk = p.kurallar.includes('kutuk');
  const id = `d${DUNYA}-${String(p.no).padStart(3, '0')}`;
  let bulunan: Seviye | null = null;
  // Yalnızca temel kurallı seviyeler sayısız tahtada tek çözümlü olamaz (ölçüldü); öğretici kipiyle
  // birkaç çözüm parçası `verilen` olarak baştan konur (KARARLAR.md, Ajan 04). Kalan hamle seviyeyle artar.
  const kalanHamle = OGRETICI_HAMLE[p.no] ?? [3, 5];
  const kurallar: UretecKurallari = kutuk ? { kutuk: true } : { kutuk: false, ogretici: { kalanHamle } };
  for (let ek = 0; ek < 50 && !bulunan; ek++) {
    const tohum = DUNYA * 1_000_000 + p.no * 1000 + ek;
    const s = seviyeUret({ tohum, g: p.g, y: p.y, hedefKademe: p.kademe, kabul: kutuk ? planKabul(p) : undefined, kurallar, enFazlaDeneme: 4000, id });
    if (!s) continue;
    const imza = kanonikImza(s.g, s.y, s.tahta);
    if (imzalar.has(imza)) continue;
    imzalar.add(imza);
    bulunan = s;
  }
  if (!bulunan) {
    console.error(`HATA ${id}: ${p.g}×${p.y}, kademe ${p.kademe.join('–')} için seviye üretilemedi.`);
    process.exit(1);
  }
  if (kutuk && !kabulUyar(bulunan, planKabul(p))) {
    console.error(`HATA ${id}: kabul ölçütü tutmuyor.`);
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
console.log(`Üretilen seviye: ${seviyeler.length} (${Math.round(performance.now() - bas)} ms)`);
console.log(`Kademeler: ${seviyeler.map((s) => s.kademe).join(' ')}`);
