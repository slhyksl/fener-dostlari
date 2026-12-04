// Kayıt depoları (Ajan 16): IndexedDB → localStorage → bellek, sessizce düşerek.

/** Anahtar → metin deposu. Bütün yazımlar tek işlemde (atomik olabildiğince) yapılır. */
export interface KayitDeposu {
  readonly tur: 'indexeddb' | 'yerel' | 'bellek';
  oku(anahtar: string): Promise<string | null>;
  yaz(girdiler: ReadonlyArray<readonly [string, string]>): Promise<void>;
  anahtarlar(): Promise<string[]>;
}

/** Bellek içi depo (test ve son çare). */
export class BellekDeposu implements KayitDeposu {
  readonly tur = 'bellek' as const;
  readonly veri = new Map<string, string>();
  /** Test için: true iken yazım hata atar. */
  yazimBozuk = false;
  async oku(anahtar: string): Promise<string | null> {
    return this.veri.get(anahtar) ?? null;
  }
  async yaz(girdiler: ReadonlyArray<readonly [string, string]>): Promise<void> {
    if (this.yazimBozuk) throw new Error('yazım başarısız');
    for (const [k, v] of girdiler) this.veri.set(k, v);
  }
  async anahtarlar(): Promise<string[]> {
    return [...this.veri.keys()];
  }
}

/** Storage arayüzünün kullandığımız kısmı. */
type DepolamaBenzeri = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

const YEREL_ONEK = 'fd.kayit:';

/** localStorage deposu. Anahtarlar `fd.kayit:` önekiyle saklanır. */
export class YerelDepo implements KayitDeposu {
  readonly tur = 'yerel' as const;
  private readonly d: DepolamaBenzeri;
  constructor(d: DepolamaBenzeri) {
    this.d = d;
  }
  /** Depolama kullanılabilir mi (gizli pencerede setItem hata atabilir)? */
  static kullanilabilir(d: DepolamaBenzeri | undefined | null): d is DepolamaBenzeri {
    if (!d) return false;
    try {
      const k = `${YEREL_ONEK}__deneme`;
      d.setItem(k, '1');
      d.removeItem(k);
      return true;
    } catch {
      return false;
    }
  }
  async oku(anahtar: string): Promise<string | null> {
    return this.d.getItem(YEREL_ONEK + anahtar);
  }
  async yaz(girdiler: ReadonlyArray<readonly [string, string]>): Promise<void> {
    for (const [k, v] of girdiler) this.d.setItem(YEREL_ONEK + k, v);
  }
  async anahtarlar(): Promise<string[]> {
    const s: string[] = [];
    for (let i = 0; i < this.d.length; i++) {
      const k = this.d.key(i);
      if (k?.startsWith(YEREL_ONEK)) s.push(k.slice(YEREL_ONEK.length));
    }
    return s;
  }
}

const VT_AD = 'fener-dostlari';
const VT_SURUM = 1;
const DEPO_AD = 'kayit';

function istek<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((coz, red) => {
    r.onsuccess = () => coz(r.result);
    r.onerror = () => red(r.error);
  });
}

/** IndexedDB deposu: tek veritabanı, tek nesne deposu, anahtar → metin. */
export class IndexedDbDeposu implements KayitDeposu {
  readonly tur = 'indexeddb' as const;
  private readonly vt: IDBDatabase;
  private constructor(vt: IDBDatabase) {
    this.vt = vt;
  }

  /** Veritabanını açar; açılamazsa ya da `zamanAsimiMs` içinde yanıt gelmezse reddeder. */
  static ac(fabrika: IDBFactory, zamanAsimiMs = 3000): Promise<IndexedDbDeposu> {
    return new Promise((coz, red) => {
      let bitti = false;
      const zaman = setTimeout(() => {
        if (!bitti) {
          bitti = true;
          red(new Error('IndexedDB zaman aşımı'));
        }
      }, zamanAsimiMs);
      let r: IDBOpenDBRequest;
      try {
        r = fabrika.open(VT_AD, VT_SURUM);
      } catch (e) {
        clearTimeout(zaman);
        red(e);
        return;
      }
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains(DEPO_AD)) r.result.createObjectStore(DEPO_AD);
      };
      r.onsuccess = () => {
        clearTimeout(zaman);
        if (bitti) {
          r.result.close();
          return;
        }
        bitti = true;
        coz(new IndexedDbDeposu(r.result));
      };
      r.onerror = () => {
        clearTimeout(zaman);
        if (!bitti) {
          bitti = true;
          red(r.error);
        }
      };
      r.onblocked = () => {
        /* başka sekme eski sürümü tutuyor; zaman aşımı karar verir */
      };
    });
  }

  async oku(anahtar: string): Promise<string | null> {
    const t = this.vt.transaction(DEPO_AD, 'readonly');
    const v = await istek(t.objectStore(DEPO_AD).get(anahtar));
    return typeof v === 'string' ? v : null;
  }

  yaz(girdiler: ReadonlyArray<readonly [string, string]>): Promise<void> {
    return new Promise((coz, red) => {
      const t = this.vt.transaction(DEPO_AD, 'readwrite');
      const d = t.objectStore(DEPO_AD);
      for (const [k, v] of girdiler) d.put(v, k);
      t.oncomplete = () => coz();
      t.onerror = () => red(t.error);
      t.onabort = () => red(t.error ?? new Error('IndexedDB işlemi iptal edildi'));
    });
  }

  async anahtarlar(): Promise<string[]> {
    const t = this.vt.transaction(DEPO_AD, 'readonly');
    const k = await istek(t.objectStore(DEPO_AD).getAllKeys());
    return k.filter((x): x is string => typeof x === 'string');
  }
}

/** Ortam kaynakları (testte enjekte edilir). */
export interface DepoOrtami {
  indexedDB?: IDBFactory | null;
  localStorage?: DepolamaBenzeri | null;
}

function tarayiciOrtami(): DepoOrtami {
  const g = globalThis as { indexedDB?: IDBFactory; localStorage?: Storage };
  let yerel: Storage | null = null;
  try {
    yerel = g.localStorage ?? null; // bazı tarayıcılarda erişim bile hata atar
  } catch {
    yerel = null;
  }
  return { indexedDB: g.indexedDB ?? null, localStorage: yerel };
}

/** En iyi kullanılabilir depoyu seçer: IndexedDB → localStorage → bellek. Asla hata atmaz. */
export async function depoSec(ortam: DepoOrtami = tarayiciOrtami()): Promise<KayitDeposu> {
  if (ortam.indexedDB) {
    try {
      return await IndexedDbDeposu.ac(ortam.indexedDB);
    } catch {
      /* gizli pencere vb.: sessizce düş */
    }
  }
  if (YerelDepo.kullanilabilir(ortam.localStorage)) return new YerelDepo(ortam.localStorage);
  return new BellekDeposu();
}
