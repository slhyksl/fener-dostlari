import { describe, it, expect, beforeEach } from 'vitest';
import { DokunusYoneticisi, type SureZamanlayici } from '../../../oyun/src/tahta/dokunus.ts';

function sahteSaat() {
  let simdi = 0;
  let k = 0;
  const l = new Map<number, { t: number; f: () => void }>();
  const z: SureZamanlayici = {
    kur: (f, ms) => {
      l.set(++k, { t: simdi + ms, f });
      return k;
    },
    iptal: (id) => {
      l.delete(id);
    },
  };
  return {
    z,
    ilerle(ms: number) {
      const hedef = simdi + ms;
      for (;;) {
        const sira = [...l.entries()].filter(([, v]) => v.t <= hedef).sort((a, b) => a[1].t - b[1].t)[0];
        if (!sira) break;
        l.delete(sira[0]);
        simdi = sira[1].t;
        sira[1].f();
      }
      simdi = hedef;
    },
  };
}

describe('dokunuş durum makinesi', () => {
  let kayit: string[];
  let saat: ReturnType<typeof sahteSaat>;
  let dongulu: boolean;
  const yap = (izinli?: (h: number) => boolean) =>
    new DokunusYoneticisi(
      { dokun: (h) => kayit.push(`dokun ${h}`), uzunBas: (h) => kayit.push(`uzun ${h}`), oturt: () => kayit.push('oturt') },
      saat.z,
      { donguluMu: () => dongulu, oturmaMs: 450, izinli, engellendi: (h) => kayit.push(`engel ${h}`), basildi: (h) => kayit.push(`bas ${h}`) },
    );
  beforeEach(() => {
    kayit = [];
    saat = sahteSaat();
    dongulu = false;
  });

  it('kısa dokunuş: basışta anında geri bildirim, bırakınca dokun', () => {
    const d = yap();
    d.bas(7);
    expect(kayit).toEqual(['bas 7']);
    saat.ilerle(120);
    d.birak();
    expect(kayit).toEqual(['bas 7', 'dokun 7']);
  });

  it('380 ms uzun basma: uzunBas, ardından dokun yok', () => {
    const d = yap();
    d.bas(3);
    saat.ilerle(379);
    expect(kayit).toEqual(['bas 3']);
    saat.ilerle(1);
    expect(kayit).toEqual(['bas 3', 'uzun 3']);
    d.birak();
    expect(kayit).toEqual(['bas 3', 'uzun 3']);
  });

  it('başka kareye kayan dokunuş iptal olur', () => {
    const d = yap();
    d.bas(3);
    d.kay(4);
    saat.ilerle(500);
    d.birak();
    expect(kayit).toEqual(['bas 3']);
  });

  it('ikinci parmak yok sayılır', () => {
    const d = yap();
    d.bas(1, 1);
    d.bas(2, 2);
    d.birak(2);
    d.birak(1);
    expect(kayit).toEqual(['bas 1', 'dokun 1']);
  });

  it('döngülü dünyada son dokunuştan 450 ms sonra oturt (her dokunuş süreyi yeniler)', () => {
    dongulu = true;
    const d = yap();
    d.bas(5);
    d.birak();
    saat.ilerle(300);
    d.bas(5);
    d.birak();
    saat.ilerle(449);
    expect(kayit.filter((k) => k === 'oturt')).toHaveLength(0);
    saat.ilerle(1);
    expect(kayit.filter((k) => k === 'oturt')).toHaveLength(1);
  });

  it('tek türlü dünyada oturma zamanlayıcısı kurulmaz', () => {
    const d = yap();
    d.bas(5);
    d.birak();
    saat.ilerle(2000);
    expect(kayit).toEqual(['bas 5', 'dokun 5']);
  });

  it('izinsiz hücre (verilen parça) dokunuşu iletmez, engellendi çağırır', () => {
    const d = yap((h) => h !== 2);
    d.bas(2);
    d.birak();
    expect(kayit).toEqual(['bas 2', 'engel 2']);
  });
});
