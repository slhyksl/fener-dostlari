/**
 * Aynı anda çalan ses sınırı (saf mantık, zaman dışarıdan verilir).
 *
 * Her ses "grubu" (ör. ışık tıngırtısı) kendi üst sınırına sahiptir; ayrıca
 * bütün efektler için ortak bir üst sınır vardır. Sınır doluyken yeni ses
 * çalınmaz (atlanır). Sınır dolmadan önce bile üst üste binen sesler kısılır:
 * kazanç = 1 / sqrt(1 + etkin * kisma). Böylece uzun bir ışık hattı
 * "ses patlaması" yapmaz, yumuşak bir yağmur gibi akar.
 */

export interface SinirAyari {
  /** Bütün gruplar için aynı anda en fazla ses. */
  toplam: number;
  /** Grup başına en fazla ses (verilmeyen grup yalnızca `toplam` ile sınırlıdır). */
  grup: Readonly<Record<string, number>>;
  /** Üst üste binme kısma katsayısı (0 = kısma yok). */
  kisma: number;
}

export const VARSAYILAN_SINIR: SinirAyari = {
  toplam: 16,
  grup: { isik: 4 },
  kisma: 0.5,
};

export interface SesIzni {
  izin: boolean;
  /** 0..1 çarpan; izin yoksa 0. */
  kazanc: number;
}

interface Ses {
  grup: string;
  bitis: number;
}

export class SesSiniri {
  private sesler: Ses[] = [];
  private readonly ayar: SinirAyari;

  constructor(ayar: SinirAyari = VARSAYILAN_SINIR) {
    this.ayar = ayar;
  }

  /** `simdi` anında hâlâ çalan ses sayısı (grup verilirse yalnızca o grup). */
  etkin(simdi: number, grup?: string): number {
    this.temizle(simdi);
    if (grup === undefined) return this.sesler.length;
    let n = 0;
    for (const s of this.sesler) if (s.grup === grup) n++;
    return n;
  }

  /**
   * `simdi` anında başlayıp `bitis` anında biten bir ses için yer ister.
   * İzin verilirse ses kayda geçer.
   */
  iste(grup: string, simdi: number, bitis: number): SesIzni {
    this.temizle(simdi);
    const grupSiniri = this.ayar.grup[grup];
    const grupEtkin = this.etkin(simdi, grup);
    if (this.sesler.length >= this.ayar.toplam) return { izin: false, kazanc: 0 };
    if (grupSiniri !== undefined && grupEtkin >= grupSiniri) return { izin: false, kazanc: 0 };
    const kazanc = 1 / Math.sqrt(1 + grupEtkin * this.ayar.kisma);
    this.sesler.push({ grup, bitis: Math.max(bitis, simdi) });
    return { izin: true, kazanc };
  }

  sifirla(): void {
    this.sesler = [];
  }

  private temizle(simdi: number): void {
    if (this.sesler.length === 0) return;
    this.sesler = this.sesler.filter((s) => s.bitis > simdi);
  }
}
