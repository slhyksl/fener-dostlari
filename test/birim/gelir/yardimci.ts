// Gelir testleri için yardımcılar: sahte saat, elle sürülen reklam sağlayıcısı, bellek deposu.
import type { GelirDurumu } from '../../../oyun/src/gelir/durum.ts';
import type { OdulluReklamSonucu, ReklamBildirimi, ReklamSaglayici, Zamanlayici } from '../../../oyun/src/gelir/tipler.ts';
import type { GelirDeposu } from '../../../oyun/src/gelir/yonetici.ts';

/** Elle ilerletilen saat ve zamanlayıcı. Başlangıç 2027-01-10T08:00:00Z. */
export function sahteSaat(baslangic = Date.UTC(2027, 0, 10, 8, 0, 0)) {
  let simdi = baslangic;
  let sayac = 0;
  const isler = new Map<number, { zaman: number; f: () => void }>();
  const z: Zamanlayici = {
    zamanla(f, ms) {
      const k = ++sayac;
      isler.set(k, { zaman: simdi + ms, f });
      return k;
    },
    iptal(k) {
      isler.delete(k as number);
    },
  };
  return {
    z,
    saat: () => simdi,
    bekleyen: () => isler.size,
    ilerle(ms: number) {
      const hedef = simdi + ms;
      for (;;) {
        const sira = [...isler.entries()].filter(([, v]) => v.zaman <= hedef).sort((a, b) => a[1].zaman - b[1].zaman)[0];
        if (!sira) break;
        isler.delete(sira[0]);
        simdi = sira[1].zaman;
        sira[1].f();
      }
      simdi = hedef;
    },
  };
}

/** Sonucu testin seçtiği reklam sağlayıcısı. */
export function elleReklam(odullu: () => OdulluReklamSonucu = () => ({ durum: 'tamamlandi', islemKimligi: `k${Math.random()}` })) {
  const kayit = { odullu: 0, gecis: 0, bildirimler: [] as ReklamBildirimi[] };
  const s: ReklamSaglayici = {
    ad: 'elle',
    bildirmeYolu: 'oyunIci',
    async odulluGoster() {
      kayit.odullu++;
      return odullu();
    },
    async gecisGoster() {
      kayit.gecis++;
      return { durum: 'gosterildi' };
    },
    async bildir(b) {
      kayit.bildirimler.push(b);
    },
  };
  return { s, kayit };
}

export function bellekDeposu(baslangic: unknown = null): GelirDeposu & { son: GelirDurumu | null; yazim: number } {
  const d = {
    son: null as GelirDurumu | null,
    yazim: 0,
    oku: () => baslangic,
    yaz(x: GelirDurumu) {
      d.son = JSON.parse(JSON.stringify(x));
      d.yazim++;
    },
  };
  return d;
}
