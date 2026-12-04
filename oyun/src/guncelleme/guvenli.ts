// Güvenli an bekleme (Ajan 19). Saf mantık: zamanlayıcı dışarıdan verilir, testte sahte saatle sürülür.
// Yenileme yalnızca oyuncu bir seviyenin ortasında değilken yapılır (şartname 4.1).

export interface Zamanlayici {
  zamanla(f: () => void, ms: number): unknown;
  iptal(kimlik: unknown): void;
}

export const GERCEK_ZAMANLAYICI: Zamanlayici = {
  zamanla: (f, ms) => setTimeout(f, ms),
  iptal: (k) => clearTimeout(k as ReturnType<typeof setTimeout>),
};

export interface GuvenliAnSecenekleri {
  /** Güvenli değilse kaç ms sonra yeniden sorulur. */
  aralikMs: number;
  zamanlayici?: Zamanlayici;
}

export interface GuvenliAnBekleyici {
  /** Beklemeyi bırakır; iş henüz çalışmadıysa hiç çalışmaz. */
  iptal(): void;
  /** Dışarıdan "şimdi güvenli olabilir" bildirimi (ör. seviye bitti); hemen yeniden sorar. */
  dene(): void;
  readonly bitti: boolean;
}

/**
 * `guvenliMi()` doğru dönene kadar bekler, sonra `is`'i tam bir kez çalıştırır.
 * `guvenliMi` hata atarsa güvensiz sayılır (oyuncunun seviyesi asla bölünmez).
 */
export function guvenliAndaCalistir(guvenliMi: () => boolean, is: () => void, s: GuvenliAnSecenekleri): GuvenliAnBekleyici {
  const z = s.zamanlayici ?? GERCEK_ZAMANLAYICI;
  let bitti = false;
  let kimlik: unknown = null;

  const sor = (): void => {
    if (bitti) return;
    if (kimlik !== null) {
      z.iptal(kimlik);
      kimlik = null;
    }
    let guvenli = false;
    try {
      guvenli = guvenliMi() === true;
    } catch {
      guvenli = false;
    }
    if (guvenli) {
      bitti = true;
      is();
      return;
    }
    kimlik = z.zamanla(sor, s.aralikMs);
  };

  sor();
  return {
    iptal() {
      bitti = true;
      if (kimlik !== null) z.iptal(kimlik);
      kimlik = null;
    },
    dene: sor,
    get bitti() {
      return bitti;
    },
  };
}
