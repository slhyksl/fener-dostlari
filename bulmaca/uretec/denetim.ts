// Tek seviyenin kanıtı (şema + tek çözüm + çözüm eşleşmesi + tahminsiz çözüm + kademe). Saf TypeScript;
// hem `seviye:dogrula` aracı hem testler hem de ileride uzaktan gelen içerik denetimi kullanır.
import { coz, cozumSay, cozumuDiziyeCevir } from '../cozucu/kesin.ts';
import { insanCoz } from '../cozucu/insan.ts';
import { kisitModeliKur } from '../kisit.ts';
import { gecerliKarakter, seviyeAyristir, type Seviye } from '../model.ts';

/** Seviyeyi denetler; boş dizi = geçti. Her eleman okunur bir hata cümlesidir (geliştirici için). */
export function seviyeDenetle(s: Seviye): string[] {
  const h: string[] = [];
  if (!s || typeof s !== 'object') return ['kayıt nesne değil'];
  if (typeof s.id !== 'string' || s.id === '') h.push('id yok');
  if (!Number.isInteger(s.tohum)) h.push('tohum tamsayı değil');
  if (!Number.isInteger(s.g) || !Number.isInteger(s.y) || s.g < 5 || s.g > 10 || s.y < 5 || s.y > 10) h.push('boyut 5–10 aralığında değil');
  if (!Array.isArray(s.tahta) || s.tahta.length !== s.y) h.push('tahta satır sayısı y değil');
  else
    s.tahta.forEach((satir, r) => {
      if (typeof satir !== 'string' || satir.length !== s.g) h.push(`satır ${r} uzunluğu g değil`);
      else for (const ch of satir) if (!gecerliKarakter(ch)) h.push(`satır ${r}: geçersiz karakter '${ch}'`);
    });
  if (!Number.isInteger(s.kademe) || s.kademe < 1 || s.kademe > 10) h.push('kademe 1–10 değil');
  if (!s.teknikler || typeof s.teknikler !== 'object') h.push('teknikler yok');
  if (typeof s.cozum !== 'string' || s.cozum.length !== s.g * s.y) h.push('cozum uzunluğu g×y değil');
  if (s.mumlar && s.renkli) h.push('mum ve renkli aynı seviyede olamaz');
  if (s.verilen !== undefined) {
    if (typeof s.verilen !== 'string' || s.verilen.length !== s.g * s.y) h.push('verilen uzunluğu g×y değil');
    else if (typeof s.cozum === 'string' && s.cozum.length === s.verilen.length) {
      for (let i = 0; i < s.verilen.length; i++) {
        if (s.verilen[i] !== '.' && s.verilen[i] !== s.cozum[i]) {
          h.push(`verilen çözümün parçası değil (hücre ${i})`);
          break;
        }
      }
      if (s.verilen === s.cozum) h.push('verilen bütün çözümü kapsıyor, oyuncuya hamle kalmıyor');
    }
  }
  if (h.length) return h;

  let km;
  try {
    km = kisitModeliKur(seviyeAyristir(s));
  } catch (e) {
    return [`ayrıştırılamadı: ${(e as Error).message}`];
  }
  const n = cozumSay(km, 2);
  if (n !== 1) {
    const ek = s.verilen !== undefined ? ' (verilenlerle birlikte)' : '';
    h.push((n === 0 ? 'çözümü yok' : 'birden çok çözümü var') + ek);
    return h;
  }
  const c = coz(km)!;
  const dizi = cozumuDiziyeCevir(km, c);
  if (dizi !== s.cozum) h.push(`cozum eşleşmiyor (beklenen ${dizi})`);
  const insan = insanCoz(km);
  if (!insan.cozuldu) h.push('T1–T5 ile tahminsiz çözülemiyor');
  else {
    const insanDizi = cozumuDiziyeCevir(km, Array.from(insan.durum.keys()).filter((i) => insan.durum[i] === 1));
    if (insanDizi !== dizi) h.push('insan çözücüsü başka bir çözüme vardı');
  }
  if (insan.kademe !== s.kademe) h.push(`kademe ${s.kademe} yazılı, hesaplanan ${insan.kademe}`);
  const a = JSON.stringify(Object.entries(s.teknikler).sort());
  const b = JSON.stringify(Object.entries(insan.teknikler).sort());
  if (a !== b) h.push(`teknikler ${a} yazılı, hesaplanan ${b}`);
  return h;
}
