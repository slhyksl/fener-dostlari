// Servis çalışanının önbellek listesi ve önbellek adı (Ajan 19). Derleme sırasında vite.config.ts kullanır.
// Saf TypeScript: DOM'a ve Node'a bağımlı değildir. Oyun koduna içe aktarılmaz.

/** Sürüm önbelleklerinin öneki. Bu önekle başlayan ve güncel olmayan önbellekleri SW etkinleşirken siler. */
export const SURUM_ONBELLEK_ONEKI = 'fd-surum-';
/** Uzak içeriğin (uzak/) son ağ yanıtları. Sürümler arasında korunur. */
export const UZAK_ONBELLEK = 'fd-uzak';
/** Derlemede sw.js içinde gerçek değerlerle değiştirilen yer tutucu işaretleri (tırnaklı metin olarak durur). */
export const LISTE_ISARETI = '__FD_ONBELLEK_LISTESI__';
export const AD_ISARETI = '__FD_ONBELLEK_ADI__';

function isaretKalibi(isaret: string): RegExp {
  return new RegExp('(["\'`])' + isaret + '\\1', 'g');
}

/**
 * Derlenmiş sw.js kodundaki yer tutucuları doldurur. İşaret bulunamazsa ya da kod hâlâ içe aktarma
 * içeriyorsa hata atar (klasik servis çalışanı modül yükleyemez; derleme durmalı).
 */
export function swDoldur(kod: string, liste: readonly string[], ad: string): string {
  if (!isaretKalibi(LISTE_ISARETI).test(kod)) throw new Error('sw.js: önbellek listesi işareti yok');
  if (!isaretKalibi(AD_ISARETI).test(kod)) throw new Error('sw.js: önbellek adı işareti yok');
  if (/^\s*(import|export)[\s{*'"]/m.test(kod) || /\bimport\(/.test(kod)) throw new Error('sw.js içe/dışa aktarma içeriyor; ortak parça oluşmuş');
  return kod
    .replace(isaretKalibi(LISTE_ISARETI), () => JSON.stringify(liste))
    .replace(isaretKalibi(AD_ISARETI), () => JSON.stringify(ad));
}

/**
 * dist/ içindeki dosya yollarından (eğik çizgili, göreli) kurulumda önbelleğe alınacakları seçer.
 * Dışarıda kalanlar: sw.js (kendisi), surum.json (her zaman ağdan), kaynak haritaları,
 * uzak/gunluk/ (aylık paketler büyüyebilir; ağ-önce ile ihtiyaç anında gelir).
 */
export function onbellekListesi(dosyalar: readonly string[]): string[] {
  const secilen = dosyalar
    .map((d) => d.replace(/\\/g, '/').replace(/^\.\//, ''))
    .filter((d) => d !== '' && !d.endsWith('/'))
    .filter((d) => d !== 'sw.js' && d !== 'surum.json')
    .filter((d) => !d.endsWith('.map'))
    .filter((d) => !d.startsWith('uzak/gunluk/'))
    .filter((d) => !/(^|\/)\./.test(d));
  return Array.from(new Set(secilen)).sort();
}

/** Önbellek adı: sürüm + içerik özeti. İçerik değişirse ad değişir, eski önbellek silinir. */
export function onbellekAdi(surum: string, ozet: string): string {
  const temizSurum = surum.replace(/[^0-9a-zA-Z.-]/g, '');
  return `${SURUM_ONBELLEK_ONEKI}${temizSurum}-${ozet.slice(0, 10)}`;
}

/** Silinecek eski önbellekler: sürüm önekli ve güncel olmayanlar. Uzak önbellek ve yabancı önbellekler korunur. */
export function silinecekOnbellekler(mevcut: readonly string[], guncel: string): string[] {
  return mevcut.filter((ad) => ad.startsWith(SURUM_ONBELLEK_ONEKI) && ad !== guncel);
}
