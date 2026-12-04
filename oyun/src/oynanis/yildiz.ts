// Yıldız hesabı (tasarim/kurallar.md 6.4 ve 6.5). Yıldızlar birikimlidir:
// 1★ bitirmek, 2★ ipucusuz bitirmek, 3★ ipucusuz ve hatasız bitirmek.

export type Kip = 'yolculuk' | 'gunluk' | 'usta';

export interface YildizGirdisi {
  ipucuSayisi: number;
  /** Yolculuk: kaybedilen kalp; günlük: yanlış hamle; usta: başarısız denetim. */
  hataSayisi: number;
}

/** Bitmiş bir seviyenin yıldız sayısını (1–3) verir. */
export function yildizHesapla(g: YildizGirdisi): 1 | 2 | 3 {
  if (g.ipucuSayisi > 0) return 1;
  if (g.hataSayisi > 0) return 2;
  return 3;
}
