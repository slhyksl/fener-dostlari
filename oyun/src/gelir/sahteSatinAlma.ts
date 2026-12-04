// Sahte satın alma sağlayıcısı (Ajan 21). Yalnızca geliştirme kipinde etkin; üretim web sürümünde
// `etkin: false` olur ve arayüz satın alma düğmelerini gizler (karar: web'de gerçek ödeme yok).
// Para alınmaz, ağ yok. Sahip olunan kalıcı ürünler bu nesnenin belleğinde tutulur (geri yükleme denemesi için).
import type { MagazaUrunu, SahipOlunanIslem, SatinAlmaSaglayici, SatinAlmaSonucu, UrunKimligi } from './tipler.ts';

export interface SahteSatinAlmaSecenekleri {
  etkin: boolean;
  /** Kalıcı (geri yüklenebilir) ürün kimlikleri. */
  kalicilar: readonly UrunKimligi[];
  /** Testte sonucu seçmek için; varsayılan hep `tamamlandi`. */
  sonuc?: (id: UrunKimligi) => 'tamamlandi' | 'vazgecildi' | 'bekliyor' | 'hata';
  kimlikUret?: () => string;
}

export interface SahteSatinAlma extends SatinAlmaSaglayici {
  /** Onaylanan işlem kimlikleri (test için). */
  readonly onaylananlar: readonly string[];
  /** Bekleyen (onay bekleyen) işlemi tamamlar; sonraki `bekleyenler` çağrısında döner. */
  bekleyeniTamamla(id: UrunKimligi): string;
}

let sayac = 0;
const varsayilanKimlik = () => `sahte-alim-${Date.now().toString(36)}-${(++sayac).toString(36)}`;

export function sahteSatinAlma(s: SahteSatinAlmaSecenekleri): SahteSatinAlma {
  const kimlikUret = s.kimlikUret ?? varsayilanKimlik;
  const sahip: SahipOlunanIslem[] = [];
  const bekleyen: SahipOlunanIslem[] = [];
  const onaylananlar: string[] = [];
  const kalici = (id: string) => s.kalicilar.includes(id);

  return {
    ad: 'sahte',
    etkin: s.etkin,
    onaylananlar,
    async urunler(idler): Promise<MagazaUrunu[]> {
      // Sahte sağlayıcının fiyatı yok; arayüz kademe yerine "deneme" metni gösterir.
      return idler.map((id) => ({ id, fiyatMetni: null }));
    },
    async satinAl(id): Promise<SatinAlmaSonucu> {
      if (!s.etkin) return { durum: 'hata', neden: 'satın alma kapalı' };
      const r = s.sonuc?.(id) ?? 'tamamlandi';
      if (r === 'vazgecildi') return { durum: 'vazgecildi' };
      if (r === 'bekliyor') return { durum: 'bekliyor' };
      if (r === 'hata') return { durum: 'hata', neden: 'sahte hata' };
      const islemKimligi = kimlikUret();
      if (kalici(id)) sahip.push({ urunId: id, islemKimligi });
      return { durum: 'tamamlandi', urunId: id, islemKimligi };
    },
    async geriYukle() {
      if (!s.etkin) return [];
      return sahip.map((x) => ({ ...x }));
    },
    async onayla(islemKimligi) {
      if (!onaylananlar.includes(islemKimligi)) onaylananlar.push(islemKimligi);
      const i = bekleyen.findIndex((x) => x.islemKimligi === islemKimligi);
      if (i >= 0) bekleyen.splice(i, 1);
    },
    async bekleyenler() {
      return bekleyen.map((x) => ({ ...x }));
    },
    bekleyeniTamamla(id) {
      const islemKimligi = kimlikUret();
      bekleyen.push({ urunId: id, islemKimligi });
      if (kalici(id)) sahip.push({ urunId: id, islemKimligi });
      return islemKimligi;
    },
  };
}
