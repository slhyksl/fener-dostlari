/**
 * Ses motoru: tek AudioContext, ana/efekt/müzik kazanç zinciri ve hafif sıkıştırıcı.
 *
 * - Tarayıcı otomatik oynatma kuralı: bağlam ilk kullanıcı dokunuşunda (pointerdown,
 *   touchend, keydown) açılır. Ondan önce çalınmak istenen efektler sessizce atlanır.
 * - Sayfa gizlenince bağlam askıya alınır, görününce sürer (pil ve CPU dostu).
 * - Web Audio olmayan ortamda (Node, eski tarayıcı) her şey sessizce hiçbir şey yapmaz.
 *
 * Zincir: efekt ─┐
 *                ├─> ana ─> sıkıştırıcı ─> hoparlör
 *         müzik ─┘
 */
import { duzeyKazanci } from './nota.ts';

export type MotorOlayi = 'acildi' | 'gizlendi' | 'gorundu' | 'duzey';

/** Olay dinlenebilen en küçük arayüz (window / document / sahte). */
export interface OlayHedefi {
  addEventListener(tur: string, f: () => void, secenek?: AddEventListenerOptions | boolean): void;
  removeEventListener(tur: string, f: () => void, secenek?: EventListenerOptions | boolean): void;
}

export interface Belge extends OlayHedefi {
  readonly visibilityState: string;
}

/** Ortam bağımlılıkları; testte sahteleri verilir. */
export interface MotorOrtami {
  baglamUret: () => AudioContext | null;
  /** Kilit açma dokunuşlarının dinlendiği hedef (window). */
  hedef: OlayHedefi | null;
  /** Görünürlük olaylarının kaynağı (document). */
  belge: Belge | null;
}

type BaglamSinifi = new (secenek?: AudioContextOptions) => AudioContext;

function varsayilanBaglamUret(): AudioContext | null {
  const g = globalThis as { AudioContext?: BaglamSinifi; webkitAudioContext?: BaglamSinifi };
  const Sinif = g.AudioContext ?? g.webkitAudioContext;
  if (Sinif === undefined) return null;
  try {
    return new Sinif({ latencyHint: 'interactive' });
  } catch {
    return null;
  }
}

export function varsayilanOrtam(): MotorOrtami {
  const g = globalThis as { window?: OlayHedefi; document?: Belge };
  return {
    baglamUret: varsayilanBaglamUret,
    hedef: g.window ?? null,
    belge: g.document ?? null,
  };
}

const KILIT_OLAYLARI = ['pointerdown', 'touchend', 'keydown', 'mousedown'] as const;
/** Ana kazanç: sıkıştırıcıya giden toplamın tepe payı. */
const ANA_KAZANC = 0.85;
/** Düzey değişimlerinde yumuşak geçiş zaman sabiti (sn). */
const GECIS = 0.06;

export class SesMotoru {
  private readonly ortam: MotorOrtami;
  private _baglam: AudioContext | null = null;
  private _efekt: GainNode | null = null;
  private _muzik: GainNode | null = null;
  private _sesDuzeyi = 0.8;
  private _muzikDuzeyi = 0.6;
  private kuruldu = false;
  private desteklenmiyor = false;
  private dinleyiciler = new Set<(o: MotorOlayi) => void>();
  private readonly kilitAc = (): void => {
    this.ac();
  };
  private readonly gorunurlukDegisti = (): void => {
    this.gorunurlukUygula();
  };

  constructor(ortam: Partial<MotorOrtami> = {}) {
    this.ortam = { ...varsayilanOrtam(), ...ortam };
  }

  /** Kilit açma ve görünürlük dinleyicilerini bir kez bağlar. Tekrar çağrılabilir. */
  kur(): void {
    if (this.kuruldu) return;
    this.kuruldu = true;
    const h = this.ortam.hedef;
    if (h !== null) {
      for (const t of KILIT_OLAYLARI) h.addEventListener(t, this.kilitAc, { capture: true, passive: true });
    }
    this.ortam.belge?.addEventListener('visibilitychange', this.gorunurlukDegisti);
  }

  /**
   * Bağlamı üretir (yoksa) ve sürdürür. Bir kullanıcı dokunuşunun içinde çağrılmalıdır;
   * `kur()` bunu otomatik yapar.
   */
  ac(): void {
    if (this.desteklenmiyor) return;
    if (this._baglam === null) {
      const b = this.ortam.baglamUret();
      if (b === null) {
        this.desteklenmiyor = true;
        this.kilitDinleyicileriniKaldir();
        return;
      }
      this._baglam = b;
      this.zincirKur(b);
    }
    const b = this._baglam;
    if (this.gizli()) return;
    if (b.state !== 'running') {
      try {
        const s = b.resume();
        void s.then(() => this.acildiysaBildir()).catch(() => undefined);
      } catch {
        /* bazı tarayıcılar senkron hata atar; bir sonraki dokunuşta tekrar denenir */
      }
      this.sessizKilitAc(b);
    } else {
      this.acildiysaBildir();
    }
  }

  /** Bağlam var ve çalışıyorsa onu verir; yoksa null. Efektler yalnızca bu durumda çalınır. */
  get baglam(): AudioContext | null {
    const b = this._baglam;
    if (b === null || b.state !== 'running') return null;
    return b;
  }

  /** Askıda da olsa var olan bağlam (müzik planlayıcısı için). */
  get hamBaglam(): AudioContext | null {
    return this._baglam;
  }

  get efektGirisi(): GainNode | null {
    return this._efekt;
  }

  get muzikGirisi(): GainNode | null {
    return this._muzik;
  }

  /** Ses efektleri düzeyi 0..1 (kayıt ayarı `ayarlar.ses`). 0 = kapalı. */
  sesDuzeyi(d?: number): number {
    if (d !== undefined) {
      this._sesDuzeyi = sinirla(d);
      this.kazancUygula(this._efekt, this._sesDuzeyi);
      this.bildir('duzey');
    }
    return this._sesDuzeyi;
  }

  /** Müzik düzeyi 0..1 (kayıt ayarı `ayarlar.muzik`). 0 = kapalı. */
  muzikDuzeyi(d?: number): number {
    if (d !== undefined) {
      this._muzikDuzeyi = sinirla(d);
      this.kazancUygula(this._muzik, this._muzikDuzeyi);
      this.bildir('duzey');
    }
    return this._muzikDuzeyi;
  }

  dinle(f: (o: MotorOlayi) => void): () => void {
    this.dinleyiciler.add(f);
    return () => this.dinleyiciler.delete(f);
  }

  /** Testler ve sayfa kapanışı için: her şeyi bırakır. */
  kapat(): void {
    this.kilitDinleyicileriniKaldir();
    this.ortam.belge?.removeEventListener('visibilitychange', this.gorunurlukDegisti);
    this.kuruldu = false;
    const b = this._baglam;
    this._baglam = null;
    this._efekt = this._muzik = null;
    if (b !== null) {
      try {
        void b.close().catch(() => undefined);
      } catch {
        /* yoksay */
      }
    }
  }

  private zincirKur(b: AudioContext): void {
    const sikistirici = b.createDynamicsCompressor();
    // Hafif sıkıştırma: yalnızca üst üste binen tepeleri yumuşatır, dinamiği öldürmez.
    sikistirici.threshold.value = -16;
    sikistirici.knee.value = 12;
    sikistirici.ratio.value = 4;
    sikistirici.attack.value = 0.004;
    sikistirici.release.value = 0.22;
    sikistirici.connect(b.destination);
    const ana = b.createGain();
    ana.gain.value = ANA_KAZANC;
    ana.connect(sikistirici);
    const efekt = b.createGain();
    efekt.gain.value = duzeyKazanci(this._sesDuzeyi);
    efekt.connect(ana);
    const muzik = b.createGain();
    muzik.gain.value = duzeyKazanci(this._muzikDuzeyi);
    muzik.connect(ana);
    this._efekt = efekt;
    this._muzik = muzik;
  }

  /** iOS Safari: dokunuş içinde 1 örneklik sessiz bir tampon çalmak çıkışı açar. */
  private sessizKilitAc(b: AudioContext): void {
    try {
      const t = b.createBuffer(1, 1, Math.max(3000, b.sampleRate || 44100));
      const k = b.createBufferSource();
      k.buffer = t;
      k.connect(b.destination);
      k.start(0);
      k.onended = () => k.disconnect();
    } catch {
      /* yoksay */
    }
  }

  private acildiBildirildi = false;
  private acildiysaBildir(): void {
    if (this._baglam === null || this._baglam.state !== 'running') return;
    if (!this.acildiBildirildi) {
      this.acildiBildirildi = true;
      this.kilitDinleyicileriniKaldir();
    }
    this.bildir('acildi');
  }

  private gizli(): boolean {
    return this.ortam.belge?.visibilityState === 'hidden';
  }

  private gorunurlukUygula(): void {
    const b = this._baglam;
    if (this.gizli()) {
      if (b !== null && b.state === 'running') {
        try {
          void b.suspend().catch(() => undefined);
        } catch {
          /* yoksay */
        }
      }
      this.bildir('gizlendi');
    } else {
      if (b !== null && this.acildiBildirildi) {
        try {
          void b
            .resume()
            .then(() => this.bildir('gorundu'))
            .catch(() => undefined);
        } catch {
          /* yoksay */
        }
      }
    }
  }

  private kazancUygula(dugum: GainNode | null, duzey: number): void {
    const b = this._baglam;
    if (dugum === null || b === null) return;
    const hedef = duzeyKazanci(duzey);
    try {
      dugum.gain.cancelScheduledValues(b.currentTime);
      dugum.gain.setTargetAtTime(hedef, b.currentTime, GECIS);
    } catch {
      dugum.gain.value = hedef;
    }
  }

  private kilitDinleyicileriniKaldir(): void {
    const h = this.ortam.hedef;
    if (h === null) return;
    for (const t of KILIT_OLAYLARI) h.removeEventListener(t, this.kilitAc, { capture: true });
  }

  private bildir(o: MotorOlayi): void {
    for (const f of this.dinleyiciler) {
      try {
        f(o);
      } catch {
        /* bir dinleyicinin hatası sesi durdurmaz */
      }
    }
  }
}

function sinirla(d: number): number {
  if (!Number.isFinite(d)) return 0;
  return Math.min(1, Math.max(0, d));
}
