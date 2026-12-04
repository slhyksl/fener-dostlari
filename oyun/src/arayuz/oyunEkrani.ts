// Oyun ekranı (Ajan 17): üstte kalpler, seviye no, menü; ortada tahta; altta başparmak
// bölgesinde geri al, ileri al, yaprak kipi, ipucu. Sonuç ve kalp bitti pencereleri.

import { ipucuVer, type Ipucu } from '../../../bulmaca/ipucu/ipucu.ts';
import { t } from '../dil/dil.ts';
import { dusukGucMu } from '../efekt/cihaz.ts';
import { Kutlama } from '../efekt/kutlama.ts';
import { BASLANGIC_KALBI, yeniOturum, type AnlikGoruntu, type Oturum, type OyunOlayi } from '../oynanis/index.ts';
import type { IpucuKaynagi, SeviyeSonucu } from '../meta/index.ts';
import { dostSvg } from '../sanat/dostlar.ts';
import { muzikBaslat, muzikYukselis, oynat } from '../ses/index.ts';
import { dunyaPaleti, ORTAK } from '../sanat/palet.ts';
import { TahtaGorunumu, type IpucuVurgusu, type TahtaSeviyesi } from '../tahta/index.ts';
import { dostMetinleri } from './metaGorunum.ts';
import { IsikSayaci, SeriGostergesiOgesi, isikSvg } from './ustSerit.ts';
import { ipucuHucresi } from './ipucu.ts';
import { dugme, pencereAc, type Pencere } from './pencere.ts';
import { bildirim } from './bildirim.ts';
import { odulluSonucAnahtari, type OdulluBaglanti } from './gelirKoprusu.ts';
import { kalpSvg, SIMGE, yildizSvg } from './simgeler.ts';
import { kuralKarti } from '../ogretici/kart.ts';
import type { KuralTanimi } from '../ogretici/kurallar.ts';

export interface OyunEkraniSecenekleri {
  veri: TahtaSeviyesi;
  dunya: number;
  /** 1'den başlayan seviye numarası (görünen). */
  no: number;
  /** Öğretici işaret gösterilsin mi (ilk seviye, henüz çözülmemiş). */
  ogretici: boolean;
  /**
   * Dünyanın yeni kuralı ilk kez görülüyorsa tahtanın üstünde kural kartı (oyun/src/ogretici).
   * `kapandi`: oyuncu kartı kapattı ya da seviyeyi çözdü (bir daha gösterilmez).
   */
  kuralKarti?: { kural: KuralTanimi; kapandi: () => void } | null;
  hareketAzalt: () => boolean;
  /** Ödüllü reklam (yalnızca oyuncu düğmeye basınca; kalan hak 0 ise düğme yok). */
  odullu: OdulluBaglanti;
  /** Kusursuz Seri kalkanı (kademe ≥ 2): seviyedeki ilk yanlış kalp götürmez. */
  kalkan?: boolean;
  /** Seviye çözüldü; meta sonucu (ışık, seri, yeni dost) sonuç penceresinde gösterilir. */
  cozuldu: (yildiz: 1 | 2 | 3, kalpAlindi: boolean) => SeviyeSonucu | null | void;
  /** Tahtada feneri taşıyan (seçili) dost. */
  dost: string;
  /** Tahta altındaki ilerleme yazısı (ör. "1. dünya · 12 / 75"). */
  ilerleme?: string;
  /** Meta bağlantısı (yoksa ipucu bedava, kalp yalnızca reklamla). */
  ekonomi?: OyunEkonomisi;
  /** Kalpler bitti ve oyuncu baştan başladı (seviye kaybı: Kusursuz Seri sıfırlanır). */
  kaybedildi?: () => void;
  /** Yarıda kalmış oturumun anlık görüntüsü (sayfa yenilenince kaldığı yerden). */
  anlik?: AnlikGoruntu | null;
  /** Oturum değişti: anlık görüntüyü kaydet (çözülünce null). */
  oturumDegisti?: (anlik: AnlikGoruntu | null) => void;
  sonraki: () => void;
  tekrar: () => void;
  harita: () => void;
  menu: () => void;
}

/** Oyun ekranının meta katmanıyla bağlantısı (Ajan 15'in Meta'sı üzerinden Uygulama kurar). */
export interface OyunEkonomisi {
  isik(): number;
  seriSayac(): number;
  kalpFiyati: number;
  /** Işıkla +1 kalp öder; yetmezse false. */
  kalpIsikla(): boolean;
  /** Kademe ≥ 4: seviye başında 1 bedava ipucu. */
  bedavaIpucu: boolean;
  /** İpucu için ödeme (gerekirse pencereyle sorar). null: oyuncu vazgeçti. */
  ipucuIzni(bedavaHak: boolean): Promise<IpucuKaynagi | null>;
  /**
   * Seviye sonu ×2 (ödüllü reklam; ekonomi.md §7): `teklif()` son bitişin eklenecek ışığı (0 → düğme yok),
   * `uygula()` ödülü verir (eklenen ışık; 0 = verilmedi), `baglam` reklamın tek seferlik bağlamı.
   */
  ikiKat?: { teklif(): number; uygula(): number; baglam: string };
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
  private kart: HTMLElement | null = null;
  private readonly abonelik: () => void;
  private readonly gozlemci: ResizeObserver | null = null;
  private pencere: Pencere | null = null;
  private kutlama: Kutlama | null = null;
  private oncekiKalp: number;
  private bitti = false;
  private bedavaIpucu: boolean;
  private ipucuBekliyor = false;
  private readonly bilgiDost: HTMLElement;
  private readonly seri: SeriGostergesiOgesi | null = null;
  private readonly gorunurlukDegisti = () => {
    if (document.hidden) this.oturum.duraklat();
    else if (!this.pencere) this.oturum.surdur();
  };
  private readonly atlamaDinle = () => {
    this.kutlama?.atla();
  };

  constructor(kap: HTMLElement, s: OyunEkraniSecenekleri) {
    this.s = s;
    this.oturum = yeniOturum(s.veri, { kalkan: s.kalkan === true });
    if (s.anlik) {
      try {
        this.oturum.geriYukle(s.anlik);
      } catch {
        /* başka sürüm/seviye: baştan başlanır */
      }
    }
    this.oncekiKalp = this.oturum.kalp;
    // Bedava ipucu seviye başında verilir; kaldığı yerden sürülen seviyede ipucu kullanılmışsa yok.
    this.bedavaIpucu = !!s.ekonomi?.bedavaIpucu && this.oturum.ipucuSayisi === 0;

    const kok = document.createElement('section');
    kok.className = 'ekran ekran-oyun';
    kok.innerHTML = `
      <header class="ust-cubuk">
        <div class="kalpler" role="img"></div>
        <div class="seviye-no"></div>
        <button type="button" class="simge-dugme d-menu"></button>
      </header>
      <div class="tahta-alani"><div class="tahta-kap"></div></div>
      <div class="oyun-bilgi"><span class="bilgi-dost" role="img"></span><div class="bilgi-orta"><span class="bilgi-ilerleme"></span></div></div>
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
    this.bilgiDost = bul('.bilgi-dost');
    this.bilgiDost.setAttribute('aria-label', t('oyun.dostTasiyor', { ad: t(dostMetinleri(s.dost).ad) }));
    this.dostIfade('normal');
    bul('.bilgi-ilerleme').textContent = s.ilerleme ?? '';
    if (s.ekonomi) {
      this.seri = new SeriGostergesiOgesi(s.ekonomi.seriSayac(), true);
      bul('.bilgi-orta').prepend(this.seri.kok);
    }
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
      dostSec: () => s.dost,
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

    if (s.kuralKarti) {
      const kk = s.kuralKarti;
      this.kart = kuralKarti(kk.kural, () => {
        this.kart = null;
        kok.classList.remove('kartli');
        kk.kapandi();
      }, s.dost);
      kok.classList.add('kartli');
      bul('.tahta-alani').before(this.kart);
    }

    this.abonelik = this.oturum.abone((o) => this.olay(o));
    muzikBaslat(s.dunya);
    document.addEventListener('visibilitychange', this.gorunurlukDegisti);
    this.guncelle();
    // Kalpler bitmişken yenilenen sayfa: pencere yeniden açılır (oyuncu takılı kalmasın).
    if (this.oturum.kilitli) window.setTimeout(() => this.kalpBittiAc(), 300);
  }

  /** Kalpler bitti ve kalp alınarak sürdürüldü mü (Kusursuz Seri büyümez). */
  get kalpAlindi(): boolean {
    return this.oturum.kalpKaybi >= BASLANGIC_KALBI;
  }

  /** Seviyenin ortasında mı: en az bir hamle yapılmış ve çözülmemiş (güncelleme beklesin). */
  get ortasinda(): boolean {
    return !this.oturum.cozuldu && (this.oturum.geriAlinabilir || this.oturum.kalpKaybi > 0 || this.oturum.ipucuSayisi > 0);
  }

  /** Açık pencere var mı? */
  get pencereAcik(): boolean {
    return this.pencere !== null || this.kutlama !== null;
  }

  private dostIfade(ifade: 'normal' | 'sevinc' | 'saskin'): void {
    const sinif = ifade === 'normal' ? 'dost--uyku' : `dost--${ifade}`;
    this.bilgiDost.innerHTML = `<span class="dost ${sinif}">${dostSvg(this.s.dost, ifade)}</span>`;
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
        this.dostIfade('saskin');
        if (o.kalkan) {
          // Kalkan karşıladı: kalp gitmedi, azarlama yok.
          const m = t('oyun.kalkanKarsiladi');
          this.duyur(m);
          bildirim(m, 2600);
          this.guncelle();
          break;
        }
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
    if (o.kalkanHazir) html += `<span class="kalkan" title="${t('oyun.kalkanHazir')}">${SIMGE.kalkan}</span>`;
    this.kalpler.innerHTML = html;
    const kalpEtiket = t('oyun.kalpDurumu', { sayi: kalp });
    this.kalpler.setAttribute('aria-label', o.kalkanHazir ? `${kalpEtiket}. ${t('oyun.kalkanHazir')}` : kalpEtiket);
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
    if (this.s.ekonomi) {
      if (this.ipucuBekliyor) return;
      this.ipucuBekliyor = true;
      const bedava = this.bedavaIpucu;
      const goster = ip;
      this.oturum.duraklat();
      void this.s.ekonomi.ipucuIzni(bedava).then((kaynak) => {
        this.ipucuBekliyor = false;
        if (this.bitti) return;
        if (!this.pencere) this.oturum.surdur();
        if (!kaynak || this.oturum.cozuldu || this.oturum.kilitli) return;
        if (kaynak === 'bedava') this.bedavaIpucu = false;
        this.ipucuUygula(goster);
      });
      return;
    }
    this.ipucuUygula(ip);
  }

  private ipucuUygula(ip: Ipucu): void {
    const o = this.oturum;
    oynat('ipucu');
    // bitti/yok türleri ipucuIste içinde ayıklandı.
    this.tahta.ipucuGoster(ip.hucreler, ip.vurgula, ip.tur as IpucuVurgusu);
    if (ip.anahtar) this.baloncukGoster(ipucuMetni(ip));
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
    p.govde.append(metin);
    const kalan = this.s.odullu.kalan('kalp');
    if (kalan > 0) {
      // Ödül düğmeden önce açıkça yazılı; düğme "reklam izle" der; kalan hak görünür.
      const al = dugme(t('odullu.kalp'), async () => {
        al.disabled = true;
        const d = await this.s.odullu.izle('kalp', () => {
          if (this.bitti || !this.oturum.kilitli) return false;
          this.oturum.kalpEkle(1);
          return true;
        });
        al.disabled = false;
        if (this.bitti) return;
        if (d === 'odul') {
          this.pencere = null;
          p.kapat();
          this.duyur(t('reklam.tamam'));
          bildirim(t('reklam.tamam'), 2000);
          return;
        }
        const a = odulluSonucAnahtari(d);
        if (a) bildirim(t(a), 2600);
      }, 'birincil');
      const alt = document.createElement('small');
      alt.className = 'dugme-aciklama';
      alt.textContent = t('odullu.kalan', { sayi: kalan });
      p.govde.append(al, alt);
    }
    const e = this.s.ekonomi;
    if (e) {
      const yeter = e.isik() >= e.kalpFiyati;
      const isikla = dugme(t('kalpBitti.isikTanesi', { fiyat: e.kalpFiyati }), () => {
        if (this.bitti || !e.kalpIsikla()) return;
        this.pencere = null;
        p.kapat();
        this.oturum.kalpEkle(1);
        this.duyur(t('reklam.tamam'));
      });
      isikla.disabled = !yeter;
      isikla.prepend(document.createRange().createContextualFragment(isikSvg(20)));
      isikla.classList.add('isikli');
      p.govde.appendChild(isikla);
      if (!yeter) {
        const y = document.createElement('small');
        y.className = 'dugme-aciklama';
        y.textContent = t('kalpBitti.yetersiz');
        p.govde.appendChild(y);
      }
    }
    const bastan = dugme(t('kalpBitti.bastanBasla'), () => {
      this.pencere = null;
      p.kapat();
      this.oturum.yenidenBaslat();
      this.bedavaIpucu = !!this.s.ekonomi?.bedavaIpucu;
      this.s.kaybedildi?.();
    });
    p.govde.append(bastan);
  }

  private cozuldu(yildiz: 1 | 2 | 3): void {
    const odul = this.s.cozuldu(yildiz, this.kalpAlindi) ?? null;
    this.dostIfade('sevinc');
    oynat('seviyeTamam');
    muzikYukselis();
    this.ipucuKapat();
    this.isaretGizle();
    this.kartKapat();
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
        if (!this.bitti) this.sonucAc(yildiz, odul);
      },
    });
    document.addEventListener('pointerdown', this.atlamaDinle, true);
    this.kutlama.baslat();
  }

  /** Kural kartı açıksa kapatır (seviye çözüldü: kural öğrenildi, bir daha gösterilmez). */
  private kartKapat(): void {
    this.kart?.querySelector<HTMLButtonElement>('.d-kural-kapat')?.click();
  }

  private sonucAc(yildiz: 1 | 2 | 3, odul: SeviyeSonucu | null): void {
    const p = pencereAc({ baslik: t('sonuc.seviyeTamam'), kapatilabilir: false, sinif: 'pencere-sonuc' });
    this.pencere = p;
    const dost = document.createElement('div');
    dost.className = 'sonuc-dost dost dost--sevinc';
    dost.innerHTML = dostSvg(this.s.dost, 'sevinc');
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
    p.govde.append(dost, yildizlar);
    const satir = odul ? this.odulSatiri(odul, yildiz) : null;
    if (satir) p.govde.appendChild(satir.kutu);
    if (satir) this.ikiKatDugmesi(p, satir.ekle);
    const sonraki = dugme(t('sonuc.sonraki'), () => this.s.sonraki(), 'birincil');
    const tekrar = dugme(t('sonuc.tekrar'), () => this.s.tekrar());
    const harita = dugme(t('sonuc.harita'), () => this.s.harita(), 'ikincil');
    p.govde.append(sonraki, tekrar, harita);
    sonraki.focus();
  }

  /**
   * Sonuç penceresinde isteğe bağlı "Reklam izle: ışığı ikiye katla". Yalnızca oyuncu basınca reklam açılır; düğmeye
   * basılmazsa (Sonraki / Tekrar / Harita) kazanılmış hiçbir şey kaybolmaz. Kalan hak 0 ya da teklif yoksa düğme yok.
   */
  private ikiKatDugmesi(p: Pencere, ekle: (n: number) => void): void {
    const ik = this.s.ekonomi?.ikiKat;
    const teklif = ik?.teklif() ?? 0;
    const kalan = this.s.odullu.kalan('seviyeSonuIkiKat');
    if (!ik || teklif <= 0 || kalan <= 0) return;
    const alt = document.createElement('small');
    alt.className = 'dugme-aciklama';
    alt.textContent = t('odullu.kalan', { sayi: kalan });
    const d = dugme(t('odullu.ikiKat', { sayi: teklif }), async () => {
      d.disabled = true;
      let eklenen = 0;
      const sonuc = await this.s.odullu.izle(
        'seviyeSonuIkiKat',
        () => {
          eklenen = ik.uygula();
          return eklenen > 0;
        },
        ik.baglam,
      );
      if (this.bitti) return;
      if (sonuc === 'odul' && eklenen > 0) {
        d.remove();
        alt.remove();
        ekle(eklenen);
        const m = t('sonuc.ikiKatAlindi', { sayi: eklenen });
        this.duyur(m);
        bildirim(m, 2200);
        oynat('tik');
        return;
      }
      d.disabled = false;
      const a = odulluSonucAnahtari(sonuc);
      if (a) bildirim(t(a), 2600);
    });
    d.classList.add('isikli', 'd-iki-kat');
    d.prepend(document.createRange().createContextualFragment(isikSvg(20)));
    p.govde.append(d, alt);
  }

  /** Sonuç penceresinde ışık kazancı (sayarak), seri artışı ve yeni dostlar. `ekle`: ×2 sonrası toplamı büyütür. */
  private odulSatiri(o: SeviyeSonucu, yildiz: number): { kutu: HTMLElement; ekle: (n: number) => void } {
    const az = this.s.hareketAzalt();
    const kutu = document.createElement('div');
    kutu.className = 'sonuc-odul';
    // Yıldızlar düştükten sonra başlasın.
    const gecikme = az ? 0 : 500 + yildiz * 180 + 250;
    const satir = document.createElement('div');
    satir.className = 'odul-satir';
    const isik = new IsikSayaci(0);
    isik.kok.classList.add('odul-isik');
    isik.kok.setAttribute('aria-label', t('sonuc.isikEtiket', { sayi: o.isik }));
    isik.kok.querySelector('.isik-sayi')!.textContent = '+0';
    satir.appendChild(isik.kok);
    const seri = new SeriGostergesiOgesi(o.seri.oncekiSayac);
    seri.kok.classList.add('odul-seri');
    satir.appendChild(seri.kok);
    kutu.appendChild(satir);
    const notlar = document.createElement('div');
    notlar.className = 'odul-notlar';
    const not = (m: string, sinif = '') => {
      const n = document.createElement('p');
      n.className = `odul-not ${sinif}`.trim();
      n.textContent = m;
      notlar.appendChild(n);
      return n;
    };
    if (o.seri.kademe > o.seri.oncekiKademe) not(t('sonuc.kademe', { kademe: o.seri.kademe }), 'kademe');
    else if (!o.seri.buyudu) not(t('sonuc.seriKorundu'));
    if (o.dunyaBitti) not(t('sonuc.dunyaBitti'), 'dunya');
    for (const id of o.album.yeniDostlar) not(t('sonuc.yeniDost', { ad: t(dostMetinleri(id).ad) }), 'dost-not');
    for (const aile of o.album.tamamSayfalar) not(t('album.sayfaTamam', { aile: t(`aile.${aile}.ad`) }), 'dost-not');
    kutu.appendChild(notlar);
    let toplam = o.isik;
    let sayildi = false;
    const ekle = (n: number) => {
      toplam += n;
      isik.kok.setAttribute('aria-label', t('sonuc.isikEtiket', { sayi: toplam }));
      if (sayildi) isik.kok.querySelector('.isik-sayi')!.textContent = `+${toplam}`;
    };
    window.setTimeout(() => {
      if (this.bitti) return;
      const sayi = isik.kok.querySelector('.isik-sayi')!;
      sayildi = true;
      if (az || toplam <= 0) sayi.textContent = `+${toplam}`;
      else {
        let n = 0;
        const adim = Math.max(1, Math.ceil(toplam / 16));
        isik.kok.classList.add('parla');
        const z = window.setInterval(() => {
          n = Math.min(toplam, n + adim);
          sayi.textContent = `+${n}`;
          if (n >= toplam || this.bitti) window.clearInterval(z);
        }, 40);
      }
      if (o.isik > 0) oynat('tik');
      seri.ayarla(o.seri.sayac, !az && o.seri.buyudu);
      notlar.classList.add('gorunur');
    }, gecikme);
    return { kutu, ekle };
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

/** İpucu baloncuğunun metni: ana cümle ve varsa kurala özgü ek cümle. */
export function ipucuMetni(ip: Pick<Ipucu, 'anahtar' | 'degiskenler' | 'ek'>): string {
  const ana = t(ip.anahtar, ip.degiskenler);
  return ip.ek ? `${ana} ${t(ip.ek.anahtar, ip.ek.degiskenler)}` : ana;
}
