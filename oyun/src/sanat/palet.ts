// Fener Dostları renk paleti (Ajan 24). Kaynak: sanat/STIL.md.
// Yalnızca silinebilir TypeScript: enum/namespace yok.

/** Bütün dünyalarda aynı kalan ortak renkler. */
export const ORTAK = {
  /** Kontur ve göz bebeği için koyu mürdüm (saf siyah kullanılmaz). */
  murekkep: '#2a2238',
  /** Açık metin (koyu zemin üstünde). */
  metinAcik: '#f7f0e3',
  /** Koyu metin (açık zemin üstünde). */
  metinKoyu: '#2a2238',
  /** Fener ışığı ana tonu. */
  fenerIsik: '#ffd76a',
  /** Fener camının en parlak çekirdeği. */
  fenerCekirdek: '#fff6d2',
  /** Fener halesinin dış tonu (saydamlıkla kullanılır). */
  fenerHale: '#ffb648',
  /** Göz parıltısı (beyaz). */
  parilti: '#ffffff',
  /** Yanak allığı. */
  yanak: '#ff8fa3',
  /** Arayüz vurgusu (nane). */
  vurgu: '#7fe0c8',
  /** Hata / şaşırma rengi (mercan). Her zaman bir şekille birlikte kullanılır. */
  hata: '#ff7a6b',
  /** Başarı / tamam (taze yaprak). Her zaman bir şekille birlikte kullanılır. */
  basari: '#9be07f',
  /** Renkli fener A: gök mavisi, YUVARLAK cam. */
  renkA: '#45b7f0',
  renkAAcik: '#bfe8ff',
  /** Renkli fener B: kehribar turuncu, ELMAS cam. */
  renkB: '#ff9a3c',
  renkBAcik: '#ffe0bd',
  /** Not yaprağı. */
  notYaprak: '#8fd17a',
  notYaprakKoyu: '#4f8f45',
} as const;

/** Bir dünyanın bütün ortam renkleri. */
export interface DunyaPaleti {
  no: number;
  /** İç ad (oyuncu metni değil; oyuncu adı dil dosyasından gelir). */
  kod: string;
  gokUst: string;
  gokAlt: string;
  /** Yakın ağaç siluetleri. */
  siluet: string;
  /** Uzak ağaç siluetleri. */
  siluetUzak: string;
  yildiz: string;
  /** Tahtanın arkasındaki zemin (kareler arası boşluk). */
  zemin: string;
  karanlikKare: string;
  karanlikKenar: string;
  /** Karanlık karedeki çimen/doku lekeleri. */
  karanlikDoku: string;
  aydinlikKare: string;
  aydinlikAcik: string;
  aydinlikKenar: string;
  aydinlikDoku: string;
  /** Çalı/bitki engeli. */
  engel: string;
  engelKoyu: string;
  engelAcik: string;
  /** Kaya engeli. */
  kaya: string;
  kayaKoyu: string;
  kayaAcik: string;
  /** Kütük (sayılı kütük dahil). */
  kutuk: string;
  kutukKoyu: string;
  /** Kütüğün düz üst yüzü (sayı bunun üstüne yazılır). */
  kutukUst: string;
  /** Kütük sayısının rengi (kutukUst üstünde yüksek karşıtlık). */
  kutukSayi: string;
  /** Dünyaya özgü öğe (su, kristal, kar, çit...). */
  ozel: string;
  ozelAcik: string;
  /** Dünyanın vurgu rengi (arayüz, parçacık). */
  vurgu: string;
}

const ortakAydinlik = {
  aydinlikKare: '#f6c56b',
  aydinlikAcik: '#ffe7a8',
  aydinlikKenar: '#df9f4d',
  aydinlikDoku: '#e8ad55',
};

/** 8 dünyanın paletleri. Anahtar: dünya numarası (1–8). */
export const DUNYA_PALETLERI: Readonly<Record<number, DunyaPaleti>> = {
  1: {
    no: 1, kod: 'ates-bocegi-ormani',
    gokUst: '#11163a', gokAlt: '#2b2f62', siluet: '#0c1030', siluetUzak: '#1a1f4a', yildiz: '#fff3c4',
    zemin: '#171c3c', karanlikKare: '#283056', karanlikKenar: '#363f6d', karanlikDoku: '#323b66',
    ...ortakAydinlik,
    engel: '#2f6450', engelKoyu: '#1e4236', engelAcik: '#4c8a68',
    kaya: '#5b5f86', kayaKoyu: '#3d4066', kayaAcik: '#7d82a8',
    kutuk: '#8a5a3c', kutukKoyu: '#5e3b27', kutukUst: '#f0d4a0', kutukSayi: '#3a2418',
    ozel: '#b8f06a', ozelAcik: '#e6ffb8', vurgu: '#b8f06a',
  },
  2: {
    no: 2, kod: 'nilufer-golu',
    gokUst: '#0d1e33', gokAlt: '#1c4558', siluet: '#08182a', siluetUzak: '#143246', yildiz: '#e9f7ff',
    zemin: '#122a3c', karanlikKare: '#203f58', karanlikKenar: '#2d536e', karanlikDoku: '#294b66',
    ...ortakAydinlik,
    engel: '#2f7a62', engelKoyu: '#1d5243', engelAcik: '#56a383',
    kaya: '#55708a', kayaKoyu: '#394f66', kayaAcik: '#7f9cb5',
    kutuk: '#86603f', kutukKoyu: '#5a3f29', kutukUst: '#efd6a6', kutukSayi: '#3a2418',
    ozel: '#3fa9cf', ozelAcik: '#a8e4f5', vurgu: '#ff9fc2',
  },
  3: {
    no: 3, kod: 'baykus-korusu',
    gokUst: '#17122e', gokAlt: '#3b2b58', siluet: '#100c22', siluetUzak: '#261d42', yildiz: '#f5e8ff',
    zemin: '#1d1736', karanlikKare: '#2f2750', karanlikKenar: '#3e3466', karanlikDoku: '#382f5e',
    ...ortakAydinlik,
    engel: '#3f6440', engelKoyu: '#29452b', engelAcik: '#62895c',
    kaya: '#625a80', kayaKoyu: '#433d5e', kayaAcik: '#8a82a8',
    kutuk: '#7d5538', kutukKoyu: '#523623', kutukUst: '#eed2a0', kutukSayi: '#3a2418',
    ozel: '#a98455', ozelAcik: '#e4cfa8', vurgu: '#c9a7ff',
  },
  4: {
    no: 4, kod: 'kristal-magara',
    gokUst: '#0f0c22', gokAlt: '#2a2350', siluet: '#09071a', siluetUzak: '#1c1838', yildiz: '#bff0ff',
    zemin: '#151231', karanlikKare: '#28284f', karanlikKenar: '#363766', karanlikDoku: '#31315c',
    ...ortakAydinlik,
    engel: '#4f6f78', engelKoyu: '#334a52', engelAcik: '#77979f',
    kaya: '#4d4b7c', kayaKoyu: '#33315a', kayaAcik: '#716fa3',
    kutuk: '#7a5a48', kutukKoyu: '#523b2f', kutukUst: '#ecd4ad', kutukSayi: '#3a2418',
    ozel: '#8fe3ff', ozelAcik: '#e2f8ff', vurgu: '#8fe3ff',
  },
  5: {
    no: 5, kod: 'kar-koyu',
    gokUst: '#13203e', gokAlt: '#36517c', siluet: '#0d1730', siluetUzak: '#22365a', yildiz: '#ffffff',
    zemin: '#192a4a', karanlikKare: '#2c4064', karanlikKenar: '#3b5279', karanlikDoku: '#e8f1ff',
    aydinlikKare: '#ffcf86', aydinlikAcik: '#fff0cf', aydinlikKenar: '#e6a75a', aydinlikDoku: '#fff7e6',
    engel: '#3c6b5c', engelKoyu: '#26473d', engelAcik: '#f2f7ff',
    kaya: '#8a9ab6', kayaKoyu: '#5f6f8c', kayaAcik: '#f2f7ff',
    kutuk: '#80583d', kutukKoyu: '#563a28', kutukUst: '#f1d8a8', kutukSayi: '#3a2418',
    ozel: '#ffffff', ozelAcik: '#dceaff', vurgu: '#a8e0ff',
  },
  6: {
    no: 6, kod: 'ruzgarli-tepe',
    gokUst: '#161f38', gokAlt: '#3d4c62', siluet: '#0f172a', siluetUzak: '#263449', yildiz: '#fff1d0',
    zemin: '#1b2538', karanlikKare: '#2d3b4e', karanlikKenar: '#3b4b60', karanlikDoku: '#36475a',
    ...ortakAydinlik,
    engel: '#4f7442', engelKoyu: '#34502c', engelAcik: '#76a062',
    kaya: '#6c7080', kayaKoyu: '#4a4e5c', kayaAcik: '#9599a8',
    kutuk: '#8a5f3e', kutukKoyu: '#5d3f29', kutukUst: '#f0d6a3', kutukSayi: '#3a2418',
    ozel: '#c8925a', ozelAcik: '#f0cf9e', vurgu: '#ffcf5e',
  },
  7: {
    no: 7, kod: 'kovuk-vadisi',
    gokUst: '#1b1424', gokAlt: '#4a3140', siluet: '#120d18', siluetUzak: '#2e2030', yildiz: '#ffe6d0',
    zemin: '#21182a', karanlikKare: '#34293e', karanlikKenar: '#44364f', karanlikDoku: '#3e3149',
    ...ortakAydinlik,
    engel: '#7a5a2e', engelKoyu: '#53391b', engelAcik: '#a8813f',
    kaya: '#6a5a6e', kayaKoyu: '#4a3d4e', kayaAcik: '#918096',
    kutuk: '#7a4f33', kutukKoyu: '#4f3120', kutukUst: '#efd0a0', kutukSayi: '#3a2418',
    ozel: '#5a3a28', ozelAcik: '#a8774f', vurgu: '#ff9f5a',
  },
  8: {
    no: 8, kod: 'kuzey-isiklari-adasi',
    gokUst: '#08172a', gokAlt: '#163d4c', siluet: '#06111f', siluetUzak: '#12303f', yildiz: '#e8fff6',
    zemin: '#0f2233', karanlikKare: '#1f394e', karanlikKenar: '#2c4b63', karanlikDoku: '#d9f2ff',
    aydinlikKare: '#f8d38a', aydinlikAcik: '#fff1cf', aydinlikKenar: '#e2a75a', aydinlikDoku: '#fff6e0',
    engel: '#2f6a66', engelKoyu: '#1d4644', engelAcik: '#e6f7ff',
    kaya: '#8fbccc', kayaKoyu: '#5d8c9c', kayaAcik: '#e6f7ff',
    kutuk: '#7d5a42', kutukKoyu: '#523a2b', kutukUst: '#efd8b0', kutukSayi: '#3a2418',
    ozel: '#a9e4f2', ozelAcik: '#effcff', vurgu: '#6ff0c0',
  },
};

/** Dünya numarasına göre palet; geçersiz numarada Dünya 1 paleti döner. */
export function dunyaPaleti(dunya: number): DunyaPaleti {
  return DUNYA_PALETLERI[dunya] ?? DUNYA_PALETLERI[1]!;
}

/** Sistem yazı tipi yığını (dış yazı tipi yüklenmez). */
export const YAZI_TIPI =
  'ui-rounded, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';

/** İki hex rengi t oranında karıştırır (0 = a, 1 = b). */
export function karistir(a: string, b: string, t: number): string {
  const ca = hexCoz(a);
  const cb = hexCoz(b);
  const k = (i: number): string =>
    Math.round(ca[i]! + (cb[i]! - ca[i]!) * t).toString(16).padStart(2, '0');
  return `#${k(0)}${k(1)}${k(2)}`;
}

/** Konturda kullanılan koyulaştırma: rengi mürekkebe doğru çeker. */
export function koyulastir(renk: string, t = 0.45): string {
  return karistir(renk, ORTAK.murekkep, t);
}

/** Rengi beyaza doğru açar. */
export function aclastir(renk: string, t = 0.4): string {
  return karistir(renk, '#ffffff', t);
}

function hexCoz(h: string): [number, number, number] {
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
