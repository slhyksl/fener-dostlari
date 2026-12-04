# Güncelleme, çevrimdışı ve uzak içerik (Ajan 19)

Tek giriş noktası `index.ts`. Şartname 4.1, 4.2, 2.6 (`/gunluk`).

## Açılışta (arayüz bağlar; Ajan 17)
```ts
import { guncellemeBaslat, acilisYenilikleri, ayarYukle, etkinlikleriYukle, bugununGunlugu, gunlukIstendi } from '../guncelleme/index.ts';

// 1) Yenilikler penceresi (kayıt yüklendikten sonra)
const { yenilikler, isaretle } = acilisYenilikleri(yonetici.kayit.sonSurumGoruldu, aktifDil());
if (yenilikler) yeniliklerPenceresiniAc(yenilikler);            // { surum, tarih, maddeler[] }
if (isaretle) yonetici.degistir((k) => { k.sonSurumGoruldu = isaretle; });

// 2) Otomatik güncelleme (asla hata atmaz)
const guncelleme = guncellemeBaslat({
  guvenliMi: () => !uygulama.seviyeOrtasinda(),   // seviye ortası ya da açık pencere varken false
  hemenYaz: () => yonetici.hemenYaz(),
});
// seviye bitiş ekranı açılınca: guncelleme.guvenliAnBildir();

// 3) Uzak içerik (her biri { veri, kaynak: 'ag'|'sonIyi'|'gomulu'|'yok', sorunlar })
const ayar = await ayarYukle();
const etkinlikler = await etkinlikleriYukle();
const gunluk = await bugununGunlugu();                 // null olabilir (paket yok)

// 4) /gunluk
if (gunlukIstendi(location.href)) { /* bugünün Kolay bulmacasını aç; history.replaceState ile gunlukIsaretiniKaldir */ }
```

## Akış
- `surum.json` açılışta ve 10 dakikada bir (önbelleksiz) çekilir. Yerel sürüm derleme anında gömülür (`__OYUN_SURUM__`, vite.config `define`).
- Uzaktaki sürüm büyükse `registration.update()`; yeni SW kurulur ve **bekler** (kendiliğinden etkinleşmez).
- Bekleyen SW varken `guvenliMi()` her 3 sn'de bir sorulur. Doğru olunca: `hemenYaz()` → SW'ye `fd-beklemeyi-atla` → `controllerchange` → `location.reload()`.
  `hemenYaz` hata atarsa yenileme yapılmaz.
- SW yoksa (eski tarayıcı / geliştirme) güvenli anda düz yenileme; aynı hedef sürüme oturumda bir kez.
- Yenilemeden sonra yeni derleme açılır; `acilisYenilikleri` kayıttaki `sonSurumGoruldu` daha eskiyse yenilikleri döndürür.
  İlk kurulumda (`null`) pencere açılmaz ama sürüm işaretlenir.

## Servis çalışanı (`sw.ts` → `dist/sw.js`)
- Kurulum: derlemede üretilen liste (`liste.ts` `onbellekListesi`) `fd-surum-<sürüm>-<içerik özeti>` önbelleğine alınır.
  Dışarıda: `sw.js`, `surum.json`, `*.map`, `uzak/gunluk/`.
- Etkinleşme: eski `fd-surum-*` önbellekleri silinir; `fd-uzak` korunur.
- `surum.json`: her zaman ağdan, `no-store`; çevrimdışıysa 503.
- `uzak/`: ağ-önce (başarılı yanıt `fd-uzak` önbelleğine), çevrimdışıysa önbellek.
- Gezinme: ağ-önce (4 sn), çevrimdışıysa önbellekteki sayfa (`gunluk/` → `gunluk/index.html`, diğerleri → `index.html`).
- Diğer dosyalar: önbellek-önce. Eşleşmeler `ignoreVary` ile (sunucu `Vary: Origin` gönderebilir).
- `sw.ts` yalnızca `liste.ts` ve `sw-mantik.ts`'i içe aktarır. **Oyun kodu bu iki dosyayı içe aktarmamalı**; yoksa ortak parça oluşur ve
  derleme `swDoldur` hatasıyla durur (klasik SW modül yükleyemez).

## /gunluk
`oyun/public/gunluk/index.html` → `dist/gunluk/index.html`: oyunu `../?gunluk=1` ile açan, metinsiz yönlendirme. Çevrimdışı da çalışır.
Paylaşım bağlantısı: `gunlukAdresi()` (`VITE_OYUN_ADRESI` derleme ayarı ya da sayfanın adresi).

## Sürüm yayınlamak (Ajan 22)
`npm run surum -- 0.3.0 "Türkçe yenilik" "English news" ["tr 2" "en 2" ...]` → `oyun/public/surum.json`, `package.json`,
`package-lock.json` (yalnız kök sürüm), `DEGISIKLIKLER.md`. Yeni sürüm şimdikinden büyük olmalı.

## Uzak içerik
Şemalar: `uzak/SEMA.md`. Son iyi kopya `localStorage` `fd.uzak:<anahtar>` (kayda girmez).
