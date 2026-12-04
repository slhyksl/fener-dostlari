// `npm run bot`: tasarim/seviyeler/dunya-*.json içindeki her seviyeyi üç oyuncu tipiyle N kez oynar,
// ölçer ve denge raporunu ofis/raporlar/denge/<tarih>-dunya-<n>.md olarak yazar (Ajan 29).
//
// Bayraklar:
//   --hizli        her tip 3 kez (döngü doğrulaması); rapor adı <tarih>-dunya-<n>-hizli.md
//   --n=<sayı>     her tip kaç kez (varsayılan 20)
//   --tohum=<sayı> taban tohum (varsayılan 29)
//   --dunya=<no>   yalnızca bu dünya
// Çıkış kodu: bot bir seviyeyi çözemezse 1 (oynanış ya da seviye bozuk demektir).

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OYUNCU_TIPLERI, oyna, type BotSeviyesi, type OyunSonucu, type OyuncuTipi } from './oyuncu.ts';
import {
  ESIK,
  HEDEF_SURE,
  butunBulgular,
  ortanca,
  tipOzetle,
  type Bulgu,
  type Evre,
  type SeviyeOzeti,
} from './analiz.ts';

const KOK = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEVIYE_DIZINI = join(KOK, 'tasarim', 'seviyeler');
const EGRI = join(KOK, 'tasarim', 'egri', 'egri.json');
const RAPOR_DIZINI = join(KOK, 'ofis', 'raporlar', 'denge');

interface DunyaDosyasi {
  dunya: number;
  seviyeler: (BotSeviyesi & { kademe: number })[];
}
interface EgriSeviye {
  no: number;
  evre: Evre;
  kademe: [number, number];
}
interface Egri {
  dunyalar: { dunya: number; seviyeler: EgriSeviye[] }[];
}

function bayrak(ad: string): string | undefined {
  const a = process.argv.find((x) => x === `--${ad}` || x.startsWith(`--${ad}=`));
  if (!a) return undefined;
  return a.includes('=') ? a.slice(a.indexOf('=') + 1) : '';
}

/** Kimlikten kararlı bir sayı (tohum türetmek için). */
function kimlikSayisi(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Seviye no: kimliğin sonundaki sayı (d1-007 → 7). */
function seviyeNo(id: string): number {
  const m = /(\d+)$/.exec(id);
  return m ? Number(m[1]) : 0;
}

function yerelTarih(): string {
  const t = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
}

const sn = (x: number): string => x.toFixed(0);
const yuzde = (x: number): string => `${Math.round(x * 100)}%`;
const teknikAdi = (t: number): string => (t === 0 ? '–' : `T${t}`);

function bulguMetni(b: Bulgu, l: readonly SeviyeOzeti[]): string {
  const bul = (no: number) => l.find((s) => s.no === no)!;
  switch (b.tur) {
    case 'sicrama': {
      const a = bul(b.onceki);
      const c = bul(b.sonraki);
      return `**Sıçrama** ${b.onceki} → ${b.sonraki}: orta süre ${sn(a.tipler.orta.ortSure)} → ${sn(c.tipler.orta.ortSure)} sn (×${b.oran.toFixed(1)}); evre ${a.evre ?? '?'} → ${c.evre ?? '?'}, kademe ${a.kademe} → ${c.kademe}, en zor teknik ${teknikAdi(a.tipler.orta.enZorTeknik)} → ${teknikAdi(c.tipler.orta.enZorTeknik)}.`;
    }
    case 'duzluk':
      return b.neden === 'sure'
        ? `**Düzlük** ${b.bas}–${b.son}: orta süre ±%${ESIK.duzlukSure * 100} içinde, oyuncu fark hissetmez.`
        : `**Düzlük** ${b.bas}–${b.son}: hepsi ${bul(b.bas).boyut}, en zor teknik ${teknikAdi(bul(b.bas).tipler.orta.enZorTeknik)}, süreler ±%${ESIK.duzlukTeknikSure * 100} içinde.`;
    case 'ucZor':
      return `**Arka arkaya zor** ${b.bas}–${b.son}: ölçülen zorlukta ${b.son - b.bas + 1} zor seviye üst üste (orta süre ≥ ortanca ×${ESIK.zorSureKati} ya da yeni oyuncuda kalp bitme ≥ ${yuzde(ESIK.zorKalpBitme)}).`;
    case 'hedefDisi':
      return `Hedef dışı ${b.no} (${b.evre}): orta ${sn(b.sure)} sn, hedef ${b.hedef[0]}–${b.hedef[1]} sn.`;
  }
}

function oneriler(l: readonly SeviyeOzeti[], bulgular: readonly Bulgu[]): string[] {
  const r: string[] = [];
  for (const b of bulgular) {
    if (b.tur === 'sicrama') {
      const c = l.find((s) => s.no === b.sonraki)!;
      r.push(
        c.evre === 'zirve' || c.evre === 'karistir'
          ? `${b.sonraki} (${c.evre}) beklenen bir yükseliş olabilir; ama ×${b.oran.toFixed(1)} fazla: ${b.onceki} ile ${b.sonraki} arasına bir ara basamak (kademe ${Math.max(1, c.kademe - 1)}) koy ya da seviye ${b.sonraki} için kademe üst sınırını 1 düşür.`
          : `Seviye ${b.sonraki} (${c.evre ?? '?'}) evresine göre fazla zor: kademe aralığını 1 düşür ya da T4/T5 gerektirmeyen bir seviye üret.`,
      );
    } else if (b.tur === 'duzluk') {
      r.push(`${b.bas}–${b.son} düz: ortasına bir "karıştır" ya da farklı boyutlu tahta koy; en az birinde bir üst teknik (T2/T4) gereksin.`);
    } else if (b.tur === 'ucZor') {
      r.push(`${b.bas}–${b.son}: ortadaki seviyeyi nefese çevir (kademe c−1, küçük tahta).`);
    }
  }
  const hedef = bulgular.filter((b): b is Extract<Bulgu, { tur: 'hedefDisi' }> => b.tur === 'hedefDisi');
  const uzun = hedef.filter((b) => b.sure > b.hedef[1]).map((b) => b.no);
  const kisa = hedef.filter((b) => b.sure < b.hedef[0]).map((b) => b.no);
  if (uzun.length) r.push(`Hedef süreden uzun (${uzun.join(', ')}): kademe üst sınırını düşür ya da tahtayı küçült.`);
  if (kisa.length) r.push(`Hedef süreden kısa (${kisa.join(', ')}): bu evre için fazla kolay; kademe alt sınırını 1 artır ya da bir boyut büyüt.`);
  const ogretici = l.filter((s) => s.evre === 'tanit' && s.tipler.yeni.ortIpucu >= 0.5).map((s) => s.no);
  if (ogretici.length) r.push(`Tanıt seviyelerinde yeni oyuncu ipucuna başvuruyor (${ogretici.join(', ')}): öğretici adımın tek tekniğe (T1/T2) dayanmasını sağla; ipucu 2★'ı götürüyor.`);
  return r;
}

function raporYaz(
  dunya: number,
  l: readonly SeviyeOzeti[],
  n: number,
  tohum: number,
  hizli: boolean,
  toplamOyun: number,
): string {
  const bulgular = butunBulgular(l);
  const tarih = yerelTarih();
  const s: string[] = [];
  s.push(`# Denge raporu — Dünya ${dunya}${hizli ? ' (hızlı)' : ''}`);
  s.push('');
  s.push(`${tarih} · Ajan 29 (oynanış botu) · \`npm run bot${hizli ? ' -- --hizli' : ''}\` · her tip ${n} oyun, taban tohum ${tohum} · ${l.length} seviye, ${toplamOyun} oyun`);
  s.push('');
  s.push('Model: `test/bot/oyuncu.ts` (fark etme olasılıkları, süre sabitleri orada). Süreler **tahmindir**: insan çözücüsünün adımlarına tip katsayısıyla süre biçilir; gerçek oyuncu verisi (Ajan 36) gelince sabitler ayarlanır. Kalpler bitince bot kalp ekleyip sürdürür; kalp bitme oranı bunu sayar.');
  s.push('');
  const planDisi = l.filter((v) => v.planKademe && (v.kademe < v.planKademe[0] || v.kademe > v.planKademe[1])).map((v) => v.no);
  s.push(
    planDisi.length
      ? `Plan uyumu: ${planDisi.length} seviyenin kademesi egri.json aralığının dışında (${planDisi.join(', ')}) — Ajan 11 için.`
      : 'Plan uyumu: bütün seviyelerin kademesi egri.json aralığında; aşağıdaki bulgular üretimden değil **eğri planının kendisinden** gelir.',
  );
  s.push('');
  s.push('## Tablo');
  s.push('');
  s.push('Süre = ortalama sn. Hedef = orta oyuncu için evre hedefi (genel.md §7). Yıldız = 3★ oranı. Kalp = ort. kalp kaybı / kalp bitme oranı. İpucu = ort. ipucu.');
  s.push('');
  s.push('| No | Boyut | Kd | Evre | Teknik (orta) | Yeni sn | Orta sn | Hedef | Usta sn | Yeni kalp | Yeni ipucu | Orta kalp | Orta ipucu | 3★ yeni/orta/usta |');
  s.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const v of l) {
    const { yeni, orta, usta } = v.tipler;
    const h = v.evre ? HEDEF_SURE[v.evre] : null;
    const hedefIsaret = h && (orta.ortSure < h[0] || orta.ortSure > h[1]) ? ' ⚠' : '';
    const uc = (t: typeof yeni) => yuzde(t.yildiz[2] / Math.max(1, t.oyun));
    s.push(
      `| ${v.no} | ${v.boyut} | ${v.kademe} | ${v.evre ?? '–'} | ${teknikAdi(orta.enZorTeknik)} | ${sn(yeni.ortSure)} | ${sn(orta.ortSure)}${hedefIsaret} | ${h ? `${h[0]}–${h[1]}` : '–'} | ${sn(usta.ortSure)} | ${yeni.ortKalpKaybi.toFixed(1)} / ${yuzde(yeni.kalpBitmeOrani)} | ${yeni.ortIpucu.toFixed(1)} | ${orta.ortKalpKaybi.toFixed(1)} / ${yuzde(orta.kalpBitmeOrani)} | ${orta.ortIpucu.toFixed(1)} | ${uc(yeni)}/${uc(orta)}/${uc(usta)} |`,
    );
  }
  s.push('');
  // Dünya geneli
  const tum = (t: OyuncuTipi, f: (x: SeviyeOzeti['tipler']['orta']) => number) => l.reduce((a, v) => a + f(v.tipler[t]), 0);
  s.push('## Dünya geneli');
  s.push('');
  s.push('| Tip | Toplam süre (dk) | Ortanca seviye (sn) | Kalp kaybı / seviye | Kalpleri biten seviye oranı | İpucu / seviye | 3★ oranı | Çözülme |');
  s.push('|---|---|---|---|---|---|---|---|');
  for (const t of OYUNCU_TIPLERI) {
    const oyun = tum(t, (x) => x.oyun);
    s.push(
      `| ${t} | ${(tum(t, (x) => x.ortSure) / 60).toFixed(1)} | ${sn(ortanca(l.map((v) => v.tipler[t].ortSure)))} | ${(tum(t, (x) => x.ortKalpKaybi) / l.length).toFixed(2)} | ${yuzde(tum(t, (x) => x.kalpBitmeOrani) / l.length)} | ${(tum(t, (x) => x.ortIpucu) / l.length).toFixed(2)} | ${yuzde(tum(t, (x) => x.yildiz[2]) / oyun)} | ${yuzde(tum(t, (x) => x.cozulmeOrani * x.oyun) / oyun)} |`,
    );
  }
  s.push('');
  s.push('## Bulgular');
  s.push('');
  const sira: Bulgu['tur'][] = ['sicrama', 'ucZor', 'duzluk', 'hedefDisi'];
  const sirali = [...bulgular].sort((a, b) => sira.indexOf(a.tur) - sira.indexOf(b.tur));
  if (!sirali.length) s.push('- Bulgu yok.');
  for (const b of sirali) s.push(`- ${bulguMetni(b, l)}`);
  s.push('');
  s.push('Eşikler: sıçrama = komşu seviyeye göre orta süre ×2\'den fazla; düzlük = 5+ ardışık seviye orta süre ±%10 içinde ya da aynı boyut + aynı en zor teknik (±%25); zor = orta süre ≥ dünya ortancası ×1.5 ya da yeni oyuncuda kalp bitme ≥ %25.');
  s.push('');
  s.push('## Ajan 06 için öneriler');
  s.push('');
  const o = oneriler(l, bulgular);
  if (!o.length) s.push('- Öneri yok.');
  for (const x of o) s.push(`- ${x}`);
  s.push('');
  return s.join('\n');
}

function main(): void {
  const hizli = bayrak('hizli') !== undefined;
  const n = hizli ? 3 : Number(bayrak('n') ?? 20);
  const tohum = Number(bayrak('tohum') ?? 29);
  const tekDunya = bayrak('dunya');
  if (!Number.isInteger(n) || n < 1) throw new Error('--n pozitif tamsayı olmalı');

  const egri = JSON.parse(readFileSync(EGRI, 'utf8')) as Egri;
  const dosyalar = readdirSync(SEVIYE_DIZINI)
    .filter((f) => /^dunya-\d+\.json$/.test(f))
    .sort((a, b) => Number(/\d+/.exec(a)![0]) - Number(/\d+/.exec(b)![0]));
  mkdirSync(RAPOR_DIZINI, { recursive: true });
  let cozulemeyen = 0;
  const baslangic = Date.now();

  for (const f of dosyalar) {
    const dd = JSON.parse(readFileSync(join(SEVIYE_DIZINI, f), 'utf8')) as DunyaDosyasi;
    if (tekDunya !== undefined && String(dd.dunya) !== tekDunya) continue;
    const plan = egri.dunyalar.find((d) => d.dunya === dd.dunya);
    const ozetler: SeviyeOzeti[] = [];
    let toplamOyun = 0;
    for (const sv of dd.seviyeler) {
      const no = seviyeNo(sv.id);
      const tipler = {} as SeviyeOzeti['tipler'];
      for (const [ti, tip] of OYUNCU_TIPLERI.entries()) {
        const sonuclar: OyunSonucu[] = [];
        for (let i = 0; i < n; i++) {
          const t = (tohum * 1000003 + kimlikSayisi(sv.id) + ti * 7919 + i * 104729) >>> 0;
          const r = oyna(sv, tip, t);
          if (!r.cozuldu) {
            cozulemeyen++;
            console.error(`ÇÖZÜLEMEDİ: ${sv.id} ${tip} tohum ${t}`);
          }
          sonuclar.push(r);
        }
        toplamOyun += sonuclar.length;
        tipler[tip] = tipOzetle(sonuclar);
      }
      ozetler.push({
        id: sv.id,
        no,
        boyut: `${sv.g}×${sv.y}`,
        kademe: sv.kademe,
        evre: plan?.seviyeler.find((p) => p.no === no)?.evre ?? null,
        planKademe: plan?.seviyeler.find((p) => p.no === no)?.kademe ?? null,
        tipler,
      });
    }
    ozetler.sort((a, b) => a.no - b.no);
    const ad = `${yerelTarih()}-dunya-${dd.dunya}${hizli ? '-hizli' : ''}.md`;
    const yol = join(RAPOR_DIZINI, ad);
    writeFileSync(yol, raporYaz(dd.dunya, ozetler, n, tohum, hizli, toplamOyun));
    const bulgular = butunBulgular(ozetler);
    const say = (t: Bulgu['tur']) => bulgular.filter((b) => b.tur === t).length;
    console.log(
      `Dünya ${dd.dunya}: ${ozetler.length} seviye × 3 tip × ${n} = ${toplamOyun} oyun · sıçrama ${say('sicrama')}, düzlük ${say('duzluk')}, üç zor ${say('ucZor')}, hedef dışı ${say('hedefDisi')} → ${yol}`,
    );
  }
  console.log(`Süre: ${((Date.now() - baslangic) / 1000).toFixed(1)} sn`);
  if (cozulemeyen > 0) {
    console.error(`${cozulemeyen} oyun çözülemedi.`);
    process.exitCode = 1;
  }
}

main();
