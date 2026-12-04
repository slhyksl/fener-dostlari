# Uygulama simgesi (Ajan 27)

Kaynak: `sanat/arayuz/simge.svg` (512 birimlik tuval; `<g id="zemin">` yuvarlak köşeli gece zemini, `<g id="icerik">` tahta + fener).
Bütün çıktılar bu dosyadan `node sanat/araclar/simge-png.mjs` ile üretilir; çıktılar elle düzenlenmez.

## Alternatifler

| Dosya | Fikir | 48 px'de | Sorun |
|---|---|---|---|
| `simge-a.svg` **(seçildi)** | "Işık hattı": 4x4 tahta; fener sol kenardaki karede, ışık sütun boyunca iki yöne ve satır boyunca sağa akar, kütük ışığı durdurur. | Aydınlık kareler ⊢ biçiminde net okunur; fener ve kütük seçilir. | Yok denecek kadar az; fener 48 px'de küçük ama hale onu işaretliyor. |
| `simge-b.svg` | "Köşe feneri": büyük fener sol üst köşede, ışık üst satır ve sol sütun boyunca (L). | L biçimi okunur. | Kuralı daha az anlatır (köşede ışık iki yöne gider, engel yok); büyük fener köşe yuvarlamasına ve maskable daireye çok yakın. |
| `simge-c.svg` | B + sağ altta ışığa bakan küçük dost silüeti. | Silüet 48 px'de koyu bir lekeye dönüşür. | Karakter öne çıkınca mağaza "genç karakter" riskine yaklaşır (bkz. `magaza/uyumluluk/rapor.md`, Google hedef kitle bulgusu); kedi kulağı silüeti türe özgü değil. |

İlk denemede fener tahtanın içine (1,1) konmuştu; aydınlık kareler Latin haçı biçimini aldığı için bırakıldı. Fener tahtanın iç karesine konursa her zaman artı/haç çıkar; bu yüzden fener kenardadır ve kütük simetriyi bozar.

## Neden A
1. **Bulmaca öne çıkar:** simge oyunun kuralını kendisi gösterir: fener, ışığın düz hat boyunca aktığı kareler, ışığı durduran engel. Karakter yok; mağaza bulgusundaki "youthful animation or young characters" riskine görsel olarak girmez.
2. **Küçükte okunur:** ana öğe büyük parlaklık farkı (aydınlık kare `#ffe7a8`/`#f6c56b`, gece `#11163a`→`#2b2f62`); renk körlüğünde de şekil parlaklıktan okunur. 32 px'de bile ⊢ biçimi seçilir.
3. **Üslupla bağ:** renkler `palet.ts` ile aynı; fener oyundaki fener çiziminin (`dostlar.ts` fenerCiz) 5.1 katı, aynı sap/başlık/cam/çekirdek ve yumuşak renkli kontur; siyah çizgi yok.
4. **Ad/marka:** metin, harf, var olan bir oyunun ya da kulübün simgesi yok; sarı-lacivert şerit/arma çağrışımı kurulmadı (ad denetimindeki Fenerbahçe notu nedeniyle çizgi düzeni şerit değil, ⊢ hattıdır).

## Çıktılar
| Dosya | Boyut | Not |
|---|---|---|
| `oyun/public/simge.svg` | any | kaynağın kopyası |
| `oyun/public/simge-maskable.svg` | any, maskable | tam kare zemin, içerik 0.74 ölçekte: 4x4 tahtanın köşeleri %80 güvenli dairenin içinde |
| `oyun/public/simgeler/simge-192.png`, `simge-512.png` | any | köşeler saydam |
| `oyun/public/simgeler/simge-maskable-512.png` | maskable | saydamlık yok |
| `oyun/public/simgeler/apple-touch-icon-180.png` | iOS | tam kare (iOS köşeyi kendisi yuvarlar; saydamı siyah gösterir) |
| `oyun/public/simgeler/favicon-32.png` | sekme | köşeler saydam |

## Yeniden üretim
`node sanat/araclar/simge-png.mjs` — paket kurmaz; makinedeki başsız Chrome ya da Edge ile çizer (yol `FENER_TARAYICI` ile de verilebilir; bulunamazsa çıkış kodu 2).
Gözle kontrol: `node sanat/araclar/simge-png.mjs --onizleme <cikti.png> sanat/arayuz/simge*.svg` (48/96/192 px, dairesel maske ve maskable kare).
Mobil (K5) simge setleri gerekiyorsa aynı kaynaktan üretilir (Ajan 23).
