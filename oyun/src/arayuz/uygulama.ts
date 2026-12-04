// Uygulama (Ajan 17): ekranlar arası geçiş (oyun, yolculuk haritası, albüm); ilerleme, ekonomi,
// seri ve albüm meta katmanından (oyun/src/meta, Ajan 15), kalıcı veri kayıttan (Ajan 16).
// İlk açılış: kayıt/izin/reklam yok; doğrudan Dünya 1 Seviye 1. Harita ilk seviye çözülünce görünür.

import { t } from '../dil/dil.ts';
import { arkaPlanAtesBocekleri } from '../efekt/atesBocekleri.ts';
import { dusukGucMu, sistemHareketAzalt } from '../efekt/cihaz.ts';
import { EKONOMI, kimlikCoz, seviyeKimligi, siradakiSeviye, toplamYildiz, type IpucuKaynagi, type Meta } from '../meta/index.ts';
import { dostAnimasyonCss } from '../sanat/dostlar.ts';
import { dunyaArkaPlanSvg } from '../sanat/ortam.ts';
import { dunyaPaleti } from '../sanat/palet.ts';
import { sesAyarlariniUygula } from '../ses/index.ts';
import { albumAc } from './albumEkrani.ts';
import { ayarlariUygula } from './ayarlar.ts';
import { haritaAc } from './harita.ts';
import type { OyunKaydi } from './kayitKoprusu.ts';
import { OyunEkrani } from './oyunEkrani.ts';
import { dugme, pencereAc } from './pencere.ts';
import { sahteOdulluReklam } from './sahteReklam.ts';
import { paketEkle, paketliDunyalar, paketYukle, yukluPaket, type DunyaPaketi } from './seviyePaketleri.ts';
import { isikSvg } from './ustSerit.ts';

export type { DunyaPaketi } from './seviyePaketleri.ts';

/** Yenilikler penceresinin verisi (oyun/src/guncelleme acilisYenilikleri). */
export interface YeniliklerVerisi {
  surum: string;
  tarih: string;
  maddeler: string[];
}

/** Oyunun kökü. */
export class Uygulama {
  private readonly kap: HTMLElement;
  private readonly kayit: OyunKaydi;
  private readonly meta: Meta;
  private oyun: OyunEkrani | null = null;
  private ekranKapat: (() => void) | null = null;
  private simdiki: { dunya: number; no: number } = { dunya: 1, no: 1 };
  private arkaDunya = 0;
  private acikPencere = 0;
  private readonly guvenliDinleyiciler: (() => void)[] = [];

  /** `paket`: giriş noktasının önceden yüklediği dünya paketi (yoksa null; paketler tembel yüklenir). */
  constructor(kap: HTMLElement, paket: DunyaPaketi | null, kayit: OyunKaydi) {
    this.kap = kap;
    this.kayit = kayit;
    this.meta = kayit.meta;
    if (paket) paketEkle(paket);
  }

  /** Arka planı kurar ve açılış ekranını açar. `kurtarildi`: kayıt yedekten kurtarıldıysa bildirim. */
  async baslat(kurtarildi = false): Promise<void> {
    ayarlariUygula(this.kayit.ayarlar());
    const stil = document.createElement('style');
    stil.textContent = dostAnimasyonCss();
    document.head.appendChild(stil);
    const pl = dunyaPaleti(1);
    arkaPlanAtesBocekleri(document.body, { cekirdek: pl.ozelAcik, hale: pl.vurgu }, {
      adet: 9,
      dusukGuc: dusukGucMu(),
      hareketAzalt: this.hareketAzalt(),
      tohum: 1,
    });
    // Eski kayıt (K1/K2 ilerlemesi): hak edilmiş dostlar sessizce albüme gelir.
    if (toplamYildiz(this.meta.kayit) > 0) this.meta.albumGuncelle();

    const sure = this.kayit.surenOturum();
    const sureYer = sure ? kimlikCoz(sure.seviyeId) : null;
    if (sureYer && (await this.seviyeAc(sureYer.dunya, sureYer.no))) {
      /* kaldığı yerden */
    } else if (toplamYildiz(this.meta.kayit) === 0) {
      await this.seviyeAc(1, 1);
    } else {
      await this.haritaAc();
    }
    if (kurtarildi) bildirim(t('kayit.kurtarildi'));
  }

  /** Hareket azaltma: sistem tercihi ya da oyun ayarı. */
  hareketAzalt = (): boolean => this.kayit.ayarlar().hareketAzalt || sistemHareketAzalt();

  /** Dünyanın arka planını gövdeye koyar. */
  private dunyaArkaPlani(dunya: number): void {
    if (this.arkaDunya === dunya) return;
    this.arkaDunya = dunya;
    const pl = dunyaPaleti(dunya);
    document.body.style.setProperty('--arka-plan', `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(dunyaArkaPlanSvg(dunya))}")`);
    document.body.style.setProperty('--dunya-vurgu', pl.vurgu);
  }

  /** Açık dünyaların paketlerini yükler (harita için). */
  private async acikPaketleriYukle(): Promise<void> {
    const son = siradakiSeviye(this.meta.kayit, (d) => (paketliDunyalar().includes(d) ? 75 : 0))?.dunya ?? 1;
    const isler: Promise<unknown>[] = [];
    for (let d = 1; d <= son + 1; d++) if (this.meta.seviyeAcikMi(d, 1)) isler.push(paketYukle(d));
    await Promise.all(isler);
  }

  /** Oynanacak sıradaki seviye (yüklü paketlere göre). */
  private gecerliSeviye(): { dunya: number; no: number } | null {
    return siradakiSeviye(this.meta.kayit, (d) => yukluPaket(d)?.seviyeler.length ?? 0);
  }

  /** Seviyeyi açar (kilitliyse ya da pakette yoksa açılmaz → false). */
  async seviyeAc(dunya: number, no: number, bastan = false): Promise<boolean> {
    if (!this.meta.seviyeAcikMi(dunya, no)) return false;
    const paket = await paketYukle(dunya);
    const veri = paket?.seviyeler[no - 1];
    if (!paket || !veri) return false;
    this.ekranlariKapat();
    this.simdiki = { dunya, no };
    this.dunyaArkaPlani(dunya);
    const sure = this.kayit.surenOturum();
    const anlik = !bastan && sure?.seviyeId === veri.id ? sure.anlik : null;
    if (!anlik) this.kayit.surenOturumKaydet(veri.id, null);
    this.kayit.seviyeAcildi(veri.id);
    const avantaj = this.meta.avantajlar();
    const ilk = dunya === 1 && no === 1 && !this.meta.kayit.ilerleme[veri.id]?.cozuldu;
    this.oyun = new OyunEkrani(this.kap, {
      veri,
      dunya,
      no,
      ogretici: ilk,
      dost: this.meta.seciliDost(),
      ilerleme: t('oyun.ilerleme', { dunya, no, toplam: paket.seviyeler.length }),
      hareketAzalt: this.hareketAzalt,
      odulluReklam: sahteOdulluReklam,
      anlik,
      oturumDegisti: (a) => this.kayit.surenOturumKaydet(veri.id, a),
      cozuldu: (y, kalpAlindi) => {
        const id = veri.id || seviyeKimligi(dunya, no);
        const sonuc = this.meta.seviyeBitti({ id, yildiz: y, kalpAlindi });
        void this.kayit.seviyeCozuldu(id, y);
        this.guvenliAnBildir();
        return sonuc;
      },
      kaybedildi: () => this.seriKaybi(),
      ekonomi: {
        isik: () => this.meta.isik,
        seriSayac: () => this.meta.seriSayac,
        kalpFiyati: EKONOMI.harcama.kalp,
        kalpIsikla: () => {
          const oldu = this.meta.kalpAl();
          if (oldu) void this.kayit.hemenYaz();
          return oldu;
        },
        bedavaIpucu: avantaj.bedavaIpucu,
        ipucuIzni: (bedavaHak) => this.ipucuIzni(bedavaHak),
      },
      sonraki: () => void this.sonrakiSeviye(),
      tekrar: () => void this.seviyeAc(dunya, no, true),
      harita: () => void this.haritaAc(),
      menu: () => this.menuAc(),
    });
    return true;
  }

  private async sonrakiSeviye(): Promise<void> {
    const { dunya, no } = this.simdiki;
    if (await this.seviyeAc(dunya, no + 1)) return;
    if (await this.seviyeAc(dunya + 1, 1)) return;
    await this.haritaAc();
  }

  /** Yolculuk haritası. */
  async haritaAc(): Promise<void> {
    await this.acikPaketleriYukle();
    this.ekranlariKapat();
    this.dunyaArkaPlani(this.gecerliSeviye()?.dunya ?? 1);
    this.ekranKapat = haritaAc(this.kap, {
      meta: this.meta,
      paket: (d) => yukluPaket(d),
      gecerli: this.gecerliSeviye(),
      sec: (d, no) => void this.seviyeAc(d, no),
      album: () => this.albumAc(),
    });
    this.guvenliAnBildir();
  }

  /** Albüm. */
  albumAc(): void {
    this.ekranlariKapat();
    this.ekranKapat = albumAc(this.kap, { meta: this.meta, geri: () => void this.haritaAc() });
  }

  /** `/gunluk` bağlantısı: günlük ekranı ayrı iş; şimdilik haritayı açar. */
  gunlukAc(): void {
    void this.haritaAc();
  }

  // ---------------------------------------------------------------- ekonomi pencereleri

  /** İpucu ödemesi: bedava hak / stok / yardım eli sorgusuz; yoksa ışık ya da reklam seçeneği sorulur. */
  private ipucuIzni(bedavaHak: boolean): Promise<IpucuKaynagi | null> {
    const kendiliginden = this.meta.ipucuOde({ bedavaHak, isikla: false });
    if (kendiliginden) {
      if (kendiliginden === 'yardimEli') bildirim(t('ipucuOde.yardimEli'));
      if (kendiliginden === 'bedava') bildirim(t('ipucuOde.bedava'), 2600);
      return Promise.resolve(kendiliginden);
    }
    return new Promise((coz) => {
      let sonuc: IpucuKaynagi | null = null;
      this.acikPencere++;
      const p = pencereAc({
        baslik: t('ipucuOde.baslik'),
        kapatilabilir: true,
        sinif: 'pencere-ipucu',
        kapaninca: () => {
          this.acikPencere--;
          coz(sonuc);
        },
      });
      const m = document.createElement('p');
      m.textContent = t('ipucuOde.metin');
      const reklam = dugme(t('ipucuOde.reklam'), async () => {
        reklam.disabled = true;
        const odul = await sahteOdulluReklam(t('reklam.testMetinOdul'));
        reklam.disabled = false;
        if (!odul) return;
        sonuc = 'reklam';
        p.kapat();
      }, 'birincil');
      const fiyat = EKONOMI.harcama.ipucu;
      const isikla = dugme(t('ipucuOde.isik', { fiyat }), () => {
        sonuc = this.meta.ipucuOde({ bedavaHak: false, isikla: true });
        if (sonuc) p.kapat();
      });
      isikla.prepend(document.createRange().createContextualFragment(isikSvg(20)));
      isikla.classList.add('isikli');
      isikla.disabled = this.meta.isik < fiyat;
      p.govde.append(m, reklam, isikla);
      if (isikla.disabled) {
        const y = document.createElement('small');
        y.className = 'dugme-aciklama';
        y.textContent = t('kalpBitti.yetersiz');
        p.govde.appendChild(y);
      }
      p.govde.appendChild(dugme(t('genel.iptal'), () => p.kapat(), 'ikincil'));
    });
  }

  /** Seviye kaybı: seri sıfırlanır; kurtarılabilirse (kademe ≥ 1) zaman baskısız teklif. */
  private seriKaybi(): void {
    this.meta.seviyeKaybedildi();
    const teklif = this.meta.kurtarmaTeklifi();
    if (!teklif) return;
    const oyun = this.oyun;
    oyun?.duraklat();
    this.acikPencere++;
    const p = pencereAc({
      baslik: t('seri.kurtar.baslik'),
      kapatilabilir: true,
      sinif: 'pencere-seri',
      kapaninca: () => {
        this.acikPencere--;
        oyun?.surdur();
      },
    });
    const m = document.createElement('p');
    m.textContent = t('seri.kurtar.metin', { sayi: teklif.sayac });
    const tamam = () => {
      p.kapat();
      bildirim(t('seri.kurtarildi'), 2600);
      void this.kayit.hemenYaz();
    };
    const reklam = dugme(t('seri.kurtar.reklam'), async () => {
      reklam.disabled = true;
      const odul = await sahteOdulluReklam(t('reklam.testMetinOdul'));
      reklam.disabled = false;
      if (odul && this.meta.seriKurtar('reklam')) tamam();
    }, 'birincil');
    const isikla = dugme(t('seri.kurtar.isik', { fiyat: teklif.fiyat }), () => {
      if (this.meta.seriKurtar('isik')) tamam();
    });
    isikla.prepend(document.createRange().createContextualFragment(isikSvg(20)));
    isikla.classList.add('isikli');
    isikla.disabled = this.meta.isik < teklif.fiyat;
    const vazgec = dugme(t('seri.kurtar.vazgec'), () => p.kapat(), 'ikincil');
    p.govde.append(m, reklam, isikla, vazgec);
  }

  // ---------------------------------------------------------------- güncelleme (Ajan 19) bağlantısı

  /** Güvenli an: seviyenin ortasında değil ve hiçbir pencere açık değil. */
  guvenliAnMi(): boolean {
    if (this.acikPencere > 0 || document.querySelector('.pencere-perde')) return false;
    return !this.oyun || !this.oyun.ortasinda;
  }

  /** Güvenli an olduğunda (seviye bitişi, harita) çağrılacak dinleyici. */
  guvenliAnDinle(f: () => void): void {
    this.guvenliDinleyiciler.push(f);
  }

  private guvenliAnBildir(): void {
    for (const f of this.guvenliDinleyiciler) f();
  }

  /** Yenilikler penceresi (açılışta bir kez); kapanınca `kapaninca`. */
  yeniliklerGoster(y: YeniliklerVerisi, kapaninca?: () => void): void {
    this.oyun?.duraklat();
    this.acikPencere++;
    const p = pencereAc({
      baslik: t('yenilikler.baslik'),
      kapatilabilir: true,
      sinif: 'pencere-yenilikler',
      kapaninca: () => {
        this.acikPencere--;
        this.oyun?.surdur();
        kapaninca?.();
      },
    });
    const s = document.createElement('p');
    s.className = 'yenilikler-surum';
    s.textContent = t('yenilikler.surum', { surum: y.surum });
    const liste = document.createElement('ul');
    liste.className = 'yenilikler-liste';
    for (const madde of y.maddeler) {
      const li = document.createElement('li');
      li.textContent = madde;
      liste.appendChild(li);
    }
    p.govde.append(s, liste, dugme(t('yenilikler.tamam'), () => p.kapat(), 'birincil'));
  }

  // ---------------------------------------------------------------- menü

  private menuAc(): void {
    const oyun = this.oyun;
    oyun?.duraklat();
    this.acikPencere++;
    const p = pencereAc({
      baslik: t('oyun.menu'),
      kapatilabilir: true,
      kapaninca: () => {
        this.acikPencere--;
        oyun?.surdur();
      },
      sinif: 'pencere-menu',
    });
    const harita = dugme(t('oyun.harita'), () => {
      p.kapat();
      void this.haritaAc();
    });
    const album = dugme(t('oyun.album'), () => {
      p.kapat();
      this.albumAc();
    });
    const bastan = dugme(t('kalpBitti.bastanBasla'), () => {
      p.kapat();
      void this.seviyeAc(this.simdiki.dunya, this.simdiki.no, true);
    });
    const etiket = document.createElement('label');
    etiket.className = 'ayar-satiri';
    const kutu = document.createElement('input');
    kutu.type = 'checkbox';
    kutu.checked = this.kayit.ayarlar().hareketAzalt;
    kutu.addEventListener('change', () => {
      this.kayit.ayarDegistir({ hareketAzalt: kutu.checked });
      ayarlariUygula(this.kayit.ayarlar());
    });
    const yazi = document.createElement('span');
    yazi.textContent = t('ayarlar.hareketAzalt');
    etiket.append(kutu, yazi);
    const sesSatiri = (tur: 'ses' | 'muzik', anahtar: string) => {
      const l = document.createElement('label');
      l.className = 'ayar-satiri';
      const k = document.createElement('input');
      k.type = 'checkbox';
      k.checked = this.kayit.sesAyarlari()[tur] > 0;
      k.addEventListener('change', () => {
        this.kayit.sesAnahtari(tur, k.checked);
        sesAyarlariniUygula(this.kayit.sesAyarlari());
      });
      const y = document.createElement('span');
      y.textContent = t(anahtar);
      l.append(k, y);
      return l;
    };
    const kapat = dugme(t('ayarlar.kapat'), () => p.kapat(), 'birincil');
    p.govde.append(harita, album, bastan, sesSatiri('ses', 'ayarlar.ses'), sesSatiri('muzik', 'ayarlar.muzik'), etiket, kapat);
  }

  private ekranlariKapat(): void {
    // Kalpler bitmişken seviyeden çıkmak da kayıptır (Kusursuz Seri sıfırlanır).
    if (this.oyun?.oturum.kilitli) this.meta.seviyeKaybedildi();
    this.oyun?.yokEt();
    this.oyun = null;
    this.ekranKapat?.();
    this.ekranKapat = null;
  }
}

/** Kısa, kendiliğinden kaybolan bildirim (ekran okuyucuya da duyurulur). */
export function bildirim(metin: string, sureMs = 4200): void {
  const b = document.createElement('div');
  b.className = 'bildirim';
  b.setAttribute('role', 'status');
  b.textContent = metin;
  document.body.appendChild(b);
  window.setTimeout(() => b.remove(), sureMs);
}
