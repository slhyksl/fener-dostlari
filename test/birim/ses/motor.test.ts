import { describe, expect, it } from 'vitest';
import { SesSiniri } from '../../../oyun/src/ses/sinir.ts';
import { SesMotoru } from '../../../oyun/src/ses/motor.ts';
import { MuzikCalar, type Saat } from '../../../oyun/src/ses/muzik.ts';
import { SES_ADLARI, efektCal } from '../../../oyun/src/ses/efektler.ts';
import { SahteBaglam, SahteHedef, bekle } from './sahte.ts';

describe('aynı anda ses sınırı', () => {
  it('grup sınırı dolunca yeni ses atlanır, süre bitince yer açılır', () => {
    const s = new SesSiniri({ toplam: 10, grup: { isik: 3 }, kisma: 0.5 });
    expect(s.iste('isik', 0, 0.1).izin).toBe(true);
    expect(s.iste('isik', 0.01, 0.11).izin).toBe(true);
    expect(s.iste('isik', 0.02, 0.12).izin).toBe(true);
    expect(s.iste('isik', 0.03, 0.13)).toEqual({ izin: false, kazanc: 0 });
    expect(s.etkin(0.03, 'isik')).toBe(3);
    // 0.1'de ilki biter
    expect(s.iste('isik', 0.1, 0.2).izin).toBe(true);
  });

  it('üst üste binen sesler kısılır (ses patlaması yok)', () => {
    const s = new SesSiniri({ toplam: 10, grup: {}, kisma: 0.5 });
    const k1 = s.iste('isik', 0, 1).kazanc;
    const k2 = s.iste('isik', 0, 1).kazanc;
    const k3 = s.iste('isik', 0, 1).kazanc;
    expect(k1).toBe(1);
    expect(k2).toBeLessThan(k1);
    expect(k3).toBeLessThan(k2);
    // farklı grup kısılmaz
    expect(s.iste('tik', 0, 1).kazanc).toBe(1);
  });

  it('toplam sınır bütün grupları kapsar', () => {
    const s = new SesSiniri({ toplam: 2, grup: {}, kisma: 0 });
    expect(s.iste('a', 0, 1).izin).toBe(true);
    expect(s.iste('b', 0, 1).izin).toBe(true);
    expect(s.iste('c', 0, 1).izin).toBe(false);
    s.sifirla();
    expect(s.etkin(0)).toBe(0);
  });

  it('35 ms aralıklı ışık akışı kesilmez; 5 ms aralıklı yağmur sınırlanır', () => {
    const s = new SesSiniri();
    let calan = 0;
    for (let i = 0; i < 20; i++) if (s.iste('isik', i * 0.035, i * 0.035 + 0.1).izin) calan++;
    expect(calan).toBe(20);
    s.sifirla();
    calan = 0;
    for (let i = 0; i < 20; i++) if (s.iste('isik', i * 0.005, i * 0.005 + 0.1).izin) calan++;
    expect(calan).toBeLessThan(10);
  });
});

function kur() {
  const ctx = new SahteBaglam();
  const pencere = new SahteHedef();
  const belge = new SahteHedef();
  let uretilen = 0;
  const motor = new SesMotoru({
    baglamUret: () => {
      uretilen++;
      return ctx as unknown as AudioContext;
    },
    hedef: pencere,
    belge,
  });
  return { ctx, pencere, belge, motor, uretilen: () => uretilen };
}

describe('ses motoru (sahte Web Audio)', () => {
  it('ilk dokunuştan önce bağlam yok; dokunuşta açılır ve kilit dinleyicileri kalkar', async () => {
    const { ctx, pencere, motor, uretilen } = kur();
    motor.kur();
    expect(uretilen()).toBe(0);
    expect(motor.baglam).toBeNull();
    expect(pencere.sayi('pointerdown')).toBe(1);
    pencere.tetikle('pointerdown');
    await bekle();
    expect(uretilen()).toBe(1);
    expect(ctx.state).toBe('running');
    expect(motor.baglam).not.toBeNull();
    expect(ctx.sayac.sikistirici).toBe(1);
    expect(pencere.sayi('pointerdown')).toBe(0);
    pencere.tetikle('keydown');
    expect(uretilen()).toBe(1);
  });

  it('sayfa gizlenince askıya alınır, görününce sürer', async () => {
    const { ctx, pencere, belge, motor } = kur();
    motor.kur();
    pencere.tetikle('touchend');
    await bekle();
    belge.visibilityState = 'hidden';
    belge.tetikle('visibilitychange');
    await bekle();
    expect(ctx.state).toBe('suspended');
    expect(motor.baglam).toBeNull();
    belge.visibilityState = 'visible';
    belge.tetikle('visibilitychange');
    await bekle();
    expect(ctx.state).toBe('running');
  });

  it('düzeyler efekt ve müzik kazancına yansır', async () => {
    const { pencere, motor } = kur();
    motor.kur();
    pencere.tetikle('pointerdown');
    await bekle();
    motor.sesDuzeyi(0.5);
    motor.muzikDuzeyi(0);
    expect(motor.efektGirisi!.gain.value).toBeCloseTo(0.25);
    expect(motor.muzikGirisi!.gain.value).toBe(0);
  });

  it('desteklenmeyen ortamda dokunuş hiçbir şey yapmaz', () => {
    const pencere = new SahteHedef();
    const motor = new SesMotoru({ baglamUret: () => null, hedef: pencere, belge: null });
    motor.kur();
    expect(() => pencere.tetikle('pointerdown')).not.toThrow();
    expect(motor.baglam).toBeNull();
    expect(pencere.sayi('pointerdown')).toBe(0);
  });
});

describe('efektler (sahte Web Audio)', () => {
  it('her ses, uç değerli seçeneklerle bile geçerli düğümler kurar', () => {
    for (const ad of SES_ADLARI) {
      for (const secenek of [{}, { adim: 0 }, { adim: 3, perde: -5 }, { adim: 40, perde: 7, guc: 2 }, { adim: -3, gecikme: 0.5 }]) {
        const ctx = new SahteBaglam();
        ctx.state = 'running';
        const hedef = ctx.createGain();
        const s = new SesSiniri();
        expect(efektCal(ctx as unknown as BaseAudioContext, hedef as unknown as AudioNode, ad, secenek, s), ad).toBe(true);
        expect(ctx.sayac.osilator + ctx.kaynaklar.length).toBeGreaterThan(0);
        for (const k of ctx.kaynaklar) {
          expect(k.baslama).not.toBeNull();
          expect(k.durma!).toBeGreaterThan(k.baslama!);
        }
      }
    }
  });

  it('ışık tıngırtısı sırayla yükselir (pentatonik)', () => {
    const perdeler: number[] = [];
    for (let adim = 0; adim < 8; adim++) {
      const ctx = new SahteBaglam();
      efektCal(ctx as unknown as BaseAudioContext, ctx.createGain() as unknown as AudioNode, 'isik', { adim }, new SesSiniri());
      const o = ctx.kaynaklar[0] as unknown as { frequency: { value: number } };
      perdeler.push(o.frequency.value);
    }
    for (let i = 1; i < perdeler.length; i++) expect(perdeler[i]!).toBeGreaterThan(perdeler[i - 1]!);
  });

  it('aynı anda çok ışık: sınır düğüm patlamasını önler', () => {
    const ctx = new SahteBaglam();
    const h = ctx.createGain() as unknown as AudioNode;
    const s = new SesSiniri();
    let calan = 0;
    for (let i = 0; i < 50; i++) if (efektCal(ctx as unknown as BaseAudioContext, h, 'isik', { adim: i }, s)) calan++;
    expect(calan).toBe(4);
  });

  it('gecikmeli ışık akışı (35 ms/kare) tamamen çalar', () => {
    const ctx = new SahteBaglam();
    const h = ctx.createGain() as unknown as AudioNode;
    const s = new SesSiniri();
    let calan = 0;
    for (let i = 0; i < 12; i++) if (efektCal(ctx as unknown as BaseAudioContext, h, 'isik', { adim: i, gecikme: i * 0.035 }, s)) calan++;
    expect(calan).toBe(12);
  });
});

function sahteSaat() {
  const isler: { ms: number; f: () => void }[] = [];
  let sonra = 0;
  const saat: Saat = {
    her(ms, f) {
      const is = { ms, f };
      isler.push(is);
      return () => {
        const i = isler.indexOf(is);
        if (i >= 0) isler.splice(i, 1);
      };
    },
    sonra() {
      sonra++;
    },
  };
  return { saat, isler, sonraSayisi: () => sonra };
}

describe('müzik çalar (sahte Web Audio)', () => {
  it('dokunuştan önce istenen müzik, kilit açılınca başlar ve ileriye bakarak planlar', async () => {
    const { ctx, pencere, motor } = kur();
    const { saat, isler } = sahteSaat();
    const calar = new MuzikCalar(motor, saat);
    motor.kur();
    calar.baslat(3);
    expect(calar.calan).toBeNull();
    expect(isler).toHaveLength(0);
    pencere.tetikle('pointerdown');
    await bekle();
    expect(calar.calan).toBe(3);
    expect(isler).toHaveLength(1);
    const once = ctx.sayac.osilator;
    // Zaman ilerledikçe yeni ölçüler planlanır; aynı anda planlama ufku sınırlıdır.
    for (let i = 0; i < 100; i++) {
      ctx.currentTime += 0.1;
      isler[0]!.f();
    }
    expect(ctx.sayac.osilator).toBeGreaterThan(once);
    // 10 sn'lik müzik ≈ 2.5 ölçü (60 vuruş/dk, 4/4): düşük düğüm sayısı
    expect(ctx.sayac.osilator).toBeLessThan(200);
  });

  it('müzik düzeyi 0 → planlayıcı durur, düğüm üretilmez; açılınca sürer', async () => {
    const { ctx, pencere, motor } = kur();
    const { saat, isler } = sahteSaat();
    const calar = new MuzikCalar(motor, saat);
    motor.kur();
    pencere.tetikle('pointerdown');
    await bekle();
    motor.muzikDuzeyi(0);
    calar.baslat(1);
    expect(calar.calan).toBeNull();
    expect(isler).toHaveLength(0);
    const sayi = ctx.sayac.osilator;
    ctx.currentTime += 5;
    expect(ctx.sayac.osilator).toBe(sayi);
    motor.muzikDuzeyi(0.6);
    expect(calar.calan).toBe(1);
    expect(isler).toHaveLength(1);
  });

  it('sayfa gizlenince zamanlayıcı durur, görününce yeniden kurulur', async () => {
    const { pencere, belge, motor } = kur();
    const { saat, isler } = sahteSaat();
    const calar = new MuzikCalar(motor, saat);
    motor.kur();
    pencere.tetikle('pointerdown');
    await bekle();
    calar.baslat(5);
    expect(isler).toHaveLength(1);
    belge.visibilityState = 'hidden';
    belge.tetikle('visibilitychange');
    expect(isler).toHaveLength(0);
    belge.visibilityState = 'visible';
    belge.tetikle('visibilitychange');
    await bekle();
    expect(isler).toHaveLength(1);
  });

  it('dünya değişince eski oturum söner, yenisi başlar; yükseliş hata atmaz; durdur', async () => {
    const { ctx, pencere, motor } = kur();
    const { saat, isler, sonraSayisi } = sahteSaat();
    const calar = new MuzikCalar(motor, saat);
    motor.kur();
    pencere.tetikle('pointerdown');
    await bekle();
    calar.baslat(1);
    calar.baslat(1); // aynı dünya: yeniden başlamaz
    expect(sonraSayisi()).toBe(0);
    calar.baslat(8);
    expect(calar.calan).toBe(8);
    expect(sonraSayisi()).toBe(1);
    expect(() => calar.yukselis()).not.toThrow();
    for (let i = 0; i < 30; i++) {
      ctx.currentTime += 0.1;
      isler[0]!.f();
    }
    calar.durdur();
    expect(calar.calan).toBeNull();
    expect(isler).toHaveLength(0);
  });

  it('8 dünyanın her biri 2 dakika hatasız planlanır', async () => {
    for (let d = 1; d <= 8; d++) {
      const { ctx, pencere, motor } = kur();
      const { saat, isler } = sahteSaat();
      const calar = new MuzikCalar(motor, saat);
      motor.kur();
      pencere.tetikle('pointerdown');
      await bekle();
      calar.baslat(d);
      for (let i = 0; i < 1200; i++) {
        ctx.currentTime += 0.1;
        isler[0]!.f();
      }
      calar.yukselis();
      expect(calar.calan).toBe(d);
    }
  });
});
