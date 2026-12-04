import { describe, it, expect } from 'vitest';
import { acilisSeviyesi, baslangicSeviyesi, kayittanIlerleme, seviyeAcikMi, bosIlerleme } from '../../../oyun/src/arayuz/ilerleme.ts';
import { cssKarsiligi } from '../../../oyun/src/arayuz/ayarlar.ts';
import { ipucuHucresi } from '../../../oyun/src/arayuz/ipucu.ts';
import { OyunKaydi, iceAktarmaHataAnahtari, type KayitSahibi } from '../../../oyun/src/arayuz/kayitKoprusu.ts';
import { GecisHatasi, yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import { sozluk } from '../../../oyun/src/dil/dil.ts';
import { yeniOturum } from '../../../oyun/src/oynanis/index.ts';
import dunya1 from '../../../tasarim/seviyeler/dunya-1.json';

const ID = ['d1-001', 'd1-002', 'd1-003', 'd1-004'];

describe('ilerleme', () => {
  it('ilk açılış: Dünya 1 Seviye 1', () => {
    expect(acilisSeviyesi(bosIlerleme(), ID)).toBe(0);
  });
  it('yalnızca bir önceki çözülmüş seviye açılır', () => {
    const il = { seviyeler: { 'd1-001': { yildiz: 2 as const } }, son: 'd1-001' };
    expect(seviyeAcikMi(il, ID, 0)).toBe(true);
    expect(seviyeAcikMi(il, ID, 1)).toBe(true);
    expect(seviyeAcikMi(il, ID, 2)).toBe(false);
    expect(seviyeAcikMi(il, ID, 9)).toBe(false);
    expect(baslangicSeviyesi(il, ID)).toBe(1);
  });
  it('yarıda kalmış oturum varsa o seviye açılır; hepsi çözülmüşse sonuncu', () => {
    const il = { seviyeler: { 'd1-001': { yildiz: 3 as const }, 'd1-002': { yildiz: 1 as const } }, son: 'd1-002' };
    expect(acilisSeviyesi(il, ID, 'd1-001')).toBe(0);
    expect(acilisSeviyesi(il, ID, 'd1-004')).toBe(2); // kilitli: yok sayılır
    const hepsi = { seviyeler: Object.fromEntries(ID.map((i) => [i, { yildiz: 3 as const }])), son: null };
    expect(acilisSeviyesi(hepsi, ID)).toBe(3);
  });
  it('kayıttan ilerleme: çözülenler en az 1 yıldız; çözülmemiş denemeler sayılmaz', () => {
    const k = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    k.ilerleme['d1-001'] = { yildiz: 3, cozuldu: true, deneme: 2 };
    k.ilerleme['d1-002'] = { yildiz: 0, cozuldu: false, deneme: 4 };
    k.ilerleme['d1-003'] = { yildiz: 0, cozuldu: true, deneme: 1 };
    k.sonSeviye = 'd1-002';
    const il = kayittanIlerleme(k);
    expect(il.seviyeler).toEqual({ 'd1-001': { yildiz: 3 }, 'd1-003': { yildiz: 1 } });
    expect(il.son).toBe('d1-002');
  });
});

describe('ayarların CSS karşılığı', () => {
  it('sol el düzeni ve yazı ölçeği değişkenleri', () => {
    const c = cssKarsiligi({ hareketAzalt: true, solEl: true, yaziOlcek: 9 });
    expect(c.siniflar).toEqual({ 'sol-el': true, 'hareket-azalt': true });
    expect(c.degiskenler['--el-yonu']).toBe('row-reverse');
    expect(c.degiskenler['--yazi-olcek']).toBe('1.4');
    expect(cssKarsiligi({ hareketAzalt: false, solEl: false, yaziOlcek: 1 }).degiskenler['--el-yonu']).toBe('row');
  });
});

describe('basit ipucu / öğretici hedefi', () => {
  // 2'li kütüğün iki boş komşusu var: ikisi de kesin fener.
  const hucreler = [...'.....', '.....', '2....', '0....', '.....'].join('').split('');
  const cozum = hucreler.map(() => null as string | null);
  cozum[5] = 'fener';
  cozum[11] = 'fener';
  cozum[24] = 'fener';
  it('önce mantıkla kesinleşen hücreyi seçer', () => {
    expect(ipucuHucresi({ g: 5, y: 5, hucreler, cozum, parca: () => null })).toBe(5);
  });
  it('konmuş ve verilen parçaları atlar; aydınlık hücrelerden kaçınır', () => {
    const p = (h: number) => (h === 5 ? 'fener' : null);
    expect(ipucuHucresi({ g: 5, y: 5, hucreler, cozum, parca: p })).toBe(11);
    expect(ipucuHucresi({ g: 5, y: 5, hucreler, cozum, parca: () => null, verilen: (h) => h === 5, aydinlik: new Set([11]) })).toBe(24);
  });
  it('hepsi konmuşsa -1', () => {
    expect(ipucuHucresi({ g: 5, y: 5, hucreler, cozum, parca: (h) => cozum[h] ?? null })).toBe(-1);
  });
  it('Dünya 1 Seviye 1 için öğretici hedefi çözümde bir fener', () => {
    const s = dunya1.seviyeler[0]!;
    const o = yeniOturum(s);
    const h = ipucuHucresi({ g: s.g, y: s.y, hucreler: o.seviye.hucreler, cozum: o.seviye.cozum, parca: (x) => o.parca(x) });
    expect(h).toBeGreaterThanOrEqual(0);
    expect(o.seviye.cozum[h]).not.toBeNull();
  });
});

describe('kayıt köprüsü', () => {
  function sahte() {
    const kayit: Kayit = yeniKayit(new Date('2026-12-04T00:00:00Z'));
    let yazim = 0;
    const y: KayitSahibi = { kayit, degistir: (f) => f(kayit), hemenYaz: async () => void yazim++ };
    return { k: new OyunKaydi(y), kayit, yazim: () => yazim };
  }
  it('çözülen seviye hemen yazılır, en iyi yıldız korunur, süren oturum temizlenir', async () => {
    const s = sahte();
    s.k.seviyeAcildi('d1-001');
    const o = yeniOturum(dunya1.seviyeler[0]!);
    s.k.surenOturumKaydet('d1-001', o.anlikGoruntu());
    expect(s.k.surenOturum()?.seviyeId).toBe('d1-001');
    await s.k.seviyeCozuldu('d1-001', 3);
    await s.k.seviyeCozuldu('d1-001', 1);
    expect(s.kayit.ilerleme['d1-001']).toMatchObject({ yildiz: 3, cozuldu: true, deneme: 1 });
    expect(s.k.surenOturum()).toBeNull();
    expect(s.yazim()).toBe(2);
    expect(s.k.ilerleme().son).toBe('d1-001');
  });
  it('süren oturum anlık görüntüsü kaldığı yerden geri yüklenir', () => {
    const s = sahte();
    const v = dunya1.seviyeler[0]!;
    const o = yeniOturum(v);
    const h = [...v.cozum].findIndex((c) => c !== '.');
    o.dokun(h);
    s.k.surenOturumKaydet(v.id, o.anlikGoruntu());
    const yeni = yeniOturum(v);
    yeni.geriYukle(JSON.parse(JSON.stringify(s.k.surenOturum()!.anlik)));
    expect(yeni.parca(h)).toBe('fener');
  });
  it('ayar değişikliği kayda gider', () => {
    const s = sahte();
    s.k.ayarDegistir({ hareketAzalt: true });
    expect(s.kayit.ayarlar.hareketAzalt).toBe(true);
    expect(s.k.ayarlar().hareketAzalt).toBe(true);
  });
  it('ses/müzik anahtarı: kapalı 0, açılınca önceki düzey ya da varsayılan', () => {
    const s = sahte();
    s.kayit.ayarlar.ses = 0.5;
    s.k.sesAnahtari('ses', false);
    expect(s.k.sesAyarlari().ses).toBe(0);
    s.k.sesAnahtari('ses', true);
    expect(s.k.sesAyarlari().ses).toBe(yeniKayit().ayarlar.ses);
    s.k.sesAnahtari('muzik', true);
    expect(s.k.sesAyarlari().muzik).toBe(s.kayit.ayarlar.muzik);
    expect(s.k.sesAyarlari().muzik).toBeGreaterThan(0);
  });
  it('içe aktarma hataları dil anahtarlarına eşlenir ve anahtarlar iki dilde var', () => {
    for (const kod of ['bicim', 'surum', 'dogrulama'] as const) {
      const a = iceAktarmaHataAnahtari(new GecisHatasi(kod, 'x'));
      expect(a).toBe(`kayit.hata.${kod}`);
      expect(sozluk('tr')[a]).toBeTruthy();
      expect(sozluk('en')[a]).toBeTruthy();
    }
    expect(iceAktarmaHataAnahtari(new Error('x'))).toBe('kayit.hata.genel');
    expect(sozluk('tr')['kayit.kurtarildi']).toBeTruthy();
  });
});
