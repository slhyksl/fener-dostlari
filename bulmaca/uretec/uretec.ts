// Tohumlu seviye üreteci (şartname 3.3). Akış: engel yerleşimi → geçerli fener dizilimi →
// bütün engellere sayı → tek çözüm kalacak şekilde sayı silme → insan çözücüsüyle derecelendirme.
// Hedef kademe dışındaysa atılır, sıradaki alt tohum denenir. Aynı tohum her zaman aynı seviyeyi verir.
import { ACIK, coz, cozumSay, cozumuDiziyeCevir } from '../cozucu/kesin.ts';
import { insanCoz } from '../cozucu/insan.ts';
import { kisitModeliKur, type KisitModeli } from '../kisit.ts';
import { seviyeAyristir, type Seviye } from '../model.ts';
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
}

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
function dizilimKur(rng: Rastgele, km: KisitModeli): Int8Array | null {
  const d = new Int8Array(km.m);
  const yanik = new Uint8Array(km.tahta.n);
  const engelli = new Uint8Array(km.m);
  for (let s = 0; s < km.m; s++) if (km.yasak[s]) engelli[s] = 1;
  const hucreler = rng.karistir(Array.from({ length: km.tahta.n }, (_, i) => i));
  for (const h of hucreler) {
    if (yanik[h]) continue;
    const secenekler = rng.karistir(Array.from(km.hucreSecenek[h]!).filter((s) => !engelli[s]));
    const s = secenekler[0];
    if (s === undefined) continue;
    d[s] = ACIK;
    for (const x of km.isik[s]!) yanik[x] = 1;
    for (const c of km.cakisma[s]!) engelli[c] = 1;
  }
  // bütün kapsama kısıtları karşılanmalı
  for (const k of km.kisitlar) {
    if (k.tur !== 'kapsama') continue;
    if (!k.secenekler.some((s) => d[s] === ACIK)) return null;
  }
  return d;
}

function satirlar(g: number, y: number, h: string[]): string[] {
  const r: string[] = [];
  for (let i = 0; i < y; i++) r.push(h.slice(i * g, i * g + g).join(''));
  return r;
}

function modelKur(g: number, y: number, h: string[], verilen?: string): KisitModeli {
  return kisitModeliKur(seviyeAyristir({ g, y, tahta: satirlar(g, y, h), verilen }));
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

/** Tek bir alt tohumla üretim denemesi; geçersizse null. */
function birDeneme(tohum: number, ayar: UretecAyari): Omit<Seviye, 'id' | 'tohum'> | null {
  const { g, y } = ayar;
  const kurallar = ayar.kurallar ?? {};
  const rng = rastgeleKur(tohum);
  const engel = engelYerlestir(rng, g, y, kurallar.engelOrani ?? [0.12, 0.28]);
  if (!engel) return null;
  const h: string[] = Array.from(engel, (e) => (e ? '#' : '.'));
  const km0 = modelKur(g, y, h);
  const dizilim = dizilimKur(rng, km0);
  if (!dizilim) return null;

  let verilenDizi: string | undefined;
  if (kurallar.ogretici) {
    const v = verilenSec(rng, km0, dizilim, kurallar.ogretici.kalanHamle);
    if (!v) return null;
    verilenDizi = cozumuDiziyeCevir(km0, v);
  } else if (kurallar.kutuk ?? true) {
    // bütün engellere (en az bir boş komşusu olanlara) sayı yaz
    const sayililar: number[] = [];
    for (let i = 0; i < g * y; i++) {
      if (!engel[i]) continue;
      const r = (i / g) | 0;
      const c = i % g;
      const komsu = [r > 0 ? i - g : -1, c < g - 1 ? i + 1 : -1, r < y - 1 ? i + g : -1, c > 0 ? i - 1 : -1].filter((k) => k >= 0 && !engel[k]);
      if (komsu.length === 0) continue;
      let n = 0;
      for (const k of komsu) for (const s of km0.hucreSecenek[k]!) if (dizilim[s] === ACIK) n++;
      h[i] = String(n);
      sayililar.push(i);
    }
    if (cozumSay(modelKur(g, y, h), 2) !== 1) return null;
    const oran = kurallar.silmeOrani ?? [0.6, 1];
    const silme = oran[0] + rng.sayi() * (oran[1] - oran[0]);
    for (const i of rng.karistir(sayililar)) {
      if (rng.sayi() >= silme) continue;
      const eski = h[i]!;
      h[i] = '#';
      if (cozumSay(modelKur(g, y, h), 2) !== 1) h[i] = eski;
    }
  } else if (cozumSay(km0, 2) !== 1) return null;

  const km = modelKur(g, y, h, verilenDizi);
  const insan = insanCoz(km);
  if (!insan.cozuldu) return null;
  if (insan.kademe < ayar.hedefKademe[0] || insan.kademe > ayar.hedefKademe[1]) return null;
  if (!kabulUyar({ tahta: satirlar(g, y, h), teknikler: insan.teknikler, enYuksek: insan.enYuksek }, ayar.kabul)) return null;
  const cozum = coz(km);
  if (!cozum) return null;
  return {
    g,
    y,
    tahta: satirlar(g, y, h),
    kademe: insan.kademe,
    teknikler: insan.teknikler,
    cozum: cozumuDiziyeCevir(km, cozum),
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
 * dönüşümle birlikte çevrilir, kovuk harfleri okuma sırasıyla yeniden adlandırılır.
 */
export function kanonikImza(g: number, y: number, tahta: readonly string[]): string {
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
    const imza = `${g2}x${y2}:${metin}`;
    if (enIyi === '' || imza < enIyi) enIyi = imza;
  }
  return enIyi;
}
