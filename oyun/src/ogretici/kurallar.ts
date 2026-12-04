// Kural tanıtımı (Ajan 12): her dünyanın kuralı, o dünyada ilk kez karşılaşıldığında tahtanın üstünde tek
// cümlelik bir kartla gösterilir (şartname 3.5: uzun yazı yok; kural öğretici tahtalarda yaparak öğrenilir).
// Bu dosya DOM'a bağlı değildir: hangi kart, ne zaman, hangi metin. Çizim kart.ts'tedir.

/** Kural adı (tasarim/kurallar.md §2–4). */
export type KuralAdi = 'temel' | 'kutuk' | 'su' | 'baykus' | 'ayna' | 'mum' | 'cit' | 'kovuk' | 'renk';

export interface KuralTanimi {
  ad: KuralAdi;
  /** Kuralın tanıtıldığı dünya. */
  dunya: number;
  /** Tek cümlelik açıklama (oyun/src/dil). */
  anahtar: string;
  /** Döngülü dokunuşlu dünyalarda parça türü değiştirme bilgisi. */
  dokunAnahtar?: string;
}

/** Bütün kurallar, tanıtım sırasıyla. */
export const KURALLAR: readonly KuralTanimi[] = [
  { ad: 'temel', dunya: 1, anahtar: 'ogretici.kural.temel' },
  { ad: 'kutuk', dunya: 1, anahtar: 'ogretici.kural.kutuk' },
  { ad: 'su', dunya: 2, anahtar: 'ogretici.kural.su' },
  { ad: 'baykus', dunya: 3, anahtar: 'ogretici.kural.baykus' },
  { ad: 'ayna', dunya: 4, anahtar: 'ogretici.kural.ayna' },
  { ad: 'mum', dunya: 5, anahtar: 'ogretici.kural.mum', dokunAnahtar: 'ogretici.dokunTur.mum' },
  { ad: 'cit', dunya: 6, anahtar: 'ogretici.kural.cit' },
  { ad: 'kovuk', dunya: 7, anahtar: 'ogretici.kural.kovuk' },
  { ad: 'renk', dunya: 8, anahtar: 'ogretici.kural.renk', dokunAnahtar: 'ogretici.dokunTur.renk' },
];

/** Kartın görüldüğünü tutan kayıt sayacının adı (`basarimlar.sayaclar`; bkz. kayitKoprusu). */
export function kuralSayacAdi(ad: KuralAdi): string {
  return `ogretici.kural.${ad}`;
}

export function kuralTanimi(ad: KuralAdi): KuralTanimi {
  return KURALLAR.find((k) => k.ad === ad)!;
}

/** Dünyanın tanıttığı yeni kural (Dünya 1'de sayılı kütük; temel kural parmak işaretiyle öğretilir). */
export function dunyaKurali(dunya: number): KuralTanimi | null {
  if (dunya === 1) return kuralTanimi('kutuk');
  return KURALLAR.find((k) => k.dunya === dunya) ?? null;
}

/** `dunya`ya kadar (o dahil) açılmış kurallar, tanıtım sırasıyla. */
export function acikKurallar(dunya: number): KuralTanimi[] {
  return KURALLAR.filter((k) => k.dunya <= Math.max(1, dunya));
}

/** Kural için gereken seviye bilgisi. */
export interface KuralSeviyesi {
  tahta: readonly string[];
  mumlar?: boolean;
  renkli?: boolean;
}

/** Seviyede bu kural görünüyor mu (hücre karakterleri: tasarim/seviyeler/SEMA.md). */
export function seviyedeKuralVar(s: KuralSeviyesi, ad: KuralAdi): boolean {
  const satir = s.tahta.join('');
  switch (ad) {
    case 'temel':
      return true;
    case 'kutuk':
      return /[0-4]/.test(satir);
    case 'su':
      return satir.includes('~');
    case 'baykus':
      return satir.includes('o');
    case 'ayna':
      return /[/\\]/.test(satir);
    case 'mum':
      return s.mumlar === true;
    case 'cit':
      return /[<>^v]/.test(satir);
    case 'kovuk':
      return /[a-h]/.test(satir);
    case 'renk':
      return s.renkli === true || /[AB]/.test(satir);
  }
}

/**
 * Bu seviyede gösterilecek kural kartı (yoksa null): seviyenin dünyasının yeni kuralı tahtada varsa ve
 * oyuncu kartı daha önce kapatmadıysa. D2–D8'de dünyanın ilk seviyesi; D1'de sayılı kütüğün ilk geldiği
 * seviye (1. seviyenin parmak işaretli öğreticisi değişmez, orada kütük yoktur).
 */
export function gosterilecekKart(s: KuralSeviyesi, dunya: number, goruldu: (ad: KuralAdi) => boolean): KuralTanimi | null {
  const k = dunyaKurali(dunya);
  if (!k || goruldu(k.ad) || !seviyedeKuralVar(s, k.ad)) return null;
  return k;
}
