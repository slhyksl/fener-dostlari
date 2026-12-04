// `npm run seviye:uret`: tasarim/egri/egri.json planından 8 dünya × 75 seviyeyi üretir ve
// tasarim/seviyeler/dunya-<n>.json dosyalarına yazar. Aynı plan + aynı kod = aynı dosyalar (tekrarlanabilir).
//
//   npm run seviye:uret                 bütün dünyalar (seviyeler işçilerde paralel; sonuç işçi sayısından bağımsız)
//   npm run seviye:uret -- --dunya 3    yalnızca Dünya 3 (virgülle birden çok: --dunya 2,5)
//   --sirali                            işçi kullanmadan sırayla (aynı çıktı)
//
// Dünya 1'in 1–30'u oyuncu ilerlemesine bağlıdır: üretilen kopya depodakiyle birebir aynı değilse iş durur.
// Planın kademe aralığı (ya da kural kullanımı) belirlenen denemede tutmazsa aşamalı gevşetilir; her gevşetme
// sonda yazılır (tasarim/egri/genel.md §8'e işlenmesi gerekir).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import type { OzelKural } from '../cozucu/ozel.ts';
import type { Seviye } from '../model.ts';
import { kabulUyar, kanonikImza, seviyeUret, type KabulOlcutu, type OzelHucre, type UretecKurallari } from '../uretec/uretec.ts';

const kok = new URL('../../', import.meta.url);
const egriYolu = new URL('tasarim/egri/egri.json', kok);

export interface PlanSeviye {
  no: number;
  g: number;
  y: number;
  kademe: [number, number];
  kurallar: string[];
  evre?: string;
  yeni?: boolean;
  enYuksekTeknik?: [number, number];
  zorAdim?: [number, number];
  sayiliKutuk?: [number, number];
  sifirKutuk?: [number, number];
  teknikAdim?: KabulOlcutu['teknikAdim'];
}
interface PlanBlok {
  bas: number;
  son: number;
  kurallar: string[];
  ayar?: { cicek?: boolean };
}
interface PlanDunya {
  dunya: number;
  kademeAraligi: [number, number];
  bloklar: PlanBlok[];
  seviyeler: PlanSeviye[];
}

/** Dünyanın ana kuralı (o dünyada tanıtılan). */
export const ANA_KURAL: Record<number, OzelKural | null> = { 1: null, 2: 'su', 3: 'baykus', 4: 'ayna', 5: 'mum', 6: 'cit', 7: 'kovuk', 8: 'renk' };
/** D1 öğretici seviyelerde (yalnızca temel kural) oyuncuya kalan hamle aralığı. */
const D1_OGRETICI: Record<number, [number, number]> = { 1: [1, 2], 2: [2, 3], 3: [3, 4] };
/** D2–D8: her dünyanın ilk iki seviyesi yeni kuralın verilenli öğretici tahtasıdır (şartname 3.5). */
const OGRETICI: Record<number, [number, number]> = { 1: [2, 3], 2: [3, 4] };
/** Dünya 1'in oyuncu ilerlemesine bağlı, değişmemesi gereken seviyeleri. */
const D1_SABIT = 30;

/** Plan satırından üretecin kabul ölçütü. */
function planKabul(p: PlanSeviye): KabulOlcutu | undefined {
  const k: KabulOlcutu = {};
  if (p.enYuksekTeknik) k.enYuksekTeknik = p.enYuksekTeknik;
  if (p.zorAdim) k.zorAdim = p.zorAdim;
  if (p.sayiliKutuk) k.sayiliKutuk = p.sayiliKutuk;
  if (p.sifirKutuk) k.sifirKutuk = p.sifirKutuk;
  if (p.teknikAdim) k.teknikAdim = p.teknikAdim;
  return Object.keys(k).length ? k : undefined;
}

/** Özel hücre sayı aralığı: tahta büyüdükçe artar; tanıtımda 1–3 (genel.md §6). */
function ozelAralik(tur: OzelHucre, n: number, tanit: boolean): [number, number] {
  if (tanit) return tur === 'kovuk' ? [1, 1] : tur === 'baykus' ? [1, 2] : [1, 3];
  switch (tur) {
    case 'su':
      return [2, 2 + Math.floor(n / 14)];
    case 'baykus':
      return [1, 1 + Math.floor(n / 50)];
    case 'ayna':
    case 'cit':
      return [2, 2 + Math.floor(n / 25)];
    case 'kovuk':
      return [1, 1 + Math.floor(n / 50)];
    case 'cicek':
      return [2, 2 + Math.floor(n / 20)];
  }
}

export interface UretimAyari {
  dunya: number;
  p: PlanSeviye;
  blok: PlanBlok;
  /** Gevşetme aşaması (0 = plan aynen). */
  asama: number;
}

/** Plan satırından üreteç kuralları. Aşama 1+: yalnızca ana kural zorunlu; aşama 2+: kademe aralığı genişler. */
export function uretecKurallari(dunya: number, p: PlanSeviye, blok: PlanBlok, asama: number): { kurallar: UretecKurallari; kademe: [number, number] } {
  const ana = ANA_KURAL[dunya] ?? null;
  const n = p.g * p.y;
  const kural = new Set(p.kurallar);
  // Renkli öğretici tahta sayısız olamaz (karşı renkler birbirini görebildiği için yerleşim serbest kalır, ölçüldü):
  // D8'in ilk iki tahtası kütüklü üretilir; renk simetrisini kıran verilen parçalar öğretici işlevini görür.
  const ogretici = dunya === 1 ? !kural.has('kutuk') : OGRETICI[p.no] !== undefined && ana !== 'renk';
  const tanit = p.evre === 'tanit';
  const k: UretecKurallari = {};
  if (ogretici) k.ogretici = { kalanHamle: dunya === 1 ? (D1_OGRETICI[p.no] ?? [3, 5]) : OGRETICI[p.no]! };
  k.kutuk = !ogretici;
  if (kural.has('mum')) k.mumlar = true;
  if (kural.has('renk')) k.renkli = true;
  const ozel: Partial<Record<OzelHucre, [number, number]>> = {};
  for (const t of ['su', 'baykus', 'ayna', 'cit', 'kovuk'] as const) if (kural.has(t)) ozel[t] = ozelAralik(t, n, tanit && t === ana);
  if (kural.has('renk') && blok.ayar?.cicek !== false) ozel.cicek = ozelAralik('cicek', n, false);
  if (Object.keys(ozel).length) {
    k.ozel = ozel;
    // Işığı durduran/parça almayan özel hücreler de %30 sınırına girer: türü çoğaldıkça düz engel azalır.
    const engelGibi = (['baykus', 'ayna', 'cit', 'kovuk'] as const).filter((t) => ozel[t]).length;
    k.engelOrani = engelGibi >= 3 ? [0.04, 0.12] : engelGibi === 2 ? [0.06, 0.16] : [0.08, 0.22];
  }
  // Kural kullanımı: ana kural her zaman; aşama 0'da seviyedeki bütün özel kurallar (karıştırda eski kural da çözüme girmeli).
  const gerekli = new Set<OzelKural>();
  if (ana) gerekli.add(ana);
  if (asama === 0) for (const t of ['su', 'baykus', 'ayna', 'cit', 'kovuk', 'mum', 'renk'] as const) if (kural.has(t)) gerekli.add(t);
  if (gerekli.size) k.gerekli = [...gerekli];
  const genis = Math.max(0, asama - 1);
  const kademe: [number, number] = asama >= 4 ? [1, 10] : [Math.max(1, p.kademe[0] - genis), Math.min(10, p.kademe[1] + genis)];
  return { kurallar: k, kademe };
}

/** Aşama başına denenecek alt tohum sayısı (ek tohum × deneme). */
const ASAMA_BUTCE = [[6, 150], [4, 150], [4, 200], [4, 300], [10, 400]] as const;

export interface UretimSonucu {
  seviye: Seviye;
  asama: number;
  ms: number;
}

/** Bir plan satırından seviye üretir; kopya imzalar `imzalar` içinde. */
export function seviyeUretPlan(dunya: number, p: PlanSeviye, blok: PlanBlok, imzalar: Set<string>): UretimSonucu | null {
  const id = `d${dunya}-${String(p.no).padStart(3, '0')}`;
  const bas = performance.now();
  const kabul = planKabul(p);
  for (let asama = 0; asama < ASAMA_BUTCE.length; asama++) {
    const { kurallar, kademe } = uretecKurallari(dunya, p, blok, asama);
    // Dünya 1 K1'deki bütçeyle üretildi (1–30 birebir aynı kalmalı).
    const [ekSay, deneme] = dunya === 1 && asama === 0 ? [50, 4000] : ASAMA_BUTCE[asama]!;
    for (let ek = 0; ek < ekSay; ek++) {
      const tohum = dunya * 1_000_000 + p.no * 1000 + asama * 100 + ek;
      const s = seviyeUret({ tohum, g: p.g, y: p.y, hedefKademe: kademe, kabul: kurallar.ogretici ? undefined : kabul, kurallar, enFazlaDeneme: deneme, id });
      if (!s) continue;
      const imza = kanonikImza(s.g, s.y, s.tahta, { verilen: s.verilen, mumlar: s.mumlar, renkli: s.renkli });
      if (imzalar.has(imza)) continue;
      if (!kurallar.ogretici && kabul && !kabulUyar(s, kabul)) continue;
      imzalar.add(imza);
      return { seviye: s, asama, ms: performance.now() - bas };
    }
  }
  return null;
}

export interface DunyaSonucu {
  dunya: number;
  seviyeler: Seviye[];
  asamalar: number[];
  sureler: number[];
  hata?: string;
}

/** Bir plan satırı (kopya denetimi yalnızca kendi içinde; dünya içi kopyalar `birlestir` ile çözülür). */
export function planSeviyesiUret(d: PlanDunya, no: number): UretimSonucu | null {
  const p = d.seviyeler.find((x) => x.no === no)!;
  const blok = d.bloklar.find((b) => p.no >= b.bas && p.no <= b.son)!;
  return seviyeUretPlan(d.dunya, p, blok, new Set());
}

/**
 * Seviyeler birbirinden bağımsız üretilir (paralel çalışabilir); sonra seviye sırasıyla birleştirilir: aynı dünyada
 * daha önceki bir seviyenin kopyası çıkan seviye, o andaki imza kümesiyle yeniden üretilir. Sonuç işçi sayısından
 * ve sıradan bağımsızdır.
 */
export function birlestir(d: PlanDunya, uretilen: Map<number, UretimSonucu | null>): DunyaSonucu {
  const imzalar = new Set<string>();
  const sonuc: DunyaSonucu = { dunya: d.dunya, seviyeler: [], asamalar: [], sureler: [] };
  for (const p of d.seviyeler) {
    let u = uretilen.get(p.no) ?? null;
    const imza = (s: Seviye): string => kanonikImza(s.g, s.y, s.tahta, { verilen: s.verilen, mumlar: s.mumlar, renkli: s.renkli });
    if (u && imzalar.has(imza(u.seviye))) {
      const blok = d.bloklar.find((b) => p.no >= b.bas && p.no <= b.son)!;
      u = seviyeUretPlan(d.dunya, p, blok, new Set(imzalar));
    }
    if (!u) {
      sonuc.hata = `d${d.dunya}-${String(p.no).padStart(3, '0')}: ${p.g}×${p.y}, kademe ${p.kademe.join('–')}, kurallar ${p.kurallar.join('+')} için seviye üretilemedi`;
      return sonuc;
    }
    imzalar.add(imza(u.seviye));
    sonuc.seviyeler.push(u.seviye);
    sonuc.asamalar.push(u.asama);
    sonuc.sureler.push(u.ms);
  }
  return sonuc;
}

function planOku(): PlanDunya[] {
  if (!existsSync(egriYolu)) throw new Error('tasarim/egri/egri.json yok');
  return (JSON.parse(readFileSync(egriYolu, 'utf8')) as { dunyalar: PlanDunya[] }).dunyalar;
}

/** Arka arkaya üç zor seviye yok (genel.md §4.2: zor = zirve ya da üst kademesi tavana ≤1 uzak karıştır). */
function ucZorDenetle(d: PlanDunya, seviyeler: Seviye[]): string | null {
  const tavan = d.kademeAraligi[1];
  const zor = d.seviyeler.map((p, i) => p.evre === 'zirve' || (p.evre === 'karistir' && seviyeler[i]!.kademe >= tavan - 1));
  for (let i = 2; i < zor.length; i++) if (zor[i] && zor[i - 1] && zor[i - 2]) return `${seviyeler[i - 2]!.id}–${seviyeler[i]!.id} arka arkaya üç zor seviye`;
  return null;
}

function dunyaYaz(d: PlanDunya, s: DunyaSonucu): string[] {
  const uyari: string[] = [];
  if (d.dunya === 1) {
    const yol = new URL('tasarim/seviyeler/dunya-1.json', kok);
    if (existsSync(yol)) {
      const eski = (JSON.parse(readFileSync(yol, 'utf8')) as { seviyeler: Seviye[] }).seviyeler.slice(0, D1_SABIT);
      for (let i = 0; i < eski.length; i++) {
        if (JSON.stringify(eski[i]) !== JSON.stringify(s.seviyeler[i])) throw new Error(`${eski[i]!.id} depodakinden farklı üretildi; Dünya 1'in 1–${D1_SABIT}'u değişemez`);
      }
    }
  }
  const z = ucZorDenetle(d, s.seviyeler);
  if (z) uyari.push(`D${d.dunya}: ${z}`);
  const paket = { sema: 1, dunya: d.dunya, seviyeler: s.seviyeler };
  writeFileSync(new URL(`tasarim/seviyeler/dunya-${d.dunya}.json`, kok), JSON.stringify(paket, null, 1) + '\n');
  return uyari;
}

function ozet(d: PlanDunya, s: DunyaSonucu, ms: number): string {
  const dag = new Map<number, number>();
  for (const x of s.seviyeler) dag.set(x.kademe, (dag.get(x.kademe) ?? 0) + 1);
  const gevsek = d.seviyeler.map((p, i) => ({ p, a: s.asamalar[i]!, k: s.seviyeler[i]!.kademe })).filter((x) => x.a > 0);
  const satir = [
    `Dünya ${d.dunya}: ${s.seviyeler.length} seviye, ${(ms / 1000).toFixed(1)} sn; kademe dağılımı ${[...dag].sort((a, b) => a[0] - b[0]).map(([k, n]) => `${k}:${n}`).join(' ')}`,
  ];
  for (const x of gevsek) satir.push(`  gevşetme ${x.a}: ${x.p.no} (plan ${x.p.kademe.join('–')}, üretilen ${x.k})`);
  return satir.join('\n');
}

// ---------------------------------------------------------------- çalıştırma

interface Is {
  dunya: number;
  no: number;
}
interface IsSonucu extends Is {
  u: UretimSonucu | null;
}

if (!isMainThread && workerData?.uretIsleri) {
  const plan = planOku();
  for (const is of workerData.uretIsleri as Is[]) {
    const u = planSeviyesiUret(plan.find((x) => x.dunya === is.dunya)!, is.no);
    parentPort!.postMessage({ ...is, u } satisfies IsSonucu);
  }
} else if (isMainThread && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv.slice(2);
  const i = arg.findIndex((a) => a === '--dunya' || a.startsWith('--dunya='));
  const secim = i < 0 ? null : (arg[i]!.includes('=') ? arg[i]!.split('=')[1]! : arg[i + 1]!).split(',').map(Number);
  const plan = planOku().filter((d) => !secim || secim.includes(d.dunya));
  const bas = performance.now();
  const sonuclar = new Map<number, Map<number, UretimSonucu | null>>(plan.map((d) => [d.dunya, new Map()]));
  const isler: Is[] = plan.flatMap((d) => d.seviyeler.map((p) => ({ dunya: d.dunya, no: p.no })));
  const toplam = isler.length;
  let biten = 0;
  const kaydet = (r: IsSonucu): void => {
    sonuclar.get(r.dunya)!.set(r.no, r.u);
    biten++;
    if (biten % 25 === 0 || biten === toplam) console.log(`${biten}/${toplam} seviye · ${((performance.now() - bas) / 1000).toFixed(0)} sn`);
  };
  const bitir = (): void => {
    let hata = false;
    const uyarilar: string[] = [];
    for (const d of plan) {
      const t0 = performance.now();
      const s = birlestir(d, sonuclar.get(d.dunya)!);
      if (s.hata) {
        console.error(`HATA ${s.hata}`);
        hata = true;
        continue;
      }
      uyarilar.push(...dunyaYaz(d, s));
      console.log(ozet(d, s, s.sureler.reduce((a, b) => a + b, 0) + performance.now() - t0));
    }
    for (const u of uyarilar) console.error(`UYARI ${u}`);
    console.log(`Toplam: ${toplam} seviye, ${((performance.now() - bas) / 1000).toFixed(1)} sn (duvar saati)`);
    if (hata) process.exit(1);
  };
  if (arg.includes('--sirali')) {
    for (const is of isler) kaydet({ ...is, u: planSeviyesiUret(plan.find((d) => d.dunya === is.dunya)!, is.no) });
    bitir();
  } else {
    // Pahalı seviyeler (büyük tahta, ileri dünya) önce dağıtılır; her işçi kuyruktan küçük paketler alır.
    const kuyruk = [...isler].sort((a, b) => b.dunya - a.dunya || b.no - a.no);
    const isciSay = Math.max(1, Math.min(16, cpus().length - 1));
    let calisan = 0;
    const baslat = (): void => {
      const paket = kuyruk.splice(0, 3);
      if (!paket.length) {
        if (calisan === 0) bitir();
        return;
      }
      calisan++;
      const w = new Worker(new URL(import.meta.url), { workerData: { uretIsleri: paket } });
      w.on('message', (m: IsciSonucuMesaj) => kaydet(m));
      w.on('error', (e: Error) => {
        console.error(`HATA işçi: ${e.message}`);
        process.exit(1);
      });
      w.on('exit', () => {
        calisan--;
        baslat();
      });
    };
    for (let k = 0; k < isciSay; k++) baslat();
  }
}

type IsciSonucuMesaj = IsSonucu;
