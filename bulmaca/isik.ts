// Işık yürüyüşü: bir parçanın aydınlattığı hücreler ve ışığın akış sırası (oyun/MIMARI.md).
import {
  AYNA_EGIK, AYNA_TERS, BAYKUS, CIT, DX, DY, ENGEL, KOVUK, PARCA_MENZIL, SAYI,
  type ParcaTuru, type Tahta,
} from './model.ts';

/** Işığın geçtiği bir hücre. */
export interface IsikAdimi {
  hucre: number;
  /** Işığın bu hücreye vardığı adım (parçanın hücresi 0). */
  adim: number;
  /** Işığın bu hücreye girerken gittiği yön (0 yukarı, 1 sağ, 2 aşağı, 3 sol; parçanın hücresi -1). */
  yon: number;
  /** Hücre aydınlanıyor mu? Ayna, çit ve kovuk ışığı iletir ama aydınlanmış sayılmaz. */
  aydinlanir: boolean;
}

type Ziyaretci = (hucre: number, adim: number, yon: number, aydinlanir: boolean, isin: number) => void;

/**
 * Işını parçanın hücresinden dört yöne yürütür ve geçtiği her hücre için `ziyaret` çağırır.
 * Kurallar: engel/kütük durdurur; su ve çiçek geçirir; baykuş aydınlanır ve durdurur;
 * ayna 90° döndürür; çit yalnızca ok yönünde geçirir; kovuk eşinden aynı yönde çıkarır;
 * mum en fazla 2 adım (her hücreye giriş bir adım). (hücre, yön) tekrarında durur.
 */
function yuru(t: Tahta, bas: number, tur: ParcaTuru, ziyaret: Ziyaretci): void {
  const { g, y, tur: hTur, citYon, kovukEs } = t;
  const menzil = PARCA_MENZIL[tur];
  ziyaret(bas, 0, -1, true, -1);
  const gorulen = new Uint8Array(t.n * 4);
  for (let d0 = 0; d0 < 4; d0++) {
    let pos = bas;
    let yon = d0;
    let adim = 0;
    gorulen.fill(0);
    for (;;) {
      const r = ((pos / g) | 0) + DY[yon]!;
      const c = (pos % g) + DX[yon]!;
      if (r < 0 || r >= y || c < 0 || c >= g) break;
      const ni = r * g + c;
      if (++adim > menzil) break;
      const anahtar = ni * 4 + yon;
      if (gorulen[anahtar]) break;
      gorulen[anahtar] = 1;
      const k = hTur[ni];
      if (k === ENGEL || k === SAYI) break;
      if (k === BAYKUS) {
        ziyaret(ni, adim, yon, true, d0);
        break;
      }
      if (k === AYNA_EGIK) {
        ziyaret(ni, adim, yon, false, d0);
        yon ^= 1; // yukarı<->sağ, aşağı<->sol
        pos = ni;
        continue;
      }
      if (k === AYNA_TERS) {
        ziyaret(ni, adim, yon, false, d0);
        yon = 3 - yon; // yukarı<->sol, sağ<->aşağı
        pos = ni;
        continue;
      }
      if (k === CIT) {
        if (citYon[ni] !== yon) break;
        ziyaret(ni, adim, yon, false, d0);
        pos = ni;
        continue;
      }
      if (k === KOVUK) {
        const es = kovukEs[ni]!;
        ziyaret(ni, adim, yon, false, d0);
        if (es < 0) break;
        ziyaret(es, adim, yon, false, d0);
        pos = es;
        continue;
      }
      // boş, su, çiçek: aydınlanır, ışık sürer
      ziyaret(ni, adim, yon, true, d0);
      pos = ni;
    }
  }
}

/** Parça (hucre, tur) konursa aydınlanan hücreler (parçanın kendi hücresi dahil, tekrarsız, artan sıralı). */
export function aydinlatilanlar(t: Tahta, hucre: number, tur: ParcaTuru): Int32Array {
  const isaret = new Uint8Array(t.n);
  let say = 0;
  yuru(t, hucre, tur, (h, _a, _y, ayd) => {
    if (ayd && !isaret[h]) {
      isaret[h] = 1;
      say++;
    }
  });
  const sonuc = new Int32Array(say);
  let k = 0;
  for (let i = 0; i < t.n; i++) if (isaret[i]) sonuc[k++] = i;
  return sonuc;
}

/**
 * Işık akışı animasyonu için: ışığın geçtiği her hücre ve kaçıncı adımda vardığı, adım sırasıyla.
 * Bir hücreye birden çok yoldan varılıyorsa en erken varış alınır. Ayna/çit/kovuk hücreleri
 * `aydinlanir: false` ile listelenir (ışık oradan geçer ama hücre aydınlanmaz).
 */
export function isikYollari(t: Tahta, hucre: number, tur: ParcaTuru): IsikAdimi[] {
  const enErken = new Int32Array(t.n).fill(-1);
  const liste: IsikAdimi[] = [];
  const indeks = new Int32Array(t.n).fill(-1);
  yuru(t, hucre, tur, (h, adim, yon, ayd) => {
    if (enErken[h] === -1) {
      enErken[h] = adim;
      indeks[h] = liste.length;
      liste.push({ hucre: h, adim, yon, aydinlanir: ayd });
    } else if (adim < enErken[h]!) {
      enErken[h] = adim;
      liste[indeks[h]!] = { hucre: h, adim, yon, aydinlanir: ayd || liste[indeks[h]!]!.aydinlanir };
    } else if (ayd && !liste[indeks[h]!]!.aydinlanir) {
      liste[indeks[h]!]!.aydinlanir = true;
    }
  });
  return liste.sort((a, b) => a.adim - b.adim || a.hucre - b.hucre);
}

/**
 * Parçanın ışığının `hedef` hücresine ilk vardığı yol: geçilen hücreler sırayla (parçanın hücresi hariç,
 * hedef dahil). Kovukta giriş ve eş hücresi ikisi de yolda yer alır. Işık hedefe hiç varmıyorsa null.
 * İpucu gerekçesi için (ayna, çit, kovuk, su üstünden görüş); çözücünün sıcak döngüsünde kullanılmaz.
 */
export function isikYolu(t: Tahta, hucre: number, tur: ParcaTuru, hedef: number): number[] | null {
  let isin = -2;
  let yol: number[] = [];
  let bulunan: number[] | null = null;
  yuru(t, hucre, tur, (h, _a, _y, _ayd, d0) => {
    if (bulunan || d0 < 0) return;
    if (d0 !== isin) {
      isin = d0;
      yol = [];
    }
    yol.push(h);
    if (h === hedef) bulunan = yol.slice();
  });
  return bulunan;
}
