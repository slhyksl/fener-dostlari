// Oyun ekranı (Ajan 17): üstte kalpler, seviye no, menü; ortada tahta; altta başparmak
// bölgesinde geri al, ileri al, yaprak kipi, ipucu. Sonuç ve kalp bitti pencereleri.

import { ipucuVer, type Ipucu } from '../../../bulmaca/ipucu/ipucu.ts';
import { t } from '../dil/dil.ts';
import { dusukGucMu } from '../efekt/cihaz.ts';
import { Kutlama } from '../efekt/kutlama.ts';
import { yeniOturum, type AnlikGoruntu, type Oturum, type OyunOlayi } from '../oynanis/index.ts';
import { dostSvg } from '../sanat/dostlar.ts';
import { muzikBaslat, muzikYukselis, oynat } from '../ses/index.ts';
import { dunyaPaleti, ORTAK } from '../sanat/palet.ts';
import { TahtaGorunumu, varsayilanDost, type TahtaSeviyesi } from '../tahta/index.ts';
import { ipucuHucresi } from './ipucu.ts';
import { dugme, pencereAc, type Pencere } from './pencere.ts';
import type { OdulluReklam } from './sahteReklam.ts';
import { kalpSvg, SIMGE, yildizSvg } from './simgeler.ts';

export interface OyunEkraniSecenekleri {
  veri: TahtaSeviyesi;
  dunya: number;
  /** 1'den başlayan seviye numarası (görünen). */
  no: number;
  /** Öğretici işaret gösterilsin mi (ilk seviye, henüz çözülmemiş). */
  ogretici: boolean;
  hareketAzalt: () => boolean;
  odulluReklam: OdulluReklam;
  cozuldu: (yildiz: 1 | 2 | 3) => void;
  /** Yarıda kalmış oturumun anlık görüntüsü (sayfa yenilenince kaldığı yerden). */
  anlik?: AnlikGoruntu | null;
  /** Oturum değişti: anlık görüntüyü kaydet (çözülünce null). */
  oturumDegisti?: (anlik: AnlikGoruntu | null) => void;
  sonraki: () => void;
  tekrar: () => void;
  seviyeler: () => void;
  menu: () => void;
}

/** Bir seviyeyi oynatan ekran. `yokEt()` ile kaldırılır. */
export class OyunEkrani {
  readonly kok: HTMLElement;
  readonly oturum: Oturum;
  readonly tahta: TahtaGorunumu;
  private readonly s: OyunEkraniSecenekleri;
  private readonly kalpler: HTMLElement;
  private readonly canli: HTMLElement;
  private readonly baloncuk: HTMLElement;
  private readonly dGeri: HTMLButtonElement;
  private readonly dIleri: HTMLButtonElement;
  private readonly dYaprak: HTMLButtonElement;
  private readonly dIpucu: HTMLButtonElement;
  private readonly isaret: HTMLElement | null = null;
  private readonly abonelik: () => void;
  private readonly gozlemci: ResizeObserver | null = null;
  private pencere: Pencere | null = null;
  private kutlama: Kutlama | null = null;
  private oncekiKalp: number;
  private bitti = false;
  private readonly gorunurlukDegisti = () => {
    if (document.hidden) this.oturum.duraklat();
    else if (!this.pencere) this.oturum.surdur();
  };
  private readonly atlamaDinle = () => {
    this.kutlama?.atla();
  };

  constructor(kap: HTMLElement, s: OyunEkraniSecenekleri) {
    this.s = s;
    this.oturum = yeniOturum(s.veri);
    if (s.anlik) {
      try {
        this.oturum.geriYukle(s.anlik);
      } catch {
        /* başka sürüm/seviye: baştan başlanır */
      }
    }
    this.oncekiKalp = this.oturum.kalp;

    const kok = document.createElement('section');
    kok.className = 'ekran ekran-oyun';
    kok.innerHTML = `
      <header class="ust-cubuk">
        <div class="kalpler" role="img"></div>
        <div class="seviye-no"></div>
        <button type="button" class="simge-dugme d-menu"></button>
      </header>
      <div class="tahta-alani"><div class="tahta-kap"></div></div>
      <div class="ipucu-baloncuk" role="status" hidden><p></p><button type="button" class="simge-dugme kucuk d-ipucu-kapat"></button></div>
      <nav class="alt-dugmeler">
        <button type="button" class="alt-dugme d-geri"></button>
        <button type="button" class="alt-dugme d-ileri"></button>
        <button type="button" class="alt-dugme d-yaprak"></button>
        <button type="button" class="alt-dugme d-ipucu"></button>
      </nav>
      <div class="gorunmez" aria-live="polite"></div>`;
    this.kok = kok;
    const bul = <T extends HTMLElement>(sec: string) => kok.querySelector<T>(sec)!;
    this.kalpler = bul('.kalpler');
    this.canli = bul('[aria-live]');
    this.baloncuk = bul('.ipucu-baloncuk');
    bul('.seviye-no').textContent = t('oyun.seviye', { no: s.no });
    const menu = bul<HTMLButtonElement>('.d-menu');
    menu.innerHTML = SIMGE.menu;
    menu.setAttribute('aria-label', t('oyun.menu'));
    menu.addEventListener('click', () => {
      oynat('tik');
      s.menu();
    });
    const kapat = bul<HTMLButtonElement>('.d-ipucu-kapat');
    kapat.innerHTML = SIMGE.kapat;
    kapat.setAttribute('aria-label', t('oyun.ipucuKapat'));
    kapat.addEventListener('click', () => this.ipucuKapat());

    const alt = (sec: string, simge: string, etiket: string, f: () => void) => {
      const b = bul<HTMLButtonElement>(sec);
      b.innerHTML = simge;
      b.setAttribute('aria-label', etiket);
      b.title = etiket;
      b.addEventListener('click', f);
      return b;
    };
    // Geri al / ileri al kendi sesini çalar; yaydığı kondu/kaldirildi olaylarının sesi susturulur.
    this.dGeri = alt('.d-geri', SIMGE.geriAl, t('oyun.geriAl'), () => this.gecmisHamlesi(() => this.oturum.geriAl()));
    this.dIleri = alt('.d-ileri', SIMGE.ileriAl, t('oyun.ileriAl'), () => this.gecmisHamlesi(() => this.oturum.ileriAl()));
    this.dYaprak = alt('.d-yaprak', SIMGE.yaprak, t('oyun.notKipi'), () => {
      oynat('tik');
      this.oturum.notKipiAyarla();
    });
    this.dIpucu = alt('.d-ipucu', SIMGE.ipucu, t('oyun.ipucu'), () => this.ipucuIste());

    kap.replaceChildren(kok);
    const tahtaKap = bul('.tahta-kap');
    this.tahta = new TahtaGorunumu(tahtaKap, s.veri, this.oturum, {
      dunya: s.dunya,
      hareketAzalt: s.hareketAzalt,
      dostSec: (h) => varsayilanDost(s.dunya, h),
      ses: oynat,
      dokunuldu: () => this.isaretGizle(),
    });

    if (s.ogretici && !this.oturum.geriAlinabilir) {
      const isaret = document.createElement('div');
      isaret.className = 'ogretici-isaret';
      isaret.setAttribute('role', 'img');
      isaret.setAttribute('aria-label', t('ogretici.dokun'));
      isaret.innerHTML = '<span class="isaret-halka"></span><span class="isaret-parmak"></span>';
      tahtaKap.appendChild(isaret);
      this.isaret = isaret;
      if (typeof ResizeObserver !== 'undefined') {
        this.gozlemci = new ResizeObserver(() => this.isaretYerlestir());
        this.gozlemci.observe(tahtaKap);
      }
      this.isaretYerlestir();
    }

    this.abonelik = this.oturum.abone((o) => this.olay(o));
    muzikBaslat(s.dunya);
    document.addEventListener('visibilitychange', this.gorunurlukDegisti);
    this.guncelle();
  }

  // ---------------------------------------------------------------- olaylar

  private olay(o: OyunOlayi): void {
    if (this.bitti) return;
    switch (o.tur) {
      case 'degisti':
        this.guncelle();
        this.s.oturumDegisti?.(this.oturum.cozuldu ? null : this.oturum.anlikGoruntu());
        break;
      case 'yanlis':
        this.duyur(t('oyun.kalpKaybedildi'));
        if (this.oturum.kip === 'yolculuk') oynat('kalpKaybi', { gecikme: 0.25 });
        break;
      case 'kalpBitti':
        window.setTimeout(() => this.kalpBittiAc(), 450);
        break;
      case 'kondu':
      case 'yaprak':
        this.ipucuKapat();
        break;
      case 'cozuldu':
        this.cozuldu(o.yildiz);
        break;
      default:
        break;
    }
  }

  private guncelle(): void {
    const o = this.oturum;
    // Kalpler: kaybedilen kalp kısa bir kırılma animasyonuyla boşalır.
    const kalp = o.kalp;
    const enCok = Math.max(3, kalp);
    let html = '';
    for (let i = 0; i < enCok; i++) {
      const kirildi = i >= kalp && i < this.oncekiKalp;
      html += `<span class="kalp${i < kalp ? ' dolu' : ''}${kirildi ? ' kirildi' : ''}">${kalpSvg(i < kalp)}</span>`;
    }
    this.kalpler.innerHTML = html;
    this.kalpler.setAttribute('aria-label', t('oyun.kalpDurumu', { sayi: kalp }));
    this.oncekiKalp = kalp;
    this.dGeri.disabled = !o.geriAlinabilir || o.cozuldu;
    this.dIleri.disabled = !o.ileriAlinabilir || o.cozuldu;
    this.dYaprak.setAttribute('aria-pressed', String(o.notKipi));
    this.dYaprak.classList.toggle('acik', o.notKipi);
    this.dYaprak.setAttribute('aria-label', o.notKipi ? t('oyun.notKipiAcik') : t('oyun.notKipiKapali'));
    this.dIpucu.disabled = o.cozuldu || o.kilitli;
  }

  private duyur(m: string): void {
    this.canli.textContent = '';
    window.setTimeout(() => (this.canli.textContent = m), 30);
  }

  private gecmisHamlesi(f: () => boolean): void {
    const oldu = this.tahta.sessizce(f);
    if (oldu) oynat('geriAl');
  }

  // ---------------------------------------------------------------- öğretici

  private isaretYerlestir(): void {
    if (!this.isaret) return;
    const aydinlik = new Set<number>();
    for (const h of this.tahta.parcaHucreleri()) {
      const p = this.tahta.parca(h);
      if (p) for (const x of this.tahta.aydinlatilanlar(h, p)) aydinlik.add(x);
    }
    const hedef = ipucuHucresi({
      g: this.s.veri.g,
      y: this.s.veri.y,
      hucreler: this.oturum.seviye.hucreler,
      cozum: this.oturum.seviye.cozum,
      parca: (h) => this.tahta.parca(h),
      verilen: (h) => this.tahta.verilenMi(h),
      aydinlik,
    });
    if (hedef < 0) {
      this.isaretGizle();
      return;
    }
    const m = this.tahta.hucreMerkezi(hedef);
    this.isaret.style.left = `${m.x}px`;
    this.isaret.style.top = `${m.y}px`;
    this.isaret.style.setProperty('--kare', `${m.kare}px`);
  }

  private isaretGizle(): void {
    if (!this.isaret) return;
    this.isaret.remove();
    this.gozlemci?.disconnect();
  }

  // ---------------------------------------------------------------- ipucu

  /** Açıklamalı ipucu (bulmaca/ipucu). Motor hata verirse en basit doğru-hamle ipucuna düşer. */
  private ipucuIste(): void {
    const o = this.oturum;
    if (o.cozuldu || o.kilitli) return;
    o.oturt();
    let ip: Ipucu | null = null;
    try {
      const acik: { hucre: number; tur: NonNullable<ReturnType<Oturum['parca']>> }[] = [];
      for (let h = 0; h < o.seviye.g * o.seviye.y; h++) {
        const p = o.parca(h);
        if (p !== null) acik.push({ hucre: h, tur: p });
      }
      ip = ipucuVer(this.s.veri, acik);
    } catch {
      ip = null;
    }
    if (!ip) {
      const h = ipucuHucresi({
        g: o.seviye.g,
        y: o.seviye.y,
        hucreler: o.seviye.hucreler,
        cozum: o.seviye.cozum,
        parca: (x) => this.tahta.parca(x),
        verilen: (x) => this.tahta.verilenMi(x),
      });
      if (h < 0) return;
      ip = { tur: 'koy', hucreler: [h], vurgula: [], anahtar: '', degiskenler: {} };
    }
    if (ip.tur === 'bitti' || ip.tur === 'yok') {
      oynat('tik');
      this.baloncukGoster(t(ip.anahtar, ip.degiskenler));
      return;
    }
    oynat('ipucu');
    this.tahta.ipucuGoster(ip.hucreler, ip.vurgula, ip.tur);
    if (ip.anahtar) this.baloncukGoster(t(ip.anahtar, ip.degiskenler));
    o.ipucuKullanildi();
  }

  private baloncukGoster(m: string): void {
    this.baloncuk.querySelector('p')!.textContent = m;
    this.baloncuk.hidden = false;
  }

  private ipucuKapat(): void {
    this.baloncuk.hidden = true;
    this.tahta.ipucuGizle();
  }

  // ---------------------------------------------------------------- pencereler

  /** Menü gibi dış pencereler için süreyi durdurur/sürdürür. */
  duraklat(): void {
    this.tahta.oturmayiTamamla();
    this.oturum.duraklat();
  }
  surdur(): void {
    if (!this.pencere) this.oturum.surdur();
  }

  private kalpBittiAc(): void {
    if (this.bitti || !this.oturum.kilitli || this.pencere) return;
    const p = pencereAc({ baslik: t('kalpBitti.baslik'), kapatilabilir: false, sinif: 'pencere-kalp' });
    this.pencere = p;
    const metin = document.createElement('p');
    metin.textContent = t('kalpBitti.metin');
    const al = dugme(t('kalpBitti.kalpAl'), async () => {
      al.disabled = true;
      const odul = await this.s.odulluReklam();
      al.disabled = false;
      if (!odul || this.bitti) return;
      this.pencere = null;
      p.kapat();
      this.oturum.kalpEkle(1);
      this.duyur(t('reklam.tamam'));
    }, 'birincil');
    const alt = document.createElement('small');
    alt.className = 'dugme-aciklama';
    alt.textContent = t('kalpBitti.reklam');
    const bastan = dugme(t('kalpBitti.bastanBasla'), () => {
      this.pencere = null;
      p.kapat();
      this.oturum.yenidenBaslat();
    });
    p.govde.append(metin, al, alt, bastan);
  }

  private cozuldu(yildiz: 1 | 2 | 3): void {
    this.s.cozuldu(yildiz);
    oynat('seviyeTamam');
    muzikYukselis();
    this.ipucuKapat();
    this.isaretGizle();
    this.duyur(t('oyun.cozuldu'));
    const pl = dunyaPaleti(this.s.dunya);
    const kutu = this.tahta.tuval;
    this.kutlama = new Kutlama({
      tahta: this.tahta,
      tahtaKutusu: () => {
        const r = kutu.getBoundingClientRect();
        return { left: r.left, top: r.top };
      },
      sonHucre: this.tahta.sonKonan,
      renk: { cekirdek: ORTAK.fenerCekirdek, hale: pl.vurgu },
      hareketAzalt: this.s.hareketAzalt(),
      dusukGuc: dusukGucMu(),
      tohum: this.s.no * 7919,
      bitti: () => {
        document.removeEventListener('pointerdown', this.atlamaDinle, true);
        this.kutlama = null;
        if (!this.bitti) this.sonucAc(yildiz);
      },
    });
    document.addEventListener('pointerdown', this.atlamaDinle, true);
    this.kutlama.baslat();
  }

  private sonucAc(yildiz: 1 | 2 | 3): void {
    const p = pencereAc({ baslik: t('sonuc.seviyeTamam'), kapatilabilir: false, sinif: 'pencere-sonuc' });
    this.pencere = p;
    const dost = document.createElement('div');
    dost.className = 'sonuc-dost dost dost--sevinc';
    dost.innerHTML = dostSvg(varsayilanDost(this.s.dunya, this.tahta.sonKonan < 0 ? 0 : this.tahta.sonKonan), 'sevinc');
    const yildizlar = document.createElement('div');
    yildizlar.className = 'sonuc-yildizlar';
    yildizlar.setAttribute('role', 'img');
    yildizlar.setAttribute('aria-label', t('sonuc.yildiz', { sayi: yildiz }));
    for (let i = 0; i < 3; i++) {
      const y = document.createElement('span');
      y.className = `yildiz${i < yildiz ? ' dolu' : ''}`;
      y.style.setProperty('--sira', String(i));
      y.innerHTML = yildizSvg(44);
      yildizlar.appendChild(y);
      // CSS yıldız düşüşüyle eş: 500 ms + sıra × 180 ms (hareket azaltmada beklemeden)
      if (i < yildiz) oynat('yildiz', { adim: i + 1, gecikme: this.s.hareketAzalt() ? i * 0.12 : 0.5 + i * 0.18 });
    }
    const sonraki = dugme(t('sonuc.sonraki'), () => this.s.sonraki(), 'birincil');
    const tekrar = dugme(t('sonuc.tekrar'), () => this.s.tekrar());
    const secim = dugme(t('oyun.seviyeler'), () => this.s.seviyeler(), 'ikincil');
    p.govde.append(dost, yildizlar, sonraki, tekrar, secim);
    sonraki.focus();
  }

  yokEt(): void {
    this.bitti = true;
    this.abonelik();
    document.removeEventListener('visibilitychange', this.gorunurlukDegisti);
    document.removeEventListener('pointerdown', this.atlamaDinle, true);
    this.kutlama?.durdur();
    this.gozlemci?.disconnect();
    this.pencere?.kapat();
    this.pencere = null;
    this.tahta.yokEt();
    this.kok.remove();
  }
}
