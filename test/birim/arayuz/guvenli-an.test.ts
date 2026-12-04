// Güncelleme güvenli anı (K2 B2), oturum sayımı (K2 B3) ve salt okunur kayıt bildirimi (Ajan 16 isteği) — Ajan 17.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { guvenliAnKarari, type GuvenliAnDurumu } from '../../../oyun/src/arayuz/guvenliAn.ts';
import { OTURUM_ISARETI, yeniOturumMu, type OturumDeposu } from '../../../oyun/src/arayuz/oturumIsareti.ts';
import {
  OyunKaydi,
  yedekIceAktarmaGorunur,
  yedekIceAktarVeYenile,
  type KayitSahibi,
} from '../../../oyun/src/arayuz/kayitKoprusu.ts';
import { kaliciBildirim } from '../../../oyun/src/arayuz/bildirim.ts';
import { Uygulama } from '../../../oyun/src/arayuz/uygulama.ts';
import { GecisHatasi, yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';

const bos: GuvenliAnDurumu = { acikPencere: 0, perdeVar: false, bitistenCikiliyor: false, oyun: null };
const oyunDurumu = (o: Partial<{ ortasinda: boolean; pencereAcik: boolean; cozuldu: boolean }>) => ({
  ortasinda: false,
  pencereAcik: false,
  cozuldu: false,
  ...o,
});

describe('güvenli an kararı', () => {
  it('harita / albüm (ekranda seviye yok, pencere yok): güvenli', () => {
    expect(guvenliAnKarari(bos)).toBe(true);
  });
  it('kutlama sürerken (çözüldü, perde henüz yok): güvenli değil', () => {
    expect(guvenliAnKarari({ ...bos, oyun: oyunDurumu({ cozuldu: true, pencereAcik: true }) })).toBe(false);
    // pencereAcik bilgisi gelmese bile çözülmüş seviye ekrandayken güvenli değil
    expect(guvenliAnKarari({ ...bos, oyun: oyunDurumu({ cozuldu: true }) })).toBe(false);
  });
  it('sonuç penceresi açıkken ve geçiş reklamı sürerken güvenli değil', () => {
    expect(guvenliAnKarari({ ...bos, perdeVar: true, oyun: oyunDurumu({ cozuldu: true, pencereAcik: true }) })).toBe(false);
    expect(guvenliAnKarari({ ...bos, bitistenCikiliyor: true, oyun: oyunDurumu({ cozuldu: true, pencereAcik: true }) })).toBe(false);
  });
  it('sonuç kapandıktan sonra: haritada ya da yeni seviyenin ilk anında güvenli', () => {
    expect(guvenliAnKarari({ ...bos, oyun: null })).toBe(true);
    expect(guvenliAnKarari({ ...bos, oyun: oyunDurumu({}) })).toBe(true);
  });
  it('seviyenin ortasında ya da menü açıkken güvenli değil', () => {
    expect(guvenliAnKarari({ ...bos, oyun: oyunDurumu({ ortasinda: true }) })).toBe(false);
    expect(guvenliAnKarari({ ...bos, acikPencere: 1 })).toBe(false);
  });
});

describe('Uygulama.guvenliAnMi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function kur(perde: () => boolean) {
    vi.stubGlobal('document', { querySelector: (s: string) => (s === '.pencere-perde' && perde() ? {} : null) });
    const kayit: Kayit = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    const y: KayitSahibi = { kayit, degistir: (f) => f(kayit), hemenYaz: async () => undefined };
    const u = new Uygulama({} as HTMLElement, null, new OyunKaydi(y));
    const ic = u as unknown as { oyun: unknown };
    return { u, oyunKoy: (o: unknown) => (ic.oyun = o) };
  }

  it('kutlama sırasında false, sonuç penceresinde false, sonuç kapanıp harita açılınca true', () => {
    let perde = false;
    const { u, oyunKoy } = kur(() => perde);
    // Son fener kondu: oturum çözüldü, kutlama sürüyor (perde yok).
    oyunKoy({ ortasinda: false, pencereAcik: true, oturum: { cozuldu: true } });
    expect(u.guvenliAnMi()).toBe(false);
    // Kutlama bitti, sonuç penceresi açıldı.
    perde = true;
    expect(u.guvenliAnMi()).toBe(false);
    // Sonuç kapandı (Harita): oyun ekranı kaldırıldı.
    perde = false;
    oyunKoy(null);
    expect(u.guvenliAnMi()).toBe(true);
  });

  it('sonuç kapandı ve yeni seviye açıldı (henüz hamle yok): true; ilk hamleden sonra false', () => {
    const { u, oyunKoy } = kur(() => false);
    oyunKoy({ ortasinda: false, pencereAcik: false, oturum: { cozuldu: false } });
    expect(u.guvenliAnMi()).toBe(true);
    oyunKoy({ ortasinda: true, pencereAcik: false, oturum: { cozuldu: false } });
    expect(u.guvenliAnMi()).toBe(false);
  });
});

describe('oturum sayımı (sayfa yenilemesi yeni oturum değil)', () => {
  function depo(): OturumDeposu & { m: Map<string, string> } {
    const m = new Map<string, string>();
    return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
  }
  it('sekmenin ilk yüklemesi yeni oturum; yenileme (aynı sekme deposu) değil', () => {
    const d = depo();
    expect(yeniOturumMu(d)).toBe(true);
    expect(d.m.get(OTURUM_ISARETI)).toBe('1');
    expect(yeniOturumMu(d)).toBe(false);
    expect(yeniOturumMu(depo())).toBe(true); // yeni sekme
  });
  it('depo yoksa ya da hata verirse her açılış oturum sayılır (eski davranış)', () => {
    expect(yeniOturumMu(null)).toBe(true);
    const hatali: OturumDeposu = {
      getItem: () => {
        throw new Error('engelli');
      },
      setItem: () => undefined,
    };
    expect(yeniOturumMu(hatali)).toBe(true);
  });
});

describe('salt okunur kayıt', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('dil anahtarı iki dilde var', () => {
    expect(sozluk('tr')['kayit.saltOkunur']).toMatch(/güncelle/);
    expect(sozluk('en')['kayit.saltOkunur']).toMatch(/update/i);
  });

  it('köprü salt okunur bilgisini verir; içe aktarma düğmesi gizlenir', () => {
    const kayit = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    const temel = { kayit, degistir: (f: (k: Kayit) => void) => f(kayit), hemenYaz: async () => undefined };
    expect(new OyunKaydi(temel).saltOkunur).toBe(false);
    expect(new OyunKaydi({ ...temel, saltOkunur: true }).saltOkunur).toBe(true);
    expect(yedekIceAktarmaGorunur(true)).toBe(false);
    expect(yedekIceAktarmaGorunur(false)).toBe(true);
  });

  it('içe aktarma başarılıysa sayfa yeniden yüklenir; hata ise anahtar döner, yenileme yok', async () => {
    const yenile = vi.fn();
    expect(await yedekIceAktarVeYenile({ yedekIceAktar: async () => ({}) }, 'x', yenile)).toBeNull();
    expect(yenile).toHaveBeenCalledTimes(1);
    const y2 = vi.fn();
    const sonuc = await yedekIceAktarVeYenile(
      {
        yedekIceAktar: async () => {
          throw new GecisHatasi('surum', 'yeni sürüm');
        },
      },
      'x',
      y2,
    );
    expect(sonuc).toBe('kayit.hata.surum');
    expect(y2).not.toHaveBeenCalled();
  });

  it('kalıcı bildirim: kendiliğinden kaybolmaz, Tamam ile kapanır, ikinci kez açılmaz', () => {
    type Oge = {
      className: string;
      textContent: string;
      type: string;
      dataset: Record<string, string>;
      attrs: Record<string, string>;
      cocuklar: Oge[];
      dinleyici: (() => void) | null;
      setAttribute(a: string, v: string): void;
      append(...o: Oge[]): void;
      addEventListener(t: string, f: () => void): void;
      remove(): void;
    };
    const govde: Oge[] = [];
    const yeni = (): Oge => {
      const o: Oge = {
        className: '',
        textContent: '',
        type: '',
        dataset: {},
        attrs: {},
        cocuklar: [],
        dinleyici: null,
        setAttribute: (a, v) => void (o.attrs[a] = v),
        append: (...c) => void o.cocuklar.push(...c),
        addEventListener: (_t, f) => void (o.dinleyici = f),
        remove: () => {
          const i = govde.indexOf(o);
          if (i >= 0) govde.splice(i, 1);
        },
      };
      return o;
    };
    vi.stubGlobal('document', {
      createElement: yeni,
      body: { appendChild: (o: Oge) => govde.push(o) },
      querySelector: (s: string) => govde.find((o) => s.includes(`data-kimlik="${o.dataset.kimlik}"`)) ?? null,
    });
    const zaman = vi.fn();
    vi.stubGlobal('window', { setTimeout: zaman });
    kaliciBildirim('Kaydın yeni', 'Tamam', 'saltOkunur');
    kaliciBildirim('Kaydın yeni', 'Tamam', 'saltOkunur');
    expect(govde).toHaveLength(1);
    expect(zaman).not.toHaveBeenCalled(); // geri sayım / kendiliğinden kapanma yok
    const serit = govde[0]!;
    expect(serit.attrs.role).toBe('status');
    expect(serit.cocuklar[0]!.textContent).toBe('Kaydın yeni');
    serit.cocuklar[1]!.dinleyici!();
    expect(govde).toHaveLength(0);
  });
});
