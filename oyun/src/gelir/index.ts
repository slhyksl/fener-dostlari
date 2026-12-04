// Gelir katmanının dışa açık yüzü (Ajan 21). DOM'suz; tarayıcı kabuğu `./tarayici.ts` içindedir.
export * from './tipler.ts';
export { reklamAyariOlustur, urunKatalogu, ODULLU_SONRASI_EN_AZ_SANIYE, type ReklamAyari } from './ayar.ts';
export { GELIR_DEPO_ANAHTARI, gelirDurumuOku, yeniGelirDurumu, utcGunAnahtari, type GelirDurumu } from './durum.ts';
export {
  gecisKarari,
  odulluKarari,
  kalanOdullu,
  type ReklamAni,
  type OyunKipi,
  type GecisBaglami,
  type GecisRet,
  type OdulluIstek,
  type OdulluRet,
  type Karar,
} from './reklamPolitikasi.ts';
export {
  gelirYoneticisiOlustur,
  type GelirYoneticisi,
  type GelirSecenekleri,
  type GelirDeposu,
  type Teslimat,
  type OdulluSonuc,
  type SatinAlSonuc,
  type GeriYukleSonuc,
  type DukkanUrunu,
} from './yonetici.ts';
export { sahteReklamSaglayici, SAHTE_REKLAM_MS, type SahteReklamGorunumu } from './sahteReklam.ts';
export { sahteSatinAlma } from './sahteSatinAlma.ts';
