// Arka plan ateş böcekleri (Ajan 26, EFEKT.md 4a). Seyrek ve sakin.
// Pil için JS döngüsü YOK: sabit sayıda öğe, yalnızca CSS transform/opacity animasyonu
// (tarayıcının birleştiricisinde döner). Öğeler bir kez oluşturulur, ayırma yapılmaz.

import { tohumluRastgele, parcacikSayisi } from './parcacik.ts';

const STIL_KIMLIK = 'ates-bocegi-stili';

function stilEkle(): void {
  if (document.getElementById(STIL_KIMLIK)) return;
  const s = document.createElement('style');
  s.id = STIL_KIMLIK;
  s.textContent = `
.ates-bocekleri{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.ates-bocegi{position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%;
 background:radial-gradient(circle,var(--ab-cekirdek) 0 18%,color-mix(in srgb,var(--ab-hale) 55%,transparent) 30%,transparent 70%);
 opacity:.3;animation:ab-suz var(--ab-sure) ease-in-out infinite alternate,ab-nabiz var(--ab-nabiz) ease-in-out infinite alternate;
 animation-delay:var(--ab-gecikme),var(--ab-gecikme);will-change:transform,opacity}
@keyframes ab-suz{0%{transform:translate(0,0)}33%{transform:translate(var(--ab-x1),var(--ab-y1))}66%{transform:translate(var(--ab-x2),var(--ab-y2))}100%{transform:translate(var(--ab-x3),var(--ab-y3))}}
@keyframes ab-nabiz{0%{opacity:.3}100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.ates-bocegi{animation:ab-nabiz var(--ab-nabiz) ease-in-out infinite alternate}}
.hareket-azalt .ates-bocegi{animation:ab-nabiz var(--ab-nabiz) ease-in-out infinite alternate}
`;
  document.head.appendChild(s);
}

/**
 * Kabın içine arka plan ateş böceklerini yerleştirir; dönen fonksiyon kaldırır.
 * @param adet temel adet (EFEKT.md: 6–10); düşük güçte yarıya, hareket azaltmada en fazla 6×%30.
 */
export function arkaPlanAtesBocekleri(
  kap: HTMLElement,
  renk: { cekirdek: string; hale: string },
  s: { adet?: number; dusukGuc?: boolean; hareketAzalt?: boolean; tohum?: number } = {},
): () => void {
  stilEkle();
  const katman = document.createElement('div');
  katman.className = 'ates-bocekleri';
  katman.setAttribute('aria-hidden', 'true');
  const n = parcacikSayisi(s.adet ?? 9, s);
  const r = tohumluRastgele(s.tohum ?? 1);
  const px = () => `${Math.round((r() - 0.5) * 120)}px`;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('span');
    b.className = 'ates-bocegi';
    const st = b.style;
    st.left = `${Math.round(r() * 100)}%`;
    st.top = `${Math.round(8 + r() * 84)}%`;
    st.setProperty('--ab-cekirdek', renk.cekirdek);
    st.setProperty('--ab-hale', renk.hale);
    st.setProperty('--ab-sure', `${(14 + r() * 10).toFixed(1)}s`);
    st.setProperty('--ab-nabiz', `${(1.6 + r() * 1.2).toFixed(2)}s`);
    st.setProperty('--ab-gecikme', `${(-r() * 10).toFixed(2)}s`);
    for (const k of ['x1', 'y1', 'x2', 'y2', 'x3', 'y3']) st.setProperty(`--ab-${k}`, px());
    katman.appendChild(b);
  }
  kap.prepend(katman);
  return () => katman.remove();
}
