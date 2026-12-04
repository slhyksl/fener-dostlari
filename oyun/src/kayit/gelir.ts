// Gelir durumu ve kozmetik sahipliğinin kayıtla bağı (Ajan 16). Kayıt V2'den beri gelir durumu oyuncu kaydında
// durur ve yedekle taşınır. Kural: satın alınmış hiçbir şey ve verilmiş hiçbir işlem kimliği birleştirmede kaybolmaz.
import { VERILEN_ISLEM_EN_COK, gelirDurumuOku, type GelirDurumu } from '../gelir/durum.ts';
import type { GelirDeposu } from '../gelir/yonetici.ts';
import type { Kayit } from './sema.ts';

const enBuyuk = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.max(a, b));

/**
 * İki gelir durumunu birleştirir (saf; `ana` öncelikli). Sahip olunan ürünler ve verilen işlem kimlikleri birleşim;
 * oturum sayısı ve son reklam zamanları en büyük; günlük sayaç daha yeni günden, aynı günse sayaç başına en büyük.
 * Aynı girdiyle tekrar çağrılması sonucu değiştirmez (eşgüçlü).
 */
export function gelirBirlestir(anaHam: unknown, ekHam: unknown): GelirDurumu {
  const ana = gelirDurumuOku(anaHam);
  const ek = gelirDurumuOku(ekHam);
  const d = structuredClone(ana);
  d.oturumSayisi = Math.max(ana.oturumSayisi, ek.oturumSayisi);
  d.sonGecisMs = enBuyuk(ana.sonGecisMs, ek.sonGecisMs);
  d.sonOdulluMs = enBuyuk(ana.sonOdulluMs, ek.sonOdulluMs);
  if ((ek.sonGecisMs ?? -1) > (ana.sonGecisMs ?? -1)) d.sonGecistenBeriSeviye = ek.sonGecistenBeriSeviye;

  const ag = ana.gunluk.gun;
  const eg = ek.gunluk.gun;
  if (eg !== null && (ag === null || eg > ag)) d.gunluk = structuredClone(ek.gunluk);
  else if (eg !== null && eg === ag) {
    d.gunluk.gecis = Math.max(ana.gunluk.gecis, ek.gunluk.gecis);
    d.gunluk.odullu = Math.max(ana.gunluk.odullu, ek.gunluk.odullu);
    for (const [k, v] of Object.entries(ek.gunluk.kullanim) as [keyof GelirDurumu['gunluk']['kullanim'], number][])
      d.gunluk.kullanim[k] = Math.max(d.gunluk.kullanim[k] ?? 0, v);
    d.gunluk.baglamlar = [...new Set([...ana.gunluk.baglamlar, ...ek.gunluk.baglamlar])];
  }

  const islemler = [...new Set([...ek.verilenIslemler, ...ana.verilenIslemler])];
  d.verilenIslemler = islemler.slice(-VERILEN_ISLEM_EN_COK);
  d.sahipOlunan = [...new Set([...ana.sahipOlunan, ...ek.sahipOlunan])];
  return d;
}

/** Kozmetikleri sahip olunanlara eşgüçlü ekler (yerinde). Yeni eklenenleri döner. Geri yükleme aynı kimlikleri yeniden verebilir. */
export function kozmetikEkle(k: Pick<Kayit, 'kozmetik'>, kimlikler: readonly string[]): string[] {
  const var_ = new Set(k.kozmetik.sahip);
  const yeni: string[] = [];
  for (const id of kimlikler) {
    if (typeof id !== 'string' || id === '' || var_.has(id)) continue;
    var_.add(id);
    yeni.push(id);
    k.kozmetik.sahip.push(id);
  }
  return yeni;
}

/** KayitYoneticisi'nin gelir deposunun kullandığı kısmı. */
export interface GelirKaydi {
  readonly kayit: Kayit;
  degistir(f: (k: Kayit) => void): void;
  hemenYaz?(): Promise<void>;
}

/**
 * Gelir yöneticisine (`gelir/yonetici.ts`) verilecek depo: durumu oyuncu kaydının `gelir` alanında tutar.
 * Satın alma ve ödül teslimi kaybolmasın diye her yazım hemen diske gönderilir.
 */
export function kayitGelirDeposu(y: GelirKaydi): GelirDeposu {
  return {
    oku: () => structuredClone(y.kayit.gelir),
    yaz(d) {
      y.degistir((k) => {
        k.gelir = gelirDurumuOku(structuredClone(d));
      });
      void y.hemenYaz?.();
    },
  };
}
