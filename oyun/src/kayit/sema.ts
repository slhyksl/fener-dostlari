// Kayıt şeması (Ajan 16). Sürüm artarsa: yeni arayüz + gecis.ts'e geçiş + test.
import { gelirDurumuOku, yeniGelirDurumu, type GelirDurumu } from '../gelir/durum.ts';
import type { AnlikGoruntu } from '../oynanis/oturum.ts';

/** Şimdiki kayıt şeması sürümü. */
export const KAYIT_SURUM = 2;

/**
 * Başlangıç değerleri. Bilerek `ekonomi.json`'dan okunmaz: uzak ayar değişse bile
 * var olan kaydın yorumu değişmesin. Testte ekonomi.json `baslangic` ile eşitliği denetlenir.
 */
export const BASLANGIC = {
  isik: 50,
  ipucu: 3,
  seriDondurucu: 1,
} as const;

/** Yazı ölçeği sınırları (arayüzün CSS değişkeni `--yazi-olcek`). */
export const YAZI_OLCEK_EN_AZ = 0.85;
export const YAZI_OLCEK_EN_COK = 1.4;

export interface AyarlarV1 {
  /** Dil kodu; null = cihaz dilinden seç. */
  dil: string | null;
  /** Ses efektleri düzeyi 0..1. */
  ses: number;
  /** Müzik düzeyi 0..1. */
  muzik: number;
  titresim: boolean;
  hareketAzalt: boolean;
  solEl: boolean;
  /** Yazı ölçeği, 0.85..1.4. */
  yaziOlcek: number;
  ustaKipi: boolean;
}

export interface SeviyeIlerlemesi {
  /** En iyi yıldız, 0..3. */
  yildiz: number;
  cozuldu: boolean;
  /** Deneme (başlatma) sayısı. */
  deneme: number;
}

export interface GunlukSonuc {
  sureMs: number;
  hata: number;
}

export interface GorevKaydi {
  id: string;
  ilerleme: number;
  tamam: boolean;
  odulAlindi: boolean;
}

export interface KayitV1 {
  surum: 1;
  /** Her başarılı yazımda bir artar; döner yedeklerden en yenisini seçmeye yarar. */
  yazimSayaci: number;
  olusturma: string;
  oyuncu: {
    /** Rastgele kimlik; kişisel veri değildir. */
    kimlik: string;
    takmaAd: string;
  };
  ayarlar: AyarlarV1;
  /** Seviye id → ilerleme. */
  ilerleme: Record<string, SeviyeIlerlemesi>;
  /** En son açılan yolculuk seviyesi; yoksa null. */
  sonSeviye: string | null;
  /** Yarıda bırakılan seviye; yoksa null. */
  surenOturum: { seviyeId: string; anlik: AnlikGoruntu } | null;
  ekonomi: {
    isik: number;
    ipucu: number;
    seriDondurucu: number;
  };
  seriler: {
    kusursuz: { kademe: number; sayac: number };
    /** Giriş serisi: art arda gün sayısı ve son giriş günü (UTC, YYYY-AA-GG). */
    giris: { gun: number; sonGunUtc: string | null };
  };
  album: {
    acilan: string[];
    secili: string | null;
  };
  /** Tarih (YYYY-AA-GG) → zorluk → sonuç. */
  gunluk: Record<string, Record<string, GunlukSonuc>>;
  basarimlar: {
    /** Başarım id → açıldığı zaman (ISO). */
    acilan: Record<string, string>;
    /** Sayaç adı → değer (ilerleme izleme). */
    sayaclar: Record<string, number>;
  };
  gorevler: {
    /** Görevlerin üretildiği gün (UTC); null = hiç üretilmedi. */
    gun: string | null;
    liste: GorevKaydi[];
  };
  /** Yenilikler penceresi en son hangi sürüm için gösterildi. */
  sonSurumGoruldu: string | null;
}

/**
 * Günde sınırlı bir hakkın sayacı. `gun`: meta katmanının yerel gün numarası (YYYYAAGG, `meta/ekonomi.ts gunNo`).
 * İstisna: `gunlukHediye*` haklarında `gun` UTC gün numarasıdır (`meta/odul.ts gunNoUtc`).
 */
export interface GunlukHak {
  gun: number | null;
  sayi: number;
}

/**
 * V2 (K3): V1'de `basarimlar.sayaclar['meta.*']` içinde geçici duran meta durumları kendi alanlarına,
 * `localStorage fd.gelir` içindeki gelir durumu kayda alındı; kozmetik sahipliği eklendi.
 */
export interface KayitV2 extends Omit<KayitV1, 'surum' | 'seriler'> {
  surum: 2;
  seriler: {
    kusursuz: {
      kademe: number;
      sayac: number;
      /** Kaybedilen seri sayacı; kurtarma teklifi için (0 = teklif yok). */
      kayip: number;
    };
    giris: { gun: number; sonGunUtc: string | null };
  };
  /** Günde sınırlı haklar (meta katmanı). */
  gunlukHaklar: {
    seriKurtarma: GunlukHak;
    yardimEli: GunlukHak;
    /** Bedava günlük hediye (`gun`: UTC). V2 içinde sonradan eklendi; eski V2 kayıtlarında `kayitTamamla` doldurur. */
    gunlukHediye: GunlukHak;
    /** Reklamla ek günlük hediye (`gun`: UTC). */
    gunlukHediyeReklam: GunlukHak;
  };
  /** Gelir durumu (Ajan 21, `gelir/durum.ts`): reklam sayaçları, verilen işlem kimlikleri, kalıcı haklar. */
  gelir: GelirDurumu;
  kozmetik: {
    /** Sahip olunan kozmetik kimlikleri (paketlerden; eşgüçlü eklenir). */
    sahip: string[];
  };
}

/** Şimdiki şema. */
export type Kayit = KayitV2;

/** Rastgele oyuncu kimliği (UUID v4). `crypto.randomUUID` yoksa (güvensiz bağlam) elle üretir. */
export function rastgeleKimlik(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Varsayılan ayarlar. */
export function varsayilanAyarlar(): AyarlarV1 {
  return {
    dil: null,
    ses: 0.8,
    muzik: 0.6,
    titresim: true,
    hareketAzalt: false,
    solEl: false,
    yaziOlcek: 1,
    ustaKipi: false,
  };
}

/** Yepyeni kayıt. */
export function yeniKayit(simdi: Date = new Date()): Kayit {
  return {
    surum: 2,
    yazimSayaci: 0,
    olusturma: simdi.toISOString(),
    oyuncu: { kimlik: rastgeleKimlik(), takmaAd: '' },
    ayarlar: varsayilanAyarlar(),
    ilerleme: {},
    sonSeviye: null,
    surenOturum: null,
    ekonomi: { isik: BASLANGIC.isik, ipucu: BASLANGIC.ipucu, seriDondurucu: BASLANGIC.seriDondurucu },
    seriler: { kusursuz: { kademe: 0, sayac: 0, kayip: 0 }, giris: { gun: 0, sonGunUtc: null } },
    album: { acilan: [], secili: null },
    gunluk: {},
    basarimlar: { acilan: {}, sayaclar: {} },
    gorevler: { gun: null, liste: [] },
    sonSurumGoruldu: null,
    gunlukHaklar: {
      seriKurtarma: { gun: null, sayi: 0 },
      yardimEli: { gun: null, sayi: 0 },
      gunlukHediye: { gun: null, sayi: 0 },
      gunlukHediyeReklam: { gun: null, sayi: 0 },
    },
    gelir: yeniGelirDurumu(),
    kozmetik: { sahip: [] },
  };
}

// ---------- tamamlama ve doğrulama ----------

type Nesne = Record<string, unknown>;

/** Düz nesne mi (dizi ve null değil)? */
export function nesneMi(x: unknown): x is Nesne {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function eksikleriDoldur(hedef: Nesne, varsayilan: Nesne): void {
  for (const [k, v] of Object.entries(varsayilan)) {
    if (!(k in hedef) || hedef[k] === undefined) {
      hedef[k] = v;
    } else if (nesneMi(v) && nesneMi(hedef[k]) && Object.keys(v).length > 0) {
      eksikleriDoldur(hedef[k] as Nesne, v);
    }
  }
}

/** Bir `GunlukHak` değeri biçimce geçerli mi (kayitDenetle ile aynı ölçüt). */
function gecerliHak(v: unknown): boolean {
  return (
    nesneMi(v) &&
    (v.gun === null || (typeof v.gun === 'number' && Number.isFinite(v.gun))) &&
    typeof v.sayi === 'number' &&
    Number.isFinite(v.sayi) &&
    v.sayi >= 0
  );
}

/**
 * Eksik alanları varsayılanla doldurur (yerinde). Bilinmeyen alanlara dokunmaz,
 * var olan değerleri değiştirmez (bozuk hediye hakları hariç: varsayılana düşer). Kimlik eksikse yeni kimlik üretir.
 */
export function kayitTamamla(ham: Nesne, simdi: Date = new Date()): Nesne {
  eksikleriDoldur(ham, yeniKayit(simdi) as unknown as Nesne);
  // Gelir alanı Ajan 21'in hoşgörülü okuyucusundan geçer: bozuk alt alanlar varsayılana düşer,
  // geçerli sahiplikler ve işlem kimlikleri korunur, bilinmeyen alt alanlar kalır.
  ham.gelir = { ...(nesneMi(ham.gelir) ? ham.gelir : {}), ...gelirDurumuOku(ham.gelir) };
  // Hediye hakları V2'ye sonradan girdi; şemadan önce meta katmanı bunları denetimsiz yazıyordu.
  // Bozuk bir değer bütün kaydı geçersiz kılmasın: varsayılana (alınmadı) düşer.
  const gh = ham.gunlukHaklar;
  if (nesneMi(gh)) {
    for (const ad of ['gunlukHediye', 'gunlukHediyeReklam'] as const) {
      if (!gecerliHak(gh[ad])) gh[ad] = { gun: null, sayi: 0 };
    }
  }
  return ham;
}

/** `gunlukHaklar` içindeki bütün haklar (denetim sırası). */
export const GUNLUK_HAK_ADLARI = ['seriKurtarma', 'yardimEli', 'gunlukHediye', 'gunlukHediyeReklam'] as const;

const sayiMi = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const metinMi = (x: unknown): x is string => typeof x === 'string';
const mantikMi = (x: unknown): x is boolean => typeof x === 'boolean';
const metinYaDaNull = (x: unknown) => x === null || metinMi(x);

/**
 * Tamamlanmış (en yeni sürümdeki) bir kaydı denetler. Hata listesi döner (boş = geçerli).
 * Yalnızca bilinen alanların türüne bakar; bilinmeyen alanlar serbesttir.
 */
export function kayitDenetle(x: unknown): string[] {
  const h: string[] = [];
  const bak = (kosul: boolean, yol: string) => {
    if (!kosul) h.push(yol);
  };
  if (!nesneMi(x)) return ['kök'];
  bak(x.surum === KAYIT_SURUM, 'surum');
  bak(sayiMi(x.yazimSayaci) && x.yazimSayaci >= 0, 'yazimSayaci');
  bak(metinMi(x.olusturma), 'olusturma');

  const o = x.oyuncu;
  if (nesneMi(o)) {
    bak(metinMi(o.kimlik) && o.kimlik.length > 0, 'oyuncu.kimlik');
    bak(metinMi(o.takmaAd), 'oyuncu.takmaAd');
  } else h.push('oyuncu');

  const a = x.ayarlar;
  if (nesneMi(a)) {
    bak(metinYaDaNull(a.dil), 'ayarlar.dil');
    bak(sayiMi(a.ses) && a.ses >= 0 && a.ses <= 1, 'ayarlar.ses');
    bak(sayiMi(a.muzik) && a.muzik >= 0 && a.muzik <= 1, 'ayarlar.muzik');
    for (const k of ['titresim', 'hareketAzalt', 'solEl', 'ustaKipi'] as const) bak(mantikMi(a[k]), `ayarlar.${k}`);
    bak(sayiMi(a.yaziOlcek) && a.yaziOlcek >= YAZI_OLCEK_EN_AZ && a.yaziOlcek <= YAZI_OLCEK_EN_COK, 'ayarlar.yaziOlcek');
  } else h.push('ayarlar');

  if (nesneMi(x.ilerleme)) {
    for (const [id, s] of Object.entries(x.ilerleme)) {
      const ok =
        nesneMi(s) &&
        sayiMi(s.yildiz) &&
        Number.isInteger(s.yildiz) &&
        s.yildiz >= 0 &&
        s.yildiz <= 3 &&
        mantikMi(s.cozuldu) &&
        sayiMi(s.deneme) &&
        s.deneme >= 0;
      bak(ok, `ilerleme.${id}`);
    }
  } else h.push('ilerleme');

  bak(metinYaDaNull(x.sonSeviye), 'sonSeviye');

  const so = x.surenOturum;
  if (so !== null) {
    bak(
      nesneMi(so) && metinMi(so.seviyeId) && nesneMi(so.anlik) && sayiMi(so.anlik.surum) && metinMi(so.anlik.seviyeId),
      'surenOturum',
    );
  }

  const e = x.ekonomi;
  if (nesneMi(e)) {
    for (const k of ['isik', 'ipucu', 'seriDondurucu'] as const) bak(sayiMi(e[k]) && e[k] >= 0, `ekonomi.${k}`);
  } else h.push('ekonomi');

  const sr = x.seriler;
  if (nesneMi(sr) && nesneMi(sr.kusursuz) && nesneMi(sr.giris)) {
    bak(
      sayiMi(sr.kusursuz.kademe) && sayiMi(sr.kusursuz.sayac) && sayiMi(sr.kusursuz.kayip) && sr.kusursuz.kayip >= 0,
      'seriler.kusursuz',
    );
    bak(sayiMi(sr.giris.gun) && metinYaDaNull(sr.giris.sonGunUtc), 'seriler.giris');
  } else h.push('seriler');

  const al = x.album;
  if (nesneMi(al)) {
    bak(Array.isArray(al.acilan) && al.acilan.every(metinMi), 'album.acilan');
    bak(metinYaDaNull(al.secili), 'album.secili');
  } else h.push('album');

  if (nesneMi(x.gunluk)) {
    for (const [gun, z] of Object.entries(x.gunluk)) {
      const ok = nesneMi(z) && Object.values(z).every((s) => nesneMi(s) && sayiMi(s.sureMs) && sayiMi(s.hata));
      bak(ok, `gunluk.${gun}`);
    }
  } else h.push('gunluk');

  const b = x.basarimlar;
  if (nesneMi(b) && nesneMi(b.acilan) && nesneMi(b.sayaclar)) {
    bak(Object.values(b.acilan).every(metinMi), 'basarimlar.acilan');
    bak(Object.values(b.sayaclar).every(sayiMi), 'basarimlar.sayaclar');
  } else h.push('basarimlar');

  const g = x.gorevler;
  if (nesneMi(g)) {
    bak(metinYaDaNull(g.gun), 'gorevler.gun');
    bak(
      Array.isArray(g.liste) &&
        g.liste.every((v) => nesneMi(v) && metinMi(v.id) && sayiMi(v.ilerleme) && mantikMi(v.tamam) && mantikMi(v.odulAlindi)),
      'gorevler.liste',
    );
  } else h.push('gorevler');

  bak(metinYaDaNull(x.sonSurumGoruldu), 'sonSurumGoruldu');

  const gh = x.gunlukHaklar;
  if (nesneMi(gh)) {
    for (const ad of GUNLUK_HAK_ADLARI) {
      const v = gh[ad];
      bak(gecerliHak(v), `gunlukHaklar.${ad}`);
    }
  } else h.push('gunlukHaklar');

  const ge = x.gelir;
  bak(
    nesneMi(ge) && Array.isArray(ge.sahipOlunan) && Array.isArray(ge.verilenIslemler) && nesneMi(ge.gunluk),
    'gelir',
  );

  const kz = x.kozmetik;
  bak(nesneMi(kz) && Array.isArray(kz.sahip) && kz.sahip.every(metinMi), 'kozmetik');
  return h;
}
