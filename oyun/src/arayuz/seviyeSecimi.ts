// Basit seviye seçimi (Ajan 17): 30 seviyelik ızgara; açık / kilitli / yıldızlar.

import { t } from '../dil/dil.ts';
import { seviyeAcikMi, type Ilerleme } from './ilerleme.ts';
import { SIMGE, yildizSvg } from './simgeler.ts';

export interface SeviyeSecimiSecenekleri {
  dunya: number;
  kimlikler: readonly string[];
  ilerleme: Ilerleme;
  sec: (i: number) => void;
  geri: (() => void) | null;
}

/** Seviye seçim ekranını kabın içine çizer; dönen fonksiyon kaldırır. */
export function seviyeSecimiAc(kap: HTMLElement, s: SeviyeSecimiSecenekleri): () => void {
  const kok = document.createElement('section');
  kok.className = 'ekran ekran-secim';
  const ust = document.createElement('header');
  ust.className = 'ust-cubuk';
  const baslik = document.createElement('h1');
  baslik.className = 'secim-baslik';
  baslik.textContent = t('secim.baslik', { no: s.dunya });
  if (s.geri) {
    const g = document.createElement('button');
    g.type = 'button';
    g.className = 'simge-dugme';
    g.innerHTML = SIMGE.geriAl;
    g.setAttribute('aria-label', t('secim.oyna'));
    g.addEventListener('click', s.geri);
    ust.appendChild(g);
  } else ust.appendChild(document.createElement('span'));
  ust.appendChild(baslik);
  ust.appendChild(document.createElement('span'));
  const izgara = document.createElement('div');
  izgara.className = 'secim-izgara';
  s.kimlikler.forEach((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'secim-kare';
    const no = i + 1;
    const acik = seviyeAcikMi(s.ilerleme, s.kimlikler, i);
    const yildiz = s.ilerleme.seviyeler[id]?.yildiz ?? 0;
    if (!acik) {
      b.disabled = true;
      b.classList.add('kilitli');
      b.innerHTML = SIMGE.kilit;
      b.setAttribute('aria-label', t('secim.kilitli', { no }));
    } else {
      let yl = '';
      for (let k = 0; k < 3; k++) yl += `<span class="yildiz kucuk${k < yildiz ? ' dolu' : ''}">${yildizSvg(14)}</span>`;
      b.innerHTML = `<span class="secim-no">${no}</span><span class="secim-yildizlar">${yl}</span>`;
      b.setAttribute('aria-label', yildiz ? t('secim.yildizli', { no, sayi: yildiz }) : t('secim.seviye', { no }));
      if (!yildiz) b.classList.add('yeni');
      b.addEventListener('click', () => s.sec(i));
    }
    izgara.appendChild(b);
  });
  kok.append(ust, izgara);
  kap.replaceChildren(kok);
  return () => kok.remove();
}
