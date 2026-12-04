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
