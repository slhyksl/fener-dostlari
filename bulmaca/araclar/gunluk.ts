// `npm run gunluk:uret`: günlük bulmaca paketlerini üretir: uzak/gunluk/YYYY-AA.json (SEMA.md).
// Kurallar (tasarim/etkinlik/etkinlik.md §1.1, Ajan 09): Kolay 6×6 kademe 2–3 temel + kütük; Orta 8×8 kademe 4–6
// + en fazla 1 kural; Zor 10×10 kademe 7–9 + en fazla 2 kural. Kurallar yalnızca su, baykuş, ayna.
// Tohum tarihten türetilir (YYYYAAGG × 10 + zorluk): aynı gün her zaman aynı bulmaca. Yolculuk seviyeleriyle ve
// birbiriyle kanonik kopya yoktur (bütün dünya paketleri ve önceki günler imza kümesine girer).
//
//   npm run gunluk:uret                         2026-12-01'den 400 gün (ay sonuna tamamlanır)
//   npm run gunluk:uret -- --bas 2027-03-01 --gun 31
//   --sirali                                    işçi kullanmadan
//
// Aylar ayrı işçilerde paralel üretilir; kopya denetimi sonda sırayla yapılır, çakışan gün bir sonraki ek tohumla
// yeniden üretilir (sonuç işçi sayısından bağımsızdır).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import type { OzelKural } from '../cozucu/ozel.ts';
import type { Seviye } from '../model.ts';
import { kanonikImza, seviyeUret, type OzelHucre, type UretecKurallari } from '../uretec/uretec.ts';

const kok = new URL('../../', import.meta.url);
const klasor = new URL('uzak/gunluk/', kok);

export type GunlukZorluk = 'kolay' | 'orta' | 'zor';
export const ZORLUKLAR: readonly GunlukZorluk[] = ['kolay', 'orta', 'zor'];
const BOYUT: Record<GunlukZorluk, number> = { kolay: 6, orta: 8, zor: 10 };
const KADEME: Record<GunlukZorluk, [number, number]> = { kolay: [2, 3], orta: [4, 6], zor: [7, 9] };
const KURAL: readonly OzelHucre[] = ['su', 'baykus', 'ayna'];
/** Varsayılan başlangıç ve en az gün sayısı (görev K2: 2026-12-01'den ≥ 400 gün). */
const BAS = '2026-12-01';
const GUN = 400;

/** Günün kuralları: Orta günlere göre dönüşümlü (yalnız kütük, su, baykuş, ayna); Zor iki kural çifti (ya da tek). */
export function gunKurallari(gunNo: number, z: GunlukZorluk): OzelHucre[] {
  if (z === 'kolay') return [];
  if (z === 'orta') {
    const k = gunNo % 4;
    return k === 3 ? [] : [KURAL[k]!];
  }
  const ciftler: OzelHucre[][] = [['su', 'baykus'], ['baykus', 'ayna'], ['su', 'ayna'], ['ayna'], ['su', 'baykus'], ['baykus', 'ayna'], ['su', 'ayna']];
  return ciftler[gunNo % ciftler.length]!;
}

function ozelAralik(t: OzelHucre, n: number): [number, number] {
  if (t === 'baykus') return [1, 1 + Math.floor(n / 30)];
  if (t === 'su') return [2, 2 + Math.floor(n / 14)];
  return [2, 2 + Math.floor(n / 18)];
}

/** Gün dizgesinden tohum: YYYYAAGG × 10 + zorluk sırası. */
export function gunTohumu(gun: string, z: GunlukZorluk): number {
  return Number(gun.replace(/-/g, '')) * 10 + ZORLUKLAR.indexOf(z);
}

/** Kademe aralığı aşamalı gevşer (yolculuktakiyle aynı ilke); en son [1,10]. */
const ASAMA = [
  { gen: 0, ek: 4, deneme: 150 },
  { gen: 1, ek: 4, deneme: 200 },
  { gen: 2, ek: 4, deneme: 300 },
  { gen: 9, ek: 10, deneme: 400 },
] as const;

export interface GunlukSonuc {
  seviye: Seviye;
  asama: number;
}

/** Bir günün bir zorluğunu üretir. `ekBaslangic`: kopya çakışmasında sonraki ek tohumdan devam etmek için. */
export function gunlukUret(gun: string, gunNo: number, z: GunlukZorluk, kacinilan: (s: Seviye) => boolean, ekBaslangic = 0): GunlukSonuc | null {
  const n = BOYUT[z];
  const kurallar: UretecKurallari = { kutuk: true };
  const ozel = gunKurallari(gunNo, z);
  if (ozel.length) {
    kurallar.ozel = Object.fromEntries(ozel.map((t) => [t, ozelAralik(t, n * n)]));
    kurallar.engelOrani = [0.08, 0.22];
    kurallar.gerekli = ozel as OzelKural[]; // su, baykuş, ayna aynı zamanda kural adı
  }
  const id = `g${gun}-${z}`;
  for (let a = 0; a < ASAMA.length; a++) {
    const { gen, ek, deneme } = ASAMA[a]!;
    const hedef: [number, number] = [Math.max(1, KADEME[z][0] - gen), Math.min(10, KADEME[z][1] + gen)];
    const k: UretecKurallari = a === ASAMA.length - 1 ? { ...kurallar, gerekli: undefined } : kurallar;
    for (let e = a === 0 ? ekBaslangic : 0; e < ek; e++) {
      const s = seviyeUret({ tohum: gunTohumu(gun, z) * 100 + a * 10 + e, g: n, y: n, hedefKademe: hedef, kurallar: k, enFazlaDeneme: deneme, id });
      if (s && !kacinilan(s)) return { seviye: s, asama: a };
    }
  }
  return null;
}

/** [bas, bas + gun) günleri, son ayın sonuna kadar tamamlanmış; aylara bölünmüş. */
export function gunler(bas: string, gun: number): Map<string, { gun: string; no: number }[]> {
  const aylar = new Map<string, { gun: string; no: number }[]>();
  const t0 = Date.parse(bas + 'T00:00:00Z');
  let son = new Date(t0 + (gun - 1) * 86_400_000);
  son = new Date(Date.UTC(son.getUTCFullYear(), son.getUTCMonth() + 1, 0));
  for (let t = t0, no = 0; t <= son.getTime(); t += 86_400_000, no++) {
    const g = new Date(t).toISOString().slice(0, 10);
    const ay = g.slice(0, 7);
    if (!aylar.has(ay)) aylar.set(ay, []);
    aylar.get(ay)!.push({ gun: g, no: Math.round((t - Date.parse('2026-12-01T00:00:00Z')) / 86_400_000) });
  }
  return aylar;
}

const imza = (s: Seviye): string => kanonikImza(s.g, s.y, s.tahta, { verilen: s.verilen, mumlar: s.mumlar, renkli: s.renkli });

interface AyIsi {
  ay: string;
  gunler: { gun: string; no: number }[];
}
interface AySonucu {
  ay: string;
  gunler: Record<string, Record<GunlukZorluk, Seviye>>;
  asama: number[];
  hata?: string;
}

/** Bir ayı üretir (yalnızca ay içi kopyalardan kaçınır; yolculukla ve aylar arası kopya ana iş parçacığında). */
function ayUret(is: AyIsi, yolculuk: ReadonlySet<string>): AySonucu {
  const yerel = new Set<string>();
  const r: AySonucu = { ay: is.ay, gunler: {}, asama: [] };
  for (const { gun, no } of is.gunler) {
    const kume = {} as Record<GunlukZorluk, Seviye>;
    for (const z of ZORLUKLAR) {
      const u = gunlukUret(gun, no, z, (s) => yolculuk.has(imza(s)) || yerel.has(imza(s)));
      if (!u) {
        r.hata = `${gun}/${z} üretilemedi`;
        return r;
      }
      yerel.add(imza(u.seviye));
      kume[z] = u.seviye;
      r.asama.push(u.asama);
    }
    r.gunler[gun] = kume;
  }
  return r;
}

function yolculukImzalari(): Set<string> {
  const k = new Set<string>();
  const d = new URL('tasarim/seviyeler/', kok);
  for (const f of readdirSync(d).filter((x) => /^dunya-\d+\.json$/.test(x))) {
    for (const s of (JSON.parse(readFileSync(new URL(f, d), 'utf8')) as { seviyeler: Seviye[] }).seviyeler) k.add(imza(s));
  }
  return k;
}

if (!isMainThread && workerData?.gunlukAy) {
  const is = workerData.gunlukAy as AyIsi;
  parentPort!.postMessage(ayUret(is, new Set(workerData.yolculuk as string[])));
} else if (isMainThread && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv.slice(2);
  const deger = (ad: string): string | undefined => {
    const i = arg.findIndex((a) => a === `--${ad}` || a.startsWith(`--${ad}=`));
    if (i < 0) return undefined;
    return arg[i]!.includes('=') ? arg[i]!.split('=')[1] : arg[i + 1];
  };
  const bas = deger('bas') ?? BAS;
  const gunSay = Number(deger('gun') ?? GUN);
  const isler: AyIsi[] = [...gunler(bas, gunSay)].map(([ay, g]) => ({ ay, gunler: g }));
  const yolculuk = yolculukImzalari();
  const t0 = performance.now();
  const sonuclar: AySonucu[] = [];
  const bitir = (): void => {
    sonuclar.sort((a, b) => a.ay.localeCompare(b.ay));
    const hatalar = sonuclar.filter((s) => s.hata).map((s) => `${s.ay}: ${s.hata}`);
    if (hatalar.length) {
      for (const h of hatalar) console.error(`HATA ${h}`);
      process.exit(1);
    }
    // Aylar arası kopya: sırayla denetlenir; çakışan gün bir sonraki ek tohumla yeniden üretilir.
    const kume = new Set(yolculuk);
    let yeniden = 0;
    for (const s of sonuclar) {
      for (const [gun, z3] of Object.entries(s.gunler)) {
        for (const z of ZORLUKLAR) {
          let sv = z3[z];
          for (let ek = 1; kume.has(imza(sv)); ek++) {
            const no = Math.round((Date.parse(gun + 'T00:00:00Z') - Date.parse('2026-12-01T00:00:00Z')) / 86_400_000);
            const u = gunlukUret(gun, no, z, (x) => kume.has(imza(x)), ek);
            if (!u) throw new Error(`${gun}/${z} kopyasız üretilemedi`);
            sv = u.seviye;
            yeniden++;
          }
          z3[z] = sv;
          kume.add(imza(sv));
        }
      }
    }
    if (!existsSync(klasor)) mkdirSync(klasor, { recursive: true });
    const asama = [0, 0, 0, 0];
    for (const s of sonuclar) {
      writeFileSync(new URL(`${s.ay}.json`, klasor), JSON.stringify({ sema: 1, ay: s.ay, gunler: s.gunler }, null, 1) + '\n');
      for (const a of s.asama) asama[a]!++;
      const k = ZORLUKLAR.map((z) => Object.values(s.gunler).map((g) => g[z].kademe));
      console.log(`${s.ay}: ${Object.keys(s.gunler).length} gün; kademe kolay ${Math.min(...k[0]!)}–${Math.max(...k[0]!)}, orta ${Math.min(...k[1]!)}–${Math.max(...k[1]!)}, zor ${Math.min(...k[2]!)}–${Math.max(...k[2]!)}`);
    }
    const toplamGun = sonuclar.reduce((t, s) => t + Object.keys(s.gunler).length, 0);
    console.log(`Toplam: ${toplamGun} gün, ${toplamGun * 3} bulmaca, ${sonuclar.length} paket, ${((performance.now() - t0) / 1000).toFixed(1)} sn; gevşetme aşaması ${asama.map((n, i) => `${i}:${n}`).join(' ')}; kopya yüzünden yeniden ${yeniden}`);
  };
  if (arg.includes('--sirali')) {
    for (const is of isler) {
      sonuclar.push(ayUret(is, yolculuk));
      console.log(`${is.ay} bitti`);
    }
    bitir();
  } else {
    const kuyruk = [...isler];
    const isciSay = Math.max(1, Math.min(kuyruk.length, cpus().length - 1));
    let calisan = 0;
    const baslat = (): void => {
      const is = kuyruk.shift();
      if (!is) {
        if (calisan === 0) bitir();
        return;
      }
      calisan++;
      const w = new Worker(new URL(import.meta.url), { workerData: { gunlukAy: is, yolculuk: [...yolculuk] } });
      w.on('message', (m: AySonucu) => {
        sonuclar.push(m);
        console.log(`${m.ay} bitti${m.hata ? ` (HATA ${m.hata})` : ''}`);
      });
      w.on('error', (e: Error) => sonuclar.push({ ay: is.ay, gunler: {}, asama: [], hata: e.message }));
      w.on('exit', () => {
        calisan--;
        baslat();
      });
    };
    for (let k = 0; k < isciSay; k++) baslat();
  }
}
