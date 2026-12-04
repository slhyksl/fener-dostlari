// Gelir durumu (Ajan 21): reklam sayaçları, verilen işlemler, sahip olunan ürünler. Düz JSON, sürümlü.
// Kişisel veri yok: yalnızca sayılar, zaman damgaları ve mağazanın işlem kimlikleri.
import { ODULLU_KULLANIMLAR, type OdulluKullanim, type UrunKimligi } from './tipler.ts';

export const GELIR_DURUM_SURUM = 1;
/**
 * Gelir durumunun kayıttan önceki (K3 başı) ayrı localStorage anahtarı. Kayıt V2'den beri durum oyuncu
 * kaydındadır (`kayit/gelir.ts kayitGelirDeposu`); bu anahtar yalnızca eski veriyi birleştirmek için okunur.
 */
export const GELIR_DEPO_ANAHTARI = 'fd.gelir';
/** Çift ödül denetimi için saklanan en çok işlem kimliği (en yeniler kalır). */
export const VERILEN_ISLEM_EN_COK = 500;

export interface GunlukSayac {
  /** Sayacın ait olduğu gün (UTC, YYYY-AA-GG). */
  gun: string | null;
  gecis: number;
  odullu: number;
  kullanim: Partial<Record<OdulluKullanim, number>>;
  /** Bugün ödülü alınmış tek seferlik bağlamlar (`kullanim:baglam`). */
  baglamlar: string[];
}

export interface GelirDurumu {
  surum: 1;
  /** Başlatılan oturum sayısı (1 = ilk oturum). */
  oturumSayisi: number;
  /** Son geçiş reklamının zamanı (ms); hiç gösterilmediyse null. */
  sonGecisMs: number | null;
  /** Son geçiş reklamından beri biten seviye sayısı. */
  sonGecistenBeriSeviye: number;
  /** Son ödüllü reklamın kapandığı zaman (ms); yoksa null. */
  sonOdulluMs: number | null;
  gunluk: GunlukSayac;
  /** Ödülü/teslimi yapılmış işlem kimlikleri (çift ödül önleme). */
  verilenIslemler: string[];
  /** Sahip olunan kalıcı ürünler. */
  sahipOlunan: UrunKimligi[];
}

export function yeniGelirDurumu(): GelirDurumu {
  return {
    surum: 1,
    oturumSayisi: 0,
    sonGecisMs: null,
    sonGecistenBeriSeviye: 0,
    sonOdulluMs: null,
    gunluk: { gun: null, gecis: 0, odullu: 0, kullanim: {}, baglamlar: [] },
    verilenIslemler: [],
    sahipOlunan: [],
  };
}

type Ham = Record<string, unknown>;
const nesneMi = (x: unknown): x is Ham => !!x && typeof x === 'object' && !Array.isArray(x);
const sayac = (x: unknown): number => (typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : 0);
const zamanYaDaNull = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const metinler = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);

/**
 * Saklanan ham veriden durumu kurar; bozuk alanlar varsayılana düşer, hiç hata atmaz.
 * Sahip olunan ürünler ve verilen işlemler bozuk kayıtta bile korunur (geçerli olanları).
 */
export function gelirDurumuOku(ham: unknown): GelirDurumu {
  const d = yeniGelirDurumu();
  if (!nesneMi(ham)) return d;
  d.oturumSayisi = sayac(ham.oturumSayisi);
  d.sonGecisMs = zamanYaDaNull(ham.sonGecisMs);
  d.sonGecistenBeriSeviye = sayac(ham.sonGecistenBeriSeviye);
  d.sonOdulluMs = zamanYaDaNull(ham.sonOdulluMs);
  if (nesneMi(ham.gunluk)) {
    const g = ham.gunluk;
    d.gunluk.gun = typeof g.gun === 'string' ? g.gun : null;
    d.gunluk.gecis = sayac(g.gecis);
    d.gunluk.odullu = sayac(g.odullu);
    if (nesneMi(g.kullanim)) for (const k of ODULLU_KULLANIMLAR) if (g.kullanim[k] !== undefined) d.gunluk.kullanim[k] = sayac(g.kullanim[k]);
    d.gunluk.baglamlar = metinler(g.baglamlar);
  }
  d.verilenIslemler = metinler(ham.verilenIslemler).slice(-VERILEN_ISLEM_EN_COK);
  d.sahipOlunan = [...new Set(metinler(ham.sahipOlunan))];
  return d;
}

/** Bugünün sayacı: gün değiştiyse sıfırlanmış yeni sayaç (saf). */
export function bugununSayaci(d: GelirDurumu, gun: string): GunlukSayac {
  if (d.gunluk.gun === gun) return d.gunluk;
  return { gun, gecis: 0, odullu: 0, kullanim: {}, baglamlar: [] };
}

/** Zaman damgasından UTC gün anahtarı (YYYY-AA-GG). */
export function utcGunAnahtari(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** İşlem kimliğini verilenlere ekler (yerinde), sınırı korur. */
export function islemEkle(d: GelirDurumu, kimlik: string): void {
  d.verilenIslemler.push(kimlik);
  if (d.verilenIslemler.length > VERILEN_ISLEM_EN_COK) d.verilenIslemler.splice(0, d.verilenIslemler.length - VERILEN_ISLEM_EN_COK);
}
