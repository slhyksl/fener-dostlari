// Üst şerit parçaları (Ajan 17): ışık tanesi sayacı ve Kusursuz Seri göstergesi.
// Harita, albüm, oyun ekranı ve sonuç penceresi aynı parçaları kullanır.

import { t } from '../dil/dil.ts';
import { seriGostergesi } from './metaGorunum.ts';

/** Işık tanesi simgesi (küçük parlayan damla). */
export function isikSvg(boyut = 20): string {
  return `<svg viewBox="0 0 24 24" width="${boyut}" height="${boyut}" aria-hidden="true" focusable="false"><circle cx="12" cy="13" r="9" fill="#ffb648" opacity=".28"/><path d="M12 3.5c3 4 5.5 6.7 5.5 10a5.5 5.5 0 0 1-11 0c0-3.3 2.5-6 5.5-10Z" fill="#ffd76a" stroke="#df9f4d" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="10" cy="12.5" rx="1.6" ry="2.4" fill="#fff6d2" opacity=".9"/></svg>`;
}

/** Seri simgesi (küçük fener alevi). */
export function seriSvg(boyut = 20): string {
  return `<svg viewBox="0 0 24 24" width="${boyut}" height="${boyut}" aria-hidden="true" focusable="false"><path d="M12 2.8c1.2 3 4.8 5.2 4.8 9.6a4.8 4.8 0 0 1-9.6 0c0-2 .9-3.4 2-4.4.2 1.6.9 2.6 1.9 3 .2-3.2.1-5.6.9-8.2Z" fill="#ff9f5a" stroke="#d9653b" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 11.5c.9 1 1.9 1.9 1.9 3.3a1.9 1.9 0 0 1-3.8 0c0-1.2.9-2.2 1.9-3.3Z" fill="#fff0b8"/></svg>`;
}

/** Işık tanesi sayacı. `ayarla(n, animasyonla)` sayıyı günceller (yükselişte sayarak). */
export class IsikSayaci {
  readonly kok: HTMLElement;
  private readonly sayi: HTMLElement;
  private deger: number;
  private zamanlayici = 0;

  constructor(baslangic: number) {
    this.deger = baslangic;
    const k = document.createElement('div');
    k.className = 'isik-sayaci';
    k.setAttribute('role', 'status');
    k.innerHTML = `${isikSvg(22)}<span class="isik-sayi"></span>`;
    this.kok = k;
    this.sayi = k.querySelector('.isik-sayi')!;
    this.yaz(baslangic);
  }

  private yaz(n: number): void {
    this.sayi.textContent = String(n);
    this.kok.setAttribute('aria-label', t('serit.isik', { sayi: n }));
  }

  ayarla(n: number, animasyonla = false, hareketAzalt = false): void {
    window.clearInterval(this.zamanlayici);
    const bas = this.deger;
    this.deger = n;
    if (!animasyonla || hareketAzalt || n <= bas) {
      this.yaz(n);
      return;
    }
    const adim = Math.max(1, Math.ceil((n - bas) / 18));
    let simdi = bas;
    this.kok.classList.remove('parla');
    void this.kok.offsetWidth;
    this.kok.classList.add('parla');
    this.zamanlayici = window.setInterval(() => {
      simdi = Math.min(n, simdi + adim);
      this.yaz(simdi);
      if (simdi >= n) window.clearInterval(this.zamanlayici);
    }, 45);
  }
}

/** Kusursuz Seri göstergesi: alev + sayaç + beş kademe çentiği + sonraki kademeye ilerleme. */
export class SeriGostergesiOgesi {
  readonly kok: HTMLElement;
  private sayac: number;

  constructor(sayac: number, kucuk = false) {
    this.sayac = sayac;
    const k = document.createElement('div');
    k.className = `seri-gosterge${kucuk ? ' kucuk' : ''}`;
    k.setAttribute('role', 'img');
    this.kok = k;
    this.ciz();
  }

  private ciz(): void {
    const g = seriGostergesi(this.sayac);
    let centik = '';
    for (let i = 1; i <= g.enCok; i++) centik += `<span class="seri-centik${i <= g.kademe ? ' dolu' : ''}"></span>`;
    this.kok.dataset.kademe = String(g.kademe);
    this.kok.innerHTML =
      `<span class="seri-alev">${seriSvg(22)}</span><span class="seri-sayi">${g.sayac}</span>` +
      `<span class="seri-kademeler">${centik}<span class="seri-cubuk"><span style="transform:scaleX(${g.oran})"></span></span></span>`;
    const ek = g.sonrakiEsik === null ? t('seri.enUst') : t('seri.sonraki', { esik: g.sonrakiEsik });
    this.kok.setAttribute('aria-label', `${t('seri.durum', { sayac: g.sayac, kademe: g.kademe })}. ${ek}`);
    this.kok.title = t('seri.ad');
  }

  ayarla(sayac: number, animasyonla = false): void {
    const once = seriGostergesi(this.sayac).kademe;
    this.sayac = sayac;
    this.ciz();
    if (!animasyonla) return;
    const sinif = seriGostergesi(sayac).kademe > once ? 'kademe-atladi' : 'zipla';
    this.kok.classList.remove('zipla', 'kademe-atladi');
    void this.kok.offsetWidth;
    this.kok.classList.add(sinif);
  }
}
