// Ateş böceği parçacık havuzu (Ajan 26). Sabit kapasite, tipli diziler: çalışırken ayırma yok.
// Konum zamanın saf fonksiyonudur (doğuş parametrelerinden hesaplanır); tarif: sanat/EFEKT.md 4b.

/** Aynı anda en fazla parçacık (EFEKT.md bütçesi). */
export const PARCACIK_BUTCESI = 60;
/** Hareket azaltmada üst sınır (EFEKT.md). */
export const AZALTILMIS_UST_SINIR = 6;

/**
 * İstenen parçacık sayısını cihaza göre ayarlar: düşük güçte yarıya, hareket azaltmada %30
 * (en fazla 6), her durumda bütçeyle sınırlı.
 */
export function parcacikSayisi(temel: number, s: { dusukGuc?: boolean; hareketAzalt?: boolean } = {}): number {
  let n = Math.max(0, Math.round(temel));
  if (s.dusukGuc) n = Math.round(n / 2);
  if (s.hareketAzalt) n = Math.min(AZALTILMIS_UST_SINIR, Math.round(n * 0.3));
  return Math.min(PARCACIK_BUTCESI, n);
}

/** Tohumlu sözde rastgele (aynı seviye aynı desen). */
export function tohumluRastgele(tohum: number): () => number {
  let s = tohum >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Kutlama ateş böcekleri havuzu. */
export class ParcacikHavuzu {
  readonly kapasite: number;
  private readonly x0: Float32Array;
  private readonly y0: Float32Array;
  private readonly bas: Float64Array;
  private readonly omur: Float32Array;
  private readonly yukselme: Float32Array;
  private readonly salinim: Float32Array;
  private readonly faz: Float32Array;
  private readonly canli: Uint8Array;
  private sonraki = 0;

  constructor(kapasite = PARCACIK_BUTCESI) {
    this.kapasite = Math.min(PARCACIK_BUTCESI, Math.max(0, kapasite));
    const k = this.kapasite;
    this.x0 = new Float32Array(k);
    this.y0 = new Float32Array(k);
    this.bas = new Float64Array(k);
    this.omur = new Float32Array(k);
    this.yukselme = new Float32Array(k);
    this.salinim = new Float32Array(k);
    this.faz = new Float32Array(k);
    this.canli = new Uint8Array(k);
  }

  /** Bir parçacık doğurur; havuz doluysa en eskisinin yerine yazar (ayırma yok). */
  dogur(x: number, y: number, bas: number, kare: number, r: () => number): void {
    if (this.kapasite === 0) return;
    const i = this.sonraki;
    this.sonraki = (this.sonraki + 1) % this.kapasite;
    this.x0[i] = x;
    this.y0[i] = y;
    this.bas[i] = bas;
    this.omur[i] = 1400 + r() * 800;
    this.yukselme[i] = kare * (1.5 + r() * 1.5);
    this.salinim[i] = kare * 0.6 * (0.5 + r() * 0.5);
    this.faz[i] = r() * Math.PI * 2;
    this.canli[i] = 1;
  }

  /** `t` anında canlı parçacık sayısı (ölenleri işaretler). */
  guncelle(t: number): number {
    let n = 0;
    for (let i = 0; i < this.kapasite; i++) {
      if (!this.canli[i]) continue;
      if (t - this.bas[i]! >= this.omur[i]!) this.canli[i] = 0;
      else n++;
    }
    return n;
  }

  /** i. parçacığın `t` anındaki konumu ve parlaklığı; ölü ya da doğmamışsa null. */
  durum(i: number, t: number): { x: number; y: number; a: number } | null {
    if (!this.canli[i]) return null;
    const yas = t - this.bas[i]!;
    const omur = this.omur[i]!;
    if (yas < 0 || yas >= omur) return null;
    const p = yas / omur;
    const yuk = 1 - (1 - p) * (1 - p);
    const x = this.x0[i]! + Math.sin(this.faz[i]! + yas * 0.004) * this.salinim[i]!;
    const y = this.y0[i]! - this.yukselme[i]! * yuk;
    let a = yas < 120 ? yas / 120 : 0.8 + 0.2 * Math.sin(this.faz[i]! + yas * 0.008);
    if (omur - yas < 300) a *= (omur - yas) / 300;
    return { x, y, a };
  }

  /** Yuvarlak, iç içe saydam dairelerle çizer (blur yok). */
  ciz(ctx: CanvasRenderingContext2D, t: number, kare: number, cekirdek: string, hale: string): void {
    for (let i = 0; i < this.kapasite; i++) {
      const d = this.durum(i, t);
      if (!d) continue;
      ctx.globalAlpha = d.a * 0.45;
      ctx.fillStyle = hale;
      ctx.beginPath();
      ctx.arc(d.x, d.y, kare * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = d.a * 0.7;
      ctx.beginPath();
      ctx.arc(d.x, d.y, kare * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = d.a;
      ctx.fillStyle = cekirdek;
      ctx.beginPath();
      ctx.arc(d.x, d.y, kare * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
