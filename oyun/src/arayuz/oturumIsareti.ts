// Oturum sayımı (Ajan 17; K2 B3). Sayfa yenilemesi (otomatik güncelleme ya da oyuncu) yeni oturum sayılmaz:
// sekmenin sessionStorage'ında işaret varsa aynı oturum sürüyordur. Yeni sekme / uygulamayı yeniden açmak yeni oturumdur.

export const OTURUM_ISARETI = 'fd.oturumSayildi';

/** sessionStorage'ın kullanılan kısmı (testte sahte). */
export type OturumDeposu = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Bu sayfa yüklemesi yeni bir oturum mu? İlk çağrıda işareti koyar. Depo yoksa ya da erişim hata verirse
 * (gizli kip, kapalı depolama) true döner: eski davranış (her açılış bir oturum).
 */
export function yeniOturumMu(depo: OturumDeposu | null | undefined): boolean {
  if (!depo) return true;
  try {
    if (depo.getItem(OTURUM_ISARETI) === '1') return false;
    depo.setItem(OTURUM_ISARETI, '1');
  } catch {
    return true;
  }
  return true;
}

/** Tarayıcının sessionStorage'ı (erişim engelliyse null). */
export function tarayiciOturumDeposu(): OturumDeposu | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}
