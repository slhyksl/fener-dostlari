// Arayüz simgeleri (Ajan 17; dil: sanat/STIL.md 5). 24×24, 2 birim yuvarlak uçlu çizgi.

const sar = (ic: string, ek = ''): string =>
  `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${ek}>${ic}</svg>`;

export const SIMGE = {
  geriAl: sar('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  ileriAl: sar('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
  yaprak: sar('<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z"/><path d="M5 19 13 11"/>'),
  ipucu: sar('<path d="M9 4h6"/><path d="M12 4v2"/><rect x="7" y="6" width="10" height="12" rx="3"/><path d="M12 10v4"/><path d="M9 20h6"/>'),
  menu: sar('<path d="M5 7h14M5 12h14M5 17h14"/>'),
  kapat: sar('<path d="M6 6l12 12M18 6 6 18"/>'),
  kilit: sar('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>'),
  album: sar('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5Z"/><path d="M13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13Z"/><circle cx="7.5" cy="10" r="1.6"/><circle cx="16.5" cy="10" r="1.6"/>'),
  harita: sar('<path d="M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2Z"/><path d="M9 4v14M15 6v14"/>'),
  sol: sar('<path d="m15 5-7 7 7 7"/>'),
  sag: sar('<path d="m9 5 7 7-7 7"/>'),
  kalkan: sar('<path d="M12 3 5 6v5c0 4.4 2.9 8.2 7 9.5 4.1-1.3 7-5.1 7-9.5V6Z"/><path d="m9 12 2 2 4-4"/>'),
  hediye: sar('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-1.5-3-5-4-5-1.5S10 9 12 9Zm0 0c1.5-3 5-4 5-1.5S14 9 12 9Z"/>'),
  izgara: sar('<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>'),
} as const;

/** Yaprak biçimli kalp (dolu ya da boş). */
export function kalpSvg(dolu: boolean): string {
  return `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path d="M12 20.5C6 16.2 3 13 3 9.2 3 6.4 5.1 4.5 7.6 4.5c1.9 0 3.4 1 4.4 2.6 1-1.6 2.5-2.6 4.4-2.6 2.5 0 4.6 1.9 4.6 4.7 0 3.8-3 7-9 11.3Z" fill="${dolu ? '#ff8fa3' : 'none'}" stroke="${dolu ? '#c75a6e' : '#8a86b0'}" stroke-width="1.8" stroke-linejoin="round"/>${dolu ? '<path d="M12 8.5v8" stroke="#c75a6e" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>' : ''}</svg>`;
}

/** Yuvarlak köşeli 5 köşeli yıldız. */
export function yildizSvg(boyut = 24): string {
  return `<svg viewBox="0 0 24 24" width="${boyut}" height="${boyut}" aria-hidden="true" focusable="false"><path class="yildiz-yol" d="M12 2.8l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7Z" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
