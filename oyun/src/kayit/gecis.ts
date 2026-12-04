// Kayıt geçiş zinciri (Ajan 16). Kural: hiçbir geçiş ilerlemeyi silmez; bilinmeyen alanlar taşınır.
import {
  KAYIT_SURUM,
  YAZI_OLCEK_EN_AZ,
  YAZI_OLCEK_EN_COK,
  kayitDenetle,
  kayitOnar,
  kayitTamamla,
  nesneMi,
  yeniKayit,
  type Kayit,
  type SeviyeIlerlemesi,
} from './sema.ts';

/** Arayüzün K1'deki geçici `localStorage` ilerleme anahtarı (`oyun/src/arayuz/ilerleme.ts`). */
export const V0_ILERLEME_ANAHTARI = 'fener-dostlari.ilerleme';
/** Arayüzün K1'deki geçici `localStorage` ayar anahtarı (`oyun/src/arayuz/ayarlar.ts`). */
export const V0_AYAR_ANAHTARI = 'fener-dostlari.ayarlar';

/**
 * V1'de meta katmanının (Ajan 15, K3) `basarimlar.sayaclar` içinde geçici tuttuğu anahtarlar.
 * V1 → V2 geçişi bunları kendi alanlarına taşır ve sayaç tablosundan çıkarır. Değiştirilmez (tarihî biçim).
 */
export const V1_META_SAYACLARI = {
  seriKayip: 'meta.seriKayip',
  kurtarmaGun: 'meta.seriKurtarmaGun',
  kurtarmaSayisi: 'meta.seriKurtarmaSayisi',
  yardimEliGun: 'meta.yardimEliGun',
  yardimEliSayisi: 'meta.yardimEliSayisi',
} as const;

/** V0: K1'in geçici localStorage verisi (ilerleme + ayarlar), tek nesnede toplanmış hâli. */
export interface KayitV0 {
  surum: 0;
  seviyeler: Record<string, { yildiz?: number; cozuldu?: boolean; deneme?: number }>;
  /** En son açılan seviye. */
  son: string | null;
  ayarlar: { hareketAzalt?: boolean; solEl?: boolean; yaziOlcek?: number };
}

/** Bir geçiş: n sürümündeki ham kaydı n+1 sürümüne taşır. Girdi bir kopyadır. */
export type Gecis = (kayit: Record<string, unknown>, simdi: Date) => Record<string, unknown>;

function tamSayi(x: unknown): number | null {
  if (typeof x === 'number' && Number.isFinite(x)) return Math.trunc(x);
  if (typeof x === 'string' && x.trim() !== '' && Number.isFinite(Number(x))) return Math.trunc(Number(x));
  return null;
}

/** Tek bir V0 seviye girdisini (sayı ya da nesne) V1 ilerlemesine çevirir. Tanınmazsa null. */
function v0Girdisi(x: unknown): SeviyeIlerlemesi | null {
  let yildiz: number | null = null;
  let cozuldu: boolean | null = null;
  let deneme: number | null = null;
  if (typeof x === 'boolean') cozuldu = x;
  else if (nesneMi(x)) {
    yildiz = tamSayi(x.yildiz);
    cozuldu = typeof x.cozuldu === 'boolean' ? x.cozuldu : null;
    deneme = tamSayi(x.deneme);
  } else yildiz = tamSayi(x);
  if (yildiz === null && cozuldu === null && deneme === null) return null;
  const y = Math.min(3, Math.max(0, yildiz ?? 0));
  const c = cozuldu === true || y > 0;
  const d = Math.max(c ? 1 : 0, deneme ?? 0);
  return { yildiz: y, cozuldu: c, deneme: d };
}

function jsonCoz(metin: string | null | undefined): unknown {
  if (metin === null || metin === undefined) return undefined;
  try {
    return JSON.parse(metin);
  } catch {
    return undefined;
  }
}

/**
 * K1'in geçici `localStorage` metinlerini V0 kaydına ayrıştırır.
 * İlerleme biçimi: `{surum, seviyeler:{id:{yildiz}}, son}`; hoşgörü için düz `{id: yildiz}` ve `[{id, yildiz}]` de okunur.
 * Ayar biçimi: `{hareketAzalt, solEl, yaziOlcek}`. İkisi de yoksa ya da çözülemezse null.
 */
export function v0Ayristir(ilerlemeMetni: string | null, ayarMetni: string | null = null): KayitV0 | null {
  const ham = jsonCoz(ilerlemeMetni);
  const ayarHam = jsonCoz(ayarMetni);
  if (ham === undefined && ayarHam === undefined) return null;

  let harita: Record<string, unknown> = {};
  let son: string | null = null;
  if (Array.isArray(ham)) {
    for (const g of ham) if (nesneMi(g) && typeof g.id === 'string') harita[g.id] = g;
  } else if (nesneMi(ham)) {
    harita = nesneMi(ham.seviyeler) ? ham.seviyeler : ham;
    if (typeof ham.son === 'string') son = ham.son;
  }
  const seviyeler: KayitV0['seviyeler'] = {};
  for (const [id, g] of Object.entries(harita)) {
    if (id === 'surum' || id === 'son') continue;
    const s = v0Girdisi(g);
    if (s) seviyeler[id] = s;
  }

  const ayarlar: KayitV0['ayarlar'] = {};
  if (nesneMi(ayarHam)) {
    if (typeof ayarHam.hareketAzalt === 'boolean') ayarlar.hareketAzalt = ayarHam.hareketAzalt;
    if (typeof ayarHam.solEl === 'boolean') ayarlar.solEl = ayarHam.solEl;
    if (typeof ayarHam.yaziOlcek === 'number' && Number.isFinite(ayarHam.yaziOlcek)) ayarlar.yaziOlcek = ayarHam.yaziOlcek;
  }
  return { surum: 0, seviyeler, son, ayarlar };
}

/** gecisler[n]: n sürümünden n+1'e. */
export const gecisler: Gecis[] = [
  // V0 → V1: geçici ilerlemeyi ve ayarları yeni kayda taşı.
  (k, simdi) => {
    const v1 = yeniKayit(simdi);
    const seviyeler = nesneMi(k.seviyeler) ? k.seviyeler : {};
    for (const [id, g] of Object.entries(seviyeler)) {
      const s = v0Girdisi(g);
      if (s) v1.ilerleme[id] = s;
    }
    if (typeof k.son === 'string') v1.sonSeviye = k.son;
    const a = nesneMi(k.ayarlar) ? k.ayarlar : {};
    if (typeof a.hareketAzalt === 'boolean') v1.ayarlar.hareketAzalt = a.hareketAzalt;
    if (typeof a.solEl === 'boolean') v1.ayarlar.solEl = a.solEl;
    if (typeof a.yaziOlcek === 'number' && Number.isFinite(a.yaziOlcek))
      v1.ayarlar.yaziOlcek = Math.min(YAZI_OLCEK_EN_COK, Math.max(YAZI_OLCEK_EN_AZ, a.yaziOlcek));
    return v1 as unknown as Record<string, unknown>;
  },

  // V1 → V2: meta.* sayaçlarını kendi alanlarına taşı. Gelir ve kozmetik alanları varsayılanla tamamlanır;
  // eski `fd.gelir` deposu yükleme sırasında birleştirilir (yonetici.ts, gelir.ts gelirBirlestir).
  (k) => {
    const b = nesneMi(k.basarimlar) ? k.basarimlar : null;
    const sc: Record<string, unknown> = b && nesneMi(b.sayaclar) ? b.sayaclar : {};
    const al = (ad: string): number | null => {
      if (!(ad in sc)) return null;
      const x = sc[ad];
      delete sc[ad];
      return typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.trunc(x)) : null;
    };
    const m = V1_META_SAYACLARI;
    const kayip = al(m.seriKayip);
    const kurtarmaGun = al(m.kurtarmaGun);
    const kurtarmaSayisi = al(m.kurtarmaSayisi);
    const yardimGun = al(m.yardimEliGun);
    const yardimSayisi = al(m.yardimEliSayisi);

    if (k.seriler === undefined) k.seriler = {};
    if (nesneMi(k.seriler)) {
      if (k.seriler.kusursuz === undefined) k.seriler.kusursuz = { kademe: 0, sayac: 0 };
      if (nesneMi(k.seriler.kusursuz) && k.seriler.kusursuz.kayip === undefined) k.seriler.kusursuz.kayip = kayip ?? 0;
    }
    if (!nesneMi(k.gunlukHaklar)) {
      k.gunlukHaklar = {
        seriKurtarma: { gun: kurtarmaGun, sayi: kurtarmaGun === null ? 0 : (kurtarmaSayisi ?? 0) },
        yardimEli: { gun: yardimGun, sayi: yardimGun === null ? 0 : (yardimSayisi ?? 0) },
      };
    }
    return k;
  },
];

export class GecisHatasi extends Error {
  readonly kod: 'bicim' | 'surum' | 'dogrulama';
  constructor(kod: 'bicim' | 'surum' | 'dogrulama', ileti: string) {
    super(ileti);
    this.kod = kod;
  }
}

/** Ham kaydı geçiş zincirinden geçirip eksiklerini tamamlar (doğrulamaz). Girdiye dokunmaz. */
function zincirdenGecir(ham: unknown, simdi: Date): Record<string, unknown> {
  if (!nesneMi(ham)) throw new GecisHatasi('bicim', 'Kayıt nesne değil');
  const surum = ham.surum;
  if (typeof surum !== 'number' || !Number.isInteger(surum) || surum < 0) throw new GecisHatasi('surum', 'Sürüm alanı yok');
  if (surum > KAYIT_SURUM) throw new GecisHatasi('surum', `Kayıt daha yeni bir sürümden: ${surum}`);
  let k = structuredClone(ham) as Record<string, unknown>;
  for (let n = surum; n < KAYIT_SURUM; n++) {
    const g = gecisler[n];
    if (!g) throw new GecisHatasi('surum', `Geçiş yok: ${n}`);
    k = g(k, simdi);
    k.surum = n + 1;
  }
  kayitTamamla(k, simdi);
  return k;
}

/**
 * Herhangi bir sürümdeki ham kaydı en yeni sürüme taşır, eksikleri tamamlar ve doğrular.
 * Girdiye dokunmaz. Geçersizse `GecisHatasi` atar. Katıdır: içe aktarma bunu kullanır.
 */
export function enYeniyeTasi(ham: unknown, simdi: Date = new Date()): Kayit {
  const k = zincirdenGecir(ham, simdi);
  const hatalar = kayitDenetle(k);
  if (hatalar.length > 0) throw new GecisHatasi('dogrulama', `Geçersiz alanlar: ${hatalar.slice(0, 5).join(', ')}`);
  return k as unknown as Kayit;
}

/** Onararak taşımanın sonucu. `onarilan` boşsa kayıt olduğu gibi geçerliydi. */
export interface OnarimSonucu {
  kayit: Kayit;
  /** Onarılan alan yolları (ör. `ekonomi.isik`, `ilerleme.d1-001`). */
  onarilan: string[];
}

/**
 * `enYeniyeTasi` gibi, ama doğrulama hatasında kaydı atmaz: alan düzeyinde onarır (`kayitOnar`),
 * geri kalan ilerleme korunur. Yalnızca kök bozuksa (nesne değil, sürüm yok ya da daha yeni) `GecisHatasi` atar.
 * Girdiye dokunmaz.
 */
export function enYeniyeTasiOnararak(ham: unknown, simdi: Date = new Date()): OnarimSonucu {
  const k = zincirdenGecir(ham, simdi);
  if (kayitDenetle(k).length === 0) return { kayit: k as unknown as Kayit, onarilan: [] };
  const onarilan = kayitOnar(k, simdi);
  const kalan = kayitDenetle(k);
  if (kalan.length > 0) throw new GecisHatasi('dogrulama', `Onarılamayan alanlar: ${kalan.slice(0, 5).join(', ')}`);
  return { kayit: k as unknown as Kayit, onarilan };
}

/**
 * Bilinen en yüksek sürümden daha yeni bir kaydı yalnızca bellekte okumak için şimdiki şemaya yorumlar:
 * bilinen alanlar onarılarak alınır, bilinmeyen alanlar taşınır. Sonuç asla diske yazılmamalıdır
 * (salt okunur kip; yonetici.ts). Kök nesne değilse `GecisHatasi` atar. Girdiye dokunmaz.
 */
export function ileriSurumuOku(ham: unknown, simdi: Date = new Date()): OnarimSonucu {
  if (!nesneMi(ham)) throw new GecisHatasi('bicim', 'Kayıt nesne değil');
  const k = structuredClone(ham) as Record<string, unknown>;
  k.surum = KAYIT_SURUM;
  kayitTamamla(k, simdi);
  const onarilan = kayitOnar(k, simdi).filter((y) => y !== 'surum');
  return { kayit: k as unknown as Kayit, onarilan };
}
