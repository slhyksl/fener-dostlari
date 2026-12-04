# Ses modülü (Ajan 18)

Bütün sesler Web Audio API ile **kodla sentezlenir**; dış ses dosyası, paket ya da lisanslı varlık yoktur (şartname 2.10). Web Audio olmayan ortamda (Node testleri, eski tarayıcı) her fonksiyon sessizce hiçbir şey yapmaz. Oyuncuya görünen metin yoktur.

## Dosyalar
| Dosya | Görev |
|---|---|
| `index.ts` | Dışa açık API (aşağıda). Tekil motor + müzik çalar. |
| `motor.ts` | Tek `AudioContext`; ilk dokunuşta açılır, sayfa gizlenince askıya alınır. Zincir: efekt/müzik kazancı → ana kazanç → hafif sıkıştırıcı (−16 dB, 4:1) → hoparlör. |
| `efektler.ts` | 12 efekt tarifi + aynı anda ses sınırı. |
| `muzik.ts` | Dünya müziği çalar: 100 ms'de bir uyanıp 0.4 sn ileriyi planlar, yumuşak dünya geçişi, seviye sonu yükselişi. |
| `plan.ts` | **Saf**, tohumlu ölçü planlayıcısı ve 8 dünyanın müzik profili (`tasarim/dunya.md`). |
| `tini.ts` | Sentez yapı taşları (tınılar, ped, gürültü, perde kaydırma). |
| `sinir.ts` | Saf aynı anda ses sınırı ve kısma mantığı. |
| `nota.ts` | MIDI/Hz, dizi basamağı, tohumlu rastgele, düzey eğrisi. |

## API
```ts
import { sesKur, sesAyarlariniUygula, oynat, olayiSeslendir, muzikBaslat, muzikDurdur, muzikYukselis, sesDuzeyi, muzikDuzeyi } from '../ses/index.ts';

sesKur();                                   // uygulama açılışında bir kez (ilk dokunuşu dinler)
sesAyarlariniUygula(kayit.ayarlar);         // { ses: 0..1, muzik: 0..1 }
oynat('fenerKondu', { adim: yeniAydinlanan }); // seçenekler: adim, perde (yarım ses), guc (0..1), gecikme (sn)
muzikBaslat(dunyaNo);                       // 1..8; aynı dünya çalıyorsa dokunmaz; dışındakiler kuşatılır (Sonsuz Orman)
muzikYukselis();                            // seviye bitti: müzik ≈2.4 sn kabarır
sesDuzeyi(0);  muzikDuzeyi(0);              // ayrı ayrı kapatma (müzik 0 iken planlayıcı da durur, CPU harcanmaz)
olayiSeslendir(olay);                       // OyunOlayi → varsayılan ses (+ cozuldu'da müzik yükselişi)
```
İlk dokunuştan önce istenen efektler **atlanır** (tarayıcı kuralı); istenen müzik ise kilit açılınca kendiliğinden başlar.

## Hangi olayda hangi ses (bağlayacak: Ajan 13 tahta, Ajan 17 arayüz)
| Oyun anı | Çağrı | Kim bağlar | Not |
|---|---|---|---|
| Fener/mum kondu (`kondu`) | `oynat('fenerKondu', { adim: n })` | 13 | `n` = bu parçayla yeni aydınlanan hücre sayısı; perde onunla yükselir (kurallar §7). Bilinmiyorsa `adim` verilmez. |
| Işık hücreye girdi | `oynat('isik', { adim: i, gecikme: i * kareMs / 1000 })` | 13 | `i` = ışının hücreye giriş sırası. Hepsini ışın başlarken **gecikme** ile tek seferde planlamak setTimeout titremesini önler. Aynı anda en fazla 4 ışık sesi; üst üste binenler kısılır. Hareket azaltma açıkken (akış 0 ms) yalnızca `fenerKondu` çalın, `isik` çağırmayın. |
| Fener kaldırıldı (`kaldirildi`) | `oynat('fenerKalkti')` | 13 | |
| Yanlış hamle (`yanlis`) | `oynat('yanlis')` | 13 | Yumuşak "hı?"; dokunuştan ≤ 80 ms. |
| Kalp kırıldı | `oynat('kalpKaybi', { gecikme: 0.25 })` | 17 | Yolculuk kipinde `yanlis` sonrası kalp animasyonuyla. `kalpBitti` olayında da çalınabilir. |
| Konamaz hücre (`konamaz`) | `oynat('konamaz')` | 13 | Çok hafif "tok". |
| Yaprak notu (`yaprak`) | `oynat('yaprak', { adim: olay.var ? 1 : 0 })` | 13 | |
| Geri al / ileri al | `oynat('geriAl')` | 17 | Geri al da `kondu`/`kaldirildi` yayar; arayüz bu olayların sesini o an **atlamalı** (yoksa çift ses). |
| İpucu gösterildi | `oynat('ipucu')` | 17 | |
| Seviye bitti (`cozuldu`) | `oynat('seviyeTamam'); muzikYukselis()` | 13/17 | Kutlama 2.4 sn ile eş. `olayiSeslendir` ikisini birden yapar. |
| Sonuç ekranında yıldızlar | `oynat('yildiz', { adim: 1..3 })` | 17 | Her yıldız belirdiğinde bir üst nota. |
| Düğme | `oynat('tik')` | 17 | |
| Harita/dünya ekranı açıldı | `muzikBaslat(dunyaNo)` | 17 | Dünya değişince 1.2 sn sönüm + 2 sn giriş. |
| Ayarlar | `sesDuzeyi(x)`, `muzikDuzeyi(x)` | 17 | Kayıt alanları `ayarlar.ses`, `ayarlar.muzik` (0..1). Titreşim bu modülde değil (Ajan 23). |

## Dünya müzikleri (`plan.ts` → `PROFILLER`)
| Dünya | Tempo / ölçü | Dizi | Melodi / ped / bas | Doku |
|---|---|---|---|---|
| 1 Ateş Böceği Ormanı | 72, 4/4 | majör pentatonik (F) | kalimba / sıcak / pizzicato | uzak cırcır böceği |
| 2 Nilüfer Gölü | 66, 4/4 | Lidya (D) | marimba / yaylı | su damlası |
| 3 Baykuş Korusu | 60, 4/4 | minör pentatonik (E) | çelesta / sıcak / klarinet | ayak ucunda yürüyen bas |
| 4 Kristal Mağara | 70, 4/4 | tam ton (G) | vibrafon / cam | kristal damla, uzun yankı |
| 5 Kar Köyü | 76, **3/4** | majör pentatonik (B♭) | müzik kutusu / sıcak / gitar | çok hafif çıngırak |
| 6 Rüzgârlı Tepe | 84, 4/4 | Miksolidya (G) | flüt / akordeon / yumuşak bas | rüzgâr |
| 7 Kovuk Vadisi | 78, 4/4 | Dorian (D) | pizzicato / yaylı / fagot | tahta vurmalı |
| 8 Kuzey Işıkları | 64, 4/4 | majör pentatonik (F♯) | cam / koro | parıltı; her 16 ölçüde önceki 7 dünyanın motiflerinden biri |

Ezgi ve ped 16 ölçüde bir döner (döngüsel); ateş böceği tınıları dönmez (canlılık). Aynı tohum → aynı müzik.

## Performans
Müzik: ölçü başına birkaç osilatör; ped her 2 ölçüde 3 ses × 2 osilatör. Her düğüm süresi bitince durur ve bağlantısı kesilir. Sayfa gizliyken bağlam askıda, planlayıcı durur. Müzik düzeyi 0 iken hiç düğüm üretilmez.
