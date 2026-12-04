// Kayıt V2 (Ajan 16): meta alanları, gelir durumu, kozmetik; V0 → V1 → V2 zinciri, kurtarma, yedek.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AYAR_ANAHTARI, ayarlarKaydet } from '../../../oyun/src/arayuz/ayarlar.ts';
import { ILERLEME_ANAHTARI, bosIlerleme, ilerlemeKaydet, yildizKaydet } from '../../../oyun/src/arayuz/ilerleme.ts';
import { reklamAyariOlustur, urunKatalogu } from '../../../oyun/src/gelir/ayar.ts';
import { GELIR_DEPO_ANAHTARI, gelirDurumuOku, yeniGelirDurumu, type GelirDurumu } from '../../../oyun/src/gelir/durum.ts';
import { sahteSatinAlma } from '../../../oyun/src/gelir/sahteSatinAlma.ts';
import { yerelGelirDeposu } from '../../../oyun/src/gelir/tarayici.ts';
import { gelirYoneticisiOlustur, type GelirDeposu, type Teslimat } from '../../../oyun/src/gelir/yonetici.ts';
import { BellekDeposu } from '../../../oyun/src/kayit/depo.ts';
import { GecisHatasi, V1_META_SAYACLARI, enYeniyeTasi, v0Ayristir } from '../../../oyun/src/kayit/gecis.ts';
import { gelirBirlestir, kayitGelirDeposu, kozmetikEkle } from '../../../oyun/src/kayit/gelir.ts';
import { KAYIT_SURUM, kayitDenetle, yeniKayit, type Kayit } from '../../../oyun/src/kayit/sema.ts';
import { YEDEK_TURU, kayittanYedek, yedektenKayit } from '../../../oyun/src/kayit/yedek.ts';
import { ANA_ANAHTAR, KayitYoneticisi, yedekAnahtari } from '../../../oyun/src/kayit/yonetici.ts';
import { kurtarmaTeklifi, seriKurtar, yardimEliUygunMu } from '../../../oyun/src/meta/seri.ts';
import { elleReklam, sahteSaat } from '../gelir/yardimci.ts';

const SAAT = () => new Date('2026-12-04T12:00:00.000Z');
/** Kayıt V1 koduyla (git HEAD `sema.ts` yeniKayit) üretilmiş, meta.* sayaçlı gerçek V1 kaydı. */
const V1_METIN = readFileSync('test/birim/kayit/ornekler/v1.json', 'utf8');
const v1 = () => JSON.parse(V1_METIN) as Record<string, any>;

class SahteStorage {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
}

const katalog = urunKatalogu();
const kalicilar = katalog.filter((u) => u.kalici).map((u) => u.id);
const KOZMETIK_PAKETI = katalog.find((u) => (u.icerik.kozmetik?.length ?? 0) > 0)!;

/** Ajan 21'in gerçek gelir yöneticisi; verilen depoya yazar. */
function gelirKur(depo: GelirDeposu, teslimEt: (t: Teslimat) => void = () => {}) {
  const saat = sahteSaat();
  return gelirYoneticisiOlustur({
    reklam: elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: `odul-${saat.saat()}` })).s,
    satinAlma: sahteSatinAlma({ etkin: true, kalicilar }),
    ayar: reklamAyariOlustur(null),
    katalog,
    depo,
    saat: saat.saat,
    odulVer: () => {},
    teslimEt,
  });
}

/** Ajan 21'in localStorage deposuna (`fd.gelir`) gerçek akışla yazılmış eski gelir metni. */
async function eskiGelirMetni(): Promise<string> {
  const ls = new SahteStorage();
  const onceki = (globalThis as any).localStorage;
  (globalThis as any).localStorage = ls;
  try {
    const y = gelirKur(yerelGelirDeposu()!);
    y.oturumBasladi();
    expect((await y.satinAl('reklamsiz')).durum).toBe('tamamlandi');
    expect((await y.odulluIzle({ kullanim: 'ipucu', oyuncuIstedi: true })).durum).toBe('odul');
  } finally {
    (globalThis as any).localStorage = onceki;
  }
  const m = ls.getItem(GELIR_DEPO_ANAHTARI);
  expect(m).not.toBeNull();
  return m!;
}

describe('V2 şeması', () => {
  it('yeni kayıt V2 ve geçerli; yeni alanların varsayılanları', () => {
    const k = yeniKayit(SAAT());
    expect(KAYIT_SURUM).toBe(2);
    expect(k.surum).toBe(2);
    expect(kayitDenetle(k)).toEqual([]);
    expect(k.seriler.kusursuz.kayip).toBe(0);
    expect(k.gunlukHaklar).toEqual({
      seriKurtarma: { gun: null, sayi: 0 },
      yardimEli: { gun: null, sayi: 0 },
      gunlukHediye: { gun: null, sayi: 0 },
      gunlukHediyeReklam: { gun: null, sayi: 0 },
    });
    expect(k.gelir).toEqual(yeniGelirDurumu());
    expect(k.kozmetik).toEqual({ sahip: [] });
  });

  it('yeni alanlarda yanlış tür doğrulamayı düşürür', () => {
    const bozuk = (f: (k: Record<string, any>) => void) => {
      const k = yeniKayit(SAAT()) as unknown as Record<string, any>;
      f(k);
      return () => enYeniyeTasi(k, SAAT());
    };
    expect(bozuk((k) => (k.gunlukHaklar.seriKurtarma.sayi = -1))).toThrow(GecisHatasi);
    expect(bozuk((k) => (k.gunlukHaklar.yardimEli = 3))).toThrow(GecisHatasi);
    expect(bozuk((k) => (k.kozmetik.sahip = [1]))).toThrow(GecisHatasi);
    expect(bozuk((k) => (k.seriler.kusursuz.kayip = 'çok'))).toThrow(GecisHatasi);
  });

  it('bozuk gelir alanı kaydı bozmaz: varsayılana düşer, geçerli sahiplikler ve bilinmeyen alt alanlar kalır', () => {
    const k = yeniKayit(SAAT()) as unknown as Record<string, any>;
    k.gelir = { sahipOlunan: ['reklamsiz', 7], verilenIslemler: 'x', oturumSayisi: -3, gelecek: 1 };
    const t = enYeniyeTasi(k, SAAT()) as unknown as Record<string, any>;
    expect(t.gelir.sahipOlunan).toEqual(['reklamsiz']);
    expect(t.gelir.verilenIslemler).toEqual([]);
    expect(t.gelir.oturumSayisi).toBe(0);
    expect(t.gelir.gelecek).toBe(1);
    k.gelir = 'bozuk';
    expect((enYeniyeTasi(k, SAAT()) as Kayit).gelir).toEqual(yeniGelirDurumu());
  });
});

describe('V1 → V2 geçişi', () => {
  it('gerçek V1 kaydı: meta.* sayaçları kendi alanlarına taşınır, başka hiçbir şey kaybolmaz', () => {
    const ham = v1();
    const k = enYeniyeTasi(ham, SAAT());
    expect(k.surum).toBe(2);
    expect(k.seriler.kusursuz).toEqual({ kademe: 0, sayac: 0, kayip: 12 });
    expect(k.gunlukHaklar).toEqual({
      seriKurtarma: { gun: 20261203, sayi: 2 },
      yardimEli: { gun: 20261202, sayi: 1 },
      // V1 hediye taşımaz: varsayılan "alınmadı".
      gunlukHediye: { gun: null, sayi: 0 },
      gunlukHediyeReklam: { gun: null, sayi: 0 },
    });
    // meta.* anahtarları taşındı; diğer sayaçlar yerinde
    for (const a of Object.values(V1_META_SAYACLARI)) expect(k.basarimlar.sayaclar).not.toHaveProperty(a);
    expect(k.basarimlar.sayaclar).toEqual({ yerlesenFener: 58 });
    // geri kalan her alan aynen
    const { surum: _s, basarimlar: _b, seriler: _sr, ...kalan } = ham;
    expect(k).toMatchObject(kalan);
    expect(k.basarimlar.acilan).toEqual(ham.basarimlar.acilan);
    expect(k.seriler.giris).toEqual(ham.seriler.giris);
    expect(k.gelir).toEqual(yeniGelirDurumu());
    expect(k.kozmetik).toEqual({ sahip: [] });
    expect(kayitDenetle(k)).toEqual([]);
    expect(ham.surum).toBe(1); // girdiye dokunulmaz
  });

  it('taşınan alanlar meta katmanında aynı anlamı taşır (kurtarma hakkı, yardım eli)', () => {
    const k = enYeniyeTasi(v1(), SAAT());
    const t = kurtarmaTeklifi(k, 20261203)!;
    expect(t).toMatchObject({ sayac: 12, kalanHak: 1 }); // günde 3, 2'si kullanılmış
    expect(kurtarmaTeklifi(k, 20261204)!.kalanHak).toBe(3);
    k.ekonomi.isik = 0;
    k.ekonomi.ipucu = 0;
    expect(yardimEliUygunMu(k, 20261202)).toBe(false); // o gün kullanılmış
    expect(yardimEliUygunMu(k, 20261203)).toBe(true);
    expect(seriKurtar(k, 20261203, 'reklam')).toBe(true);
    expect(k.seriler.kusursuz).toMatchObject({ sayac: 12, kayip: 0 });
    expect(k.gunlukHaklar.seriKurtarma).toEqual({ gun: 20261203, sayi: 3 });
  });

  it('meta.* sayaçları yoksa ya da bozuksa varsayılanlar', () => {
    const ham = v1();
    ham.basarimlar.sayaclar = { yerlesenFener: 3 };
    const k = enYeniyeTasi(ham, SAAT());
    expect(k.seriler.kusursuz.kayip).toBe(0);
    expect(k.gunlukHaklar.seriKurtarma).toEqual({ gun: null, sayi: 0 });
    const ham2 = v1();
    delete ham2.seriler;
    expect(enYeniyeTasi(ham2, SAAT()).seriler.kusursuz.kayip).toBe(12);
  });

  it('zincir V0 → V1 → V2: K1 arayüz yazıcısıyla üretilen gerçek V0 verisi', () => {
    const d = new SahteStorage();
    ilerlemeKaydet(d, { ...yildizKaydet(yildizKaydet(bosIlerleme(), 'd1-001', 3), 'd1-002', 2), son: 'd1-002' });
    ayarlarKaydet(d, { surum: 1, hareketAzalt: true, solEl: false, yaziOlcek: 1.1 });
    const v0 = v0Ayristir(d.getItem(ILERLEME_ANAHTARI), d.getItem(AYAR_ANAHTARI))!;
    const k = enYeniyeTasi(v0, SAAT());
    expect(k.surum).toBe(2);
    expect(k.ilerleme).toEqual({
      'd1-001': { yildiz: 3, cozuldu: true, deneme: 1 },
      'd1-002': { yildiz: 2, cozuldu: true, deneme: 1 },
    });
    expect(k.sonSeviye).toBe('d1-002');
    expect(k.ayarlar).toMatchObject({ hareketAzalt: true, yaziOlcek: 1.1 });
    expect(k.seriler.kusursuz.kayip).toBe(0);
    expect(kayitDenetle(k)).toEqual([]);
  });

  it('yönetici: ana anahtardaki V1 kaydı V2 olarak yeniden yazılır; ikinci açılış yeniden geçirmez', async () => {
    const depo = new BellekDeposu();
    await depo.yaz([[ANA_ANAHTAR, V1_METIN]]);
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s).toMatchObject({ kaynak: 'ana', oncekiSurum: 1, bozukAnahtar: null, gelirBirlesti: false });
    const yazilan = JSON.parse((await depo.oku(ANA_ANAHTAR))!);
    expect(yazilan.surum).toBe(2);
    expect(yazilan.seriler.kusursuz.kayip).toBe(12);
    expect(yazilan.yazimSayaci).toBe(42);
    const y2 = new KayitYoneticisi(depo, { saat: SAAT });
    expect(await y2.yukle()).toMatchObject({ kaynak: 'ana', oncekiSurum: null });
    expect(y2.kayit).toEqual(y.kayit);
  });
});

describe('eski fd.gelir deposunun kayda alınması', () => {
  it('V1 kaydı + Ajan 21 deposunun gerçek verisi → V2 kaydında; eşgüçlü; eski anahtar silinmez', async () => {
    const eski = await eskiGelirMetni();
    const eskiDurum = JSON.parse(eski) as GelirDurumu;
    const depo = new BellekDeposu();
    await depo.yaz([[ANA_ANAHTAR, V1_METIN]]);
    const y = new KayitYoneticisi(depo, { saat: SAAT, eskiGelirOku: () => JSON.parse(eski) });
    expect((await y.yukle()).gelirBirlesti).toBe(true);
    expect(y.kayit.gelir).toEqual(gelirDurumuOku(eskiDurum));
    expect(y.kayit.gelir.sahipOlunan).toEqual(['reklamsiz']);
    expect(y.kayit.gelir.verilenIslemler.length).toBe(2);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).gelir).toEqual(y.kayit.gelir);
    expect(y.kayit.ilerleme).toEqual(v1().ilerleme);

    const sayac = y.kayit.yazimSayaci;
    const y2 = new KayitYoneticisi(depo, { saat: SAAT, eskiGelirOku: () => JSON.parse(eski) });
    expect((await y2.yukle()).gelirBirlesti).toBe(false);
    expect(y2.kayit.yazimSayaci).toBe(sayac); // yeni bir şey yok → yazım yok
  });

  it('yepyeni kayıtta ve V0 yolunda da eski gelir alınır', async () => {
    const eski = JSON.parse(await eskiGelirMetni());
    const y = new KayitYoneticisi(new BellekDeposu(), { saat: SAAT, eskiGelirOku: () => eski });
    expect(await y.yukle()).toMatchObject({ kaynak: 'yeni', gelirBirlesti: true });
    expect(y.kayit.gelir.sahipOlunan).toEqual(['reklamsiz']);
    const y0 = new KayitYoneticisi(new BellekDeposu(), {
      saat: SAAT,
      eskiGelirOku: () => eski,
      v0Oku: () => ({ ilerleme: '{"surum":1,"seviyeler":{"d1-001":{"yildiz":2}}}', ayarlar: null }),
    });
    expect(await y0.yukle()).toMatchObject({ kaynak: 'v0', gelirBirlesti: true });
    expect(y0.kayit.ilerleme['d1-001']!.yildiz).toBe(2);
    expect(y0.kayit.gelir.sahipOlunan).toEqual(['reklamsiz']);
  });

  it('eski gelir okunamazsa ya da bozuksa yükleme yine başarılı', async () => {
    const y = new KayitYoneticisi(new BellekDeposu(), {
      saat: SAAT,
      eskiGelirOku: () => {
        throw new Error('erişim yok');
      },
    });
    expect((await y.yukle()).kaynak).toBe('yeni');
    const y2 = new KayitYoneticisi(new BellekDeposu(), { saat: SAAT, eskiGelirOku: () => 'bozuk' });
    expect(await y2.yukle()).toMatchObject({ kaynak: 'yeni', gelirBirlesti: false });
    expect(y2.kayit.gelir).toEqual(yeniGelirDurumu());
  });
});

describe('gelirBirlestir', () => {
  const durum = (f: (d: GelirDurumu) => void) => {
    const d = yeniGelirDurumu();
    f(d);
    return d;
  };

  it('sahiplik ve işlem kimlikleri birleşim; sayaçlar en büyük; eşgüçlü', () => {
    const a = durum((d) => {
      d.sahipOlunan = ['reklamsiz'];
      d.verilenIslemler = ['i1', 'i2'];
      d.oturumSayisi = 4;
      d.sonGecisMs = 100;
      d.gunluk = { gun: '2026-12-04', gecis: 1, odullu: 3, kullanim: { ipucu: 2 }, baglamlar: ['x'] };
    });
    const b = durum((d) => {
      d.sahipOlunan = ['tema-paketi-mevsimler'];
      d.verilenIslemler = ['i2', 'i3'];
      d.oturumSayisi = 2;
      d.sonGecisMs = 300;
      d.sonGecistenBeriSeviye = 1;
      d.gunluk = { gun: '2026-12-04', gecis: 2, odullu: 1, kullanim: { ipucu: 1, kalp: 1 }, baglamlar: ['y'] };
    });
    const c = gelirBirlestir(a, b);
    expect(c.sahipOlunan).toEqual(['reklamsiz', 'tema-paketi-mevsimler']);
    expect([...c.verilenIslemler].sort()).toEqual(['i1', 'i2', 'i3']);
    expect(c.oturumSayisi).toBe(4);
    expect(c.sonGecisMs).toBe(300);
    expect(c.sonGecistenBeriSeviye).toBe(1);
    expect(c.gunluk).toEqual({ gun: '2026-12-04', gecis: 2, odullu: 3, kullanim: { ipucu: 2, kalp: 1 }, baglamlar: ['x', 'y'] });
    expect(gelirBirlestir(c, b)).toEqual(c);
    expect(gelirBirlestir(c, c)).toEqual(c);
    expect(a.verilenIslemler).toEqual(['i1', 'i2']); // girdiye dokunulmaz
  });

  it('günlük sayaç daha yeni günden alınır; bozuk girdi hiçbir şey eklemez', () => {
    const eski = durum((d) => (d.gunluk = { gun: '2026-12-01', gecis: 5, odullu: 5, kullanim: {}, baglamlar: [] }));
    const yeni = durum((d) => (d.gunluk = { gun: '2026-12-04', gecis: 1, odullu: 0, kullanim: {}, baglamlar: [] }));
    expect(gelirBirlestir(yeni, eski).gunluk.gun).toBe('2026-12-04');
    expect(gelirBirlestir(eski, yeni).gunluk).toEqual(yeni.gunluk);
    expect(gelirBirlestir(yeni, null)).toEqual(yeni);
    expect(gelirBirlestir(yeni, 'bozuk')).toEqual(yeni);
  });
});

describe('kayıt üstündeki gelir deposu ve kozmetik', () => {
  it('gelir yöneticisi kayda yazar, hemen diske gönderir; yeniden açılışta sahiplik sürer', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT, yazimAraligiMs: 60_000 });
    await y.yukle();
    const teslimler: Teslimat[] = [];
    const g = gelirKur(kayitGelirDeposu(y), (t) => {
      teslimler.push(t);
      y.degistir((k) => kozmetikEkle(k, t.kozmetik));
    });
    expect((await g.satinAl(KOZMETIK_PAKETI.id)).durum).toBe('tamamlandi');
    expect((await g.satinAl('reklamsiz')).durum).toBe('tamamlandi');
    await y.hemenYaz();
    const disk = JSON.parse((await depo.oku(ANA_ANAHTAR))!) as Kayit;
    expect(disk.gelir.sahipOlunan).toEqual([KOZMETIK_PAKETI.id, 'reklamsiz']);
    expect(disk.kozmetik.sahip).toEqual(KOZMETIK_PAKETI.icerik.kozmetik);

    // geri yükleme aynı kozmetikleri yeniden gönderir: çoğalmaz
    expect((await g.geriYukle()).durum).toBe('tamam');
    expect(teslimler.some((t) => t.geriYukleme)).toBe(true);
    expect(y.kayit.kozmetik.sahip).toEqual(KOZMETIK_PAKETI.icerik.kozmetik);

    const y2 = new KayitYoneticisi(depo, { saat: SAAT });
    await y2.yukle();
    expect(gelirKur(kayitGelirDeposu(y2)).reklamsizMi()).toBe(true);
  });

  it('gelir depo yazımı birleştirilmiş yazımı beklemez', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT, yazimAraligiMs: 60_000 });
    await y.yukle();
    const d = yeniGelirDurumu();
    d.sahipOlunan = ['reklamsiz'];
    kayitGelirDeposu(y).yaz(d);
    await new Promise((r) => setTimeout(r, 0)); // birleştirilmiş yazım 60 sn sonra olurdu
    expect(y.bekleyenVar).toBe(false);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).gelir.sahipOlunan).toEqual(['reklamsiz']);
  });

  it('kozmetikEkle eşgüçlü; yeni eklenenleri döner', () => {
    const k = yeniKayit(SAAT());
    expect(kozmetikEkle(k, ['a', 'b', 'a'])).toEqual(['a', 'b']);
    expect(kozmetikEkle(k, ['b', 'c', ''])).toEqual(['c']);
    expect(k.kozmetik.sahip).toEqual(['a', 'b', 'c']);
  });
});

describe('V2 bozuk kayıt kurtarma ve yedek', () => {
  it('ana kayıt bozuk, yedek yuvasında V1 kaydı: V2 olarak kurtarılır', async () => {
    const depo = new BellekDeposu();
    await depo.yaz([
      [ANA_ANAHTAR, '{"surum":2,"ilerl'],
      [yedekAnahtari(2), V1_METIN],
    ]);
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    const s = await y.yukle();
    expect(s.kaynak).toBe('yedek');
    expect(s.bozukAnahtar).not.toBeNull();
    expect(await depo.oku(s.bozukAnahtar!)).toBe('{"surum":2,"ilerl');
    expect(y.kayit.surum).toBe(2);
    expect(y.kayit.seriler.kusursuz.kayip).toBe(12);
    expect(y.kayit.ilerleme).toEqual(v1().ilerleme);
  });

  it('V2 yedeği gidiş-dönüş: gelir ve kozmetik dahil', () => {
    const k = yeniKayit(SAAT());
    k.gelir.sahipOlunan = ['reklamsiz'];
    k.gelir.verilenIslemler = ['i1'];
    k.kozmetik.sahip = ['tema-kis'];
    k.gunlukHaklar.yardimEli = { gun: 20261204, sayi: 1 };
    k.seriler.kusursuz.kayip = 5;
    const metin = kayittanYedek(k, SAAT());
    expect(JSON.parse(atob(metin))).toMatchObject({ tur: YEDEK_TURU, surum: 2 });
    expect(yedektenKayit(metin, SAAT())).toEqual(k);
  });

  it('V1 yedeği içe aktarılırken V2ye geçirilir; cihazdaki satın almalar korunur', async () => {
    const depo = new BellekDeposu();
    const y = new KayitYoneticisi(depo, { saat: SAAT });
    await y.yukle();
    y.degistir((k) => {
      k.gelir.sahipOlunan = ['reklamsiz'];
      k.gelir.verilenIslemler = ['satin-1'];
      k.kozmetik.sahip = ['tema-kis'];
    });
    const metin = btoa(
      unescape(encodeURIComponent(JSON.stringify({ tur: YEDEK_TURU, bicim: 1, surum: 1, zaman: SAAT().toISOString(), kayit: v1() }))),
    );
    const yeni = await y.yedekIceAktar(metin);
    expect(yeni.surum).toBe(2);
    expect(yeni.oyuncu.takmaAd).toBe('Işıl Çağrı');
    expect(yeni.ilerleme).toEqual(v1().ilerleme);
    expect(yeni.seriler.kusursuz.kayip).toBe(12);
    expect(yeni.gelir.sahipOlunan).toEqual(['reklamsiz']);
    expect(yeni.gelir.verilenIslemler).toEqual(['satin-1']);
    expect(yeni.kozmetik.sahip).toEqual(['tema-kis']);
    expect(JSON.parse((await depo.oku(ANA_ANAHTAR))!).surum).toBe(2);
  });
});
