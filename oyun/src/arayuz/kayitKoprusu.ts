// Arayüz ↔ kayıt köprüsü (Ajan 17). Arayüz ilerlemeyi, ayarları ve süren oturumu yalnızca
// Ajan 16'nın KayitYoneticisi üzerinden okur/yazar (ofis/istekler/2026-12-04-16-kayit-baglama.md).

import type { AnlikGoruntu } from '../oynanis/index.ts';
import { yeniKayit, type GecisHatasi, type Kayit } from '../kayit/index.ts';
import { Meta } from '../meta/index.ts';
import type { GorunumAyarlari } from './ayarlar.ts';
import { kayittanIlerleme, type Ilerleme } from './ilerleme.ts';

/** KayitYoneticisi'nin arayüzün kullandığı kısmı (testte sahte). */
export interface KayitSahibi {
  readonly kayit: Kayit;
  degistir(f: (k: Kayit) => void): void;
  hemenYaz(): Promise<void>;
  /** true: diskteki kayıt daha yeni bir sürümden; hiçbir şey yazılmaz (KayitYoneticisi.saltOkunur). */
  readonly saltOkunur?: boolean;
}

/** Arayüzün kayıt işlemleri. */
export class OyunKaydi {
  private readonly y: KayitSahibi;
  /** Meta katmanı (Ajan 15): ilerleme, ekonomi, seri, albüm. */
  readonly meta: Meta;

  constructor(y: KayitSahibi) {
    this.y = y;
    this.meta = new Meta(y);
  }

  /** Kayıt salt okunur mu (daha yeni sürümden; oyun güncellenince yazılır). */
  get saltOkunur(): boolean {
    return this.y.saltOkunur === true;
  }

  /** Bekleyen değişikliği hemen yazar. */
  hemenYaz(): Promise<void> {
    return this.y.hemenYaz();
  }

  ilerleme(): Ilerleme {
    return kayittanIlerleme(this.y.kayit);
  }

  ayarlar(): GorunumAyarlari {
    const a = this.y.kayit.ayarlar;
    return { hareketAzalt: a.hareketAzalt, solEl: a.solEl, yaziOlcek: a.yaziOlcek };
  }

  /** Ses ve müzik düzeyleri (0..1). */
  sesAyarlari(): { ses: number; muzik: number } {
    const a = this.y.kayit.ayarlar;
    return { ses: a.ses, muzik: a.muzik };
  }

  /** Menüdeki açık/kapalı anahtarı: kapalı = 0, açık = önceki düzey (0 ise varsayılan). */
  sesAnahtari(tur: 'ses' | 'muzik', acik: boolean): void {
    this.y.degistir((k) => {
      const varsayilan = yeniKayit().ayarlar[tur];
      const once = k.ayarlar[tur];
      k.ayarlar[tur] = acik ? (once > 0 ? once : varsayilan) : 0;
    });
  }

  ayarDegistir(a: Partial<GorunumAyarlari>): void {
    this.y.degistir((k) => {
      Object.assign(k.ayarlar, a);
    });
  }

  /** Seviye açıldı: son seviye ve deneme sayısı. */
  seviyeAcildi(id: string): void {
    this.y.degistir((k) => {
      k.sonSeviye = id;
      const s = k.ilerleme[id] ?? { yildiz: 0, cozuldu: false, deneme: 0 };
      s.deneme = (s.deneme ?? 0) + 1;
      k.ilerleme[id] = s;
    });
  }

  /** Seviye çözüldü: en iyi yıldız korunur (ilerleme asla azalmaz), süren oturum temizlenir, hemen yazılır. */
  async seviyeCozuldu(id: string, yildiz: 1 | 2 | 3): Promise<void> {
    this.y.degistir((k) => {
      const s = k.ilerleme[id] ?? { yildiz: 0, cozuldu: false, deneme: 1 };
      s.yildiz = Math.max(s.yildiz ?? 0, yildiz);
      s.cozuldu = true;
      k.ilerleme[id] = s;
      if (k.surenOturum?.seviyeId === id) k.surenOturum = null;
    });
    await this.y.hemenYaz();
  }

  /**
   * Kural kartı (oyun/src/ogretici) kapatıldı mı. Kayıtta kendi alanı yok; genel sayaç tablosu
   * `basarimlar.sayaclar['ogretici.kural.<ad>']` kullanılır (1 = görüldü). Ajan 16'ya alan isteği bırakıldı.
   */
  kuralGorulduMu(sayac: string): boolean {
    return (this.y.kayit.basarimlar.sayaclar[sayac] ?? 0) > 0;
  }

  /** Kural kartını görüldü olarak işaretler (eşgüçlü). */
  kuralGoruldu(sayac: string): void {
    if (this.kuralGorulduMu(sayac)) return;
    this.y.degistir((k) => {
      k.basarimlar.sayaclar[sayac] = 1;
    });
  }

  /** Yarıda kalan seviyenin anlık görüntüsü (yoksa null). */
  surenOturum(): { seviyeId: string; anlik: AnlikGoruntu } | null {
    return this.y.kayit.surenOturum ?? null;
  }

  /** Süren oturumu kaydeder (değişiklikler birleştirilip en fazla 1 sn'de bir yazılır). */
  surenOturumKaydet(seviyeId: string, anlik: AnlikGoruntu | null): void {
    this.y.degistir((k) => {
      k.surenOturum = anlik ? { seviyeId, anlik } : null;
    });
  }
}

/** İçe aktarma hatası → dil anahtarı (bicim | surum | dogrulama; tanınmazsa genel). */
export function iceAktarmaHataAnahtari(h: Pick<GecisHatasi, 'kod'> | unknown): string {
  const kod = (h as { kod?: unknown } | null)?.kod;
  if (kod === 'bicim' || kod === 'surum' || kod === 'dogrulama') return `kayit.hata.${kod}`;
  return 'kayit.hata.genel';
}

/** Yedek içe aktarma düğmesi gösterilsin mi: salt okunur kayıtta gizli (içe aktarma zaten `surum` hatası verir). */
export function yedekIceAktarmaGorunur(saltOkunur: boolean): boolean {
  return !saltOkunur;
}

/**
 * Yedek içe aktarma ekranının işi (K2 B6): başarılıysa sayfa yeniden yüklenir (gelir yöneticisi durumu bellekte
 * tutuyor; yenilenmezse içe aktarılan birleşimi ezer). Hata → dil anahtarı (`iceAktarmaHataAnahtari`), yenileme yok.
 */
export async function yedekIceAktarVeYenile(
  y: { yedekIceAktar(metin: string): Promise<unknown> },
  metin: string,
  yenile: () => void,
): Promise<string | null> {
  try {
    await y.yedekIceAktar(metin);
  } catch (e) {
    return iceAktarmaHataAnahtari(e);
  }
  yenile();
  return null;
}
