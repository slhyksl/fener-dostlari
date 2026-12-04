/**
 * Ses modülünün dışa açık API'si. Ayrıntılar ve olay → ses eşlemesi: BENIOKU.md.
 *
 * Kullanım (uygulama açılışında bir kez):
 *   sesKur(); sesAyarlariniUygula(kayit.ayarlar);
 * Sonra:
 *   oynat('fenerKondu', { adim: yeniAydinlanan });
 *   muzikBaslat(dunyaNo);
 *
 * Web Audio yoksa (Node, eski tarayıcı) bütün fonksiyonlar sessizce hiçbir şey yapmaz.
 */
import type { OyunOlayi } from '../oynanis/index.ts';
import { efektCal, type SesAdi, type SesSecenegi } from './efektler.ts';
import { SesMotoru } from './motor.ts';
import { MuzikCalar } from './muzik.ts';

export { SES_ADLARI, efektCal, type SesAdi, type SesSecenegi } from './efektler.ts';
export { SesMotoru, type MotorOrtami, type MotorOlayi } from './motor.ts';
export { MuzikCalar, type Saat } from './muzik.ts';
export { olcuPlani, profilAl, anaMotif, PROFILLER, DONGU, type MuzikProfili, type NotaOlayi } from './plan.ts';
export { SesSiniri, VARSAYILAN_SINIR, type SinirAyari } from './sinir.ts';

let motor: SesMotoru | null = null;
let calar: MuzikCalar | null = null;

function m(): SesMotoru {
  if (motor === null) {
    motor = new SesMotoru();
    calar = new MuzikCalar(motor);
  }
  return motor;
}

function c(): MuzikCalar {
  m();
  return calar!;
}

/** İlk kullanıcı dokunuşunda sesi açacak dinleyicileri bağlar. Birden çok kez çağrılabilir. */
export function sesKur(): void {
  m().kur();
}

/** Bir efekt çalar. Ses kapalıysa, bağlam henüz açılmadıysa ya da sınır doluysa atlar. */
export function oynat(ad: SesAdi, secenek?: SesSecenegi): void {
  const mo = m();
  mo.kur();
  if (mo.sesDuzeyi() <= 0) return;
  const ctx = mo.baglam;
  const hedef = mo.efektGirisi;
  if (ctx === null || hedef === null) return;
  try {
    efektCal(ctx, hedef, ad, secenek);
  } catch {
    /* ses hatası oyunu asla durdurmaz */
  }
}

/** Ses efektleri düzeyi 0..1 (0 = kapalı). Değer verilmezse yalnızca okur. */
export function sesDuzeyi(d?: number): number {
  return m().sesDuzeyi(d);
}

/** Müzik düzeyi 0..1 (0 = kapalı; müzik planlayıcısı da durur). Değer verilmezse yalnızca okur. */
export function muzikDuzeyi(d?: number): number {
  return m().muzikDuzeyi(d);
}

/** Kayıttaki ayarları uygular (`ayarlar.ses`, `ayarlar.muzik`). */
export function sesAyarlariniUygula(ayarlar: { ses: number; muzik: number }): void {
  sesDuzeyi(ayarlar.ses);
  muzikDuzeyi(ayarlar.muzik);
}

/** Dünyanın (1..8; dışındakiler kuşatılır) ortam müziğini başlatır. */
export function muzikBaslat(dunya: number, tohum?: number): void {
  m().kur();
  c().baslat(dunya, tohum);
}

export function muzikDurdur(): void {
  c().durdur();
}

/** Seviye bitince müzik kısa bir süre yükselir (şartname 2.8). */
export function muzikYukselis(): void {
  c().yukselis();
}

/**
 * Oturum olayının varsayılan sesi (saf eşleme). `degisti` ve `bekliyor` sessizdir.
 * Not: geri al/ileri al da `kondu`/`kaldirildi` yayar; arayüz bu durumda
 * `oynat('geriAl')` çalıp olay seslerini atlamalıdır (BENIOKU.md).
 */
export function olaySesi(olay: OyunOlayi): { ad: SesAdi; secenek?: SesSecenegi } | null {
  switch (olay.tur) {
    case 'kondu':
      return { ad: 'fenerKondu' };
    case 'kaldirildi':
      return { ad: 'fenerKalkti' };
    case 'yanlis':
      return { ad: 'yanlis' };
    case 'konamaz':
      return { ad: 'konamaz' };
    case 'yaprak':
      return { ad: 'yaprak', secenek: { adim: olay.var ? 1 : 0 } };
    case 'kalpBitti':
      return { ad: 'kalpKaybi' };
    case 'cozuldu':
      return { ad: 'seviyeTamam' };
    case 'degisti':
    case 'bekliyor':
      return null;
  }
}

/** Olayın sesini çalar; `cozuldu` olayında müzik yükselişini de başlatır. */
export function olayiSeslendir(olay: OyunOlayi): void {
  const s = olaySesi(olay);
  if (s !== null) oynat(s.ad, s.secenek);
  if (olay.tur === 'cozuldu') muzikYukselis();
}

/** Yalnızca testler için: tekil motoru bırakır. */
export function _sesSifirla(): void {
  calar?.durdur();
  motor?.kapat();
  motor = null;
  calar = null;
}
