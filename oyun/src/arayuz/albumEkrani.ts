// Fener dostları albümü (Ajan 17): 8 sayfa (aile) × 8 dost. Açılanlar renkli, adı ve kişiliğiyle;
// kilitliler siluet + açılma koşulu (gizli koşul yok). Dost seçimi: tahtada feneri o taşır (güç farkı yok).

import { t } from '../dil/dil.ts';
import { dostSvg } from '../sanat/dostlar.ts';
import { AILELER, YAKINDA_KOSULLAR, kosulDurumu, sayfaDostlari, type AlbumDostu, type Meta } from '../meta/index.ts';
import { dostMetinleri, kosulMetni } from './metaGorunum.ts';
import { dugme, pencereAc } from './pencere.ts';
import { SIMGE } from './simgeler.ts';
import { IsikSayaci } from './ustSerit.ts';

export interface AlbumSecenekleri {
  meta: Meta;
  geri: () => void;
  /** Dost seçildi (tahta yeniden çizilmeli). */
  secildi?: (id: string) => void;
}

/** Albüm ekranını kabın içine çizer; dönen fonksiyon kaldırır. */
export function albumAc(kap: HTMLElement, s: AlbumSecenekleri): () => void {
  const m = s.meta;
  const kok = document.createElement('section');
  kok.className = 'ekran ekran-album';
  const ust = document.createElement('header');
  ust.className = 'ust-serit';
  const geri = document.createElement('button');
  geri.type = 'button';
  geri.className = 'simge-dugme';
  geri.innerHTML = SIMGE.harita;
  geri.setAttribute('aria-label', t('oyun.harita'));
  geri.title = t('oyun.harita');
  geri.addEventListener('click', s.geri);
  const baslik = document.createElement('h1');
  baslik.className = 'album-baslik';
  baslik.textContent = t('album.baslik');
  const isik = new IsikSayaci(m.isik);
  ust.append(geri, baslik, isik.kok);

  const sayfaBas = document.createElement('div');
  sayfaBas.className = 'album-sayfa-bas';
  const onceki = document.createElement('button');
  onceki.type = 'button';
  onceki.className = 'simge-dugme';
  onceki.innerHTML = SIMGE.sol;
  onceki.setAttribute('aria-label', t('album.oncekiSayfa'));
  const sayfaAdi = document.createElement('h2');
  sayfaAdi.className = 'album-sayfa-adi';
  sayfaAdi.setAttribute('aria-live', 'polite');
  const sonraki = document.createElement('button');
  sonraki.type = 'button';
  sonraki.className = 'simge-dugme';
  sonraki.innerHTML = SIMGE.sag;
  sonraki.setAttribute('aria-label', t('album.sonrakiSayfa'));
  sayfaBas.append(onceki, sayfaAdi, sonraki);

  const izgara = document.createElement('div');
  izgara.className = 'album-izgara';
  const noktalar = document.createElement('div');
  noktalar.className = 'album-noktalar';

  const seciliAile = AILELER.find((a) => sayfaDostlari(a).some((d) => d.id === m.seciliDost())) ?? AILELER[0]!;
  let sayfa = Math.max(0, AILELER.indexOf(seciliAile));

  const kart = (d: AlbumDostu): HTMLButtonElement => {
    const acik = m.kayit.album.acilan.includes(d.id);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `album-kart${acik ? '' : ' kilitli'}${acik && m.seciliDost() === d.id ? ' secili' : ''}`;
    const metin = dostMetinleri(d.id);
    const resim = `<span class="album-resim">${dostSvg(d.id, 'normal')}</span>`;
    if (acik) {
      b.innerHTML = `${resim}<span class="album-ad"></span>`;
      b.querySelector('.album-ad')!.textContent = t(metin.ad);
      b.setAttribute('aria-label', `${t(metin.ad)}, ${t(metin.tur)}${m.seciliDost() === d.id ? ` · ${t('album.secili')}` : ''}`);
    } else {
      const durum = kosulDurumu(m.kayit, d);
      const km = kosulMetni(d, durum);
      const yakinda = durum.yakinda && YAKINDA_KOSULLAR.has(d.acilma.tur);
      b.innerHTML = `${resim}<span class="album-kosul"></span>${yakinda ? `<span class="album-yakinda"></span>` : ''}`;
      b.querySelector('.album-kosul')!.textContent = t(km.anahtar, km.degiskenler);
      if (yakinda) b.querySelector('.album-yakinda')!.textContent = t('album.yakinda');
      b.setAttribute('aria-label', `${t('album.kilitli')}. ${t(km.anahtar, km.degiskenler)}`);
    }
    b.addEventListener('click', () => ayrinti(d));
    return b;
  };

  const ciz = () => {
    const aile = AILELER[sayfa]!;
    const dostlar = sayfaDostlari(aile);
    const acik = dostlar.filter((d) => m.kayit.album.acilan.includes(d.id)).length;
    sayfaAdi.innerHTML = `<span></span><small>${t('album.sayfa', { acik, toplam: dostlar.length })}</small>`;
    sayfaAdi.querySelector('span')!.textContent = t(`aile.${aile}.ad`);
    sayfaAdi.classList.toggle('tamam', acik === dostlar.length);
    izgara.replaceChildren(...dostlar.map(kart));
    onceki.disabled = sayfa === 0;
    sonraki.disabled = sayfa === AILELER.length - 1;
    noktalar.replaceChildren(
      ...AILELER.map((a, i) => {
        const n = document.createElement('button');
        n.type = 'button';
        n.className = `album-nokta${i === sayfa ? ' etkin' : ''}`;
        n.setAttribute('aria-label', t(`aile.${a}.ad`));
        if (i === sayfa) n.setAttribute('aria-current', 'page');
        n.addEventListener('click', () => {
          sayfa = i;
          ciz();
        });
        return n;
      }),
    );
  };

  const ayrinti = (d: AlbumDostu) => {
    const acik = m.kayit.album.acilan.includes(d.id);
    const metin = dostMetinleri(d.id);
    const p = pencereAc({ baslik: acik ? t(metin.ad) : t('album.kilitli'), kapatilabilir: true, sinif: 'pencere-dost' });
    const resim = document.createElement('div');
    resim.className = `dost-buyuk${acik ? '' : ' kilitli'}`;
    resim.innerHTML = `<span class="dost${acik ? ' dost--sevinc' : ''}">${dostSvg(d.id, acik ? 'sevinc' : 'normal')}</span>`;
    p.govde.appendChild(resim);
    if (acik) {
      const tur = document.createElement('p');
      tur.className = 'dost-tur';
      tur.textContent = t(metin.tur);
      const kisilik = document.createElement('p');
      kisilik.textContent = t(metin.kisilik);
      p.govde.append(tur, kisilik);
      if (m.seciliDost() === d.id) {
        const sec = dugme(t('album.secili'), () => p.kapat(), 'ikincil');
        sec.disabled = true;
        p.govde.appendChild(sec);
      } else {
        p.govde.appendChild(
          dugme(t('album.sec'), () => {
            if (m.dostSec(d.id)) s.secildi?.(d.id);
            p.kapat();
            ciz();
          }, 'birincil'),
        );
      }
    } else {
      const km = kosulMetni(d, kosulDurumu(m.kayit, d));
      const k = document.createElement('p');
      k.textContent = t(km.anahtar, km.degiskenler);
      p.govde.appendChild(k);
      p.govde.appendChild(dugme(t('genel.tamam'), () => p.kapat()));
    }
  };

  onceki.addEventListener('click', () => {
    if (sayfa > 0) sayfa--;
    ciz();
  });
  sonraki.addEventListener('click', () => {
    if (sayfa < AILELER.length - 1) sayfa++;
    ciz();
  });
  // Yatay kaydırma ile sayfa çevirme.
  let basX: number | null = null;
  izgara.addEventListener('pointerdown', (e) => (basX = e.clientX));
  izgara.addEventListener('pointerup', (e) => {
    if (basX === null) return;
    const dx = e.clientX - basX;
    basX = null;
    if (Math.abs(dx) < 60) return;
    if (dx < 0 && sayfa < AILELER.length - 1) sayfa++;
    else if (dx > 0 && sayfa > 0) sayfa--;
    else return;
    ciz();
  });

  ciz();
  kok.append(ust, sayfaBas, izgara, noktalar);
  kap.replaceChildren(kok);
  return () => kok.remove();
}
