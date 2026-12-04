// Işık akışı durumu (Ajan 13). Saf TypeScript: zaman dışarıdan verilir, çizim yok.
// Her parça bir ışık kaynağıdır. Kaynak eklenince ışık `isikYollari` adım sırasıyla kare kare
// ısınır; kaynak çıkarılınca uçtan parçaya doğru geri çekilir. Birden çok kaynak bir karede
// birikir ama parlaklık 1'i aşmaz (birikim ayrıca sayılır, çizimde sınırlı bir ek parıltı olur).

import { adimSuresi, isinma, ISINMA_MS } from './zamanlama.ts';

/** `bulmaca/isik.ts` IsikAdimi ile uyumlu, yalnızca gereken alanlar. */
export interface YolAdimi {
  hucre: number;
  adim: number;
  aydinlanir: boolean;
}

interface Kaynak {
  hucre: number;
  /** Hücre, varış süresi (ms, kaynağın başından) ve aydınlanma. */
  hucreler: Int32Array;
  varis: Float32Array;
  aydin: Uint8Array;
  enUzunVaris: number;
  adimMs: number;
  isinmaMs: number;
  bas: number;
  /** Geri çekilmenin başladığı an; yoksa null. */
  cekilme: number | null;
}

/** Bir karedeki ışık değerleri (her kare için hesaplanır, ayırma yapılmaz). */
export interface IsikCiktisi {
  /** 0..1 aydınlık (en parlak kaynak). */
  isik: Float32Array;
  /** 0..1 akış başı parıltısı (ışığın o an geçtiği kareler; ayna/kovuk dahil). */
  parilti: Float32Array;
  /** Tam yanmış kaynak sayısının toplamı (birikim; çizimde sınırlanır). */
  birikim: Float32Array;
}

/** Işık durumunu tutar; zamanı her çağrıda dışarıdan alır. */
export class IsikDurumu {
  readonly n: number;
  private kaynaklar: Kaynak[] = [];

  constructor(n: number) {
    this.n = n;
  }

  /** Boş çıktı tamponları üretir (bir kez; her karede yeniden kullanılır). */
  ciktiOlustur(): IsikCiktisi {
    return { isik: new Float32Array(this.n), parilti: new Float32Array(this.n), birikim: new Float32Array(this.n) };
  }

  /** Hücrede etkin (geri çekilmeyen) kaynak var mı. */
  kaynakVar(hucre: number): boolean {
    return this.kaynaklar.some((k) => k.hucre === hucre && k.cekilme === null);
  }

  /** Etkin kaynakların hücreleri. */
  kaynakHucreleri(): number[] {
    return this.kaynaklar.filter((k) => k.cekilme === null).map((k) => k.hucre);
  }

  /**
   * Kaynak ekler. `yollar` ışığın geçtiği hücreler ve adımlarıdır (parçanın hücresi adım 0).
   * `aninda` (hareket azaltma) ışığı beklemeden yakar.
   */
  ekle(hucre: number, yollar: readonly YolAdimi[], simdi: number, aninda = false): void {
    this.cikar(hucre, simdi, true);
    let enUzun = 0;
    for (const a of yollar) if (a.adim > enUzun) enUzun = a.adim;
    const adimMs = adimSuresi(enUzun, aninda);
    const hucreler = new Int32Array(yollar.length);
    const varis = new Float32Array(yollar.length);
    const aydin = new Uint8Array(yollar.length);
    yollar.forEach((a, i) => {
      hucreler[i] = a.hucre;
      varis[i] = a.adim * adimMs;
      aydin[i] = a.aydinlanir ? 1 : 0;
    });
    this.kaynaklar.push({
      hucre,
      hucreler,
      varis,
      aydin,
      enUzunVaris: enUzun * adimMs,
      adimMs,
      isinmaMs: aninda ? 0 : ISINMA_MS,
      bas: simdi,
      cekilme: null,
    });
  }

  /** Kaynağı geri çeker (uçtan parçaya doğru söner). `aninda` ise hemen siler. */
  cikar(hucre: number, simdi: number, aninda = false): void {
    for (let i = this.kaynaklar.length - 1; i >= 0; i--) {
      const k = this.kaynaklar[i]!;
      if (k.hucre !== hucre || k.cekilme !== null) continue;
      if (aninda || k.isinmaMs === 0) this.kaynaklar.splice(i, 1);
      else k.cekilme = simdi;
    }
  }

  /** Bütün kaynakları siler. */
  temizle(): void {
    this.kaynaklar = [];
  }

  /** Bu andan sonra hâlâ değişecek bir şey var mı (akış, ısınma ya da geri çekilme sürüyor mu). */
  animasyonVar(t: number): boolean {
    for (const k of this.kaynaklar) {
      if (k.cekilme !== null) return true;
      if (t < k.bas + k.enUzunVaris + k.isinmaMs + k.adimMs * 2) return true;
    }
    return false;
  }

  /** Kaynağın akışının bittiği an (dost sevinci bunun ardından başlar). Kaynak yoksa null. */
  akisBitisi(hucre: number): number | null {
    const k = this.kaynaklar.find((x) => x.hucre === hucre && x.cekilme === null);
    return k ? k.bas + k.enUzunVaris : null;
  }

  /** `t` anındaki ışık değerlerini `c` tamponlarına yazar; sönmüş kaynakları atar. */
  hesapla(t: number, c: IsikCiktisi): void {
    c.isik.fill(0);
    c.parilti.fill(0);
    c.birikim.fill(0);
    for (let s = this.kaynaklar.length - 1; s >= 0; s--) {
      const k = this.kaynaklar[s]!;
      let canli = false;
      const kuyruk = k.adimMs * 2;
      for (let i = 0; i < k.hucreler.length; i++) {
        const h = k.hucreler[i]!;
        const gecen = t - (k.bas + k.varis[i]!);
        let v = isinma(gecen, k.isinmaMs);
        if (k.cekilme !== null) {
          // Uçtaki kare önce söner: gecikme = (en uzun varış − bu varış).
          const gec = k.cekilme + (k.enUzunVaris - k.varis[i]!);
          v = Math.min(v, 1 - isinma(t - gec, k.isinmaMs));
        } else if (kuyruk > 0 && gecen >= 0 && gecen < kuyruk) {
          const p = 1 - gecen / kuyruk;
          if (p > c.parilti[h]!) c.parilti[h] = p;
        }
        if (v > 0) canli = true;
        if (!k.aydin[i]) continue;
        if (v > c.isik[h]!) c.isik[h] = v;
        c.birikim[h] = c.birikim[h]! + v;
      }
      if (k.cekilme !== null && !canli && t > k.cekilme) this.kaynaklar.splice(s, 1);
    }
  }
}

/** Çizimde birikimin ek parıltısı: 1 kaynak → 0, en fazla 0.35 (taşmaz). */
export function birikimParlakligi(birikim: number): number {
  if (birikim <= 1) return 0;
  return Math.min(0.35, (birikim - 1) * 0.18);
}
