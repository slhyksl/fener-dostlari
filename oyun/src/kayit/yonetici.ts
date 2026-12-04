// Kayıt yöneticisi (Ajan 16): yükleme + kurtarma, birleştirilmiş yazım, döner yedek, dışa/içe aktarma.
import type { KayitDeposu } from './depo.ts';
import { enYeniyeTasi, enYeniyeTasiOnararak, GecisHatasi, ileriSurumuOku, v0Ayristir, type KayitV0 } from './gecis.ts';
import { gelirBirlestir } from './gelir.ts';
import { KAYIT_SURUM, kayitDenetle, nesneMi, yeniKayit, type Kayit } from './sema.ts';
import { kayittanYedek, yedektenKayit } from './yedek.ts';

/** Ana kayıt anahtarı. */
export const ANA_ANAHTAR = 'kayit';
/** Döner yedek sayısı. */
export const YEDEK_SAYISI = 3;
/** Döner yedek anahtarı. */
export const yedekAnahtari = (i: number) => `kayit.yedek.${i}`;
/** Bozuk kayıtların saklandığı anahtar öneki (silinmez). */
export const BOZUK_ONEK = 'bozukKayit-';
/**
 * Kurtarmaya girilince (ana kayıt temiz açılmadıysa) döner yedek yuvalarının ham metinlerinin, ilk yazımdan
 * önce tek JSON nesnesi (`{ "kayit.yedek.0": "…", … }`) olarak saklandığı anahtar öneki (silinmez).
 * Son geçerli yedek böylece döner yazımda ezilse bile kopyası kalır.
 */
export const KURTARMA_ONCESI_ONEK = 'kurtarmaOncesi-';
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
  /**
   * Alan düzeyinde onarılan alan yolları (ör. `ekonomi.isik`, `ilerleme.d1-001`); boşsa onarım yok.
   * Onarım olduysa özgün ham kayıt `bozukAnahtar`'da saklanır.
   */
  onarilan: string[];
  /**
   * true: kayıt bu oyun sürümünün bildiğinden daha yeni bir şemadan (`kayitSurumu`). Kayıt yalnızca bellekte
   * okunur, diske hiçbir şey yazılmaz; arayüz "oyunu güncelle" demeli. İlerleme diskte yerinde durur.
   */
  saltOkunur: boolean;
  /** Salt okunur kipte diskteki kaydın sürümü; değilse null. */
  kayitSurumu: number | null;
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
  /** Salt okunur kipte diskteki (daha yeni sürümlü) ham kayıt; yoksa null. */
  private ileriHam: Record<string, unknown> | null = null;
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

  /**
   * true: kayıt bilinenden yeni bir sürümden; diske hiçbir şey yazılmaz (`YuklemeSonucu.saltOkunur`).
   * Değişiklikler yalnızca bellekte kalır.
   */
  get saltOkunur(): boolean {
    return this.ileriHam !== null;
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
    const sonuc = (
      kaynak: YuklemeKaynagi,
      ek: Partial<Omit<YuklemeSonucu, 'gelirBirlesti' | 'kaynak'>> = {},
    ): Omit<YuklemeSonucu, 'gelirBirlesti'> => ({
      kaynak,
      oncekiSurum: null,
      bozukAnahtar: null,
      onarilan: [],
      saltOkunur: false,
      kayitSurumu: null,
      ...ek,
    });

    const ham = await this.guvenliOku(ANA_ANAHTAR);
    const yedekHam: (string | null)[] = [];
    for (let i = 0; i < YEDEK_SAYISI; i++) yedekHam.push(await this.guvenliOku(yedekAnahtari(i)));
    const anaVeri = ham === null ? undefined : jsonCoz(ham);

    // 1) Bilinenden yeni sürüm (yayın geri alındı): hiçbir şey yazma, bellekte salt okunur aç.
    const ileri = this.ileriSurumBul(anaVeri, yedekHam);
    if (ileri) {
      let kayit: Kayit;
      let onarilan: string[] = [];
      try {
        ({ kayit, onarilan } = ileriSurumuOku(ileri.veri, simdi));
      } catch {
        kayit = yeniKayit(simdi);
      }
      this._kayit = kayit;
      this.ileriHam = ileri.veri;
      return sonuc(ileri.kaynak, { saltOkunur: true, kayitSurumu: ileri.surum, onarilan });
    }

    let bozukAnahtar: string | null = null;
    const enBuyukSayac = this.enBuyukSayac([anaVeri, ...yedekHam.map((m) => (m === null ? undefined : jsonCoz(m)))]);

    // 2) Ana kayıt: geçerliyse olduğu gibi, tek tek geçersiz alanlar varsa alan düzeyinde onarılarak.
    if (ham !== null) {
      try {
        const s = nesneMi(anaVeri) && typeof anaVeri.surum === 'number' ? anaVeri.surum : null;
        const { kayit, onarilan } = enYeniyeTasiOnararak(anaVeri, simdi);
        if (onarilan.length > 0) {
          bozukAnahtar = await this.bozukSakla(ham, simdi);
          await this.yedekleriKoru(yedekHam, ham, simdi);
          kayit.yazimSayaci = Math.max(kayit.yazimSayaci, enBuyukSayac);
        }
        this._kayit = kayit;
        const oncekiSurum = s !== KAYIT_SURUM ? s : null;
        if (oncekiSurum !== null || onarilan.length > 0) await this.hemenYazZorla();
        return sonuc('ana', { oncekiSurum, bozukAnahtar, onarilan });
      } catch {
        bozukAnahtar = await this.bozukSakla(ham, simdi);
      }
    }

    // Buradan sonrası kurtarma: döner yazım yedek yuvalarını ezmeden önce hepsinin kopyası alınır.
    await this.yedekleriKoru(yedekHam, ham, simdi);

    // 3) En yeni yüklenebilir döner yedek.
    const yedek = this.enIyiYedek(yedekHam, simdi);
    if (yedek) {
      yedek.kayit.yazimSayaci = Math.max(yedek.kayit.yazimSayaci, enBuyukSayac);
      this._kayit = yedek.kayit;
      await this.hemenYazZorla();
      return sonuc('yedek', { bozukAnahtar, onarilan: yedek.onarilan });
    }

    // 4) K1 geçici verisi.
    let v0: KayitV0 | null = null;
    try {
      const m = this.v0Oku();
      v0 = v0Ayristir(m.ilerleme, m.ayarlar);
    } catch {
      v0 = null;
    }
    if (v0) {
      const k = enYeniyeTasi(v0, simdi);
      k.yazimSayaci = enBuyukSayac;
      this._kayit = k;
      await this.hemenYazZorla();
      return sonuc('v0', { oncekiSurum: 0, bozukAnahtar });
    }

    // 5) Yeni kayıt. Sayaç en büyük görülen yedekten sürer; eski yuvaların kopyası yukarıda saklandı.
    const k = yeniKayit(simdi);
    k.yazimSayaci = enBuyukSayac;
    this._kayit = k;
    await this.hemenYazZorla();
    return sonuc('yeni', { bozukAnahtar });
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
    // Salt okunur kipte diskteki özgün (daha yeni) kayıt dışa aktarılır: yeni sürüm onu kayıpsız açar.
    if (this.ileriHam) return kayittanYedek(this.ileriHam as unknown as Kayit, this.saat());
    return kayittanYedek(this.kayit, this.saat());
  }

  /**
   * Yedek metnini doğrular, en yeni sürüme taşır ve şimdiki kaydın yerine koyar.
   * Şimdiki kayıt `iceAktarimOncesi-<zaman>` anahtarında saklanır. Sahip olunan ürünler, verilen işlem
   * kimlikleri ve kozmetikler şimdiki kayıttan korunur (birleşim). Geçersizse `GecisHatasi` atar, kayda dokunmaz.
   * Salt okunur kipte (diskte daha yeni sürümlü kayıt) `GecisHatasi('surum')` atar.
   */
  async yedekIceAktar(metin: string): Promise<Kayit> {
    if (this.saltOkunur) throw new GecisHatasi('surum', 'Kayıt daha yeni bir sürümden; önce oyun güncellenmeli');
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
    if (this.saltOkunur) return; // diskteki daha yeni kayda asla dokunma
    const k = this._kayit;
    k.yazimSayaci += 1;
    const metin = JSON.stringify(k);
    // Döner yedek yalnızca geçerli kayıtla döner: oyun belleğe geçersiz bir değer koyduysa ana kayıt yazılır
    // (sonraki yüklemede onarılır) ama son geçerli yedekler ezilmez.
    const girdiler: [string, string][] = [[ANA_ANAHTAR, metin]];
    if (kayitDenetle(k).length === 0) girdiler.push([yedekAnahtari(k.yazimSayaci % YEDEK_SAYISI), metin]);
    try {
      await this.depo.yaz(girdiler);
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

  /** Yedek yuvalarından en yeni (en büyük `yazimSayaci`) yüklenebilir kaydı seçer; eşitlikte onarımsız olan. */
  private enIyiYedek(yedekHam: (string | null)[], simdi: Date): { kayit: Kayit; onarilan: string[] } | null {
    let en: { kayit: Kayit; onarilan: string[] } | null = null;
    for (const m of yedekHam) {
      if (m === null) continue;
      try {
        const a = enYeniyeTasiOnararak(JSON.parse(m), simdi);
        const daha =
          !en ||
          a.kayit.yazimSayaci > en.kayit.yazimSayaci ||
          (a.kayit.yazimSayaci === en.kayit.yazimSayaci && a.onarilan.length < en.onarilan.length);
        if (daha) en = a;
      } catch {
        /* bu yedek de kökten bozuk; sıradakine bak */
      }
    }
    return en;
  }

  /**
   * Bilinenden yeni sürümlü kaydı bulur: ana kayıt çözülebiliyorsa yalnızca ona bakılır; ana kayıt yoksa ya da
   * kökten bozuksa yedek yuvalarındaki daha yeni sürümlü en yeni kayıt alınır.
   */
  private ileriSurumBul(
    anaVeri: unknown,
    yedekHam: (string | null)[],
  ): { veri: Record<string, unknown>; surum: number; kaynak: YuklemeKaynagi } | null {
    const surumu = (v: unknown) => (nesneMi(v) && typeof v.surum === 'number' && Number.isFinite(v.surum) ? v.surum : null);
    const sa = surumu(anaVeri);
    if (sa !== null) return sa > KAYIT_SURUM && nesneMi(anaVeri) ? { veri: anaVeri, surum: sa, kaynak: 'ana' } : null;
    let en: { veri: Record<string, unknown>; surum: number; kaynak: YuklemeKaynagi } | null = null;
    for (const m of yedekHam) {
      if (m === null) continue;
      const v = jsonCoz(m);
      const sv = surumu(v);
      if (sv === null || sv <= KAYIT_SURUM || !nesneMi(v)) continue;
      const sayac = (x: Record<string, unknown>) => (typeof x.yazimSayaci === 'number' ? x.yazimSayaci : -1);
      if (!en || sayac(v) > sayac(en.veri)) en = { veri: v, surum: sv, kaynak: 'yedek' };
    }
    return en;
  }

  /** Çözülebilen kayıtlardaki en büyük `yazimSayaci` (yoksa 0). */
  private enBuyukSayac(veriler: unknown[]): number {
    let en = 0;
    for (const v of veriler) {
      if (nesneMi(v) && typeof v.yazimSayaci === 'number' && Number.isFinite(v.yazimSayaci)) en = Math.max(en, v.yazimSayaci);
    }
    return Math.floor(en);
  }

  /**
   * Yedek yuvalarının ham metinlerini (ana kayıtla aynı olmayan ve boş olmayanları) `kurtarmaOncesi-<zaman>`
   * anahtarına tek JSON nesnesi olarak saklar. Saklanacak bir şey yoksa yazmaz. Hata atmaz.
   */
  private async yedekleriKoru(yedekHam: (string | null)[], anaHam: string | null, simdi: Date): Promise<void> {
    const kopya: Record<string, string> = {};
    yedekHam.forEach((m, i) => {
      if (m !== null && m !== anaHam) kopya[yedekAnahtari(i)] = m;
    });
    if (Object.keys(kopya).length === 0) return;
    try {
      await this.depo.yaz([[await this.bosAnahtar(KURTARMA_ONCESI_ONEK, simdi), JSON.stringify(kopya)]]);
    } catch {
      /* saklanamadı: kurtarma sürer */
    }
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

/** JSON çözer; çözülemezse undefined. */
function jsonCoz(metin: string): unknown {
  try {
    return JSON.parse(metin) as unknown;
  } catch {
    return undefined;
  }
}
