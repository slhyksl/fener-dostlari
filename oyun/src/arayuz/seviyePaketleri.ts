// Dünya seviye paketlerinin tembel yüklenmesi (Ajan 17). `tasarim/seviyeler/dunya-<n>.json`
// dosyaları import.meta.glob ile ayrı parçalara bölünür: yeni dünya dosyası eklenince kod değişmez,
// ilk yükleme yalnızca gereken dünyayı indirir.

import type { TahtaSeviyesi } from '../tahta/index.ts';

export interface DunyaPaketi {
  dunya: number;
  seviyeler: TahtaSeviyesi[];
}

const yukleyiciler = import.meta.glob('../../../tasarim/seviyeler/dunya-*.json', { import: 'default' }) as Record<
  string,
  () => Promise<unknown>
>;

/** Dosya adından dünya numarası. */
function dunyaNo(yol: string): number | null {
  const m = /dunya-(\d+)\.json$/.exec(yol);
  return m ? Number(m[1]) : null;
}

const yollar = new Map<number, string>();
for (const yol of Object.keys(yukleyiciler)) {
  const d = dunyaNo(yol);
  if (d !== null) yollar.set(d, yol);
}

const onbellek = new Map<number, DunyaPaketi>();
const bekleyen = new Map<number, Promise<DunyaPaketi | null>>();

/** Paketi olan dünyalar (sıralı). */
export function paketliDunyalar(): number[] {
  return [...new Set([...yollar.keys(), ...onbellek.keys()])].sort((a, b) => a - b);
}

/** Önceden yüklenmiş bir paketi önbelleğe koyar (ör. giriş noktasının statik içe aktardığı Dünya 1). */
export function paketEkle(p: DunyaPaketi): void {
  onbellek.set(p.dunya, p);
}

/** Yüklenmişse paket, değilse null (eşzamanlı). */
export function yukluPaket(dunya: number): DunyaPaketi | null {
  return onbellek.get(dunya) ?? null;
}

/** Dünyanın paketini yükler (bir kez); paket yoksa ya da okunamazsa null. */
export function paketYukle(dunya: number): Promise<DunyaPaketi | null> {
  const hazir = onbellek.get(dunya);
  if (hazir) return Promise.resolve(hazir);
  const b = bekleyen.get(dunya);
  if (b) return b;
  const yol = yollar.get(dunya);
  if (!yol) return Promise.resolve(null);
  const s = yukleyiciler[yol]!()
    .then((ham) => {
      const p = ham as DunyaPaketi;
      if (!p || !Array.isArray(p.seviyeler)) return null;
      onbellek.set(dunya, p);
      return p;
    })
    .catch(() => null)
    .finally(() => bekleyen.delete(dunya));
  bekleyen.set(dunya, s);
  return s;
}
