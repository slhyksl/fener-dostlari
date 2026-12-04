// Uzak içerik şemaları ve elle yazılmış doğrulayıcılar (Ajan 19). Ayrıntı: uzak/SEMA.md. Saf TypeScript.
// Her doğrulayıcı hata cümleleri dizisi döndürür; boş dizi = geçerli.
import { seviyeDenetle } from '../../../bulmaca/uretec/denetim.ts';
import type { Seviye } from '../../../bulmaca/model.ts';

// ---------------------------------------------------------------- ayar.json

/**
 * Reklam sıklığı tabanları (şartname 2.9; magaza/uyumluluk/rapor.md c). Uzaktan değer bu tabanların altına inemez:
 * `enAz*` alanları en az bu kadar, `gundeEnFazla` alanları en çok bu kadar olur (uzaktan reklam yalnızca seyrekleşir).
 */
export const REKLAM_SINIRLARI = {
  gecis: { ilkSeviyeSayisiEnAz: 15, enAzSaniyeEnAz: 180, enAzSeviyeEnAz: 3, gundeEnFazlaEnCok: 8 },
  odullu: { gundeEnFazlaEnCok: 20, seviyeSonuIkiKatGundeEnFazlaEnCok: 5 },
} as const;

/** Uzaktan açılıp kapanabilen özellikler. Yalnızca ikilikte zaten bulunan ve mağaza incelemesinden geçmiş özellikler. */
export const OZELLIK_ANAHTARLARI = ['gunlukBulmaca', 'festival', 'lig', 'sonsuzOrman', 'paylas', 'gorevler', 'sezonAlbumu'] as const;
export type OzellikAnahtari = (typeof OZELLIK_ANAHTARLARI)[number];

export interface UzakAyar {
  sema: 1;
  /** İçerik sürümü (YYYY-AA-GG ya da serbest kısa metin). */
  surum: string;
  reklam: {
    gecis: { ilkSeviyeSayisi: number; enAzSaniye: number; enAzSeviye: number; gundeEnFazla: number };
    odullu: { gundeEnFazla: number; seviyeSonuIkiKatGundeEnFazla: number };
  };
  ozellikler: Record<OzellikAnahtari, boolean>;
}

function nesneMi(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

function tamsayiAraligi(h: string[], ad: string, x: unknown, enAz: number, enCok: number): void {
  if (!Number.isInteger(x) || (x as number) < enAz || (x as number) > enCok) h.push(`${ad} ${enAz}–${enCok} arası tamsayı olmalı`);
}

export function ayarDenetle(x: unknown): string[] {
  const h: string[] = [];
  if (!nesneMi(x)) return ['nesne değil'];
  if (x.sema !== 1) h.push('sema 1 olmalı');
  if (typeof x.surum !== 'string' || x.surum === '') h.push('surum yok');
  const r = x.reklam;
  if (!nesneMi(r) || !nesneMi(r.gecis) || !nesneMi(r.odullu)) h.push('reklam.gecis / reklam.odullu yok');
  else {
    const g = r.gecis;
    const sg = REKLAM_SINIRLARI.gecis;
    tamsayiAraligi(h, 'reklam.gecis.ilkSeviyeSayisi', g.ilkSeviyeSayisi, sg.ilkSeviyeSayisiEnAz, 10000);
    tamsayiAraligi(h, 'reklam.gecis.enAzSaniye', g.enAzSaniye, sg.enAzSaniyeEnAz, 86400);
    tamsayiAraligi(h, 'reklam.gecis.enAzSeviye', g.enAzSeviye, sg.enAzSeviyeEnAz, 1000);
    tamsayiAraligi(h, 'reklam.gecis.gundeEnFazla', g.gundeEnFazla, 0, sg.gundeEnFazlaEnCok);
    const o = r.odullu;
    const so = REKLAM_SINIRLARI.odullu;
    tamsayiAraligi(h, 'reklam.odullu.gundeEnFazla', o.gundeEnFazla, 0, so.gundeEnFazlaEnCok);
    tamsayiAraligi(h, 'reklam.odullu.seviyeSonuIkiKatGundeEnFazla', o.seviyeSonuIkiKatGundeEnFazla, 0, so.seviyeSonuIkiKatGundeEnFazlaEnCok);
  }
  if (!nesneMi(x.ozellikler)) h.push('ozellikler yok');
  else for (const a of OZELLIK_ANAHTARLARI) if (typeof x.ozellikler[a] !== 'boolean') h.push(`ozellikler.${a} true/false olmalı`);
  return h;
}

/** Geçerli ayardan bilinmeyen alanları atar (yeni istemci için eklenen anahtarlar eski istemcide hiçbir şey açmaz). */
export function ayarTemizle(x: UzakAyar): UzakAyar {
  const ozellikler = {} as Record<OzellikAnahtari, boolean>;
  for (const a of OZELLIK_ANAHTARLARI) ozellikler[a] = x.ozellikler[a];
  const g = x.reklam.gecis;
  const o = x.reklam.odullu;
  return {
    sema: 1,
    surum: x.surum,
    reklam: {
      gecis: { ilkSeviyeSayisi: g.ilkSeviyeSayisi, enAzSaniye: g.enAzSaniye, enAzSeviye: g.enAzSeviye, gundeEnFazla: g.gundeEnFazla },
      odullu: { gundeEnFazla: o.gundeEnFazla, seviyeSonuIkiKatGundeEnFazla: o.seviyeSonuIkiKatGundeEnFazla },
    },
    ozellikler,
  };
}

// ---------------------------------------------------------------- etkinlikler.json

export interface HaftalikFestival {
  tekrar: 'haftalik';
  /** Başlangıç günü, UTC: 0 = Pazar … 5 = Cuma. */
  gun: number;
  /** Başlangıç saati, UTC (0–23). */
  saat: number;
  sureSaat: number;
}

export interface OzelEtkinlik {
  id: string;
  tur: 'festival';
  /** ISO 8601, UTC (Z ile biter). */
  basla: string;
  bitis: string;
  tema: string;
}

export interface UzakEtkinlikler {
  sema: 1;
  festival: HaftalikFestival | null;
  /** Festival ödül yolunun böcek eşikleri (10 adım, artan). Yoksa ekonomi.json değerleri. */
  odulYoluEsikleri?: number[];
  ozel: OzelEtkinlik[];
}

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const KISA_AD = /^[a-z0-9][a-z0-9-]{0,47}$/;

export function etkinliklerDenetle(x: unknown): string[] {
  const h: string[] = [];
  if (!nesneMi(x)) return ['nesne değil'];
  if (x.sema !== 1) h.push('sema 1 olmalı');
  const f = x.festival;
  if (f !== null) {
    if (!nesneMi(f)) h.push('festival nesne ya da null olmalı');
    else {
      if (f.tekrar !== 'haftalik') h.push('festival.tekrar "haftalik" olmalı');
      tamsayiAraligi(h, 'festival.gun', f.gun, 0, 6);
      tamsayiAraligi(h, 'festival.saat', f.saat, 0, 23);
      tamsayiAraligi(h, 'festival.sureSaat', f.sureSaat, 1, 168);
    }
  }
  if (x.odulYoluEsikleri !== undefined) {
    const e = x.odulYoluEsikleri;
    if (!Array.isArray(e) || e.length !== 10 || !e.every((v, i) => Number.isInteger(v) && v > 0 && v <= 1000 && (i === 0 || v > e[i - 1])))
      h.push('odulYoluEsikleri 10 artan pozitif tamsayı olmalı');
  }
  if (!Array.isArray(x.ozel)) h.push('ozel dizi olmalı');
  else {
    const idler = new Set<string>();
    x.ozel.forEach((o, i) => {
      const ad = `ozel[${i}]`;
      if (!nesneMi(o)) {
        h.push(`${ad} nesne değil`);
        return;
      }
      if (typeof o.id !== 'string' || !KISA_AD.test(o.id)) h.push(`${ad}.id küçük harf, rakam ve tire olmalı`);
      else if (idler.has(o.id)) h.push(`${ad}.id tekrarı`);
      else idler.add(o.id);
      if (o.tur !== 'festival') h.push(`${ad}.tur "festival" olmalı`);
      if (typeof o.tema !== 'string' || !KISA_AD.test(o.tema)) h.push(`${ad}.tema küçük harf, rakam ve tire olmalı`);
      const b = typeof o.basla === 'string' && ISO_UTC.test(o.basla) ? Date.parse(o.basla) : NaN;
      const s = typeof o.bitis === 'string' && ISO_UTC.test(o.bitis) ? Date.parse(o.bitis) : NaN;
      if (Number.isNaN(b) || Number.isNaN(s)) h.push(`${ad}.basla/bitis ISO UTC olmalı`);
      else if (s <= b) h.push(`${ad}.bitis basla'dan sonra olmalı`);
      else if (s - b > 14 * 24 * 3600 * 1000) h.push(`${ad} en fazla 14 gün sürebilir`);
    });
  }
  return h;
}

/** Şu an süren festival (özel etkinlik haftalık festivalden önce gelir). Yoksa null. */
export function aktifFestival(e: UzakEtkinlikler, simdi: Date): { id: string; basla: Date; bitis: Date; tema: string | null } | null {
  const t = simdi.getTime();
  for (const o of e.ozel) {
    const b = Date.parse(o.basla);
    const s = Date.parse(o.bitis);
    if (t >= b && t < s) return { id: o.id, basla: new Date(b), bitis: new Date(s), tema: o.tema };
  }
  const f = e.festival;
  if (!f) return null;
  const gunMs = 24 * 3600 * 1000;
  const bugun = Date.UTC(simdi.getUTCFullYear(), simdi.getUTCMonth(), simdi.getUTCDate());
  // Son 7 gün içindeki başlangıçlara bak (süre en çok 168 saat).
  for (let geri = 0; geri <= 7; geri++) {
    const gunBasi = bugun - geri * gunMs;
    if (new Date(gunBasi).getUTCDay() !== f.gun) continue;
    const b = gunBasi + f.saat * 3600 * 1000;
    const s = b + f.sureSaat * 3600 * 1000;
    if (t >= b && t < s) {
      const tarih = new Date(b).toISOString().slice(0, 10);
      return { id: `festival-${tarih}`, basla: new Date(b), bitis: new Date(s), tema: null };
    }
  }
  return null;
}

// ---------------------------------------------------------------- gunluk/YYYY-AA.json

export type GunlukZorluk = 'kolay' | 'orta' | 'zor';
export const GUNLUK_BOYUT: Readonly<Record<GunlukZorluk, number>> = { kolay: 6, orta: 8, zor: 10 };

export interface GunlukPaket {
  sema: 1;
  /** YYYY-AA */
  ay: string;
  gunler: Record<string, Record<GunlukZorluk, Seviye>>;
}

const AY = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface GunlukDenetimSecenegi {
  /** Seviye kanıtı (varsayılan: bulmaca/uretec/denetim.ts seviyeDenetle). Testte hızlandırmak için değiştirilebilir. */
  seviyeDenetle?: (s: Seviye) => string[];
}

/** Günlük paketi denetler; her seviye seviyeDenetle ile yeniden kanıtlanır. Bir seviye bile geçmezse paket geçersizdir. */
export function gunlukDenetle(x: unknown, beklenenAy?: string, sec: GunlukDenetimSecenegi = {}): string[] {
  const h: string[] = [];
  if (!nesneMi(x)) return ['nesne değil'];
  if (x.sema !== 1) h.push('sema 1 olmalı');
  if (typeof x.ay !== 'string' || !AY.test(x.ay)) h.push('ay YYYY-AA olmalı');
  else if (beklenenAy !== undefined && x.ay !== beklenenAy) h.push(`ay ${beklenenAy} bekleniyordu, ${x.ay} geldi`);
  if (!nesneMi(x.gunler)) return [...h, 'gunler nesne değil'];
  if (h.length) return h;
  const denetle = sec.seviyeDenetle ?? seviyeDenetle;
  const ay = x.ay as string;
  for (const [gun, kume] of Object.entries(x.gunler)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(gun) || !gun.startsWith(ay + '-') || Number.isNaN(Date.parse(gun + 'T00:00:00Z'))) {
      h.push(`${gun}: bu aya ait geçerli bir gün değil`);
      continue;
    }
    if (!nesneMi(kume)) {
      h.push(`${gun}: nesne değil`);
      continue;
    }
    for (const z of Object.keys(GUNLUK_BOYUT) as GunlukZorluk[]) {
      const s = kume[z] as Seviye | undefined;
      if (!nesneMi(s)) {
        h.push(`${gun}/${z}: yok`);
        continue;
      }
      if (s.g !== GUNLUK_BOYUT[z] || s.y !== GUNLUK_BOYUT[z]) h.push(`${gun}/${z}: tahta ${GUNLUK_BOYUT[z]}×${GUNLUK_BOYUT[z]} olmalı`);
      let sorun: string[];
      try {
        sorun = denetle(s);
      } catch (e) {
        sorun = [`denetim hatası: ${(e as Error).message}`];
      }
      for (const m of sorun) h.push(`${gun}/${z}: ${m}`);
    }
  }
  return h;
}

/** UTC tarihinden ay anahtarı (YYYY-AA) ve gün anahtarı (YYYY-AA-GG). */
export function utcGun(t: Date): { ay: string; gun: string } {
  const gun = t.toISOString().slice(0, 10);
  return { ay: gun.slice(0, 7), gun };
}
