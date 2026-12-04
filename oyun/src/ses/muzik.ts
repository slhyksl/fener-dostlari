/**
 * Dünya başına sakin ortam müziği çalar.
 *
 * Düşük CPU: 100 ms'de bir uyanan zamanlayıcı, yalnızca önümüzdeki ~0.4 sn'yi
 * Web Audio saatine göre planlar (ileriye bakan planlama). Notalar `plan.ts`
 * içindeki saf, tohumlu planlayıcıdan gelir. Her oturumun kendi kazancı ve
 * küçük bir yankısı (gecikme hattı) vardır; dünya değişince yumuşak geçiş yapılır.
 */
import type { SesMotoru } from './motor.ts';
import { midiHz } from './nota.ts';
import { olcuPlani, profilAl, vurusSuresi, type MuzikProfili, type NotaOlayi } from './plan.ts';
import { gurultuCal, kaymaCal, notaCal, pedCal } from './tini.ts';

/** Zamanlayıcı soyutlaması (testte sahtesi verilir). */
export interface Saat {
  her(ms: number, f: () => void): () => void;
  sonra(ms: number, f: () => void): void;
}

export const gercekSaat: Saat = {
  her(ms, f) {
    const k = setInterval(f, ms);
    return () => clearInterval(k);
  },
  sonra(ms, f) {
    setTimeout(f, ms);
  },
};

const UYANMA_MS = 100;
const ILERI_BAKIS = 0.4;
const GIRIS_SURESI = 2.0;
const CIKIS_SURESI = 1.2;

/** Kanal başına karışım düzeyleri (müzik arka planda kalmalı). */
const KARISIM = { ped: 0.1, melodi: 0.2, bas: 0.17, bocek: 0.22, vurmali: 1 } as const;

interface Oturum {
  profil: MuzikProfili;
  tohum: number;
  kazanc: GainNode;
  /** Melodi ve böceklerin girdiği yankı yolu. */
  yankiGirisi: GainNode;
  /** Oturum bitince bağlantısı kesilecek kalıcı düğümler. */
  dugumler: AudioNode[];
  olcuNo: number;
  sonrakiOlcu: number;
}

export class MuzikCalar {
  private readonly motor: SesMotoru;
  private readonly saat: Saat;
  private oturum: Oturum | null = null;
  /** İstenen dünya (bağlam henüz açılmadıysa ya da müzik kısıksa bekler). */
  private istek: { dunya: number; tohum: number } | null = null;
  private durdurZamanlayici: (() => void) | null = null;

  constructor(motor: SesMotoru, saat: Saat = gercekSaat) {
    this.motor = motor;
    this.saat = saat;
    motor.dinle((o) => {
      if (o === 'acildi' || o === 'gorundu' || o === 'duzey') this.uygula();
      else if (o === 'gizlendi') this.zamanlayiciDurdur();
    });
  }

  /** Çalan dünyanın numarası; yoksa null. */
  get calan(): number | null {
    return this.oturum?.profil.dunya ?? null;
  }

  /** Bir dünyanın müziğini başlatır; aynı dünya zaten çalıyorsa dokunmaz. */
  baslat(dunya: number, tohum?: number): void {
    const p = profilAl(dunya);
    this.istek = { dunya: p.dunya, tohum: (tohum ?? p.dunya * 7919) >>> 0 };
    this.uygula();
  }

  durdur(): void {
    this.istek = null;
    this.oturumuBitir();
    this.zamanlayiciDurdur();
  }

  /**
   * Seviye bitti: müzik kısa bir süre kabarır (≈ +3 dB), parlak bir tonik arpeji çalar,
   * sonra eski düzeyine döner. Toplam ≈ 2.4 sn (kutlama süresi).
   */
  yukselis(): void {
    const o = this.oturum;
    const ctx = this.motor.baglam;
    if (o === null || ctx === null) return;
    const t = ctx.currentTime;
    const g = o.kazanc.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(1, t);
    g.linearRampToValueAtTime(1.45, t + 0.5);
    g.setValueAtTime(1.45, t + 1.8);
    g.linearRampToValueAtTime(1, t + 2.6);
    const p = o.profil;
    const vs = Math.min(0.18, vurusSuresi(p) / 3);
    const basamaklar = [0, 2, 4, p.dizi.length];
    basamaklar.forEach((b, i) => {
      const yari = p.dizi[b % p.dizi.length]! + Math.floor(b / p.dizi.length) * 12;
      notaCal(ctx, o.yankiGirisi, p.melodi, midiHz(p.kok + yari), t + 0.1 + i * vs, vs * 2, 0.22);
    });
    pedCal(ctx, o.kazanc, p.ped, midiHz(p.kok - 12), t + 0.05, 1.6, 0.08);
    pedCal(ctx, o.kazanc, p.ped, midiHz(p.kok - 5), t + 0.05, 1.6, 0.06);
  }

  /** Planlayıcıyı bir adım ilerletir (zamanlayıcı çağırır; testte elle çağrılabilir). */
  ileriPlanla(): void {
    const o = this.oturum;
    const ctx = this.motor.baglam;
    if (o === null || ctx === null) return;
    const ufuk = ctx.currentTime + ILERI_BAKIS;
    // Uzun bir askıdan sonra geride kaldıysak geçmişi çalmaya çalışma.
    if (o.sonrakiOlcu < ctx.currentTime - 0.05) o.sonrakiOlcu = ctx.currentTime + 0.05;
    const vs = vurusSuresi(o.profil);
    let koruma = 0;
    while (o.sonrakiOlcu < ufuk && koruma++ < 4) {
      const t0 = o.sonrakiOlcu;
      for (const n of olcuPlani(o.profil, o.tohum, o.olcuNo)) this.notaCal(ctx, o, n, t0, vs);
      o.olcuNo++;
      o.sonrakiOlcu = t0 + o.profil.olcu * vs;
    }
  }

  private notaCal(ctx: AudioContext, o: Oturum, n: NotaOlayi, t0: number, vs: number): void {
    const p = o.profil;
    const t = t0 + n.vurus * vs;
    const sure = n.sure * vs;
    const hz = midiHz(n.midi);
    switch (n.kanal) {
      case 'ped':
        pedCal(ctx, o.kazanc, p.ped, hz, t, sure, n.guc * KARISIM.ped);
        break;
      case 'melodi':
        notaCal(ctx, o.yankiGirisi, p.melodi, hz, t, sure, n.guc * KARISIM.melodi);
        break;
      case 'bas':
        if (p.bas !== null) notaCal(ctx, o.kazanc, p.bas, hz, t, sure, n.guc * KARISIM.bas);
        break;
      case 'bocek':
        notaCal(ctx, o.yankiGirisi, 'cam', hz, t, sure, n.guc * KARISIM.bocek);
        break;
      case 'vurmali':
        this.vurmaliCal(ctx, o, n, t, sure);
        break;
    }
  }

  private vurmaliCal(ctx: AudioContext, o: Oturum, n: NotaOlayi, t: number, sure: number): void {
    const g = n.guc;
    switch (o.profil.vurmali) {
      case 'cirCir':
        // Uzak cırcır böceği: üç hızlı, ince cıvıltı.
        for (let i = 0; i < 3; i++) gurultuCal(ctx, o.kazanc, t + i * 0.05, 0.03, g * 0.5, { tur: 'bandpass', frek: 4600, q: 8 });
        break;
      case 'damla':
      case 'kristalDamla': {
        const f = midiHz(n.midi);
        kaymaCal(ctx, o.yankiGirisi, 'sine', [[0, f], [0.05, f * 1.5]], t, o.profil.vurmali === 'damla' ? 0.08 : 0.2, g * 0.6, 0.002);
        break;
      }
      case 'cingirak':
        gurultuCal(ctx, o.kazanc, t, 0.18, g, { tur: 'highpass', frek: 7000 });
        break;
      case 'ruzgar':
        gurultuCal(ctx, o.kazanc, t, sure, g * 0.6, { tur: 'bandpass', frek: 420, frekSon: 900, q: 0.9, saldiri: sure * 0.45 });
        break;
      case 'ahsap':
        notaCal(ctx, o.kazanc, 'marimba', midiHz(n.midi), t, 0.1, g * 0.8);
        break;
      case 'parilti':
        notaCal(ctx, o.yankiGirisi, 'cam', midiHz(n.midi), t, sure, g);
        break;
      case 'ayakUcu':
        break;
    }
  }

  /** İstek, düzey ve bağlam durumunu karşılaştırıp gerekeni yapar. */
  private uygula(): void {
    const ctx = this.motor.baglam;
    const kisik = this.motor.muzikDuzeyi() <= 0;
    if (this.istek === null || kisik) {
      // Müzik kapalıysa düğüm üretme: CPU harcama.
      if (kisik) {
        this.oturumuBitir();
        this.zamanlayiciDurdur();
      }
      return;
    }
    if (ctx === null) return; // ilk dokunuşta 'acildi' ile tekrar gelinir
    const ist = this.istek;
    if (this.oturum === null || this.oturum.profil.dunya !== ist.dunya || this.oturum.tohum !== ist.tohum) {
      this.oturumuBitir();
      this.oturum = this.oturumKur(ctx, ist.dunya, ist.tohum);
    }
    this.zamanlayiciBaslat();
  }

  private oturumKur(ctx: AudioContext, dunya: number, tohum: number): Oturum | null {
    const giris = this.motor.muzikGirisi;
    if (giris === null) return null;
    const profil = profilAl(dunya);
    const kazanc = ctx.createGain();
    const t = ctx.currentTime;
    kazanc.gain.setValueAtTime(0.0001, t);
    kazanc.gain.linearRampToValueAtTime(1, t + GIRIS_SURESI);
    kazanc.connect(giris);
    // Küçük yankı: kuru + gecikme hattı (geri beslemeli). Düğüm sayısı sabit: 4.
    const yankiGirisi = ctx.createGain();
    yankiGirisi.connect(kazanc);
    const gecikme = ctx.createDelay(1.5);
    gecikme.delayTime.value = Math.min(1.2, vurusSuresi(profil) * 0.75);
    const geriBesleme = ctx.createGain();
    geriBesleme.gain.value = profil.yanki;
    const islak = ctx.createGain();
    islak.gain.value = 0.5;
    yankiGirisi.connect(gecikme);
    gecikme.connect(geriBesleme);
    geriBesleme.connect(gecikme);
    gecikme.connect(islak);
    islak.connect(kazanc);
    return { profil, tohum, kazanc, yankiGirisi, dugumler: [kazanc, yankiGirisi, gecikme, geriBesleme, islak], olcuNo: 0, sonrakiOlcu: t + 0.1 };
  }

  private oturumuBitir(): void {
    const o = this.oturum;
    this.oturum = null;
    if (o === null) return;
    const ctx = this.motor.hamBaglam;
    if (ctx === null) return;
    const t = ctx.currentTime;
    try {
      o.kazanc.gain.cancelScheduledValues(t);
      o.kazanc.gain.setValueAtTime(o.kazanc.gain.value, t);
      o.kazanc.gain.linearRampToValueAtTime(0.0001, t + CIKIS_SURESI);
    } catch {
      /* yoksay */
    }
    // Yankı hattı kendi kendini besler; söndükten sonra bağlantıyı kes.
    this.saat.sonra((CIKIS_SURESI + 3) * 1000, () => {
      for (const d of o.dugumler) d.disconnect();
    });
  }

  private zamanlayiciBaslat(): void {
    if (this.durdurZamanlayici !== null || this.oturum === null) return;
    this.ileriPlanla();
    this.durdurZamanlayici = this.saat.her(UYANMA_MS, () => this.ileriPlanla());
  }

  private zamanlayiciDurdur(): void {
    this.durdurZamanlayici?.();
    this.durdurZamanlayici = null;
  }
}
