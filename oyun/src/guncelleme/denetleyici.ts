// Otomatik güncelleme denetleyicisi (Ajan 19). Şartname 4.1:
// açılışta ve 10 dakikada bir surum.json denetlenir; yeni sürüm varsa servis çalışanı arka planda indirir;
// yeni SW hazır olunca oyuncu bir seviyenin ortasında değilken kayıt yazdırılır ve sayfa yenilenir.
// Tarayıcı nesneleri `ortam` ile verilir; testte sahteleri kullanılır.
import { guvenliAndaCalistir, GERCEK_ZAMANLAYICI, type GuvenliAnBekleyici, type Zamanlayici } from './guvenli.ts';
import { surumBilgisiDenetle, surumKarsilastir, type SurumBilgisi } from './surum.ts';

/** sw-mantik.ts BEKLEMEYI_ATLA ile aynı (test eşitliği denetler; ortak parça oluşmasın diye içe aktarılmaz). */
export const SW_BEKLEMEYI_ATLA = 'fd-beklemeyi-atla';
export const DENETIM_ARALIGI_MS = 10 * 60 * 1000;
export const GUVENLI_AN_ARALIGI_MS = 3000;

export type GuncellemeOlayi =
  | { tur: 'yeniSurum'; surum: string }
  | { tur: 'hazir'; surum: string | null }
  | { tur: 'yenileniyor'; surum: string | null }
  | { tur: 'hata'; nerede: string; ileti: string };

/** Servis çalışanı kaydının kullandığımız kadarı (ServiceWorkerRegistration ile uyumlu). */
export interface SwKaydi {
  readonly waiting: { postMessage(m: unknown): void } | null;
  readonly installing: { readonly state: string; addEventListener(t: 'statechange', f: () => void): void } | null;
  update(): Promise<unknown>;
  addEventListener(t: 'updatefound', f: () => void): void;
}

export interface SwKabi {
  readonly controller: unknown;
  register(url: string, s: { scope: string }): Promise<SwKaydi>;
  addEventListener(t: 'controllerchange', f: () => void): void;
}

export interface GuncellemeOrtami {
  /** surum.json çekici; ağ yoksa hata atar. */
  surumCek(): Promise<unknown>;
  /** Servis çalışanı desteği yoksa null. */
  sw: SwKabi | null;
  yenile(): void;
  zamanlayici: Zamanlayici;
  /** Oturum içi küçük bellek (SW'siz yenileme döngüsünü önlemek için). */
  oturum: { al(a: string): string | null; koy(a: string, d: string): void } | null;
}

export interface GuncellemeSecenekleri {
  /** Bu derlemenin sürümü (varsayılan: derleme anında gömülen surum.json). */
  yerelSurum?: string;
  /** Oyuncu bir seviyenin ortasında değilse ve pencere açık değilse true. */
  guvenliMi: () => boolean;
  /** Yenilemeden önce kaydı diske yazdırır (KayitYoneticisi.hemenYaz). */
  hemenYaz: () => Promise<void>;
  olay?: (o: GuncellemeOlayi) => void;
  ortam?: Partial<GuncellemeOrtami>;
  denetimAraligiMs?: number;
  guvenliAnAraligiMs?: number;
}

export interface GuncellemeDenetleyicisi {
  /** surum.json'u hemen denetler. Yeni sürüm varsa onun bilgisini döndürür. */
  simdiDenetle(): Promise<SurumBilgisi | null>;
  /** "Şimdi güvenli olabilir" bildirimi (ör. seviye bitiş ekranı açıldı); bekleyen yenileme varsa hemen dener. */
  guvenliAnBildir(): void;
  durdur(): void;
  /** Yeni sürüm indirildi ve güvenli an bekleniyor mu? */
  readonly bekliyor: boolean;
}

const OTURUM_ANAHTARI = 'fd.guncelleme.denenen';

declare const __OYUN_SURUM__: SurumBilgisi | undefined;

/** Derleme anında gömülen surum.json (vite.config.ts `define`). Testte ve geliştirmede yoksa 0.0.0. */
export function derlemeSurumu(): SurumBilgisi {
  const b = typeof __OYUN_SURUM__ !== 'undefined' ? __OYUN_SURUM__ : undefined;
  if (b && surumBilgisiDenetle(b).length === 0) return b;
  return { surum: '0.0.0', tarih: '1970-01-01', yenilikler: { tr: [], en: [] } };
}

function tarayiciOrtami(): GuncellemeOrtami {
  const g = globalThis as unknown as {
    navigator?: { serviceWorker?: SwKabi };
    location?: { reload(): void; href: string };
    sessionStorage?: Storage;
    fetch?: typeof fetch;
  };
  return {
    async surumCek() {
      if (!g.fetch || !g.location) throw new Error('fetch yok');
      const url = new URL('surum.json', g.location.href);
      url.searchParams.set('t', String(Date.now()));
      const y = await g.fetch(url.href, { cache: 'no-store' });
      if (!y.ok) throw new Error(`surum.json ${y.status}`);
      return y.json();
    },
    sw: import.meta.env?.PROD && g.navigator?.serviceWorker ? g.navigator.serviceWorker : null,
    yenile: () => g.location?.reload(),
    zamanlayici: GERCEK_ZAMANLAYICI,
    oturum: g.sessionStorage
      ? {
          al: (a) => {
            try {
              return g.sessionStorage!.getItem(a);
            } catch {
              return null;
            }
          },
          koy: (a, d) => {
            try {
              g.sessionStorage!.setItem(a, d);
            } catch {
              // yer yok / gizli kip: yok say
            }
          },
        }
      : null,
  };
}

/**
 * Güncelleme döngüsünü başlatır (açılışta bir kez çağrılır). Asla hata atmaz; hatalar `olay` ile bildirilir.
 */
export function guncellemeBaslat(s: GuncellemeSecenekleri): GuncellemeDenetleyicisi {
  const o: GuncellemeOrtami = { ...tarayiciOrtami(), ...s.ortam };
  const yerel = s.yerelSurum ?? derlemeSurumu().surum;
  const bildir = (x: GuncellemeOlayi): void => {
    try {
      s.olay?.(x);
    } catch {
      // arayüz hatası denetleyiciyi durdurmaz
    }
  };
  const hata = (nerede: string, e: unknown): void => bildir({ tur: 'hata', nerede, ileti: e instanceof Error ? e.message : String(e) });

  let kayit: SwKaydi | null = null;
  let kayitSozu: Promise<SwKaydi | null> = Promise.resolve(null);
  let hedefSurum: string | null = null;
  let bekleyici: GuvenliAnBekleyici | null = null;
  let yenileniyor = false;
  let durdu = false;
  let denetimKimligi: unknown = null;

  const yenilemeyiYap = async (): Promise<void> => {
    if (yenileniyor || durdu) return;
    yenileniyor = true;
    try {
      await s.hemenYaz();
    } catch (e) {
      // Kayıt yazılamadıysa yenileme yapılmaz: ilerleme her şeyden önce gelir.
      hata('hemenYaz', e);
      yenileniyor = false;
      bekleyici = null;
      return;
    }
    bildir({ tur: 'yenileniyor', surum: hedefSurum });
    const bekleyen = kayit?.waiting ?? null;
    if (o.sw && bekleyen) {
      // controllerchange gelince yenilenir; gelmezse kısa süre sonra yine yenilenir.
      o.zamanlayici.zamanla(() => o.yenile(), 3000);
      bekleyen.postMessage({ tur: SW_BEKLEMEYI_ATLA });
    } else {
      if (hedefSurum) o.oturum?.koy(OTURUM_ANAHTARI, hedefSurum);
      o.yenile();
    }
  };

  const hazir = (): void => {
    if (durdu || bekleyici || yenileniyor) return;
    bildir({ tur: 'hazir', surum: hedefSurum });
    bekleyici = guvenliAndaCalistir(s.guvenliMi, () => void yenilemeyiYap(), {
      aralikMs: s.guvenliAnAraligiMs ?? GUVENLI_AN_ARALIGI_MS,
      zamanlayici: o.zamanlayici,
    });
  };

  if (o.sw) {
    const kap = o.sw;
    // İlk kurulumda (controller yok) yeni SW sayfayı üstlenir; yenilemeye gerek yok.
    const ilkKurulum = !kap.controller;
    kap.addEventListener('controllerchange', () => {
      if (yenileniyor) o.yenile();
    });
    kayitSozu = kap
      .register('./sw.js', { scope: './' })
      .then((k) => {
        kayit = k;
        if (k.waiting && !ilkKurulum) hazir();
        k.addEventListener('updatefound', () => {
          const yeni = k.installing;
          if (!yeni) return;
          yeni.addEventListener('statechange', () => {
            if (yeni.state === 'installed' && kap.controller) hazir();
          });
        });
        return k;
      })
      .catch((e: unknown) => {
        hata('register', e);
        return null;
      });
  }

  const simdiDenetle = async (): Promise<SurumBilgisi | null> => {
    if (durdu) return null;
    let ham: unknown;
    try {
      ham = await o.surumCek();
    } catch (e) {
      hata('surumCek', e); // çevrimdışı: sessizce sonraki denetime kalır
      return null;
    }
    const sorun = surumBilgisiDenetle(ham);
    if (sorun.length) {
      hata('surum.json', sorun.join('; '));
      return null;
    }
    const uzak = ham as SurumBilgisi;
    if (surumKarsilastir(uzak.surum, yerel) <= 0) return null;
    const ilkKez = hedefSurum !== uzak.surum;
    hedefSurum = uzak.surum;
    if (ilkKez) bildir({ tur: 'yeniSurum', surum: uzak.surum });
    const k = await kayitSozu;
    if (o.sw && k) {
      if (k.waiting) hazir();
      else {
        try {
          await k.update(); // yeni SW bulunursa updatefound → installed → hazir
        } catch (e) {
          hata('update', e);
        }
      }
    } else if (o.oturum?.al(OTURUM_ANAHTARI) !== uzak.surum) {
      // SW yok (eski tarayıcı / geliştirme): güvenli anda düz yenileme. Aynı oturumda aynı hedefe bir kez.
      hazir();
    }
    return uzak;
  };

  const dongu = (): void => {
    if (durdu) return;
    denetimKimligi = o.zamanlayici.zamanla(() => {
      void simdiDenetle().finally(dongu);
    }, s.denetimAraligiMs ?? DENETIM_ARALIGI_MS);
  };
  void simdiDenetle().finally(dongu);

  return {
    simdiDenetle,
    guvenliAnBildir: () => bekleyici?.dene(),
    durdur() {
      durdu = true;
      bekleyici?.iptal();
      if (denetimKimligi !== null) o.zamanlayici.iptal(denetimKimligi);
    },
    get bekliyor() {
      return bekleyici !== null && !bekleyici.bitti;
    },
  };
}
