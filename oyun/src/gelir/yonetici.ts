// Gelir yöneticisi (Ajan 21): politikayı, sağlayıcıları ve ödül/teslim akışını bir araya getirir. DOM'suz.
// Ödül yalnızca sağlayıcı "tamamlandi" dediğinde verilir; yarıda kapatılırsa ödül yok, ceza da yok.
// Her işlem kimliği bir kez ödüllenir (çift ödül önleme). Hiçbir yöntem hata atmaz.
import type { ReklamAyari } from './ayar.ts';
import { bugununSayaci, gelirDurumuOku, islemEkle, utcGunAnahtari, type GelirDurumu } from './durum.ts';
import {
  baglamAnahtari,
  gecisKarari,
  kalanOdullu,
  odulluKarari,
  type GecisBaglami,
  type GecisRet,
  type Karar,
  type OdulluIstek,
  type OdulluRet,
} from './reklamPolitikasi.ts';
import type {
  MagazaUrunu,
  OdulluKullanim,
  ReklamBildirimi,
  ReklamBildirmeYolu,
  ReklamSaglayici,
  SatinAlmaSaglayici,
  Urun,
  UrunKimligi,
} from './tipler.ts';

/** Gelir durumunun saklandığı yer (tarayıcıda localStorage; ileride oyuncu kaydı). */
export interface GelirDeposu {
  oku(): unknown;
  yaz(d: GelirDurumu): void;
}

/** Satın alınan ya da geri yüklenen ürünün oyuncuya teslimi. Meta katmanı uygular; kozmetik ve reklamsızlık eşgüçlü (idempotent) uygulanmalı. */
export interface Teslimat {
  urunId: UrunKimligi;
  islemKimligi: string;
  /** Verilecek ipucu (geri yüklemede her zaman 0: tüketilen kısım yeniden verilmez). */
  ipucu: number;
  kozmetik: string[];
  gecisReklamiKapali: boolean;
  geriYukleme: boolean;
}

export interface GelirSecenekleri {
  reklam: ReklamSaglayici;
  satinAlma: SatinAlmaSaglayici;
  ayar: ReklamAyari;
  katalog: Urun[];
  depo?: GelirDeposu | null;
  /** Şimdiki zaman (ms). Varsayılan Date.now. */
  saat?: () => number;
  /** Günlük sınırların gün anahtarı. Varsayılan UTC günü. */
  gunAnahtari?: (ms: number) => string;
  /** Ödüllü reklam ödülünü verir (meta katmanı). Hata atarsa ödül verilmemiş sayılır. */
  odulVer: (kullanim: OdulluKullanim, islemKimligi: string) => void;
  /** Satın alma teslimi (meta katmanı). Hata atarsa işlem onaylanmaz; mağaza yeniden teslim eder. */
  teslimEt: (t: Teslimat) => void;
}

export type OdulluSonuc =
  | { durum: 'odul'; islemKimligi: string }
  | { durum: 'yarida' }
  | { durum: 'reklamYok' }
  | { durum: 'sinir'; neden: OdulluRet }
  | { durum: 'mesgul' }
  | { durum: 'tekrar' }
  | { durum: 'hata'; neden: string };

export type SatinAlSonuc =
  | { durum: 'tamamlandi'; urunId: UrunKimligi }
  | { durum: 'kapali' }
  | { durum: 'zatenVar' }
  | { durum: 'bilinmeyenUrun' }
  | { durum: 'vazgecildi' }
  | { durum: 'bekliyor' }
  | { durum: 'mesgul' }
  | { durum: 'hata'; neden: string };

export type GeriYukleSonuc = { durum: 'tamam'; geriGelen: UrunKimligi[] } | { durum: 'kapali' } | { durum: 'hata'; neden: string };

export interface DukkanUrunu extends Urun {
  fiyatMetni: string | null;
  /** Kalıcı ürüne zaten sahip mi (düğme "Alındı" gösterir). */
  sahip: boolean;
}

export interface GelirYoneticisi {
  /** Durumun kopyası (salt okunur). */
  durum(): GelirDurumu;
  ayarGuncelle(ayar: ReklamAyari): void;
  /** Uygulama her açıldığında bir kez. İlk oturumda geçiş reklamı yok. */
  oturumBasladi(): void;
  /** Her biten seviyede bir kez (kip ne olursa olsun), geçiş reklamı sorulmadan önce. */
  seviyeBitti(): void;
  gecisUygunMu(b: GecisBaglami): Karar<GecisRet>;
  /** Kurallar izin verirse geçiş reklamını gösterir; gösterildiyse true. */
  gecisDene(b: GecisBaglami): Promise<boolean>;
  /** Oyuncunun düğmesinden çağrılır. */
  odulluIzle(i: OdulluIstek): Promise<OdulluSonuc>;
  kalanOdullu(kullanim: OdulluKullanim): number;
  reklamsizMi(): boolean;
  /** Satın alma düğmeleri ve "Satın almaları geri yükle" gösterilsin mi (üretim web'de false). */
  satinAlmaGorunur(): boolean;
  urunler(): Promise<DukkanUrunu[]>;
  satinAl(id: UrunKimligi): Promise<SatinAlSonuc>;
  /** "Satın almaları geri yükle" (Apple 3.1.1). */
  geriYukle(): Promise<GeriYukleSonuc>;
  /** Açılışta: teslim edilmemiş işlemleri teslim eder. Teslim edilen ürün sayısını döner. */
  bekleyenleriIsle(): Promise<number>;
  bildirmeYolu(): ReklamBildirmeYolu;
  /** Son gösterilen reklam (bildirme için); yoksa null. */
  sonReklam(): Omit<ReklamBildirimi, 'neden'> | null;
  /** "Uygunsuz reklamı bildir" (Apple 2.5.18). Son reklam yoksa ya da sağlayıcı desteklemiyorsa false. */
  reklamBildir(neden: ReklamBildirimi['neden']): Promise<boolean>;
}

export function gelirYoneticisiOlustur(s: GelirSecenekleri): GelirYoneticisi {
  const saat = s.saat ?? (() => Date.now());
  const gunAnahtari = s.gunAnahtari ?? utcGunAnahtari;
  let ayar = s.ayar;
  const d: GelirDurumu = gelirDurumuOku(okuGuvenli());
  let mesgul = false;
  let satinAlmaMesgul = false;
  let son: Omit<ReklamBildirimi, 'neden'> | null = null;

  function okuGuvenli(): unknown {
    try {
      return s.depo?.oku() ?? null;
    } catch {
      return null;
    }
  }
  function kaydet(): void {
    try {
      s.depo?.yaz(structuredClone(d));
    } catch {
      // depo yazılamadı: bu oturumda bellek durumu geçerli
    }
  }
  function gunuTazele(): string {
    const gun = gunAnahtari(saat());
    d.gunluk = bugununSayaci(d, gun);
    return gun;
  }
  const urunBul = (id: string) => s.katalog.find((u) => u.id === id);
  const reklamsizMi = () => d.sahipOlunan.some((id) => urunBul(id)?.icerik.gecisReklamiKapali === true);

  /** Tek bir işlemi teslim eder. true = bu çağrıda yeni teslim yapıldı. */
  async function teslim(urunId: string, islemKimligi: string, geriYukleme: boolean): Promise<boolean> {
    const u = urunBul(urunId);
    if (!u || !islemKimligi) return false;
    if (geriYukleme && !u.kalici) return false;
    const onceVerildi = d.verilenIslemler.includes(islemKimligi);
    if (onceVerildi && !geriYukleme) {
      // Tekrar gelen işlem: tüketilebilir kısmı yeniden verilmez; yalnızca onay yenilenir.
      await onayla(islemKimligi);
      return false;
    }
    s.teslimEt({
      urunId,
      islemKimligi,
      ipucu: geriYukleme ? 0 : (u.icerik.ipucu ?? 0),
      kozmetik: [...(u.icerik.kozmetik ?? [])],
      gecisReklamiKapali: u.icerik.gecisReklamiKapali === true,
      geriYukleme,
    });
    if (!onceVerildi) islemEkle(d, islemKimligi);
    if (u.kalici && !d.sahipOlunan.includes(urunId)) d.sahipOlunan.push(urunId);
    kaydet();
    await onayla(islemKimligi);
    return true;
  }
  async function onayla(islemKimligi: string): Promise<void> {
    try {
      await s.satinAlma.onayla(islemKimligi);
    } catch {
      // onaylanamadı: mağaza işlemi bekleyenlerde yeniden verir; çift ödülü verilenIslemler önler
    }
  }

  function gecisUygunMu(b: GecisBaglami): Karar<GecisRet> {
    const simdi = saat();
    return gecisKarari(ayar, d, { ...b, reklamsiz: b.reklamsiz || reklamsizMi() }, simdi, gunAnahtari(simdi));
  }

  return {
    durum: () => structuredClone(d),
    ayarGuncelle(a) {
      ayar = a;
    },
    oturumBasladi() {
      d.oturumSayisi += 1;
      kaydet();
    },
    seviyeBitti() {
      d.sonGecistenBeriSeviye += 1;
      kaydet();
    },
    gecisUygunMu,
    async gecisDene(b) {
      if (mesgul) return false;
      if (!gecisUygunMu(b).uygun) return false;
      mesgul = true;
      try {
        const r = await s.reklam.gecisGoster();
        if (r.durum !== 'gosterildi') return false;
        gunuTazele();
        d.sonGecisMs = saat();
        d.sonGecistenBeriSeviye = 0;
        d.gunluk.gecis += 1;
        son = { tur: 'gecis', reklamKimligi: null };
        kaydet();
        return true;
      } catch {
        return false;
      } finally {
        mesgul = false;
      }
    },
    async odulluIzle(i) {
      if (mesgul) return { durum: 'mesgul' };
      const k = odulluKarari(ayar, d, i, gunAnahtari(saat()));
      if (!k.uygun) return { durum: 'sinir', neden: k.neden };
      mesgul = true;
      try {
        let r;
        try {
          r = await s.reklam.odulluGoster({ kullanim: i.kullanim });
        } catch (e) {
          return { durum: 'hata', neden: String((e as Error)?.message ?? e) };
        }
        if (r.durum === 'yok') return { durum: 'reklamYok' };
        if (r.durum === 'hata') return { durum: 'hata', neden: r.neden };
        d.sonOdulluMs = saat();
        kaydet();
        if (r.durum === 'yarida') {
          son = { tur: 'odullu', reklamKimligi: null };
          return { durum: 'yarida' };
        }
        const kimlik = r.islemKimligi;
        son = { tur: 'odullu', reklamKimligi: kimlik || null };
        if (typeof kimlik !== 'string' || kimlik === '') return { durum: 'hata', neden: 'işlem kimliği yok' };
        if (d.verilenIslemler.includes(kimlik)) return { durum: 'tekrar' };
        try {
          s.odulVer(i.kullanim, kimlik);
        } catch (e) {
          return { durum: 'hata', neden: String((e as Error)?.message ?? e) };
        }
        gunuTazele();
        islemEkle(d, kimlik);
        d.gunluk.odullu += 1;
        d.gunluk.kullanim[i.kullanim] = (d.gunluk.kullanim[i.kullanim] ?? 0) + 1;
        if (i.baglam !== undefined) d.gunluk.baglamlar.push(baglamAnahtari(i.kullanim, i.baglam));
        kaydet();
        return { durum: 'odul', islemKimligi: kimlik };
      } finally {
        mesgul = false;
      }
    },
    kalanOdullu: (kullanim) => kalanOdullu(ayar, d, kullanim, gunAnahtari(saat())),
    reklamsizMi,
    satinAlmaGorunur: () => s.satinAlma.etkin,
    async urunler() {
      let magaza: MagazaUrunu[] = [];
      if (s.satinAlma.etkin) {
        try {
          magaza = await s.satinAlma.urunler(s.katalog.map((u) => u.id));
        } catch {
          magaza = [];
        }
      }
      return s.katalog.map((u) => ({
        ...u,
        icerik: { ...u.icerik, ...(u.icerik.kozmetik ? { kozmetik: [...u.icerik.kozmetik] } : {}) },
        fiyatMetni: magaza.find((m) => m.id === u.id)?.fiyatMetni ?? null,
        sahip: u.kalici && d.sahipOlunan.includes(u.id),
      }));
    },
    async satinAl(id) {
      if (!s.satinAlma.etkin) return { durum: 'kapali' };
      const u = urunBul(id);
      if (!u) return { durum: 'bilinmeyenUrun' };
      if (u.kalici && d.sahipOlunan.includes(id)) return { durum: 'zatenVar' };
      if (satinAlmaMesgul) return { durum: 'mesgul' };
      satinAlmaMesgul = true;
      try {
        const r = await s.satinAlma.satinAl(id);
        if (r.durum !== 'tamamlandi') return r;
        if (r.urunId !== id) return { durum: 'hata', neden: 'beklenmeyen ürün' };
        if (d.verilenIslemler.includes(r.islemKimligi)) {
          await onayla(r.islemKimligi);
          return { durum: 'hata', neden: 'işlem zaten teslim edildi' };
        }
        await teslim(id, r.islemKimligi, false);
        return { durum: 'tamamlandi', urunId: id };
      } catch (e) {
        return { durum: 'hata', neden: String((e as Error)?.message ?? e) };
      } finally {
        satinAlmaMesgul = false;
      }
    },
    async geriYukle() {
      if (!s.satinAlma.etkin) return { durum: 'kapali' };
      try {
        const liste = await s.satinAlma.geriYukle();
        const geriGelen: UrunKimligi[] = [];
        for (const x of liste) {
          const u = urunBul(x.urunId);
          if (!u?.kalici) continue;
          try {
            await teslim(x.urunId, x.islemKimligi, true);
            if (!geriGelen.includes(x.urunId)) geriGelen.push(x.urunId);
          } catch {
            // bu ürün teslim edilemedi; diğerleri sürer
          }
        }
        return { durum: 'tamam', geriGelen };
      } catch (e) {
        return { durum: 'hata', neden: String((e as Error)?.message ?? e) };
      }
    },
    async bekleyenleriIsle() {
      if (!s.satinAlma.etkin || !s.satinAlma.bekleyenler) return 0;
      let n = 0;
      try {
        for (const x of await s.satinAlma.bekleyenler()) {
          try {
            if (await teslim(x.urunId, x.islemKimligi, false)) n++;
          } catch {
            // teslim edilemedi: onaylanmadı, mağaza yeniden verir
          }
        }
      } catch {
        // mağazaya ulaşılamadı
      }
      return n;
    },
    bildirmeYolu: () => s.reklam.bildirmeYolu,
    sonReklam: () => (son ? { ...son } : null),
    async reklamBildir(neden) {
      if (!son || !s.reklam.bildir) return false;
      try {
        await s.reklam.bildir({ ...son, neden });
        return true;
      } catch {
        return false;
      }
    },
  };
}
