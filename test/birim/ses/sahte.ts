/**
 * Testler için en küçük sahte Web Audio bağlamı: düğüm üretimini sayar,
 * AudioParam çağrılarını kabul eder ve geçersiz değerleri (NaN, sonsuz,
 * üstel rampada ≤ 0) gerçek tarayıcı gibi hata atarak yakalar.
 */

class SahteParam {
  value: number;
  constructor(v = 0) {
    this.value = v;
  }
  private bak(v: number, t: number): void {
    if (!Number.isFinite(v) || !Number.isFinite(t)) throw new RangeError(`geçersiz param ${v} @ ${t}`);
  }
  setValueAtTime(v: number, t: number): this {
    this.bak(v, t);
    this.value = v;
    return this;
  }
  linearRampToValueAtTime(v: number, t: number): this {
    this.bak(v, t);
    this.value = v;
    return this;
  }
  exponentialRampToValueAtTime(v: number, t: number): this {
    this.bak(v, t);
    if (v <= 0) throw new RangeError('üstel rampa hedefi > 0 olmalı');
    this.value = v;
    return this;
  }
  setTargetAtTime(v: number, t: number, _s: number): this {
    this.bak(v, t);
    this.value = v;
    return this;
  }
  cancelScheduledValues(_t: number): this {
    return this;
  }
}

class SahteDugum {
  baglantilar = 0;
  connect(_h: unknown): unknown {
    this.baglantilar++;
    return _h;
  }
  disconnect(): void {
    this.baglantilar = 0;
  }
}

class SahteKaynak extends SahteDugum {
  onended: (() => void) | null = null;
  baslama: number | null = null;
  durma: number | null = null;
  start(t = 0): void {
    if (!Number.isFinite(t)) throw new RangeError('start');
    this.baslama = t;
  }
  stop(t = 0): void {
    if (!Number.isFinite(t)) throw new RangeError('stop');
    this.durma = t;
  }
}

export class SahteBaglam {
  currentTime = 0;
  sampleRate = 8000;
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  destination = new SahteDugum();
  sayac = { osilator: 0, kazanc: 0, suzgec: 0, tampon: 0, gecikme: 0, sikistirici: 0 };
  kaynaklar: SahteKaynak[] = [];

  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
  createGain() {
    this.sayac.kazanc++;
    return Object.assign(new SahteDugum(), { gain: new SahteParam(1) });
  }
  createOscillator() {
    this.sayac.osilator++;
    const k = Object.assign(new SahteKaynak(), { type: 'sine', frequency: new SahteParam(440), detune: new SahteParam(0) });
    this.kaynaklar.push(k);
    return k;
  }
  createBiquadFilter() {
    this.sayac.suzgec++;
    return Object.assign(new SahteDugum(), { type: 'lowpass', frequency: new SahteParam(350), Q: new SahteParam(1), gain: new SahteParam(0) });
  }
  createDelay(_m: number) {
    this.sayac.gecikme++;
    return Object.assign(new SahteDugum(), { delayTime: new SahteParam(0) });
  }
  createDynamicsCompressor() {
    this.sayac.sikistirici++;
    return Object.assign(new SahteDugum(), {
      threshold: new SahteParam(),
      knee: new SahteParam(),
      ratio: new SahteParam(),
      attack: new SahteParam(),
      release: new SahteParam(),
    });
  }
  createBuffer(_k: number, uzunluk: number, _o: number) {
    this.sayac.tampon++;
    const veri = new Float32Array(uzunluk);
    return { getChannelData: () => veri, length: uzunluk };
  }
  createBufferSource() {
    const k = Object.assign(new SahteKaynak(), { buffer: null as unknown, loop: false });
    this.kaynaklar.push(k);
    return k;
  }
  toplamDugum(): number {
    const s = this.sayac;
    return s.osilator + s.kazanc + s.suzgec + s.gecikme + this.kaynaklar.length;
  }
}

/** addEventListener kaydeden sahte hedef (window/document). */
export class SahteHedef {
  dinleyiciler = new Map<string, Set<() => void>>();
  visibilityState = 'visible';
  addEventListener(t: string, f: () => void): void {
    if (!this.dinleyiciler.has(t)) this.dinleyiciler.set(t, new Set());
    this.dinleyiciler.get(t)!.add(f);
  }
  removeEventListener(t: string, f: () => void): void {
    this.dinleyiciler.get(t)?.delete(f);
  }
  tetikle(t: string): void {
    for (const f of [...(this.dinleyiciler.get(t) ?? [])]) f();
  }
  sayi(t: string): number {
    return this.dinleyiciler.get(t)?.size ?? 0;
  }
}

/** Mikro görev kuyruğunu boşaltır (resume().then zinciri için). */
export async function bekle(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}
