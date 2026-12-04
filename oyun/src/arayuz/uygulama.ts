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
import type { OyunKipi } from '../gelir/index.ts';
import { sesAyarlariniUygula } from '../ses/index.ts';
import { albumAc } from './albumEkrani.ts';
import { ayarlariUygula } from './ayarlar.ts';
import { haritaAc } from './harita.ts';
import type { OyunKaydi } from './kayitKoprusu.ts';
import { OyunEkrani } from './oyunEkrani.ts';
import { bildirim } from './bildirim.ts';
import { cozulenSeviyeSayisi, GelirKoprusu, gunlukHediyeSecenekleri, odulluSonucAnahtari } from './gelirKoprusu.ts';
import { guvenliAnKarari } from './guvenliAn.ts';
import { dugme, pencereAc } from './pencere.ts';
import { paketEkle, paketliDunyalar, paketYukle, yukluPaket, type DunyaPaketi } from './seviyePaketleri.ts';
import { isikSvg } from './ustSerit.ts';
import { kuralListesi } from '../ogretici/kart.ts';
import { gosterilecekKart, kuralSayacAdi } from '../ogretici/kurallar.ts';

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
  /** Gelir katmanı (reklam, satın alma); main.ts bağlar. */
  readonly gelir: GelirKoprusu;
  private bitistenCikiliyor = false;

  /** `paket`: giriş noktasının önceden yüklediği dünya paketi (yoksa null; paketler tembel yüklenir). */
  constructor(kap: HTMLElement, paket: DunyaPaketi | null, kayit: OyunKaydi, gelir: GelirKoprusu = new GelirKoprusu()) {
    this.kap = kap;
    this.gelir = gelir;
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
    // ×2 reklamının tek seferlik bağlamı: bu deneme (gelir katmanı aynı bağlamı ikinci kez ödüllendirmez).
    const ikiKatBaglam = `${veri.id}#${this.meta.kayit.ilerleme[veri.id]?.deneme ?? 1}`;
    // Dünyanın yeni kuralı ilk kez görülüyorsa tahtanın üstünde kural kartı (kapatınca bir daha çıkmaz).
    const kural = gosterilecekKart(veri, dunya, (ad) => this.kayit.kuralGorulduMu(kuralSayacAdi(ad)));
    this.oyun = new OyunEkrani(this.kap, {
      veri,
      dunya,
      no,
      ogretici: ilk,
      kuralKarti: kural ? { kural, kapandi: () => this.kayit.kuralGoruldu(kuralSayacAdi(kural.ad)) } : null,
      dost: this.meta.seciliDost(),
      ilerleme: t('oyun.ilerleme', { dunya, no, toplam: paket.seviyeler.length }),
      hareketAzalt: this.hareketAzalt,
      odullu: this.gelir,
      kalkan: avantaj.kalkan,
      anlik,
      oturumDegisti: (a) => this.kayit.surenOturumKaydet(veri.id, a),
      cozuldu: (y, kalpAlindi) => {
        const id = veri.id || seviyeKimligi(dunya, no);
        const sonuc = this.meta.seviyeBitti({ id, yildiz: y, kalpAlindi });
        void this.kayit.seviyeCozuldu(id, y);
        this.gelir.seviyeBitti();
        // Güvenli an burada bildirilmez: kutlama ve sonuç penceresi sürüyor (K2 B2). Sonuç kapanınca sıradaki ekran bildirir.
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
        ikiKat: {
          teklif: () => this.meta.ikiKatTeklifi(veri.id),
          uygula: () => {
            const n = this.meta.isikIkiKat(veri.id);
            if (n > 0) void this.kayit.hemenYaz();
            return n;
          },
          baglam: ikiKatBaglam,
        },
      },
      // Bitiş ekranından çıkış: geçiş reklamı (kurallar izin verirse) sonraki ekran açılmadan önce.
      sonraki: () => void this.bitistenCik(() => this.sonrakiSeviye()),
      tekrar: () => void this.bitistenCik(() => this.seviyeAc(dunya, no, true)),
      harita: () => void this.bitistenCik(() => this.haritaAc()),
      menu: () => this.menuAc(),
    });
    // Yeni seviyenin ilk anı (henüz hamle yok): bekleyen güncelleme varsa şimdi uygulanabilir.
    this.guvenliAnBildir();
    return true;
  }

  /**
   * Seviye bitiş ekranından sonraki ekrana geçiş. Geçiş reklamı yalnızca burada sorulur (şartname 2.9; ilk oturum,
   * ilk 15 seviye, aralık ve günlük sınır gelir/reklamPolitikasi.ts'de). Reklam kapanmadan sonraki ekran açılmaz.
   */
  private async bitistenCik(git: () => Promise<unknown>, kip: OyunKipi = 'yolculuk'): Promise<void> {
    if (this.bitistenCikiliyor) return;
    this.bitistenCikiliyor = true;
    try {
      await this.gelir.bitisSonrasi(cozulenSeviyeSayisi(this.meta.kayit), kip);
      await git();
    } finally {
      this.bitistenCikiliyor = false;
    }
    // Sonuç penceresi kapandı, sıradaki ekran açıldı: güvenli an.
    this.guvenliAnBildir();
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
      hediye: {
        gorunur: () => {
          const s = gunlukHediyeSecenekleri(this.meta.gunlukHediye(), this.gelir.kalan('gunlukHediye'));
          return s.bedava || s.reklam;
        },
        ac: (bitti) => this.gunlukHediyeAc(bitti),
      },
    });
    this.guvenliAnBildir();
  }

  /** Albüm. */
  albumAc(): void {
    this.ekranlariKapat();
    this.ekranKapat = albumAc(this.kap, { meta: this.meta, geri: () => void this.haritaAc() });
    this.guvenliAnBildir();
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
      p.govde.appendChild(m);
      const kalan = this.gelir.kalan('ipucu');
      if (kalan > 0) {
        const reklam = dugme(t('odullu.ipucu'), async () => {
          reklam.disabled = true;
          const d = await this.gelir.izle('ipucu', () => {
            sonuc = 'reklam';
            return true;
          });
          reklam.disabled = false;
          if (d === 'odul') {
            p.kapat();
            return;
          }
          const a = odulluSonucAnahtari(d);
          if (a) bildirim(t(a), 2600);
        }, 'birincil');
        p.govde.append(reklam, kalanYazisi(kalan));
      }
      const fiyat = EKONOMI.harcama.ipucu;
      const isikla = dugme(t('ipucuOde.isik', { fiyat }), () => {
        sonuc = this.meta.ipucuOde({ bedavaHak: false, isikla: true });
        if (sonuc) p.kapat();
      });
      isikla.prepend(document.createRange().createContextualFragment(isikSvg(20)));
      isikla.classList.add('isikli');
      isikla.disabled = this.meta.isik < fiyat;
      p.govde.append(isikla);
      if (isikla.disabled) {
        const y = document.createElement('small');
        y.className = 'dugme-aciklama';
        y.textContent = t('kalpBitti.yetersiz');
        p.govde.appendChild(y);
      }
      p.govde.appendChild(dugme(t('genel.iptal'), () => p.kapat(), 'ikincil'));
    });
  }

  /**
   * Günlük hediye (ekonomi.md §2): sabit ve önceden görünür; çark/kutu yok. Bedava hediye tek dokunuşla alınır;
   * reklamla ek hediye isteğe bağlıdır ve kalan hak görünür. Pencereyi kapatmak hiçbir şey kaybettirmez.
   * `bitti`: pencere kapanınca (harita ışık sayacını ve düğmeyi günceller).
   */
  gunlukHediyeAc(bitti: () => void = () => {}): void {
    this.acikPencere++;
    const p = pencereAc({
      baslik: t('hediye.baslik'),
      kapatilabilir: true,
      sinif: 'pencere-hediye',
      kapaninca: () => {
        this.acikPencere--;
        bitti();
      },
    });
    const ciz = () => {
      p.govde.replaceChildren();
      const d = this.meta.gunlukHediye();
      const kalan = this.gelir.kalan('gunlukHediye');
      const sec = gunlukHediyeSecenekleri(d, kalan);
      const m = document.createElement('p');
      m.textContent = sec.bedava ? t('hediye.metin', { sayi: d.bedava }) : t('hediye.alindi');
      p.govde.appendChild(m);
      if (sec.bedava) {
        const al = dugme(t('hediye.al', { sayi: d.bedava }), () => {
          const n = this.meta.gunlukHediyeAl();
          if (n > 0) {
            void this.kayit.hemenYaz();
            bildirim(t('hediye.verildi', { sayi: n }), 2200);
          }
          ciz();
        }, 'birincil');
        al.classList.add('isikli', 'd-hediye-al');
        al.prepend(document.createRange().createContextualFragment(isikSvg(20)));
        p.govde.appendChild(al);
      }
      if (sec.reklam) {
        const reklam = dugme(t('odullu.hediye', { sayi: d.reklamEk }), async () => {
          reklam.disabled = true;
          let n = 0;
          const r = await this.gelir.izle('gunlukHediye', () => {
            n = this.meta.gunlukHediyeReklamEk();
            return n > 0;
          });
          if (r === 'odul' && n > 0) {
            void this.kayit.hemenYaz();
            bildirim(t('hediye.verildi', { sayi: n }), 2200);
            ciz();
            return;
          }
          reklam.disabled = false;
          const a = odulluSonucAnahtari(r);
          if (a) bildirim(t(a), 2600);
        }, sec.bedava ? undefined : 'birincil');
        reklam.classList.add('d-hediye-reklam');
        p.govde.append(reklam, kalanYazisi(kalan));
      }
      p.govde.appendChild(dugme(t('genel.tamam'), () => p.kapat(), 'ikincil'));
    };
    ciz();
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
    p.govde.appendChild(m);
    const kalan = this.gelir.kalan('seriKurtarma');
    if (kalan > 0) {
      const reklam = dugme(t('odullu.seri'), async () => {
        reklam.disabled = true;
        const d = await this.gelir.izle('seriKurtarma', () => this.meta.seriKurtar('reklam'));
        reklam.disabled = false;
        if (d === 'odul') return tamam();
        const a = odulluSonucAnahtari(d);
        if (a) bildirim(t(a), 2600);
      }, 'birincil');
      p.govde.append(reklam, kalanYazisi(kalan));
    }
    const isikla = dugme(t('seri.kurtar.isik', { fiyat: teklif.fiyat }), () => {
      if (this.meta.seriKurtar('isik')) tamam();
    });
    isikla.prepend(document.createRange().createContextualFragment(isikSvg(20)));
    isikla.classList.add('isikli');
    isikla.disabled = this.meta.isik < teklif.fiyat;
    const vazgec = dugme(t('seri.kurtar.vazgec'), () => p.kapat(), 'ikincil');
    p.govde.append(isikla, vazgec);
  }

  // ---------------------------------------------------------------- güncelleme (Ajan 19) bağlantısı

  /**
   * Güvenli an (guvenliAn.ts): harita / albüm, yeni seviyenin ilk anı ya da sonuç penceresi kapandıktan sonra.
   * Seviye ortası, kutlama, sonuç penceresi, açık pencere ve geçiş reklamı sırasında false.
   */
  guvenliAnMi(): boolean {
    const o = this.oyun;
    return guvenliAnKarari({
      acikPencere: this.acikPencere,
      perdeVar: document.querySelector('.pencere-perde') !== null,
      bitistenCikiliyor: this.bitistenCikiliyor,
      oyun: o ? { ortasinda: o.ortasinda, pencereAcik: o.pencereAcik, cozuldu: o.oturum.cozuldu } : null,
    });
  }

  /** Güvenli an olduğunda (harita, albüm, yeni seviyenin ilk anı) çağrılacak dinleyici. */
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
    const kurallar = dugme(t('ogretici.kurallar'), () => {
      p.kapat();
      this.kurallarAc();
    });
    kurallar.classList.add('d-kurallar');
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
    p.govde.append(harita, album, kurallar, bastan, sesSatiri('ses', 'ayarlar.ses'), sesSatiri('muzik', 'ayarlar.muzik'), etiket, ...this.gelirAyarlari(), kapat);
  }

  /** Kurallar penceresi: bu dünyaya kadar açılmış kurallar (karo + tek cümle). */
  private kurallarAc(): void {
    const oyun = this.oyun;
    oyun?.duraklat();
    this.acikPencere++;
    const p = pencereAc({
      baslik: t('ogretici.kurallar'),
      kapatilabilir: true,
      sinif: 'pencere-kurallar',
      kapaninca: () => {
        this.acikPencere--;
        oyun?.surdur();
      },
    });
    p.govde.append(kuralListesi(this.simdiki.dunya, this.meta.seciliDost()), dugme(t('genel.tamam'), () => p.kapat(), 'birincil'));
  }

  /** Ayarlarda gelir satırları: "Satın almaları geri yükle" (Apple 3.1.1) ve "Uygunsuz reklamı bildir" (Apple 2.5.18). */
  private gelirAyarlari(): HTMLElement[] {
    const g = this.gelir.yonetici;
    if (!g) return [];
    const ogeler: HTMLElement[] = [];
    // Üretim web sürümünde satın alma kapalı: geri yükleme düğmesi de gizli.
    if (g.satinAlmaGorunur()) {
      const geri = dugme(t('gelir.geriYukle'), async () => {
        geri.disabled = true;
        const r = await g.geriYukle();
        geri.disabled = false;
        if (r.durum !== 'tamam') return bildirim(t('gelir.satin.hata'), 3200);
        void this.kayit.hemenYaz();
        bildirim(r.geriGelen.length > 0 ? t('gelir.geriYuklendi', { sayi: r.geriGelen.length }) : t('gelir.geriYukleYok'), 3200);
      }, 'ikincil');
      ogeler.push(geri);
    }
    if (this.gelir.bildirmeOyunIci()) {
      const son = g.sonReklam();
      const bildir = dugme(t('gelir.bildir'), () => this.reklamBildirAc(), 'ikincil');
      bildir.disabled = son === null;
      ogeler.push(bildir);
      if (!son) {
        const y = document.createElement('small');
        y.className = 'dugme-aciklama';
        y.textContent = t('gelir.bildirReklamYok');
        ogeler.push(y);
      }
    }
    return ogeler;
  }

  /** Son gösterilen reklamı bildirme penceresi: neden seçilir, gönderilir. */
  private reklamBildirAc(): void {
    const g = this.gelir.yonetici;
    if (!g) return;
    this.acikPencere++;
    const p = pencereAc({
      baslik: t('gelir.bildir'),
      kapatilabilir: true,
      sinif: 'pencere-bildir',
      kapaninca: () => {
        this.acikPencere--;
      },
    });
    const m = document.createElement('p');
    m.textContent = t('gelir.bildirMetin');
    p.govde.appendChild(m);
    for (const neden of ['uygunsuz', 'yasaUygunDegil', 'yaniltici', 'diger'] as const) {
      const b = dugme(t(`gelir.neden.${neden}`), async () => {
        for (const x of p.govde.querySelectorAll('button')) x.disabled = true;
        const oldu = await g.reklamBildir(neden);
        p.kapat();
        bildirim(t(oldu ? 'gelir.bildirildi' : 'gelir.satin.hata'), 3200);
      });
      p.govde.appendChild(b);
    }
    p.govde.appendChild(dugme(t('genel.iptal'), () => p.kapat(), 'ikincil'));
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

export { bildirim };

/** Ödüllü reklam düğmesinin altındaki "bugün kalan" yazısı. */
function kalanYazisi(kalan: number): HTMLElement {
  const y = document.createElement('small');
  y.className = 'dugme-aciklama';
  y.textContent = t('odullu.kalan', { sayi: kalan });
  return y;
}
