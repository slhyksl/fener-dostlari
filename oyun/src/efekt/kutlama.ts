// Kutlama (Ajan 26): son fener konunca orman dalgası, ateş böcekleri havalanır, dostlar sırayla
// zıplar; ~2,4 sn sonra sonuç. Zaman çizelgesi tasarim/kurallar.md bölüm 7 (tek doğru kaynak);
// görünüş sanat/EFEKT.md bölüm 4b ve 5. 0,8 sn'den sonra dokunuşla atlanabilir.

import { CizimDongusu, tarayiciZamanlayici, type KareZamanlayici } from '../tahta/dongu.ts';
import { dprSinirla } from '../tahta/olcek.ts';
import { ParcacikHavuzu, parcacikSayisi, tohumluRastgele } from './parcacik.ts';

/** Kutlamanın toplam süresi (ms). */
export const KUTLAMA_MS = 2400;
/** Bu süreden sonra dokunuşla atlanabilir (ms). */
export const ATLANABILIR_MS = 800;

export interface KutlamaPlani {
  dalga: number;
  /** Ateş böceklerinin doğuş zamanları (ms, kutlama başından). */
  bocekler: number[];
  /** Dost başına zıplama zamanı (ms), sırayla. */
  ziplamalar: number[];
  bitis: number;
}

/**
 * Saf zaman çizelgesi. Dalga 0'da; ateş böcekleri 400–1000 ms arasında doğar (1400–2200 ms
 * ömürle 1800 ms civarında havada); dostlar 600–1600 ms arasında sırayla zıplar.
 */
export function kutlamaPlani(dostSayisi: number, bocekSayisi: number): KutlamaPlani {
  const bocekler: number[] = [];
  for (let i = 0; i < bocekSayisi; i++) bocekler.push(Math.round(400 + (600 * i) / Math.max(1, bocekSayisi)));
  const ziplamalar: number[] = [];
  const aralik = dostSayisi > 1 ? Math.min(160, 600 / (dostSayisi - 1)) : 0;
  for (let i = 0; i < dostSayisi; i++) ziplamalar.push(Math.round(600 + i * aralik));
  return { dalga: 0, bocekler, ziplamalar, bitis: KUTLAMA_MS };
}

/** Kutlamanın tahtadan istediği yetenekler (TahtaGorunumu bunları sağlar). */
export interface KutlamaTahtasi {
  dalgaBaslat(merkez: number, bas?: number): void;
  ziplat(hucre: number, bas?: number): void;
  parcaHucreleri(): number[];
  hucreMerkezi(hucre: number): { x: number; y: number; kare: number };
  readonly model: { n: number; tur: Int8Array };
}

export interface KutlamaSecenekleri {
  tahta: KutlamaTahtasi;
  /** Tahta kabının ekrandaki konumu (parçacık katmanı tam ekrandır). */
  tahtaKutusu: () => { left: number; top: number };
  sonHucre: number;
  renk: { cekirdek: string; hale: string };
  hareketAzalt: boolean;
  dusukGuc: boolean;
  tohum?: number;
  bitti: () => void;
  kareZamanlayici?: KareZamanlayici;
  saat?: () => number;
}

/** Bir kutlamayı yürütür. `atla()` 0,8 sn'den sonra hemen bitirir. */
export class Kutlama {
  private readonly s: KutlamaSecenekleri;
  private readonly havuz: ParcacikHavuzu;
  private readonly plan: KutlamaPlani;
  private readonly tuval: HTMLCanvasElement | null;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly dongu: CizimDongusu;
  private readonly saat: () => number;
  private readonly r: () => number;
  private bas = 0;
  private dogan = 0;
  private bitti = false;
  private dpr = 1;
  private kare = 40;

  constructor(s: KutlamaSecenekleri) {
    this.s = s;
    this.saat = s.saat ?? (() => performance.now());
    this.r = tohumluRastgele(s.tohum ?? 7);
    const bocek = parcacikSayisi(36, { dusukGuc: s.dusukGuc, hareketAzalt: s.hareketAzalt });
    this.havuz = new ParcacikHavuzu(bocek);
    const dostlar = s.tahta.parcaHucreleri();
    this.plan = kutlamaPlani(dostlar.length, bocek);
    if (typeof document !== 'undefined') {
      this.tuval = document.createElement('canvas');
      this.tuval.className = 'kutlama-tuval';
      this.tuval.setAttribute('aria-hidden', 'true');
      this.tuval.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:5;';
      this.ctx = this.tuval.getContext('2d');
    } else {
      this.tuval = null;
      this.ctx = null;
    }
    this.dongu = new CizimDongusu(() => this.kareCiz(this.saat()), s.kareZamanlayici ?? tarayiciZamanlayici());
  }

  /** Kutlamayı başlatır. */
  baslat(): void {
    this.bas = this.saat();
    const { tahta } = this.s;
    tahta.dalgaBaslat(this.s.sonHucre, this.bas);
    const dostlar = this.sirala(tahta.parcaHucreleri());
    dostlar.forEach((h, i) => tahta.ziplat(h, this.bas + this.plan.ziplamalar[i]!));
    if (this.tuval) {
      this.dpr = dprSinirla(window.devicePixelRatio);
      this.tuval.width = Math.round(window.innerWidth * this.dpr);
      this.tuval.height = Math.round(window.innerHeight * this.dpr);
      document.body.appendChild(this.tuval);
    }
    this.dongu.uyandir();
  }

  /** Dokunuşla atlama: 0,8 sn geçtiyse hemen biter; true döner. */
  atla(): boolean {
    if (this.bitti) return false;
    if (this.saat() - this.bas < ATLANABILIR_MS) return false;
    this.bitir();
    return true;
  }

  /** Kutlamayı sonuç çağırmadan durdurur (ekran kapanırken). */
  durdur(): void {
    if (this.bitti) return;
    this.bitti = true;
    this.dongu.yokEt();
    this.tuval?.remove();
  }

  /** Kutlama sürüyor mu. */
  get suruyor(): boolean {
    return !this.bitti;
  }

  private sirala(hucreler: number[]): number[] {
    // Son fenerden uzaklığa göre: sevinç dalga gibi yayılır.
    const m = this.s.tahta.hucreMerkezi(Math.max(0, this.s.sonHucre));
    return [...hucreler].sort((a, b) => {
      const ma = this.s.tahta.hucreMerkezi(a);
      const mb = this.s.tahta.hucreMerkezi(b);
      return Math.hypot(ma.x - m.x, ma.y - m.y) - Math.hypot(mb.x - m.x, mb.y - m.y);
    });
  }

  private bitir(): void {
    if (this.bitti) return;
    this.bitti = true;
    this.dongu.yokEt();
    this.tuval?.remove();
    this.s.bitti();
  }

  private kareCiz(t: number): boolean {
    if (this.bitti) return false;
    const gecen = t - this.bas;
    const kutu = this.s.tahtaKutusu();
    // Zamanı gelen ateş böceklerini aydınlanabilir karelerden doğur.
    while (this.dogan < this.plan.bocekler.length && this.plan.bocekler[this.dogan]! <= gecen) {
      const h = this.rastgeleKare();
      const m = this.s.tahta.hucreMerkezi(h);
      this.kare = m.kare;
      this.havuz.dogur(kutu.left + m.x + (this.r() - 0.5) * m.kare * 0.6, kutu.top + m.y, this.bas + this.plan.bocekler[this.dogan]!, m.kare, this.r);
      this.dogan++;
    }
    this.havuz.guncelle(t);
    if (this.ctx && this.tuval) {
      const c = this.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.tuval.width, this.tuval.height);
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.globalCompositeOperation = 'lighter';
      this.havuz.ciz(c, t, this.kare, this.s.renk.cekirdek, this.s.renk.hale);
      c.globalCompositeOperation = 'source-over';
    }
    if (gecen >= this.plan.bitis) {
      this.bitir();
      return false;
    }
    return true;
  }

  private rastgeleKare(): number {
    const { n, tur } = this.s.tahta.model;
    for (let deneme = 0; deneme < 8; deneme++) {
      const h = Math.floor(this.r() * n);
      if (tur[h] === 0) return h;
    }
    return Math.floor(this.r() * n);
  }
}
