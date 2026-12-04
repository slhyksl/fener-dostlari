import type { Zamanlayici } from '../../../oyun/src/guncelleme/guvenli.ts';

/** Elle ilerletilen sahte saat. */
export function sahteSaat() {
  let simdi = 0;
  let sayac = 0;
  const isler = new Map<number, { zaman: number; f: () => void }>();
  const z: Zamanlayici = {
    zamanla(f, ms) {
      const k = ++sayac;
      isler.set(k, { zaman: simdi + ms, f });
      return k;
    },
    iptal(k) {
      isler.delete(k as number);
    },
  };
  return {
    z,
    bekleyen: () => isler.size,
    ilerle(ms: number) {
      const hedef = simdi + ms;
      for (;;) {
        const sira = [...isler.entries()].filter(([, v]) => v.zaman <= hedef).sort((a, b) => a[1].zaman - b[1].zaman)[0];
        if (!sira) break;
        isler.delete(sira[0]);
        simdi = sira[1].zaman;
        sira[1].f();
      }
      simdi = hedef;
    },
  };
}
