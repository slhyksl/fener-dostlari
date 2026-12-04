/**
 * Sentez yapı taşları: tınılar, ped, gürültü, perde kaydırma.
 * Hepsi Web Audio düğümleri kurar ve sesin bitiş zamanını (saniye) döndürür.
 * Her düğüm kendi süresi bitince durur ve bağlantısı kesilir (sızıntı yok).
 */
import type { PedTini, Tini } from './plan.ts';

const SESSIZ = 0.0001;

interface Kismi {
  /** Temel frekansa oran. */
  oran: number;
  tur: OscillatorType;
  guc: number;
  /** Sönüm süresi çarpanı (1 = tarifin sönümü). */
  sonum: number;
}

interface Tarif {
  kismiler: Kismi[];
  saldiri: number;
  /** Vurmalı tınılarda sönüm süresi (sn); sürekli tınılarda bırakma süresi. */
  sonum: number;
  /** Sürekli tını: nota süresince tutulur. */
  surekli: boolean;
  /** Alçak geçiren süzgeç (Hz); yoksa süzgeç kurulmaz. */
  suzgec?: number;
}

const TARIFLER: Record<Tini, Tarif> = {
  kalimba: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 5.4, tur: 'sine', guc: 0.16, sonum: 0.2 }], saldiri: 0.004, sonum: 0.9, surekli: false },
  pizz: { kismiler: [{ oran: 1, tur: 'triangle', guc: 1, sonum: 1 }], saldiri: 0.003, sonum: 0.35, surekli: false, suzgec: 1800 },
  marimba: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 4, tur: 'sine', guc: 0.22, sonum: 0.2 }], saldiri: 0.003, sonum: 0.6, surekli: false },
  celesta: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 2, tur: 'sine', guc: 0.28, sonum: 0.5 }, { oran: 3, tur: 'sine', guc: 0.1, sonum: 0.3 }], saldiri: 0.003, sonum: 1.2, surekli: false },
  klarinet: { kismiler: [{ oran: 1, tur: 'square', guc: 0.45, sonum: 1 }], saldiri: 0.05, sonum: 0.18, surekli: true, suzgec: 900 },
  cam: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 2.76, tur: 'sine', guc: 0.18, sonum: 0.5 }, { oran: 5.4, tur: 'sine', guc: 0.07, sonum: 0.25 }], saldiri: 0.004, sonum: 2.0, surekli: false },
  vibrafon: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 4, tur: 'sine', guc: 0.14, sonum: 0.3 }], saldiri: 0.004, sonum: 1.6, surekli: false },
  muzikKutusu: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 3, tur: 'sine', guc: 0.22, sonum: 0.4 }, { oran: 6.1, tur: 'sine', guc: 0.07, sonum: 0.15 }], saldiri: 0.002, sonum: 0.7, surekli: false },
  gitar: { kismiler: [{ oran: 1, tur: 'triangle', guc: 1, sonum: 1 }, { oran: 2, tur: 'sine', guc: 0.2, sonum: 0.5 }], saldiri: 0.004, sonum: 0.8, surekli: false, suzgec: 2200 },
  flut: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 2, tur: 'sine', guc: 0.08, sonum: 1 }], saldiri: 0.08, sonum: 0.25, surekli: true },
  fagot: { kismiler: [{ oran: 1, tur: 'sawtooth', guc: 0.4, sonum: 1 }], saldiri: 0.06, sonum: 0.2, surekli: true, suzgec: 650 },
  yumusakBas: { kismiler: [{ oran: 1, tur: 'sine', guc: 1, sonum: 1 }, { oran: 2, tur: 'triangle', guc: 0.15, sonum: 0.5 }], saldiri: 0.01, sonum: 0.8, surekli: false },
};

/** Düğüm bitince bağlantıları kesen yardımcı. */
function bitinceKes(kaynak: AudioScheduledSourceNode, ...digerleri: AudioNode[]): void {
  kaynak.onended = () => {
    kaynak.disconnect();
    for (const d of digerleri) d.disconnect();
  };
}

/**
 * Bir tınıyla tek nota çalar.
 * @returns sesin bittiği an (sn, bağlam saati)
 */
export function notaCal(ctx: BaseAudioContext, hedef: AudioNode, tini: Tini, frek: number, t: number, sure: number, guc: number): number {
  const tarif = TARIFLER[tini];
  let cikis: AudioNode = hedef;
  let suzgec: BiquadFilterNode | null = null;
  if (tarif.suzgec !== undefined) {
    suzgec = ctx.createBiquadFilter();
    suzgec.type = 'lowpass';
    suzgec.frequency.value = tarif.suzgec;
    suzgec.Q.value = 0.5;
    suzgec.connect(hedef);
    cikis = suzgec;
  }
  let enGec = t;
  let enUzun: [OscillatorNode, GainNode] | null = null;
  for (const k of tarif.kismiler) {
    const o = ctx.createOscillator();
    o.type = k.tur;
    o.frequency.value = frek * k.oran;
    const g = ctx.createGain();
    const tepe = guc * k.guc;
    g.gain.setValueAtTime(SESSIZ, t);
    g.gain.linearRampToValueAtTime(tepe, t + tarif.saldiri);
    let bitis: number;
    if (tarif.surekli) {
      const birak = t + Math.max(tarif.saldiri, sure);
      g.gain.setValueAtTime(tepe, birak);
      g.gain.exponentialRampToValueAtTime(SESSIZ, birak + tarif.sonum);
      bitis = birak + tarif.sonum;
    } else {
      bitis = t + tarif.saldiri + tarif.sonum * k.sonum;
      g.gain.exponentialRampToValueAtTime(SESSIZ, bitis);
    }
    o.connect(g);
    g.connect(cikis);
    o.start(t);
    o.stop(bitis + 0.02);
    bitinceKes(o, g);
    if (enUzun === null || bitis > enGec) {
      enGec = bitis;
      enUzun = [o, g];
    }
  }
  // Süzgeç, en son biten kısmiyle birlikte kesilir.
  if (suzgec !== null && enUzun !== null) bitinceKes(enUzun[0], enUzun[1], suzgec);
  return enGec + 0.02;
}

const PED_DALGASI: Record<PedTini, { tur: OscillatorType; suzgec: number; ayrik: number }> = {
  sicak: { tur: 'triangle', suzgec: 900, ayrik: 5 },
  yayli: { tur: 'sawtooth', suzgec: 750, ayrik: 7 },
  cam: { tur: 'sine', suzgec: 4000, ayrik: 4 },
  akordeon: { tur: 'square', suzgec: 850, ayrik: 9 },
  koro: { tur: 'sawtooth', suzgec: 680, ayrik: 11 },
};

/** Uzun, yumuşak giriş/çıkışlı ped sesi: hafif ayrık iki osilatör + alçak geçiren süzgeç. */
export function pedCal(ctx: BaseAudioContext, hedef: AudioNode, ped: PedTini, frek: number, t: number, sure: number, guc: number): number {
  const ayar = PED_DALGASI[ped];
  const suzgec = ctx.createBiquadFilter();
  suzgec.type = 'lowpass';
  suzgec.frequency.value = ayar.suzgec;
  suzgec.Q.value = 0.3;
  const g = ctx.createGain();
  const giris = Math.min(2.5, sure * 0.4);
  const cikisSuresi = Math.min(3, sure * 0.45);
  const bitis = t + sure + cikisSuresi;
  g.gain.setValueAtTime(SESSIZ, t);
  g.gain.linearRampToValueAtTime(guc, t + giris);
  g.gain.setValueAtTime(guc, t + sure);
  g.gain.linearRampToValueAtTime(SESSIZ, bitis);
  suzgec.connect(g);
  g.connect(hedef);
  const kaynaklar: OscillatorNode[] = [];
  for (const sapma of [-ayar.ayrik, ayar.ayrik]) {
    const o = ctx.createOscillator();
    o.type = ayar.tur;
    o.frequency.value = frek;
    o.detune.value = sapma;
    o.connect(suzgec);
    o.start(t);
    o.stop(bitis + 0.05);
    kaynaklar.push(o);
  }
  bitinceKes(kaynaklar[0]!);
  bitinceKes(kaynaklar[1]!, suzgec, g);
  return bitis + 0.05;
}

const gurultuOnbellegi = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Bağlam başına bir kez üretilen 1 sn'lik beyaz gürültü (tohumlu, belirlenimci). */
function gurultuTamponu(ctx: BaseAudioContext): AudioBuffer {
  let b = gurultuOnbellegi.get(ctx);
  if (b !== undefined) return b;
  const uzunluk = Math.max(1, Math.floor(ctx.sampleRate));
  b = ctx.createBuffer(1, uzunluk, ctx.sampleRate);
  const veri = b.getChannelData(0);
  let s = 0x1234567;
  for (let i = 0; i < uzunluk; i++) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    veri[i] = ((s >>> 0) / 4294967296) * 2 - 1;
  }
  gurultuOnbellegi.set(ctx, b);
  return b;
}

export interface GurultuAyari {
  tur: BiquadFilterType;
  frek: number;
  q?: number;
  /** Süzgeç frekansı bu değere kayar (ör. "pof" için kapanan süzgeç). */
  frekSon?: number;
  saldiri?: number;
}

/** Süzgeçten geçmiş kısa gürültü patlaması ("pof", yaprak hışırtısı, rüzgâr). */
export function gurultuCal(ctx: BaseAudioContext, hedef: AudioNode, t: number, sure: number, guc: number, ayar: GurultuAyari): number {
  const k = ctx.createBufferSource();
  k.buffer = gurultuTamponu(ctx);
  k.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = ayar.tur;
  f.frequency.setValueAtTime(ayar.frek, t);
  if (ayar.frekSon !== undefined) f.frequency.exponentialRampToValueAtTime(Math.max(20, ayar.frekSon), t + sure);
  f.Q.value = ayar.q ?? 0.7;
  const g = ctx.createGain();
  const saldiri = ayar.saldiri ?? 0.004;
  g.gain.setValueAtTime(SESSIZ, t);
  g.gain.linearRampToValueAtTime(guc, t + saldiri);
  g.gain.exponentialRampToValueAtTime(SESSIZ, t + sure);
  k.connect(f);
  f.connect(g);
  g.connect(hedef);
  k.start(t, (t * 0.37) % 0.5);
  k.stop(t + sure + 0.02);
  bitinceKes(k, f, g);
  return t + sure + 0.02;
}

/**
 * Perdesi kayan tek ton ("hı?", "vıı" gibi). `noktalar`: [başlangıçtan uzaklık sn, Hz] çiftleri.
 */
export function kaymaCal(
  ctx: BaseAudioContext,
  hedef: AudioNode,
  tur: OscillatorType,
  noktalar: readonly (readonly [number, number])[],
  t: number,
  sure: number,
  guc: number,
  saldiri = 0.01,
): number {
  const o = ctx.createOscillator();
  o.type = tur;
  const ilk = noktalar[0];
  o.frequency.setValueAtTime(ilk ? ilk[1] : 440, t);
  for (let i = 1; i < noktalar.length; i++) {
    const [dt, hz] = noktalar[i]!;
    o.frequency.exponentialRampToValueAtTime(Math.max(20, hz), t + dt);
  }
  const g = ctx.createGain();
  g.gain.setValueAtTime(SESSIZ, t);
  g.gain.linearRampToValueAtTime(guc, t + saldiri);
  g.gain.exponentialRampToValueAtTime(SESSIZ, t + sure);
  o.connect(g);
  g.connect(hedef);
  o.start(t);
  o.stop(t + sure + 0.02);
  bitinceKes(o, g);
  return t + sure + 0.02;
}
