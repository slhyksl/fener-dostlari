// Arayüz ↔ gelir katmanı köprüsü (Ajan 17). DOM'suz; Node testinde çalışır.
// Ödüllü reklam yalnızca oyuncunun düğmesiyle açılır. Ödülü gelir yöneticisinin `odulVer` geri çağrısı verir:
// düğme izlemeye başlamadan önce "ödül gelince ne yapılacağını" (uygula) bırakır; köprü onu tam bir kez çalıştırır.
// Geçiş reklamı yalnızca seviye bitiş ekranından sonra, sonraki ekran açılmadan önce sorulur (şartname 2.9).

import type { GelirYoneticisi, OdulluKullanim, OdulluSonuc, OyunKipi, Teslimat } from '../gelir/index.ts';
import { kozmetikEkle, type Kayit } from '../kayit/index.ts';
import { ipucuEkle, type GunlukHediyeDurumu } from '../meta/index.ts';

export type OdulluDurum = OdulluSonuc['durum'];

/** Oyun ekranının ve pencerelerin kullandığı ödüllü reklam bağlantısı. */
export interface OdulluBaglanti {
  /** Bugün bu kullanım için kalan ödüllü reklam hakkı (0 → düğme gösterilmez). */
  kalan(kullanim: OdulluKullanim): number;
  /** Reklamı açar; tamamlanırsa `uygula` çalışır (false dönerse ödül verilmemiş sayılır). */
  izle(kullanim: OdulluKullanim, uygula: () => boolean, baglam?: string): Promise<OdulluDurum>;
}

export class GelirKoprusu implements OdulluBaglanti {
  private gelir: GelirYoneticisi | null = null;
  private bekleyen: { kullanim: OdulluKullanim; uygula: () => boolean } | null = null;

  /** Gelir yöneticisini bağlar (main.ts; yoksa reklam düğmeleri görünmez). */
  bagla(g: GelirYoneticisi | null): void {
    this.gelir = g;
  }

  get yonetici(): GelirYoneticisi | null {
    return this.gelir;
  }

  /** `tarayiciGeliri({ odulVer })` için. Bekleyen düğme yoksa ya da uygulanamazsa hata atar (gelir ödülü saymaz). */
  readonly odulVer = (kullanim: OdulluKullanim, _islemKimligi: string): void => {
    const b = this.bekleyen;
    this.bekleyen = null;
    if (!b || b.kullanim !== kullanim) throw new Error('beklenmeyen ödül');
    if (!b.uygula()) throw new Error('ödül uygulanamadı');
  };

  kalan(kullanim: OdulluKullanim): number {
    return this.gelir?.kalanOdullu(kullanim) ?? 0;
  }

  async izle(kullanim: OdulluKullanim, uygula: () => boolean, baglam?: string): Promise<OdulluDurum> {
    if (!this.gelir) return 'reklamYok';
    if (this.bekleyen) return 'mesgul';
    this.bekleyen = { kullanim, uygula };
    try {
      const r = await this.gelir.odulluIzle({ kullanim, oyuncuIstedi: true, ...(baglam !== undefined ? { baglam } : {}) });
      return r.durum;
    } catch {
      return 'hata';
    } finally {
      this.bekleyen = null;
    }
  }

  /** Her çözülen seviyede bir kez. */
  seviyeBitti(): void {
    this.gelir?.seviyeBitti();
  }

  /**
   * Bitiş ekranından çıkarken (sonraki ekran açılmadan önce). Kurallar izin verirse geçiş reklamı gösterilir.
   * `kip`: az önce biten seviyenin kipi; günlük bulmaca ve etkinlikte politika geçiş reklamı göstermez (şartname 2.9).
   */
  async bitisSonrasi(cozulenSeviye: number, kip: OyunKipi = 'yolculuk'): Promise<boolean> {
    if (!this.gelir) return false;
    try {
      return await this.gelir.gecisDene({ an: 'seviyeBitisiSonrasi', kip, cozulenSeviye, reklamsiz: false });
    } catch {
      return false;
    }
  }

  /** Satın alma düğmeleri (ve "Satın almaları geri yükle") gösterilsin mi; üretim web sürümünde false. */
  satinAlmaGorunur(): boolean {
    return this.gelir?.satinAlmaGorunur() ?? false;
  }

  /** "Uygunsuz reklamı bildir" düğmesi oyunda mı (true) yoksa sağlayıcının kendi düğmesi mi. */
  bildirmeOyunIci(): boolean {
    return this.gelir?.bildirmeYolu() === 'oyunIci';
  }
}

/**
 * Ödüllü reklam sonucunun oyuncuya söylenecek metni (dil anahtarı). Ödül → kutlama çağıranda; yarıda kapatıldı →
 * sessiz (ceza yok, "ödül verilmedi" bile yazılmaz); diğerleri "şu an video yok".
 */
export function odulluSonucAnahtari(d: OdulluDurum): string | null {
  if (d === 'odul' || d === 'yarida') return null;
  return 'gelir.videoYok';
}

/** Satın alma / geri yükleme teslimi (ipucu meta `ipucuEkle`; eşgüçlü kozmetik; ipucu geri yüklemede 0 gelir). */
export function teslimUygula(k: Kayit, t: Teslimat): void {
  ipucuEkle(k, t.ipucu);
  kozmetikEkle(k, t.kozmetik);
}

/**
 * Günlük hediye penceresinin seçenekleri: bedava hediye (bugün alınmadıysa) ve reklamla ek hediye (bugün alınmadıysa
 * ve ödüllü reklam hakkı varsa). İkisi de yoksa haritada hediye düğmesi görünmez.
 */
export function gunlukHediyeSecenekleri(d: GunlukHediyeDurumu, reklamKalan: number): { bedava: boolean; reklam: boolean } {
  return { bedava: !d.bedavaAlindi, reklam: !d.reklamEkAlindi && reklamKalan > 0 };
}

/** Geçiş reklamı kuralının "çözülen yolculuk seviyesi" sayısı (az önce biten dahil). */
export function cozulenSeviyeSayisi(k: Pick<Kayit, 'ilerleme'>): number {
  let n = 0;
  for (const s of Object.values(k.ilerleme)) if (s?.cozuldu) n++;
  return n;
}

