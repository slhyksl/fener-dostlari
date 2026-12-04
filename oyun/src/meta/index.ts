// Meta katmanının dışa açık yüzü (Ajan 15). Ayrıntı: BENIOKU.md
// `Meta`, bütün değişiklikleri KayitYoneticisi.degistir üzerinden yapar.

import type { Kayit } from '../kayit/index.ts';
import { albumGuncelle, dostSec, festivalDostuVer, seciliDost, type AlbumGuncellemesi } from './album.ts';
import { EKONOMI, gunNo, seviyeKazanci } from './ekonomi.ts';
import { DUNYA_SEVIYE, kimlikCoz, seviyeAcikMi, seviyeYildizi } from './ilerleme.ts';
import {
  gunlukHediyeAl,
  gunlukHediyeDurumu,
  gunlukHediyeReklamEkAl,
  gunNoUtc,
  ikiKatEki,
  ipucuEkle,
  type GunlukHediyeDurumu,
} from './odul.ts';
import {
  ipucuOde,
  kademeBilgisi,
  kalpAl,
  kurtarmaTeklifi,
  seriIlerlet,
  seriKaybet,
  seriKurtar,
  yardimEliUygunMu,
  type IpucuKaynagi,
  type KurtarmaTeklifi,
  type SeriDegisimi,
} from './seri.ts';

export * from './album.ts';
export * from './ekonomi.ts';
export * from './ilerleme.ts';
export * from './odul.ts';
export * from './seri.ts';

/** KayitYoneticisi'nin meta katmanının kullandığı kısmı. */
export interface MetaKaydi {
  readonly kayit: Kayit;
  degistir(f: (k: Kayit) => void): void;
}

export interface SeviyeBitisi {
  id: string;
  yildiz: 1 | 2 | 3;
  /** Kalpler bitti ve kalp alınarak sürdürüldü mü (seri büyümez). */
  kalpAlindi: boolean;
}

export interface SeviyeSonucu {
  ilkCozum: boolean;
  oncekiYildiz: number;
  yildiz: number;
  /** Seviyeden kazanılan ışık (seri çarpanı dahil). */
  isikSeviye: number;
  /** Dünya bitiş ödülü (75. seviyenin ilk çözümü), yoksa 0. */
  isikDunya: number;
  /** Albümden gelen ışık. */
  isikAlbum: number;
  /** Toplam kazanılan ışık. */
  isik: number;
  seri: SeriDegisimi;
  album: AlbumGuncellemesi;
  dunyaBitti: boolean;
}

/** Oyunun meta durumu: ilerleme, ekonomi, seri, albüm. */
export class Meta {
  private readonly y: MetaKaydi;
  private readonly saat: () => Date;
  /** Son seviye bitişinin ×2 hakkı (yalnızca bellekte: sonuç penceresi açıkken geçerli, bir kez). */
  private ikiKatHakki: { id: string; ek: number } | null = null;

  constructor(y: MetaKaydi, saat: () => Date = () => new Date()) {
    this.y = y;
    this.saat = saat;
  }

  get kayit(): Kayit {
    return this.y.kayit;
  }
  private gun(): number {
    return gunNo(this.saat());
  }

  get isik(): number {
    return this.y.kayit.ekonomi.isik;
  }
  get ipucuStok(): number {
    return this.y.kayit.ekonomi.ipucu;
  }
  get seriSayac(): number {
    return this.y.kayit.seriler.kusursuz.sayac;
  }
  get kademe(): number {
    return this.y.kayit.seriler.kusursuz.kademe;
  }
  /** Seviye başı avantajlar (kalkan, bedava ipucu, görünüm) şimdiki kademeden. */
  avantajlar() {
    return kademeBilgisi(this.kademe);
  }

  seviyeAcikMi(dunya: number, no: number): boolean {
    return seviyeAcikMi(this.y.kayit, dunya, no);
  }

  /**
   * Yolculuk seviyesi çözüldü: ilerleme (en iyi yıldız), ışık kazancı, Kusursuz Seri, dünya bitiş
   * ödülü ve albüm tek değişiklikte işlenir.
   */
  seviyeBitti(b: SeviyeBitisi): SeviyeSonucu {
    let sonuc!: SeviyeSonucu;
    this.y.degistir((k) => {
      const oncekiYildiz = seviyeYildizi(k, b.id);
      const carpan = kademeBilgisi(k.seriler.kusursuz.kademe).isikCarpani;
      const yer = kimlikCoz(b.id);
      const isikSeviye = seviyeKazanci({ dunya: yer?.dunya ?? 1, onceki: oncekiYildiz, yeni: b.yildiz, carpan });
      const s = k.ilerleme[b.id] ?? { yildiz: 0, cozuldu: false, deneme: 1 };
      s.yildiz = Math.max(s.yildiz ?? 0, b.yildiz);
      s.cozuldu = true;
      k.ilerleme[b.id] = s;
      const dunyaBitti = oncekiYildiz === 0 && yer?.no === DUNYA_SEVIYE;
      const isikDunya = dunyaBitti ? EKONOMI.kazanc.dunyaBitis : 0;
      k.ekonomi.isik += isikSeviye + isikDunya;
      const seri = seriIlerlet(k, b.kalpAlindi);
      const album = albumGuncelle(k);
      sonuc = {
        ilkCozum: oncekiYildiz === 0,
        oncekiYildiz,
        yildiz: Math.max(oncekiYildiz, b.yildiz),
        isikSeviye,
        isikDunya,
        isikAlbum: album.isik,
        isik: isikSeviye + isikDunya + album.isik,
        seri,
        album,
        dunyaBitti,
      };
    });
    const ek = ikiKatEki(sonuc.isikSeviye);
    this.ikiKatHakki = ek > 0 ? { id: b.id, ek } : null;
    return sonuc;
  }

  /**
   * Seviye sonu ×2 (ödüllü reklam) teklifinin ekleyeceği ışık: son bitişin seviye kazancı kadar.
   * Son biten seviye bu değilse, zaten alındıysa ya da kazanç 0 ise 0 (düğme gösterilmez).
   */
  ikiKatTeklifi(seviyeId: string): number {
    const h = this.ikiKatHakki;
    return h && h.id === seviyeId ? h.ek : 0;
  }

  /**
   * Seviye sonu ×2 ödülünü verir: yalnızca son bitişin seviye kazancı (dünya ve albüm ekleri hariç), bitiş başına bir kez.
   * Eklenen ışığı döner; verilemezse 0.
   */
  isikIkiKat(seviyeId: string): number {
    const ek = this.ikiKatTeklifi(seviyeId);
    if (ek <= 0) return 0;
    this.ikiKatHakki = null;
    this.y.degistir((k) => {
      k.ekonomi.isik += ek;
    });
    return ek;
  }

  /** Bugünkü (UTC) günlük hediye durumu: miktarlar sabit ve önceden görünür. */
  gunlukHediye(): GunlukHediyeDurumu {
    return gunlukHediyeDurumu(this.y.kayit, gunNoUtc(this.saat()));
  }

  /** Bedava günlük hediyeyi alır (UTC gününde bir). Verilen ışık; bugün alındıysa 0. */
  gunlukHediyeAl(): number {
    let n = 0;
    this.y.degistir((k) => {
      n = gunlukHediyeAl(k, gunNoUtc(this.saat()));
    });
    return n;
  }

  /** Reklamla ek günlük hediye (UTC gününde bir; reklam hakkı gelir katmanında). Verilen ışık; alındıysa 0. */
  gunlukHediyeReklamEk(): number {
    let n = 0;
    this.y.degistir((k) => {
      n = gunlukHediyeReklamEkAl(k, gunNoUtc(this.saat()));
    });
    return n;
  }

  /** Satın alınan ya da ödül ipucunu stoğa ekler. Eklenen sayı (geçersiz n → 0). */
  ipucuEkle(n: number): number {
    let e = 0;
    this.y.degistir((k) => {
      e = ipucuEkle(k, n);
    });
    return e;
  }

  /** Seviye kaybedildi (kalpler bitti; baştan başlandı ya da çıkıldı): seri sıfırlanır. */
  seviyeKaybedildi(): { kayipSayac: number; kayipKademe: number } {
    let r = { kayipSayac: 0, kayipKademe: 0 };
    this.y.degistir((k) => {
      r = seriKaybet(k);
    });
    return r;
  }

  kurtarmaTeklifi(): KurtarmaTeklifi | null {
    return kurtarmaTeklifi(this.y.kayit, this.gun());
  }

  seriKurtar(odeme: 'isik' | 'reklam'): boolean {
    let oldu = false;
    this.y.degistir((k) => {
      oldu = seriKurtar(k, this.gun(), odeme);
    });
    return oldu;
  }

  yardimEliUygunMu(): boolean {
    return yardimEliUygunMu(this.y.kayit, this.gun());
  }

  /** İpucu öder (bkz. seri.ts ipucuOde). null: ödenemedi; reklam önerilir. */
  ipucuOde(secenek: { bedavaHak: boolean; isikla: boolean }): IpucuKaynagi | null {
    let kaynak: IpucuKaynagi | null = null;
    this.y.degistir((k) => {
      kaynak = ipucuOde(k, this.gun(), secenek);
    });
    return kaynak;
  }

  /** Işıkla +1 kalp. */
  kalpAl(): boolean {
    let oldu = false;
    this.y.degistir((k) => {
      oldu = kalpAl(k);
    });
    return oldu;
  }

  /** Koşulu sağlanan dostları açar (ör. eski kayıtta ilk açılışta). */
  albumGuncelle(): AlbumGuncellemesi {
    let g!: AlbumGuncellemesi;
    this.y.degistir((k) => {
      g = albumGuncelle(k);
    });
    return g;
  }

  /** Festival ödül yolunun dost adımı (festival K4'te gelir; model hazır). */
  festivalDostuVer(): AlbumGuncellemesi & { dost: string | null } {
    let g!: AlbumGuncellemesi & { dost: string | null };
    this.y.degistir((k) => {
      g = festivalDostuVer(k);
    });
    return g;
  }

  seciliDost(): string {
    return seciliDost(this.y.kayit);
  }

  dostSec(id: string): boolean {
    let oldu = false;
    this.y.degistir((k) => {
      oldu = dostSec(k, id);
    });
    return oldu;
  }
}
