// Güncelleme için "güvenli an" kararı (Ajan 17; K2 B2). DOM'suz; Node testinde çalışır.
// Güvenli an: harita / albüm ekranı, yeni seviyenin ilk anı (hamle yok) ya da sonuç penceresi kapandıktan sonra.
// Kutlama, sonuç penceresi, herhangi bir pencere ya da geçiş reklamı sürerken güvenli değildir (şartname 2.8, 4.1).

/** Ekrandaki oyunun güvenli an için gereken durumu (`OyunEkrani`). */
export interface GuvenliAnOyunu {
  /** En az bir hamle yapılmış ve çözülmemiş. */
  readonly ortasinda: boolean;
  /** Oyun ekranının penceresi (sonuç, kalp bitti) ya da kutlama açık. */
  readonly pencereAcik: boolean;
  /** Seviye çözüldü; ekran hâlâ duruyorsa kutlama ya da sonuç penceresi sürüyor demektir. */
  readonly cozuldu: boolean;
}

export interface GuvenliAnDurumu {
  /** Uygulamanın açtığı pencere sayısı (menü, yenilikler, ödeme...). */
  acikPencere: number;
  /** DOM'da pencere perdesi var mı. */
  perdeVar: boolean;
  /** Bitiş ekranından çıkılıyor (geçiş reklamı sürebilir). */
  bitistenCikiliyor: boolean;
  /** Ekrandaki seviye (harita / albümdeyken null). */
  oyun: GuvenliAnOyunu | null;
}

/** Sayfayı yenilemek (güncelleme) şimdi oyuncunun bir anını bölmez mi? */
export function guvenliAnKarari(d: GuvenliAnDurumu): boolean {
  if (d.acikPencere > 0 || d.perdeVar || d.bitistenCikiliyor) return false;
  const o = d.oyun;
  if (!o) return true;
  return !o.pencereAcik && !o.cozuldu && !o.ortasinda;
}
