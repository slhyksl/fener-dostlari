// Arayüz ↔ gelir köprüsü (Ajan 17): ödülü yalnızca düğmenin bıraktığı iş verir, tam bir kez;
// geçiş reklamı yalnızca bitiş sonrasında ve politikaya göre; teslim kozmetiği eşgüçlü ekler.
import { describe, expect, it } from 'vitest';
import { reklamAyariOlustur, urunKatalogu } from '../../../oyun/src/gelir/ayar.ts';
import { sahteSatinAlma } from '../../../oyun/src/gelir/sahteSatinAlma.ts';
import type { OdulluReklamSonucu } from '../../../oyun/src/gelir/tipler.ts';
import { gelirYoneticisiOlustur } from '../../../oyun/src/gelir/yonetici.ts';
import { kayitGelirDeposu, yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import {
  cozulenSeviyeSayisi,
  GelirKoprusu,
  odulluSonucAnahtari,
  teslimUygula,
} from '../../../oyun/src/arayuz/gelirKoprusu.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';
import { elleReklam, sahteSaat } from '../gelir/yardimci.ts';

const katalog = urunKatalogu();

function kur(odullu?: () => OdulluReklamSonucu, satinAlmaEtkin = false) {
  const saat = sahteSaat();
  const reklam = elleReklam(odullu);
  const kopru = new GelirKoprusu();
  const y = gelirYoneticisiOlustur({
    reklam: reklam.s,
    satinAlma: sahteSatinAlma({ etkin: satinAlmaEtkin, kalicilar: katalog.filter((u) => u.kalici).map((u) => u.id) }),
    ayar: reklamAyariOlustur(null),
    katalog,
    depo: null,
    saat: saat.saat,
    odulVer: kopru.odulVer,
    teslimEt: () => undefined,
  });
  kopru.bagla(y);
  return { kopru, y, saat, reklam };
}

describe('ödüllü reklam köprüsü', () => {
  it('tamamlanan reklam düğmenin işini bir kez çalıştırır ve hakkı düşürür', async () => {
    const { kopru } = kur();
    const once = kopru.kalan('kalp');
    expect(once).toBeGreaterThan(0);
    let verilen = 0;
    const d = await kopru.izle('kalp', () => {
      verilen++;
      return true;
    });
    expect(d).toBe('odul');
    expect(verilen).toBe(1);
    expect(kopru.kalan('kalp')).toBe(once - 1);
  });

  it('yarıda kapatılan reklam ödül vermez, ceza yok, metin de yok', async () => {
    const { kopru } = kur(() => ({ durum: 'yarida' }));
    let verilen = 0;
    const d = await kopru.izle('ipucu', () => {
      verilen++;
      return true;
    });
    expect(d).toBe('yarida');
    expect(verilen).toBe(0);
    expect(odulluSonucAnahtari(d)).toBeNull();
  });

  it('ödül uygulanamazsa (ör. seri kurtarılamadı) sayılmaz', async () => {
    const { kopru, y } = kur();
    const d = await kopru.izle('seriKurtarma', () => false);
    expect(d).toBe('hata');
    expect(y.durum().gunluk.odullu).toBe(0);
    expect(odulluSonucAnahtari(d)).toBe('gelir.videoYok');
  });

  it('düğmesiz gelen ödül reddedilir (yalnızca oyuncu isteyince)', () => {
    const { kopru } = kur();
    expect(() => kopru.odulVer('kalp', 'x')).toThrow();
  });

  it('gelir bağlı değilse düğme yok ve reklam açılmaz', async () => {
    const k = new GelirKoprusu();
    expect(k.kalan('ipucu')).toBe(0);
    expect(await k.izle('ipucu', () => true)).toBe('reklamYok');
    expect(await k.bitisSonrasi(100)).toBe(false);
    expect(k.satinAlmaGorunur()).toBe(false);
  });

  it('satın alma kapalıyken (üretim web) geri yükleme düğmesi gizli; bildirme oyun içinde', () => {
    expect(kur(undefined, false).kopru.satinAlmaGorunur()).toBe(false);
    expect(kur(undefined, true).kopru.satinAlmaGorunur()).toBe(true);
    expect(kur().kopru.bildirmeOyunIci()).toBe(true);
  });
});

describe('seviye bitişi politika sırası', () => {
  it('ilk oturumda ve ilk 15 seviyede geçiş reklamı yok; sonra 3 seviye arayla', async () => {
    const { kopru, y, reklam, saat } = kur();
    y.oturumBasladi();
    for (let n = 1; n <= 20; n++) {
      kopru.seviyeBitti();
      expect(await kopru.bitisSonrasi(n)).toBe(false); // ilk oturum
    }
    y.oturumBasladi(); // ikinci açılış
    kopru.seviyeBitti();
    expect(await kopru.bitisSonrasi(15)).toBe(false); // ilk 15 seviye
    kopru.seviyeBitti();
    expect(await kopru.bitisSonrasi(16)).toBe(true);
    expect(reklam.kayit.gecis).toBe(1);
    saat.ilerle(10 * 60_000);
    kopru.seviyeBitti();
    expect(await kopru.bitisSonrasi(17)).toBe(false); // en az 3 seviye
    kopru.seviyeBitti();
    kopru.seviyeBitti();
    expect(await kopru.bitisSonrasi(19)).toBe(true);
  });

  it('geçiş reklamı kipi parametre: günlük bulmaca ve etkinlikte gösterilmez, yolculukta gösterilir', async () => {
    const { kopru, y, reklam } = kur();
    y.oturumBasladi();
    y.oturumBasladi(); // ikinci oturum
    for (let n = 0; n < 3; n++) kopru.seviyeBitti();
    expect(await kopru.bitisSonrasi(20, 'gunluk')).toBe(false);
    expect(await kopru.bitisSonrasi(20, 'etkinlik')).toBe(false);
    expect(reklam.kayit.gecis).toBe(0);
    expect(await kopru.bitisSonrasi(20)).toBe(true); // varsayılan yolculuk
    expect(reklam.kayit.gecis).toBe(1);
  });

  it('çözülen seviye sayısı yalnızca çözülmüşleri sayar', () => {
    const k = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    k.ilerleme['d1-001'] = { yildiz: 3, cozuldu: true, deneme: 1 };
    k.ilerleme['d1-002'] = { yildiz: 0, cozuldu: false, deneme: 2 };
    k.ilerleme['d1-003'] = { yildiz: 1, cozuldu: true, deneme: 1 };
    expect(cozulenSeviyeSayisi(k)).toBe(2);
  });
});

describe('satın alma teslimi ve kayıt deposu', () => {
  it('ipucu eklenir, kozmetik eşgüçlü (geri yükleme aynı kimliği yeniden gönderir)', () => {
    const k = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    const ipucu = k.ekonomi.ipucu;
    const tes = { urunId: 'tema', islemKimligi: 'i1', ipucu: 5, kozmetik: ['tema.gece'], gecisReklamiKapali: false, geriYukleme: false };
    teslimUygula(k, tes);
    teslimUygula(k, { ...tes, ipucu: 0, geriYukleme: true });
    expect(k.ekonomi.ipucu).toBe(ipucu + 5);
    expect(k.kozmetik.sahip).toEqual(['tema.gece']);
  });

  it('gelir durumu kaydın gelir alanına yazılır (kayitGelirDeposu)', async () => {
    let kayit: Kayit = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    const yonetici = {
      get kayit() {
        return kayit;
      },
      degistir(f: (k: Kayit) => void) {
        f(kayit);
        kayit = { ...kayit };
      },
      hemenYaz: async () => undefined,
    };
    const kopru = new GelirKoprusu();
    const y = gelirYoneticisiOlustur({
      reklam: elleReklam().s,
      satinAlma: sahteSatinAlma({ etkin: false, kalicilar: [] }),
      ayar: reklamAyariOlustur(null),
      katalog,
      depo: kayitGelirDeposu(yonetici),
      odulVer: kopru.odulVer,
      teslimEt: () => undefined,
    });
    kopru.bagla(y);
    y.oturumBasladi();
    expect(await kopru.izle('ipucu', () => true)).toBe('odul');
    expect(kayit.gelir.oturumSayisi).toBe(1);
    expect(kayit.gelir.gunluk.odullu).toBe(1);
  });
});

describe('gelir ve kalkan metinleri', () => {
  const anahtarlar = [
    'oyun.kalkanKarsiladi',
    'oyun.kalkanHazir',
    'odullu.ipucu',
    'odullu.kalp',
    'odullu.seri',
    'odullu.kalan',
    'gelir.test.baslik',
    'gelir.test.odullu',
    'gelir.test.gecis',
    'gelir.videoYok',
    'gelir.geriYukle',
    'gelir.geriYuklendi',
    'gelir.geriYukleYok',
    'gelir.bildir',
    'gelir.bildirMetin',
    'gelir.bildirReklamYok',
    'gelir.neden.uygunsuz',
    'gelir.neden.yasaUygunDegil',
    'gelir.neden.yaniltici',
    'gelir.neden.diger',
    'gelir.bildirildi',
    'gelir.satin.hata',
  ];
  it('tr ve en dosyalarında var', () => {
    for (const dil of ['tr', 'en'] as const) for (const a of anahtarlar) expect(sozluk(dil)[a], `${dil}:${a}`).toBeDefined();
  });
  it('reklam düğmeleri açıkça reklam olduğunu söyler', () => {
    for (const a of ['odullu.ipucu', 'odullu.kalp', 'odullu.seri']) {
      expect(String(sozluk('tr')[a])).toMatch(/^Reklam izle/);
      expect(String(sozluk('en')[a])).toMatch(/^Watch an ad/);
    }
  });
});
