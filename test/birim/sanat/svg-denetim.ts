// Sanat testleri için küçük SVG denetçisi (paket kullanmadan).
// Dengeli XML, tek kök <svg>, xmlns, dış başvuru yokluğu ve yinelenmeyen id'ler.

/** SVG dizesindeki sorunları döndürür; boş dizi = geçerli. */
export function svgSorunlari(svg: string): string[] {
  const sorun: string[] = [];
  if (!svg.startsWith('<svg ')) sorun.push('kök <svg> değil');
  if (!/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) sorun.push('xmlns yok');
  if (!/viewBox="[\d.\s-]+"/.test(svg)) sorun.push('viewBox yok');

  // Dış başvuru: url(#id) dışında url(), href'te # dışında değer, @import, betik, gömülü yabancı nesne.
  for (const m of svg.matchAll(/url\(([^)]*)\)/g)) if (!m[1]!.trim().startsWith('#')) sorun.push(`dış url: ${m[0]}`);
  for (const m of svg.matchAll(/(?:xlink:)?href="([^"]*)"/g)) if (!m[1]!.startsWith('#')) sorun.push(`dış href: ${m[1]}`);
  if (/@import|<script|<foreignObject|<image\b|javascript:|on\w+="/i.test(svg)) sorun.push('yasak içerik');
  if (/<text\b/.test(svg)) sorun.push('yazı tipine bağlı <text>');

  // Etiket dengesi.
  const yigin: string[] = [];
  let kokSayisi = 0;
  const etiket = /<(\/?)([A-Za-z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g;
  let son = 0;
  let m: RegExpExecArray | null;
  while ((m = etiket.exec(svg))) {
    const arada = svg.slice(son, m.index);
    if (/[<>]/.test(arada)) sorun.push(`çözümlenemeyen parça: ${arada.slice(0, 40)}`);
    son = etiket.lastIndex;
    const [, kapanis, ad, , kendinden] = m;
    if (kapanis) {
      const ust = yigin.pop();
      if (ust !== ad) sorun.push(`</${ad}> beklenmiyordu (açık: ${ust ?? 'yok'})`);
    } else if (!kendinden) {
      if (yigin.length === 0) kokSayisi++;
      yigin.push(ad!);
    } else if (yigin.length === 0) kokSayisi++;
  }
  if (/[<>]/.test(svg.slice(son))) sorun.push('sonda çözümlenemeyen parça');
  if (yigin.length) sorun.push(`kapanmamış: ${yigin.join(',')}`);
  if (kokSayisi !== 1) sorun.push(`kök öğe sayısı ${kokSayisi}`);

  // Yinelenen id (aynı belgeye birden çok SVG gömülünce sorun olur; tek SVG içinde de olmamalı).
  const idler = [...svg.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  const gorulen = new Set<string>();
  for (const id of idler) {
    if (gorulen.has(id!)) sorun.push(`yinelenen id: ${id}`);
    gorulen.add(id!);
  }
  // url(#x) başvuruları tanımlı olmalı.
  for (const r of svg.matchAll(/url\(#([^)]+)\)/g)) if (!gorulen.has(r[1]!)) sorun.push(`tanımsız başvuru: #${r[1]}`);
  return sorun;
}
