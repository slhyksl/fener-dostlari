// Kurala özgü gerekçeler (K2, Ajan 10): insan çözücüsünün bir adımını dünya kuralına bağlayan ek bilgi.
// İpucu motoru (Ajan 12) bunları cümleye çevirir: "su birikintisine fener konmaz ama aydınlanmalı",
// "yansıyan ışık da görür", "çit tek yönlü ama göz kamaşması iki yönlü" gibi.
// Adımın teknik ve ana gerekçesi değişmez; bu yalnızca açıklama katmanıdır. Sıcak döngüde çağrılmaz.
import { isikYolu } from '../isik.ts';
import { AYNA_EGIK, AYNA_TERS, CICEK, CIT, KOVUK, PARCA_RENK, SU, type ParcaTuru } from '../model.ts';
import type { KisitModeli } from '../kisit.ts';
import type { Adim } from './insan.ts';

/** Kural adı (tasarim/kurallar.md §4). */
export type OzelKural = 'su' | 'baykus' | 'ayna' | 'cit' | 'kovuk' | 'mum' | 'renk';

/** Kurala özgü gerekçe. Hücreler indeks: satır * g + sütun. */
export type OzelGerekce =
  /** Su: parça konmaz ama aydınlanmalı; onu aydınlatabilecek tek yer kaldı (T2). */
  | { kural: 'su'; tur: 'su-aydinlanmali'; su: number }
  /** Su: ışık suyun üstünden geçer; görüş/aydınlatma suyun üstünden (T2/T3). */
  | { kural: 'su'; tur: 'su-ustunden'; su: number }
  /** Baykuş: onu gören (düz, yansıyan ya da kovuktan geçen ışıkla) hücreye parça konamaz (T1). */
  | { kural: 'baykus'; tur: 'baykus-gorur'; baykus: number }
  /** Ayna: ışık aynada 90° döner; aydınlatma/görüş yansıyan hat üzerinden. */
  | { kural: 'ayna'; tur: 'yansiyan-hat'; ayna: number }
  /**
   * Çit: ışık yalnızca ok yönünde geçer. `gerisi`: görüş tek yönlü (yalnızca öbür parça bu parçayı görüyor)
   * ama göz kamaşması iki yönlüdür.
   */
  | { kural: 'cit'; tur: 'tek-yon'; cit: number; gerisi: boolean }
  /** Kovuk: ışık kovuğa girip eşinden aynı yönde çıkar. */
  | { kural: 'kovuk'; tur: 'kovuk-gecis'; kovuk: number; es: number }
  /** Mum: ışığı 2 adım; hedefe yalnızca fener ulaşır, bu yüzden burada fener olmalı (T2). */
  | { kural: 'mum'; tur: 'mum-menzil'; hucre: number; hedef: number }
  /** Mum (B2): bu hücrede bir parça olmalı ama fener mi mum mu henüz belli değil. */
  | { kural: 'mum'; tur: 'dolu-tur-belirsiz'; hucre: number }
  /** Renk: yalnızca aynı renkli fenerler çakışır. */
  | { kural: 'renk'; tur: 'ayni-renk'; renk: 1 | 2 }
  /** Renk: çiçek yalnızca kendi renginden ışık ister; onu o renkle aydınlatabilecek tek yer kaldı (T2). */
  | { kural: 'renk'; tur: 'cicek-rengi'; cicek: number; renk: 1 | 2 }
  /** Renk (B2): bu hücrede bir fener olmalı ama rengi henüz belli değil. */
  | { kural: 'renk'; tur: 'dolu-renk-belirsiz'; hucre: number };

/** Gerekçe türlerinin tam listesi (ipucu motoru ve testler için). */
export const OZEL_GEREKCE_TURLERI: readonly OzelGerekce['tur'][] = [
  'su-aydinlanmali', 'su-ustunden', 'baykus-gorur', 'yansiyan-hat', 'tek-yon', 'kovuk-gecis',
  'mum-menzil', 'dolu-tur-belirsiz', 'ayni-renk', 'cicek-rengi', 'dolu-renk-belirsiz',
];

/** Sıralama: en ayırt edici kural önce (ipucu ilkini kullanır). */
const ONCELIK: Record<OzelKural, number> = { kovuk: 0, cit: 1, ayna: 2, renk: 3, mum: 4, baykus: 5, su: 6 };

/** En fazla bu kadar (parça → hedef) yolu izlenir; ipucu için ilk birkaçı yeter. */
const YOL_SINIRI = 4;

/** Yol üstündeki (hedef hariç) su, ayna, çit ve kovuk hücreleri için gerekçeler. */
function yolGerekceleri(km: KisitModeli, yol: readonly number[], gerisi: boolean): OzelGerekce[] {
  const t = km.tahta;
  const r: OzelGerekce[] = [];
  for (let i = 0; i < yol.length - 1; i++) {
    const h = yol[i]!;
    const k = t.tur[h];
    if (k === SU) r.push({ kural: 'su', tur: 'su-ustunden', su: h });
    else if (k === AYNA_EGIK || k === AYNA_TERS) r.push({ kural: 'ayna', tur: 'yansiyan-hat', ayna: h });
    else if (k === CIT) r.push({ kural: 'cit', tur: 'tek-yon', cit: h, gerisi });
    else if (k === KOVUK) {
      r.push({ kural: 'kovuk', tur: 'kovuk-gecis', kovuk: h, es: t.kovukEs[h]! });
      i++; // eş hücresi yolda hemen arkadan gelir
    }
  }
  return r;
}

/** `bas`taki `tur` parçasının ışığı `hedef`e varıyorsa yol gerekçeleri; varmıyorsa null. */
function yol(km: KisitModeli, bas: number, tur: ParcaTuru, hedef: number, gerisi = false): OzelGerekce[] | null {
  const y = isikYolu(km.tahta, bas, tur, hedef);
  return y ? yolGerekceleri(km, y, gerisi) : null;
}

/**
 * Adımın kurala özgü gerekçeleri (tekrarsız, öncelik sırasıyla). Adımda zaten `ozel` varsa onlar da dahil.
 * Kapsanan durumlar:
 * - T1 baykuş: elenen yerden baykuşa giden yol (ayna/kovuk/çit/su üstünden de olabilir).
 * - T2 tek ışık: hedef su ya da çiçekse; mumlu seviyede mum yetmediği için fener; yoldaki özel hücreler.
 * - T3 ışıkta: renkli seviyede aynı renk; görüş yolundaki özel hücreler; çitte tek yönlü görüş.
 */
export function ozelGerekceler(km: KisitModeli, a: Adim): OzelGerekce[] {
  const t = km.tahta;
  const r: OzelGerekce[] = [...(a.ozel ?? [])];
  const g = a.gerekce;
  if (g.tur === 'baykus') {
    r.push({ kural: 'baykus', tur: 'baykus-gorur', baykus: g.baykus });
    for (const x of a.kapanan.slice(0, YOL_SINIRI)) r.push(...(yol(km, x.hucre, x.tur, g.baykus) ?? []));
  } else if (g.tur === 'tek-isik') {
    const hedef = g.hucre;
    if (t.tur[hedef] === SU) r.push({ kural: 'su', tur: 'su-aydinlanmali', su: hedef });
    if (t.tur[hedef] === CICEK) r.push({ kural: 'renk', tur: 'cicek-rengi', cicek: hedef, renk: t.cicekRenk[hedef] === 1 ? 1 : 2 });
    for (const x of a.acilan.slice(0, YOL_SINIRI)) {
      r.push(...(yol(km, x.hucre, x.tur, hedef) ?? []));
      if (x.tur === 'fener' && t.parcalar.includes('mum') && x.hucre !== hedef && !isikYolu(t, x.hucre, 'mum', hedef)) {
        r.push({ kural: 'mum', tur: 'mum-menzil', hucre: x.hucre, hedef });
      }
    }
  } else if (g.tur === 'isikta') {
    const renk = PARCA_RENK[g.parca];
    if (renk === 1 || renk === 2) r.push({ kural: 'renk', tur: 'ayni-renk', renk });
    for (const x of a.kapanan.slice(0, YOL_SINIRI)) {
      if (x.hucre === g.fener) continue;
      const ileri = yol(km, g.fener, g.parca, x.hucre);
      if (ileri) r.push(...ileri);
      else {
        // Bu parça elenen yeri görmüyor; elenen yerdeki parça bunu görürdü (tek yönlü görüş).
        const geri = yol(km, x.hucre, x.tur, g.fener, true);
        if (geri) r.push(...geri);
      }
    }
  }
  const gorulen = new Set<string>();
  const tekil = r.filter((o) => {
    const k = JSON.stringify(o);
    if (gorulen.has(k)) return false;
    gorulen.add(k);
    return true;
  });
  return tekil.sort((x, y) => ONCELIK[x.kural] - ONCELIK[y.kural]);
}
