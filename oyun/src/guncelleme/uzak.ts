// Uzak içerik yükleyici (Ajan 19). Şartname 4.2.
// Sıra: ağdan çek → şemaya göre doğrula → geçerliyse "son iyi kopya" olarak sakla ve kullan
//       → bozuksa/çevrimdışıysa son iyi kopya → o da yoksa oyuna gömülü varsayılan.
// Son iyi kopya oyuncu kaydına değil, ayrı bir küçük depoya (localStorage `fd.uzak:` önekli) yazılır.
// Hiçbir fonksiyon hata atmaz.
import gomuluAyar from '../../../uzak/ayar.json';
import gomuluEtkinlikler from '../../../uzak/etkinlikler.json';
import type { Seviye } from '../../../bulmaca/model.ts';
import {
  ayarDenetle,
  ayarTemizle,
  etkinliklerDenetle,
  gunlukDenetle,
  utcGun,
  type GunlukDenetimSecenegi,
  type GunlukPaket,
  type GunlukZorluk,
  type UzakAyar,
  type UzakEtkinlikler,
} from './uzakSema.ts';

export type UzakKaynakTuru = 'ag' | 'sonIyi' | 'gomulu' | 'yok';

export interface UzakSonuc<T> {
  veri: T | null;
  kaynak: UzakKaynakTuru;
  /** Ağdan geleni neden kullanmadığımız (boşsa ağ kopyası geçerliydi ya da hiç denenmedi). */
  sorunlar: string[];
}

/** Son iyi kopyanın saklandığı küçük anahtar-değer deposu. */
export interface SonIyiDepo {
  oku(anahtar: string): string | null;
  yaz(anahtar: string, deger: string): void;
}

export interface UzakOrtam {
  /** Göreli yol (ör. `uzak/ayar.json`) için metin döndürür; ağ yoksa ya da yanıt başarısızsa hata atar. */
  cek(yol: string): Promise<string>;
  depo: SonIyiDepo | null;
}

const DEPO_ONEKI = 'fd.uzak:';

export function yerelDepo(): SonIyiDepo | null {
  try {
    const d = globalThis.localStorage;
    if (!d) return null;
    return {
      oku: (a) => {
        try {
          return d.getItem(DEPO_ONEKI + a);
        } catch {
          return null;
        }
      },
      yaz: (a, v) => {
        try {
          d.setItem(DEPO_ONEKI + a, v);
        } catch {
          // dolu ya da gizli kip: son iyi kopya saklanamaz, oyun yine çalışır
        }
      },
    };
  } catch {
    return null;
  }
}

export function tarayiciOrtami(): UzakOrtam {
  return {
    async cek(yol) {
      const g = globalThis as unknown as { fetch?: typeof fetch; location?: { href: string } };
      if (!g.fetch || !g.location) throw new Error('fetch yok');
      const y = await g.fetch(new URL(yol, g.location.href).href, { cache: 'no-cache' });
      if (!y.ok) throw new Error(`${yol}: ${y.status}`);
      return y.text();
    },
    depo: yerelDepo(),
  };
}

interface YuklemeTanimi<T> {
  yol: string;
  anahtar: string;
  denetle: (x: unknown) => string[];
  temizle?: (x: T) => T;
  gomulu: T | null;
}

/** Genel yükleyici. Testler doğrudan bunu da kullanabilir. */
export async function uzakYukle<T>(t: YuklemeTanimi<T>, ortam: UzakOrtam): Promise<UzakSonuc<T>> {
  const sorunlar: string[] = [];
  const temizle = t.temizle ?? ((x: T) => x);
  const sonIyiMetin = ortam.depo?.oku(t.anahtar) ?? null;

  let agMetni: string | null = null;
  try {
    agMetni = await ortam.cek(t.yol);
  } catch (e) {
    sorunlar.push(`ağ: ${e instanceof Error ? e.message : String(e)}`);
  }

  if (agMetni !== null) {
    if (agMetni === sonIyiMetin) {
      // Değişmemiş: saklanan kopya zaten doğrulanmıştı; ağır denetimi (seviye kanıtı) yeniden yapma.
      try {
        return { veri: temizle(JSON.parse(agMetni) as T), kaynak: 'ag', sorunlar };
      } catch {
        // olamaz ama sürdür
      }
    }
    let veri: unknown;
    try {
      veri = JSON.parse(agMetni);
    } catch (e) {
      sorunlar.push(`JSON okunamadı: ${(e as Error).message}`);
    }
    if (veri !== undefined) {
      const h = t.denetle(veri);
      if (h.length === 0) {
        ortam.depo?.yaz(t.anahtar, agMetni);
        return { veri: temizle(veri as T), kaynak: 'ag', sorunlar };
      }
      sorunlar.push(...h);
    }
  }

  if (sonIyiMetin !== null) {
    try {
      const veri = JSON.parse(sonIyiMetin) as unknown;
      // Saklanırken tam doğrulandı; burada yalnızca yapı denetimi için hafif yol yoksa yeniden denetle.
      if (t.denetle(veri).length === 0) return { veri: temizle(veri as T), kaynak: 'sonIyi', sorunlar };
      sorunlar.push('son iyi kopya artık geçersiz');
    } catch {
      sorunlar.push('son iyi kopya okunamadı');
    }
  }

  if (t.gomulu !== null) return { veri: temizle(t.gomulu), kaynak: 'gomulu', sorunlar };
  return { veri: null, kaynak: 'yok', sorunlar };
}

/** uzak/ayar.json (reklam sıklığı, özellik anahtarları). Gömülü varsayılan depodaki uzak/ayar.json'dur. */
export function ayarYukle(ortam: UzakOrtam = tarayiciOrtami()): Promise<UzakSonuc<UzakAyar>> {
  return uzakYukle<UzakAyar>(
    { yol: 'uzak/ayar.json', anahtar: 'ayar', denetle: ayarDenetle, temizle: ayarTemizle, gomulu: gomuluAyar as UzakAyar },
    ortam,
  );
}

/** uzak/etkinlikler.json (festival takvimi). */
export function etkinlikleriYukle(ortam: UzakOrtam = tarayiciOrtami()): Promise<UzakSonuc<UzakEtkinlikler>> {
  return uzakYukle<UzakEtkinlikler>(
    { yol: 'uzak/etkinlikler.json', anahtar: 'etkinlikler', denetle: etkinliklerDenetle, gomulu: gomuluEtkinlikler as UzakEtkinlikler },
    ortam,
  );
}

export interface GunlukYuklemeSecenegi extends GunlukDenetimSecenegi {
  /** Oyuna gömülü yedek paket (Ajan 11 hazırlar). Yoksa null. */
  gomulu?: GunlukPaket | null;
}

/** uzak/gunluk/YYYY-AA.json. Her seviye seviyeDenetle ile yeniden kanıtlanır (değişmemiş paket yeniden kanıtlanmaz). */
export function gunlukPaketYukle(ay: string, ortam: UzakOrtam = tarayiciOrtami(), sec: GunlukYuklemeSecenegi = {}): Promise<UzakSonuc<GunlukPaket>> {
  return uzakYukle<GunlukPaket>(
    {
      yol: `uzak/gunluk/${ay}.json`,
      anahtar: `gunluk:${ay}`,
      denetle: (x) => gunlukDenetle(x, ay, sec),
      gomulu: sec.gomulu && sec.gomulu.ay === ay ? sec.gomulu : null,
    },
    ortam,
  );
}

/** Bugünün (UTC) üç günlük bulmacası; paket yoksa ya da gün pakette yoksa null. */
export async function bugununGunlugu(
  simdi: Date = new Date(),
  ortam: UzakOrtam = tarayiciOrtami(),
  sec: GunlukYuklemeSecenegi = {},
): Promise<{ gun: string; seviyeler: Record<GunlukZorluk, Seviye>; kaynak: UzakKaynakTuru } | null> {
  const { ay, gun } = utcGun(simdi);
  const s = await gunlukPaketYukle(ay, ortam, sec);
  const kume = s.veri?.gunler[gun];
  if (!kume) return null;
  return { gun, seviyeler: kume, kaynak: s.kaynak };
}
