import { describe, it, expect } from 'vitest';
import { konmaSesleri } from '../../../oyun/src/tahta/ses.ts';
import { isikYollari } from '../../../bulmaca/isik.ts';
import { seviyeAyristir } from '../../../bulmaca/model.ts';
import { SES_ADLARI } from '../../../oyun/src/ses/index.ts';

// 1×6 hat, engel 4'te: fener 0'da 0..3'ü aydınlatır.
const t = seviyeAyristir({ g: 6, y: 1, tahta: ['....#.'] });
const yollar = isikYollari(t, 0, 'fener');

describe('tahta sesleri', () => {
  it('fenerKondu adımı = yeni aydınlanan hücre sayısı; ışık sesi her adımda gecikmeyle (35 ms/kare)', () => {
    const l = konmaSesleri(yollar, new Set(), false);
    expect(l[0]).toEqual({ ad: 'fenerKondu', secenek: { adim: 4 } });
    const isik = l.filter((x) => x.ad === 'isik');
    expect(isik.map((x) => x.secenek!.adim)).toEqual([0, 1, 2]);
    expect(isik.map((x) => x.secenek!.gecikme)).toEqual([0.035, 0.07, 0.105]);
  });
  it('zaten aydınlık hücreler yeni sayılmaz', () => {
    expect(konmaSesleri(yollar, new Set([2, 3]), false)[0]!.secenek!.adim).toBe(2);
  });
  it('hareket azaltmada yalnızca fenerKondu (ışık sesi yok)', () => {
    const l = konmaSesleri(yollar, new Set(), true);
    expect(l.map((x) => x.ad)).toEqual(['fenerKondu']);
  });
  it('kullanılan ses adları ses modülünde tanımlı', () => {
    for (const ad of ['fenerKondu', 'isik', 'fenerKalkti', 'yanlis', 'konamaz', 'yaprak', 'geriAl', 'ipucu', 'kalpKaybi', 'yildiz', 'tik', 'seviyeTamam'])
      expect(SES_ADLARI as readonly string[]).toContain(ad);
  });
});
