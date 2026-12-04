// Gelir katmanının ince tarayıcı kabuğu (Ajan 21): sahte reklamın DOM görünümü, localStorage deposu,
// web sağlayıcılarıyla kurulmuş yönetici. Mantık burada değil, DOM'suz dosyalardadır.
// Oyuncunun gördüğü metinler oyun/src/dil/ dosyalarından gelir (`gelir.*` anahtarları).
import { t } from '../dil/dil.ts';
import { pencereAc } from '../arayuz/pencere.ts';
import type { UzakAyar } from '../guncelleme/uzakSema.ts';
import { reklamAyariOlustur, urunKatalogu } from './ayar.ts';
import { GELIR_DEPO_ANAHTARI } from './durum.ts';
import { sahteReklamSaglayici, type SahteReklamGorunumu } from './sahteReklam.ts';
import { sahteSatinAlma } from './sahteSatinAlma.ts';
import type { OdulluKullanim } from './tipler.ts';
import { gelirYoneticisiOlustur, type GelirDeposu, type GelirYoneticisi, type Teslimat } from './yonetici.ts';

/** Sahte reklam penceresi: başlıkta "Test reklamı", kapatma düğmesi baştan görünür (pencere.ts), süre çubuğu. */
export const domReklamGorunumu: SahteReklamGorunumu = {
  ac({ tur, sureMs, kapaninca }) {
    let kodlaKapandi = false;
    const p = pencereAc({
      baslik: t('gelir.test.baslik'),
      kapatilabilir: true,
      sinif: 'pencere-reklam',
      kapaninca: () => {
        if (!kodlaKapandi) kapaninca();
      },
    });
    const m = document.createElement('p');
    m.textContent = t(tur === 'odullu' ? 'gelir.test.odullu' : 'gelir.test.gecis');
    const cubuk = document.createElement('div');
    cubuk.className = 'reklam-cubuk';
    cubuk.style.setProperty('--sure', `${sureMs}ms`);
    cubuk.appendChild(document.createElement('span'));
    p.govde.append(m, cubuk);
    return {
      kapat() {
        kodlaKapandi = true;
        p.kapat();
      },
    };
  },
};

const DEPO_ANAHTARI = GELIR_DEPO_ANAHTARI;

/** Eski localStorage deposu (kayıt V2 öncesi). Yeni kurulumda `depo` olarak `kayitGelirDeposu(yonetici)` verilir. Erişilemezse null (gizli kip): durum yalnızca bellekte tutulur. */
export function yerelGelirDeposu(): GelirDeposu | null {
  try {
    const d = globalThis.localStorage;
    if (!d) return null;
    return {
      oku() {
        const m = d.getItem(DEPO_ANAHTARI);
        return m ? (JSON.parse(m) as unknown) : null;
      },
      yaz(x) {
        d.setItem(DEPO_ANAHTARI, JSON.stringify(x));
      },
    };
  } catch {
    return null;
  }
}

export interface TarayiciGeliriSecenekleri {
  /** uzak.ts'in doğruladığı ayarın reklam alanı; yoksa ekonomi.json değerleri. */
  uzakReklam?: UzakAyar['reklam'] | null;
  odulVer: (kullanim: OdulluKullanim, islemKimligi: string) => void;
  teslimEt: (t: Teslimat) => void;
  /**
   * Durumun saklandığı yer. Önerilen: `kayitGelirDeposu(kayitYoneticisi)` (`kayit/index.ts`; yedekle taşınır).
   * Verilmezse eski localStorage deposu (`yerelGelirDeposu`).
   */
  depo?: GelirDeposu | null;
  /** Satın alma etkin mi; varsayılan yalnızca geliştirme kipi (`import.meta.env.DEV`). */
  satinAlmaEtkin?: boolean;
}

/** Web sürümünün gelir yöneticisi: sahte reklam (her zaman), sahte satın alma (yalnızca geliştirmede). */
export function tarayiciGeliri(s: TarayiciGeliriSecenekleri): GelirYoneticisi {
  const katalog = urunKatalogu();
  return gelirYoneticisiOlustur({
    reklam: sahteReklamSaglayici({ gorunum: domReklamGorunumu }),
    satinAlma: sahteSatinAlma({
      etkin: s.satinAlmaEtkin ?? import.meta.env?.DEV === true,
      kalicilar: katalog.filter((u) => u.kalici).map((u) => u.id),
    }),
    ayar: reklamAyariOlustur(s.uzakReklam ?? null),
    katalog,
    depo: s.depo !== undefined ? s.depo : yerelGelirDeposu(),
    odulVer: s.odulVer,
    teslimEt: s.teslimEt,
  });
}
