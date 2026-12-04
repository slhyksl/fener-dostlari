// Gelir katmanı arayüzleri (Ajan 21). Saf TypeScript: DOM'a ve Node'a bağlı değildir.
// Web'de sahte sağlayıcılar, mobilde (K5) AdMob / Play Billing / StoreKit bu arayüzlere bağlanır.

/** Ödüllü reklamın kullanım yerleri (ekonomi.json `reklam.odullu.kullanim`). */
export const ODULLU_KULLANIMLAR = ['ipucu', 'kalp', 'seriKurtarma', 'seviyeSonuIkiKat', 'gunlukHediye'] as const;
export type OdulluKullanim = (typeof ODULLU_KULLANIMLAR)[number];

/** Sağlayıcının ödüllü reklam sonucu. Ödül YALNIZCA `tamamlandi` ile verilir. */
export type OdulluReklamSonucu =
  | { durum: 'tamamlandi'; /** Sağlayıcının tekil işlem kimliği; çift ödülü önler. */ islemKimligi: string }
  | { durum: 'yarida' }
  | { durum: 'yok' }
  | { durum: 'hata'; neden: string };

/** Sağlayıcının geçiş reklamı sonucu. */
export type GecisReklamSonucu = { durum: 'gosterildi' } | { durum: 'yok' } | { durum: 'hata'; neden: string };

/**
 * "Uygunsuz reklamı bildir" yolu (Apple 2.5.18).
 * - `saglayiciDugmesi`: reklam SDK'sı her reklamın üstünde kendi bildirme düğmesini gösterir (belgelenmeli).
 * - `oyunIci`: oyun kendi bildirme yolunu gösterir; `ReklamSaglayici.bildir` çağrılır.
 */
export type ReklamBildirmeYolu = 'saglayiciDugmesi' | 'oyunIci';

export interface ReklamBildirimi {
  /** Bildirilen reklamın türü. */
  tur: 'odullu' | 'gecis';
  /** Sağlayıcının verdiği reklam/işlem kimliği (biliniyorsa). Kişisel veri içermez. */
  reklamKimligi: string | null;
  /** Oyuncunun seçtiği neden. */
  neden: 'uygunsuz' | 'yasaUygunDegil' | 'yaniltici' | 'diger';
}

export interface ReklamSaglayici {
  /** Kısa ad (ör. `sahte`, `admob`); günlüğe ve teste yarar. */
  readonly ad: string;
  readonly bildirmeYolu: ReklamBildirmeYolu;
  /** Ödüllü reklamı gösterir. Oyuncu isteyince çağrılır; kapatma düğmesi baştan görünür olmalıdır. */
  odulluGoster(istek: { kullanim: OdulluKullanim }): Promise<OdulluReklamSonucu>;
  /** Geçiş reklamını gösterir. Kapatılabilir olmalı (≤ 15 sn). */
  gecisGoster(): Promise<GecisReklamSonucu>;
  /** Oyun içi bildirme yolu için; `saglayiciDugmesi` olan sağlayıcıda boş olabilir. */
  bildir?(b: ReklamBildirimi): Promise<void>;
}

/** Mağaza ürün kimlikleri (ekonomi.json `satinAlma.paketler[].id`). */
export type UrunKimligi = string;

export interface UrunIcerigi {
  gecisReklamiKapali?: boolean;
  ipucu?: number;
  kozmetik?: string[];
}

export interface Urun {
  id: UrunKimligi;
  /** Mağaza fiyat kademesi adı; gerçek fiyat metni sağlayıcıdan gelir. */
  fiyatKademesi: string;
  icerik: UrunIcerigi;
  /** Kalıcı (tüketilmeyen, geri yüklenebilir) ürün mü. */
  kalici: boolean;
}

/** Sağlayıcının gösterdiği ürün bilgisi (fiyat mağazanın yerel biçimiyle). */
export interface MagazaUrunu {
  id: UrunKimligi;
  /** Mağazanın yerelleştirilmiş fiyat metni; bilinmiyorsa null (ör. sahte sağlayıcı). */
  fiyatMetni: string | null;
}

export type SatinAlmaSonucu =
  | { durum: 'tamamlandi'; urunId: UrunKimligi; islemKimligi: string }
  | { durum: 'vazgecildi' }
  /** Ödeme onay bekliyor (ör. aile onayı); ürün sonra `bekleyenler` ile gelir. */
  | { durum: 'bekliyor' }
  | { durum: 'hata'; neden: string };

export interface SahipOlunanIslem {
  urunId: UrunKimligi;
  islemKimligi: string;
}

export interface SatinAlmaSaglayici {
  readonly ad: string;
  /** false ise satın alma düğmeleri gizlenir (üretim web sürümü: gerçek ödeme yok). */
  readonly etkin: boolean;
  urunler(idler: readonly UrunKimligi[]): Promise<MagazaUrunu[]>;
  satinAl(id: UrunKimligi): Promise<SatinAlmaSonucu>;
  /** Kalıcı ürünlerin geçerli işlemlerini mağazadan yeniden okur (Apple 3.1.1). */
  geriYukle(): Promise<SahipOlunanIslem[]>;
  /** Teslim edilen işlemi mağazaya bildirir (Play acknowledge / StoreKit finishTransaction). */
  onayla(islemKimligi: string): Promise<void>;
  /** Teslim edilmemiş (bekleyen ya da yarıda kalmış) işlemler; açılışta işlenir. */
  bekleyenler?(): Promise<SahipOlunanIslem[]>;
}

/** Elle ilerletilebilir zamanlayıcı (testte sahte saat). */
export interface Zamanlayici {
  zamanla(f: () => void, ms: number): unknown;
  iptal(kimlik: unknown): void;
}

export const GERCEK_ZAMANLAYICI: Zamanlayici = {
  zamanla: (f, ms) => setTimeout(f, ms),
  iptal: (k) => clearTimeout(k as ReturnType<typeof setTimeout>),
};
