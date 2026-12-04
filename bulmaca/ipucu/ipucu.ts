// Açıklamalı ipucu motoru (Ajan 12). Saf TypeScript: DOM'a ve Node'a bağımlı değildir.
// İnsan çözücüsünün bir sonraki adımını (bulmaca/cozucu/insan.ts `sonrakiAdim`) alır ve
// oyuncuya gösterilecek ipucuna çevirir: hangi hücreler, hangi kütük/hücreler vurgulanır,
// hangi dil anahtarı ve değişkenlerle NEDEN anlatılır. Metnin kendisi oyun/src/dil/ içindedir.
import { kisitModeliKur, secenekBul } from '../kisit.ts';
import { seviyeAyristir, type ParcaTuru, type Seviye } from '../model.ts';
import { ACIK } from '../cozucu/kesin.ts';
import { celiskiBul, sonrakiAdim, type Adim, type Celiski, type Gerekce, type Teknik } from '../cozucu/insan.ts';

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
];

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
  if (ip.tur === 'koy') ip.dayanak = s.hazirlik.filter((a) => GORUNMEZ_TEKNIK.has(a.teknik)).map(adimdanIpucu);
  return ip;
}
