// Tahta görünümü (Ajan 13): tek <canvas>, Canvas 2D çizim, ışık akışı, dokunma girişi.
// Oturumun durumunu yalnızca okur; giriş olaylarını oturuma iletir (oyun/MIMARI.md).
// Çizim döngüsü yalnızca animasyon varken döner; durağan tahtada kare istenmez.

import { isikYollari } from '../../../bulmaca/isik.ts';
import { seviyeAyristir as modelAyristir, type Seviye, type Tahta as TahtaModeli } from '../../../bulmaca/model.ts';
import { OTURMA_MS, type Gorunurluk, type Oturum, type OyunOlayi, type Parca } from '../oynanis/index.ts';
import { DOST_LISTESI, dostSvg, type Ifade } from '../sanat/dostlar.ts';
import { karoSvg, parcaRozetiSvg, sayiliKutukSvg, type KaroEk, type KaroTuru, type SayiDurumu } from '../sanat/ortam.ts';
import { ORTAK, dunyaPaleti, type DunyaPaleti } from '../sanat/palet.ts';
import { t as metin } from '../dil/dil.ts';
import { cakismaCiftleri, gorunurlukOlustur } from './cakisma.ts';
import { CizimDongusu, tarayiciZamanlayici, type KareZamanlayici } from './dongu.ts';
import { DokunusYoneticisi } from './dokunus.ts';
import { konmaSesleri, type SesCalici } from './ses.ts';
import { GorselOnbellek, tuvalOlustur } from './gorsel.ts';
import { birikimParlakligi, IsikDurumu, type IsikCiktisi } from './isikDurumu.ts';
import { dprSinirla, hucreKosesi, hucreMerkezi, noktadanHucre, tahtaOlcegi, type Olcek } from './olcek.ts';
import {
  belirmeOlcegi,
  BELIRME_MS,
  CAKISMA_TITREME_MS,
  GERI_SEKME_MS,
  kirp01,
  SASKIN_MS,
  SEVINC_MS,
  TITREME_MS,
  ziplamaYuksekligi,
} from './zamanlama.ts';

/** Tahtaya verilecek seviye verisi (SEMA.md). */
export type TahtaSeviyesi = Pick<Seviye, 'id' | 'g' | 'y' | 'tahta' | 'cozum' | 'mumlar' | 'renkli' | 'verilen'>;

export interface TahtaSecenekleri {
  /** Dünya numarası (palet, karo malzemesi, dost ailesi). */
  dunya: number;
  /** Hareket azaltma (sistem tercihi + oyun ayarı). Her olayda yeniden sorulur. */
  hareketAzalt?: () => boolean;
  /** Hücredeki parçayı taşıyan dostun kimliği. */
  dostSec?: (hucre: number) => string;
  /** Ses çalıcı (`oyun/src/ses` `oynat`); verilmezse tahta sessizdir. */
  ses?: SesCalici;
  /** Oyuncu tahtaya dokundu (öğretici işareti gizlemek için). */
  dokunuldu?: (hucre: number) => void;
  /** Testte sahte kare zamanlayıcısı. */
  kareZamanlayici?: KareZamanlayici;
}

/** İpucu vurgusunun biçimi (bulmaca/ipucu `tur` alanının çizilen kısmı). */
export type IpucuVurgusu = 'koy' | 'yaprak' | 'yanlis';

const AILELER = ['bocek', 'gol', 'kus', 'magara', 'kar', 'otlak', 'kemirgen', 'kutup'];
const BOS = -Infinity;

interface Sekme {
  hucre: number;
  parca: Parca;
  bas: number;
}
interface Kaldirma {
  hucre: number;
  parca: Parca;
  bas: number;
}

/** Dünyanın dost ailesinden hücreye göre değişen (ama sabit) bir dost seçer. */
export function varsayilanDost(dunya: number, hucre: number): string {
  const aile = AILELER[(dunya - 1 + 8) % 8]!;
  const liste = DOST_LISTESI.filter((d) => d.aile === aile);
  if (liste.length === 0) return 'bocek-1';
  return liste[(hucre * 5 + 1) % liste.length]!.id;
}

/** Hücre karakterinden karo türü ve eki. */
function karoBilgisi(ch: string): { tur: KaroTuru; ek?: KaroEk; aydinlanabilir: boolean } {
  if (ch === '.') return { tur: 'karanlik', aydinlanabilir: true };
  if (ch === '#') return { tur: 'engel', aydinlanabilir: false };
  if (ch >= '0' && ch <= '4') return { tur: 'sayili', ek: { n: ch.charCodeAt(0) - 48 }, aydinlanabilir: false };
  if (ch === '~') return { tur: 'su', ek: { aydinlik: false }, aydinlanabilir: true };
  if (ch === 'o') return { tur: 'baykus', ek: { aydinlik: false }, aydinlanabilir: true };
  if (ch === '/' || ch === '\\') return { tur: 'ayna', ek: { yon: ch }, aydinlanabilir: false };
  if (ch === '>' || ch === '<' || ch === '^' || ch === 'v') return { tur: 'cit', ek: { yon: ch }, aydinlanabilir: false };
  if (ch >= 'a' && ch <= 'h') return { tur: 'kovuk', ek: { harf: ch }, aydinlanabilir: false };
  if (ch === 'A' || ch === 'B') return { tur: 'cicek', ek: { renk: ch, aydinlik: false }, aydinlanabilir: true };
  return { tur: 'karanlik', aydinlanabilir: true };
}

/** Oyun tahtası. `yokEt()` ile kaldırılır. */
export class TahtaGorunumu {
  readonly model: TahtaModeli;
  readonly tuval: HTMLCanvasElement;
  private readonly kap: HTMLElement;
  private readonly oturum: Oturum;
  private readonly s: TahtaSecenekleri;
  private readonly pl: DunyaPaleti;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly gorseller: GorselOnbellek;
  private readonly isik: IsikDurumu;
  private readonly cikti: IsikCiktisi;
  private readonly dongu: CizimDongusu;
  private readonly dokunus: DokunusYoneticisi;
  private readonly gozlemci: ResizeObserver | null = null;
  private readonly abonelikBitir: () => void;
  private readonly hucreler: readonly string[];
  private readonly verilenler: (Parca | null)[];
  private readonly gorunurluk: Gorunurluk;

  private olcek: Olcek;
  private dpr = 1;
  /** Işık kaynağı olarak tahtada duran parça (her hücre için). */
  private kaynakTur: (Parca | null)[];
  private belirme: Float64Array;
  private sevinc: Float64Array;
  private saskin: Float64Array;
  private titreme: Float64Array;
  private yaprakBas: Float64Array;
  private sekme: Sekme | null = null;
  private kaldirmalar: Kaldirma[] = [];
  private ipucu: { ana: number[]; ikincil: number[]; tur: IpucuVurgusu; bas: number } | null = null;
  private dalga: { merkez: number; bas: number } | null = null;
  private cakismalar: [number, number][] = [];
  private cakismaBas = BOS;
  private basili = -1;
  private odak = -1;
  private klavyeKullanildi = false;
  private haleRaster: { px: number; c: HTMLCanvasElement | OffscreenCanvas } | null = null;
  private bitti = false;
  private sessizDerinlik = 0;
  /** Son konan parçanın hücresi (kutlama dalgası buradan başlar). */
  sonKonan = -1;

  constructor(kap: HTMLElement, veri: TahtaSeviyesi, oturum: Oturum, s: TahtaSecenekleri) {
    this.kap = kap;
    this.oturum = oturum;
    this.s = s;
    this.pl = dunyaPaleti(s.dunya);
    this.model = modelAyristir(veri);
    this.gorunurluk = gorunurlukOlustur(this.model);
    const n = this.model.n;
    this.hucreler = veri.tahta.join('').split('');
    this.verilenler = new Array<Parca | null>(n).fill(null);
    for (const v of this.model.verilen ?? []) this.verilenler[v.hucre] = v.tur;
    this.kaynakTur = new Array<Parca | null>(n).fill(null);
    this.belirme = new Float64Array(n).fill(BOS);
    this.sevinc = new Float64Array(n).fill(BOS);
    this.saskin = new Float64Array(n).fill(BOS);
    this.titreme = new Float64Array(n).fill(BOS);
    this.yaprakBas = new Float64Array(n).fill(BOS);
    this.isik = new IsikDurumu(n);
    this.cikti = this.isik.ciktiOlustur();

    this.tuval = document.createElement('canvas');
    this.tuval.className = 'tahta-tuval';
    this.tuval.tabIndex = 0;
    this.tuval.setAttribute('role', 'application');
    this.tuval.setAttribute('aria-label', metin('tahta.etiket', { g: veri.g, y: veri.y }));
    this.tuval.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;outline:none;';
    kap.appendChild(this.tuval);
    const ctx = this.tuval.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D desteklenmiyor');
    this.ctx = ctx;

    // Tek saat: olay zamanları da çizim de performance.now() ile (rAF damgası kare başını verir, karışmasın).
    this.dongu = new CizimDongusu(() => this.ciz(this.simdi()), s.kareZamanlayici ?? tarayiciZamanlayici());
    this.gorseller = new GorselOnbellek(() => this.dongu.uyandir());
    this.olcek = tahtaOlcegi(1, 1, veri.g, veri.y);

    this.dokunus = new DokunusYoneticisi(
      oturum,
      { kur: (f, ms) => window.setTimeout(f, ms), iptal: (k) => window.clearTimeout(k) },
      {
        donguluMu: () => oturum.seviye.dongu.length > 1,
        oturmaMs: OTURMA_MS,
        izinli: (h) => this.verilenler[h] == null,
        engellendi: (h) => {
          this.titret(h);
          this.cal('konamaz');
        },
        basildi: (h) => {
          this.basili = h;
          this.klavyeKullanildi = false;
          this.s.dokunuldu?.(h);
          this.dongu.uyandir();
        },
        birakildi: () => {
          this.basili = -1;
          this.dongu.uyandir();
        },
      },
    );
    this.girisBagla();
    this.abonelikBitir = oturum.abone((o) => this.olay(o));

    if (typeof ResizeObserver !== 'undefined') {
      this.gozlemci = new ResizeObserver(() => this.boyutla());
      this.gozlemci.observe(kap);
    }
    this.boyutla();
    this.gorselleriHazirla();
    // Verilen parçaların ve kayıttan gelen parçaların ışığı açılışta yumuşakça yanar.
    this.esitle(this.simdi());
  }

  // ------------------------------------------------------------------ dışa açık

  /** Kabın boyutu değişti: ölçeği yeniden hesaplar. */
  boyutla(): void {
    const g = this.kap.clientWidth || 1;
    const y = this.kap.clientHeight || 1;
    const dpr = dprSinirla(typeof window !== 'undefined' ? window.devicePixelRatio : 1);
    this.olcek = tahtaOlcegi(g, y, this.model.g, this.model.y);
    if (dpr !== this.dpr || this.tuval.width !== Math.round(g * dpr) || this.tuval.height !== Math.round(y * dpr)) {
      this.dpr = dpr;
      this.tuval.width = Math.round(g * dpr);
      this.tuval.height = Math.round(y * dpr);
      this.gorseller.rasterleriBosalt();
      this.haleRaster = null;
    }
    this.dongu.uyandir();
  }

  /** Hücrenin merkezi, tahta kabına göre (CSS px). */
  hucreMerkezi(hucre: number): { x: number; y: number; kare: number } {
    const m = hucreMerkezi(this.olcek, hucre);
    return { ...m, kare: this.olcek.kare };
  }

  /** Verilen (sabit) parça var mı. */
  verilenMi(hucre: number): boolean {
    return this.verilenler[hucre] != null;
  }

  /** Tahtada görünen parça (verilen dahil). */
  parca(hucre: number): Parca | null {
    return this.verilenler[hucre] ?? this.oturum.parca(hucre);
  }

  /** Görünen parçaların hücreleri. */
  parcaHucreleri(): number[] {
    const l: number[] = [];
    for (let i = 0; i < this.model.n; i++) if (this.parca(i) !== null) l.push(i);
    return l;
  }

  /** Bir parçanın aydınlattığı hücreler (öğretici ipucunu yönlendirmek için). */
  aydinlatilanlar(hucre: number, parca: Parca): Iterable<number> {
    return this.gorunurluk(hucre, parca);
  }

  /**
   * İpucu vurgusu: `ana` hücreler nazikçe parlar (koy: fener halesi, yaprak: soluk yaprak önerisi,
   * yanlis: mercan kesikli halka); `ikincil` (gerekçenin dayandığı kütük/hücreler) ince halkayla.
   * Oyuncu bir hamle yapınca ya da `ipucuGizle()` ile söner. Nabız 2,4 sn sürer, sonra durağan kalır.
   */
  ipucuGoster(ana: readonly number[], ikincil: readonly number[] = [], tur: IpucuVurgusu = 'koy'): void {
    this.ipucu = { ana: [...ana], ikincil: [...ikincil], tur, bas: this.simdi() };
    this.dongu.uyandir();
  }

  /** İpucu vurgusunu kaldırır. */
  ipucuGizle(): void {
    if (!this.ipucu) return;
    this.ipucu = null;
    this.dongu.uyandir();
  }

  /** Kutlama: bütün orman `merkez`den dışa doğru aydınlanır. */
  dalgaBaslat(merkez: number, bas = this.simdi()): void {
    this.dalga = { merkez: merkez < 0 ? Math.floor(this.model.n / 2) : merkez, bas };
    this.dongu.uyandir();
  }

  /** Hücredeki dostu `bas` anında zıplatır (hareket azaltmada yalnızca parlar). */
  ziplat(hucre: number, bas = this.simdi()): void {
    this.sevinc[hucre] = bas;
    this.dongu.uyandir();
  }

  /**
   * `f` çalışırken oturum olaylarının seslerini susturur (geri al / ileri al: arayüz kendi `geriAl`
   * sesini çalar, çift ses olmasın). Görsel animasyonlar sürer.
   */
  sessizce<T>(f: () => T): T {
    this.sessizDerinlik++;
    try {
      return f();
    } finally {
      this.sessizDerinlik--;
    }
  }

  private cal(ad: Parameters<SesCalici>[0], secenek?: Parameters<SesCalici>[1]): void {
    if (this.sessizDerinlik > 0 || !this.s.ses) return;
    try {
      this.s.ses(ad, secenek);
    } catch {
      /* ses oyunu durdurmaz */
    }
  }

  /** Şu an (oturmuş parçalarca) aydınlatılan hücreler; `haric` hücresinin parçası sayılmaz. */
  private aydinlikKume(haric: number): Set<number> {
    const l = new Set<number>();
    for (let h = 0; h < this.model.n; h++) {
      const p = this.kaynakTur[h];
      if (p == null || h === haric) continue;
      for (const x of this.gorunurluk(h, p)) l.add(x);
    }
    return l;
  }

  /** Bir kare çizilmesini ister (dışarıdan durum değiştiğinde). */
  uyandir(): void {
    this.dongu.uyandir();
  }

  /** Bekleyen oturmayı hemen yapar (ekrandan çıkarken). */
  oturmayiTamamla(): void {
    this.dokunus.simdiOturt();
  }

  /** Test ve ölçüm: döngünün istediği kare sayısı ve döngü durumu. */
  get donguBilgisi(): { istenenKare: number; donuyor: boolean } {
    return { istenenKare: this.dongu.istenenKare, donuyor: this.dongu.donuyor };
  }

  yokEt(): void {
    this.bitti = true;
    this.abonelikBitir();
    this.dokunus.yokEt();
    this.dongu.yokEt();
    this.gozlemci?.disconnect();
    this.tuval.remove();
  }

  // ------------------------------------------------------------------ olaylar

  private simdi(): number {
    return performance.now();
  }

  private azalt(): boolean {
    return this.s.hareketAzalt?.() ?? false;
  }

  private olay(o: OyunOlayi): void {
    if (this.bitti) return;
    const t = this.simdi();
    switch (o.tur) {
      case 'kondu':
        this.ipucu = null;
        this.belirme[o.hucre] = t;
        this.sonKonan = o.hucre;
        if (this.sessizDerinlik === 0 && this.s.ses) {
          const once = this.aydinlikKume(o.hucre);
          for (const i of konmaSesleri(isikYollari(this.model, o.hucre, o.parca), once, this.azalt())) this.cal(i.ad, i.secenek);
        }
        this.esitle(t);
        {
          const son = this.isik.akisBitisi(o.hucre);
          this.sevinc[o.hucre] = (son ?? t) + 60;
        }
        break;
      case 'kaldirildi':
        this.ipucu = null;
        this.kaldirmalar.push({ hucre: o.hucre, parca: o.parca, bas: t });
        this.cal('fenerKalkti');
        this.esitle(t);
        break;
      case 'bekliyor':
        this.belirme[o.hucre] = t;
        this.esitle(t);
        break;
      case 'yanlis':
        this.sekme = { hucre: o.hucre, parca: o.parca, bas: t };
        this.saskin[o.hucre] = t;
        this.titreme[o.hucre] = t;
        this.cal('yanlis');
        break;
      case 'konamaz':
        this.titret(o.hucre);
        this.cal('konamaz');
        break;
      case 'yaprak':
        if (this.ipucu && (this.ipucu.tur !== 'yaprak' || this.ipucu.ana.every((h) => h === o.hucre || this.oturum.yaprak(h)))) this.ipucu = null;
        this.yaprakBas[o.hucre] = o.var ? t : BOS;
        this.cal('yaprak', { adim: o.var ? 1 : 0 });
        break;
      case 'degisti':
        this.esitle(t);
        break;
      default:
        break;
    }
    this.dongu.uyandir();
  }

  private titret(h: number): void {
    this.titreme[h] = this.simdi();
    this.dongu.uyandir();
  }

  /** Işık kaynakları tahtadaki (oturmuş) parçalarla eşitlenir; çakışmalar yeniden hesaplanır. */
  private esitle(t: number): void {
    const aninda = this.azalt();
    const bekleyen = this.oturum.bekleyenHucre;
    const yerlesik: (Parca | null)[] = new Array<Parca | null>(this.model.n);
    for (let h = 0; h < this.model.n; h++) {
      const p = this.verilenler[h] ?? (h === bekleyen ? null : this.oturum.parca(h));
      yerlesik[h] = p;
      if (p === this.kaynakTur[h]) continue;
      if (this.kaynakTur[h] !== null) this.isik.cikar(h, t, aninda);
      if (p !== null) this.isik.ekle(h, isikYollari(this.model, h, p), t, aninda);
      this.kaynakTur[h] = p;
    }
    if (this.oturum.cozuldu || this.oturum.yildiz !== null) this.ipucu = null;
    const yeni = cakismaCiftleri(this.gorunurluk, yerlesik);
    const anahtar = (l: [number, number][]) => l.map((c) => c.join('-')).join(',');
    if (anahtar(yeni) !== anahtar(this.cakismalar)) {
      this.cakismalar = yeni;
      this.cakismaBas = yeni.length ? t : BOS;
      for (const [a, b] of yeni) {
        this.saskin[a] = t;
        this.saskin[b] = t;
      }
    }
  }

  // ------------------------------------------------------------------ giriş

  private girisBagla(): void {
    const c = this.tuval;
    const konum = (e: PointerEvent): number => {
      const r = c.getBoundingClientRect();
      return noktadanHucre(this.olcek, e.clientX - r.left, e.clientY - r.top);
    };
    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const h = konum(e);
      if (h < 0) return;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {
        /* bazı tarayıcılar sentetik olayda izin vermez */
      }
      this.dokunus.bas(h, e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      this.dokunus.kay(konum(e), e.pointerId);
    });
    c.addEventListener('pointerup', (e) => this.dokunus.birak(e.pointerId));
    c.addEventListener('pointercancel', () => this.dokunus.iptal());
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('keydown', (e) => this.tus(e));
    c.addEventListener('focus', () => {
      if (this.odak < 0) this.odak = 0;
      this.dongu.uyandir();
    });
    c.addEventListener('blur', () => this.dongu.uyandir());
  }

  /** Klavye: oklar odağı taşır, Enter/Boşluk dokunur, Shift+Enter ya da Y yaprak koyar. */
  private tus(e: KeyboardEvent): void {
    const { g, y } = this.model;
    let r = (Math.max(0, this.odak) / g) | 0;
    let k = Math.max(0, this.odak) % g;
    let islendi = true;
    if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
    else if (e.key === 'ArrowDown') r = Math.min(y - 1, r + 1);
    else if (e.key === 'ArrowLeft') k = Math.max(0, k - 1);
    else if (e.key === 'ArrowRight') k = Math.min(g - 1, k + 1);
    else if ((e.key === 'Enter' && e.shiftKey) || e.key === 'y' || e.key === 'Y') {
      const h = r * g + k;
      if (this.verilenler[h] == null) this.oturum.uzunBas(h);
      else this.titret(h);
    } else if (e.key === 'Enter' || e.key === ' ') {
      const h = r * g + k;
      this.s.dokunuldu?.(h);
      if (this.verilenler[h] != null) this.titret(h);
      else {
        this.oturum.dokun(h);
        if (this.oturum.seviye.dongu.length > 1) {
          // Klavyede oturma: aynı zamanlama, dokunuş yöneticisi üzerinden değil, doğrudan.
          window.setTimeout(() => this.oturum.oturt(), OTURMA_MS);
        }
      }
    } else islendi = false;
    if (!islendi) return;
    e.preventDefault();
    this.klavyeKullanildi = true;
    this.odak = r * g + k;
    this.dongu.uyandir();
  }

  // ------------------------------------------------------------------ görseller

  private gorselleriHazirla(): void {
    const d = this.s.dunya;
    for (const ch of new Set(this.hucreler)) {
      const b = karoBilgisi(ch);
      this.gorseller.yukle(this.karoAnahtar(b.tur, b.ek), () => karoSvg(b.tur, d, b.ek));
    }
    this.gorseller.yukle(this.karoAnahtar('aydinlik'), () => karoSvg('aydinlik', d));
    this.gorseller.yukle(this.karoAnahtar('not'), () => karoSvg('not', d));
  }

  private karoAnahtar(tur: KaroTuru, ek?: KaroEk): string {
    return `karo|${tur}|${ek ? JSON.stringify(ek) : ''}`;
  }

  private karo(tur: KaroTuru, ek: KaroEk | undefined, px: number) {
    const d = this.s.dunya;
    return this.gorseller.raster(this.karoAnahtar(tur, ek), px, () => karoSvg(tur, d, ek));
  }

  private sayiKaro(n: number, durum: SayiDurumu, px: number) {
    const d = this.s.dunya;
    return this.gorseller.raster(`sayi|${n}|${durum}`, px, () => sayiliKutukSvg(n, d, durum));
  }

  private dost(hucre: number, parca: Parca, ifade: Ifade, px: number) {
    const id = this.s.dostSec?.(hucre) ?? varsayilanDost(this.s.dunya, hucre);
    const renk = parca === 'fenerA' ? 'A' : parca === 'fenerB' ? 'B' : undefined;
    return this.gorseller.raster(`dost|${id}|${ifade}|${renk ?? ''}`, px, () => dostSvg(id, ifade, renk));
  }

  /** Fener halesi: kare boyunun ~1,4 katı çapında yumuşak kehribar (bir kez rasterleştirilir). */
  private hale(px: number): HTMLCanvasElement | OffscreenCanvas | null {
    const boyut = Math.max(2, Math.round(px));
    if (this.haleRaster?.px === boyut) return this.haleRaster.c;
    const c = tuvalOlustur(boyut, boyut);
    const x = c.getContext('2d') as CanvasRenderingContext2D | null;
    if (!x) return null;
    const r = boyut / 2;
    const gr = x.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, ORTAK.fenerCekirdek);
    gr.addColorStop(0.35, ORTAK.fenerHale);
    gr.addColorStop(1, 'rgba(255,182,72,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, boyut, boyut);
    this.haleRaster = { px: boyut, c };
    return c;
  }

  // ------------------------------------------------------------------ çizim

  /** Bir kare çizer; animasyon sürüyorsa true döner. */
  private ciz(t: number): boolean {
    const ctx = this.ctx;
    const o = this.olcek;
    const dpr = this.dpr;
    const azalt = this.azalt();
    const kpx = o.kare * dpr;
    let suruyor = false;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.tuval.width, this.tuval.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Zemin
    ctx.fillStyle = this.pl.zemin;
    yuvarlakDortgen(ctx, o.x - o.bosluk * 2, o.y - o.bosluk * 2, o.genislik + o.bosluk * 4, o.yukseklik + o.bosluk * 4, o.kare * 0.18);
    ctx.fill();

    this.isik.hesapla(t, this.cikti);
    if (this.isik.animasyonVar(t)) suruyor = true;
    const { isik, parilti, birikim } = this.cikti;
    const n = this.model.n;

    // Dalga (kutlama)
    let dalgaYari = 0;
    let dalgaMerkez = { x: 0, y: 0 };
    if (this.dalga) {
      dalgaMerkez = hucreMerkezi(o, this.dalga.merkez);
      dalgaYari = Math.hypot(o.genislik, o.yukseklik);
    }

    for (let h = 0; h < n; h++) {
      const k = hucreKosesi(o, h);
      let x = k.x;
      const y = k.y;
      // Titreme (konamaz/yanlış): 3 küçük yatay sarsıntı, yalnızca o kare.
      const tg = t - this.titreme[h]!;
      if (tg >= 0 && tg < TITREME_MS) {
        suruyor = true;
        if (!azalt) x += Math.sin((tg / TITREME_MS) * Math.PI * 6) * o.kare * 0.05 * (1 - tg / TITREME_MS);
      }
      const ch = this.hucreler[h]!;
      const b = karoBilgisi(ch);
      if (b.tur === 'sayili') {
        const sayi = b.ek!.n!;
        const komsu = this.komsuParcaSayisi(h);
        const durum: SayiDurumu = komsu === sayi ? 'tamam' : komsu > sayi ? 'asim' : 'normal';
        this.resimCiz(this.sayiKaro(sayi, durum, kpx), x, y, o.kare, this.pl.kutuk);
      } else {
        this.resimCiz(this.karo(b.tur, b.ek, kpx), x, y, o.kare, b.aydinlanabilir ? this.pl.karanlikKare : this.pl.engel);
      }
      const a = b.aydinlanabilir ? isik[h]! : 0;
      if (a > 0.001) {
        ctx.globalAlpha = a;
        if (b.tur === 'karanlik') this.resimCiz(this.karo('aydinlik', undefined, kpx), x, y, o.kare, this.pl.aydinlikKare);
        else this.resimCiz(this.karo(b.tur, { ...b.ek, aydinlik: true }, kpx), x, y, o.kare, this.pl.aydinlikKare);
        ctx.globalAlpha = 1;
      }
      // Birikim ve akış başı parıltısı (toplamalı karışım, sınırlı).
      const ek = birikimParlakligi(birikim[h]!) + parilti[h]! * 0.55;
      let dalgaIsik = 0;
      if (this.dalga) {
        const m = hucreMerkezi(o, h);
        const d = Math.hypot(m.x - dalgaMerkez.x, m.y - dalgaMerkez.y) / dalgaYari;
        const yerel = azalt ? 1 : kirp01((t - this.dalga.bas - d * 600) / 220);
        if (yerel < 1) suruyor = true;
        dalgaIsik = yerel * (1 - kirp01((t - this.dalga.bas - d * 600 - 220) / 900) * 0.6);
        if (dalgaIsik > 0 && a < 0.999 && b.aydinlanabilir) {
          ctx.globalAlpha = dalgaIsik;
          if (b.tur === 'karanlik') this.resimCiz(this.karo('aydinlik', undefined, kpx), x, y, o.kare, this.pl.aydinlikKare);
          ctx.globalAlpha = 1;
        }
      }
      // Engel karelerinde yalnızca hafif sıcaklık (renk çamurlaşmasın).
      const toplam = b.aydinlanabilir ? Math.min(0.75, ek + dalgaIsik * 0.35) : dalgaIsik * 0.1;
      if (toplam > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = toplam;
        ctx.fillStyle = ORTAK.fenerHale;
        yuvarlakDortgen(ctx, x, y, o.kare, o.kare, o.kare * 0.14);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // Yaprak (not)
      if (this.oturum.yaprak(h)) {
        const yb = t - this.yaprakBas[h]!;
        const s = azalt || yb >= BELIRME_MS ? 1 : belirmeOlcegi(yb);
        if (yb < BELIRME_MS) suruyor = true;
        this.ortaliCiz(this.karo('not', undefined, kpx * s), x + o.kare / 2, y + o.kare / 2, o.kare * s);
      }
      // Basılı kare: anında geri bildirim (koyulaşma).
      if (h === this.basili) {
        ctx.fillStyle = 'rgba(20,18,43,0.18)';
        yuvarlakDortgen(ctx, x, y, o.kare, o.kare, o.kare * 0.14);
        ctx.fill();
      }
    }

    // İpucu vurgusu
    if (this.ipucu) {
      const ip = this.ipucu;
      const gecen = t - ip.bas;
      const nabiz = azalt || gecen >= 2400 ? 0.7 : 0.65 + 0.25 * Math.sin((gecen / 1200) * Math.PI * 2 - Math.PI / 2);
      if (!azalt && gecen < 2400) suruyor = true;
      ctx.save();
      for (const h of ip.ikincil) {
        const k = hucreKosesi(o, h);
        ctx.strokeStyle = ORTAK.vurgu;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = Math.max(2, o.kare * 0.05);
        yuvarlakDortgen(ctx, k.x + 1, k.y + 1, o.kare - 2, o.kare - 2, o.kare * 0.14);
        ctx.stroke();
      }
      const hl = this.hale(o.kare * 1.4 * dpr);
      for (const h of ip.ana) {
        const m = hucreMerkezi(o, h);
        if (ip.tur === 'koy') {
          if (hl) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = kirp01(nabiz) * 0.6;
            ctx.drawImage(hl, m.x - o.kare * 0.7, m.y - o.kare * 0.7, o.kare * 1.4, o.kare * 1.4);
            ctx.globalCompositeOperation = 'source-over';
          }
          ctx.strokeStyle = ORTAK.fenerIsik;
          ctx.setLineDash([]);
        } else if (ip.tur === 'yaprak') {
          ctx.globalAlpha = 0.5 * kirp01(nabiz);
          this.ortaliCiz(this.karo('not', undefined, kpx * 0.8), m.x, m.y, o.kare * 0.8);
          ctx.strokeStyle = ORTAK.notYaprak;
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = ORTAK.hata;
          ctx.setLineDash([o.kare * 0.16, o.kare * 0.1]);
        }
        ctx.globalAlpha = kirp01(nabiz + 0.2);
        ctx.lineWidth = Math.max(2, o.kare * 0.06);
        ctx.beginPath();
        ctx.arc(m.x, m.y, o.kare * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Haleler (parçaların altında)
    const hale = this.hale(o.kare * 1.4 * dpr);
    if (hale) {
      ctx.globalCompositeOperation = 'lighter';
      for (let h = 0; h < n; h++) {
        if (this.kaynakTur[h] === null) continue;
        const a = isik[h]!;
        if (a <= 0.01) continue;
        const m = hucreMerkezi(o, h);
        ctx.globalAlpha = 0.35 * a;
        ctx.drawImage(hale, m.x - o.kare * 0.7, m.y - o.kare * 0.7, o.kare * 1.4, o.kare * 1.4);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // Çakışma hatları (göz kamaşması): mercan, kesikli; ilk 1,2 sn titrer.
    if (this.cakismalar.length) {
      const gecen = t - this.cakismaBas;
      const titre = !azalt && gecen < CAKISMA_TITREME_MS;
      if (titre) suruyor = true;
      ctx.save();
      ctx.strokeStyle = ORTAK.hata;
      ctx.lineWidth = Math.max(2, o.kare * 0.07);
      ctx.lineCap = 'round';
      ctx.setLineDash([o.kare * 0.18, o.kare * 0.14]);
      ctx.globalAlpha = 0.9;
      for (const [a, b] of this.cakismalar) {
        const ma = hucreMerkezi(o, a);
        const mb = hucreMerkezi(o, b);
        const j = titre ? Math.sin(gecen * 0.06) * o.kare * 0.04 : 0;
        const dik = Math.abs(ma.x - mb.x) < 1;
        ctx.beginPath();
        ctx.moveTo(ma.x + (dik ? j : 0), ma.y + (dik ? 0 : j));
        ctx.lineTo(mb.x + (dik ? -j : 0), mb.y + (dik ? 0 : -j));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Parçalar (dostlar)
    const bekleyen = this.oturum.bekleyenHucre;
    const cakisan = new Set<number>();
    for (const [a, b] of this.cakismalar) {
      cakisan.add(a);
      cakisan.add(b);
    }
    const cozuldu = this.oturum.cozuldu;
    for (let h = 0; h < n; h++) {
      const p = this.parca(h);
      if (p === null) continue;
      const m = hucreMerkezi(o, h);
      let olc = 1;
      const gb = t - this.belirme[h]!;
      if (gb >= 0 && gb < BELIRME_MS && !azalt) {
        olc = belirmeOlcegi(gb);
        suruyor = true;
      }
      let zipla = 0;
      let ifade: Ifade = cozuldu ? 'sevinc' : 'normal';
      const gs = t - this.sevinc[h]!;
      if (gs < 0 && Number.isFinite(gs)) suruyor = true; // zamanlanmış zıplama
      if (gs >= 0 && gs < SEVINC_MS) {
        suruyor = true;
        ifade = 'sevinc';
        if (!azalt) zipla = ziplamaYuksekligi(gs) * o.kare;
      }
      const gk = t - this.saskin[h]!;
      if (cakisan.has(h)) ifade = 'saskin';
      else if (gk >= 0 && gk < SASKIN_MS) {
        ifade = 'saskin';
        suruyor = true;
      }
      if (p === 'mum') olc *= 0.8;
      if (this.verilenler[h] != null) this.kaideCiz(m.x, m.y + o.kare * 0.36, o.kare);
      // Hareket azaltmada sevinç: hafif parlama
      if (azalt && gs >= 0 && gs < SEVINC_MS && hale) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.4 * (1 - gs / SEVINC_MS);
        ctx.drawImage(hale, m.x - o.kare * 0.7, m.y - o.kare * 0.7, o.kare * 1.4, o.kare * 1.4);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      this.dostCiz(h, p, ifade, m.x, m.y - zipla, o.kare * olc);
      if (h === bekleyen) this.bekleyenHalka(m.x, m.y, o.kare);
    }
    // Bekleyen hücre boşa döndüyse de halka görünsün
    if (bekleyen !== null && this.parca(bekleyen) === null) {
      const m = hucreMerkezi(o, bekleyen);
      this.bekleyenHalka(m.x, m.y, o.kare);
    }

    // Kaldırılan parçalar küçülerek kaybolur
    for (let i = this.kaldirmalar.length - 1; i >= 0; i--) {
      const kd = this.kaldirmalar[i]!;
      const g = t - kd.bas;
      if (azalt || g >= BELIRME_MS || this.parca(kd.hucre) !== null) {
        this.kaldirmalar.splice(i, 1);
        continue;
      }
      suruyor = true;
      const m = hucreMerkezi(o, kd.hucre);
      ctx.globalAlpha = 1 - g / BELIRME_MS;
      this.dostCiz(kd.hucre, kd.parca, 'normal', m.x, m.y, o.kare * (1 - 0.4 * (g / BELIRME_MS)));
      ctx.globalAlpha = 1;
    }

    // Yanlış hamle: parça hızla konup geri seker (yukarı sıçrayıp sönerek).
    if (this.sekme) {
      const sk = this.sekme;
      const g = t - sk.bas;
      if (g >= GERI_SEKME_MS + 80) this.sekme = null;
      else {
        suruyor = true;
        const m = hucreMerkezi(o, sk.hucre);
        const x = g / (GERI_SEKME_MS + 80);
        const olc = x < 0.25 ? 0.6 + 1.6 * x : 1 - (x - 0.25) * 0.5;
        const dy = azalt ? 0 : -Math.max(0, x - 0.3) * o.kare * 0.6;
        ctx.globalAlpha = x < 0.5 ? 1 : 1 - (x - 0.5) * 2;
        this.dostCiz(sk.hucre, sk.parca, 'saskin', m.x, m.y + dy, o.kare * (azalt ? 1 : olc));
        ctx.globalAlpha = 1;
      }
    }

    // Klavye odağı
    if (this.klavyeKullanildi && this.odak >= 0 && document.activeElement === this.tuval) {
      const k = hucreKosesi(o, this.odak);
      ctx.strokeStyle = ORTAK.vurgu;
      ctx.lineWidth = 3;
      yuvarlakDortgen(ctx, k.x - 2, k.y - 2, o.kare + 4, o.kare + 4, o.kare * 0.16);
      ctx.stroke();
    }

    return suruyor;
  }

  private komsuParcaSayisi(h: number): number {
    const { g, y } = this.model;
    const r = (h / g) | 0;
    const c = h % g;
    let s = 0;
    if (r > 0 && this.kaynakTur[h - g] !== null) s++;
    if (r < y - 1 && this.kaynakTur[h + g] !== null) s++;
    if (c > 0 && this.kaynakTur[h - 1] !== null) s++;
    if (c < g - 1 && this.kaynakTur[h + 1] !== null) s++;
    return s;
  }

  private resimCiz(r: CanvasImageSource | null, x: number, y: number, boyut: number, yedekRenk: string): void {
    if (r) {
      this.ctx.drawImage(r, x, y, boyut, boyut);
      return;
    }
    // Görsel henüz yüklenmediyse paletten düz kare.
    this.ctx.fillStyle = yedekRenk;
    yuvarlakDortgen(this.ctx, x, y, boyut, boyut, boyut * 0.14);
    this.ctx.fill();
  }

  private ortaliCiz(r: CanvasImageSource | null, cx: number, cy: number, boyut: number): void {
    if (r) this.ctx.drawImage(r, cx - boyut / 2, cy - boyut / 2, boyut, boyut);
  }

  /** Dost (128'lik çizim): karenin ~1,1 katı, ayakları karenin altına yakın. */
  /**
   * Mum ve renkli fenerde tür rozeti (sol alt köşe): dost aynı göründüğü için tür şekille de okunur.
   * `kare`: parçanın çizim ölçüsü (mumda %80); rozet hücre köşesine göre yerleşir.
   */
  private rozetCiz(p: Parca, cx: number, cy: number, kare: number): void {
    if (p !== 'mum' && p !== 'fenerA' && p !== 'fenerB') return;
    const hucre = p === 'mum' ? kare / 0.8 : kare;
    const b = hucre * 0.34;
    const r = this.gorseller.raster(`rozet|${p}`, b * this.dpr, () => parcaRozetiSvg(p));
    if (r) this.ctx.drawImage(r, cx - hucre * 0.5 + hucre * 0.04, cy + hucre * 0.5 - b - hucre * 0.04, b, b);
  }

  private dostCiz(h: number, p: Parca, ifade: Ifade, cx: number, cy: number, kare: number): void {
    const boyut = kare * 1.1;
    const r = this.dost(h, p, ifade, boyut * this.dpr);
    if (r) {
      this.ctx.drawImage(r, cx - boyut / 2, cy + kare * 0.46 - boyut * 0.95, boyut, boyut);
      this.rozetCiz(p, cx, cy, kare);
      return;
    }
    // Yedek: kehribar fener dairesi
    this.ctx.fillStyle = p === 'fenerA' ? ORTAK.renkA : p === 'fenerB' ? ORTAK.renkB : ORTAK.fenerIsik;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, kare * 0.28, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** Verilen (sabit) parçanın küçük çim kaidesi. */
  private kaideCiz(cx: number, cy: number, kare: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = ORTAK.notYaprakKoyu;
    ctx.beginPath();
    ctx.ellipse(cx, cy, kare * 0.4, kare * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ORTAK.notYaprak;
    ctx.beginPath();
    ctx.ellipse(cx, cy - kare * 0.02, kare * 0.36, kare * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ORTAK.notYaprakKoyu;
    ctx.lineWidth = Math.max(1, kare * 0.025);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const dx of [-0.3, -0.18, 0.2, 0.32]) {
      ctx.moveTo(cx + dx * kare, cy - kare * 0.02);
      ctx.lineTo(cx + dx * kare + kare * 0.02, cy - kare * 0.11);
    }
    ctx.stroke();
  }

  private bekleyenHalka(cx: number, cy: number, kare: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = ORTAK.vurgu;
    ctx.lineWidth = Math.max(2, kare * 0.045);
    ctx.setLineDash([kare * 0.08, kare * 0.06]);
    ctx.beginPath();
    ctx.arc(cx, cy, kare * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Yuvarlak köşeli dikdörtgen yolu (roundRect yoksa elle). */
function yuvarlakDortgen(ctx: CanvasRenderingContext2D, x: number, y: number, g: number, h: number, r: number): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, g, h, r);
    return;
  }
  const rr = Math.min(r, g / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + g, y, x + g, y + h, rr);
  ctx.arcTo(x + g, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + g, y, rr);
  ctx.closePath();
}
