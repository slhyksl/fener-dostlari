import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { OYUNCU_TIPLERI, oyna, type BotSeviyesi, type OyunSonucu } from '../../bot/oyuncu.ts';
import {
  duzlukler,
  sicramalar,
  tipOzetle,
  ucZorlar,
  type SeviyeOzeti,
} from '../../bot/analiz.ts';

const DUNYA1 = JSON.parse(
  readFileSync(new URL('../../../tasarim/seviyeler/dunya-1.json', import.meta.url), 'utf8'),
) as { seviyeler: BotSeviyesi[] };
const seviye = (id: string): BotSeviyesi => DUNYA1.seviyeler.find((s) => s.id === id)!;

describe('oynanış botu', () => {
  it('her tip öğretici (verilen parçalı) ve zor seviyeyi gerçek oturumla çözer', () => {
    for (const id of ['d1-001', 'd1-023', 'd1-027']) {
      for (const tip of OYUNCU_TIPLERI) {
        const r = oyna(seviye(id), tip, 7);
        expect(r.cozuldu, `${id} ${tip}`).toBe(true);
        expect(r.yildiz).not.toBeNull();
        expect(r.sureSn).toBeGreaterThan(0);
      }
    }
  });

  it('aynı tohum aynı sonucu verir', () => {
    const a = oyna(seviye('d1-022'), 'yeni', 1234);
    const b = oyna(seviye('d1-022'), 'yeni', 1234);
    expect(b).toEqual(a);
  });

  it('usta ortalamada orta oyuncudan, orta yeni oyuncudan hızlıdır ve daha az kalp kaybeder', () => {
    const ort = (tip: (typeof OYUNCU_TIPLERI)[number]) => {
      const l: OyunSonucu[] = [];
      for (let i = 0; i < 15; i++) l.push(oyna(seviye('d1-027'), tip, 100 + i));
      return tipOzetle(l);
    };
    const [yeni, orta, usta] = [ort('yeni'), ort('orta'), ort('usta')];
    expect(usta.ortSure).toBeLessThan(orta.ortSure);
    expect(orta.ortSure).toBeLessThan(yeni.ortSure);
    expect(usta.ortKalpKaybi).toBeLessThanOrEqual(yeni.ortKalpKaybi);
  });
});

describe('denge bulguları', () => {
  const ozet = (no: number, sure: number, boyut = '5×5', teknik = 3, yeniKalpBitme = 0): SeviyeOzeti => {
    const t = (s: number, kb = 0) => ({
      oyun: 1, cozulmeOrani: 1, ortSure: s, ortancaSure: s, ortKalpKaybi: 0,
      kalpBitmeOrani: kb, ortIpucu: 0, yildiz: [0, 0, 1] as [number, number, number], enZorTeknik: teknik,
    });
    return { id: `d1-${no}`, no, boyut, kademe: 1, evre: null, tipler: { yeni: t(sure * 2, yeniKalpBitme), orta: t(sure), usta: t(sure / 2) } };
  };

  it('komşuya göre ×2den fazla artışı sıçrama sayar', () => {
    const b = sicramalar([ozet(1, 40), ozet(2, 79), ozet(3, 170)]);
    expect(b).toEqual([{ tur: 'sicrama', onceki: 2, sonraki: 3, oran: 170 / 79 }]);
  });

  it('5+ ardışık neredeyse aynı süreyi düzlük sayar, kısa seriyi saymaz', () => {
    const l = [ozet(1, 50), ozet(2, 52), ozet(3, 48), ozet(4, 51), ozet(5, 49), ozet(6, 50), ozet(7, 120)];
    expect(duzlukler(l)).toEqual([{ tur: 'duzluk', bas: 1, son: 6, neden: 'sure' }]);
    expect(duzlukler(l.slice(0, 4))).toEqual([]);
  });

  it('arka arkaya üç zor seviyeyi bulur', () => {
    const l = [ozet(1, 40), ozet(2, 40), ozet(3, 100), ozet(4, 100), ozet(5, 40, '5×5', 3, 0.5), ozet(6, 40), ozet(7, 40)];
    expect(ucZorlar(l)).toEqual([{ tur: 'ucZor', bas: 3, son: 5 }]);
  });
});
