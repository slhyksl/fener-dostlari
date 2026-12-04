// /gunluk adresi (Ajan 19). Şartname 2.6: web'de `.../gunluk` kurulum ve kayıt istemeden bugünün bulmacasını açar.
// Derlemede dist/gunluk/index.html (oyun/public/gunluk/index.html) oyunu `?gunluk=1` ile açan küçük bir yönlendirmedir.

/** Bu açılış günlük bulmaca için mi? (`?gunluk` işareti ya da doğrudan `/gunluk` yolu) */
export function gunlukIstendi(href: string): boolean {
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return false;
  }
  if (u.searchParams.has('gunluk')) return true;
  return /\/gunluk(\/(index\.html)?)?$/.test(u.pathname);
}

/** İşaret okunduktan sonra adres çubuğunu temizlemek için (yenilemede yeniden günlüğe düşmesin): işaretsiz adres. */
export function gunlukIsaretiniKaldir(href: string): string {
  const u = new URL(href);
  u.searchParams.delete('gunluk');
  return u.href;
}

/**
 * Paylaşım kartındaki bağlantı. Oyunun web adresi derleme ayarından gelir (`VITE_OYUN_ADRESI`, ör.
 * `https://<kullanici>.github.io/fener-dostlari/`); verilmemişse web'de sayfanın kendi adresi kullanılır.
 * Mobil kabukta (capacitor://) adres derleme ayarıyla verilmelidir.
 */
export function gunlukAdresi(temel?: string): string | null {
  const ayar = (import.meta.env?.VITE_OYUN_ADRESI as string | undefined) || undefined;
  const t = temel ?? ayar ?? (globalThis as { document?: { baseURI?: string } }).document?.baseURI;
  if (!t) return null;
  try {
    const u = new URL('gunluk/', new URL('./', t));
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}
