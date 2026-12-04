import { describe, expect, it } from 'vitest';
import { reklamAyariOlustur, urunKatalogu } from '../../../oyun/src/gelir/ayar.ts';
import { sahteReklamSaglayici, SAHTE_REKLAM_MS, type SahteReklamGorunumu } from '../../../oyun/src/gelir/sahteReklam.ts';
import { sahteSatinAlma } from '../../../oyun/src/gelir/sahteSatinAlma.ts';
import type { OdulluKullanim, OdulluReklamSonucu, ReklamSaglayici, SatinAlmaSaglayici } from '../../../oyun/src/gelir/tipler.ts';
import { gelirYoneticisiOlustur, type GelirDeposu, type Teslimat } from '../../../oyun/src/gelir/yonetici.ts';
import { bellekDeposu, elleReklam, sahteSaat } from './yardimci.ts';

const katalog = urunKatalogu();
const kalicilar = katalog.filter((u) => u.kalici).map((u) => u.id);
const DK = 60_000;

function kur(o: {
  reklam?: ReklamSaglayici;
  satinAlma?: SatinAlmaSaglayici;
  depo?: GelirDeposu;
  saat?: ReturnType<typeof sahteSaat>;
  odulVer?: (k: OdulluKullanim, id: string) => void;
  teslimEt?: (t: Teslimat) => void;
} = {}) {
  const saat = o.saat ?? sahteSaat();
  const oduller: Array<[OdulluKullanim, string]> = [];
  const teslimler: Teslimat[] = [];
  const y = gelirYoneticisiOlustur({
    reklam: o.reklam ?? elleReklam().s,
    satinAlma: o.satinAlma ?? sahteSatinAlma({ etkin: true, kalicilar }),
    ayar: reklamAyariOlustur(null),
    katalog,
    depo: o.depo ?? null,
    saat: saat.saat,
    odulVer: o.odulVer ?? ((k, id) => oduller.push([k, id])),
    teslimEt: o.teslimEt ?? ((t) => teslimler.push(t)),
  });
  return { y, saat, oduller, teslimler };
}

const iste = (kullanim: OdulluKullanim, baglam?: string) => ({ kullanim, oyuncuIstedi: true, ...(baglam ? { baglam } : {}) });
const gecisBaglami = (cozulenSeviye: number) => ({ an: 'seviyeBitisiSonrasi' as const, kip: 'yolculuk' as const, cozulenSeviye, reklamsiz: false });

describe('ödül akışı', () => {
  it('ödül yalnızca sağlayıcı "tamamlandi" deyince verilir', async () => {
    const { y, oduller } = kur({ reklam: elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: 'r1' })).s });
    expect(await y.odulluIzle(iste('ipucu'))).toEqual({ durum: 'odul', islemKimligi: 'r1' });
    expect(oduller).toEqual([['ipucu', 'r1']]);
    expect(y.durum().gunluk).toMatchObject({ odullu: 1, kullanim: { ipucu: 1 } });
  });

  it('yarıda kapatılırsa ödül yok, ceza da yok (sayaç ve hak düşmez)', async () => {
    const { y, oduller } = kur({ reklam: elleReklam(() => ({ durum: 'yarida' })).s });
    const kalan = y.kalanOdullu('kalp');
    expect(await y.odulluIzle(iste('kalp'))).toEqual({ durum: 'yarida' });
    expect(oduller).toEqual([]);
    expect(y.kalanOdullu('kalp')).toBe(kalan);
    expect(y.durum().gunluk.odullu).toBe(0);
  });

  it('reklam yok / hata / sağlayıcı hata atarsa ödül yok', async () => {
    for (const f of [
      (): OdulluReklamSonucu => ({ durum: 'yok' }),
      (): OdulluReklamSonucu => ({ durum: 'hata', neden: 'ağ' }),
      (): OdulluReklamSonucu => {
        throw new Error('çöktü');
      },
      (): OdulluReklamSonucu => ({ durum: 'tamamlandi', islemKimligi: '' }),
    ]) {
      const { y, oduller } = kur({ reklam: elleReklam(f).s });
      const r = await y.odulluIzle(iste('ipucu'));
      expect(['reklamYok', 'hata']).toContain(r.durum);
      expect(oduller).toEqual([]);
    }
  });

  it('çift ödül önleme: aynı işlem kimliği ikinci kez ödüllenmez', async () => {
    const { y, oduller } = kur({ reklam: elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: 'ayni' })).s });
    expect((await y.odulluIzle(iste('ipucu'))).durum).toBe('odul');
    expect(await y.odulluIzle(iste('ipucu'))).toEqual({ durum: 'tekrar' });
    expect(oduller.length).toBe(1);
  });

  it('çift ödül önleme yeniden açılıştan sonra da sürer (depo)', async () => {
    const depo = bellekDeposu();
    const r = elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: 'kalici-1' })).s;
    await kur({ reklam: r, depo }).y.odulluIzle(iste('kalp'));
    const ikinci = kur({ reklam: r, depo: bellekDeposu(depo.son) });
    expect(await ikinci.y.odulluIzle(iste('kalp'))).toEqual({ durum: 'tekrar' });
    expect(ikinci.oduller).toEqual([]);
  });

  it('aynı anda iki reklam açılmaz', async () => {
    let coz!: (r: OdulluReklamSonucu) => void;
    const reklam: ReklamSaglayici = {
      ad: 'yavas',
      bildirmeYolu: 'oyunIci',
      odulluGoster: () => new Promise((c) => (coz = c)),
      gecisGoster: async () => ({ durum: 'gosterildi' }),
    };
    const { y, oduller } = kur({ reklam });
    const ilk = y.odulluIzle(iste('ipucu'));
    expect(await y.odulluIzle(iste('ipucu'))).toEqual({ durum: 'mesgul' });
    coz({ durum: 'tamamlandi', islemKimligi: 'x' });
    expect((await ilk).durum).toBe('odul');
    expect(oduller.length).toBe(1);
  });

  it('ödül verme hata atarsa işlem kaydedilmez (ödülsüz sayılır, sayaç artmaz)', async () => {
    const { y } = kur({
      reklam: elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: 'z' })).s,
      odulVer: () => {
        throw new Error('meta çöktü');
      },
    });
    expect((await y.odulluIzle(iste('ipucu'))).durum).toBe('hata');
    expect(y.durum().verilenIslemler).toEqual([]);
    expect(y.durum().gunluk.odullu).toBe(0);
  });

  it('günlük üst sınırlar: seviye sonu ×2 beşinciden sonra kapanır; bağlam başına bir kez', async () => {
    let n = 0;
    const { y, oduller } = kur({ reklam: elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: `i${n++}` })).s });
    expect((await y.odulluIzle(iste('seviyeSonuIkiKat', 'a'))).durum).toBe('odul');
    expect(await y.odulluIzle(iste('seviyeSonuIkiKat', 'a'))).toEqual({ durum: 'sinir', neden: 'baglamKullanildi' });
    for (const b of ['b', 'c', 'd', 'e']) expect((await y.odulluIzle(iste('seviyeSonuIkiKat', b))).durum).toBe('odul');
    expect(await y.odulluIzle(iste('seviyeSonuIkiKat', 'f'))).toEqual({ durum: 'sinir', neden: 'kullanimSiniri' });
    expect(oduller.length).toBe(5);
  });

  it('oyuncu istemeden ödüllü reklam açılmaz', async () => {
    const e = elleReklam();
    const { y } = kur({ reklam: e.s });
    expect(await y.odulluIzle({ kullanim: 'ipucu', oyuncuIstedi: false })).toEqual({ durum: 'sinir', neden: 'oyuncuIstemedi' });
    expect(e.kayit.odullu).toBe(0);
  });

  it('ertesi gün (UTC) sınırlar yenilenir', async () => {
    let n = 0;
    const saat = sahteSaat();
    const { y } = kur({ saat, reklam: elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: `g${n++}` })).s });
    expect((await y.odulluIzle(iste('gunlukHediye'))).durum).toBe('odul');
    expect((await y.odulluIzle(iste('gunlukHediye'))).durum).toBe('sinir');
    saat.ilerle(24 * 60 * DK);
    expect((await y.odulluIzle(iste('gunlukHediye'))).durum).toBe('odul');
  });
});

describe('geçiş reklamı akışı', () => {
  it('ilk oturumda yok; ikinci oturumda 16. seviyeden sonra var; sonra 3 dk ve 3 seviye bekler', async () => {
    const saat = sahteSaat();
    const e = elleReklam();
    const depo = bellekDeposu();
    const ilk = kur({ saat, reklam: e.s, depo });
    ilk.y.oturumBasladi();
    ilk.y.seviyeBitti();
    expect(await ilk.y.gecisDene(gecisBaglami(30))).toBe(false);
    expect(e.kayit.gecis).toBe(0);

    const { y } = kur({ saat, reklam: e.s, depo: bellekDeposu(depo.son) });
    y.oturumBasladi();
    y.seviyeBitti();
    expect(await y.gecisDene(gecisBaglami(15))).toBe(false);
    y.seviyeBitti();
    expect(await y.gecisDene(gecisBaglami(16))).toBe(true);
    expect(e.kayit.gecis).toBe(1);

    // 3 seviye ama 3 dk dolmadı
    for (let i = 0; i < 3; i++) {
      saat.ilerle(30_000);
      y.seviyeBitti();
      expect(await y.gecisDene(gecisBaglami(17 + i))).toBe(false);
    }
    // 3 dk doldu
    saat.ilerle(3 * DK);
    expect(await y.gecisDene(gecisBaglami(19))).toBe(true);
    // hemen arkasından asla (art arda reklam yok)
    y.seviyeBitti();
    expect(await y.gecisDene(gecisBaglami(20))).toBe(false);
    expect(e.kayit.gecis).toBe(2);
  });

  it('Reklamsız satın alındıysa geçiş reklamı hiç; ödüllü reklam yine açılabilir', async () => {
    const e = elleReklam();
    const { y, oduller } = kur({ reklam: e.s, depo: bellekDeposu({ oturumSayisi: 5 }) });
    expect(await y.satinAl('reklamsiz')).toEqual({ durum: 'tamamlandi', urunId: 'reklamsiz' });
    expect(y.reklamsizMi()).toBe(true);
    y.seviyeBitti();
    expect(y.gecisUygunMu(gecisBaglami(100))).toEqual({ uygun: false, neden: 'reklamsiz' });
    expect(await y.gecisDene(gecisBaglami(100))).toBe(false);
    expect(e.kayit.gecis).toBe(0);
    expect((await y.odulluIzle(iste('ipucu'))).durum).toBe('odul');
    expect(oduller.length).toBe(1);
  });

  it('destekçi paketi de geçiş reklamını kapatır', async () => {
    const { y } = kur();
    await y.satinAl('destekci');
    expect(y.reklamsizMi()).toBe(true);
  });

  it('ödüllü reklamdan hemen sonra geçiş reklamı yok', async () => {
    const saat = sahteSaat();
    const { y } = kur({ saat, depo: bellekDeposu({ oturumSayisi: 3 }) });
    y.seviyeBitti();
    await y.odulluIzle(iste('seviyeSonuIkiKat', 's'));
    expect(y.gecisUygunMu(gecisBaglami(40))).toEqual({ uygun: false, neden: 'odulluSonrasi' });
    saat.ilerle(DK);
    expect(await y.gecisDene(gecisBaglami(40))).toBe(true);
  });
});

describe('satın alma ve geri yükleme', () => {
  it('ipucu paketi bir kez teslim edilir ve onaylanır', async () => {
    const sa = sahteSatinAlma({ etkin: true, kalicilar });
    const { y, teslimler } = kur({ satinAlma: sa });
    expect(await y.satinAl('ipucu-kucuk')).toEqual({ durum: 'tamamlandi', urunId: 'ipucu-kucuk' });
    expect(teslimler).toEqual([expect.objectContaining({ urunId: 'ipucu-kucuk', ipucu: 10, geriYukleme: false })]);
    expect(sa.onaylananlar.length).toBe(1);
    expect(y.durum().sahipOlunan).toEqual([]);
  });

  it('kalıcı ürün ikinci kez satın alınmaz', async () => {
    const { y } = kur();
    await y.satinAl('tema-paketi-mevsimler');
    expect(await y.satinAl('tema-paketi-mevsimler')).toEqual({ durum: 'zatenVar' });
  });

  it('vazgeçme ve hata teslim etmez', async () => {
    for (const r of ['vazgecildi', 'hata', 'bekliyor'] as const) {
      const { y, teslimler } = kur({ satinAlma: sahteSatinAlma({ etkin: true, kalicilar, sonuc: () => r }) });
      expect((await y.satinAl('ipucu-orta')).durum).toBe(r);
      expect(teslimler).toEqual([]);
    }
  });

  it('satın alma kapalıysa (üretim web) düğmeler gizli ve hiçbir şey olmaz', async () => {
    const { y, teslimler } = kur({ satinAlma: sahteSatinAlma({ etkin: false, kalicilar }) });
    expect(y.satinAlmaGorunur()).toBe(false);
    expect(await y.satinAl('reklamsiz')).toEqual({ durum: 'kapali' });
    expect(await y.geriYukle()).toEqual({ durum: 'kapali' });
    expect(teslimler).toEqual([]);
  });

  it('geri yükleme: kalıcı ürünleri yeni cihazda geri verir, tüketilen ipucunu yeniden vermez', async () => {
    const sa = sahteSatinAlma({ etkin: true, kalicilar });
    const eski = kur({ satinAlma: sa });
    await eski.y.satinAl('destekci');
    await eski.y.satinAl('ipucu-buyuk');
    // yeni cihaz: boş depo, aynı mağaza hesabı
    const yeni = kur({ satinAlma: sa });
    expect(yeni.y.reklamsizMi()).toBe(false);
    expect(await yeni.y.geriYukle()).toEqual({ durum: 'tamam', geriGelen: ['destekci'] });
    expect(yeni.y.reklamsizMi()).toBe(true);
    expect(yeni.teslimler).toEqual([
      expect.objectContaining({ urunId: 'destekci', ipucu: 0, gecisReklamiKapali: true, kozmetik: ['tema-yildizli-gok', 'isik-gumus'], geriYukleme: true }),
    ]);
    // aynı cihazda ikinci geri yükleme eşgüçlü: ipucu yine 0
    await yeni.y.geriYukle();
    expect(yeni.teslimler.every((t) => t.ipucu === 0)).toBe(true);
  });

  it('teslim hata atarsa işlem onaylanmaz ve sonra bekleyenlerden bir kez teslim edilir', async () => {
    const sa = sahteSatinAlma({ etkin: true, kalicilar });
    let bozuk = true;
    const teslimler: Teslimat[] = [];
    const { y } = kur({
      satinAlma: sa,
      teslimEt: (t) => {
        if (bozuk) throw new Error('kayıt yazılamadı');
        teslimler.push(t);
      },
    });
    const id = sa.bekleyeniTamamla('ipucu-orta');
    expect(await y.bekleyenleriIsle()).toBe(0);
    expect(sa.onaylananlar).not.toContain(id);
    bozuk = false;
    expect(await y.bekleyenleriIsle()).toBe(1);
    expect(await y.bekleyenleriIsle()).toBe(0);
    expect(teslimler.length).toBe(1);
    expect(sa.onaylananlar).toContain(id);
  });

  it('ürün listesi katalog içeriğini, fiyat metnini ve sahipliği verir', async () => {
    const { y } = kur();
    await y.satinAl('reklamsiz');
    const l = await y.urunler();
    expect(l.map((u) => u.id)).toEqual(katalog.map((u) => u.id));
    expect(l.find((u) => u.id === 'reklamsiz')).toMatchObject({ sahip: true, fiyatMetni: null });
    expect(l.find((u) => u.id === 'ipucu-kucuk')).toMatchObject({ sahip: false });
  });
});

describe('uygunsuz reklamı bildir (Apple 2.5.18)', () => {
  it('son reklam yoksa bildirilmez; varsa sağlayıcıya gider', async () => {
    const e = elleReklam(() => ({ durum: 'tamamlandi', islemKimligi: 'rk' }));
    const { y } = kur({ reklam: e.s });
    expect(y.bildirmeYolu()).toBe('oyunIci');
    expect(await y.reklamBildir('uygunsuz')).toBe(false);
    await y.odulluIzle(iste('ipucu'));
    expect(y.sonReklam()).toEqual({ tur: 'odullu', reklamKimligi: 'rk' });
    expect(await y.reklamBildir('yasaUygunDegil')).toBe(true);
    expect(e.kayit.bildirimler).toEqual([{ tur: 'odullu', reklamKimligi: 'rk', neden: 'yasaUygunDegil' }]);
  });
});

describe('sahte reklam sağlayıcısı', () => {
  function gorunum() {
    const acilanlar: Array<{ tur: string; sureMs: number; kapat: () => void; kapandi: boolean }> = [];
    const g: SahteReklamGorunumu = {
      ac({ tur, sureMs, kapaninca }) {
        const a = { tur, sureMs, kapat: kapaninca, kapandi: false };
        acilanlar.push(a);
        return {
          kapat() {
            a.kapandi = true;
          },
        };
      },
    };
    return { g, acilanlar };
  }

  it('süre 2–3 sn; süre dolunca tamamlandı ve pencere kapanır', async () => {
    expect(SAHTE_REKLAM_MS).toBeGreaterThanOrEqual(2000);
    expect(SAHTE_REKLAM_MS).toBeLessThanOrEqual(3000);
    const s = sahteSaat();
    const { g, acilanlar } = gorunum();
    const r = sahteReklamSaglayici({ gorunum: g, zamanlayici: s.z, kimlikUret: () => 'id1' });
    const p = r.odulluGoster({ kullanim: 'ipucu' });
    expect(acilanlar[0]).toMatchObject({ tur: 'odullu', sureMs: SAHTE_REKLAM_MS });
    s.ilerle(SAHTE_REKLAM_MS - 1);
    expect(acilanlar[0]!.kapandi).toBe(false);
    s.ilerle(1);
    expect(await p).toEqual({ durum: 'tamamlandi', islemKimligi: 'id1' });
    expect(acilanlar[0]!.kapandi).toBe(true);
  });

  it('oyuncu baştan kapatabilir: ödüllü yarıda, zamanlayıcı iptal', async () => {
    const s = sahteSaat();
    const { g, acilanlar } = gorunum();
    const r = sahteReklamSaglayici({ gorunum: g, zamanlayici: s.z });
    const p = r.odulluGoster({ kullanim: 'kalp' });
    acilanlar[0]!.kapat();
    expect(await p).toEqual({ durum: 'yarida' });
    expect(s.bekleyen()).toBe(0);
  });

  it('geçiş reklamı kapatılınca da gösterildi sayılır', async () => {
    const s = sahteSaat();
    const { g, acilanlar } = gorunum();
    const r = sahteReklamSaglayici({ gorunum: g, zamanlayici: s.z });
    const p = r.gecisGoster();
    acilanlar[0]!.kapat();
    expect(await p).toEqual({ durum: 'gosterildi' });
  });

  it('yöneticiyle uçtan uca: tamamlanınca ödül, kapatınca ödülsüz', async () => {
    const s = sahteSaat();
    const { g, acilanlar } = gorunum();
    const reklam = sahteReklamSaglayici({ gorunum: g, zamanlayici: s.z });
    const { y, oduller } = kur({ reklam, saat: s });
    const a = y.odulluIzle(iste('ipucu'));
    await Promise.resolve();
    acilanlar[0]!.kapat();
    expect((await a).durum).toBe('yarida');
    const b = y.odulluIzle(iste('ipucu'));
    await Promise.resolve();
    s.ilerle(SAHTE_REKLAM_MS);
    expect((await b).durum).toBe('odul');
    expect(oduller.length).toBe(1);
    expect(await y.reklamBildir('uygunsuz')).toBe(true);
    expect(reklam.bildirimler.length).toBe(1);
  });
});
