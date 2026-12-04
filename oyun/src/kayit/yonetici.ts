// Kayıt yöneticisi (Ajan 16): yükleme + kurtarma, birleştirilmiş yazım, döner yedek, dışa/içe aktarma.
import type { KayitDeposu } from './depo.ts';
import { enYeniyeTasi, v0Ayristir, type KayitV0 } from './gecis.ts';
import { gelirBirlestir } from './gelir.ts';
import { KAYIT_SURUM, nesneMi, yeniKayit, type Kayit } from './sema.ts';
import { kayittanYedek, yedektenKayit } from './yedek.ts';

/** Ana kayıt anahtarı. */
export const ANA_ANAHTAR = 'kayit';
/** Döner yedek sayısı. */
export const YEDEK_SAYISI = 3;
/** Döner yedek anahtarı. */
export const yedekAnahtari = (i: number) => `kayit.yedek.${i}`;
/** Bozuk kayıtların saklandığı anahtar öneki (silinmez). */
export const BOZUK_ONEK = 'bozukKayit-';
/** İçe aktarmadan önceki kaydın saklandığı anahtar öneki. */
export const ICE_AKTARIM_ONCESI_ONEK = 'iceAktarimOncesi-';
/** Birleştirilmiş yazım aralığı. */
export const YAZIM_ARALIGI_MS = 1000;

/** Kaydın nereden geldiği. */
export type YuklemeKaynagi = 'ana' | 'yedek' | 'v0' | 'yeni';

export interface YuklemeSonucu {
  kaynak: YuklemeKaynagi;
  /** Eski sürümden geçirildiyse geçişten önceki sürüm. */
  oncekiSurum: number | null;
  /** Ana kayıt bozuksa saklandığı anahtar. */
  bozukAnahtar: string | null;
  /** Eski `fd.gelir` deposundan kayda yeni bir şey birleştirildi mi. */
  gelirBirlesti: boolean;
}

/** K1 geçici verisinin ham metinleri. */
export interface V0Metinleri {
  ilerleme: string | null;
  ayarlar: string | null;
}

export interface YoneticiSecenekleri {
  /** K1 geçici localStorage verisini okur (yoksa alanlar null). */
  v0Oku?: () => V0Metinleri;
  /** Kayıt V2 öncesi ayrı tutulan gelir durumunu (`localStorage fd.gelir`, çözülmüş JSON) okur; yoksa null. */
  eskiGelirOku?: () => unknown;
  saat?: () => Date;
  yazimAraligiMs?: number;
}

/** Olay hedefi (document / window) için en küçük arayüz. */
interface OlayHedefi {
  addEventListener(tur: string, f: () => void): void;
  removeEventListener(tur: string, f: () => void): void;
}

/**
 * Kaydın tek sahibi. Kullanım: `await y.yukle()`, okuma `y.kayit`, değişiklik `y.degistir(k => …)`.
 * Değişiklikler birleştirilip en fazla `yazimAraligiMs`'de bir yazılır; `hemenYaz()` bekleyeni hemen yazar.
 */
export class KayitYoneticisi {
  readonly depo: KayitDeposu;
  private readonly v0Oku: () => V0Metinleri;
  private readonly eskiGelirOku: () => unknown;
  private readonly saat: () => Date;
  private readonly aralik: number;
  private _kayit: Kayit | null = null;
  private kirli = false;
  private zamanlayici: ReturnType<typeof setTimeout> | null = null;
  private zincir: Promise<void> = Promise.resolve();
  /** Son yazım hatası (yoksa null). Yazım hatası oyunu durdurmaz; bir sonraki yazımda yeniden denenir. */
  sonHata: unknown = null;

  constructor(depo: KayitDeposu, secenekler: YoneticiSecenekleri = {}) {
    this.depo = depo;
    this.v0Oku = secenekler.v0Oku ?? (() => ({ ilerleme: null, ayarlar: null }));
    this.eskiGelirOku = secenekler.eskiGelirOku ?? (() => null);
    this.saat = secenekler.saat ?? (() => new Date());
    this.aralik = secenekler.yazimAraligiMs ?? YAZIM_ARALIGI_MS;
  }

  /** Yüklü kayıt. `yukle()` öncesinde hata atar. */
  get kayit(): Kayit {
    if (!this._kayit) throw new Error('Kayıt yüklenmedi');
    return this._kayit;
  }

  /** Yazılmayı bekleyen değişiklik var mı? */
  get bekleyenVar(): boolean {
    return this.kirli;
  }

  /**
   * Kaydı yükler. Sıra: ana kayıt → (bozuksa saklanır) en yeni geçerli döner yedek → geçici V0 → yeni kayıt.
   * Ardından eski `fd.gelir` deposu kayda birleştirilir (eşgüçlü; anahtar silinmez).
   * Asla hata atmaz; hiçbir veriyi silmez.
   */
  async yukle(): Promise<YuklemeSonucu> {
    const sonuc = await this.kaydiBul();
    let gelirBirlesti = false;
    try {
      const eski = this.eskiGelirOku();
      if (eski !== null && eski !== undefined) {
        const k = this.kayit;
        const birlesik = gelirBirlestir(k.gelir, eski);
        if (JSON.stringify(birlesik) !== JSON.stringify(k.gelir)) {
          k.gelir = birlesik;
          gelirBirlesti = true;
          await this.hemenYazZorla();
        }
      }
    } catch {
      /* eski gelir okunamadı: kayıttaki durum geçerli */
    }
    return { ...sonuc, gelirBirlesti };
  }

  private async kaydiBul(): Promise<Omit<YuklemeSonucu, 'gelirBirlesti'>> {
    const simdi = this.saat();
    let oncekiSurum: number | null = null;
    let bozukAnahtar: string | null = null;

    const ham = await this.guvenliOku(ANA_ANAHTAR);
    if (ham !== null) {
      try {
        const veri: unknown = JSON.parse(ham);
        const s = nesneMi(veri) && typeof veri.surum === 'number' ? veri.surum : null;
        const k = enYeniyeTasi(veri, simdi);
        this._kayit = k;
        if (s !== KAYIT_SURUM) {
          oncekiSurum = s;
          await this.hemenYazZorla();
        }
        return { kaynak: 'ana', oncekiSurum, bozukAnahtar };
      } catch {
        bozukAnahtar = await this.bozukSakla(ham, simdi);
      }
    }

    const yedek = await this.enIyiYedek(simdi);
    if (yedek) {
      this._kayit = yedek;
      await this.hemenYazZorla();
      return { kaynak: 'yedek', oncekiSurum, bozukAnahtar };
    }

    let v0: KayitV0 | null = null;
    try {
      const m = this.v0Oku();
      v0 = v0Ayristir(m.ilerleme, m.ayarlar);
    } catch {
      v0 = null;
    }
    if (v0) {
      this._kayit = enYeniyeTasi(v0, simdi);
      await this.hemenYazZorla();
      return { kaynak: 'v0', oncekiSurum: 0, bozukAnahtar };
    }

    this._kayit = yeniKayit(simdi);
    await this.hemenYazZorla();
    return { kaynak: 'yeni', oncekiSurum, bozukAnahtar };
  }

  /** Kaydı değiştirir ve birleştirilmiş yazımı zamanlar. */
  degistir(f: (k: Kayit) => void): void {
    f(this.kayit);
    this.kirli = true;
    this.zamanla();
  }

  /** Bekleyen değişikliği hemen yazar (sayfa gizlenirken, seviye sonunda). */
  hemenYaz(): Promise<void> {
    if (this.zamanlayici !== null) {
      clearTimeout(this.zamanlayici);
      this.zamanlayici = null;
    }
    if (!this.kirli) return this.zincir;
    return this.hemenYazZorla();
  }

  /** `visibilitychange` (gizlendi) ve `pagehide` olaylarında hemen yazar. Bağı çözen fonksiyon döner. */
  sayfaGizlenincekiYaziyaBagla(
    belge: OlayHedefi & { visibilityState: string } = document,
    pencere: OlayHedefi = window,
  ): () => void {
    const gorunurluk = () => {
      if (belge.visibilityState === 'hidden') void this.hemenYaz();
    };
    const gizle = () => void this.hemenYaz();
    belge.addEventListener('visibilitychange', gorunurluk);
    pencere.addEventListener('pagehide', gizle);
    return () => {
      belge.removeEventListener('visibilitychange', gorunurluk);
      pencere.removeEventListener('pagehide', gizle);
    };
  }

  /** Kaydı paylaşılabilir yedek metni olarak verir (base64 JSON, sürüm alanlı). */
  yedekDisaAktar(): string {
    return kayittanYedek(this.kayit, this.saat());
  }

  /**
   * Yedek metnini doğrular, en yeni sürüme taşır ve şimdiki kaydın yerine koyar.
   * Şimdiki kayıt `iceAktarimOncesi-<zaman>` anahtarında saklanır. Sahip olunan ürünler, verilen işlem
   * kimlikleri ve kozmetikler şimdiki kayıttan korunur (birleşim). Geçersizse `GecisHatasi` atar, kayda dokunmaz.
   */
  async yedekIceAktar(metin: string): Promise<Kayit> {
    const simdi = this.saat();
    const yeni = yedektenKayit(metin, simdi);
    const onceki = this.kayit;
    await this.zincir;
    await this.depo.yaz([[await this.bosAnahtar(ICE_AKTARIM_ONCESI_ONEK, simdi), JSON.stringify(onceki)]]);
    yeni.yazimSayaci = Math.max(yeni.yazimSayaci, onceki.yazimSayaci);
    // Satın almalar cihazın mağaza hesabına bağlıdır, ilerlemeye değil: içe aktarma bunları düşürmez.
    yeni.gelir = gelirBirlestir(yeni.gelir, onceki.gelir);
    yeni.kozmetik.sahip = [...new Set([...yeni.kozmetik.sahip, ...onceki.kozmetik.sahip])];
    this._kayit = yeni;
    await this.hemenYazZorla();
    return yeni;
  }

  // ---------- iç ----------

  private zamanla(): void {
    if (this.zamanlayici !== null) return;
    this.zamanlayici = setTimeout(() => {
      this.zamanlayici = null;
      void this.hemenYaz();
    }, this.aralik);
  }

  private hemenYazZorla(): Promise<void> {
    this.kirli = true;
    this.zincir = this.zincir.then(() => this.yazBir());
    return this.zincir;
  }

  private async yazBir(): Promise<void> {
    if (!this.kirli || !this._kayit) return;
    this.kirli = false;
    const k = this._kayit;
    k.yazimSayaci += 1;
    const metin = JSON.stringify(k);
    try {
      await this.depo.yaz([
        [ANA_ANAHTAR, metin],
        [yedekAnahtari(k.yazimSayaci % YEDEK_SAYISI), metin],
      ]);
      this.sonHata = null;
    } catch (e) {
      this.sonHata = e;
      this.kirli = true;
      this.zamanla();
    }
  }

  private async guvenliOku(anahtar: string): Promise<string | null> {
    try {
      return await this.depo.oku(anahtar);
    } catch {
      return null;
    }
  }

  private async enIyiYedek(simdi: Date): Promise<Kayit | null> {
    let en: Kayit | null = null;
    for (let i = 0; i < YEDEK_SAYISI; i++) {
      const m = await this.guvenliOku(yedekAnahtari(i));
      if (m === null) continue;
      try {
        const k = enYeniyeTasi(JSON.parse(m), simdi);
        if (!en || k.yazimSayaci > en.yazimSayaci) en = k;
      } catch {
        /* bu yedek de bozuk; sıradakine bak */
      }
    }
    return en;
  }

  private async bozukSakla(ham: string, simdi: Date): Promise<string | null> {
    try {
      const a = await this.bosAnahtar(BOZUK_ONEK, simdi);
      await this.depo.yaz([[a, ham]]);
      return a;
    } catch {
      return null;
    }
  }

  private async bosAnahtar(onek: string, simdi: Date): Promise<string> {
    const temel = onek + simdi.toISOString();
    const var_ = new Set(await this.depo.anahtarlar());
    let a = temel;
    for (let i = 2; var_.has(a); i++) a = `${temel}-${i}`;
    return a;
  }
}
