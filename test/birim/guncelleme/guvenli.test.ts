import { describe, expect, it } from 'vitest';
import { guvenliAndaCalistir } from '../../../oyun/src/guncelleme/guvenli.ts';
import { sahteSaat } from './sahteSaat.ts';

describe('güvenli an bekleme', () => {
  it('hemen güvenliyse işi hemen bir kez çalıştırır', () => {
    const s = sahteSaat();
    let n = 0;
    const b = guvenliAndaCalistir(() => true, () => n++, { aralikMs: 1000, zamanlayici: s.z });
    expect(n).toBe(1);
    expect(b.bitti).toBe(true);
    s.ilerle(10_000);
    b.dene();
    expect(n).toBe(1);
    expect(s.bekleyen()).toBe(0);
  });

  it('seviye ortasında beklerken çalıştırmaz, seviye bitince çalıştırır', () => {
    const s = sahteSaat();
    let seviyeOrtasi = true;
    let n = 0;
    const b = guvenliAndaCalistir(() => !seviyeOrtasi, () => n++, { aralikMs: 1000, zamanlayici: s.z });
    s.ilerle(5000);
    expect(n).toBe(0);
    expect(b.bitti).toBe(false);
    seviyeOrtasi = false;
    s.ilerle(999);
    expect(n).toBe(0);
    s.ilerle(1);
    expect(n).toBe(1);
    s.ilerle(10_000);
    expect(n).toBe(1);
  });

  it('dene() aralığı beklemeden yeniden sorar', () => {
    const s = sahteSaat();
    let guvenli = false;
    let n = 0;
    const b = guvenliAndaCalistir(() => guvenli, () => n++, { aralikMs: 60_000, zamanlayici: s.z });
    guvenli = true;
    b.dene();
    expect(n).toBe(1);
    expect(s.bekleyen()).toBe(0);
  });

  it('guvenliMi hata atarsa güvensiz sayılır', () => {
    const s = sahteSaat();
    let n = 0;
    guvenliAndaCalistir(() => {
      throw new Error('arayüz hazır değil');
    }, () => n++, { aralikMs: 1000, zamanlayici: s.z });
    s.ilerle(5000);
    expect(n).toBe(0);
  });

  it('iptal edilince hiç çalışmaz', () => {
    const s = sahteSaat();
    let guvenli = false;
    let n = 0;
    const b = guvenliAndaCalistir(() => guvenli, () => n++, { aralikMs: 1000, zamanlayici: s.z });
    b.iptal();
    guvenli = true;
    s.ilerle(5000);
    b.dene();
    expect(n).toBe(0);
    expect(s.bekleyen()).toBe(0);
  });
});
