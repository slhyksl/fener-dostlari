// Açıklamalı ipucu motoru (Ajan 12). Saf TypeScript: DOM'a ve Node'a bağımlı değildir.
// İnsan çözücüsünün bir sonraki adımını (bulmaca/cozucu/insan.ts `sonrakiAdim`) alır ve
// oyuncuya gösterilecek ipucuna çevirir: hangi hücreler, hangi kütük/hücreler vurgulanır,
// hangi dil anahtarı ve değişkenlerle NEDEN anlatılır. Metnin kendisi oyun/src/dil/ içindedir.
import { kisitModeliKur, secenekBul } from '../kisit.ts';
import { seviyeAyristir, type ParcaTuru, type Seviye } from '../model.ts';
import { ACIK } from '../cozucu/kesin.ts';
import { ozelGerekceler } from '../cozucu/ozel.ts';
import { isikYolu } from '../isik.ts';
import { celiskiBul, sonrakiAdim, type Adim, type Celiski, type Gerekce, type OzelGerekce, type Teknik } from '../cozucu/insan.ts';

/** İpucunun kurala özgü gerekçe türü: Ajan 10'un 11 türü ve ipucu motorunun kendi `mum-kisa` türü. */
export type IpucuOzel = OzelGerekce['tur'] | 'mum-kisa';

export type IpucuTuru = 'koy' | 'yaprak' | 'yanlis' | 'bitti' | 'yok';

export interface Ipucu {
  /** koy: parça konmalı · yaprak: buraya parça gelmez · yanlis: oyuncunun parçası çözümde yok · bitti · yok (ipucu bulunamadı). */
  tur: IpucuTuru;
  /** Hamlenin hücreleri (koy/yaprak) ya da yanlış parçaların hücreleri. İndeks: satır * g + sütun. */
  hucreler: number[];
  /** Konacak parçanın türü (yalnızca koy; `hucreler[0]` için). */
  parca?: ParcaTuru;
  /** `hucreler` ile aynı sırada parça türleri (koy, yaprak, yanlis). */
  parcalar?: ParcaTuru[];
  /** Gerekçenin dayandığı kütük ya da hücreler (çizimde ikinci vurgu). */
  vurgula: number[];
  /** Dil anahtarı (oyun/src/dil/*.json). */
  anahtar: string;
  /** Dil anahtarının yer tutucuları. `sayi` varsa çoğul biçimi de seçer. */
  degiskenler: Record<string, string | number>;
  /** Kullanılan teknik (koy/yaprak). */
  teknik?: Teknik;
  /**
   * Yalnızca koy: bu adımın dayandığı, tahtada kendiliğinden görünmeyen (T4/T5) eleme adımları,
   * uygulanma sırasıyla, yaprak ipucu olarak. Boşsa gerekçe tahtadan doğrudan okunur.
   * Arayüz bunları önce yaprak olarak gösterebilir; yoksa "tek yer kaldı" gibi cümleler eksik kalır.
   */
  dayanak?: Ipucu[];
  /** Kurala özgü gerekçe (bkz. `ozelUygula`): ana cümlenin yerini alan ya da ek cümlenin türü. */
  ozel?: IpucuOzel;
  /** Ana cümleden sonra gösterilecek kısa, kurala özgü ikinci cümle (yansıyan ışık, kovuk, çit, su, renk). */
  ek?: { anahtar: string; degiskenler: Record<string, string | number> };
}

/** Çelişki türü → anahtar parçası. */
const CELISKI_AD: Record<Celiski['tur'], string> = {
  karanlik: 'karanlik',
  kutuk: 'kutuk',
  gorusme: 'gorusme',
  baykus: 'baykus',
  ikilem: 'ikilem',
};

/** Gerekçe türü → anahtar parçası. */
const GEREKCE_AD: Record<Exclude<Gerekce['tur'], 'deneme'>, string> = {
  baykus: 'baykus',
  'sifir-kutuk': 'sifirKutuk',
  'kutuk-tam': 'kutukTam',
  'tek-isik': 'tekIsik',
  'kutuk-doldu': 'kutukDoldu',
  isikta: 'isikta',
  'karanlik-birakir': 'karanlikBirakir',
  'kutugu-bozar': 'kutuguBozar',
  'kutuk-sayim': 'kutukSayim',
};

/**
 * Motorun üretebileceği bütün dil anahtarları. Test, her birinin tr ve en sözlüğünde
 * bulunduğunu denetler; yeni gerekçe eklenirse buraya da eklenmelidir.
 */
export const IPUCU_ANAHTARLARI: readonly string[] = [
  'ipucu.t1.baykus',
  'ipucu.t1.sifirKutuk',
  'ipucu.t1.kutukTam',
  'ipucu.t2.tekIsik',
  'ipucu.t3.kutukDoldu',
  'ipucu.t3.isikta',
  'ipucu.t4.baykus',
  'ipucu.t4.isikta',
  'ipucu.t4.karanlikBirakir',
  'ipucu.t4.kutuguBozar',
  'ipucu.t4.kutukSayimKoy',
  'ipucu.t4.kutukSayimYaprak',
  ...['karanlik', 'kutuk', 'gorusme', 'baykus', 'ikilem'].flatMap((c) => [`ipucu.t5.koysaydik.${c}`, `ipucu.t5.bossaydik.${c}`]),
  'ipucu.yanlis.genel',
  'ipucu.yanlis.gorusme',
  'ipucu.yanlis.kutuk',
  'ipucu.yanlis.baykus',
  'ipucu.bitti',
  'ipucu.yok',
  ...[
    'suAydinlanmali', 'suUstunden', 'baykusGorur', 'yansiyanHat', 'tekYon', 'tekYonGerisi', 'kovukGecis', 'mumMenzil',
    'doluTurBelirsiz', 'doluTurBelirsizKutuk', 'ayniRenk', 'cicekRengiA', 'cicekRengiB', 'doluRenkBelirsiz', 'doluRenkBelirsizKutuk', 'mumKisa',
  ].map((a) => `ipucu.ozel.${a}`),
];

/** Ek cümle olarak (ana cümleden sonra) gösterilen kurala özgü gerekçeler: ışığın yolu üzerindeki özel hücreler ve renk. */
const EK_TURLERI: ReadonlySet<OzelGerekce['tur']> = new Set<OzelGerekce['tur']>(['kovuk-gecis', 'tek-yon', 'yansiyan-hat', 'ayni-renk', 'su-ustunden']);

/** Kurala özgü gerekçenin dil anahtarı ve vurgulanacak hücreleri. `kutukDoldu`: B2 kütük sayımı (T3) çeşidi. */
function ozelCumle(o: OzelGerekce, kutukDoldu: boolean): { anahtar: string; hucreler: number[] } {
  switch (o.tur) {
    case 'su-aydinlanmali':
      return { anahtar: 'ipucu.ozel.suAydinlanmali', hucreler: [o.su] };
    case 'su-ustunden':
      return { anahtar: 'ipucu.ozel.suUstunden', hucreler: [o.su] };
    case 'baykus-gorur':
      return { anahtar: 'ipucu.ozel.baykusGorur', hucreler: [o.baykus] };
    case 'yansiyan-hat':
      return { anahtar: 'ipucu.ozel.yansiyanHat', hucreler: [o.ayna] };
    case 'tek-yon':
      return { anahtar: o.gerisi ? 'ipucu.ozel.tekYonGerisi' : 'ipucu.ozel.tekYon', hucreler: [o.cit] };
    case 'kovuk-gecis':
      return { anahtar: 'ipucu.ozel.kovukGecis', hucreler: [o.kovuk, o.es] };
    case 'mum-menzil':
      return { anahtar: 'ipucu.ozel.mumMenzil', hucreler: [o.hedef] };
    case 'dolu-tur-belirsiz':
      return { anahtar: kutukDoldu ? 'ipucu.ozel.doluTurBelirsizKutuk' : 'ipucu.ozel.doluTurBelirsiz', hucreler: [o.hucre] };
    case 'dolu-renk-belirsiz':
      return { anahtar: kutukDoldu ? 'ipucu.ozel.doluRenkBelirsizKutuk' : 'ipucu.ozel.doluRenkBelirsiz', hucreler: [o.hucre] };
    case 'ayni-renk':
      return { anahtar: 'ipucu.ozel.ayniRenk', hucreler: [] };
    case 'cicek-rengi':
      return { anahtar: o.renk === 1 ? 'ipucu.ozel.cicekRengiA' : 'ipucu.ozel.cicekRengiB', hucreler: [o.cicek] };
  }
}

/**
 * Adımın kurala özgü gerekçelerini (Ajan 10, `Adim.ozel`) ipucuna işler:
 * - Ana cümlenin yerine geçenler: tür belirsiz dolu hücre (B2 eleme; "buraya koy" demek yanlış olurdu),
 *   T2'de çiçek rengi / mum menzili / su birikintisi, T1'de baykuş.
 * - Ek cümle: ışığın yolundaki kovuk, çit, ayna, su ya da aynı renk kuralı (öncelik sırasıyla ilki).
 * Vurgulanacak hücreler ikinci vurguya eklenir.
 */
function ozelUygula(ip: Ipucu, a: Adim): void {
  const l = a.ozel;
  if (!l || l.length === 0) return;
  const g = a.gerekce;
  let yer: OzelGerekce | undefined;
  if (ip.tur === 'yaprak') yer = l.find((o) => o.tur === 'dolu-tur-belirsiz' || o.tur === 'dolu-renk-belirsiz');
  if (!yer && ip.tur === 'koy' && g.tur === 'tek-isik') {
    const h = ip.hucreler[0];
    yer =
      l.find((o) => o.tur === 'cicek-rengi' && o.cicek === g.hucre) ??
      l.find((o) => o.tur === 'mum-menzil' && o.hedef === g.hucre && o.hucre === h) ??
      l.find((o) => o.tur === 'su-aydinlanmali' && o.su === g.hucre);
  }
  if (!yer && g.tur === 'baykus') yer = l.find((o) => o.tur === 'baykus-gorur' && o.baykus === g.baykus);
  const vurgu = new Set(ip.vurgula);
  const ekle = (hs: number[]) => {
    for (const h of hs) if (!ip.hucreler.includes(h) && !vurgu.has(h)) {
      vurgu.add(h);
      ip.vurgula.push(h);
    }
  };
  if (yer) {
    const c = ozelCumle(yer, g.tur === 'kutuk-doldu');
    ip.anahtar = c.anahtar;
    ip.ozel = yer.tur;
    ekle(c.hucreler);
  }
  const ek = l.find((o) => EK_TURLERI.has(o.tur));
  if (ek) {
    const c = ozelCumle(ek, false);
    ip.ek = { anahtar: c.anahtar, degiskenler: {} };
    ip.ozel ??= ek.tur;
    ekle(c.hucreler);
  }
}

function celiskiHucreleri(c: Celiski): number[] {
  let l: number[];
  if (c.tur === 'karanlik' || c.tur === 'ikilem') l = [c.hucre];
  else if (c.tur === 'kutuk') l = [c.kutuk];
  else if (c.tur === 'gorusme') l = c.a === c.b ? [c.a] : [c.a, c.b];
  else l = [c.baykus];
  return l.filter((h) => h >= 0);
}

/**
 * İnsan çözücüsünün tek bir adımını ipucuna çevirir (oyuncu durumuna bakmaz).
 * Parça açan adım `koy`, yalnızca eleyen adım `yaprak` olur.
 */
export function adimdanIpucu(adim: Adim): Ipucu {
  const koy = adim.acilan.length > 0;
  const refler = koy ? adim.acilan : adim.kapanan;
  const hucreler = refler.map((r) => r.hucre);
  const parcalar = refler.map((r) => r.tur);
  const g = adim.gerekce;
  const tk = adim.teknik.toLowerCase();
  let anahtar: string;
  let vurgula: number[];
  const degiskenler: Record<string, string | number> = {};
  switch (g.tur) {
    case 'baykus':
      vurgula = [g.baykus];
      anahtar = `ipucu.${tk}.baykus`;
      break;
    case 'sifir-kutuk':
    case 'kutuk-doldu':
    case 'kutugu-bozar':
      vurgula = [g.kutuk];
      degiskenler.sayi = g.sayi;
      anahtar = `ipucu.${tk}.${GEREKCE_AD[g.tur]}`;
      break;
    case 'kutuk-tam':
      vurgula = [g.kutuk];
      // Cümle kalan boş yer sayısını anlatır; çoğul biçim de ona göre seçilir.
      degiskenler.sayi = g.bos;
      degiskenler.kutukSayi = g.sayi;
      anahtar = `ipucu.${tk}.kutukTam`;
      break;
    case 'kutuk-sayim':
      vurgula = [g.kutuk];
      degiskenler.sayi = g.sayi;
      anahtar = `ipucu.${tk}.kutukSayim${koy ? 'Koy' : 'Yaprak'}`;
      break;
    case 'tek-isik':
    case 'karanlik-birakir':
      vurgula = [g.hucre];
      anahtar = `ipucu.${tk}.${GEREKCE_AD[g.tur]}`;
      break;
    case 'isikta':
      vurgula = [g.fener];
      anahtar = `ipucu.${tk}.isikta`;
      break;
    case 'deneme':
      vurgula = celiskiHucreleri(g.celiski);
      if (g.celiski.tur === 'kutuk') degiskenler.sayi = g.celiski.sayi;
      anahtar = `ipucu.${tk}.${g.deger === 'acik' ? 'koysaydik' : 'bossaydik'}.${CELISKI_AD[g.celiski.tur]}`;
      break;
  }
  const ip: Ipucu = { tur: koy ? 'koy' : 'yaprak', hucreler, parcalar, vurgula, anahtar, degiskenler, teknik: adim.teknik };
  if (koy) ip.parca = parcalar[0]!;
  ozelUygula(ip, adim);
  return ip;
}

/** Gerekçesi tahtaya bakınca doğrudan görünmeyen teknikler (varsayım ya da birlikte okuma gerektirir). */
const GORUNMEZ_TEKNIK: ReadonlySet<Teknik> = new Set<Teknik>(['T4', 'T5']);

type IpucuSeviyesi = Pick<Seviye, 'g' | 'y' | 'tahta' | 'mumlar' | 'renkli' | 'verilen'> & Partial<Pick<Seviye, 'cozum'>>;

/** Yanlış parçanın görünür nedenini bulur (başka parçayı görüyor, kütüğü taşırıyor, baykuşu aydınlatıyor). */
function yanlisIpucu(seviye: IpucuSeviyesi, acikParcalar: readonly { hucre: number; tur: ParcaTuru }[], yanlislar: { hucre: number; tur: ParcaTuru }[]): Ipucu {
  const hucreler = yanlislar.map((y) => y.hucre);
  const parcalar = yanlislar.map((y) => y.tur);
  const ip: Ipucu = { tur: 'yanlis', hucreler, parcalar, vurgula: [], anahtar: 'ipucu.yanlis.genel', degiskenler: { sayi: yanlislar.length } };
  const km = kisitModeliKur(seviyeAyristir(seviye));
  const d = new Int8Array(km.m);
  for (const s of km.verilen) d[s] = ACIK;
  for (const p of acikParcalar) {
    const s = secenekBul(km, p.hucre, p.tur);
    if (s >= 0) d[s] = ACIK;
  }
  const c = celiskiBul(km, d);
  if (!c) return ip;
  const yanlisHucre = new Set(hucreler);
  if (c.tur === 'gorusme' && (yanlisHucre.has(c.a) || yanlisHucre.has(c.b))) {
    ip.anahtar = 'ipucu.yanlis.gorusme';
    ip.vurgula = [c.a, c.b].filter((h) => !yanlisHucre.has(h));
    if (ip.vurgula.length === 0) ip.vurgula = [c.a, c.b];
  } else if (c.tur === 'kutuk') {
    ip.anahtar = 'ipucu.yanlis.kutuk';
    ip.vurgula = [c.kutuk];
    ip.degiskenler = { sayi: c.sayi };
  } else if (c.tur === 'baykus') {
    ip.anahtar = 'ipucu.yanlis.baykus';
    ip.vurgula = [c.baykus];
  }
  return ip;
}

/** Elemeyi anlatan, ek cümle olabilecek kural gerekçeleri (öncelik sırasıyla). */
const ELEME_EKLERI: readonly OzelGerekce['tur'][] = ['baykus-gorur', 'tek-yon', 'ayni-renk', 'kovuk-gecis', 'yansiyan-hat', 'su-ustunden'];

/**
 * "Tek yer kaldı" / "tek tür kaldı" ipucunda öbür adayları dünya kuralı elediyse bunu ek cümle olarak söyler
 * (baykuşu görür, çitten tek yönlü görür, aynı renk, kovuktan/aynadan/suyun üstünden görür).
 * Adaylar: T2'de hedefi aydınlatabilecek öbür seçenekler; çok türlü seviyede konacak hücrenin öbür türleri.
 * Her aday için onu kapatan en son hazırlık adımının o adaya özgü gerekçesine bakılır.
 */
function elemeEki(seviye: IpucuSeviyesi, ip: Ipucu, adim: Adim, hazirlik: readonly Adim[]): void {
  if (hazirlik.length === 0) return;
  const g = adim.gerekce;
  const hedefHucre = ip.hucreler[0]!;
  const km = kisitModeliKur(seviyeAyristir(seviye));
  const adayMi = (x: { hucre: number; tur: ParcaTuru }): boolean => {
    if (x.hucre === hedefHucre) return x.tur !== ip.parca;
    return g.tur === 'tek-isik' && isikYolu(km.tahta, x.hucre, x.tur, g.hucre) !== null;
  };
  for (let i = hazirlik.length - 1; i >= 0; i--) {
    const h = hazirlik[i]!;
    for (const x of h.kapanan) {
      if (!adayMi(x)) continue;
      if (x.hucre === hedefHucre && ip.parca === 'mum' && x.tur === 'fener' && h.gerekce.tur === 'isikta') {
        // Mumlu seviye: burada fener uzaktaki bir parçayı görürdü; mumun kısa ışığı görmez.
        ip.ek = { anahtar: 'ipucu.ozel.mumKisa', degiskenler: {} };
        ip.ozel ??= 'mum-kisa';
        if (!ip.vurgula.includes(h.gerekce.fener)) ip.vurgula.push(h.gerekce.fener);
        return;
      }
      const oz = ozelGerekceler(km, { ...h, kapanan: [x], ozel: [] });
      const o = ELEME_EKLERI.map((tur) => oz.find((y) => y.tur === tur)).find((y) => y !== undefined);
      if (!o) continue;
      const c = ozelCumle(o, false);
      ip.ek = { anahtar: c.anahtar, degiskenler: {} };
      ip.ozel ??= o.tur;
      for (const v of [...c.hucreler, x.hucre]) if (!ip.vurgula.includes(v) && !ip.hucreler.includes(v)) ip.vurgula.push(v);
      return;
    }
  }
}

/**
 * Oyuncunun tahtadaki parçalarına göre bir sonraki ipucunu verir.
 * - Çözümde olmayan bir parça varsa `yanlis` (nedeni görünürse ona göre anahtar).
 * - Bütün çözüm parçaları yerindeyse `bitti`.
 * - Bir parça konabiliyorsa `koy` (gerekli elemeler motorun içinde yapılır).
 * - Hiç konma adımı bulunamazsa en yakın eleme adımı `yaprak` olarak; o da yoksa `yok`.
 * Verilen (baştan konmuş) parçalar `acikParcalar` içinde olsun olmasın hesaba katılır.
 * Oyuncunun yaprakları motorun girdisi değildir; eleme adımları her seferinde yeniden bulunur.
 */
export function ipucuVer(seviye: IpucuSeviyesi, acikParcalar: readonly { hucre: number; tur: ParcaTuru }[]): Ipucu {
  const s = sonrakiAdim(seviye, acikParcalar);
  if (s.durum === 'yanlis') return yanlisIpucu(seviye, acikParcalar, s.yanlislar);
  if (s.durum === 'bitti') return { tur: 'bitti', hucreler: [], vurgula: [], anahtar: 'ipucu.bitti', degiskenler: {} };
  if (s.durum === 'takildi') return { tur: 'yok', hucreler: [], vurgula: [], anahtar: 'ipucu.yok', degiskenler: {} };
  const ip = adimdanIpucu(s.adim);
  if (ip.tur === 'koy') {
    ip.dayanak = s.hazirlik.filter((a) => GORUNMEZ_TEKNIK.has(a.teknik)).map(adimdanIpucu);
    if (!ip.ek) elemeEki(seviye, ip, s.adim, s.hazirlik);
  }
  return ip;
}
