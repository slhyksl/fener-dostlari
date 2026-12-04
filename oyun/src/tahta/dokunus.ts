// Dokunuş durum makinesi (Ajan 13). DOM'dan bağımsız: tahta Pointer Events olaylarını
// hücreye çevirip buraya verir; zamanlayıcı dışarıdan gelir (testte sahte saat).
//   bas → (380 ms basılı kalırsa) uzunBas ; bırak → dokun
//   başka hücreye kayarsa ya da iptal edilirse hiçbir şey olmaz.
//   Döngülü dünyada son dokunuştan OTURMA_MS sonra oturt.

import { UZUN_BASMA_MS } from './zamanlama.ts';

export interface SureZamanlayici {
  kur(geri: () => void, ms: number): number;
  iptal(kimlik: number): void;
}

/** Dokunuşun ileteceği hedef (oturum ya da test sahtesi). */
export interface DokunusHedefi {
  dokun(hucre: number): void;
  uzunBas(hucre: number): void;
  oturt(): void;
}

export interface DokunusSecenekleri {
  /** Döngülü dünya mı (birden çok parça türü). */
  donguluMu: () => boolean;
  /** Oturma süresi (ms). */
  oturmaMs: number;
  /** Bu hücreye dokunuş iletilsin mi (ör. verilen parça hücresi). false ise `engellendi` çağrılır. */
  izinli?: (hucre: number) => boolean;
  engellendi?: (hucre: number) => void;
  /** Basış başladı (anında görsel geri bildirim için) / bitti. */
  basildi?: (hucre: number) => void;
  birakildi?: () => void;
}

/** Tek parmaklı dokunuş durum makinesi. */
export class DokunusYoneticisi {
  private readonly hedef: DokunusHedefi;
  private readonly zaman: SureZamanlayici;
  private readonly s: DokunusSecenekleri;
  private basiliHucre = -1;
  private basiliIsaretci: number | null = null;
  private uzunZamanlayici: number | null = null;
  private uzunOldu = false;
  private oturmaZamanlayici: number | null = null;

  constructor(hedef: DokunusHedefi, zaman: SureZamanlayici, s: DokunusSecenekleri) {
    this.hedef = hedef;
    this.zaman = zaman;
    this.s = s;
  }

  /** Parmak/fare bastı. Yalnızca ilk işaretçi izlenir (çoklu dokunuş yok sayılır). */
  bas(hucre: number, isaretci = 0): void {
    if (this.basiliIsaretci !== null) return;
    if (hucre < 0) return;
    this.basiliIsaretci = isaretci;
    this.basiliHucre = hucre;
    this.uzunOldu = false;
    this.s.basildi?.(hucre);
    this.uzunZamanlayici = this.zaman.kur(() => {
      this.uzunZamanlayici = null;
      if (this.basiliHucre < 0) return;
      this.uzunOldu = true;
      const h = this.basiliHucre;
      if (!this.izinVer(h)) return;
      this.oturmaIptal();
      this.hedef.uzunBas(h);
    }, UZUN_BASMA_MS);
  }

  /** İşaretçi hareket etti; başka hücreye geçerse basış iptal olur. */
  kay(hucre: number, isaretci = 0): void {
    if (isaretci !== this.basiliIsaretci) return;
    if (hucre !== this.basiliHucre) this.iptal();
  }

  /** Parmak kalktı. */
  birak(isaretci = 0): void {
    if (isaretci !== this.basiliIsaretci) return;
    const h = this.basiliHucre;
    const uzun = this.uzunOldu;
    this.sifirla();
    if (h < 0 || uzun) return;
    if (!this.izinVer(h)) return;
    this.hedef.dokun(h);
    if (this.s.donguluMu()) {
      this.oturmaIptal();
      this.oturmaZamanlayici = this.zaman.kur(() => {
        this.oturmaZamanlayici = null;
        this.hedef.oturt();
      }, this.s.oturmaMs);
    }
  }

  /** Basışı iptal eder (pointercancel, kayma). */
  iptal(): void {
    if (this.basiliIsaretci === null) return;
    this.sifirla();
  }

  /** Bekleyen oturma zamanlayıcısını hemen çalıştırır (ekrandan çıkarken). */
  simdiOturt(): void {
    if (this.oturmaZamanlayici === null) return;
    this.oturmaIptal();
    this.hedef.oturt();
  }

  /** Zamanlayıcıları temizler. */
  yokEt(): void {
    this.sifirla();
    this.oturmaIptal();
  }

  private izinVer(h: number): boolean {
    if (!this.s.izinli || this.s.izinli(h)) return true;
    this.s.engellendi?.(h);
    return false;
  }

  private oturmaIptal(): void {
    if (this.oturmaZamanlayici !== null) this.zaman.iptal(this.oturmaZamanlayici);
    this.oturmaZamanlayici = null;
  }

  private sifirla(): void {
    if (this.uzunZamanlayici !== null) this.zaman.iptal(this.uzunZamanlayici);
    this.uzunZamanlayici = null;
    const vardi = this.basiliIsaretci !== null;
    this.basiliIsaretci = null;
    this.basiliHucre = -1;
    this.uzunOldu = false;
    if (vardi) this.s.birakildi?.();
  }
}
