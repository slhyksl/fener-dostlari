// Reklam sıklık kuralları (Ajan 21). Saf fonksiyonlar: zaman ve gün dışarıdan verilir.
// Kaynak: şartname 2.9, tasarim/ekonomi/ekonomi.md §7, magaza/uyumluluk/rapor.md d.
import type { ReklamAyari } from './ayar.ts';
import { bugununSayaci, type GelirDurumu } from './durum.ts';
import type { OdulluKullanim } from './tipler.ts';

/** Oyunun reklam sorulan anı. Geçiş reklamı yalnızca `seviyeBitisiSonrasi` anında gösterilebilir. */
export type ReklamAni =
  /** Oyuncu seviye bitiş ekranından ayrıldı (devam/menü dedi); sonraki seviye henüz başlamadı. */
  | 'seviyeBitisiSonrasi'
  | 'seviyeBasi'
  | 'seviyeOrtasi'
  | 'kalpBitti'
  | 'acilis'
  | 'menu';

/** Seviyenin türü. Günlük bulmaca ve etkinlik seviyelerinde geçiş reklamı yok. */
export type OyunKipi = 'yolculuk' | 'sonsuzOrman' | 'gunluk' | 'etkinlik';

export interface GecisBaglami {
  an: ReklamAni;
  /** Az önce biten seviyenin kipi. */
  kip: OyunKipi;
  /** Oyuncunun çözdüğü yolculuk seviyesi sayısı (az önce biten dahil). */
  cozulenSeviye: number;
  /** Geçiş reklamını kaldıran bir ürüne sahip mi. */
  reklamsiz: boolean;
}

export type GecisRet =
  | 'reklamsiz'
  | 'yanlisAn'
  | 'gunlukBulmaca'
  | 'etkinlik'
  | 'ilkOturum'
  | 'ilkSeviyeler'
  | 'sureDolmadi'
  | 'seviyeDolmadi'
  | 'odulluSonrasi'
  | 'gunlukSinir';

export type Karar<R> = { uygun: true } | { uygun: false; neden: R };

/**
 * Geçiş reklamı gösterilebilir mi? Kurallar sırayla (ilk tutan ret döner):
 * Reklamsız → yalnızca seviye bitişinden sonra → günlük bulmaca / etkinlik değil → ilk oturum değil →
 * ilk N seviye değil → son reklamdan beri ≥ enAzSaniye VE ≥ enAzSeviye → ödüllü reklamdan hemen sonra değil → günlük sınır.
 */
export function gecisKarari(ayar: ReklamAyari, d: GelirDurumu, b: GecisBaglami, simdiMs: number, gun: string): Karar<GecisRet> {
  const ret = (neden: GecisRet): Karar<GecisRet> => ({ uygun: false, neden });
  const g = ayar.gecis;
  if (b.reklamsiz) return ret('reklamsiz');
  if (b.an !== 'seviyeBitisiSonrasi') return ret('yanlisAn');
  if (b.kip === 'gunluk') return ret('gunlukBulmaca');
  if (b.kip === 'etkinlik') return ret('etkinlik');
  if (d.oturumSayisi <= 1) return ret('ilkOturum');
  if (b.cozulenSeviye <= g.ilkSeviyeSayisi) return ret('ilkSeviyeler');
  if (d.sonGecisMs !== null) {
    // Saat geri alınmışsa (simdi < son) süre dolmamış sayılır.
    if (simdiMs - d.sonGecisMs < g.enAzSaniye * 1000) return ret('sureDolmadi');
    if (d.sonGecistenBeriSeviye < g.enAzSeviye) return ret('seviyeDolmadi');
  }
  if (d.sonOdulluMs !== null && simdiMs - d.sonOdulluMs < g.odulluSonrasiEnAzSaniye * 1000) return ret('odulluSonrasi');
  if (bugununSayaci(d, gun).gecis >= g.gundeEnFazla) return ret('gunlukSinir');
  return { uygun: true };
}

export interface OdulluIstek {
  kullanim: OdulluKullanim;
  /** Oyuncu düğmeye kendisi bastı mı. Ödüllü reklam yalnızca oyuncu isteyince açılır. */
  oyuncuIstedi: boolean;
  /** Tek seferlik bağlam (ör. seviye bitişi kimliği); aynı bağlamda bugün ikinci ödül yok. */
  baglam?: string;
}

export type OdulluRet = 'oyuncuIstemedi' | 'gunlukSinir' | 'kullanimSiniri' | 'baglamKullanildi';

/** Ödüllü reklam açılabilir mi? (Reklamsız ürün ödüllü reklamı kapatmaz: isteğe bağlıdır ve kalır.) */
export function odulluKarari(ayar: ReklamAyari, d: GelirDurumu, i: OdulluIstek, gun: string): Karar<OdulluRet> {
  const ret = (neden: OdulluRet): Karar<OdulluRet> => ({ uygun: false, neden });
  if (i.oyuncuIstedi !== true) return ret('oyuncuIstemedi');
  const s = bugununSayaci(d, gun);
  if (s.odullu >= ayar.odullu.gundeEnFazla) return ret('gunlukSinir');
  const tavan = ayar.odullu.kullanimGundeEnFazla[i.kullanim];
  if (tavan !== undefined && (s.kullanim[i.kullanim] ?? 0) >= tavan) return ret('kullanimSiniri');
  if (i.baglam !== undefined && s.baglamlar.includes(baglamAnahtari(i.kullanim, i.baglam))) return ret('baglamKullanildi');
  return { uygun: true };
}

/** Bugün kalan ödüllü reklam hakkı (kullanım sınırı ve toplam sınırın küçüğü). Arayüz düğmeyi buna göre gösterir. */
export function kalanOdullu(ayar: ReklamAyari, d: GelirDurumu, kullanim: OdulluKullanim, gun: string): number {
  const s = bugununSayaci(d, gun);
  const toplam = ayar.odullu.gundeEnFazla - s.odullu;
  const tavan = ayar.odullu.kullanimGundeEnFazla[kullanim];
  const kullanimda = tavan === undefined ? Infinity : tavan - (s.kullanim[kullanim] ?? 0);
  return Math.max(0, Math.min(toplam, kullanimda));
}

export function baglamAnahtari(kullanim: OdulluKullanim, baglam: string): string {
  return `${kullanim}:${baglam}`;
}
