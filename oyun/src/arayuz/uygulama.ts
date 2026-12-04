// Uygulama (Ajan 17): ekranlar arası geçiş; ilerleme, ayarlar ve süren oturum kayıttan
// (oyun/src/kayit, Ajan 16). İlk açılış: kayıt/izin/reklam yok; doğrudan Dünya 1 Seviye 1.

import { t } from '../dil/dil.ts';
import { arkaPlanAtesBocekleri } from '../efekt/atesBocekleri.ts';
import { dusukGucMu, sistemHareketAzalt } from '../efekt/cihaz.ts';
import { dostAnimasyonCss } from '../sanat/dostlar.ts';
import { dunyaArkaPlanSvg } from '../sanat/ortam.ts';
import { dunyaPaleti } from '../sanat/palet.ts';
import { sesAyarlariniUygula } from '../ses/index.ts';
import type { TahtaSeviyesi } from '../tahta/index.ts';
import { ayarlariUygula } from './ayarlar.ts';
import { acilisSeviyesi, seviyeAcikMi } from './ilerleme.ts';
import type { OyunKaydi } from './kayitKoprusu.ts';
import { OyunEkrani } from './oyunEkrani.ts';
import { dugme, pencereAc } from './pencere.ts';
import { sahteOdulluReklam } from './sahteReklam.ts';
import { seviyeSecimiAc } from './seviyeSecimi.ts';

export interface DunyaPaketi {
  dunya: number;
  seviyeler: TahtaSeviyesi[];
}

/** Oyunun kökü. */
export class Uygulama {
  private readonly kap: HTMLElement;
  private readonly paket: DunyaPaketi;
  private readonly kayit: OyunKaydi;
  private readonly kimlikler: string[];
  private oyun: OyunEkrani | null = null;
  private secimKapat: (() => void) | null = null;
  private simdiki = 0;

  constructor(kap: HTMLElement, paket: DunyaPaketi, kayit: OyunKaydi) {
    this.kap = kap;
    this.paket = paket;
    this.kayit = kayit;
    this.kimlikler = paket.seviyeler.map((s) => s.id);
  }

  /** Arka planı kurar ve açılış seviyesini açar. `kurtarildi`: kayıt yedekten kurtarıldıysa bildirim. */
  baslat(kurtarildi = false): void {
    ayarlariUygula(this.kayit.ayarlar());
    const pl = dunyaPaleti(this.paket.dunya);
    document.body.style.setProperty('--arka-plan', `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(dunyaArkaPlanSvg(this.paket.dunya))}")`);
    document.body.style.setProperty('--dunya-vurgu', pl.vurgu);
    const stil = document.createElement('style');
    stil.textContent = dostAnimasyonCss();
    document.head.appendChild(stil);
    arkaPlanAtesBocekleri(document.body, { cekirdek: pl.ozelAcik, hale: pl.vurgu }, {
      adet: 9,
      dusukGuc: dusukGucMu(),
      hareketAzalt: this.hareketAzalt(),
      tohum: this.paket.dunya,
    });
    const sure = this.kayit.surenOturum();
    this.seviyeAc(acilisSeviyesi(this.kayit.ilerleme(), this.kimlikler, sure?.seviyeId ?? null));
    if (kurtarildi) bildirim(t('kayit.kurtarildi'));
  }

  /** Hareket azaltma: sistem tercihi ya da oyun ayarı. */
  hareketAzalt = (): boolean => this.kayit.ayarlar().hareketAzalt || sistemHareketAzalt();

  /** i. seviyeyi açar (kilitliyse açılmaz). */
  seviyeAc(i: number, bastan = false): void {
    const ilerleme = this.kayit.ilerleme();
    if (!seviyeAcikMi(ilerleme, this.kimlikler, i)) return;
    this.ekranlariKapat();
    this.simdiki = i;
    const veri = this.paket.seviyeler[i]!;
    const sure = this.kayit.surenOturum();
    const anlik = !bastan && sure?.seviyeId === veri.id ? sure.anlik : null;
    if (!anlik) this.kayit.surenOturumKaydet(veri.id, null);
    this.kayit.seviyeAcildi(veri.id);
    this.oyun = new OyunEkrani(this.kap, {
      veri,
      dunya: this.paket.dunya,
      no: i + 1,
      ogretici: i === 0 && !ilerleme.seviyeler[veri.id],
      hareketAzalt: this.hareketAzalt,
      odulluReklam: sahteOdulluReklam,
      anlik,
      oturumDegisti: (a) => this.kayit.surenOturumKaydet(veri.id, a),
      cozuldu: (y) => void this.kayit.seviyeCozuldu(veri.id, y),
      sonraki: () => (i + 1 < this.kimlikler.length ? this.seviyeAc(i + 1) : this.secimAc()),
      tekrar: () => this.seviyeAc(i, true),
      seviyeler: () => this.secimAc(),
      menu: () => this.menuAc(),
    });
  }

  /** Seviye seçim ekranı. */
  secimAc(): void {
    this.ekranlariKapat();
    this.secimKapat = seviyeSecimiAc(this.kap, {
      dunya: this.paket.dunya,
      kimlikler: this.kimlikler,
      ilerleme: this.kayit.ilerleme(),
      sec: (i) => this.seviyeAc(i),
      geri: () => this.seviyeAc(this.simdiki),
    });
  }

  private menuAc(): void {
    const oyun = this.oyun;
    oyun?.duraklat();
    const p = pencereAc({ baslik: t('oyun.menu'), kapatilabilir: true, kapaninca: () => oyun?.surdur(), sinif: 'pencere-menu' });
    const seviyeler = dugme(t('oyun.seviyeler'), () => {
      p.kapat();
      this.secimAc();
    });
    const bastan = dugme(t('kalpBitti.bastanBasla'), () => {
      p.kapat();
      this.seviyeAc(this.simdiki, true);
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
    p.govde.append(seviyeler, bastan, sesSatiri('ses', 'ayarlar.ses'), sesSatiri('muzik', 'ayarlar.muzik'), etiket, kapat);
  }

  private ekranlariKapat(): void {
    this.oyun?.yokEt();
    this.oyun = null;
    this.secimKapat?.();
    this.secimKapat = null;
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
