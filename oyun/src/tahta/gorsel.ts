// SVG görsel önbelleği (Ajan 13). Her SVG dizesi bir kez Image olarak çözülür, sonra her
// boyut için bir kez tuvale (OffscreenCanvas/canvas) rasterleştirilir. Karelerde SVG ayrıştırma yok.

type Raster = HTMLCanvasElement | OffscreenCanvas;

interface Kayit {
  img: HTMLImageElement;
  hazir: boolean;
  hata: boolean;
}

/** SVG dizesinden görsel üreten ve boyut başına rasterleştirip saklayan önbellek. */
export class GorselOnbellek {
  private readonly kayitlar = new Map<string, Kayit>();
  private readonly rasterler = new Map<string, Raster>();
  private readonly hazirOlunca: () => void;

  /** `hazirOlunca`: bir görsel yüklenince çağrılır (tahta yeniden çizilir). */
  constructor(hazirOlunca: () => void) {
    this.hazirOlunca = hazirOlunca;
  }

  /** Anahtarlı SVG'yi yüklemeye başlar (zaten varsa bir şey yapmaz). `svg` yalnızca ilk kez üretilir. */
  yukle(anahtar: string, svg: () => string): void {
    if (this.kayitlar.has(anahtar)) return;
    const img = new Image();
    const k: Kayit = { img, hazir: false, hata: false };
    this.kayitlar.set(anahtar, k);
    img.onload = () => {
      k.hazir = true;
      this.hazirOlunca();
    };
    img.onerror = () => {
      k.hata = true;
    };
    img.decoding = 'async';
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg());
  }

  /**
   * Görselin `px × px` (cihaz pikseli) rasterini verir; görsel henüz hazır değilse null.
   * `svg` verilirse ve kayıt yoksa yüklemeyi başlatır.
   */
  raster(anahtar: string, px: number, svg?: () => string): Raster | null {
    const boyut = Math.max(1, Math.round(px));
    const rk = `${anahtar}@${boyut}`;
    const var_ = this.rasterler.get(rk);
    if (var_) return var_;
    let k = this.kayitlar.get(anahtar);
    if (!k && svg) {
      this.yukle(anahtar, svg);
      k = this.kayitlar.get(anahtar);
    }
    if (!k || !k.hazir) return null;
    const c = tuvalOlustur(boyut, boyut);
    const ctx = c.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(k.img, 0, 0, boyut, boyut);
    this.rasterler.set(rk, c);
    return c;
  }

  /** Boyut değişince rasterleri bırakır (görseller kalır). */
  rasterleriBosalt(): void {
    this.rasterler.clear();
  }
}

/** Ekran dışı tuval (destekleniyorsa OffscreenCanvas). */
export function tuvalOlustur(g: number, y: number): Raster {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(g, y);
  const c = document.createElement('canvas');
  c.width = g;
  c.height = y;
  return c;
}
