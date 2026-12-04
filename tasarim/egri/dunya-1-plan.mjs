// Dünya 1 eğri planının kaynağı (Ajan 06). `node tasarim/egri/dunya-1-plan.mjs` çalışınca
// egri.json içindeki `dunya: 1` kaydını ve dunya-1.md seviye tablosunu birlikte yeniden yazar;
// böylece ikisi her zaman aynıdır. Kademe aralığı, kabul ölçütlerinden insan çözücüsünün
// kademe formülüyle (bulmaca/cozucu/insan.ts kademeHesapla) hesaplanır ve dünya tavanına kırpılır.
// v2 (2026-12-04): denge raporu 2026-12-04-dunya-1.md üzerine yeniden planlandı (genel.md §8).
import { readFileSync, writeFileSync } from 'node:fs';

const KLASOR = new URL('./', import.meta.url);
const TAVAN = 5;

const BLOKLAR = [
  { bas: 1, son: 12, odak: 'Temel kural (1–3), sayılı kütük (4–6); ilk dikdörtgen tahta (6), ilk 6×6 (8), ilk 6×7 (11)' },
  { bas: 13, son: 24, odak: '0 kütüğü: komşularına fener konmaz (T1); 6×6 olağanlaşır, ilk 7×7 (23)' },
  { bas: 25, son: 36, odak: 'Sayısı dolan kütük, yasak komşular (T3); 6×6 ana tahta, 6×7 karıştırlar, 7×7 zirve (35)' },
  { bas: 37, son: 48, odak: 'Tek aydınlatıcısı kalan kare, uzun koridorlar (T2); 7×7 olağanlaşır, ilk 7×8 (47)' },
  { bas: 49, son: 60, odak: 'Köşe ve çift kısıt okuma (T4): iki kısıt ilk kez birlikte, önce küçük tahtada' },
  { bas: 61, son: 75, odak: 'İlk "olsaydı ne olurdu" denemesi (T5), dünya zirvesi' },
];

// [no, g, y, evre, kabul]  kabul: t=[enYuksekTeknik], z=[zorAdim], s=[sayiliKutuk], o=[sifirKutuk], a={teknikAdim}
const T3 = [0, 3];
const SATIRLAR = [
  // Blok 1 — temel ve sayılı kütük (0 kütüğü yok; o, blok 2'nin yeniliği)
  [1, 5, 5, 'tanit', null],
  [2, 5, 5, 'tanit', null],
  [3, 5, 5, 'tanit', null],
  [4, 5, 5, 'tanit', { t: T3, s: [3, 5], o: [0, 0], a: { T3: [0, 4] } }],
  [5, 5, 5, 'tanit', { t: T3, s: [2, 4], o: [0, 0] }],
  [6, 5, 6, 'tanit', { t: T3, s: [3, 5], o: [0, 0] }],
  [7, 5, 6, 'pekistir', { t: T3, s: [1, 3], o: [0, 0] }],
  [8, 6, 6, 'pekistir', { t: T3, s: [2, 4], o: [0, 0] }],
  [9, 5, 5, 'nefes', { t: T3, s: [3, 5], o: [0, 0], a: { T3: [0, 4] } }],
  [10, 6, 6, 'karistir', { t: T3, s: [1, 3], o: [0, 0] }],
  [11, 6, 7, 'zirve', { t: T3, o: [0, 0] }],
  [12, 5, 5, 'nefes', { t: T3, s: [3, 5], o: [0, 0], a: { T3: [0, 4] } }],
  // Blok 2 — 0 kütüğü
  [13, 5, 5, 'tanit', { t: T3, o: [1, 2] }],
  [14, 5, 5, 'tanit', { t: T3, o: [1, 2] }],
  [15, 5, 6, 'pekistir', { t: T3, o: [1, 3] }],
  [16, 6, 6, 'pekistir', { t: T3, o: [1, 3] }],
  [17, 5, 6, 'pekistir', { t: T3, o: [1, 3] }],
  [18, 5, 5, 'nefes', { t: T3, s: [3, 5], a: { T3: [0, 4] } }],
  [19, 6, 6, 'karistir', { t: T3, o: [1, 3], a: { T3: [0, 6] } }],
  [20, 6, 6, 'karistir', { t: T3, s: [1, 3], o: [1, 3] }],
  [21, 5, 6, 'pekistir', { t: T3 }],
  [22, 6, 6, 'karistir', { t: T3, s: [2, 4], o: [1, 3] }],
  [23, 7, 7, 'zirve', { t: T3, a: { T3: [0, 7] } }],
  [24, 5, 5, 'nefes', { t: T3, s: [3, 5], a: { T3: [0, 4] } }],
  // Blok 3 — sayısı dolan kütük (T3), 6×6 ana tahta
  [25, 5, 5, 'tanit', { t: T3, s: [3, 5] }],
  [26, 5, 5, 'tanit', { t: T3, s: [3, 5] }],
  [27, 6, 6, 'pekistir', { t: T3, a: { T3: [0, 6] } }],
  [28, 6, 6, 'pekistir', { t: T3 }],
  [29, 5, 6, 'pekistir', { t: T3 }],
  [30, 5, 5, 'nefes', { t: T3, s: [3, 5], a: { T3: [0, 4] } }],
  [31, 6, 7, 'karistir', { t: T3 }],
  [32, 6, 6, 'karistir', { t: T3 }],
  [33, 6, 6, 'pekistir', { t: T3 }],
  [34, 6, 7, 'karistir', { t: T3 }],
  [35, 7, 7, 'zirve', { t: T3 }],
  [36, 6, 6, 'nefes', { t: T3 }],
  // Blok 4 — tek aydınlatıcı, uzun koridorlar, büyük tahtalar (hâlâ T4 yok)
  [37, 5, 6, 'tanit', { t: T3 }],
  [38, 6, 6, 'tanit', { t: T3 }],
  [39, 6, 7, 'pekistir', { t: T3 }],
  [40, 7, 7, 'pekistir', { t: T3 }],
  [41, 6, 7, 'pekistir', { t: T3 }],
  [42, 6, 6, 'nefes', { t: T3 }],
  [43, 7, 7, 'karistir', { t: T3 }],
  [44, 6, 7, 'karistir', { t: T3 }],
  [45, 6, 7, 'pekistir', { t: T3 }],
  [46, 7, 7, 'karistir', { t: T3 }],
  [47, 7, 8, 'zirve', { t: T3 }],
  [48, 6, 6, 'nefes', { t: T3 }],
  // Blok 5 — T4 (çift kısıt), küçük tahtada tanıtılır
  [49, 5, 5, 'tanit', { t: [4, 4], z: [1, 1] }],
  [50, 5, 5, 'tanit', { t: [4, 4], z: [1, 1] }],
  [51, 5, 6, 'pekistir', { t: [4, 4], z: [1, 2] }],
  [52, 6, 6, 'pekistir', { t: [4, 4], z: [1, 2] }],
  [53, 5, 6, 'pekistir', { t: [4, 4], z: [1, 2] }],
  [54, 6, 6, 'nefes', { t: T3 }],
  [55, 6, 6, 'karistir', { t: [4, 4], z: [2, 3] }],
  [56, 6, 7, 'karistir', { t: [4, 4], z: [1, 2] }],
  [57, 6, 6, 'pekistir', { t: [4, 4], z: [1, 1] }],
  [58, 6, 7, 'karistir', { t: [4, 4], z: [2, 3] }],
  [59, 7, 7, 'zirve', { t: [4, 4], z: [2, 4] }],
  [60, 6, 6, 'nefes', { t: T3 }],
  // Blok 6 — T5 (deneme), dünya zirvesi
  [61, 5, 5, 'tanit', { t: [5, 5], z: [1, 2] }],
  [62, 5, 6, 'tanit', { t: [5, 5], z: [1, 2] }],
  [63, 6, 6, 'pekistir', { t: [4, 5], z: [1, 3] }],
  [64, 6, 6, 'pekistir', { t: [4, 5], z: [1, 3] }],
  [65, 6, 7, 'karistir', { t: [4, 5], z: [2, 4] }],
  [66, 6, 6, 'nefes', { t: [0, 4], z: [0, 1] }],
  [67, 6, 6, 'pekistir', { t: [4, 5], z: [1, 3] }],
  [68, 6, 7, 'karistir', { t: [4, 5], z: [2, 4] }],
  [69, 7, 7, 'karistir', { t: [4, 5], z: [2, 4] }],
  [70, 6, 6, 'nefes', { t: [0, 4], z: [0, 1] }],
  [71, 7, 7, 'karistir', { t: [4, 5], z: [2, 4] }],
  [72, 7, 8, 'zirve', { t: [5, 5], z: [2, 5] }],
  [73, 6, 6, 'nefes', { t: [0, 4], z: [0, 1] }],
  [74, 7, 8, 'zirve', { t: [5, 5], z: [3, 6] }],
  [75, 6, 7, 'nefes', { t: [0, 4], z: [0, 1] }],
];

/** bulmaca/cozucu/insan.ts kademeHesapla ile aynı formül (kural sayısı D1'de 1: yalnızca sayılı kütük). */
function kademe(enYuksek, t4, t5, hucre) {
  let k = enYuksek >= 5 ? 4 : enYuksek === 4 ? 2 : 1;
  if (enYuksek === 4) k += t4 >= 5 ? 2 : t4 >= 2 ? 1 : 0;
  else if (enYuksek === 5) k += t5 >= 7 ? 3 : t5 >= 4 ? 2 : t5 >= 2 ? 1 : 0;
  k += hucre >= 81 ? 2 : hucre >= 49 ? 1 : 0;
  return Math.max(1, Math.min(10, k));
}

/** Kabul ölçütlerinin izin verdiği kademe aralığı, dünya tavanına kırpılmış. */
function kademeAraligi(g, y, k) {
  if (!k) return [1, 1];
  const [tA, tU] = k.t ?? [0, 5];
  const [zA, zU] = k.z ?? [0, 12];
  const l = [];
  for (let e = tA; e <= tU; e++) {
    for (let z = zA; z <= zU; z++) {
      if (e <= 3 && z > 0) continue;
      if (e >= 4 && z < 1) continue;
      if (e === 4) l.push(kademe(4, z, 0, g * y));
      else if (e === 5) for (let t5 = 1; t5 <= z; t5++) l.push(kademe(5, z - t5, t5, g * y));
      else l.push(kademe(e, 0, 0, g * y));
    }
  }
  const a = Math.min(...l);
  const u = Math.min(TAVAN, Math.max(...l));
  if (a > u) throw new Error(`plan: ${g}×${y} için kademe aralığı boş`);
  return [a, u];
}

const seviyeler = SATIRLAR.map(([no, g, y, evre, k]) => {
  if (g > y) throw new Error(`plan ${no}: g ≤ y olmalı`);
  const s = { no, g, y, kademe: kademeAraligi(g, y, k), kurallar: no <= 3 ? ['temel'] : ['temel', 'kutuk'], evre };
  if (k?.t) s.enYuksekTeknik = k.t;
  if (k?.z) s.zorAdim = k.z;
  if (k?.s) s.sayiliKutuk = k.s;
  if (k?.o) s.sifirKutuk = k.o;
  if (k?.a) s.teknikAdim = k.a;
  if (no === 1 || no === 4 || BLOKLAR.some((b) => b.bas === no && no > 1)) s.yeni = true;
  return s;
});

// genel.md §4 denetimi (D1 için): 75 seviye, üç zor art arda yok, zirveden sonra nefes, yenilik aralığı ≤ 15
const zor = (s) => s.evre === 'zirve' || (s.evre === 'karistir' && s.kademe[1] >= TAVAN - 1);
for (let i = 0; i < seviyeler.length; i++) {
  if (seviyeler[i].no !== i + 1) throw new Error('plan: no sırası bozuk');
  if (i >= 2 && zor(seviyeler[i]) && zor(seviyeler[i - 1]) && zor(seviyeler[i - 2])) throw new Error(`plan: ${i - 1}–${i + 1} üç zor`);
  if (seviyeler[i].evre === 'zirve' && seviyeler[i + 1] && seviyeler[i + 1].evre !== 'nefes') throw new Error(`plan: ${i + 1} zirvesinden sonra nefes yok`);
}
if (seviyeler.length !== 75) throw new Error('plan: 75 seviye olmalı');
const yeniler = seviyeler.filter((s) => s.yeni).map((s) => s.no);
for (let i = 1; i < yeniler.length; i++) if (yeniler[i] - yeniler[i - 1] > 15) throw new Error('plan: yenilik aralığı > 15');

// egri.json
const egriYolu = new URL('egri.json', KLASOR);
const egri = JSON.parse(readFileSync(egriYolu, 'utf8'));
const d = egri.dunyalar.find((x) => x.dunya === 1);
d.bloklar = BLOKLAR.map((b) => ({ ...b, kurallar: ['temel', 'kutuk'] }));
d.seviyeler = seviyeler;
writeFileSync(egriYolu, JSON.stringify(egri, null, 1) + '\n');

// dunya-1.md seviye tablosu
const EVRE = { tanit: 'tanıt', pekistir: 'pekiştir', karistir: 'karıştır', zirve: '**zirve**', nefes: 'nefes' };
const ara = (a) => (a ? (a[0] === a[1] ? `${a[0]}` : `${a[0]}–${a[1]}`) : '–');
const adim = (a) => (a ? Object.entries(a).map(([t, r]) => `${t} ${ara(r)}`).join(', ') : '–');
const teknik = (a) => (a ? (a[0] === a[1] ? `T${a[0]}` : a[0] === 0 ? `≤T${a[1]}` : `T${a[0]}–T${a[1]}`) : '–');
const tablo = [
  '| No | Tahta | Kademe | Kurallar | Evre | En yüksek teknik | Zor adım (T4+T5) | Sayılı kütük | 0 kütüğü | Teknik adım |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...seviyeler.map(
    (s) =>
      `| ${s.no}${s.yeni ? ' ★' : ''} | ${s.g}×${s.y} | ${ara(s.kademe)} | ${s.kurallar.join(', ')} | ${EVRE[s.evre]} | ${teknik(s.enYuksekTeknik)} | ${ara(s.zorAdim)} | ${ara(s.sayiliKutuk)} | ${ara(s.sifirKutuk)} | ${adim(s.teknikAdim)} |`,
  ),
].join('\n');
const blokTablo = [
  '| Seviyeler | Odak | Ana kurallar |',
  '|---|---|---|',
  ...BLOKLAR.map((b) => `| ${b.bas}–${b.son} | ${b.odak} | \`temel\` \`kutuk\` |`),
].join('\n');
const mdYolu = new URL('dunya-1.md', KLASOR);
let md = readFileSync(mdYolu, 'utf8');
md = md.replace(/## Bloklar[^\n]*\n\n[\s\S]*?\n\n## /, `## Bloklar (yeni kural ya da yeni kullanım)\n\n${blokTablo}\n\n## `);
md = md.replace(/## Seviye tablosu\n\n[\s\S]*?\n\n★/, `## Seviye tablosu\n\n${tablo}\n\n★`);
writeFileSync(mdYolu, md);
console.log(`Dünya 1 planı yazıldı: ${seviyeler.length} seviye, yenilikler ${yeniler.join(', ')}`);
