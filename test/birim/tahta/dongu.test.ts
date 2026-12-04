import { describe, it, expect } from 'vitest';
import { CizimDongusu, type KareZamanlayici } from '../../../oyun/src/tahta/dongu.ts';
import { IsikDurumu } from '../../../oyun/src/tahta/isikDurumu.ts';

function sahteZaman() {
  const kuyruk = new Map<number, (t: number) => void>();
  let k = 0;
  const z: KareZamanlayici = {
    iste: (f) => {
      kuyruk.set(++k, f);
      return k;
    },
    iptal: (id) => {
      kuyruk.delete(id);
    },
  };
  return {
    z,
    bekleyen: () => kuyruk.size,
    kare(t: number) {
      const l = [...kuyruk.values()];
      kuyruk.clear();
      for (const f of l) f(t);
    },
  };
}

describe('pil dostu çizim döngüsü', () => {
  it('durağanken kare istenmez; animasyon bitince döngü durur', () => {
    const s = sahteZaman();
    const isik = new IsikDurumu(5);
    let cizim = 0;
    const d = new CizimDongusu((t) => {
      cizim++;
      return isik.animasyonVar(t);
    }, s.z);
    expect(d.istenenKare).toBe(0);
    // Olay: fener kondu
    isik.ekle(0, [0, 1, 2, 3, 4].map((h) => ({ hucre: h, adim: h, aydinlanir: true })), 0);
    d.uyandir();
    d.uyandir(); // yinelenen uyandırma tek istek
    expect(s.bekleyen()).toBe(1);
    let t = 0;
    while (s.bekleyen() > 0 && t < 5000) {
      t += 16;
      s.kare(t);
    }
    expect(t).toBeLessThan(600);
    expect(d.donuyor).toBe(false);
    const sabit = d.istenenKare;
    // Boşta: hiçbir şey olmadan zaman geçer, istek artmaz.
    for (let i = 0; i < 100; i++) s.kare(t + i * 16);
    expect(d.istenenKare).toBe(sabit);
    expect(cizim).toBe(sabit);
  });

  it('yokEt bekleyen kareyi iptal eder', () => {
    const s = sahteZaman();
    const d = new CizimDongusu(() => true, s.z);
    d.uyandir();
    d.yokEt();
    expect(s.bekleyen()).toBe(0);
    d.uyandir();
    expect(s.bekleyen()).toBe(0);
  });
});
