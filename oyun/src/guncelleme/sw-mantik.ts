// Servis çalışanının istek sınıflandırması (Ajan 19). Saf TypeScript; yalnızca sw.ts ve testler içe aktarır.
// Uyarı: oyun kodu bu dosyayı içe aktarmamalı; yoksa derleyici ortak parça üretir ve sw.js "import" içerir.

export type IstekTuru = 'surum' | 'uzak' | 'gezinme' | 'varlik' | 'dokunma';

/** Sayfanın bekleyen servis çalışanına gönderdiği "hemen etkinleş" iletisi. denetleyici.ts ile aynı olmalı. */
export const BEKLEMEYI_ATLA = 'fd-beklemeyi-atla';

/**
 * İsteğin nasıl karşılanacağını söyler.
 * - `dokunma`: başka köken, GET dışı ya da kapsam dışı → SW karışmaz.
 * - `surum`: surum.json → her zaman ağdan, önbelleksiz.
 * - `uzak`: uzak/ → ağ-önce, sonra önbellek.
 * - `gezinme`: sayfa gezinmesi → ağ-önce, çevrimdışıysa önbellekteki index.html.
 * - `varlik`: diğer her şey → önbellek-önce.
 */
export function istekTuru(url: string, yontem: string, kip: string, kapsam: string): IstekTuru {
  if (yontem !== 'GET') return 'dokunma';
  let u: URL;
  let k: URL;
  try {
    u = new URL(url);
    k = new URL(kapsam);
  } catch {
    return 'dokunma';
  }
  if (u.origin !== k.origin || !u.pathname.startsWith(k.pathname)) return 'dokunma';
  const yol = u.pathname.slice(k.pathname.length);
  if (yol === 'surum.json') return 'surum';
  if (yol.startsWith('uzak/')) return 'uzak';
  if (kip === 'navigate') return 'gezinme';
  return 'varlik';
}

/**
 * Çevrimdışı gezinmede önbellekte aranacak yollar (kapsama göre göreli), sırayla.
 * `gunluk/` → önce `gunluk/index.html` (yönlendirme sayfası), sonra kök `index.html`.
 */
export function gezinmeYedekleri(url: string, kapsam: string): string[] {
  const k = new URL(kapsam);
  const u = new URL(url);
  let yol = u.pathname.startsWith(k.pathname) ? u.pathname.slice(k.pathname.length) : '';
  const adaylar: string[] = [];
  if (yol === '' || yol.endsWith('/')) yol += 'index.html';
  if (yol.endsWith('.html')) adaylar.push(yol);
  if (!adaylar.includes('index.html')) adaylar.push('index.html');
  return adaylar;
}
