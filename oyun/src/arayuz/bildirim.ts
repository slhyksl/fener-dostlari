// Kısa bildirim (Ajan 17). Uygulama ve oyun ekranı ortak kullanır.

/** Kısa, kendiliğinden kaybolan bildirim (ekran okuyucuya da duyurulur). */
export function bildirim(metin: string, sureMs = 4200): void {
  const b = document.createElement('div');
  b.className = 'bildirim';
  b.setAttribute('role', 'status');
  b.textContent = metin;
  document.body.appendChild(b);
  window.setTimeout(() => b.remove(), sureMs);
}

/**
 * Kalıcı, sakin bildirim şeridi (ekranın üstünde; oyunu örtmez). Geri sayım yok; oyuncu "Tamam" ile kapatabilir.
 * Aynı `kimlik` ile ikinci kez açılmaz. Dönen işlev şeridi kaldırır.
 */
export function kaliciBildirim(metin: string, kapatEtiketi: string, kimlik = 'genel'): () => void {
  const onceki = document.querySelector<HTMLElement>(`.bildirim-serit[data-kimlik="${kimlik}"]`);
  if (onceki) return () => onceki.remove();
  const b = document.createElement('div');
  b.className = 'bildirim-serit';
  b.dataset.kimlik = kimlik;
  b.setAttribute('role', 'status');
  const p = document.createElement('p');
  p.textContent = metin;
  const d = document.createElement('button');
  d.type = 'button';
  d.className = 'dugme ikincil';
  d.textContent = kapatEtiketi;
  d.addEventListener('click', () => b.remove());
  b.append(p, d);
  document.body.appendChild(b);
  return () => b.remove();
}
