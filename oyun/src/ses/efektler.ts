/**
 * Oyun efektleri: hepsi kodla sentezlenir, dış ses dosyası yoktur.
 * Ses dili: sıcak, yumuşak, pentatonik; sert bip ve alçak "hata" vızıltısı yok
 * (tasarim/kurallar.md §7: yanlışta yumuşak "hı?" tonu, alçak perdeli değil).
 */
import { PENTATONIK, diziNotasi, midiHz, tohumluRastgele } from './nota.ts';
import { SesSiniri } from './sinir.ts';
import { gurultuCal, kaymaCal, notaCal, pedCal } from './tini.ts';

export const SES_ADLARI = [
  'fenerKondu',
  'isik',
  'fenerKalkti',
  'yanlis',
  'konamaz',
  'yaprak',
  'geriAl',
  'ipucu',
  'kalpKaybi',
  'seviyeTamam',
  'yildiz',
  'tik',
] as const;

export type SesAdi = (typeof SES_ADLARI)[number];

export interface SesSecenegi {
  /**
   * Sese göre anlamı:
   * - `fenerKondu`: bu fenerle aydınlanan yeni hücre sayısı (perde onunla yükselir)
   * - `isik`: ışının hücreye giriş sırası (0, 1, 2… pentatonik yükselir)
   * - `yildiz`: yıldız sırası 1..3
   * - `yaprak`: 1 = yaprak kondu, 0 = kalktı
   * - `seviyeTamam`: parıltı tohumu
   */
  adim?: number;
  /** Yarım ses kaydırma (ör. dünya teması için). */
  perde?: number;
  /** 0..1 ek ses çarpanı. */
  guc?: number;
  /** Saniye cinsinden gecikme; ışık akışını önceden, titremesiz planlamak için. */
  gecikme?: number;
}

/** Sınır kaydında kullanılan "dolu" süre (sn): kuyruğun tamamı değil, asıl enerjinin süresi. */
const DOLU_SURE: Record<SesAdi, number> = {
  fenerKondu: 0.35,
  isik: 0.1,
  fenerKalkti: 0.18,
  yanlis: 0.28,
  konamaz: 0.12,
  yaprak: 0.07,
  geriAl: 0.14,
  ipucu: 0.3,
  kalpKaybi: 0.3,
  seviyeTamam: 2.4,
  yildiz: 0.4,
  tik: 0.05,
};

/** Efekt kökü (G4). Bütün tonlu efektler bu kökten pentatonik dizide durur. */
const KOK = 67;

function nota(basamak: number, perde: number, kok = KOK): number {
  return midiHz(diziNotasi(kok, PENTATONIK, basamak) + perde);
}

type Tarif = (ctx: BaseAudioContext, h: AudioNode, t: number, s: Required<SesSecenegi>) => void;

const TARIFLER: Record<SesAdi, Tarif> = {
  /** Yumuşak "pof" + sıcak çan; çan perdesi aydınlanan yeni hücre sayısıyla yükselir. */
  fenerKondu(ctx, h, t, s) {
    const g = s.guc;
    gurultuCal(ctx, h, t, 0.12, 0.3 * g, { tur: 'lowpass', frek: 1100, frekSon: 160, q: 0.8, saldiri: 0.003 });
    kaymaCal(ctx, h, 'sine', [[0, 190], [0.09, 105]], t, 0.13, 0.22 * g, 0.004);
    const basamak = Math.max(0, Math.min(9, Math.round(s.adim)));
    const f = nota(basamak, s.perde);
    notaCal(ctx, h, 'celesta', f, t + 0.025, 0.4, 0.26 * g);
    notaCal(ctx, h, 'kalimba', f / 2, t + 0.025, 0.4, 0.12 * g);
  },

  /** Işık akışı: çok kısa, hafif tıngırtı; sırayla pentatonik yükselir, uzun hatlarda tepede dolaşır. */
  isik(ctx, h, t, s) {
    const a = Math.max(0, Math.floor(s.adim));
    const basamak = a <= 11 ? a : 9 + (a % 3);
    const f = nota(basamak, s.perde);
    kaymaCal(ctx, h, 'sine', [[0, f], [0.12, f * 1.003]], t, 0.16, 0.1 * s.guc, 0.003);
    kaymaCal(ctx, h, 'sine', [[0, f * 2], [0.06, f * 2]], t, 0.07, 0.025 * s.guc, 0.002);
  },

  /** Fener kaldırma: hafif, aşağı süzülen "vuu" ve çok ince bir hışırtı. */
  fenerKalkti(ctx, h, t, s) {
    kaymaCal(ctx, h, 'sine', [[0, nota(5, s.perde)], [0.15, nota(2, s.perde)]], t, 0.18, 0.16 * s.guc, 0.008);
    gurultuCal(ctx, h, t, 0.07, 0.04 * s.guc, { tur: 'highpass', frek: 2500 });
  },

  /** Yanlış hamle: kısa, şaşkın ama azarlamayan "hı?" (önce hafif iner, sonra soru gibi yükselir). */
  yanlis(ctx, h, t, s) {
    const f = midiHz(KOK + s.perde);
    kaymaCal(ctx, h, 'triangle', [[0, f], [0.09, f * 0.89], [0.24, f * 1.26]], t, 0.28, 0.2 * s.guc, 0.015);
    kaymaCal(ctx, h, 'sine', [[0, f * 2], [0.09, f * 1.78], [0.24, f * 2.52]], t, 0.24, 0.04 * s.guc, 0.015);
  },

  /** Parça konamayan hücre: çok hafif tahta "tok". */
  konamaz(ctx, h, t, s) {
    notaCal(ctx, h, 'marimba', midiHz(60 + s.perde), t, 0.1, 0.12 * s.guc);
  },

  /** Yaprak notu: minik hışırtı + ince tık; kaldırmada ters yöne. */
  yaprak(ctx, h, t, s) {
    const kondu = s.adim !== 0;
    gurultuCal(ctx, h, t, 0.05, 0.07 * s.guc, { tur: 'bandpass', frek: kondu ? 3200 : 2400, q: 1.4 });
    const a = kondu ? 1400 : 1700;
    const b = kondu ? 1750 : 1350;
    kaymaCal(ctx, h, 'sine', [[0, a], [0.04, b]], t, 0.06, 0.045 * s.guc, 0.003);
  },

  /** Geri al: kısa, geriye sarılan iki basamaklık süzülme. */
  geriAl(ctx, h, t, s) {
    kaymaCal(ctx, h, 'sine', [[0, nota(6, s.perde)], [0.1, nota(4, s.perde)]], t, 0.14, 0.13 * s.guc, 0.006);
    notaCal(ctx, h, 'marimba', nota(4, s.perde), t + 0.09, 0.1, 0.05 * s.guc);
  },

  /** İpucu: iki cam çan (yukarı doğru, "aha" hissi). */
  ipucu(ctx, h, t, s) {
    notaCal(ctx, h, 'cam', nota(5, s.perde), t, 0.3, 0.15 * s.guc);
    notaCal(ctx, h, 'cam', nota(8, s.perde), t + 0.09, 0.3, 0.13 * s.guc);
  },

  /** Kalp kaybı: nazik, inen iki nota ve hafif bir "çıt"; korkutucu değil. */
  kalpKaybi(ctx, h, t, s) {
    gurultuCal(ctx, h, t, 0.05, 0.035 * s.guc, { tur: 'bandpass', frek: 1600, q: 2 });
    notaCal(ctx, h, 'vibrafon', nota(4, s.perde), t + 0.02, 0.2, 0.15 * s.guc);
    notaCal(ctx, h, 'vibrafon', nota(2, s.perde), t + 0.16, 0.2, 0.13 * s.guc);
  },

  /**
   * Seviye tamam: yükselen pentatonik arpej, sıcak akor kabarması ve parıltı.
   * Süre ≈ 2.4 sn (kutlama zamanlamasıyla eş).
   */
  seviyeTamam(ctx, h, t, s) {
    const g = s.guc;
    for (let i = 0; i < 8; i++) {
      notaCal(ctx, h, 'celesta', nota(i, s.perde, 60), t + i * 0.075, 0.3, (0.16 + i * 0.012) * g);
    }
    notaCal(ctx, h, 'cam', nota(10, s.perde, 60), t + 0.62, 0.6, 0.2 * g);
    for (const m of [48, 55, 64, 72]) {
      pedCal(ctx, h, 'sicak', midiHz(m + s.perde), t + 0.05, 1.3, 0.05 * g);
    }
    const r = tohumluRastgele(0x5eed ^ Math.floor(s.adim));
    for (let i = 0; i < 7; i++) {
      const dt = 0.5 + r() * 1.3;
      notaCal(ctx, h, 'muzikKutusu', nota(10 + Math.floor(r() * 5), s.perde, 60), t + dt, 0.2, 0.05 * g);
    }
  },

  /** Yıldız: her yıldız bir üst nota; üçüncü yıldız dizinin köküne çözülür. */
  yildiz(ctx, h, t, s) {
    const sira = Math.max(1, Math.min(3, Math.round(s.adim || 1)));
    const basamak = [2, 4, 5][sira - 1]!;
    const f = nota(basamak, s.perde, 72);
    notaCal(ctx, h, 'celesta', f, t, 0.35, 0.2 * s.guc);
    notaCal(ctx, h, 'cam', f * 2, t + 0.01, 0.35, 0.05 * s.guc);
  },

  /** Düğme tıklaması: yumuşak, kısa "tık". */
  tik(ctx, h, t, s) {
    kaymaCal(ctx, h, 'sine', [[0, 1150], [0.03, 880]], t, 0.05, 0.07 * s.guc, 0.002);
  },
};

/** Aynı anda ses sınırı; bağlam saatine göre çalışır. */
export const efektSiniri = new SesSiniri();

/**
 * Bir efekti verilen bağlamda çalar. Sınır doluysa atlar.
 * @returns çalındıysa true
 */
export function efektCal(ctx: BaseAudioContext, hedef: AudioNode, ad: SesAdi, secenek: SesSecenegi = {}, sinir: SesSiniri = efektSiniri): boolean {
  const tarif = TARIFLER[ad];
  if (tarif === undefined) return false;
  const gecikme = Math.max(0, secenek.gecikme ?? 0);
  const t = ctx.currentTime + 0.005 + gecikme;
  const izin = sinir.iste(ad, t, t + DOLU_SURE[ad]);
  if (!izin.izin) return false;
  const guc = Math.max(0, Math.min(1, secenek.guc ?? 1)) * izin.kazanc;
  if (guc <= 0) return false;
  tarif(ctx, hedef, t, { adim: secenek.adim ?? 0, perde: secenek.perde ?? 0, guc, gecikme });
  return true;
}
