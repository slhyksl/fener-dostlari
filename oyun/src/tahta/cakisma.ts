// Çakışma (göz kamaşması) çiftleri ve usta kipi görünürlüğü (Ajan 13). Saf TypeScript.

import { aydinlatilanlar } from '../../../bulmaca/isik.ts';
import type { Tahta as TahtaModeli } from '../../../bulmaca/model.ts';
import { ayniGrup, type Gorunurluk, type Parca } from '../oynanis/index.ts';

/** Oturuma verilecek görünürlük fonksiyonu (usta kipi `denetle`/`cakisanlar` için). Sonuçlar önbelleğe alınır. */
export function gorunurlukOlustur(model: TahtaModeli): Gorunurluk {
  const onbellek = new Map<string, Int32Array>();
  return (hucre, parca) => {
    const k = `${hucre}:${parca}`;
    let l = onbellek.get(k);
    if (!l) {
      l = aydinlatilanlar(model, hucre, parca);
      onbellek.set(k, l);
    }
    return l;
  };
}

/**
 * Birbirini gören (aynı çakışma grubundaki) parça çiftleri, [küçük, büyük] hücre sırasıyla.
 * Çakışma simetriktir: biri ötekini görüyorsa çift sayılır. Kendini görmek çakışma değildir.
 */
export function cakismaCiftleri(gor: Gorunurluk, parcalar: readonly (Parca | null)[]): [number, number][] {
  const anahtarlar = new Set<number>();
  const sonuc: [number, number][] = [];
  const n = parcalar.length;
  for (let i = 0; i < n; i++) {
    const p = parcalar[i];
    if (p == null) continue;
    for (const h of gor(i, p)) {
      if (h === i) continue;
      const q = parcalar[h];
      if (q == null || !ayniGrup(p, q)) continue;
      const a = Math.min(i, h);
      const b = Math.max(i, h);
      const k = a * n + b;
      if (anahtarlar.has(k)) continue;
      anahtarlar.add(k);
      sonuc.push([a, b]);
    }
  }
  return sonuc.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
}
