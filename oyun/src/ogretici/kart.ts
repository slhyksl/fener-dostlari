// Kural kartı ve kural listesi (Ajan 12): yeni hücrenin küçük karosu + tek cümle. Metinler oyun/src/dil'den,
// karolar tahtanın kullandığı çizimlerden (sanat/ortam.ts, sanat/dostlar.ts) gelir; tahtada ne görülüyorsa kartta o.

import { t } from '../dil/dil.ts';
import { dostSvg } from '../sanat/dostlar.ts';
import { karoSvg, parcaRozetiSvg } from '../sanat/ortam.ts';
import { varsayilanDost } from '../tahta/index.ts';
import { SIMGE } from '../arayuz/simgeler.ts';
import { acikKurallar, type KuralAdi, type KuralTanimi } from './kurallar.ts';

/** Karonun üstüne parça (dost) çizen küçük kare; mum ve renkli fenerde tahtadaki tür rozetiyle. */
function parcaliKaro(dunya: number, dost: string, tur: 'fener' | 'mum' | 'fenerA' | 'fenerB' = 'fener'): string {
  const renk = tur === 'fenerA' ? 'A' : tur === 'fenerB' ? 'B' : undefined;
  const rozet = tur === 'fener' ? '' : `<span class="kural-rozet">${parcaRozetiSvg(tur)}</span>`;
  return (
    `<span class="kural-karo">${karoSvg('aydinlik', dunya)}` +
    `<span class="kural-parca${tur === 'mum' ? ' mum' : ''}">${dostSvg(dost, 'normal', renk)}</span>${rozet}</span>`
  );
}

const karo = (svg: string): string => `<span class="kural-karo">${svg}</span>`;

/** Kuralın görseli (bir ya da birkaç küçük karo, HTML). `dost`: parçalı karolarda görünecek dost. */
export function kuralGorseli(ad: KuralAdi, dost?: string): string {
  const d = (dunya: number) => dost ?? varsayilanDost(dunya, 0);
  switch (ad) {
    case 'temel':
      return parcaliKaro(1, d(1)) + karo(karoSvg('aydinlik', 1));
    case 'kutuk':
      return karo(karoSvg('sayili', 1, 2));
    case 'su':
      return karo(karoSvg('su', 2, { aydinlik: true }));
    case 'baykus':
      return karo(karoSvg('baykus', 3));
    case 'ayna':
      return karo(karoSvg('ayna', 4, '/'));
    case 'mum':
      return parcaliKaro(5, d(5)) + parcaliKaro(5, d(5), 'mum');
    case 'cit':
      return karo(karoSvg('cit', 6, '>'));
    case 'kovuk':
      return karo(karoSvg('kovuk', 7, 'a')) + karo(karoSvg('kovuk', 7, 'a'));
    case 'renk':
      return parcaliKaro(8, d(8), 'fenerA') + parcaliKaro(8, d(8), 'fenerB') + karo(karoSvg('cicek', 8, 'A'));
  }
}

/** Kuralın cümlesi (+ döngülü dokunuş bilgisi) için paragraflar. */
function metinler(k: KuralTanimi): HTMLElement[] {
  const p = document.createElement('p');
  p.className = 'kural-cumle';
  p.textContent = t(k.anahtar);
  const l: HTMLElement[] = [p];
  if (k.dokunAnahtar) {
    const d = document.createElement('p');
    d.className = 'kural-dokun';
    d.textContent = t(k.dokunAnahtar);
    l.push(d);
  }
  return l;
}

/**
 * Tahtanın üstünde duran kural kartı (pencere değil: oyunu durdurmaz, tahta oynanabilir kalır).
 * Kapatma düğmesi her zaman görünür; `kapandi` bir kez çağrılır.
 */
export function kuralKarti(k: KuralTanimi, kapandi: () => void, dost?: string): HTMLElement {
  const kart = document.createElement('aside');
  kart.className = 'kural-karti';
  kart.dataset.kural = k.ad;
  kart.setAttribute('role', 'note');
  kart.setAttribute('aria-label', t('ogretici.yeniKural'));
  const gorsel = document.createElement('div');
  gorsel.className = 'kural-karolar';
  gorsel.setAttribute('aria-hidden', 'true');
  gorsel.innerHTML = kuralGorseli(k.ad, dost);
  const govde = document.createElement('div');
  govde.className = 'kural-govde';
  const baslik = document.createElement('strong');
  baslik.className = 'kural-baslik';
  baslik.textContent = t('ogretici.yeniKural');
  govde.append(baslik, ...metinler(k));
  const kapat = document.createElement('button');
  kapat.type = 'button';
  kapat.className = 'simge-dugme kucuk d-kural-kapat';
  kapat.innerHTML = SIMGE.kapat;
  kapat.setAttribute('aria-label', t('ogretici.anladim'));
  kapat.title = t('ogretici.anladim');
  let bitti = false;
  kapat.addEventListener('click', () => {
    if (bitti) return;
    bitti = true;
    kart.remove();
    kapandi();
  });
  kart.append(gorsel, govde, kapat);
  return kart;
}

/** `dunya`ya kadar açılmış kuralların listesi (menüdeki Kurallar penceresi için). */
export function kuralListesi(dunya: number, dost?: string): HTMLElement {
  const ul = document.createElement('ul');
  ul.className = 'kural-listesi';
  for (const k of acikKurallar(dunya)) {
    const li = document.createElement('li');
    li.className = 'kural-satir';
    li.dataset.kural = k.ad;
    const gorsel = document.createElement('div');
    gorsel.className = 'kural-karolar';
    gorsel.setAttribute('aria-hidden', 'true');
    gorsel.innerHTML = kuralGorseli(k.ad, dost);
    const govde = document.createElement('div');
    govde.className = 'kural-govde';
    govde.append(...metinler(k));
    li.append(gorsel, govde);
    ul.appendChild(li);
  }
  return ul;
}
