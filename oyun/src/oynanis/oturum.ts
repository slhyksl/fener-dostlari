// Oyun oturumu: saf durum makinesi (tasarim/kurallar.md bölüm 6).
// DOM ve çizim yok. Arayüz ve tahta `abone()` ile olayları dinler.

import {
  karakterdenParca,
  parcaKarakteri,
  parcaKonabilir,
  seviyeAyristir,
  type OyunSeviyesi,
  type Parca,
  type SeviyeVerisi,
} from './seviye.ts';
import { yildizHesapla, type Kip } from './yildiz.ts';
import { ayniGrup } from '../../../bulmaca/kisit.ts';

export { ayniGrup };

export type { Kip } from './yildiz.ts';
export type { Parca } from './seviye.ts';

/** Döngülü dünyalarda son dokunuştan sonra türün "oturma" süresi (ms). Tahta zamanlayıcıyı kurar, `oturt()` çağırır. */
export const OTURMA_MS = 450;
/** Yolculuk seviyelerinde başlangıç kalbi. */
export const BASLANGIC_KALBI = 3;
/** Günlük bulmacada yanlış hamle başına eklenen süre (sn). */
export const VARSAYILAN_CEZA_SANIYE = 10;
/** Anlık görüntü biçiminin sürümü; değişirse geçiş yazılır. */
export const ANLIK_SURUM = 1;

/** Bir parçanın ışınının girdiği hücreler (ör. bulmaca/isik.ts'den). Usta kipinde çakışma denetimi için. */
export type Gorunurluk = (hucre: number, parca: Parca) => Iterable<number>;

export interface OturumSecenekleri {
  kip?: Kip;
  /** Kısa yol: `usta: true` ≡ `kip: 'usta'`. */
  usta?: boolean;
  /** Günlük bulmacada yanlış başına ceza (sn). */
  cezaSaniye?: number;
  gorunurluk?: Gorunurluk;
  /** Süre ölçümü için saat (ms); testte sahte saat verilir. */
  saat?: () => number;
  /**
   * Kusursuz Seri kalkanı (ekonomi.json `kusursuzSeri.kalkan`; meta `avantajlar().kalkan`, kademe ≥ 2).
   * Yalnızca yolculuk kipinde: seviyedeki ilk yanlış hamle kalp götürmez, kalp kaybı sayılmaz (3★ korunur).
   * Seviye başına 1; baştan başlatmak geri vermez.
   */
  kalkan?: boolean;
}

export type OyunOlayi =
  | { tur: 'degisti' }
  | { tur: 'kondu'; hucre: number; parca: Parca }
  | { tur: 'kaldirildi'; hucre: number; parca: Parca }
  | { tur: 'bekliyor'; hucre: number; parca: Parca | null }
  /** Yanlış hamle; parça geri seker. `kalkan: true` ise kalkan karşıladı: kalp gitmedi (dost şaşırır, azarlama yok). */
  | { tur: 'yanlis'; hucre: number; parca: Parca; kalkan?: true }
  | { tur: 'kalpBitti' }
  | { tur: 'konamaz'; hucre: number }
  | { tur: 'yaprak'; hucre: number; var: boolean }
  | { tur: 'cozuldu'; yildiz: 1 | 2 | 3 };

export type Dinleyici = (olay: OyunOlayi) => void;

type Hamle =
  | { tur: 'parca'; hucre: number; once: Parca | null; sonra: Parca | null }
  | { tur: 'yaprak'; hucre: number; once: boolean; sonra: boolean };

/** JSON uyumlu oturum kaydı (`anlikGoruntu()` / `geriYukle()`). */
export interface AnlikGoruntu {
  surum: number;
  seviyeId: string;
  kip: Kip;
  /** Çözüm dizesi biçiminde tahtadaki parçalar. */
  parcalar: string;
  /** Yapraklı hücreler 'y', diğerleri '.'. */
  yapraklar: string;
  kalp: number;
  kalpKaybi: number;
  yanlisSayisi: number;
  /** Kalkan bu seviyede harcandı mı (yenilemede yeniden verilmez). Eski görüntülerde yok = harcanmadı. */
  kalkanKullanildi?: boolean;
  ipucuSayisi: number;
  basarisizDenetim: number;
  cezaSaniye: number;
  gecenMs: number;
  duraklatildi: boolean;
  notKipi: boolean;
  cozuldu: boolean;
  gecmis: Hamle[];
  ileri: Hamle[];
}

interface Bekleyen {
  hucre: number;
  /** Dokunuş dizisi başlamadan önceki parça. */
  once: Parca | null;
  simdi: Parca | null;
}

/** Bir seviyenin oyun oturumu. `yeniOturum()` ile oluşturulur. */
export class Oturum {
  readonly seviye: OyunSeviyesi;
  readonly kip: Kip;
  private readonly cezaBirim: number;
  private readonly gorunurluk: Gorunurluk | undefined;
  private readonly saat: () => number;
  private readonly kalkanVerildi: boolean;
  private readonly dinleyiciler = new Set<Dinleyici>();

  private parcalar: (Parca | null)[] = [];
  private yapraklar: boolean[] = [];
  private gecmis: Hamle[] = [];
  private ileri: Hamle[] = [];
  private bekleyen: Bekleyen | null = null;
  private _kalp = 0;
  private _kalpKaybi = 0;
  private _yanlisSayisi = 0;
  private _kalkanKullanildi = false;
  private _ipucuSayisi = 0;
  private _basarisizDenetim = 0;
  private _cezaSaniye = 0;
  private _cozuldu = false;
  private _notKipi = false;
  private birikmisMs = 0;
  private baslangic: number | null = null;

  constructor(seviye: OyunSeviyesi, s: OturumSecenekleri = {}) {
    this.seviye = seviye;
    this.kip = s.kip ?? (s.usta ? 'usta' : 'yolculuk');
    this.cezaBirim = s.cezaSaniye ?? VARSAYILAN_CEZA_SANIYE;
    this.gorunurluk = s.gorunurluk;
    this.saat = s.saat ?? (() => Date.now());
    this.kalkanVerildi = s.kalkan === true && this.kip === 'yolculuk';
    this.sifirla();
  }

  private sifirla(): void {
    const n = this.seviye.g * this.seviye.y;
    this.parcalar = Array.from({ length: n }, (_, i) => this.seviye.verilen[i] ?? null);
    this.yapraklar = new Array<boolean>(n).fill(false);
    this.gecmis = [];
    this.ileri = [];
    this.bekleyen = null;
    this._kalp = this.kip === 'yolculuk' ? BASLANGIC_KALBI : 0;
    this._kalpKaybi = 0;
    this._yanlisSayisi = 0;
    this._ipucuSayisi = 0;
    this._basarisizDenetim = 0;
    this._cezaSaniye = 0;
    this._cozuldu = false;
    this._notKipi = false;
    this.birikmisMs = 0;
    this.baslangic = this.saat();
  }

  // ---------- olaylar ----------

  /** Olaylara abone olur; dönen fonksiyon aboneliği bitirir. */
  abone(d: Dinleyici): () => void {
    this.dinleyiciler.add(d);
    return () => this.cik(d);
  }

  /** Aboneliği bitirir. */
  cik(d: Dinleyici): void {
    this.dinleyiciler.delete(d);
  }

  private yay(o: OyunOlayi): void {
    for (const d of [...this.dinleyiciler]) d(o);
  }

  // ---------- okuma ----------

  /** Hücredeki parça (bekleyen tür dahil, tahtanın gösterdiği). */
  parca(hucre: number): Parca | null {
    if (this.bekleyen && this.bekleyen.hucre === hucre) return this.bekleyen.simdi;
    return this.parcalar[hucre] ?? null;
  }
  /** Hücredeki parça seviyeyle verilmiş (sabit) mi. */
  verilenMi(hucre: number): boolean {
    return (this.seviye.verilen[hucre] ?? null) !== null;
  }
  /** Hücrede yaprak (not) var mı. */
  yaprak(hucre: number): boolean {
    return this.yapraklar[hucre] ?? false;
  }
  /** Oturmayı bekleyen hücre (döngülü dünyalar), yoksa null. */
  get bekleyenHucre(): number | null {
    return this.bekleyen?.hucre ?? null;
  }
  get kalp(): number {
    return this._kalp;
  }
  get kalpKaybi(): number {
    return this._kalpKaybi;
  }
  get yanlisSayisi(): number {
    return this._yanlisSayisi;
  }
  /** Kalkan hazır mı (verildi ve henüz harcanmadı). */
  get kalkanHazir(): boolean {
    return this.kalkanVerildi && !this._kalkanKullanildi;
  }
  get kalkanKullanildi(): boolean {
    return this._kalkanKullanildi;
  }
  get ipucuSayisi(): number {
    return this._ipucuSayisi;
  }
  get basarisizDenetim(): number {
    return this._basarisizDenetim;
  }
  /** Günlük bulmacada biriken ceza süresi (sn). */
  get cezaSaniye(): number {
    return this._cezaSaniye;
  }
  get cozuldu(): boolean {
    return this._cozuldu;
  }
  get notKipi(): boolean {
    return this._notKipi;
  }
  /** Kalpler bitti ve oyuncu kalp ekleyene ya da baştan başlayana kadar hamle yapamaz. */
  get kilitli(): boolean {
    return this.kip === 'yolculuk' && this._kalp <= 0 && !this._cozuldu;
  }
  get geriAlinabilir(): boolean {
    return !this.kilitli && !this._cozuldu && (this.bekleyen !== null || this.gecmis.length > 0);
  }
  get ileriAlinabilir(): boolean {
    return !this.kilitli && !this._cozuldu && this.ileri.length > 0;
  }
  /** Çözülmüşse yıldız sayısı, değilse null. */
  get yildiz(): 1 | 2 | 3 | null {
    return this._cozuldu ? this.yildizSimdi() : null;
  }

  private yildizSimdi(): 1 | 2 | 3 {
    const hata =
      this.kip === 'yolculuk'
        ? this._kalpKaybi
        : this.kip === 'gunluk'
          ? this._yanlisSayisi
          : this._basarisizDenetim;
    return yildizHesapla({ ipucuSayisi: this._ipucuSayisi, hataSayisi: hata });
  }

  // ---------- süre ----------

  /** Oyun süresi (ms), duraklatılan aralıklar hariç; ceza dahil değil. */
  gecenMs(): number {
    return this.birikmisMs + (this.baslangic === null ? 0 : this.saat() - this.baslangic);
  }
  /** Sıralama için toplam süre (sn): oyun süresi + ceza. */
  toplamSaniye(): number {
    return this.gecenMs() / 1000 + this._cezaSaniye;
  }
  get duraklatildi(): boolean {
    return this.baslangic === null;
  }
  /** Süreyi durdurur (uygulama arka plana geçince, menü açılınca). */
  duraklat(): void {
    if (this.baslangic === null) return;
    this.birikmisMs += this.saat() - this.baslangic;
    this.baslangic = null;
  }
  /** Süreyi yeniden başlatır (çözülmüş oturumda süre durur). */
  surdur(): void {
    if (this.baslangic !== null || this._cozuldu) return;
    this.baslangic = this.saat();
  }

  // ---------- hamleler ----------

  private oynanabilir(hucre: number): boolean {
    return !this._cozuldu && !this.kilitli && hucre >= 0 && hucre < this.parcalar.length;
  }

  /** Hücreye dokunuş: not kipinde yaprak; yapraklı hücrede yaprağı kaldırır; yoksa parça türünü döndürür. */
  dokun(hucre: number): void {
    if (!this.oynanabilir(hucre)) return;
    if (!parcaKonabilir(this.seviye.hucreler[hucre]!) || this.verilenMi(hucre)) {
      this.oturt();
      this.yay({ tur: 'konamaz', hucre });
      return;
    }
    if (this._notKipi) {
      this.yaprakDegistir(hucre);
      return;
    }
    if (this.yapraklar[hucre]) {
      this.yaprakDegistir(hucre);
      return;
    }
    if (this.bekleyen && this.bekleyen.hucre !== hucre) this.oturt();
    if (this.kilitli || this._cozuldu) return;

    const simdi = this.parca(hucre);
    const sonraki = this.sonrakiTur(simdi);
    if (this.seviye.dongu.length === 1) {
      // Tek türlü dünya: anında oturur.
      this.uygula(hucre, simdi, sonraki);
      return;
    }
    if (!this.bekleyen) this.bekleyen = { hucre, once: simdi, simdi: sonraki };
    else this.bekleyen.simdi = sonraki;
    this.yay({ tur: 'bekliyor', hucre, parca: sonraki });
    this.yay({ tur: 'degisti' });
  }

  private sonrakiTur(p: Parca | null): Parca | null {
    const d = this.seviye.dongu;
    if (p === null) return d[0]!;
    const i = d.indexOf(p);
    return i < 0 || i === d.length - 1 ? null : d[i + 1]!;
  }

  /** Bekleyen türü oturtur ve denetler. Döngülü dünyalarda tahta OTURMA_MS sonra çağırır; başka her hamle de önce bunu yapar. */
  oturt(): void {
    const b = this.bekleyen;
    if (!b) return;
    this.bekleyen = null;
    this.uygula(b.hucre, b.once, b.simdi);
  }

  /** Hücreyi `once`'dan `sonra`'ya getirir; normal kipte yeni parçayı çözümle karşılaştırır. */
  private uygula(hucre: number, once: Parca | null, sonra: Parca | null): void {
    if (once === sonra) {
      this.yay({ tur: 'degisti' });
      return;
    }
    if (sonra !== null && this.kip !== 'usta' && this.seviye.cozum[hucre] !== sonra) {
      this.yanlisHamle(hucre, sonra);
      return;
    }
    this.parcalar[hucre] = sonra;
    this.gecmisEkle({ tur: 'parca', hucre, once, sonra });
    if (once !== null) this.yay({ tur: 'kaldirildi', hucre, parca: once });
    if (sonra !== null) this.yay({ tur: 'kondu', hucre, parca: sonra });
    this.yay({ tur: 'degisti' });
    this.bitisDenetle();
  }

  private yanlisHamle(hucre: number, parca: Parca): void {
    // Parça geri seker: tahta değişmez, geçmişe girmez.
    this._yanlisSayisi++;
    if (this.kip === 'gunluk') this._cezaSaniye += this.cezaBirim;
    if (this.kalkanHazir) {
      this._kalkanKullanildi = true;
      this.yay({ tur: 'yanlis', hucre, parca, kalkan: true });
      this.yay({ tur: 'degisti' });
      return;
    }
    if (this.kip === 'yolculuk') {
      this._kalp--;
      this._kalpKaybi++;
    }
    this.yay({ tur: 'yanlis', hucre, parca });
    if (this.kip === 'yolculuk' && this._kalp <= 0) this.yay({ tur: 'kalpBitti' });
    this.yay({ tur: 'degisti' });
  }

  /** Uzun basma: boş hücreye yaprak koyar, yapraklıdan kaldırır, parçalıda bir şey yapmaz. */
  uzunBas(hucre: number): void {
    if (!this.oynanabilir(hucre)) return;
    if (!parcaKonabilir(this.seviye.hucreler[hucre]!) || this.verilenMi(hucre)) {
      this.oturt();
      this.yay({ tur: 'konamaz', hucre });
      return;
    }
    this.yaprakDegistir(hucre);
  }

  private yaprakDegistir(hucre: number): void {
    this.oturt();
    if (this.kilitli || this._cozuldu) return;
    if (this.parcalar[hucre] !== null) return;
    const once = this.yapraklar[hucre]!;
    this.yapraklar[hucre] = !once;
    this.gecmisEkle({ tur: 'yaprak', hucre, once, sonra: !once });
    this.yay({ tur: 'yaprak', hucre, var: !once });
    this.yay({ tur: 'degisti' });
  }

  /** Not kipini açar/kapatır (ya da verilen değere getirir). */
  notKipiAyarla(acik: boolean = !this._notKipi): void {
    this.oturt();
    if (this._notKipi === acik) return;
    this._notKipi = acik;
    this.yay({ tur: 'degisti' });
  }

  private gecmisEkle(h: Hamle): void {
    this.gecmis.push(h);
    this.ileri = [];
  }

  /** Son hamleyi geri alır. Bekleyen tür varsa önce onu iptal eder. Kalp geri gelmez; kalpler bitmişken (kilitli) çalışmaz. */
  geriAl(): boolean {
    if (this._cozuldu || this.kilitli) return false;
    if (this.bekleyen) {
      const b = this.bekleyen;
      this.bekleyen = null;
      this.yay({ tur: 'bekliyor', hucre: b.hucre, parca: b.once });
      this.yay({ tur: 'degisti' });
      return true;
    }
    const h = this.gecmis.pop();
    if (!h) return false;
    this.ileri.push(h);
    this.hamleUygula(h, true);
    return true;
  }

  /** Geri alınan son hamleyi yineler. */
  ileriAl(): boolean {
    if (this._cozuldu || this.kilitli) return false;
    this.oturt();
    if (this.kilitli || this._cozuldu) return false;
    const h = this.ileri.pop();
    if (!h) return false;
    this.gecmis.push(h);
    this.hamleUygula(h, false);
    return true;
  }

  private hamleUygula(h: Hamle, geri: boolean): void {
    if (h.tur === 'parca') {
      const eski = geri ? h.sonra : h.once;
      const yeni = geri ? h.once : h.sonra;
      this.parcalar[h.hucre] = yeni;
      if (eski !== null) this.yay({ tur: 'kaldirildi', hucre: h.hucre, parca: eski });
      if (yeni !== null) this.yay({ tur: 'kondu', hucre: h.hucre, parca: yeni });
    } else {
      const yeni = geri ? h.once : h.sonra;
      this.yapraklar[h.hucre] = yeni;
      this.yay({ tur: 'yaprak', hucre: h.hucre, var: yeni });
    }
    this.yay({ tur: 'degisti' });
    this.bitisDenetle();
  }

  /** İpucu kullanıldığını kaydeder (yıldızı etkiler). */
  ipucuKullanildi(): void {
    if (this._cozuldu) return;
    this._ipucuSayisi++;
    this.yay({ tur: 'degisti' });
  }

  /** Kalp ekler (ödüllü reklam / ışık tanesi); kalp bitmişse kaldığı yerden sürülür. */
  kalpEkle(adet = 1): void {
    if (this.kip !== 'yolculuk' || adet <= 0) return;
    this._kalp += adet;
    this.yay({ tur: 'degisti' });
  }

  /** Seviyeyi baştan başlatır: tahta, kalpler, sayaçlar ve süre sıfırlanır. */
  yenidenBaslat(): void {
    this.sifirla();
    this.yay({ tur: 'degisti' });
  }

  /**
   * Usta kipi denetimi: hatalı parçaların hücrelerini (sıralı) döndürür.
   * Hatalı = çözümle uyuşmayan parça; `gorunurluk` verildiyse aynı gruptaki birbirini gören parçalar da.
   * Usta kipinde hata bulunursa başarısız denetim sayılır (diğer kiplerde sayaç değişmez).
   */
  denetle(): number[] {
    this.oturt();
    const hatali = new Set<number>();
    this.parcalar.forEach((p, i) => {
      if (p !== null && this.seviye.cozum[i] !== p) hatali.add(i);
    });
    for (const i of this.cakisanlar()) hatali.add(i);
    const liste = [...hatali].sort((a, b) => a - b);
    if (liste.length > 0 && !this._cozuldu && this.kip === 'usta') {
      this._basarisizDenetim++;
      this.yay({ tur: 'degisti' });
    }
    return liste;
  }

  /** `gorunurluk` verildiyse aynı çakışma grubunda birbirini gören parçaların hücreleri. */
  cakisanlar(): number[] {
    const gor = this.gorunurluk;
    if (!gor) return [];
    const sonuc = new Set<number>();
    this.parcalar.forEach((p, i) => {
      if (p === null) return;
      for (const h of gor(i, p)) {
        if (h === i) continue; // kendini görmek çakışma değildir
        const q = this.parcalar[h];
        if (q != null && ayniGrup(p, q)) {
          sonuc.add(i);
          sonuc.add(h);
        }
      }
    });
    return [...sonuc].sort((a, b) => a - b);
  }

  private bitisDenetle(): void {
    if (this._cozuldu) return;
    const tamam = this.parcalar.every((p, i) => p === this.seviye.cozum[i]);
    if (!tamam) return;
    this.duraklat();
    this._cozuldu = true;
    this.yay({ tur: 'cozuldu', yildiz: this.yildizSimdi() });
    this.yay({ tur: 'degisti' });
  }

  // ---------- kayıt ----------

  /** JSON uyumlu anlık görüntü. Oturmamış tür kaydedilmez (dizinin öncesi kaydedilir). */
  anlikGoruntu(): AnlikGoruntu {
    return {
      surum: ANLIK_SURUM,
      seviyeId: this.seviye.id,
      kip: this.kip,
      parcalar: this.parcalar.map(parcaKarakteri).join(''),
      yapraklar: this.yapraklar.map((v) => (v ? 'y' : '.')).join(''),
      kalp: this._kalp,
      kalpKaybi: this._kalpKaybi,
      yanlisSayisi: this._yanlisSayisi,
      kalkanKullanildi: this._kalkanKullanildi,
      ipucuSayisi: this._ipucuSayisi,
      basarisizDenetim: this._basarisizDenetim,
      cezaSaniye: this._cezaSaniye,
      gecenMs: this.gecenMs(),
      duraklatildi: this.duraklatildi,
      notKipi: this._notKipi,
      cozuldu: this._cozuldu,
      gecmis: this.gecmis.map((h) => ({ ...h })),
      ileri: this.ileri.map((h) => ({ ...h })),
    };
  }

  /** Anlık görüntüyü bu oturuma yükler. Seviye ya da kip uyuşmazsa hata atar. */
  geriYukle(a: AnlikGoruntu): void {
    if (a.surum !== ANLIK_SURUM) throw new Error(`Desteklenmeyen anlık görüntü sürümü: ${a.surum}`);
    if (a.seviyeId !== this.seviye.id) throw new Error('Anlık görüntü başka seviyeye ait');
    if (a.kip !== this.kip) throw new Error('Anlık görüntü başka kipe ait');
    const n = this.seviye.g * this.seviye.y;
    if (a.parcalar.length !== n || a.yapraklar.length !== n) throw new Error('Anlık görüntü boyutu uyuşmuyor');
    this.bekleyen = null;
    this.parcalar = [...a.parcalar].map((k, i) => this.seviye.verilen[i] ?? karakterdenParca(k));
    this.yapraklar = [...a.yapraklar].map((k) => k === 'y');
    this._kalp = a.kalp;
    this._kalpKaybi = a.kalpKaybi;
    this._yanlisSayisi = a.yanlisSayisi;
    this._kalkanKullanildi = a.kalkanKullanildi === true;
    this._ipucuSayisi = a.ipucuSayisi;
    this._basarisizDenetim = a.basarisizDenetim;
    this._cezaSaniye = a.cezaSaniye;
    this._notKipi = a.notKipi;
    this._cozuldu = a.cozuldu;
    this.gecmis = a.gecmis.map((h) => ({ ...h }));
    this.ileri = a.ileri.map((h) => ({ ...h }));
    this.birikmisMs = a.gecenMs;
    this.baslangic = a.duraklatildi || a.cozuldu ? null : this.saat();
    this.yay({ tur: 'degisti' });
  }
}

/** Yeni oturum açar. Seviye ham (SEMA.md) ya da ayrıştırılmış olabilir. */
export function yeniOturum(seviye: SeviyeVerisi | OyunSeviyesi, secenekler: OturumSecenekleri = {}): Oturum {
  const s = 'hucreler' in seviye ? seviye : seviyeAyristir(seviye);
  return new Oturum(s, secenekler);
}
