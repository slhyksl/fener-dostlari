// Pencere (modal) yardımcısı (Ajan 17). Kandırıcı tasarım yok: kapatılabilir pencerede kapatma
// düğmesi her zaman görünür; odak pencereye alınır ve kapanınca geri verilir.

import { t } from '../dil/dil.ts';
import { oynat } from '../ses/index.ts';
import { SIMGE } from './simgeler.ts';

export interface PencereSecenekleri {
  baslik: string;
  /** Kapatma düğmesi ve Escape ile kapanabilir mi. */
  kapatilabilir?: boolean;
  /** Kapanınca çağrılır (her kapanışta bir kez). */
  kapaninca?: () => void;
  sinif?: string;
}

export interface Pencere {
  govde: HTMLElement;
  kapat(): void;
}

/** Ekranın üstünde pencere açar. */
export function pencereAc(s: PencereSecenekleri): Pencere {
  const onceki = document.activeElement as HTMLElement | null;
  const perde = document.createElement('div');
  perde.className = 'pencere-perde';
  const kutu = document.createElement('div');
  kutu.className = `pencere ${s.sinif ?? ''}`;
  kutu.setAttribute('role', 'dialog');
  kutu.setAttribute('aria-modal', 'true');
  const bId = `pb-${Math.random().toString(36).slice(2, 8)}`;
  kutu.setAttribute('aria-labelledby', bId);
  const h = document.createElement('h2');
  h.id = bId;
  h.className = 'pencere-baslik';
  h.textContent = s.baslik;
  kutu.appendChild(h);
  let kapandi = false;
  const kapat = () => {
    if (kapandi) return;
    kapandi = true;
    document.removeEventListener('keydown', tus);
    perde.remove();
    onceki?.focus?.();
    s.kapaninca?.();
  };
  const tus = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && s.kapatilabilir) kapat();
  };
  if (s.kapatilabilir) {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'pencere-kapat';
    x.innerHTML = SIMGE.kapat;
    x.setAttribute('aria-label', t('ayarlar.kapat'));
    x.addEventListener('click', kapat);
    kutu.appendChild(x);
  }
  const govde = document.createElement('div');
  govde.className = 'pencere-govde';
  kutu.appendChild(govde);
  perde.appendChild(kutu);
  document.body.appendChild(perde);
  document.addEventListener('keydown', tus);
  queueMicrotask(() => {
    const ilk = govde.querySelector<HTMLElement>('button, [href], input') ?? kutu.querySelector<HTMLElement>('button');
    ilk?.focus();
  });
  return { govde, kapat };
}

/** Pencere için düğme üretir. */
export function dugme(metin: string, tiklaninca: () => void, sinif = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `dugme ${sinif}`.trim();
  b.textContent = metin;
  b.addEventListener('click', () => {
    oynat('tik');
    tiklaninca();
  });
  return b;
}
