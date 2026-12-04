// Pil dostu çizim döngüsü (Ajan 13): requestAnimationFrame yalnızca animasyon sürerken döner.
// Tahta durağanken hiç kare istenmez; bir olay `uyandir()` çağırınca tek kare (ya da animasyon
// bitene kadar kareler) çizilir.

/** Kare zamanlayıcısı (tarayıcıda requestAnimationFrame; testte sahte). */
export interface KareZamanlayici {
  iste(geri: (t: number) => void): number;
  iptal(kimlik: number): void;
}

/** Tarayıcı zamanlayıcısı. */
export function tarayiciZamanlayici(): KareZamanlayici {
  return {
    iste: (geri) => requestAnimationFrame(geri),
    iptal: (k) => cancelAnimationFrame(k),
  };
}

/**
 * `ciz(t)` true dönerse bir sonraki kare istenir; false dönerse döngü durur.
 * `uyandir()` döngü zaten dönüyorsa bir şey yapmaz.
 */
export class CizimDongusu {
  private readonly ciz: (t: number) => boolean;
  private readonly zaman: KareZamanlayici;
  private bekleyen: number | null = null;
  private durdu = false;
  /** Bugüne kadar istenen kare sayısı (test ve ölçüm için). */
  istenenKare = 0;

  constructor(ciz: (t: number) => boolean, zaman: KareZamanlayici) {
    this.ciz = ciz;
    this.zaman = zaman;
  }

  /** Döngü şu an kare bekliyor mu. */
  get donuyor(): boolean {
    return this.bekleyen !== null;
  }

  /** Bir sonraki kareyi ister (zaten istenmişse yinelemez). */
  uyandir(): void {
    if (this.bekleyen !== null || this.durdu) return;
    this.istenenKare++;
    this.bekleyen = this.zaman.iste((t) => this.kare(t));
  }

  private kare(t: number): void {
    this.bekleyen = null;
    if (this.durdu) return;
    if (this.ciz(t)) this.uyandir();
  }

  /** Döngüyü kalıcı olarak durdurur (ekran kapanınca). */
  yokEt(): void {
    this.durdu = true;
    if (this.bekleyen !== null) this.zaman.iptal(this.bekleyen);
    this.bekleyen = null;
  }
}
