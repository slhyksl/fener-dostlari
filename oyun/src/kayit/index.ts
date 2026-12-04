// Kayıt modülünün dışa açık yüzü (Ajan 16). Ayrıntı: BENIOKU.md
import { GELIR_DEPO_ANAHTARI } from '../gelir/durum.ts';
import { depoSec } from './depo.ts';
import { V0_AYAR_ANAHTARI, V0_ILERLEME_ANAHTARI } from './gecis.ts';
import { KayitYoneticisi, type V0Metinleri, type YuklemeSonucu } from './yonetici.ts';

export { BellekDeposu, IndexedDbDeposu, YerelDepo, depoSec, type KayitDeposu, type DepoOrtami } from './depo.ts';
export {
  GecisHatasi,
  V0_AYAR_ANAHTARI,
  V0_ILERLEME_ANAHTARI,
  V1_META_SAYACLARI,
  enYeniyeTasi,
  enYeniyeTasiOnararak,
  gecisler,
  ileriSurumuOku,
  v0Ayristir,
  type KayitV0,
  type OnarimSonucu,
} from './gecis.ts';
export { gelirBirlestir, kayitGelirDeposu, kozmetikEkle, type GelirKaydi } from './gelir.ts';
export {
  BASLANGIC,
  KAYIT_SURUM,
  kayitDenetle,
  kayitOnar,
  yeniKayit,
  type AyarlarV1,
  type GorevKaydi,
  type GunlukHak,
  type GunlukSonuc,
  type Kayit,
  type KayitV1,
  type KayitV2,
  type SeviyeIlerlemesi,
  YAZI_OLCEK_EN_AZ,
  YAZI_OLCEK_EN_COK,
} from './sema.ts';
export { YEDEK_TURU, kayittanYedek, yedektenKayit } from './yedek.ts';
export { KURTARMA_ONCESI_ONEK, KayitYoneticisi, type V0Metinleri, type YuklemeKaynagi, type YuklemeSonucu } from './yonetici.ts';

/** Tarayıcıda K1 geçici verisini okur. Silmez (geçişten sonra da yerinde kalır). */
function tarayicidaV0Oku(): V0Metinleri {
  try {
    const d = globalThis.localStorage;
    if (d) return { ilerleme: d.getItem(V0_ILERLEME_ANAHTARI), ayarlar: d.getItem(V0_AYAR_ANAHTARI) };
  } catch {
    /* erişim yok */
  }
  return { ilerleme: null, ayarlar: null };
}

/** Tarayıcıda kayıt V2 öncesi gelir durumunu (`fd.gelir`) okur. Silmez. Yoksa ya da çözülemezse null. */
function tarayicidaEskiGelirOku(): unknown {
  try {
    const m = globalThis.localStorage?.getItem(GELIR_DEPO_ANAHTARI);
    return m ? (JSON.parse(m) as unknown) : null;
  } catch {
    return null;
  }
}

/**
 * Tarayıcıda kaydı başlatır: depoyu seçer, kaydı yükler (gerekirse geçirir ya da kurtarır),
 * sayfa gizlenince yazmayı bağlar. Asla hata atmaz.
 */
export async function kayitBaslat(): Promise<{ yonetici: KayitYoneticisi; sonuc: YuklemeSonucu }> {
  const depo = await depoSec();
  const yonetici = new KayitYoneticisi(depo, { v0Oku: tarayicidaV0Oku, eskiGelirOku: tarayicidaEskiGelirOku });
  const sonuc = await yonetici.yukle();
  if (typeof document !== 'undefined' && typeof window !== 'undefined') yonetici.sayfaGizlenincekiYaziyaBagla();
  return { yonetici, sonuc };
}
