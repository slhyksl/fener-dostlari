import { describe, it, expect } from 'vitest';
import { dostAnahtari, dostMetinleri, dugumKonumu, kosulMetni, seriGostergesi, yolCizgisi, yolYuksekligi, dunyaAdiAnahtari } from '../../../oyun/src/arayuz/metaGorunum.ts';
import { ALBUM, AILELER, kosulDurumu } from '../../../oyun/src/meta/index.ts';
import { yeniKayit } from '../../../oyun/src/kayit/index.ts';
import { DILLER, sozluk } from '../../../oyun/src/dil/dil.ts';
import dostlarJson from '../../../tasarim/dostlar.json';

describe('dil anahtarları (dostlar.json ve dunya.md taşındı)', () => {
  it('her dostun adı, türü, kişiliği her dilde var ve dostlar.json ile aynı', () => {
    for (const d of dostlarJson.dostlar) {
      const m = dostMetinleri(d.id);
      for (const kod of DILLER) {
        const s = sozluk(kod);
        expect(s[m.ad], `${kod} ${m.ad}`).toBe(d.ad[kod]);
        expect(s[m.tur]).toBe(d.tur[kod]);
        expect(s[m.kisilik]).toBe(d.kisilik[kod]);
      }
    }
    expect(dostAnahtari('bocek-1')).toBe('bocek1');
  });
  it('aile ve dünya adları, dünya giriş/bitiş cümleleri', () => {
    for (const kod of DILLER) {
      const s = sozluk(kod);
      for (const a of AILELER) expect(typeof s[`aile.${a}.ad`]).toBe('string');
      for (let d = 1; d <= 8; d++) {
        expect(typeof s[dunyaAdiAnahtari(d)]).toBe('string');
        expect(typeof s[`dunya.d${d}.giris`]).toBe('string');
        expect(typeof s[`dunya.d${d}.bitis`]).toBe('string');
      }
    }
  });
  it('kilitli dostun koşul cümlesi var olan bir anahtara gider', () => {
    const k = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    for (const d of ALBUM) {
      const km = kosulMetni(d, kosulDurumu(k, d));
      expect(typeof sozluk('tr')[km.anahtar], km.anahtar).not.toBe('undefined');
    }
    const d2 = ALBUM.find((d) => d.id === 'gol-2')!;
    expect(kosulMetni(d2, { tamam: false, mevcut: 99, gerekli: 30, yakinda: false }).degiskenler).toEqual({ dunya: 2, esik: 30, mevcut: 30 });
  });
});

describe('harita yerleşimi', () => {
  it('düğümler aşağı doğru dizilir, yatayda ekranın içinde kalır', () => {
    let once = -1;
    for (let no = 1; no <= 75; no++) {
      const p = dugumKonumu(no);
      expect(p.y).toBeGreaterThan(once);
      expect(p.x).toBeGreaterThanOrEqual(15);
      expect(p.x).toBeLessThanOrEqual(85);
      once = p.y;
    }
    expect(yolYuksekligi(75)).toBeGreaterThan(dugumKonumu(75).y);
    expect(yolCizgisi(3).match(/C/g)?.length).toBe(2);
    expect(yolCizgisi(0)).toBe('');
  });
});

describe('seri göstergesi', () => {
  it('kademe ve sonraki kademeye ilerleme', () => {
    expect(seriGostergesi(0)).toMatchObject({ kademe: 0, oran: 0, sonrakiEsik: 3, enCok: 5 });
    expect(seriGostergesi(5)).toMatchObject({ kademe: 1, sonrakiEsik: 7 });
    expect(seriGostergesi(5).oran).toBeCloseTo(0.5);
    expect(seriGostergesi(40)).toMatchObject({ kademe: 5, oran: 1, sonrakiEsik: null });
  });
});
