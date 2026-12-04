// Yolculuk haritası (Ajan 17): dikey kaydırılan, dünyalar arasında kıvrılan yol. Seviye düğümleri
// (yıldız, kilit), dünya başlıkları ve dünya arka planı; geçerli seviyede seçili dost bekler.
// Kilitli dünyada kapı kartı: ne yapılacağı açıkça yazılır.

import { t } from '../dil/dil.ts';
import { dostSvg } from '../sanat/dostlar.ts';
import { dunyaArkaPlanSvg } from '../sanat/ortam.ts';
import { dunyaPaleti } from '../sanat/palet.ts';
import { DUNYA_SAYISI, kapiDurumu, seviyeAcikMi, seviyeKimligi, seviyeYildizi, dunyaYildizi, type Meta } from '../meta/index.ts';
import { dostMetinleri, dugumKonumu, dunyaAdiAnahtari, yolCizgisi, yolYuksekligi } from './metaGorunum.ts';
import type { DunyaPaketi } from './seviyePaketleri.ts';
import { SIMGE, yildizSvg } from './simgeler.ts';
import { IsikSayaci, SeriGostergesiOgesi } from './ustSerit.ts';

export interface HaritaSecenekleri {
  meta: Meta;
  /** Dünya → yüklü paket (yoksa null: paket henüz yok). */
  paket: (dunya: number) => DunyaPaketi | null;
  /** Geçerli (oynanacak) seviye. */
  gecerli: { dunya: number; no: number } | null;
  sec: (dunya: number, no: number) => void;
  album: () => void;
  /** Günlük hediye: `gorunur()` bugün alınacak bir şey var mı; `ac(bitti)` pencereyi açar, kapanınca `bitti`. */
  hediye?: { gorunur(): boolean; ac(bitti: () => void): void };
}

const arkaPlanlar = new Map<number, string>();
function arkaPlanUrl(dunya: number): string {
  let u = arkaPlanlar.get(dunya);
  if (!u) {
    u = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(dunyaArkaPlanSvg(dunya))}")`;
    arkaPlanlar.set(dunya, u);
  }
  return u;
}

/** Haritayı kabın içine çizer; dönen fonksiyon kaldırır. */
export function haritaAc(kap: HTMLElement, s: HaritaSecenekleri): () => void {
  const k = s.meta.kayit;
  const kok = document.createElement('section');
  kok.className = 'ekran ekran-harita';

  const ust = document.createElement('header');
  ust.className = 'ust-serit';
  const isik = new IsikSayaci(s.meta.isik);
  const seri = new SeriGostergesiOgesi(s.meta.seriSayac);
  const album = document.createElement('button');
  album.type = 'button';
  album.className = 'simge-dugme d-album';
  album.innerHTML = SIMGE.album;
  album.setAttribute('aria-label', t('harita.album'));
  album.title = t('harita.album');
  album.addEventListener('click', s.album);
  ust.append(isik.kok, seri.kok);
  const h = s.hediye;
  if (h) {
    const hediye = document.createElement('button');
    hediye.type = 'button';
    hediye.className = 'simge-dugme d-hediye';
    hediye.innerHTML = SIMGE.hediye;
    hediye.setAttribute('aria-label', t('hediye.baslik'));
    hediye.title = t('hediye.baslik');
    hediye.hidden = !h.gorunur();
    hediye.addEventListener('click', () =>
      h.ac(() => {
        isik.ayarla(s.meta.isik, true);
        hediye.hidden = !h.gorunur();
      }),
    );
    ust.appendChild(hediye);
  }
  ust.appendChild(album);

  const kaydir = document.createElement('div');
  kaydir.className = 'harita-kaydir';
  const baslik = document.createElement('h1');
  baslik.className = 'gorunmez';
  baslik.textContent = t('harita.baslik');
  kaydir.appendChild(baslik);

  let gecerliDugum: HTMLElement | null = null;
  const secili = s.meta.seciliDost();

  for (let d = 1; d <= DUNYA_SAYISI; d++) {
    const pl = dunyaPaleti(d);
    const bolum = document.createElement('section');
    bolum.className = 'harita-dunya';
    bolum.style.setProperty('--dunya-arka', arkaPlanUrl(d));
    bolum.style.setProperty('--gok-ust', pl.gokUst);
    bolum.style.setProperty('--gok-alt', pl.gokAlt);
    bolum.style.setProperty('--dunya-vurgu', pl.vurgu);
    const kapi = kapiDurumu(k, d);
    const paket = s.paket(d);
    const h = document.createElement('h2');
    h.className = 'dunya-baslik';
    const toplam = paket ? paket.seviyeler.length * 3 : 0;
    h.innerHTML = `<span class="dunya-no">${d}</span><span class="dunya-ad"></span><span class="dunya-yildiz">${yildizSvg(16)}<span></span></span>`;
    h.querySelector('.dunya-ad')!.textContent = t(dunyaAdiAnahtari(d));
    const dy = dunyaYildizi(k, d);
    h.querySelector('.dunya-yildiz span')!.textContent = kapi.acik && toplam ? `${dy} / ${toplam}` : String(dy);
    h.querySelector('.dunya-yildiz')!.setAttribute('aria-label', t('harita.dunyaYildiz', { sayi: dy }));
    bolum.appendChild(h);

    if (!kapi.acik) {
      const kart = document.createElement('div');
      kart.className = 'kapi-karti';
      const p = document.createElement('p');
      p.textContent = t('harita.kapi', { onceki: d - 1, gereken: kapi.gereken });
      const dur = document.createElement('p');
      dur.className = 'kapi-durum';
      dur.textContent = t('harita.kapiDurum', { yildiz: kapi.yildiz, gereken: kapi.gereken });
      kart.innerHTML = `<span class="kapi-kilit">${SIMGE.kilit}</span>`;
      kart.append(p, dur);
      bolum.appendChild(kart);
      bolum.classList.add('kilitli');
      kaydir.appendChild(bolum);
      // Kilitli dünyalardan yalnızca ilki ayrıntılı; sonrakiler kısa başlık olarak görünür.
      for (let e = d + 1; e <= DUNYA_SAYISI; e++) {
        const kisa = document.createElement('section');
        kisa.className = 'harita-dunya kilitli kisa';
        kisa.style.setProperty('--dunya-arka', arkaPlanUrl(e));
        const hk = document.createElement('h2');
        hk.className = 'dunya-baslik';
        hk.innerHTML = `<span class="dunya-no">${e}</span><span class="dunya-ad"></span><span class="kapi-kilit kucuk">${SIMGE.kilit}</span>`;
        hk.querySelector('.dunya-ad')!.textContent = t(dunyaAdiAnahtari(e));
        kisa.appendChild(hk);
        kaydir.appendChild(kisa);
      }
      break;
    }

    if (!paket || paket.seviyeler.length === 0) {
      const p = document.createElement('p');
      p.className = 'harita-yakinda';
      p.textContent = t('harita.yakinda');
      bolum.appendChild(p);
      kaydir.appendChild(bolum);
      continue;
    }

    const giris = document.createElement('p');
    giris.className = 'dunya-giris';
    giris.textContent = t(`dunya.d${d}.giris`);
    bolum.appendChild(giris);

    const n = paket.seviyeler.length;
    const yol = document.createElement('div');
    yol.className = 'harita-yol';
    const yuk = yolYuksekligi(n);
    yol.style.height = `${yuk}px`;
    yol.innerHTML = `<svg class="yol-cizgi" viewBox="0 0 100 ${yuk}" preserveAspectRatio="none" aria-hidden="true"><path d="${yolCizgisi(n)}" vector-effect="non-scaling-stroke"/></svg>`;
    const liste = document.createElement('ol');
    liste.className = 'yol-dugumler';
    for (let no = 1; no <= n; no++) {
      const konum = dugumKonumu(no);
      const li = document.createElement('li');
      li.className = 'yol-dugum';
      li.style.left = `${konum.x}%`;
      li.style.top = `${konum.y}px`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dugum';
      const id = seviyeKimligi(d, no);
      const yildiz = seviyeYildizi(k, id);
      const acik = seviyeAcikMi(k, d, no);
      if (!acik) {
        b.disabled = true;
        b.classList.add('kilitli');
        b.innerHTML = `<span class="dugum-no">${no}</span>`;
        b.setAttribute('aria-label', t('harita.kilitli', { no }));
      } else {
        let yl = '';
        for (let i = 0; i < 3; i++) yl += `<span class="yildiz kucuk${i < yildiz ? ' dolu' : ''}">${yildizSvg(13)}</span>`;
        b.innerHTML = `<span class="dugum-no">${no}</span><span class="dugum-yildizlar">${yl}</span>`;
        b.setAttribute('aria-label', yildiz ? t('harita.seviyeYildiz', { no, sayi: yildiz }) : t('harita.seviye', { no }));
        if (!yildiz) b.classList.add('yeni');
        b.addEventListener('click', () => s.sec(d, no));
      }
      li.appendChild(b);
      if (s.gecerli && s.gecerli.dunya === d && s.gecerli.no === no) {
        b.classList.add('gecerli');
        b.setAttribute('aria-current', 'step');
        const dost = document.createElement('span');
        dost.className = `harita-dost ${konum.x > 50 ? 'solda' : 'sagda'}`;
        dost.setAttribute('role', 'img');
        dost.setAttribute('aria-label', `${t(dostMetinleri(secili).ad)} · ${t('harita.burada')}`);
        dost.innerHTML = `<span class="dost dost--uyku">${dostSvg(secili, 'normal')}</span>`;
        li.appendChild(dost);
        gecerliDugum = li;
      }
      liste.appendChild(li);
    }
    yol.appendChild(liste);
    bolum.appendChild(yol);
    kaydir.appendChild(bolum);
  }

  const alt = document.createElement('div');
  alt.className = 'harita-alt';
  if (s.gecerli) {
    const g = s.gecerli;
    const oyna = document.createElement('button');
    oyna.type = 'button';
    oyna.className = 'dugme birincil d-oyna';
    oyna.textContent = `${t('harita.oyna')} · ${t('harita.seviye', { no: g.no })}`;
    oyna.addEventListener('click', () => s.sec(g.dunya, g.no));
    alt.appendChild(oyna);
  }

  kok.append(ust, kaydir, alt);
  kap.replaceChildren(kok);
  if (gecerliDugum) {
    const hedef = gecerliDugum;
    requestAnimationFrame(() => {
      const r = hedef.getBoundingClientRect();
      const kr = kaydir.getBoundingClientRect();
      kaydir.scrollTop += r.top - kr.top - kaydir.clientHeight / 2 + 30;
    });
  }
  return () => kok.remove();
}
