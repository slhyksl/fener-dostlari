// En basit doğru-hamle ipucu ve öğretici işaret hedefi (Ajan 17, geçici).
// Ajan 12'nin açıklamalı ipucu motoru gelince değiştirilecek.

export interface IpucuGirdisi {
  g: number;
  y: number;
  /** Hücre karakterleri (SEMA), satırlar art arda. */
  hucreler: readonly string[];
  /** Çözümdeki parça (yoksa null). */
  cozum: readonly (string | null)[];
  /** Hücrede şu an duran parça (verilen dahil). */
  parca: (h: number) => string | null;
  /** Verilen (sabit) parça hücresi mi. */
  verilen?: (h: number) => boolean;
  /** Şu an (verilen parçalarca) aydınlatılmış hücreler; öğretici bunlardan kaçınır. */
  aydinlik?: ReadonlySet<number>;
}

function komsular(g: number, y: number, h: number): number[] {
  const r = (h / g) | 0;
  const c = h % g;
  const l: number[] = [];
  if (r > 0) l.push(h - g);
  if (r < y - 1) l.push(h + g);
  if (c > 0) l.push(h - 1);
  if (c < g - 1) l.push(h + 1);
  return l;
}

/**
 * Çözümde olup henüz konmamış bir parçanın hücresi; yoksa -1.
 * Önce mantıkla kesinleşen hücreler: komşu boş yerleri sayısı kalan sayıya eşit olan sayılı kütüklerin
 * komşuları. Sonra (verilenlerin aydınlatmadığı) ilk eksik çözüm hücresi.
 */
export function ipucuHucresi(s: IpucuGirdisi): number {
  const eksik = (h: number) => s.cozum[h] != null && s.parca(h) === null && !(s.verilen?.(h) ?? false);
  const karanlik = (h: number) => !(s.aydinlik?.has(h) ?? false);
  const kesin: number[] = [];
  s.hucreler.forEach((ch, i) => {
    if (ch < '0' || ch > '4') return;
    const n = ch.charCodeAt(0) - 48;
    const kom = komsular(s.g, s.y, i);
    const konmus = kom.filter((k) => s.parca(k) !== null).length;
    const bos = kom.filter((k) => s.hucreler[k] === '.' && s.parca(k) === null);
    if (n - konmus > 0 && bos.length === n - konmus) kesin.push(...bos.filter(eksik));
  });
  const sirali = (l: number[]) => [...new Set(l)].sort((a, b) => a - b);
  const once = sirali(kesin);
  const hepsi = sirali(s.cozum.map((_, i) => i).filter(eksik));
  return once.find(karanlik) ?? hepsi.find(karanlik) ?? once[0] ?? hepsi[0] ?? -1;
}
