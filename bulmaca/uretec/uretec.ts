// Tohumlu seviye üreteci (şartname 3.3). Akış: engel yerleşimi → geçerli fener dizilimi →
// bütün engellere sayı → tek çözüm kalacak şekilde sayı silme → insan çözücüsüyle derecelendirme.
// Hedef kademe dışındaysa atılır, sıradaki alt tohum denenir. Aynı tohum her zaman aynı seviyeyi verir.
import { ACIK, KAPALI, coz, cozumSay, cozumuDiziyeCevir } from '../cozucu/kesin.ts';
import { insanCoz, type Adim } from '../cozucu/insan.ts';
import { ozelGerekceler, type OzelKural } from '../cozucu/ozel.ts';
import { kisitModeliKur, type KisitModeli } from '../kisit.ts';
import { isikYolu } from '../isik.ts';
import { cozumuAyristir, seviyeAyristir, type ParcaTuru, type Seviye } from '../model.ts';
import { altTohum, rastgeleKur, type Rastgele } from './rastgele.ts';

/**
 * Üretimde kullanılacak kurallar. K1: yalnızca temel kural ve sayılı kütük.
 * Yeni dünya kuralları (su, baykuş, ayna, mum, çit, kovuk, renkli) buraya alan olarak eklenir.
 */
export interface UretecKurallari {
  /** Sayılı kütük kullanılsın mı? (varsayılan true) */
  kutuk?: boolean;
  /** Engel oranı aralığı, tahtanın kesri (varsayılan [0.12, 0.28]; üst sınır her durumda 0.30). */
  engelOrani?: [number, number];
  /** Tek çözümü bozmayan sayıların silinme olasılığı aralığı (varsayılan [0.6, 1]). Düşük = daha çok ipucu, daha kolay. */
  silmeOrani?: [number, number];
  /**
   * Öğretici kipi (SEMA `verilen`): tahta sayısız kalır (kütük kapalı); tek çözüm, çözüm parçalarının
   * bir kısmı baştan konarak (`verilen`) sağlanır. Oyuncuya kalan hamle sayısı bu aralıkta olur.
   */
  ogretici?: { kalanHamle: [number, number] };
  /** Özel hücre sayıları [alt, üst] (D2–D8; kovuk: çift sayısı). Verilmeyen tür konmaz. */
  ozel?: Partial<Record<OzelHucre, [number, number]>>;
  /** Minik mum kullanılabilir (SEMA `mumlar`). */
  mumlar?: boolean;
  /** Renkli fenerler (SEMA `renkli`). Çiçeksiz renkli tahtada renk simetrisini kırmak için bir parça verilir. */
  renkli?: boolean;
  /** Çözümde gerçekten kullanılması gereken kurallar (tanıt/karıştır; bkz. `kuralKullanildi`). */
  gerekli?: OzelKural[];
}

/** Üretecin yerleştirdiği özel hücre türleri (SEMA: `~` `o` `/\` `><^v` `a–h` `A/B`). */
export type OzelHucre = 'su' | 'baykus' | 'ayna' | 'cit' | 'kovuk' | 'cicek';

/**
 * Kademeye ek kabul ölçütleri (tasarim/egri/genel.md §5, seviye başına isteğe bağlı alanlar).
 * Hepsi [alt, üst] dahil aralıktır; verilmeyen ölçüt denetlenmez.
 */
export interface KabulOlcutu {
  /** İnsan çözücüsünün kullandığı en yüksek teknik (0–5; T3 = 3). */
  enYuksekTeknik?: [number, number];
  /** Zor adım sayısı: T4 + T5 adımlarının toplamı. */
  zorAdim?: [number, number];
  /** Tahtadaki sayılı kütük sayısı. */
  sayiliKutuk?: [number, number];
  /** Tahtadaki 0 yazılı kütük sayısı. */
  sifirKutuk?: [number, number];
  /** Teknik başına adım sayısı aralığı, ör. { T3: [0, 5] } (darboğaz sayısı; yeni oyuncunun takılma riski). */
  teknikAdim?: Partial<Record<'T1' | 'T2' | 'T3' | 'T4' | 'T5', [number, number]>>;
}

/** Üretilen seviye kabul ölçütlerine uyuyor mu? (saf; testlerde ve `seviye:uret` denetiminde de kullanılır) */
export function kabulUyar(
  s: Pick<Seviye, 'tahta' | 'teknikler'> & { enYuksek?: number },
  k: KabulOlcutu | undefined,
): boolean {
  if (!k) return true;
  const ara = (x: number, a?: [number, number]): boolean => !a || (x >= a[0] && x <= a[1]);
  const t = s.teknikler ?? {};
  const enYuksek = s.enYuksek ?? Math.max(0, ...Object.keys(t).map((x) => Number(x.slice(1))));
  const zor = (t['T4'] ?? 0) + (t['T5'] ?? 0);
  const metin = s.tahta.join('');
  const sayili = (metin.match(/[0-4]/g) ?? []).length;
  const sifir = (metin.match(/0/g) ?? []).length;
  const teknikTutar = Object.entries(k.teknikAdim ?? {}).every(([ad, a]) => ara(t[ad] ?? 0, a));
  return ara(enYuksek, k.enYuksekTeknik) && ara(zor, k.zorAdim) && ara(sayili, k.sayiliKutuk) && ara(sifir, k.sifirKutuk) && teknikTutar;
}

export interface UretecAyari {
  tohum: number;
  g: number;
  y: number;
  /** Kabul edilen kademe aralığı [min, max]. */
  hedefKademe: [number, number];
  /** Kademeye ek kabul ölçütleri (en yüksek teknik, zor adım, kütük sayıları). */
  kabul?: KabulOlcutu;
  kurallar?: UretecKurallari;
  /** Denenecek en fazla alt tohum (varsayılan 400). */
  enFazlaDeneme?: number;
  /** Seviyeye yazılacak kimlik. */
  id?: string;
  /** Verilirse ret nedenleri sayılır (tanı için: engel, ozel, dizilim, tur, tek, insan, kademe, kabul, kural). */
  istatistik?: Record<string, number>;
}

const ENGEL_UST_SINIR = 0.3;

/** Simetri türleri: 0 yok, 1 180° dönme, 2 sol-sağ ayna, 3 üst-alt ayna. */
function yorunge(g: number, y: number, i: number, simetri: number): number[] {
  const r = (i / g) | 0;
  const c = i % g;
  let j = i;
  if (simetri === 1) j = (y - 1 - r) * g + (g - 1 - c);
  else if (simetri === 2) j = r * g + (g - 1 - c);
  else if (simetri === 3) j = (y - 1 - r) * g + c;
  return j === i ? [i] : [i, j];
}

/** Engel yerleşimi; güzellik kurallarına uymazsa null. */
function engelYerlestir(rng: Rastgele, g: number, y: number, oran: [number, number]): Uint8Array | null {
  const n = g * y;
  const ust = Math.floor(n * ENGEL_UST_SINIR);
  const hedef = Math.min(ust, Math.round(n * (oran[0] + rng.sayi() * (oran[1] - oran[0]))));
  const z = rng.sayi();
  const simetri = z < 0.55 ? 1 : z < 0.7 ? 2 : z < 0.8 ? 3 : 0;
  const engel = new Uint8Array(n);
  let sayi = 0;
  for (let deneme = 0; sayi < hedef && deneme < n * 4; deneme++) {
    const i = rng.tam(n);
    if (engel[i]) continue;
    const yr = yorunge(g, y, i, simetri);
    if (sayi + yr.length > ust) continue;
    for (const j of yr) engel[j] = 1;
    sayi += yr.length;
  }
  // tek karelik anlamsız boşluk yok: dört yanı kapalı boş hücre
  for (let i = 0; i < n; i++) {
    if (engel[i]) continue;
    const r = (i / g) | 0;
    const c = i % g;
    const acik =
      (r > 0 && !engel[i - g]) || (r < y - 1 && !engel[i + g]) || (c > 0 && !engel[i - 1]) || (c < g - 1 && !engel[i + 1]);
    if (!acik) return null;
  }
  // bütün bir satırı ya da sütunu kaplayan engel duvarı yok
  for (let r = 0; r < y; r++) {
    let t = 0;
    for (let c = 0; c < g; c++) t += engel[r * g + c]!;
    if (t === g) return null;
  }
  for (let c = 0; c < g; c++) {
    let t = 0;
    for (let r = 0; r < y; r++) t += engel[r * g + c]!;
    if (t === y) return null;
  }
  return engel;
}

/** Rastgele sırayla, karanlık kalan her hücreye çakışmasız bir parça koyarak geçerli dizilim kurar. */
function dizilimKur(rng: Rastgele, km: KisitModeli, ikinciGecis: boolean): Int8Array | null {
  const d = new Int8Array(km.m);
  const yanik = new Uint8Array(km.tahta.n);
  const engelli = new Uint8Array(km.m);
  for (let s = 0; s < km.m; s++) if (km.yasak[s]) engelli[s] = 1;
  const ac = (s: number): void => {
    d[s] = ACIK;
    for (const x of km.isik[s]!) yanik[x] = 1;
    for (const c of km.cakisma[s]!) engelli[c] = 1;
  };
  // Mumlu seviyede ışınları en fazla 2 adım giden ("kısa") hücrede fener ile mum aynı yeri aydınlatır; oradaki
  // parçanın türü hiçbir zaman zorunlu olmaz. Böyle hücrelere parça konmaz, dışarıdan aydınlatılır.
  const kisa = new Set(km.tahta.parcalar.includes('mum') ? kisaHucreler(km) : []);
  const hucreler = rng.karistir(Array.from({ length: km.tahta.n }, (_, i) => i));
  for (const h of hucreler) {
    if (yanik[h] || kisa.has(h)) continue;
    const secenekler = rng.karistir(Array.from(km.hucreSecenek[h]!).filter((s) => !engelli[s]));
    const s = secenekler[0];
    if (s === undefined) continue;
    ac(s);
  }
  // Özel hücreli tahtalarda (su, çiçek) kendi hücresine parça konamayan açılacak hücreler başka yerden aydınlatılır;
  // mumlu seviyede kısa hücreler de önce dışarıdan, olmazsa kendi içinden.
  if (ikinciGecis || kisa.size) {
    for (const k of km.kisitlar) {
      if (k.tur !== 'kapsama' || k.secenekler.some((s) => d[s] === ACIK)) continue;
      const hepsi = Array.from(k.secenekler).filter((s) => !engelli[s] && d[s] !== ACIK);
      const dis = hepsi.filter((s) => !kisa.has(km.secHucre[s]!));
      const aday = dis.length ? dis : hepsi;
      if (aday.length === 0) return null;
      ac(aday[rng.tam(aday.length)]!);
    }
  }
  // bütün kapsama kısıtları karşılanmalı
  for (const k of km.kisitlar) {
    if (k.tur !== 'kapsama') continue;
    if (!k.secenekler.some((s) => d[s] === ACIK)) return null;
  }
  return d;
}

/** Fener ve mumun aynı hücreleri aydınlattığı hücreler (mumlu seviye). */
function kisaHucreler(km: KisitModeli): number[] {
  const r: number[] = [];
  for (let h = 0; h < km.tahta.n; h++) {
    const l = km.hucreSecenek[h]!;
    const f = Array.from(l).find((s) => km.secTur[s] === 'fener');
    const m = Array.from(l).find((s) => km.secTur[s] === 'mum');
    if (f !== undefined && m !== undefined && km.isik[f]!.length === km.isik[m]!.length) r.push(h);
  }
  return r;
}

/**
 * Mumlu dizilimde, fener olsa hiçbir parçayı görmeyecek mumlar fenere çevrilir (fener mumun aydınlattığı
 * her yeri aydınlatır). Böylece kalan her mumun türü zorunludur ("fener olsa göz kamaşırdı").
 */
function mumSadelestir(km: KisitModeli, d: Int8Array): void {
  for (let s = 0; s < km.m; s++) {
    if (d[s] !== ACIK || km.secTur[s] !== 'mum') continue;
    const h = km.secHucre[s]!;
    const f = Array.from(km.hucreSecenek[h]!).find((x) => km.secTur[x] === 'fener');
    if (f === undefined || km.yasak[f]) continue;
    if (Array.from(km.cakisma[f]!).some((c) => c !== s && d[c] === ACIK)) continue;
    d[s] = 0;
    d[f] = ACIK;
  }
}

/** Özel hücre karakterleri. */
const OZEL_SIRA: readonly OzelHucre[] = ['su', 'baykus', 'ayna', 'cit', 'kovuk', 'cicek'];
const ENGEL_GIBI: ReadonlySet<OzelHucre> = new Set<OzelHucre>(['baykus', 'ayna', 'cit', 'kovuk']);

/**
 * Boş çimenlere özel hücreleri yerleştirir (sabit sırayla; aynı tohum aynı tahta). Işığı durduran ya da
 * parça almayan hücreler (engel, baykuş, ayna, çit, kovuk) birlikte tahtanın %30'unu geçmez.
 */
function ozelYerlestir(rng: Rastgele, g: number, y: number, h: string[], ozel: Partial<Record<OzelHucre, [number, number]>>): boolean {
  const n = g * y;
  const ust = Math.floor(n * ENGEL_UST_SINIR);
  let engelSay = h.filter((c) => c === '#').length;
  let kovukHarf = 0;
  for (const tur of OZEL_SIRA) {
    const ar = ozel[tur];
    if (!ar) continue;
    const adet = rng.aralik(ar[0], ar[1]);
    for (let k = 0; k < adet; k++) {
      const gerek = tur === 'kovuk' ? 2 : 1;
      if (ENGEL_GIBI.has(tur) && engelSay + gerek > ust) {
        if (k >= ar[0]) break; // en az sayı kondu; sınıra gelince bu tür burada biter
        return false;
      }
      const bos: number[] = [];
      for (let i = 0; i < n; i++) if (h[i] === '.') bos.push(i);
      if (bos.length < gerek + 4) return false;
      let a = bos[rng.tam(bos.length)]!;
      if (tur === 'baykus') {
        // Baykuşun uzun görüş hatları geniş yasak bölgeler açar (iki baykuş hattının kesişimi hiç aydınlanamaz):
        // birkaç aday arasından en çok kapalı yanı olan (kenar ya da engel) seçilir.
        const kapali = (i: number): number => {
          const r = (i / g) | 0;
          const c = i % g;
          let n = 0;
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr < 0 || rr >= y || cc < 0 || cc >= g || h[rr * g + cc] !== '.') n++;
          }
          return n;
        };
        for (let k2 = 0; k2 < 5; k2++) {
          const b = bos[rng.tam(bos.length)]!;
          if (kapali(b) > kapali(a)) a = b;
        }
      }
      if (tur === 'su') h[a] = '~';
      else if (tur === 'baykus') h[a] = 'o';
      else if (tur === 'ayna') h[a] = rng.sayi() < 0.5 ? '/' : '\\';
      else if (tur === 'cit') h[a] = '^>v<'[rng.tam(4)]!;
      else if (tur === 'cicek') h[a] = rng.sayi() < 0.5 ? 'A' : 'B';
      else {
        if (kovukHarf >= 8) return false;
        const harf = String.fromCharCode(97 + kovukHarf++);
        h[a] = harf;
        const kalan = bos.filter((i) => i !== a);
        h[kalan[rng.tam(kalan.length)]!] = harf;
      }
      if (ENGEL_GIBI.has(tur)) engelSay += gerek;
    }
  }
  return true;
}

function satirlar(g: number, y: number, h: string[]): string[] {
  const r: string[] = [];
  for (let i = 0; i < y; i++) r.push(h.slice(i * g, i * g + g).join(''));
  return r;
}

type Bayrak = { mumlar?: boolean; renkli?: boolean };

function modelKur(g: number, y: number, h: string[], verilen?: string, bayrak: Bayrak = {}): KisitModeli {
  return kisitModeliKur(seviyeAyristir({ g, y, tahta: satirlar(g, y, h), verilen, ...bayrak }));
}

/**
 * `km` (sayılar henüz engel) modeline tahtadaki sayılı kütüklerin kısıtlarını ekler. Sayı ışığı değiştirmediği için
 * seçenekler, ışık ve çakışmalar aynıdır; kısıtlar kisitModeliKur ile aynı (hücre) sırasıyla kurulur. Yalnızca
 * kesin çözücü için (tahta alanı güncellenmez).
 */
function sayiliModel(km: KisitModeli, h: readonly string[]): KisitModeli {
  const { g, y, n } = km.tahta;
  const kapsama = new Map<number, (typeof km.kisitlar)[number]>();
  for (const k of km.kisitlar) if (k.tur === 'kapsama') kapsama.set(k.hucre, k);
  const kisitlar: KisitModeli['kisitlar'] = [];
  for (let i = 0; i < n; i++) {
    const k = kapsama.get(i);
    if (k) kisitlar.push(k);
    else if (h[i]! >= '0' && h[i]! <= '4') {
      const l: number[] = [];
      const r = (i / g) | 0;
      const c = i % g;
      if (r > 0) l.push(...km.hucreSecenek[i - g]!);
      if (c < g - 1) l.push(...km.hucreSecenek[i + 1]!);
      if (r < y - 1) l.push(...km.hucreSecenek[i + g]!);
      if (c > 0) l.push(...km.hucreSecenek[i - 1]!);
      const sayi = h[i]!.charCodeAt(0) - 48;
      kisitlar.push({ tur: 'sayi', hucre: i, min: sayi, max: sayi, secenekler: Int32Array.from(l.sort((a, b) => a - b)) });
    }
  }
  const secKisitL: number[][] = Array.from({ length: km.m }, () => []);
  kisitlar.forEach((k, ki) => {
    for (const x of k.secenekler) secKisitL[x]!.push(ki);
  });
  return { ...km, kisitlar, secKisit: secKisitL.map((l) => Int32Array.from(l)) };
}

/**
 * Öğretici kipi: dizilimin parçalarından en az sayıda olanı `verilen` yaparak tek çözüm kurar
 * (rastgele sırayla ekle, sonra gereksizleri çıkar), ardından kalan hamle hedef aralığa inene kadar
 * birkaç parça daha verir. Kalan hamle alt sınırın altındaysa null.
 */
function verilenSec(rng: Rastgele, km: KisitModeli, dizilim: Int8Array, kalanHamle: [number, number]): number[] | null {
  const parcalar = rng.karistir(Array.from({ length: km.m }, (_, i) => i).filter((s) => dizilim[s] === ACIK));
  const b = new Int8Array(km.m);
  const tek = (): boolean => cozumSay(km, 2, b) === 1;
  const verilen: number[] = [];
  for (const s of parcalar) {
    if (tek()) break;
    b[s] = ACIK;
    verilen.push(s);
  }
  if (!tek()) return null;
  // gereksiz verilenleri çıkar (en az sayıda)
  for (const s of [...verilen]) {
    b[s] = 0;
    if (tek()) verilen.splice(verilen.indexOf(s), 1);
    else b[s] = ACIK;
  }
  const hedef = rng.aralik(kalanHamle[0], kalanHamle[1]);
  for (const s of parcalar) {
    if (parcalar.length - verilen.length <= hedef) break;
    if (b[s] === ACIK) continue;
    b[s] = ACIK;
    verilen.push(s);
  }
  const kalan = parcalar.length - verilen.length;
  if (kalan < kalanHamle[0] || kalan > kalanHamle[1]) return null;
  return verilen;
}

// ---------------------------------------------------------------- tür zorlama (mum, renk)
// Çok türlü seviyede kütükler türü ayırt edemez; tek çözüm için her parçanın türü tahtadan zorunlu olmalı.
// Mum: fener olsa bir parçayı görecek (ya da baykuşu uyandıracak) yerde mum; mumun yetmeyeceği uzak bir
// hücreyi tek başına aydınlatan yerde fener. Renk: karşı renkler birbirini görebilir; birbirini gören parçalar
// bir bileşen oluşturur ve bileşenin bütün renkleri birlikte çevrilebilir: her bileşen bir çiçekle (ya da çiçeksiz
// blokta bir verilen parçayla) sabitlenir.

type ParcaYeri = { hucre: number; tur: ParcaTuru };

function acikParcalar(km: KisitModeli, d: Int8Array): ParcaYeri[] {
  const l: ParcaYeri[] = [];
  for (let s = 0; s < km.m; s++) if (d[s] === ACIK) l.push({ hucre: km.secHucre[s]!, tur: km.secTur[s]! });
  return l;
}

function dizilimden(km: KisitModeli, l: readonly ParcaYeri[]): Int8Array | null {
  const d = new Int8Array(km.m);
  for (const p of l) {
    const s = km.hucreSecenek[p.hucre]?.find((x) => km.secTur[x] === p.tur);
    if (s === undefined) return null;
    d[s] = ACIK;
  }
  return d;
}

/** Tam dizilim geçerli mi: yasak yok, çakışma yok, bütün kapsamalar karşılanmış. */
function dizilimGecerli(km: KisitModeli, d: Int8Array): boolean {
  for (let s = 0; s < km.m; s++) {
    if (d[s] !== ACIK) continue;
    if (km.yasak[s]) return false;
    for (const c of km.cakisma[s]!) if (d[c] === ACIK) return false;
  }
  return km.kisitlar.every((k) => k.tur !== 'kapsama' || k.secenekler.some((x) => d[x] === ACIK));
}

/** Var olan parçaları koruyarak karanlık hücrelere parça ekler (dizilimKur ile aynı yöntem). */
function karanlikDoldur(rng: Rastgele, km: KisitModeli, d: Int8Array, yasakHucre = -1): boolean {
  const yanik = new Uint8Array(km.tahta.n);
  const engelli = new Uint8Array(km.m);
  for (let s = 0; s < km.m; s++) if (km.yasak[s] || km.secHucre[s] === yasakHucre) engelli[s] = 1;
  const ac = (s: number): void => {
    d[s] = ACIK;
    for (const x of km.isik[s]!) yanik[x] = 1;
    for (const c of km.cakisma[s]!) engelli[c] = 1;
  };
  for (let s = 0; s < km.m; s++) if (d[s] === ACIK) ac(s);
  const kisa = new Set(km.tahta.parcalar.includes('mum') ? kisaHucreler(km) : []);
  for (const h of rng.karistir(Array.from({ length: km.tahta.n }, (_, i) => i))) {
    if (yanik[h] || kisa.has(h)) continue;
    const l = Array.from(km.hucreSecenek[h]!).filter((s) => !engelli[s]);
    if (l.length) ac(l[rng.tam(l.length)]!);
  }
  for (const k of km.kisitlar) {
    if (k.tur !== 'kapsama' || k.secenekler.some((s) => d[s] === ACIK)) continue;
    const aday = Array.from(k.secenekler).filter((s) => !engelli[s]);
    if (aday.length === 0) return false;
    ac(aday[rng.tam(aday.length)]!);
  }
  return dizilimGecerli(km, d);
}

/** Türü tek başına değiştirilebilen (dizilim geçerli kalan) parçalar. */
function belirsizParcalar(km: KisitModeli, d: Int8Array): number[] {
  const r: number[] = [];
  for (let s = 0; s < km.m; s++) {
    if (d[s] !== ACIK) continue;
    for (const o of km.hucreSecenek[km.secHucre[s]!]!) {
      if (o === s || km.yasak[o]) continue;
      if (Array.from(km.cakisma[o]!).some((c) => c !== s && d[c] === ACIK)) continue;
      d[s] = 0;
      d[o] = ACIK;
      const gecerli = km.kisitlar.every((k) => k.tur !== 'kapsama' || k.secenekler.some((x) => d[x] === ACIK));
      d[o] = 0;
      d[s] = ACIK;
      if (gecerli) {
        r.push(s);
        break;
      }
    }
  }
  return r;
}

/** Işığı durduran ya da parça almayan hücre sayısı (şartname 3.3: en fazla %30). */
function engelSayisi(h: readonly string[]): number {
  let n = 0;
  for (const c of h) if (c !== '.' && c !== '~' && c !== 'A' && c !== 'B') n++;
  return n;
}

/**
 * Mumlu dizilimi onarır: türü belirsiz her fener için, mumun yetmeyeceği uzak bir hücreyi seçer ve o hücreyi
 * aydınlatan öbür parçaların ışığını hücrenin hemen önüne konan bir engelle keser; böylece o hücre yalnızca
 * fenerden ışık alır ve fener zorunlu olur. Karanlıkta kalan yerlere yeni parça eklenir. `h` ve `engel` yerinde değişir.
 */
function mumOnar(rng: Rastgele, g: number, y: number, h: string[], engel: Uint8Array, km: KisitModeli, d: Int8Array, bayrak: Bayrak): { km: KisitModeli; d: Int8Array } {
  const ust = Math.floor(g * y * ENGEL_UST_SINIR);
  for (let tur = 0; tur < 24; tur++) {
    const belirsiz = belirsizParcalar(km, d);
    if (belirsiz.length === 0) return { km, d };
    const s = belirsiz[rng.tam(belirsiz.length)]!;
    if (km.secTur[s] !== 'fener') return { km, d };
    const hucre = km.secHucre[s]!;
    const mum = Array.from(km.hucreSecenek[hucre]!).find((x) => km.secTur[x] === 'mum');
    if (mum === undefined) return { km, d };
    const mumIsik = new Set(km.isik[mum]!);
    const dolu = new Set(acikParcalar(km, d).map((p) => p.hucre));
    const uzak = rng.karistir(Array.from(km.isik[s]!).filter((c) => !mumIsik.has(c) && (h[c] === '.' || h[c] === '~') && !dolu.has(c)));
    let sonuc: { km: KisitModeli; d: Int8Array; bloklar: number[] } | null = null;
    for (const c of uzak.slice(0, 6)) {
      const bloklar: number[] = [];
      let olur = true;
      for (let x = 0; x < km.m && olur; x++) {
        if (d[x] !== ACIK || x === s || !km.isik[x]!.includes(c)) continue;
        const yol = isikYolu(km.tahta, km.secHucre[x]!, km.secTur[x]!, c);
        const b = yol && yol.length >= 2 ? yol[yol.length - 2]! : -1;
        if (b < 0 || h[b] !== '.' || dolu.has(b)) olur = false;
        else if (!bloklar.includes(b)) bloklar.push(b);
      }
      if (!olur || bloklar.length === 0 || engelSayisi(h) + bloklar.length > ust) continue;
      const h2 = h.slice();
      for (const b of bloklar) h2[b] = '#';
      const km2 = modelKur(g, y, h2, undefined, bayrak);
      const d2 = dizilimden(km2, acikParcalar(km, d));
      if (!d2 || !karanlikDoldur(rng, km2, d2)) continue;
      mumSadelestir(km2, d2);
      if (!dizilimGecerli(km2, d2)) continue;
      sonuc = { km: km2, d: d2, bloklar };
      break;
    }
    if (!sonuc) {
      // Cep doldurma: parçayı ve yalnızca onun aydınlattığı boş hücreleri engele çevir (kısa ceplerde tür hiç zorunlu olmaz).
      const yalniz = Array.from(km.isik[s]!).filter((c) => c !== hucre && !Array.from({ length: km.m }, (_, x) => x).some((x) => x !== s && d[x] === ACIK && km.isik[x]!.includes(c)));
      const cep = [hucre, ...yalniz];
      if (cep.every((c) => h[c] === '.') && engelSayisi(h) + cep.length <= ust) {
        const h2 = h.slice();
        for (const c of cep) h2[c] = '#';
        const km2 = modelKur(g, y, h2, undefined, bayrak);
        const d2 = dizilimden(km2, acikParcalar(km, d).filter((p) => p.hucre !== hucre));
        if (d2 && dizilimGecerli(km2, d2)) {
          for (const c of cep) {
            h[c] = '#';
            engel[c] = 1;
          }
          km = km2;
          d = d2;
          continue;
        }
      }
      // Engelle onarılamadı: belirsiz feneri kaldır, o hücre boş kalacak şekilde karanlığı yeniden doldur.
      const d2 = d.slice();
      d2[s] = 0;
      if (!karanlikDoldur(rng, km, d2, hucre)) return { km, d };
      mumSadelestir(km, d2);
      if (!dizilimGecerli(km, d2)) return { km, d };
      d = d2;
      continue;
    }
    for (const b of sonuc.bloklar) {
      h[b] = '#';
      engel[b] = 1;
    }
    km = sonuc.km;
    d = sonuc.d;
  }
  return { km, d };
}

/** Renkli dizilim: karanlık hücrelerin yanında, aydınlık hücrelere de (karşı renkle) parça konabilir. */
function renkDizilim(rng: Rastgele, km: KisitModeli, fazla: number): Int8Array | null {
  const d = new Int8Array(km.m);
  const yanik = new Uint8Array(km.tahta.n);
  const engelli = new Uint8Array(km.m);
  for (let s = 0; s < km.m; s++) if (km.yasak[s]) engelli[s] = 1;
  const ac = (s: number): void => {
    d[s] = ACIK;
    for (const x of km.isik[s]!) yanik[x] = 1;
    for (const c of km.cakisma[s]!) engelli[c] = 1;
  };
  for (const h of rng.karistir(Array.from({ length: km.tahta.n }, (_, i) => i))) {
    if (yanik[h] && rng.sayi() >= fazla) continue;
    if (Array.from(km.hucreSecenek[h]!).some((s) => d[s] === ACIK)) continue;
    const l = Array.from(km.hucreSecenek[h]!).filter((s) => !engelli[s]);
    if (l.length) ac(l[rng.tam(l.length)]!);
  }
  for (const k of km.kisitlar) {
    if (k.tur !== 'kapsama' || k.secenekler.some((s) => d[s] === ACIK)) continue;
    const aday = Array.from(k.secenekler).filter((s) => !engelli[s]);
    if (aday.length === 0) return null;
    ac(aday[rng.tam(aday.length)]!);
  }
  return dizilimGecerli(km, d) ? d : null;
}

/**
 * Renk sabitleme. Parçalar "görme" ilişkisiyle bileşenlere ayrılır. Çiçekli seviyede her bileşene, yalnızca o
 * bileşenin tek renkli ışığını alan boş bir hücre çiçeğe çevrilerek sabitlenir (sonra hedef sayıya kadar ek çiçek);
 * çiçeksiz seviyede her bileşenden bir parça verilir. `h` yerinde değişir.
 */
function renkSabitle(
  rng: Rastgele, g: number, y: number, h: string[], km: KisitModeli, d: Int8Array, bayrak: Bayrak, cicek: [number, number] | undefined,
): { km: KisitModeli; d: Int8Array; verilen: number[] } | null {
  const P: number[] = [];
  for (let s = 0; s < km.m; s++) if (d[s] === ACIK) P.push(s);
  const ata = P.map((_, i) => i);
  const kok = (i: number): number => (ata[i] === i ? i : (ata[i] = kok(ata[i]!)));
  for (let i = 0; i < P.length; i++) {
    for (let j = i + 1; j < P.length; j++) {
      if (km.isik[P[i]!]!.includes(km.secHucre[P[j]!]!) || km.isik[P[j]!]!.includes(km.secHucre[P[i]!]!)) ata[kok(i)] = kok(j);
    }
  }
  const bilesenler = [...new Set(P.map((_, i) => kok(i)))];
  if (!cicek) {
    const verilen = bilesenler.map((b) => {
      const l = P.filter((_, i) => kok(i) === b);
      return l[rng.tam(l.length)]!;
    });
    return { km, d, verilen };
  }
  const dolu = new Set(P.map((s) => km.secHucre[s]!));
  const adaylar: { hucre: number; bilesen: number; renk: string }[] = [];
  for (let c = 0; c < km.tahta.n; c++) {
    if (h[c] !== '.' || dolu.has(c)) continue;
    const yakan = P.map((s, i) => ({ s, i })).filter(({ s }) => km.isik[s]!.includes(c));
    if (yakan.length === 0) continue;
    // K bileşeninin bu hücreyi aydınlatan parçaları tek renkte ve o renkte başka yakan yok → çiçek K'yi sabitler.
    const renkOf = (x: number): string => (km.secTur[x] === 'fenerA' ? 'A' : 'B');
    for (const bb of new Set(yakan.map(({ i }) => kok(i)))) {
      const kendi = yakan.filter(({ i }) => kok(i) === bb);
      const r0 = renkOf(kendi[0]!.s);
      if (kendi.every(({ s }) => renkOf(s) === r0) && yakan.every(({ s, i }) => kok(i) === bb || renkOf(s) !== r0)) adaylar.push({ hucre: c, bilesen: bb, renk: r0 });
    }
  }
  rng.karistir(adaylar);
  const secilen: typeof adaylar = [];
  const verilen: number[] = [];
  for (const b of bilesenler) {
    const a = adaylar.find((x) => x.bilesen === b);
    if (a) secilen.push(a);
    else {
      // Çiçekle sabitlenemeyen bileşenden bir parça verilir (en fazla ekVerilenSiniri).
      const l = P.filter((_, i) => kok(i) === b);
      verilen.push(l[rng.tam(l.length)]!);
    }
  }
  if (verilen.length > ekVerilenSiniri(d) || adaylar.length === 0) return null;
  const hedef = rng.aralik(cicek[0], cicek[1]);
  for (const a of adaylar) {
    if (secilen.length >= hedef) break;
    if (!secilen.includes(a)) secilen.push(a);
  }
  if (secilen.length > Math.max(cicek[1], 2) + 2) return null;
  for (const a of secilen) h[a.hucre] = a.renk;
  const km2 = modelKur(g, y, h, undefined, bayrak);
  const d2 = dizilimden(km2, acikParcalar(km, d));
  if (!d2 || !dizilimGecerli(km2, d2)) return null;
  const verilen2: number[] = [];
  for (const s of verilen) {
    const x = km2.hucreSecenek[km.secHucre[s]!]!.find((o) => km2.secTur[o] === km.secTur[s]);
    if (x === undefined) return null;
    verilen2.push(x);
  }
  return { km: km2, d: d2, verilen: verilen2 };
}

/** Çok türlü seviyede tek çözüm için en fazla kaç parça baştan verilebilir: parçaların %25'i (en az 1). */
function ekVerilenSiniri(d: Int8Array, oran = 0.25): number {
  let n = 0;
  for (const v of d) if (v === ACIK) n++;
  return Math.max(1, Math.round(n * oran));
}

/**
 * `once` (açık = zaten verilen) korunarak tek çözüm için en az sayıda ek parça seçer (rastgele sırayla ekle,
 * gereksizleri çıkar). Ek sayısı `sinir`ı aşarsa null. Dönen liste bütün verilenlerdir.
 */
function ekVerilen(rng: Rastgele, km: KisitModeli, dizilim: Int8Array, once: Int8Array, sinir: number): number[] | null {
  const b = once.slice();
  const tek = (): boolean => cozumSay(km, 2, b) === 1;
  const ek: number[] = [];
  for (const s of rng.karistir(Array.from({ length: km.m }, (_, i) => i).filter((x) => dizilim[x] === ACIK && b[x] !== ACIK))) {
    if (tek()) break;
    b[s] = ACIK;
    ek.push(s);
    if (ek.length > sinir + 3) return null;
  }
  if (!tek()) return null;
  for (const s of [...ek]) {
    b[s] = 0;
    if (tek()) ek.splice(ek.indexOf(s), 1);
    else b[s] = ACIK;
  }
  if (ek.length > sinir) return null;
  const r: number[] = [];
  for (let s = 0; s < km.m; s++) if (b[s] === ACIK) r.push(s);
  return r;
}

/**
 * Kuralın çözümde gerçekten kullanıldığı (genel.md §6: "süs olarak değil, çözüme girmeli"):
 * mum → çözümde en az bir mum; renk → iki renk de var; diğerleri → insan çözücüsünün en az bir adımında
 * o kurala özgü gerekçe (ozel.ts) var.
 */
export function kuralKullanildi(km: KisitModeli, adimlar: readonly Adim[], cozum: string, kural: OzelKural): boolean {
  if (kural === 'mum') return cozum.includes('m');
  if (kural === 'renk') return cozum.includes('A') && cozum.includes('B');
  for (const a of adimlar) if (ozelGerekceler(km, a).some((o) => o.kural === kural)) return true;
  return false;
}

/** Tek bir alt tohumla üretim denemesi; geçersizse null. */
function birDeneme(tohum: number, ayar: UretecAyari): Omit<Seviye, 'id' | 'tohum'> | null {
  const { g, y } = ayar;
  const kurallar = ayar.kurallar ?? {};
  const bayrak: Bayrak = {};
  if (kurallar.mumlar) bayrak.mumlar = true;
  if (kurallar.renkli) bayrak.renkli = true;
  const ist = ayar.istatistik;
  const ret = (neden: string): null => {
    if (ist) ist[neden] = (ist[neden] ?? 0) + 1;
    return null;
  };
  const rng = rastgeleKur(tohum);
  const engel = engelYerlestir(rng, g, y, kurallar.engelOrani ?? [0.12, 0.28]);
  if (!engel) return ret('engel');
  const h: string[] = Array.from(engel, (e) => (e ? '#' : '.'));
  const renkKip = !!kurallar.renkli && !kurallar.ogretici;
  // Renkli seviyede çiçekler dizilimden sonra, bileşenleri sabitleyecek yerlere konur (renkSabitle).
  const onOzel = kurallar.ozel && renkKip ? { ...kurallar.ozel, cicek: undefined } : kurallar.ozel;
  if (onOzel && !ozelYerlestir(rng, g, y, h, onOzel)) return ret('ozel');
  let km0 = modelKur(g, y, h, undefined, bayrak);
  // Hiçbir yasak olmayan parçanın aydınlatamadığı hücre (ör. iki baykuş hattının kesişimi) engele çevrilir;
  // sınır aşılırsa tahta atılır.
  for (let tur = 0; tur < 3; tur++) {
    const karanlik = km0.kisitlar.filter((k) => k.tur === 'kapsama' && k.secenekler.every((x) => km0.yasak[x])).map((k) => k.hucre);
    if (karanlik.length === 0) break;
    if (tur === 2 || engelSayisi(h) + karanlik.length > Math.floor(g * y * ENGEL_UST_SINIR)) return ret('aydinlanamaz');
    for (const c of karanlik) {
      h[c] = '#';
      engel[c] = 1;
    }
    km0 = modelKur(g, y, h, undefined, bayrak);
  }
  // Renkli öğretici tahtada da karşı renkler birbirini görür: renkler zincirle zorunlu olur, az parça verilir.
  let dizilim = kurallar.renkli ? renkDizilim(rng, km0, 0.5) : dizilimKur(rng, km0, kurallar.ozel !== undefined);
  // Özel hücreli tahtada açgözlü dizilim sık takılır: aynı tahtada birkaç kez yeniden denenir (D1 yolu değişmez).
  for (let k = 0; !dizilim && (kurallar.ozel || kurallar.mumlar || kurallar.renkli) && k < 6; k++) {
    dizilim = kurallar.renkli ? renkDizilim(rng, km0, 0.5) : dizilimKur(rng, km0, kurallar.ozel !== undefined);
  }
  if (!dizilim) return ret('dizilim');
  let sabitVerilen: number[] = [];
  if (kurallar.mumlar) {
    mumSadelestir(km0, dizilim);
    if (!kurallar.ogretici) {
      const o = mumOnar(rng, g, y, h, engel, km0, dizilim, bayrak);
      km0 = o.km;
      dizilim = o.d;
    }
  }
  if (renkKip) {
    const o = renkSabitle(rng, g, y, h, km0, dizilim, bayrak, kurallar.ozel?.cicek);
    if (!o) return ret('cicek');
    km0 = o.km;
    dizilim = o.d;
    sabitVerilen = o.verilen;
  }
  const gerekli = kurallar.gerekli ?? [];
  const parcaDizi = cozumuDiziyeCevir(km0, Array.from({ length: km0.m }, (_, i) => i).filter((s) => dizilim[s] === ACIK));
  if (gerekli.includes('mum') && !parcaDizi.includes('m')) return ret('tur');
  if (gerekli.includes('renk') && !(parcaDizi.includes('A') && parcaDizi.includes('B'))) return ret('tur');

  let verilenDizi: string | undefined;
  if (!kurallar.ogretici && (kurallar.mumlar || renkKip) && belirsizParcalar(km0, dizilim).length > ekVerilenSiniri(dizilim)) return ret('turBelirsiz');
  if (kurallar.ogretici) {
    const v = verilenSec(rng, km0, dizilim, kurallar.ogretici.kalanHamle);
    if (!v) return ret('tek');
    verilenDizi = cozumuDiziyeCevir(km0, v);
  } else if (kurallar.kutuk ?? true) {
    // Çiçeksiz renkli tahtada her bileşenden bir parça baştan verilir (A↔B çevirme simetrisi kırılır).
    if (sabitVerilen.length) verilenDizi = cozumuDiziyeCevir(km0, sabitVerilen);
  // bütün engellere (en az bir boş komşusu olanlara) sayı yaz
    const sayililar: number[] = [];
    for (let i = 0; i < g * y; i++) {
      if (!engel[i]) continue;
      const r = (i / g) | 0;
      const c = i % g;
      const komsu = [r > 0 ? i - g : -1, c < g - 1 ? i + 1 : -1, r < y - 1 ? i + g : -1, c > 0 ? i - 1 : -1].filter((k) => k >= 0 && h[k] === '.');
      if (komsu.length === 0) continue;
      let n = 0;
      for (const k of komsu) for (const s of km0.hucreSecenek[k]!) if (dizilim[s] === ACIK) n++;
      h[i] = String(n);
      sayililar.push(i);
    }
    // Model sayılarla bir kez kurulur; verilen parçalar çözücüye başlangıç (açık) olarak verilir — modele
    // `verilen` yazmakla aynı sonuç, ama her sınamada yeniden kurulmaz.
    let kmS = sayiliModel(km0, h);
    let dS = dizilimden(kmS, acikParcalar(km0, dizilim));
    let vb = verilenDizi ? dizilimden(kmS, cozumuAyristir(verilenDizi)) : new Int8Array(kmS.m);
    if (!dS || !vb) return ret('dizilimden');
    if (kurallar.renkli && kurallar.ozel?.cicek) {
      // Karşı renkler birbirini görebildiği için bütün parçalar verilse bile fazladan parça sığabilir (yalnızca
      // öbür renkle aydınlanan boş hücreye). O hücreler çiçek olur (aydınlatan rengin çiçeği): parça alamazlar.
      const ust = Math.max(kurallar.ozel.cicek[1], 2) + 4;
      for (let tur = 0; cozumSay(kmS, 2, dS) !== 1; tur++) {
        const fazla = new Map<number, string>();
        for (let x = 0; x < kmS.m; x++) {
          const c = kmS.secHucre[x]!;
          if (dS[x] === ACIK || kmS.yasak[x] || fazla.has(c)) continue;
          const b = dS.slice();
          b[x] = ACIK;
          if (cozumSay(kmS, 1, b) === 0) continue;
          let yakan = -1;
          for (let sx = 0; sx < kmS.m && yakan < 0; sx++) if (dS[sx] === ACIK && kmS.isik[sx]!.includes(c)) yakan = sx;
          if (yakan < 0) return ret('fazla');
          fazla.set(c, kmS.secTur[yakan] === 'fenerA' ? 'A' : 'B');
        }
        const cicekSay = h.filter((v) => v === 'A' || v === 'B').length;
        if (tur >= 3 || fazla.size === 0 || cicekSay + fazla.size > ust) return ret('fazla');
        const parcalar = acikParcalar(kmS, dS);
        const verilenP = verilenDizi ? cozumuAyristir(verilenDizi) : [];
        for (const [c, r] of fazla) h[c] = r;
        kmS = modelKur(g, y, h, undefined, bayrak);
        dS = dizilimden(kmS, parcalar);
        vb = verilenDizi ? dizilimden(kmS, verilenP) : new Int8Array(kmS.m);
        if (!dS || !vb || !dizilimGecerli(kmS, dS)) return ret('fazla');
        if (verilenDizi) verilenDizi = cozumuDiziyeCevir(kmS, Array.from(vb.keys()).filter((x) => vb![x] === ACIK));
      }
      // Parçaların yeri de belirsiz kalabilir: başka bir çözümün parça koyduğu boş hücreye çiçek konur (o çözüm
      // düşer). Verilen parça yerine kural içeriği: çiçek sınırına kadar.
      for (let tur = 0; tur < 12 && cozumSay(kmS, 2, vb) !== 1; tur++) {
        let alt = coz(kmS, vb);
        if (alt && alt.every((x) => dS![x] === ACIK)) {
          alt = null;
          for (let x = 0; x < kmS.m && !alt; x++) {
            if (dS[x] !== ACIK || vb[x] === ACIK) continue;
            const b = vb.slice();
            b[x] = KAPALI;
            alt = coz(kmS, b);
          }
        }
        if (!alt) break;
        const doluD = new Set(acikParcalar(kmS, dS).map((p) => p.hucre));
        const aday = alt.map((x) => kmS.secHucre[x]!).filter((c) => h[c] === '.' && !doluD.has(c));
        if (aday.length === 0 || h.filter((v) => v === 'A' || v === 'B').length >= ust) break;
        const c = aday[rng.tam(aday.length)]!;
        let yakan = -1;
        for (let sx = 0; sx < kmS.m && yakan < 0; sx++) if (dS[sx] === ACIK && kmS.isik[sx]!.includes(c)) yakan = sx;
        if (yakan < 0) break;
        const parcalar = acikParcalar(kmS, dS);
        const verilenP = verilenDizi ? cozumuAyristir(verilenDizi) : [];
        h[c] = kmS.secTur[yakan] === 'fenerA' ? 'A' : 'B';
        kmS = modelKur(g, y, h, undefined, bayrak);
        dS = dizilimden(kmS, parcalar);
        vb = verilenDizi ? dizilimden(kmS, verilenP) : new Int8Array(kmS.m);
        if (!dS || !vb || !dizilimGecerli(kmS, dS)) return ret('fazla');
      }
    }
    if (cozumSay(kmS, 2, vb) !== 1) {
      // Çok türlü seviyede kütükler türü ve karşı renk görüşünü ayırt edemez: az sayıda parça baştan verilir.
      // Özel hücreli tek türlü tahtada (çok özel hücre = az kütük) daha az: parçaların %10'u.
      if (!kurallar.mumlar && !kurallar.renkli && !kurallar.ozel) return ret('tek');
      const sinir = kurallar.mumlar || kurallar.renkli ? ekVerilenSiniri(dS) : ekVerilenSiniri(dS, 0.1);
      const v = ekVerilen(rng, kmS, dS, vb, sinir);
      if (!v) return ret('ekVerilen');
      verilenDizi = cozumuDiziyeCevir(kmS, v);
      vb = new Int8Array(kmS.m);
      for (const x of v) vb[x] = ACIK;
    }
    const oran = kurallar.silmeOrani ?? [0.6, 1];
    const silme = oran[0] + rng.sayi() * (oran[1] - oran[0]);
    // Sayı silmek ışığı değiştirmez (kütük de engel de durdurur): silinen kütüğün kısıtı etkisiz kılınır (min 0).
    const kisitlar = kmS.kisitlar.slice();
    const kisitNo = new Map<number, number>();
    kisitlar.forEach((k, i) => {
      if (k.tur === 'sayi') kisitNo.set(k.hucre, i);
    });
    for (const i of rng.karistir(sayililar)) {
      if (rng.sayi() >= silme) continue;
      const ki = kisitNo.get(i)!;
      const eski = kisitlar[ki]!;
      kisitlar[ki] = { ...eski, min: 0, max: 1 << 20 };
      if (cozumSay({ ...kmS, kisitlar }, 2, vb) !== 1) kisitlar[ki] = eski;
      else h[i] = '#';
    }
  } else if (cozumSay(km0, 2) !== 1) return ret('tek');

  const km = modelKur(g, y, h, verilenDizi, bayrak);
  const insan = insanCoz(km);
  if (!insan.cozuldu) return ret('insan');
  if (insan.kademe < ayar.hedefKademe[0] || insan.kademe > ayar.hedefKademe[1]) return ret(insan.kademe < ayar.hedefKademe[0] ? 'kademeAlt' : 'kademeUst');
  if (!kabulUyar({ tahta: satirlar(g, y, h), teknikler: insan.teknikler, enYuksek: insan.enYuksek }, ayar.kabul)) return ret('kabul');
  const cozum = coz(km);
  if (!cozum) return null;
  const cozumDizi = cozumuDiziyeCevir(km, cozum);
  for (const k of gerekli) if (!kuralKullanildi(km, insan.adimlar, cozumDizi, k)) return ret('kural');
  return {
    g,
    y,
    tahta: satirlar(g, y, h),
    kademe: insan.kademe,
    teknikler: insan.teknikler,
    cozum: cozumDizi,
    ...bayrak,
    ...(verilenDizi !== undefined ? { verilen: verilenDizi } : {}),
  };
}

/** Tohumdan seviye üretir; `enFazlaDeneme` alt tohumda hedefe uyan çıkmazsa null. */
export function seviyeUret(ayar: UretecAyari): Seviye | null {
  const enFazla = ayar.enFazlaDeneme ?? 400;
  for (let i = 0; i < enFazla; i++) {
    const s = birDeneme(altTohum(ayar.tohum, i), ayar);
    if (s) return { id: ayar.id ?? '', tohum: ayar.tohum, ...s };
  }
  return null;
}

// ---------------------------------------------------------------- kanonik imza

const YON_VEKTOR: Record<string, [number, number]> = { '^': [-1, 0], '>': [0, 1], v: [1, 0], '<': [0, -1] };

/**
 * Döndürülmüş ve aynalanmış kopyaların aynı imzayı verdiği kanonik imza.
 * 8 dönüşümün (devrik × satır çevirme × sütun çevirme) en küçük metni alınır; aynalar ve çit okları
 * dönüşümle birlikte çevrilir, kovuk harfleri okuma sırasıyla yeniden adlandırılır (eşleşme korunur:
 * aynı harf = aynı çift). `ek` verilirse mum/renkli bayrağı ve verilen parçalar (aynı dönüşümle) imzaya girer.
 */
export function kanonikImza(
  g: number,
  y: number,
  tahta: readonly string[],
  ek: { verilen?: string; mumlar?: boolean; renkli?: boolean } = {},
): string {
  // B8: parça türleri ve verilen parçalar da imzaya girer (aynı tahta, farklı verilen = farklı seviye).
  const tur = `${ek.renkli ? 'R' : ''}${ek.mumlar ? 'M' : ''}`;
  let enIyi = '';
  for (let k = 0; k < 8; k++) {
    const devrik = (k & 4) !== 0;
    const cevirR = (k & 2) !== 0;
    const cevirC = (k & 1) !== 0;
    const g2 = devrik ? y : g;
    const y2 = devrik ? g : y;
    const vek = (dr: number, dc: number): [number, number] => {
      let a = dr;
      let b = dc;
      if (devrik) [a, b] = [b, a];
      if (cevirR) a = -a;
      if (cevirC) b = -b;
      return [a, b];
    };
    const satir: string[][] = Array.from({ length: y2 }, () => new Array<string>(g2).fill('.'));
    const verilen: string[] | null = ek.verilen !== undefined ? new Array<string>(g * y).fill('.') : null;
    for (let r = 0; r < y; r++) {
      for (let c = 0; c < g; c++) {
        let r2 = devrik ? c : r;
        let c2 = devrik ? r : c;
        if (cevirR) r2 = y2 - 1 - r2;
        if (cevirC) c2 = g2 - 1 - c2;
        let ch = tahta[r]![c]!;
        if (ch === '/' || ch === '\\') {
          const [a, b] = vek(ch === '/' ? -1 : 1, 1);
          ch = a * b < 0 ? '/' : '\\';
        } else if (ch in YON_VEKTOR) {
          const [dr, dc] = YON_VEKTOR[ch]!;
          const [a, b] = vek(dr, dc);
          ch = a < 0 ? '^' : a > 0 ? 'v' : b > 0 ? '>' : '<';
        }
        satir[r2]![c2] = ch;
        if (verilen) verilen[r2 * g2 + c2] = ek.verilen![r * g + c] ?? '.';
      }
    }
    // kovuk harflerini okuma sırasıyla yeniden adlandır
    const ad = new Map<string, string>();
    const metin = satir
      .map((s) =>
        s
          .map((ch) => {
            if (ch >= 'a' && ch <= 'h') {
              if (!ad.has(ch)) ad.set(ch, String.fromCharCode(97 + ad.size));
              return ad.get(ch)!;
            }
            return ch;
          })
          .join(''),
      )
      .join('/');
    const imza = `${tur}${g2}x${y2}:${metin}${verilen ? `|${verilen.join('')}` : ''}`;
    if (enIyi === '' || imza < enIyi) enIyi = imza;
  }
  return enIyi;
}
