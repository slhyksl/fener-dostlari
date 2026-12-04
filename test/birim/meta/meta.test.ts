import { describe, it, expect } from 'vitest';
import { yeniKayit, type Kayit } from '../../../oyun/src/kayit/index.ts';
import {
  ALBUM,
  AILELER,
  DUNYA_SAYISI,
  DUNYA_SEVIYE,
  EKONOMI,
  Meta,
  albumGuncelle,
  dunyaAcikMi,
  dunyaYildizi,
  festivalDostuVer,
  gunNo,
  ipucuOde,
  kademeHesapla,
  kapiDurumu,
  kosulDurumu,
  kurtarmaTeklifi,
  seciliDost,
  seriIlerlet,
  seriKaybet,
  seriKurtar,
  seviyeAcikMi,
  seviyeKazanci,
  seviyeKimligi,
  siradakiSeviye,
  toplamYildiz,
  yardimEliUygunMu,
} from '../../../oyun/src/meta/index.ts';
import ekonomiJson from '../../../tasarim/ekonomi/ekonomi.json';
import dostlarJson from '../../../tasarim/dostlar.json';
import egri from '../../../tasarim/egri/egri.json';

const T0 = new Date('2026-12-04T10:00:00');
const GUN = gunNo(T0);

function kayit(): Kayit {
  return yeniKayit(T0);
}

/** Dünya d'nin 1..n seviyelerini y yıldızla çözülmüş yapar. */
function coz(k: Kayit, d: number, n: number, y = 1): void {
  for (let no = 1; no <= n; no++) k.ilerleme[seviyeKimligi(d, no)] = { yildiz: y, cozuldu: true, deneme: 1 };
}

/** Testte KayitYoneticisi yerine: degistir hemen uygular. */
function sahip(k: Kayit) {
  return { kayit: k, degistir: (f: (x: Kayit) => void) => f(k) };
}

describe('veri kaynakları', () => {
  it('dünya başına seviye ve dünya sayısı egri.json ile aynı', () => {
    expect(egri.dunyalar.length).toBe(DUNYA_SAYISI);
    for (const d of egri.dunyalar) expect((d as unknown as { seviyeler: unknown[] }).seviyeler.length).toBe(DUNYA_SEVIYE);
  });
  it('ekonomi değerleri ekonomi.json’dan geliyor (kopya değil)', () => {
    expect(EKONOMI).toBe(ekonomiJson);
  });
  it('albüm 8 aile × 8 dost, dostlar.json sırasıyla', () => {
    expect(AILELER).toEqual(['bocek', 'gol', 'kus', 'magara', 'kar', 'otlak', 'kemirgen', 'kutup']);
    expect(ALBUM.map((d) => d.id)).toEqual(dostlarJson.dostlar.map((d) => d.id));
    expect(ALBUM.length).toBe(64);
  });
});

describe('ilerleme: sıralı açılma', () => {
  it('ilk açılışta yalnızca D1-1 açık', () => {
    const k = kayit();
    expect(seviyeAcikMi(k, 1, 1)).toBe(true);
    expect(seviyeAcikMi(k, 1, 2)).toBe(false);
    expect(seviyeAcikMi(k, 2, 1)).toBe(false);
    expect(siradakiSeviye(k, () => 75)).toEqual({ dunya: 1, no: 1 });
  });
  it('bir önceki çözülünce sonraki açılır; atlanamaz', () => {
    const k = kayit();
    coz(k, 1, 3);
    expect(seviyeAcikMi(k, 1, 4)).toBe(true);
    expect(seviyeAcikMi(k, 1, 5)).toBe(false);
    expect(siradakiSeviye(k, () => 75)).toEqual({ dunya: 1, no: 4 });
  });
  it('pakette olmayan seviye sıradaki sayılmaz: son çözülebilir seviye döner', () => {
    const k = kayit();
    coz(k, 1, 30);
    expect(siradakiSeviye(k, (d) => (d === 1 ? 30 : 0))).toEqual({ dunya: 1, no: 30 });
  });
  it('yıldız toplamları dünya ve toplam olarak', () => {
    const k = kayit();
    coz(k, 1, 10, 3);
    coz(k, 2, 4, 2);
    k.ilerleme['gunluk-x'] = { yildiz: 3, cozuldu: true, deneme: 1 };
    k.ilerleme['d1-011'] = { yildiz: 0, cozuldu: false, deneme: 3 };
    expect(dunyaYildizi(k, 1)).toBe(30);
    expect(dunyaYildizi(k, 2)).toBe(8);
    expect(toplamYildiz(k)).toBe(38);
  });
});

describe('dünya kapısı', () => {
  it('önceki dünyanın 75. seviyesi + (k−1)×70 yıldız', () => {
    const k = kayit();
    coz(k, 1, 74, 1);
    expect(dunyaAcikMi(k, 2)).toBe(false);
    k.ilerleme[seviyeKimligi(1, 75)] = { yildiz: 1, cozuldu: true, deneme: 1 };
    const kapi = kapiDurumu(k, 2);
    expect(kapi.gereken).toBe(EKONOMI.yildiz.dunyaKapisi.kapiBasina);
    expect(kapi.oncekiBitti).toBe(true);
    expect(kapi.acik).toBe(true);
    expect(seviyeAcikMi(k, 2, 1)).toBe(true);
  });
  it('hiç tıkamaz: her dünya en kötü 1 yıldızla bitse bile bütün kapılar açılır', () => {
    const k = kayit();
    for (let d = 1; d <= DUNYA_SAYISI; d++) {
      expect(dunyaAcikMi(k, d)).toBe(true);
      coz(k, d, DUNYA_SEVIYE, 1);
    }
  });
  it('kapı yıldızla durur: yıldız eksikse (ör. elle silinmiş kayıt) açılmaz', () => {
    const k = kayit();
    k.ilerleme[seviyeKimligi(1, 75)] = { yildiz: 1, cozuldu: true, deneme: 1 };
    expect(kapiDurumu(k, 2)).toMatchObject({ oncekiBitti: true, acik: false, yildiz: 1 });
  });
});

describe('ekonomi: seviye kazancı', () => {
  it('ilk çözüm: yıldız tablosu + dünya eki', () => {
    expect(seviyeKazanci({ dunya: 1, onceki: 0, yeni: 1 })).toBe(3);
    expect(seviyeKazanci({ dunya: 1, onceki: 0, yeni: 3 })).toBe(5);
    expect(seviyeKazanci({ dunya: 8, onceki: 0, yeni: 3 })).toBe(8);
  });
  it('tekrar: yalnızca yıldız farkı; artış yoksa seviyeTekrar', () => {
    expect(seviyeKazanci({ dunya: 5, onceki: 1, yeni: 3 })).toBe(2);
    expect(seviyeKazanci({ dunya: 5, onceki: 3, yeni: 2 })).toBe(EKONOMI.kazanc.seviyeTekrar);
  });
  it('seri çarpanı yukarı yuvarlanır', () => {
    expect(seviyeKazanci({ dunya: 1, onceki: 0, yeni: 1, carpan: 1.1 })).toBe(4);
    expect(seviyeKazanci({ dunya: 1, onceki: 0, yeni: 3, carpan: 1.2 })).toBe(6);
  });
  it('akış: başlangıç 50 → ipucu stoktan → ışıkla → kalp', () => {
    const k = kayit();
    const m = new Meta(sahip(k), () => T0);
    expect(m.isik).toBe(50);
    const s = m.seviyeBitti({ id: 'd1-001', yildiz: 3, kalpAlindi: false });
    expect(s.isikSeviye).toBe(5);
    expect(s.album.yeniDostlar).toEqual(['bocek-1']);
    expect(s.isik).toBe(5 + EKONOMI.kazanc.album.yeniDost);
    expect(m.isik).toBe(65);
    // tekrar, aynı yıldız
    expect(m.seviyeBitti({ id: 'd1-001', yildiz: 3, kalpAlindi: false }).isikSeviye).toBe(1);
    expect(m.ipucuOde({ bedavaHak: false, isikla: false })).toBe('stok');
    expect(m.ipucuStok).toBe(2);
    k.ekonomi.ipucu = 0;
    expect(m.ipucuOde({ bedavaHak: false, isikla: false })).toBeNull();
    expect(m.ipucuOde({ bedavaHak: false, isikla: true })).toBe('isik');
    expect(m.isik).toBe(66 - 20);
    expect(m.kalpAl()).toBe(true);
    expect(m.isik).toBe(16);
    expect(m.kalpAl()).toBe(false);
    expect(m.isik).toBe(16);
  });
  it('dünya bitişi: 75. seviyenin ilk çözümünde 100 ışık, bir kez', () => {
    const k = kayit();
    coz(k, 1, 74, 3);
    const m = new Meta(sahip(k), () => T0);
    const s = m.seviyeBitti({ id: 'd1-075', yildiz: 2, kalpAlindi: false });
    expect(s.dunyaBitti).toBe(true);
    expect(s.isikDunya).toBe(EKONOMI.kazanc.dunyaBitis);
    expect(m.seviyeBitti({ id: 'd1-075', yildiz: 3, kalpAlindi: false }).isikDunya).toBe(0);
  });
});

describe('Kusursuz Seri', () => {
  it('kademe eşikleri 3/7/12/20/30', () => {
    expect([0, 2, 3, 6, 7, 12, 19, 20, 29, 30, 99].map(kademeHesapla)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('kalpleri bitirmeden geçilen seviye büyütür; kalp alınarak sürdürülen büyütmez ama bozmaz', () => {
    const k = kayit();
    seriIlerlet(k, false);
    seriIlerlet(k, false);
    const d = seriIlerlet(k, false);
    expect(d).toMatchObject({ sayac: 3, kademe: 1, oncekiKademe: 0, buyudu: true });
    const d2 = seriIlerlet(k, true);
    expect(d2).toMatchObject({ sayac: 3, kademe: 1, buyudu: false });
  });
  it('kayıpta sıfırlanır; ışıkla kurtarma 15 × kademe, günde en fazla 3', () => {
    const k = kayit();
    k.seriler.kusursuz = { sayac: 12, kademe: 3, kayip: 0 };
    k.ekonomi.isik = 1000;
    expect(kurtarmaTeklifi(k, GUN)).toBeNull(); // kaybetmeden teklif yok
    expect(seriKaybet(k)).toEqual({ kayipSayac: 12, kayipKademe: 3 });
    expect(k.seriler.kusursuz).toEqual({ sayac: 0, kademe: 0, kayip: 12 });
    const t = kurtarmaTeklifi(k, GUN)!;
    expect(t.fiyat).toBe(EKONOMI.harcama.seriKurtarma.kademeBasina * 3);
    expect(seriKurtar(k, GUN, 'isik')).toBe(true);
    expect(k.ekonomi.isik).toBe(1000 - 45);
    expect(k.seriler.kusursuz).toEqual({ sayac: 12, kademe: 3, kayip: 0 });
    for (let i = 0; i < 2; i++) {
      seriKaybet(k);
      expect(seriKurtar(k, GUN, 'reklam')).toBe(true);
    }
    seriKaybet(k);
    expect(kurtarmaTeklifi(k, GUN)).toBeNull(); // günde 3
    expect(kurtarmaTeklifi(k, GUN + 1)).not.toBeNull(); // ertesi gün yeniden
  });
  it('kademe 0 iken kurtarma önerilmez; ışık yetmezse kurtarılmaz', () => {
    const k = kayit();
    k.seriler.kusursuz = { sayac: 2, kademe: 0, kayip: 0 };
    seriKaybet(k);
    expect(kurtarmaTeklifi(k, GUN)).toBeNull();
    k.seriler.kusursuz = { sayac: 30, kademe: 5, kayip: 0 };
    seriKaybet(k);
    k.ekonomi.isik = 10;
    expect(seriKurtar(k, GUN, 'isik')).toBe(false);
    expect(k.ekonomi.isik).toBe(10);
  });
  it('kaybedilen seri, yeni bir seviye bitince artık kurtarılamaz', () => {
    const k = kayit();
    k.seriler.kusursuz = { sayac: 7, kademe: 2, kayip: 0 };
    seriKaybet(k);
    seriIlerlet(k, false);
    expect(kurtarmaTeklifi(k, GUN)).toBeNull();
    expect(k.seriler.kusursuz.kayip).toBe(0);
  });
  it('seri çarpanı seviye kazancına uygulanır (Meta)', () => {
    const k = kayit();
    k.seriler.kusursuz = { sayac: 30, kademe: 5, kayip: 0 };
    const m = new Meta(sahip(k), () => T0);
    expect(m.avantajlar()).toMatchObject({ kalkan: true, bedavaIpucu: true, isikCarpani: 1.3 });
    expect(m.seviyeBitti({ id: 'd1-001', yildiz: 3, kalpAlindi: false }).isikSeviye).toBe(Math.ceil(5 * 1.3));
  });
});

describe('yardım eli', () => {
  it('stok 0 ve ışık < ipucu fiyatı iken günde 1 bedava ipucu', () => {
    const k = kayit();
    k.ekonomi.ipucu = 0;
    k.ekonomi.isik = 19;
    expect(yardimEliUygunMu(k, GUN)).toBe(true);
    expect(ipucuOde(k, GUN, { bedavaHak: false, isikla: true })).toBe('yardimEli');
    expect(k.ekonomi.isik).toBe(19);
    expect(yardimEliUygunMu(k, GUN)).toBe(false);
    expect(ipucuOde(k, GUN, { bedavaHak: false, isikla: true })).toBeNull();
    expect(yardimEliUygunMu(k, GUN + 1)).toBe(true);
  });
  it('ışığı ya da stoğu olana verilmez', () => {
    const k = kayit();
    k.ekonomi.ipucu = 0;
    k.ekonomi.isik = 20;
    expect(yardimEliUygunMu(k, GUN)).toBe(false);
    k.ekonomi.isik = 0;
    k.ekonomi.ipucu = 1;
    expect(yardimEliUygunMu(k, GUN)).toBe(false);
  });
  it('seviye başı bedava ipucu stoğa dokunmaz', () => {
    const k = kayit();
    expect(ipucuOde(k, GUN, { bedavaHak: true, isikla: false })).toBe('bedava');
    expect(k.ekonomi.ipucu).toBe(3);
  });
});

describe('albüm', () => {
  it('ilk dost dünyaya girişte; yıldız koşulları dünya yıldızıyla', () => {
    const k = kayit();
    expect(albumGuncelle(k).yeniDostlar).toEqual(['bocek-1']);
    expect(k.album.secili).toBe('bocek-1');
    coz(k, 1, 10, 3); // 30 yıldız
    const g = albumGuncelle(k);
    expect(g.yeniDostlar).toEqual(['bocek-2']);
    expect(g.isik).toBe(EKONOMI.kazanc.album.yeniDost);
    expect(albumGuncelle(k).yeniDostlar).toEqual([]); // bir kez
  });
  it('günlük bulmaca koşulu sayılır ama "yakında" işaretlidir; festival dostu kendiliğinden açılmaz', () => {
    const k = kayit();
    const d4 = ALBUM.find((d) => d.id === 'bocek-4')!;
    expect(kosulDurumu(k, d4)).toEqual({ tamam: false, mevcut: 0, gerekli: 3, yakinda: true });
    k.gunluk['2026-12-01'] = { kolay: { sureMs: 1, hata: 0 }, orta: { sureMs: 1, hata: 0 } };
    k.gunluk['2026-12-02'] = { kolay: { sureMs: 1, hata: 0 } };
    expect(kosulDurumu(k, d4).tamam).toBe(true);
    coz(k, 1, 75, 3);
    albumGuncelle(k);
    expect(k.album.acilan).toContain('bocek-4');
    expect(k.album.acilan).not.toContain('bocek-6');
  });
  it('festival adımı sıradaki festival dostunu verir; hepsi açıksa yedek ışık', () => {
    const k = kayit();
    expect(festivalDostuVer(k).dost).toBe('bocek-6');
    expect(festivalDostuVer(k).dost).toBe('gol-6');
    for (const d of ALBUM) if (d.acilma.tur === 'festival' && !k.album.acilan.includes(d.id)) k.album.acilan.push(d.id);
    const isik = k.ekonomi.isik;
    const r = festivalDostuVer(k);
    expect(r.dost).toBeNull();
    expect(k.ekonomi.isik - isik).toBe(60);
  });
  it('sayfa tamamlama ve bütün albüm ödülü bir kez', () => {
    const k = kayit();
    coz(k, 1, 75, 3); // 225 yıldız
    k.album.acilan.push('bocek-6');
    for (let i = 0; i < 3; i++) k.gunluk[`2026-11-0${i + 1}`] = { kolay: { sureMs: 1, hata: 0 } };
    const g = albumGuncelle(k);
    expect(g.tamamSayfalar).toEqual(['bocek']);
    const o = EKONOMI.kazanc.album;
    expect(g.isik).toBe(g.yeniDostlar.length * o.yeniDost + o.sayfaTamam);
    expect(albumGuncelle(k).tamamSayfalar).toEqual([]);
    // bütün albüm
    k.album.acilan = ALBUM.map((d) => d.id).filter((id) => id !== 'kutup-6');
    const son = festivalDostuVer(k);
    expect(son.tumAlbum).toBe(true);
    expect(son.tamamSayfalar).toEqual(['kutup']);
    expect(son.isik).toBe(o.yeniDost + o.sayfaTamam + o.tumAlbum);
  });
  it('seçili dost: yalnızca açılmış dost seçilir; varsayılan Işıltı', () => {
    const k = kayit();
    const m = new Meta(sahip(k), () => T0);
    expect(m.seciliDost()).toBe('bocek-1');
    expect(m.dostSec('gol-1')).toBe(false);
    m.albumGuncelle();
    coz(k, 1, 10, 3);
    m.albumGuncelle();
    expect(m.dostSec('bocek-2')).toBe(true);
    expect(seciliDost(k)).toBe('bocek-2');
    k.album.secili = 'kutup-8'; // bozuk kayıt: açılmamış seçili
    expect(seciliDost(k)).toBe('bocek-1');
  });
});

describe('para avantaj sağlamaz', () => {
  it('ışık ve ipucu miktarı açılma, kapı, albüm ve yıldızı değiştirmez', () => {
    const yoksul = kayit();
    const zengin = kayit();
    zengin.ekonomi.isik = 1_000_000;
    zengin.ekonomi.ipucu = 999;
    yoksul.ekonomi.isik = 0;
    yoksul.ekonomi.ipucu = 0;
    for (const k of [yoksul, zengin]) {
      coz(k, 1, 75, 2);
      coz(k, 2, 20, 1);
    }
    for (let d = 1; d <= DUNYA_SAYISI; d++) {
      expect(dunyaAcikMi(zengin, d)).toBe(dunyaAcikMi(yoksul, d));
      for (const no of [1, 2, 20, 21, 22, 75]) expect(seviyeAcikMi(zengin, d, no)).toBe(seviyeAcikMi(yoksul, d, no));
    }
    expect(albumGuncelle(zengin).yeniDostlar).toEqual(albumGuncelle(yoksul).yeniDostlar);
    for (const d of ALBUM) expect(kosulDurumu(zengin, d)).toEqual(kosulDurumu(yoksul, d));
    expect(toplamYildiz(zengin)).toBe(toplamYildiz(yoksul));
  });
  it('Meta’da ışıkla dost, seviye ya da yıldız alınamaz (yalnızca ipucu, kalp, seri kurtarma; ödüller ışık/ipucu verir)', () => {
    const harcayanlar = Object.getOwnPropertyNames(Meta.prototype).sort();
    expect(harcayanlar).toEqual(
      [
        'constructor', 'kayit', 'gun', 'isik', 'ipucuStok', 'seriSayac', 'kademe', 'avantajlar', 'seviyeAcikMi',
        'seviyeBitti', 'seviyeKaybedildi', 'kurtarmaTeklifi', 'seriKurtar', 'yardimEliUygunMu', 'ipucuOde',
        'kalpAl', 'albumGuncelle', 'festivalDostuVer', 'seciliDost', 'dostSec',
        // Ödüller yalnızca ışık/ipucu verir; hiçbiri açılma, yıldız ya da dost vermez.
        'ikiKatTeklifi', 'isikIkiKat', 'gunlukHediye', 'gunlukHediyeAl', 'gunlukHediyeReklamEk', 'ipucuEkle',
      ].sort(),
    );
  });
});

describe('eski kayıt', () => {
  it('K1 ilerlemesi olan kayıtta albüm geriye dönük açılır, ödül bir kez', () => {
    const k = kayit();
    coz(k, 1, 30, 3); // 90 yıldız
    const m = new Meta(sahip(k), () => T0);
    const g = m.albumGuncelle();
    expect(g.yeniDostlar).toEqual(['bocek-1', 'bocek-2', 'bocek-3']);
    expect(m.albumGuncelle().yeniDostlar).toEqual([]);
  });
});
