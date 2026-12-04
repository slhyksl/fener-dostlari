// Gelir ayarları (Ajan 21): ekonomi.json değerleri + uzak/ayar.json geçersiz kılması.
// Uzak değer şartname 2.9 tabanlarının altına inemez (REKLAM_SINIRLARI, uzakSema.ts): reklam uzaktan yalnızca seyrekleşir.
import ekonomi from '../../../tasarim/ekonomi/ekonomi.json';
import { REKLAM_SINIRLARI, type UzakAyar } from '../guncelleme/uzakSema.ts';
import type { OdulluKullanim, Urun, UrunIcerigi } from './tipler.ts';

export interface ReklamAyari {
  gecis: {
    /** Bu kadar seviye çözülene kadar (dahil) geçiş reklamı yok. */
    ilkSeviyeSayisi: number;
    /** İki geçiş reklamı arasında en az saniye. */
    enAzSaniye: number;
    /** İki geçiş reklamı arasında en az biten seviye. */
    enAzSeviye: number;
    gundeEnFazla: number;
    /** Ödüllü reklam bittikten sonra geçiş reklamı için en az saniye (peş peşe reklam yok; GP-ADS). */
    odulluSonrasiEnAzSaniye: number;
  };
  odullu: {
    gundeEnFazla: number;
    /** Kullanım başına günlük üst sınır; yoksa yalnızca toplam sınır geçerlidir. */
    kullanimGundeEnFazla: Partial<Record<OdulluKullanim, number>>;
  };
}

/**
 * Ödüllü reklamdan hemen sonra geçiş reklamı gösterilmez. Değer mühendislik seçimidir (Ajan 21);
 * ekonomi.json'da karşılığı yok. Değişirse `ofis/KARARLAR.md`'ye yazılır.
 */
export const ODULLU_SONRASI_EN_AZ_SANIYE = 60;

type Ham = Record<string, unknown>;
const nesneMi = (x: unknown): x is Ham => !!x && typeof x === 'object' && !Array.isArray(x);
const tamsayi = (x: unknown): number | null => (typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : null);

/** Bir değeri seç: önce uzak, sonra ekonomi, sonra taban; sonra tabana kıstır. */
function enAz(uzak: unknown, eko: unknown, taban: number): number {
  const v = tamsayi(uzak) ?? tamsayi(eko) ?? taban;
  return Math.max(v, taban);
}
function enCok(uzak: unknown, eko: unknown, tavan: number): number {
  const v = tamsayi(uzak) ?? tamsayi(eko) ?? tavan;
  return Math.min(v, tavan);
}

/**
 * Reklam ayarını kurar. `uzak` geçerli bir uzak ayarın `reklam` alanıdır (uzak.ts doğrulamış olmalı);
 * yine de her alan yeniden kıstırılır: hiçbir girdi 2.9 tabanlarını delemez.
 */
export function reklamAyariOlustur(uzak?: UzakAyar['reklam'] | null, eko: unknown = ekonomi): ReklamAyari {
  const e = nesneMi(eko) && nesneMi(eko.reklam) ? eko.reklam : {};
  const eg = nesneMi(e.gecis) ? e.gecis : {};
  const eo = nesneMi(e.odullu) ? e.odullu : {};
  const ug: Ham = nesneMi(uzak) && nesneMi(uzak.gecis) ? (uzak.gecis as unknown as Ham) : {};
  const uo: Ham = nesneMi(uzak) && nesneMi(uzak.odullu) ? (uzak.odullu as unknown as Ham) : {};
  const sg = REKLAM_SINIRLARI.gecis;
  const so = REKLAM_SINIRLARI.odullu;

  const kurtarma =
    nesneMi(eko) && nesneMi(eko.kusursuzSeri) && nesneMi(eko.kusursuzSeri.kurtarma) ? tamsayi(eko.kusursuzSeri.kurtarma.gundeEnFazla) : null;

  const kullanimGundeEnFazla: Partial<Record<OdulluKullanim, number>> = {
    seviyeSonuIkiKat: enCok(uo.seviyeSonuIkiKatGundeEnFazla, eo.seviyeSonuIkiKatGundeEnFazla, so.seviyeSonuIkiKatGundeEnFazlaEnCok),
    // Günlük hediye ekstrası günde bir kez (ekonomi.json kazanc.gunlukHediyeReklamEk tek seferlik).
    gunlukHediye: 1,
  };
  if (kurtarma !== null) kullanimGundeEnFazla.seriKurtarma = kurtarma;

  return {
    gecis: {
      ilkSeviyeSayisi: enAz(ug.ilkSeviyeSayisi, eg.ilkSeviyeSayisi, sg.ilkSeviyeSayisiEnAz),
      enAzSaniye: enAz(ug.enAzSaniye, eg.enAzSaniye, sg.enAzSaniyeEnAz),
      enAzSeviye: enAz(ug.enAzSeviye, eg.enAzSeviye, sg.enAzSeviyeEnAz),
      gundeEnFazla: enCok(ug.gundeEnFazla, eg.gundeEnFazla, sg.gundeEnFazlaEnCok),
      odulluSonrasiEnAzSaniye: ODULLU_SONRASI_EN_AZ_SANIYE,
    },
    odullu: {
      gundeEnFazla: enCok(uo.gundeEnFazla, eo.gundeEnFazla, so.gundeEnFazlaEnCok),
      kullanimGundeEnFazla,
    },
  };
}

/** Ürün kataloğu (ekonomi.json `satinAlma.paketler`). Kalıcı = geçiş reklamını kapatır ya da kozmetik verir. */
export function urunKatalogu(eko: unknown = ekonomi): Urun[] {
  const s = nesneMi(eko) && nesneMi(eko.satinAlma) ? eko.satinAlma : {};
  const paketler = Array.isArray(s.paketler) ? s.paketler : [];
  const sonuc: Urun[] = [];
  for (const p of paketler) {
    if (!nesneMi(p) || typeof p.id !== 'string' || typeof p.fiyatKademesi !== 'string' || !nesneMi(p.icerik)) continue;
    const i = p.icerik;
    const icerik: UrunIcerigi = {};
    if (i.gecisReklamiKapali === true) icerik.gecisReklamiKapali = true;
    if (tamsayi(i.ipucu)) icerik.ipucu = i.ipucu as number;
    if (Array.isArray(i.kozmetik) && i.kozmetik.every((k) => typeof k === 'string')) icerik.kozmetik = [...(i.kozmetik as string[])];
    sonuc.push({
      id: p.id,
      fiyatKademesi: p.fiyatKademesi,
      icerik,
      kalici: !!icerik.gecisReklamiKapali || (icerik.kozmetik?.length ?? 0) > 0,
    });
  }
  return sonuc;
}
