// Fener Dostları servis çalışanı (Ajan 19). Derlemede dist/sw.js olarak çıkar (bkz. oyun/vite.config.ts).
// Klasik betik olarak çalışır: derlenmiş çıktıda import/export kalmamalı (swDoldur denetler).
//
// - install: derleme sırasında üretilen dosya listesini sürüm adlı önbelleğe alır. Kendiliğinden etkinleşmez;
//   sayfa güvenli anda BEKLEMEYI_ATLA iletisi gönderince etkinleşir (seviye ortasında dosyalar değişmesin).
// - activate: eski sürüm önbelleklerini siler, açık sayfaları üstlenir.
// - fetch: surum.json her zaman ağdan; uzak/ ağ-önce sonra önbellek; gezinme ağ-önce, çevrimdışıysa index.html;
//   diğer dosyalar önbellek-önce. Eşleşmeler ignoreVary ile yapılır (sunucu "Vary: Origin" gönderirse modül
//   betik istekleri Origin taşıdığı için önbellekte bulunamıyordu; tarayıcıda denenip görüldü).
import { UZAK_ONBELLEK, silinecekOnbellekler } from './liste.ts';
import { BEKLEMEYI_ATLA, gezinmeYedekleri, istekTuru } from './sw-mantik.ts';

const sw = self as unknown as ServiceWorkerGlobalScope;

// Derlemede doldurulur (liste.ts swDoldur). Geliştirme sunucusunda SW kaydedilmez.
const LISTE = '__FD_ONBELLEK_LISTESI__' as unknown as string[];
const AD = '__FD_ONBELLEK_ADI__' as string;

/** Gezinmede ağ bu süreden uzun sürerse önbellekteki sayfa verilir. */
const GEZINME_BEKLEME_MS = 4000;

function tamYol(goreli: string): string {
  return new URL(goreli, sw.registration.scope).href;
}

sw.addEventListener('install', (olay) => {
  olay.waitUntil(
    (async () => {
      const onbellek = await caches.open(AD);
      // Her dosya HTTP önbelleğini atlayarak alınır; biri bile gelmezse kurulum başarısız olur ve eski SW kalır.
      await Promise.all(
        LISTE.map(async (g) => {
          const yanit = await fetch(new Request(tamYol(g), { cache: 'reload' }));
          if (!yanit.ok) throw new Error(`${g}: ${yanit.status}`);
          await onbellek.put(tamYol(g), yanit);
        }),
      );
      // İlk kurulumda bekleyecek eski sürüm yoktur; hemen etkinleş.
      if (!sw.registration.active) await sw.skipWaiting();
    })(),
  );
});

sw.addEventListener('activate', (olay) => {
  olay.waitUntil(
    (async () => {
      const adlar = await caches.keys();
      await Promise.all(silinecekOnbellekler(adlar, AD).map((ad) => caches.delete(ad)));
      await sw.clients.claim();
    })(),
  );
});

sw.addEventListener('message', (olay) => {
  const veri = olay.data as { tur?: unknown } | null;
  if (veri && veri.tur === BEKLEMEYI_ATLA) void sw.skipWaiting();
});

async function surumAgdan(istek: Request): Promise<Response> {
  try {
    return await fetch(istek, { cache: 'no-store' });
  } catch {
    return new Response('', { status: 503, statusText: 'cevrimdisi' });
  }
}

async function agOnce(istek: Request): Promise<Response> {
  try {
    const yanit = await fetch(istek, { cache: 'no-cache' });
    if (yanit.ok) {
      const onbellek = await caches.open(UZAK_ONBELLEK);
      await onbellek.put(istek, yanit.clone());
    }
    return yanit;
  } catch {
    const eski = await caches.match(istek, { ignoreSearch: true, ignoreVary: true });
    return eski ?? new Response('', { status: 503, statusText: 'cevrimdisi' });
  }
}

async function onbellektenSayfa(url: string): Promise<Response | undefined> {
  const onbellek = await caches.open(AD);
  for (const g of gezinmeYedekleri(url, sw.registration.scope)) {
    const y = await onbellek.match(tamYol(g), { ignoreVary: true });
    if (y) return y;
  }
  return undefined;
}

async function gezinme(istek: Request): Promise<Response> {
  const ag = fetch(istek);
  const zaman = new Promise<null>((coz) => setTimeout(() => coz(null), GEZINME_BEKLEME_MS));
  try {
    const yanit = await Promise.race([ag, zaman]);
    if (yanit && yanit.ok) return yanit;
  } catch {
    // çevrimdışı
  }
  const eski = await onbellektenSayfa(istek.url);
  if (eski) return eski;
  return ag; // önbellekte yoksa ağın sonucunu (ya da hatasını) bekle
}

async function onbellekOnce(istek: Request): Promise<Response> {
  const onbellek = await caches.open(AD);
  const eski = (await onbellek.match(istek, { ignoreSearch: true, ignoreVary: true })) ?? (await caches.match(istek, { ignoreVary: true }));
  if (eski) return eski;
  return fetch(istek);
}

sw.addEventListener('fetch', (olay) => {
  const istek = olay.request;
  const tur = istekTuru(istek.url, istek.method, istek.mode, sw.registration.scope);
  if (tur === 'dokunma') return;
  if (tur === 'surum') olay.respondWith(surumAgdan(istek));
  else if (tur === 'uzak') olay.respondWith(agOnce(istek));
  else if (tur === 'gezinme') olay.respondWith(gezinme(istek));
  else olay.respondWith(onbellekOnce(istek));
});
